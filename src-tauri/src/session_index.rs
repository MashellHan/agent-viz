//! In-memory index of sessions discovered under `~/.claude/projects/`.
//!
//! Per spec & Q5: pure in-memory, no SQLite. We store parsed sessions and
//! their spans behind a `RwLock`, plus the per-file last-read offset for
//! cheap incremental tail re-parse on file change.

use crate::model::{Session, Span};
use crate::parser::{parse_line, ParseOutcome};
use parking_lot::RwLock;
use std::collections::HashMap;
use std::fs::File;
use std::io::{BufRead, BufReader, Seek, SeekFrom};
use std::path::{Path, PathBuf};
use std::sync::Arc;
use walkdir::WalkDir;

#[derive(Default)]
pub struct SessionIndex {
    inner: RwLock<Inner>,
}

#[derive(Default)]
struct Inner {
    /// session_id → (Session metadata, ordered Span list)
    sessions: HashMap<String, (Session, Vec<Span>)>,
    /// file_path → last byte offset we've parsed up to
    file_offsets: HashMap<PathBuf, u64>,
}

impl SessionIndex {
    pub fn new() -> Arc<Self> {
        Arc::new(Self::default())
    }

    /// Full scan of a root projects directory. Returns the count of files
    /// processed and how many produced at least one span.
    #[tracing::instrument(skip_all, fields(name = "session_index.scan_root", root = %root.display()))]
    pub fn scan_root(&self, root: &Path) -> (usize, usize) {
        let mut files = 0;
        let mut sessions_seen = 0;
        for entry in WalkDir::new(root)
            .max_depth(6)
            .into_iter()
            .filter_map(|e| e.ok())
        {
            let path = entry.path();
            if path.extension().and_then(|e| e.to_str()) == Some("jsonl") {
                files += 1;
                if self.ingest_file(path) {
                    sessions_seen += 1;
                }
            }
        }
        (files, sessions_seen)
    }

