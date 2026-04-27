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

        let session_id = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("")
            .to_string();
        if session_id.is_empty() {
            return false;
        }

        let mut g = self.inner.write();
        let entry = g.sessions.entry(session_id.clone()).or_insert_with(|| {
            (
                Session {
                    id: session_id.clone(),
                    source: "claude-code".to_string(),
                    cwd: String::new(),
                    git_branch: None,
                    started_at: 0,
                    last_activity_at: 0,
                    ended_at: None,
                    span_count: 0,
                    unparsed_count: 0,
                    file_path: path.display().to_string(),
                    jsonl_version: None,
                },
                Vec::new(),
            )
        });

        for span in new_spans {
            // Lift session-level fields from the first/most recent entry that
            // carries them.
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
            }
            entry.1.push(span);
        }
        entry.0.span_count = entry.1.len();
        entry.0.unparsed_count += unparsed;

        let new_offset = prev_offset + bytes_read;
        g.file_offsets.insert(path.to_path_buf(), new_offset);
        true
    }

    pub fn list_sessions(&self) -> Vec<Session> {
        let g = self.inner.read();
        let mut out: Vec<Session> = g.sessions.values().map(|(s, _)| s.clone()).collect();
        out.sort_by(|a, b| b.last_activity_at.cmp(&a.last_activity_at));
        out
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
    pub fn refresh_file(&self, path: &Path) -> Option<String> {
        if self.ingest_file(path) {
            path.file_stem().and_then(|s| s.to_str()).map(String::from)
        } else {
            None
        }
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
}
