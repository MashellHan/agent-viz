//! In-memory index of sessions discovered under `~/.claude/projects/`.
//!
//! Per spec & Q5: pure in-memory, no SQLite. We store parsed sessions and
//! their spans behind a `RwLock`, plus the per-file last-read offset for
//! cheap incremental tail re-parse on file change.

use crate::model::{AgentAction, Session, Span};
use crate::parser::{parse_line, ParseOutcome};
use parking_lot::RwLock;
use serde_json::Value;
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
            // Dual-route for sub-agent files: ALSO put a clone under the
            // file-stem id (e.g. `agent-a000f5...`). The Inspector queries
            // child sessions by file-stem id; without this clone, every
            // sub-agent transcript reads as "no separate conversation log".
            // Parent bucket keeps the original (with isSidechain=true) so
            // the swimlane still finds these spans inside the parent.
            if is_subagent_file && !file_stem_sid.is_empty() && file_stem_sid != sid {
                let mut child_clone = span.clone();
                child_clone.session_id = file_stem_sid.clone();
                by_sid.entry(file_stem_sid.clone()).or_default().push(child_clone);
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
            // iter-2 fix for QA Bug 2: when WalkDir descends into the
            // `subagents/` directory before the parent jsonl, `file_path`
            // ends up pointing at a child file. Layer 3/4/5 then look for
            // `<file_path.parent>/<sid>/subagents/` (which is wrong by two
            // levels). Always normalise to the canonical parent jsonl path
            // when we can compute it deterministically.
            let canonical_parent_path = if is_subagent_file {
                // <projects>/<proj>/<sid>/subagents/agent-*.jsonl
                //   parent → subagents/
                //   parent.parent → <sid>/
                //   parent.parent.parent → <proj>/
                path.parent()
                    .and_then(|p| p.parent())
                    .and_then(|p| p.parent())
                    .map(|root| root.join(format!("{sid}.jsonl")))
                    .unwrap_or_else(|| path.to_path_buf())
            } else {
                path.to_path_buf()
            };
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
                        // Always the canonical parent jsonl (see above).
                        file_path: canonical_parent_path.display().to_string(),
                        jsonl_version: None,
                        last_span_kind: None,
                        last_span_is_sidechain: false,
                    },
                    Vec::new(),
                )
            });
            // If the existing entry's file_path points at a child file but
            // we now know the canonical parent, upgrade it. (Happens when
            // WalkDir orders the subagent file first on initial scan.)
            if !is_subagent_file && entry.0.file_path != path.display().to_string() {
                // Only upgrade when the new path is the canonical parent
                // jsonl for this sid.
                let stem = path.file_stem().and_then(|s| s.to_str()).unwrap_or("");
                if stem == sid {
                    entry.0.file_path = path.display().to_string();
                }
            }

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

        // Resolve subagent dispatch ↔ tool_result + agentType joins for
        // every session we just touched. See `resolve_subagent_links` for
        // the layered strategy. Done under the same write lock so callers
        // observe the post-join state atomically.
        let touched_sids: Vec<String> = g.sessions.keys().cloned().collect();
        for sid in &touched_sids {
            Self::resolve_subagent_links(&mut g.sessions, sid);
        }

        let new_offset = prev_offset + bytes_read;
        g.file_offsets.insert(path.to_path_buf(), new_offset);
        produced_any
    }

    /// Layered post-pass for a single session: pair every `SubagentDispatch`
    /// with (a) the `tool_result` that closes it (Layer 1 → emits a
    /// `SubagentReturn` span), and (b) the dispatch's `child_session_id` /
    /// canonical `agent_type` via the harness-owned dispatches.jsonl table
    /// (Layer 2) or the on-disk `agent-*.meta.json` reverse-lookup (Layer 3).
    ///
    /// Defensive: any IO / parse failure on the join sources degrades to
    /// the existing parser-derived fields. Never panics.
    fn resolve_subagent_links(
        sessions: &mut HashMap<String, (Session, Vec<Span>)>,
        sid: &str,
    ) {
        let Some((session, spans)) = sessions.get_mut(sid) else { return };

        // Build (tool_use_id → dispatch_uuid) for fast lookup. Also collect
        // the cwd so we can locate Layer 2's dispatches.jsonl.
        let mut dispatch_by_tool_use_id: HashMap<String, String> = HashMap::new();
        let mut dispatch_indices: Vec<usize> = Vec::new();
        for (i, sp) in spans.iter().enumerate() {
            if let AgentAction::SubagentDispatch { tool_use_id: Some(tuid), .. } = &sp.action {
                if !tuid.is_empty() {
                    dispatch_by_tool_use_id.insert(tuid.clone(), sp.id.clone());
                }
                dispatch_indices.push(i);
            } else if matches!(sp.action, AgentAction::SubagentDispatch { .. }) {
                dispatch_indices.push(i);
            }
        }
        if dispatch_indices.is_empty() {
            return;
        }

        // Layer 1: promote tool_result ToolOther spans → SubagentReturn when
        // their `tool_use_id` matches a known dispatch.
        for sp in spans.iter_mut() {
            // Skip if already promoted (idempotent under repeated ingest).
            if matches!(sp.action, AgentAction::SubagentReturn { .. }) {
                continue;
            }
            let promote = match &sp.action {
                AgentAction::ToolOther { tool_name, input, .. } if tool_name == "tool_result" => {
                    let tuid = input
                        .get("tool_use_id")
                        .and_then(|v| v.as_str())
                        .unwrap_or("");
                    let is_error = input
                        .get("is_error")
                        .and_then(|v| v.as_bool())
                        .unwrap_or(false);
                    dispatch_by_tool_use_id
                        .get(tuid)
                        .map(|parent_uuid| (parent_uuid.clone(), is_error))
                }
                _ => None,
            };
            if let Some((parent_uuid, is_error)) = promote {
                let preview = match &sp.action {
                    AgentAction::ToolOther { output: Some(Value::String(s)), .. } => {
                        let mut t = s.clone();
                        if t.chars().count() > 200 {
                            t = t.chars().take(200).collect();
                        }
                        Some(t)
                    }
                    _ => None,
                };
                sp.action = AgentAction::SubagentReturn {
                    parent_span_id: parent_uuid,
                    ok: !is_error,
                    result_preview: preview,
                };
            }
        }

        // Layer 2 + Layer 3: resolve agent_type / child_session_id on
        // dispatches that are missing one or both.
        let cwd = session.cwd.clone();
        let parent_jsonl_path = PathBuf::from(&session.file_path);
        let layer2 = load_dispatch_table(&cwd);
        let layer3 = load_meta_table(&parent_jsonl_path, sid);

        // Track which dispatch uuids already have a SubagentReturn (from
        // Layer 1) so Layer 5 doesn't duplicate / overwrite.
        let mut return_seen: std::collections::HashSet<String> = std::collections::HashSet::new();
        for sp in spans.iter() {
            if let AgentAction::SubagentReturn { parent_span_id, .. } = &sp.action {
                return_seen.insert(parent_span_id.clone());
            }
        }
        // 1:1 enforcement for Layers 2/3/4 reverse-lookups: once a child
        // agent file has been claimed by one dispatch, later dispatches
        // must not bind to it again. Without this, `38 dispatches → 11
        // children` produces 38 sub-agent cards that all open the same 3
        // transcripts and "select-one selects two" in the Inspector.
        let mut claimed_children: std::collections::HashSet<String> = std::collections::HashSet::new();
        for sp in spans.iter() {
            if let AgentAction::SubagentDispatch { child_session_id: Some(c), .. } = &sp.action {
                if !c.is_empty() { claimed_children.insert(c.clone()); }
            }
        }

        // Layer 5 candidates accumulate here; appended after the dispatch
        // resolution loop so we don't perturb iteration over `dispatch_indices`.
        let mut layer5_synth: Vec<Span> = Vec::new();

        for &idx in &dispatch_indices {
            let sp = &mut spans[idx];
            let dispatch_uuid = sp.id.clone();
            let dispatch_session_id = sp.session_id.clone();
            let dispatch_ts = sp.timestamp;
            let AgentAction::SubagentDispatch {
                child_session_id,
                agent_type,
                prompt,
                tool_use_id,
            } = &mut sp.action else { continue };

            // Layer 2 — primary. Match by tool_use_id.
            if let Some(tuid) = tool_use_id.as_deref() {
                if let Some(rec) = layer2.get(tuid) {
                    if child_session_id.is_none() {
                        if let Some(c) = rec.child_session_id.as_deref() {
                            if !c.is_empty() {
                                *child_session_id = Some(c.to_string());
                            }
                        }
                    }
                    // Always prefer the hook-recorded agentType if present
                    // (it was authoritative at runtime).
                    if !rec.agent_type.is_empty() && agent_type != &rec.agent_type {
                        *agent_type = rec.agent_type.clone();
                    }
                    continue;
                }
            }

            // Layer 3 — fallback. Match by description (== prompt prefix
            // in CC's harness — verified empirically by spec § Stability).
            // We try the dispatch's prompt first 80 chars vs meta.description.
            let prompt_prefix: String = prompt.chars().take(80).collect();
            let mut layer3_hit = false;
            for meta in &layer3 {
                let m_desc = meta.description.trim();
                if !m_desc.is_empty()
                    && (prompt.starts_with(m_desc) || prompt_prefix.contains(m_desc))
                {
                    if child_session_id.is_none() {
                        if let Some(c) = meta.agent_id.as_deref() {
                            if !c.is_empty() {
                                *child_session_id = Some(c.to_string());
                            }
                        }
                    }
                    if !meta.agent_type.is_empty() && agent_type != &meta.agent_type {
                        *agent_type = meta.agent_type.clone();
                    }
                    layer3_hit = true;
                    break;
                }
            }

            // Layer 4 — content-equality match. CC pipes the dispatch
            // `prompt` verbatim as the child session's first user message,
            // so prompt[..200] == first_user_msg[..200] is a 97 %-reliable
            // join key (vs Layer 3 desc-prefix at 6.9 % on real sessions).
            // Only run when childSessionId still missing and Layer 3 missed.
            if !layer3_hit && child_session_id.is_none() {
                let prompt_key: String = prompt.chars().take(1000).collect();
                let key_trimmed = prompt_key.trim();
                if !key_trimmed.is_empty() {
                    for meta in &layer3 {
                        let candidate_trimmed = meta.first_user_msg.trim();
                        if candidate_trimmed.is_empty() {
                            continue;
                        }
                        if candidate_trimmed == key_trimmed {
                            if let Some(c) = meta.agent_id.as_deref() {
                                if !c.is_empty() {
                                    *child_session_id = Some(c.to_string());
                                }
                            }
                            if !meta.agent_type.is_empty() && agent_type != &meta.agent_type {
                                *agent_type = meta.agent_type.clone();
                            }
                            break;
                        }
                    }
                }
            }

            // Layer 5 — synthesize a SubagentReturn { ok:true } when Layer 1
            // never emitted one, but the child agent's jsonl exists and is
            // "stable" (last modified > 30s ago — the child stopped writing).
            //
            // This rescues historical sessions where the parent's tool_result
            // line was never written / pruned (long-running parents) but the
            // child clearly finished — without it, the chip bar reads
            // "Done 0 / Failed N" instead of "Done N / Failed 0" on real
            // shipped sessions. iter-2 fix for QA Bug 2.
            if !return_seen.contains(&dispatch_uuid) {
                if let Some(child_id) = child_session_id.as_deref() {
                    if let Some((mtime_ms, child_path)) =
                        find_child_jsonl(&parent_jsonl_path, sid, child_id)
                    {
                        let now_ms = std::time::SystemTime::now()
                            .duration_since(std::time::UNIX_EPOCH)
                            .map(|d| d.as_millis() as i64)
                            .unwrap_or(0);
                        if now_ms - mtime_ms >= LAYER5_GRACE_MS {
                            // Build a synthetic SubagentReturn span. id is
                            // dispatch.id + ".l5return" (deterministic so
                            // re-ingest doesn't duplicate).
                            let synth_id = format!("{}.l5return", dispatch_uuid);
                            // Don't synthesize twice on subsequent ingests.
                            return_seen.insert(dispatch_uuid.clone());
                            let preview = format!(
                                "(synthesized: child {} stopped writing)",
                                child_path
                                    .file_name()
                                    .and_then(|n| n.to_str())
                                    .unwrap_or("?")
                            );
                            layer5_synth.push(Span {
                                id: synth_id,
                                parent_id: None,
                                session_id: dispatch_session_id.clone(),
                                timestamp: dispatch_ts.max(mtime_ms),
                                duration_ms: None,
                                is_sidechain: false,
                                token_usage: None,
                                model: None,
                                action: AgentAction::SubagentReturn {
                                    parent_span_id: dispatch_uuid.clone(),
                                    ok: true,
                                    result_preview: Some(preview),
                                },
                                raw: serde_json::json!({"synthetic":"layer5"}),
                            });
                        }
                    }
                }
            }
        }

        // Append synthesized Layer 5 returns AFTER the dispatch loop so we
        // don't perturb the in-flight `&mut spans[idx]` borrow chain. The
        // outer `ingest_file` resort step is sufficient if the synthesized
        // timestamps are out of order; we also do a defensive sort here.
        if !layer5_synth.is_empty() {
            // Re-check duplicates against any layer5_synth ids that already
            // exist (shouldn't, but `return_seen` is the contract).
            for syn in layer5_synth {
                spans.push(syn);
            }
            spans.sort_by_key(|s| s.timestamp);
        }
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

/// `subagent-status-and-roster-fix` Layer 2: hook-driven dispatch record.
/// Schema we own (`<cwd>/.claude/agent-viz-state/dispatches.jsonl`).
#[derive(Debug, Default, Clone)]
struct DispatchRecord {
    agent_type: String,
    child_session_id: Option<String>,
}

/// iter-2 Layer 5 grace window: minimum elapsed time since the child
/// jsonl was last modified before we synthesize a SubagentReturn. 30 s
/// mirrors the frontend's `STUCK_THRESHOLD_MS` so we never claim "done"
/// while the frontend would still show "active".
const LAYER5_GRACE_MS: i64 = 30_000;

/// Locate `<parent-jsonl-dir>/<sid>/subagents/<child_id>.jsonl` and
/// return (mtime_ms, full_path) if it exists. Returns None if missing.
fn find_child_jsonl(
    parent_jsonl_path: &Path,
    sid: &str,
    child_id: &str,
) -> Option<(i64, PathBuf)> {
    let dir = parent_jsonl_path.parent()?.join(sid).join("subagents");
    let candidate = dir.join(format!("{child_id}.jsonl"));
    let meta = std::fs::metadata(&candidate).ok()?;
    let mtime = meta.modified().ok()?;
    let mtime_ms = mtime
        .duration_since(std::time::UNIX_EPOCH)
        .ok()
        .map(|d| d.as_millis() as i64)?;
    Some((mtime_ms, candidate))
}

/// Layer 3: per-subagent `agent-*.meta.json` companion file under
/// `<parent-sid>/subagents/`. Field names mirror Claude Code's on-disk
/// schema (verified against `~/.claude/projects/`).
#[derive(Debug, Default, Clone)]
struct MetaRecord {
    agent_type: String,
    description: String,
    /// Best-effort child agent identifier (file stem of the meta.json or
    /// the `agentId` field if present).
    agent_id: Option<String>,
    /// Layer 4 join key: first user message of the child agent's jsonl,
    /// truncated to 200 chars. Empty if the file is unreadable / empty.
    /// Matched against `dispatch.prompt[:200]` because Claude Code passes
    /// the dispatch prompt verbatim as the child session's first user
    /// message — verified empirically (97.2 % 1:1 join rate across 9
    /// real sessions / 176 dispatches; current Layer 3 desc-prefix is 6.9 %).
    first_user_msg: String,
}

/// Read `<cwd>/.claude/agent-viz-state/dispatches.jsonl` and build a map
/// keyed by `tool_use_id`. Missing file / malformed lines silently degrade
/// to an empty map (Layer 3 fallback then runs).
fn load_dispatch_table(cwd: &str) -> HashMap<String, DispatchRecord> {
    let mut out = HashMap::new();
    if cwd.is_empty() {
        return out;
    }
    let path = PathBuf::from(cwd)
        .join(".claude")
        .join("agent-viz-state")
        .join("dispatches.jsonl");
    let file = match File::open(&path) {
        Ok(f) => f,
        Err(_) => return out,
    };
    let reader = BufReader::new(file);
    for line in reader.lines().map_while(Result::ok) {
        let trimmed = line.trim();
        if trimmed.is_empty() {
            continue;
        }
        let v: Value = match serde_json::from_str(trimmed) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let tuid = v.get("tool_use_id").and_then(|x| x.as_str()).unwrap_or("");
        if tuid.is_empty() {
            continue;
        }
        let agent_type = v
            .get("agentType")
            .or_else(|| v.get("agent_type"))
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string();
        let child_session_id = v
            .get("child_agent_id")
            .or_else(|| v.get("childSessionId"))
            .or_else(|| v.get("child_session_id"))
            .and_then(|x| x.as_str())
            .map(String::from)
            .filter(|s| !s.is_empty());
        // Last-write wins (a hook re-fire would supersede the earlier).
        out.insert(
            tuid.to_string(),
            DispatchRecord { agent_type, child_session_id },
        );
    }
    out
}

/// Scan `<parent-sid>/subagents/agent-*.meta.json` files relative to the
/// parent jsonl path. Empty / missing directory → empty Vec.
fn load_meta_table(parent_jsonl_path: &Path, sid: &str) -> Vec<MetaRecord> {
    let mut out = Vec::new();
    let dir = match parent_jsonl_path.parent() {
        Some(p) => p.join(sid).join("subagents"),
        None => return out,
    };
    let entries = match std::fs::read_dir(&dir) {
        Ok(it) => it,
        Err(_) => return out,
    };
    for entry in entries.flatten() {
        let path = entry.path();
        let name = match path.file_name().and_then(|s| s.to_str()) {
            Some(n) => n,
            None => continue,
        };
        if !name.ends_with(".meta.json") {
            continue;
        }
        let raw = match std::fs::read_to_string(&path) {
            Ok(s) => s,
            Err(_) => continue,
        };
        let v: Value = match serde_json::from_str(&raw) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let agent_type = v
            .get("agentType")
            .or_else(|| v.get("agent_type"))
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string();
        let description = v
            .get("description")
            .and_then(|x| x.as_str())
            .unwrap_or("")
            .to_string();
        let agent_id = v
            .get("agentId")
            .and_then(|x| x.as_str())
            .map(String::from)
            .or_else(|| {
                // Fall back to the file stem (e.g. agent-axyz.meta.json
                // → "agent-axyz").
                path.file_stem()
                    .and_then(|s| s.to_str())
                    .map(|s| s.trim_end_matches(".meta").to_string())
            });
        // Layer 4 enrichment: read the sibling jsonl's first user-message
        // content (truncated to 200 chars) for content-equality join.
        let first_user_msg = read_first_user_msg(&path);
        out.push(MetaRecord { agent_type, description, agent_id, first_user_msg });
    }
    out
}

/// Layer 4 join helper. Given the path to `agent-*.meta.json`, read the
/// sibling `agent-*.jsonl` and return its first user-message content
/// (truncated to 200 chars). Empty string on any I/O / parse error — the
/// joiner treats empty as "no Layer 4 key, fall through".
///
/// CC writes the dispatch prompt verbatim as the child session's first
/// user message. Empirically (9 sessions / 176 dispatches): matching
/// `dispatch.prompt[..200] == first_user_msg[..200]` yields 97 % 1:1 join
/// rate vs Layer 3 (description prefix) at 6.9 %.
fn read_first_user_msg(meta_path: &Path) -> String {
    use serde_json::Value;
    let jsonl_path = {
        let stem = match meta_path.file_stem().and_then(|s| s.to_str()) {
            Some(s) => s.trim_end_matches(".meta"),
            None => return String::new(),
        };
        let parent = match meta_path.parent() {
            Some(p) => p,
            None => return String::new(),
        };
        parent.join(format!("{stem}.jsonl"))
    };
    let file = match File::open(&jsonl_path) {
        Ok(f) => f,
        Err(_) => return String::new(),
    };
    let reader = BufReader::new(file);
    // Bound the scan: real CC child sessions place the dispatch prompt as
    // the FIRST user line. If it's not in the first 8 lines, this is a
    // degenerate file (acompact / system-only) — give up to keep the
    // session-index refresh O(N) instead of pathological multi-MB scans.
    for line in reader.lines().flatten().take(8) {
        let v: Value = match serde_json::from_str(&line) {
            Ok(v) => v,
            Err(_) => continue,
        };
        if v.get("type").and_then(|x| x.as_str()) != Some("user") {
            continue;
        }
        let content = v.pointer("/message/content");
        let s = match content {
            Some(Value::String(s)) => s.clone(),
            Some(Value::Array(arr)) => arr
                .first()
                .and_then(|c| c.get("content").and_then(|x| x.as_str()))
                .unwrap_or("")
                .to_string(),
            _ => String::new(),
        };
        return s.chars().take(1000).collect();
    }
    String::new()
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

    /// `subagent-status-and-roster-fix` Layer 1: `tool_result` jsonl entries
    /// whose `tool_use_id` matches a prior `Agent`/`Task` dispatch must be
    /// promoted to `SubagentReturn` spans during `resolve_subagent_links`.
    /// `is_error: false` (or absent) ⇒ `ok: true`; `is_error: true` ⇒ `ok: false`.
    #[test]
    fn layer1_promotes_tool_result_to_subagent_return_ok_true() {
        let td = TempDir::new().unwrap();
        // Dispatch carries tool_use id = "toolu_ok".
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_ok","input":{"description":"sub","prompt":"do","subagent_type":"dev"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s1"}"#;
        // tool_result wrapper carries the matching tool_use_id with no is_error.
        let result = r#"{"isSidechain":false,"type":"user","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"toolu_ok","content":"all good"}]},"uuid":"u-res","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"s1"}"#;
        let path = write_jsonl(td.path(), "s1.jsonl", &[dispatch, result]);
        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        let spans = idx.get_spans("s1", None);
        let returns: Vec<_> = spans
            .iter()
            .filter_map(|s| match &s.action {
                AgentAction::SubagentReturn { ok, parent_span_id, result_preview } => {
                    Some((*ok, parent_span_id.clone(), result_preview.clone()))
                }
                _ => None,
            })
            .collect();
        assert_eq!(returns.len(), 1, "expected exactly one promoted SubagentReturn");
        assert!(returns[0].0, "ok should be true when is_error is absent");
        assert_eq!(returns[0].1, "u-disp", "parent_span_id should be the dispatch uuid");
        assert_eq!(returns[0].2.as_deref(), Some("all good"));
    }

    #[test]
    fn layer1_promotes_tool_result_to_subagent_return_ok_false_when_is_error() {
        let td = TempDir::new().unwrap();
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_err","input":{"description":"sub","prompt":"do","subagent_type":"qa"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s2"}"#;
        let result = r#"{"isSidechain":false,"type":"user","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"toolu_err","is_error":true,"content":"boom"}]},"uuid":"u-res","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"s2"}"#;
        let path = write_jsonl(td.path(), "s2.jsonl", &[dispatch, result]);
        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        let spans = idx.get_spans("s2", None);
        let ret = spans
            .iter()
            .find_map(|s| match &s.action {
                AgentAction::SubagentReturn { ok, .. } => Some(*ok),
                _ => None,
            })
            .expect("expected SubagentReturn");
        assert!(!ret, "ok should be false when is_error=true");
    }

    /// Unmatched tool_result (no prior dispatch with the same tool_use_id) must
    /// NOT be promoted — it stays as a ToolOther so consumers don't see a
    /// dangling SubagentReturn referencing nothing.
    #[test]
    fn layer1_skips_promotion_when_no_dispatch_matches() {
        let td = TempDir::new().unwrap();
        let result = r#"{"isSidechain":false,"type":"user","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"toolu_orphan","content":"x"}]},"uuid":"u-res","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"s3"}"#;
        let path = write_jsonl(td.path(), "s3.jsonl", &[result]);
        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        let spans = idx.get_spans("s3", None);
        for s in &spans {
            assert!(
                !matches!(s.action, AgentAction::SubagentReturn { .. }),
                "orphan tool_result must not promote"
            );
        }
    }

    /// Layer 2: when `<cwd>/.claude/agent-viz-state/dispatches.jsonl` carries
    /// a record matching a dispatch's `tool_use_id`, the dispatch's
    /// `agent_type` and `child_session_id` must be filled from the hook record.
    #[test]
    fn layer2_dispatch_table_resolves_agent_type_and_child_session() {
        let td = TempDir::new().unwrap();
        // Dispatch with subagent_type="agent" (the parser's harmless default
        // when CC didn't carry the field) — Layer 2 must override.
        let dispatch = format!(
            r#"{{"isSidechain":false,"type":"assistant","message":{{"content":[{{"id":"toolu_l2","input":{{"description":"d","prompt":"p"}},"name":"Agent","type":"tool_use"}}]}},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"sl2","cwd":"{}"}}"#,
            td.path().display()
        );
        let path = write_jsonl(td.path(), "sl2.jsonl", &[&dispatch]);
        // Pre-write the hook table.
        let hook_dir = td.path().join(".claude").join("agent-viz-state");
        std::fs::create_dir_all(&hook_dir).unwrap();
        let hook_record = r#"{"tool_use_id":"toolu_l2","agentType":"dev","child_agent_id":"agent-deadbeef"}"#;
        std::fs::write(hook_dir.join("dispatches.jsonl"), format!("{}\n", hook_record)).unwrap();

        let idx = SessionIndex::new();
        idx.ingest_file(&path);
        let spans = idx.get_spans("sl2", None);
        let disp = spans
            .iter()
            .find_map(|s| match &s.action {
                AgentAction::SubagentDispatch { agent_type, child_session_id, .. } => {
                    Some((agent_type.clone(), child_session_id.clone()))
                }
                _ => None,
            })
            .expect("expected dispatch");
        assert_eq!(disp.0, "dev", "agentType should be filled from hook table");
        assert_eq!(disp.1.as_deref(), Some("agent-deadbeef"));
    }

    /// Layer 3: when no Layer-2 record exists, the parser scans
    /// `<parent-sid>/subagents/agent-*.meta.json` and matches by `description`
    /// (== prompt prefix). Verifies the fallback path doesn't crash and fills
    /// agent_type when the dispatch carried a generic type.
    #[test]
    fn layer3_meta_json_reverse_lookup_fills_agent_type() {
        let td = TempDir::new().unwrap();
        let proj = td.path().join("-Users-x-project");
        std::fs::create_dir_all(&proj).unwrap();
        // Dispatch's prompt starts with the description — Layer 3 matches on
        // a description that is a prefix of the prompt. No tool_use_id link.
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_l3","input":{"description":"do work A","prompt":"do work A and then more"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"parent-sid","cwd":"/no/such/cwd"}"#;
        write_jsonl(&proj, "parent-sid.jsonl", &[dispatch]);
        // Companion meta.json for that dispatch.
        let meta_dir = proj.join("parent-sid").join("subagents");
        std::fs::create_dir_all(&meta_dir).unwrap();
        let meta = r#"{"agentType":"reviewer","description":"do work A","agentId":"agent-zzz"}"#;
        std::fs::write(meta_dir.join("agent-zzz.meta.json"), meta).unwrap();

        let idx = SessionIndex::new();
        let (_files, _sess) = idx.scan_root(td.path());
        let spans = idx.get_spans("parent-sid", None);
        let disp = spans
            .iter()
            .find_map(|s| match &s.action {
                AgentAction::SubagentDispatch { agent_type, child_session_id, .. } => {
                    Some((agent_type.clone(), child_session_id.clone()))
                }
                _ => None,
            })
            .expect("expected dispatch");
        assert_eq!(disp.0, "reviewer", "agentType should be filled from meta.json");
        assert!(disp.1.is_some(), "child_session_id should be filled from meta.agentId");
    }

    /// iter-2 Layer 5 — synthesize a `SubagentReturn { ok:true }` for a
    /// dispatch when:
    ///  - Layer 1 produced no return for it (parent jsonl has no matching
    ///    tool_result line — common on long-running parents whose tool_results
    ///    weren't ingested yet, or on harnesses where the parent emitted
    ///    progress separately), AND
    ///  - Layer 3 reverse-lookup resolved a `child_session_id`, AND
    ///  - The corresponding `agent-*.jsonl` exists AND its file mtime is
    ///    older than the configured grace window (default: 30s — a heuristic
    ///    "the child has stopped writing").
    ///
    /// Defensive: failure detection is impossible from meta+jsonl alone, so
    /// Layer 5 always emits `ok:true`. Layer 1 (when it fires) and Layer 2
    /// (hook-recorded `status:"error"`) remain the authoritative paths for
    /// distinguishing failed dispatches.
    #[test]
    fn layer5_synthesizes_subagent_return_when_child_completed_and_layer1_missed() {
        let td = TempDir::new().unwrap();
        let proj = td.path().join("-Users-x-project");
        std::fs::create_dir_all(&proj).unwrap();
        // Parent has the dispatch but NO matching tool_result (Layer 1 will
        // not fire). Layer 3 will resolve the child via meta description.
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_l5","input":{"description":"do work B","prompt":"do work B and stuff"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"parent-l5","cwd":"/no/such"}"#;
        write_jsonl(&proj, "parent-l5.jsonl", &[dispatch]);
        let meta_dir = proj.join("parent-l5").join("subagents");
        std::fs::create_dir_all(&meta_dir).unwrap();
        let meta = r#"{"agentType":"qa","description":"do work B","agentId":"agent-l5"}"#;
        std::fs::write(meta_dir.join("agent-l5.meta.json"), meta).unwrap();
        // Child jsonl carries some content (a final assistant message).
        let child_line = r#"{"isSidechain":true,"type":"assistant","message":{"content":[{"text":"all done","type":"text"}]},"uuid":"c-final","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"parent-l5"}"#;
        let child_path = meta_dir.join("agent-l5.jsonl");
        std::fs::write(&child_path, format!("{}\n", child_line)).unwrap();
        // Backdate the child jsonl mtime to look "stable" (>30s old).
        let stale = std::time::SystemTime::now() - std::time::Duration::from_secs(120);
        let _ = filetime::set_file_mtime(
            &child_path,
            filetime::FileTime::from_system_time(stale),
        );

        let idx = SessionIndex::new();
        let (_f, _s) = idx.scan_root(td.path());
        let spans = idx.get_spans("parent-l5", None);
        let returns: Vec<_> = spans
            .iter()
            .filter_map(|s| match &s.action {
                AgentAction::SubagentReturn { ok, parent_span_id, .. } => {
                    Some((*ok, parent_span_id.clone()))
                }
                _ => None,
            })
            .collect();
        assert_eq!(returns.len(), 1, "Layer 5 must synthesize exactly one return");
        assert!(returns[0].0, "Layer 5 always emits ok=true");
        assert_eq!(returns[0].1, "u-disp", "synthesized return points back to dispatch uuid");
    }

    /// Layer 5 must NOT synthesize a return when the child jsonl was modified
    /// recently (the child may still be running — premature "done" would be
    /// a false positive).
    #[test]
    fn layer5_does_not_synthesize_when_child_recently_modified() {
        let td = TempDir::new().unwrap();
        let proj = td.path().join("-Users-x-project");
        std::fs::create_dir_all(&proj).unwrap();
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_l5b","input":{"description":"do work C","prompt":"do work C"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"parent-l5b","cwd":"/no/such"}"#;
        write_jsonl(&proj, "parent-l5b.jsonl", &[dispatch]);
        let meta_dir = proj.join("parent-l5b").join("subagents");
        std::fs::create_dir_all(&meta_dir).unwrap();
        std::fs::write(
            meta_dir.join("agent-l5b.meta.json"),
            r#"{"agentType":"dev","description":"do work C","agentId":"agent-l5b"}"#,
        )
        .unwrap();
        // Fresh mtime (just now) → considered live.
        std::fs::write(meta_dir.join("agent-l5b.jsonl"), "{}\n").unwrap();

        let idx = SessionIndex::new();
        let (_f, _s) = idx.scan_root(td.path());
        let spans = idx.get_spans("parent-l5b", None);
        let count = spans
            .iter()
            .filter(|s| matches!(s.action, AgentAction::SubagentReturn { .. }))
            .count();
        assert_eq!(count, 0, "must not synthesize while child is recently active");
    }

    /// Layer 5 must NOT overwrite an existing Layer-1 return (Layer 1 wins).
    #[test]
    fn layer5_respects_existing_layer1_return() {
        let td = TempDir::new().unwrap();
        let proj = td.path().join("-Users-x-project");
        std::fs::create_dir_all(&proj).unwrap();
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_l5c","input":{"description":"do work D","prompt":"do work D"},"name":"Agent","type":"tool_use"}]},"uuid":"u-disp","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"parent-l5c","cwd":"/no/such"}"#;
        // Add a tool_result that is_error:true — Layer 1 emits ok:false.
        let result = r#"{"isSidechain":false,"type":"user","message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"toolu_l5c","is_error":true,"content":"oops"}]},"uuid":"u-res","timestamp":"2026-04-22T10:58:31.000Z","sessionId":"parent-l5c"}"#;
        write_jsonl(&proj, "parent-l5c.jsonl", &[dispatch, result]);
        let meta_dir = proj.join("parent-l5c").join("subagents");
        std::fs::create_dir_all(&meta_dir).unwrap();
        std::fs::write(
            meta_dir.join("agent-l5c.meta.json"),
            r#"{"agentType":"qa","description":"do work D","agentId":"agent-l5c"}"#,
        )
        .unwrap();
        let cpath = meta_dir.join("agent-l5c.jsonl");
        std::fs::write(&cpath, "{}\n").unwrap();
        let stale = std::time::SystemTime::now() - std::time::Duration::from_secs(120);
        let _ = filetime::set_file_mtime(&cpath, filetime::FileTime::from_system_time(stale));

        let idx = SessionIndex::new();
        let (_f, _s) = idx.scan_root(td.path());
        let spans = idx.get_spans("parent-l5c", None);
        let returns: Vec<_> = spans
            .iter()
            .filter_map(|s| match &s.action {
                AgentAction::SubagentReturn { ok, .. } => Some(*ok),
                _ => None,
            })
            .collect();
        assert_eq!(returns.len(), 1, "must not duplicate the Layer-1 return");
        assert!(!returns[0], "Layer 1's ok=false must survive (Layer 5 must not overwrite)");
    }

    /// Defensive: missing files / unreadable directories must NOT crash the
    /// resolver. AC9 (Layer 5 graceful degradation).
    #[test]
    fn resolve_links_degrades_gracefully_when_no_join_sources_exist() {
        let td = TempDir::new().unwrap();
        let dispatch = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"toolu_x","input":{"description":"sub","prompt":"x","subagent_type":"agent"},"name":"Agent","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"sd","cwd":"/definitely/missing/path/abc"}"#;
        let path = write_jsonl(td.path(), "sd.jsonl", &[dispatch]);
        let idx = SessionIndex::new();
        // Should not panic.
        idx.ingest_file(&path);
        let spans = idx.get_spans("sd", None);
        let disp = spans
            .iter()
            .find_map(|s| match &s.action {
                AgentAction::SubagentDispatch { agent_type, .. } => Some(agent_type.clone()),
                _ => None,
            })
            .expect("expected dispatch span");
        // No join source available → falls through to whatever the parser had.
        assert_eq!(disp, "agent");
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