    /// Read one jsonl file from its last known offset to EOF, parsing spans
    /// and updating the session index. Returns true if at least one span was
    /// produced.
    pub fn ingest_file(&self, path: &Path) -> bool {
        let mut file = match File::open(path) {
            Ok(f) => f,
            Err(_) => return false,
        };

        let prev_offset = {
            let g = self.inner.read();
            g.file_offsets.get(path).copied().unwrap_or(0)
        };
        if file.seek(SeekFrom::Start(prev_offset)).is_err() {
            return false;
        }
        let mut reader = BufReader::new(&mut file);
        let mut line = String::new();
        let mut new_spans: Vec<Span> = Vec::new();
        let mut bytes_read: u64 = 0;
        let mut unparsed: usize = 0;

        loop {
            line.clear();
            let n = match reader.read_line(&mut line) {
                Ok(0) => break,
                Ok(n) => n,
                Err(_) => break,
            };
            bytes_read += n as u64;
            // Only process complete lines (end with \n). If the last line is
            // partial, leave the offset before it so we re-read on the next
            // tail pass.
            if !line.ends_with('\n') {
                bytes_read = bytes_read.saturating_sub(n as u64);
                break;
            }
            match parse_line(line.trim_end()) {
                Some(ParseOutcome::Span(s)) => {
                    if matches!(s.action, crate::model::AgentAction::Unknown { .. }) {
                        unparsed += 1;
                    }
                    new_spans.push(*s);
                }
                Some(ParseOutcome::Skip) => {}
                None => {
                    // Malformed JSON — count as unparsed but don't break.
                    unparsed += 1;
                }
            }
        }

        if new_spans.is_empty() && bytes_read == 0 {
            return false;
        }

        // Sub-agent jsonl files live under `<parent-sid>/subagents/agent-*.jsonl`.
        // Their entries carry the PARENT's `sessionId` and `isSidechain: true`
        // (verified empirically against ~/.claude/projects/). We route them
        // into the parent session so the swimlane Sub-Lane can render them
        // without a separate "session" appearing in the list.
        // See docs/features/swimlane-live-view/03-tech.md § Iteration 3.
        let is_subagent_file = path
            .parent()
            .and_then(|p| p.file_name())
            .and_then(|n| n.to_str())
            == Some("subagents");
        let file_stem_sid = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_string();

        // Group new spans by their effective session_id. Entries normally
        // carry sessionId; if missing, fall back to the file stem.
        // For subagent files we ALSO force is_sidechain = true defensively.
        let mut by_sid: HashMap<String, Vec<Span>> = HashMap::new();
        let mut sid_unparsed: HashMap<String, usize> = HashMap::new();
        for mut span in new_spans {
            let sid = if !span.session_id.is_empty() {
                span.session_id.clone()
            } else {
                file_stem_sid.clone()
            };
            if sid.is_empty() {
                continue;
            }
            // Make sure the per-span session_id matches the bucket we route to.
            span.session_id = sid.clone();
            if is_subagent_file {
                span.is_sidechain = true;
            }
            if matches!(span.action, crate::model::AgentAction::Unknown { .. }) {
                *sid_unparsed.entry(sid.clone()).or_insert(0) += 1;
            }
            by_sid.entry(sid).or_default().push(span);
        }
        // Any malformed-JSON unparsed lines couldn't be attributed to a sid
        // (we don't know which session they would have belonged to). Charge
        // them to the file's nominal sid so the count isn't dropped silently.
        if unparsed > 0 {
            // Prefer the dominant bucket (the session with the most new
            // spans from this file); fall back to the file stem.
            let nominal = by_sid
                .iter()
                .max_by_key(|(_, v)| v.len())
                .map(|(k, _)| k.clone())
                .unwrap_or_else(|| file_stem_sid.clone());
            if !nominal.is_empty() {
                *sid_unparsed.entry(nominal).or_insert(0) += unparsed;
            }
        }

        if by_sid.is_empty() {
            // Still record offset advance so we don't re-read the same bytes.
            let mut g = self.inner.write();
            let new_offset = prev_offset + bytes_read;
            g.file_offsets.insert(path.to_path_buf(), new_offset);
            return false;
        }

        let mut g = self.inner.write();
        let mut produced_any = false;
        for (sid, spans_in) in by_sid {
            let entry = g.sessions.entry(sid.clone()).or_insert_with(|| {
                (
                    Session {
                        id: sid.clone(),
                        source: "claude-code".to_string(),
                        cwd: String::new(),
                        git_branch: None,
                        started_at: 0,
                        last_activity_at: 0,
                        ended_at: None,
                        span_count: 0,
                        unparsed_count: 0,
                        // First file we see that belongs to this session
                        // wins for `file_path`. The parent jsonl is almost
                        // always ingested first by `WalkDir`, so this ends
                        // up pointing at the parent for sub-agent merges.
                        file_path: path.display().to_string(),
                        jsonl_version: None,
                        last_span_kind: None,
                        last_span_is_sidechain: false,
                    },
                    Vec::new(),
                )
            });

            let mut needs_resort = false;
            let prev_last_ts = entry.0.last_activity_at;
            for span in spans_in {
                if let Some(cwd) = span.raw.get("cwd").and_then(|x| x.as_str()) {
                    if entry.0.cwd.is_empty() {
                        entry.0.cwd = cwd.to_string();
                    }
                }
                if let Some(b) = span.raw.get("gitBranch").and_then(|x| x.as_str()) {
                    entry.0.git_branch = Some(b.to_string());
                }
                if let Some(v) = span.raw.get("version").and_then(|x| x.as_str()) {
                    entry.0.jsonl_version = Some(v.to_string());
                }
                if entry.0.started_at == 0 || span.timestamp < entry.0.started_at {
                    if span.timestamp != 0 {
                        entry.0.started_at = span.timestamp;
                    }
                }
                if span.timestamp > entry.0.last_activity_at {
                    entry.0.last_activity_at = span.timestamp;
                    entry.0.last_span_kind = Some(span.action.kind_label().to_string());
                    entry.0.last_span_is_sidechain = span.is_sidechain;
                }
                // If we're appending an out-of-order span (sub-agent file
                // arriving after parent file has already been ingested), we
                // need to re-sort the merged span list after the loop.
                if span.timestamp < prev_last_ts {
                    needs_resort = true;
                }
                entry.1.push(span);
            }
            if needs_resort {
                entry.1.sort_by_key(|s| s.timestamp);
            }
            entry.0.span_count = entry.1.len();
            if let Some(n) = sid_unparsed.get(&sid) {
                entry.0.unparsed_count += *n;
            }
            produced_any = true;
        }

        let new_offset = prev_offset + bytes_read;
        g.file_offsets.insert(path.to_path_buf(), new_offset);
        produced_any
    }

    pub fn list_sessions(&self) -> Vec<Session> {
        let g = self.inner.read();
        let mut out: Vec<Session> = g.sessions.values().map(|(s, _)| s.clone()).collect();
        out.sort_by(|a, b| b.last_activity_at.cmp(&a.last_activity_at));
        out
    }

    /// Returns the absolute file path for the given session, if known.
    /// Used by the bounded tail reader (`get_session_tail` IPC) to locate the
    /// underlying jsonl without re-scanning the projects root.
    pub fn file_path_for_session(&self, session_id: &str) -> Option<PathBuf> {
        let g = self.inner.read();
        g.sessions
            .get(session_id)
            .map(|(s, _)| PathBuf::from(&s.file_path))
    }

    pub fn get_spans(&self, session_id: &str, since: Option<i64>) -> Vec<Span> {
        let g = self.inner.read();
        match g.sessions.get(session_id) {
            None => Vec::new(),
            Some((_, spans)) => match since {
                None => spans.clone(),
                Some(t) => spans.iter().filter(|s| s.timestamp > t).cloned().collect(),
            },
        }
    }

    /// Batch primer for the swimlane. Returns one entry per requested
    /// session_id that has at least one span newer than `since_ms`. Sessions
    /// with no spans newer than the cutoff are omitted (caller treats as
    /// empty). One IPC call replaces N — see swimlane-live-view 03-tech.md.
    pub fn get_recent_spans(
        &self,
        session_ids: &[String],
        since_ms: i64,
    ) -> std::collections::HashMap<String, Vec<Span>> {
        let g = self.inner.read();
        let mut out = std::collections::HashMap::with_capacity(session_ids.len());
        for sid in session_ids {
            if let Some((_, spans)) = g.sessions.get(sid) {
                let recent: Vec<Span> = spans
                    .iter()
                    .filter(|s| s.timestamp > since_ms)
                    .cloned()
                    .collect();
                if !recent.is_empty() {
                    out.insert(sid.clone(), recent);
                }
            }
        }
        out
    }

    /// For a changed file, re-ingest from the saved offset; returns the
    /// session_id whose state advanced (so callers can emit a targeted event).
    ///
    /// For subagent files (`<parent-sid>/subagents/agent-*.jsonl`) this
    /// resolves to the PARENT session's id (taken from the parent of the
    /// `subagents` directory) so the watcher event reaches the lane the user
    /// is actually looking at.
    pub fn refresh_file(&self, path: &Path) -> Option<String> {
        if !self.ingest_file(path) {
            return None;
        }
        // If this path lives under a `subagents/` directory, the lane the
        // frontend is subscribed to is the PARENT session — i.e. the
        // grandparent directory's name.
        let in_subagents = path
            .parent()
            .and_then(|p| p.file_name())
            .and_then(|n| n.to_str())
            == Some("subagents");
        if in_subagents {
            if let Some(parent_sid) = path
                .parent()
                .and_then(|p| p.parent())
                .and_then(|p| p.file_name())
                .and_then(|n| n.to_str())
            {
                return Some(parent_sid.to_string());
            }
        }
        path.file_stem().and_then(|s| s.to_str()).map(String::from)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;

    fn write_jsonl(dir: &Path, name: &str, lines: &[&str]) -> PathBuf {
        let path = dir.join(name);
        let mut f = File::create(&path).unwrap();
        for l in lines {
            writeln!(f, "{}", l).unwrap();
        }
        path
    }

    const USER_LINE: &str = r#"{"parentUuid":null,"isSidechain":false,"type":"user","message":{"role":"user","content":"hello"},"uuid":"u1","timestamp":"2026-04-22T10:58:29.101Z","sessionId":"sess1","cwd":"/tmp/x","gitBranch":"main","version":"2.1.89"}"#;
    const ASSIST_LINE: &str = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"text":"hi","type":"text"}]},"uuid":"u2","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"sess1"}"#;

    #[test]
    fn ingests_file_and_lists_session() {
        let td = TempDir::new().unwrap();
        let path = write_jsonl(td.path(), "sess1.jsonl", &[USER_LINE, ASSIST_LINE]);
        let idx = SessionIndex::new();
        assert!(idx.ingest_file(&path));
        let list = idx.list_sessions();
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].id, "sess1");
        assert_eq!(list[0].cwd, "/tmp/x");
        assert_eq!(list[0].git_branch.as_deref(), Some("main"));
        assert_eq!(list[0].span_count, 2);
        assert_eq!(list[0].jsonl_version.as_deref(), Some("2.1.89"));
    }

    #[test]
    fn incremental_tail_reads_only_new_content() {
        let td = TempDir::new().unwrap();
        let path = write_jsonl(td.path(), "sess1.jsonl", &[USER_LINE]);
        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        // Append another line
        let mut f = std::fs::OpenOptions::new().append(true).open(&path).unwrap();
        writeln!(f, "{}", ASSIST_LINE).unwrap();
        idx.refresh_file(&path);
        let spans = idx.get_spans("sess1", None);
        assert_eq!(spans.len(), 2);
    }

    #[test]
    fn since_filter_returns_only_new_spans() {
        let td = TempDir::new().unwrap();
        let path = write_jsonl(td.path(), "sess1.jsonl", &[USER_LINE, ASSIST_LINE]);
        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        let all = idx.get_spans("sess1", None);
        assert_eq!(all.len(), 2);
        let cutoff = all[0].timestamp;
        let only_new = idx.get_spans("sess1", Some(cutoff));
        assert_eq!(only_new.len(), 1);
        assert_eq!(only_new[0].id, "u2");
    }

    #[test]
    fn scan_root_walks_recursively() {
        let td = TempDir::new().unwrap();
        let sub = td.path().join("-Users-x-project");
        std::fs::create_dir(&sub).unwrap();
        write_jsonl(&sub, "sess1.jsonl", &[USER_LINE]);
        let nested = sub.join("subagents");
        std::fs::create_dir(&nested).unwrap();
        let sidechain = format!(
            r#"{{"isSidechain":true,"type":"user","message":{{"role":"user","content":"sub"}},"uuid":"u3","timestamp":"2026-04-22T10:58:29.101Z","sessionId":"sess2","cwd":"/y"}}"#
        );
        write_jsonl(&nested, "agent-x.jsonl", &[&sidechain]);

        let idx = SessionIndex::new();
        let (files, sessions) = idx.scan_root(td.path());
        assert_eq!(files, 2);
        assert_eq!(sessions, 2);
        assert_eq!(idx.list_sessions().len(), 2);
    }

    #[test]
    fn malformed_lines_count_as_unparsed_and_dont_block() {
        let td = TempDir::new().unwrap();
        let path = write_jsonl(td.path(), "sess1.jsonl", &["{not json", USER_LINE]);
        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        let list = idx.list_sessions();
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].unparsed_count, 1);
        assert_eq!(list[0].span_count, 1);
    }

    #[test]
    fn list_sorted_by_last_activity_desc() {
        let td = TempDir::new().unwrap();
        let p1 = write_jsonl(td.path(), "sess1.jsonl", &[USER_LINE]);
        let later = USER_LINE
            .replace("u1", "u9")
            .replace("sess1", "sess2")
            .replace("2026-04-22T10:58:29.101Z", "2026-04-23T10:58:29.101Z");
        let p2 = write_jsonl(td.path(), "sess2.jsonl", &[&later]);
        let idx = SessionIndex::new();
        idx.ingest_file(&p1);
        idx.ingest_file(&p2);
        let list = idx.list_sessions();
        assert_eq!(list[0].id, "sess2");
        assert_eq!(list[1].id, "sess1");
    }

    /// Iteration 3 — subagent jsonl files at `<sid>/subagents/agent-*.jsonl`
    /// must merge into the parent session as sidechain spans (not surface as
    /// unrelated sessions). This is what unblocks the swimlane Sub-Lane on
    /// real Claude Code corpora where Task/Agent dispatch writes to a child
    /// file rather than inlining via `isSidechain: true`.
    #[test]
    fn subagent_files_merge_into_parent_session_as_sidechain() {
        let td = TempDir::new().unwrap();
        let proj = td.path().join("-Users-x-project");
        std::fs::create_dir(&proj).unwrap();
        // Parent jsonl carries the dispatch (Agent tool call) plus a normal
        // user message; both have sessionId = "parent-sid".
        let dispatch = r#"{"parentUuid":null,"isSidechain":false,"type":"assistant","message":{"content":[{"id":"t1","input":{"description":"sub","prompt":"do it","subagent_type":"dev"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"parent-sid","cwd":"/p","gitBranch":"main"}"#;
        let parent_user = r#"{"parentUuid":null,"isSidechain":false,"type":"user","message":{"role":"user","content":"go"},"uuid":"u-pu","timestamp":"2026-04-22T10:58:29.000Z","sessionId":"parent-sid","cwd":"/p"}"#;
        write_jsonl(&proj, "parent-sid.jsonl", &[parent_user, dispatch]);

        // Child file lives under <parent>/subagents/agent-xxx.jsonl. Its
        // entries carry the PARENT's sessionId AND isSidechain:true — this
        // is the real-corpus shape (verified against ~/.claude/projects/).
        let child_dir = proj.join("parent-sid").join("subagents");
        std::fs::create_dir_all(&child_dir).unwrap();
        let child_user = r#"{"parentUuid":null,"isSidechain":true,"agentId":"axyz","type":"user","message":{"role":"user","content":"sub-prompt"},"uuid":"c1","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"parent-sid"}"#;
        let child_assist = r#"{"parentUuid":"c1","isSidechain":true,"agentId":"axyz","type":"assistant","message":{"content":[{"id":"t2","input":{"command":"ls"},"name":"Bash","type":"tool_use"}]},"uuid":"c2","timestamp":"2026-04-22T10:58:32.000Z","sessionId":"parent-sid"}"#;
        write_jsonl(&child_dir, "agent-axyz.jsonl", &[child_user, child_assist]);

        let idx = SessionIndex::new();
        let (files, _sessions) = idx.scan_root(td.path());
        assert_eq!(files, 2);
        let list = idx.list_sessions();
        // The two files collapse into a SINGLE parent session — the child
        // file does NOT surface as its own session.
        assert_eq!(list.len(), 1, "subagent file should merge into parent");
        assert_eq!(list[0].id, "parent-sid");
        let spans = idx.get_spans("parent-sid", None);
        assert_eq!(spans.len(), 4, "all 4 spans should land in the parent");
        // Sidechain spans must be flagged so SubLaneRow filters them out
        // of the main lane.
        let sidechain: Vec<_> = spans.iter().filter(|s| s.is_sidechain).collect();
        assert_eq!(sidechain.len(), 2, "child file's spans must be is_sidechain");
        // And we must have exactly one subagent_dispatch (so the Sub-Lane
        // is "open" per deriveSubLaneState).
        let dispatches: Vec<_> = spans
            .iter()
            .filter(|s| matches!(s.action, crate::model::AgentAction::SubagentDispatch { .. }))
            .collect();
        assert_eq!(dispatches.len(), 1);
        // Spans should be chronologically ordered after merge regardless
        // of which file scanned first.
        for w in spans.windows(2) {
            assert!(w[0].timestamp <= w[1].timestamp, "spans not sorted");
        }
    }

    /// `refresh_file` on a sub-agent jsonl must report the PARENT session id
    /// (so the watcher can emit a targeted `session-updated` event the lane
    /// the user is looking at actually receives).
    #[test]
    fn refresh_subagent_file_reports_parent_session_id() {
        let td = TempDir::new().unwrap();
        let proj = td.path().join("-Users-x-project");
        let child_dir = proj.join("parent-sid").join("subagents");
        std::fs::create_dir_all(&child_dir).unwrap();
        let child_line = r#"{"isSidechain":true,"type":"user","message":{"role":"user","content":"x"},"uuid":"c1","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"parent-sid"}"#;
        let child_path = write_jsonl(&child_dir, "agent-axyz.jsonl", &[child_line]);
        let idx = SessionIndex::new();
        let sid = idx.refresh_file(&child_path).expect("should advance");
        assert_eq!(sid, "parent-sid");
    }
}
