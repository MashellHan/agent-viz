//! AgentHub Tauri backend.
//!
//! Architecture:
//!   - `model`         — Session / Span / AgentAction (the canonical schema).
//!   - `parser`        — jsonl entry → Span; tolerant; unknown variants
//!                       collapse to AgentAction::Unknown.
//!   - `session_index` — RwLock<HashMap<sid, (Session, Vec<Span>)>>; the
//!                       in-memory store. Pure derivation, no SQLite (Q5).
//!   - `watcher`       — notify-debouncer-full → re-ingest changed files →
//!                       Tauri events.
//!   - This file       — IPC commands + setup.

pub mod model;
mod parser;
pub mod perf;
pub mod session_index;
pub mod tail_reader;
mod watcher;

use crate::model::{Session, Span};
use crate::session_index::SessionIndex;
use std::sync::Arc;
use tauri::Manager;

struct AppState {
    index: Arc<SessionIndex>,
}

/// perf-monitoring iter-1 (AC1, AC7): wire the always-on fmt subscriber and,
/// when the `dev-profiling` Cargo feature is on, the tracing-tracy layer.
/// Idempotent — duplicate calls (re-entry from tests) are silently ignored.
fn init_tracing() {
    use tracing_subscriber::prelude::*;
    let env_filter = tracing_subscriber::EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("agenthub_lib=info,info"));

    let stderr_layer = tracing_subscriber::fmt::layer().with_target(false);

    // PERFLOG: tee to /tmp/agent-viz-perf.log so measurements survive the
    // macOS Tauri shell stdout/stderr → /dev/null redirect (dev mode forks
    // the binary as a GUI app and detaches its stdio).
    let file_layer = tracing_subscriber::fmt::layer()
        .with_target(false)
        .with_ansi(false)
        .with_writer(|| {
            std::fs::OpenOptions::new()
                .create(true)
                .append(true)
                .open("/tmp/agent-viz-perf.log")
                .unwrap_or_else(|_| std::fs::File::create("/dev/null").unwrap())
        });

    #[cfg(feature = "dev-profiling")]
    let registry = tracing_subscriber::registry()
        .with(env_filter)
        .with(stderr_layer)
        .with(file_layer)
        .with(tracing_tracy::TracyLayer::default());
    #[cfg(not(feature = "dev-profiling"))]
    let registry = tracing_subscriber::registry()
        .with(env_filter)
        .with(stderr_layer)
        .with(file_layer);

    let _ = registry.try_init();
}

#[tauri::command]
#[tracing::instrument(skip_all, fields(name = "ipc.list_sessions"))]
fn list_sessions(state: tauri::State<AppState>) -> Vec<Session> {
    let t0 = std::time::Instant::now();
    let out = state.index.list_sessions();
    perflog_write(&format!(
        "list_sessions returned={} elapsed_ms={}",
        out.len(),
        t0.elapsed().as_millis()
    ));
    out
}

#[tauri::command]
#[tracing::instrument(skip_all, fields(name = "ipc.get_session_spans", session_id = %session_id, since = ?since))]
fn get_session_spans(
    state: tauri::State<AppState>,
    session_id: String,
    since: Option<i64>,
) -> Vec<Span> {
    let t0 = std::time::Instant::now();
    let out = state.index.get_spans(&session_id, since);
    perflog_write(&format!(
        "get_session_spans sid={} spans={} elapsed_ms={}",
        &session_id[..session_id.len().min(8)],
        out.len(),
        t0.elapsed().as_millis()
    ));
    out
}

/// Bounded tail-from-EOF read for the Flow live cockpit cold render
/// (flow-live-activity AC4). Reads at most `max_bytes` from the END of the
/// session's jsonl, parses complete lines, returns the last `max_spans`
/// parsed spans plus the actual `bytes_read` so the cockpit can assert the
/// budget held.
///
/// Defaults (when caller passes `None`): 256 KB / 500 spans, per spec § 4.2.
#[tauri::command]
#[tracing::instrument(skip_all, fields(name = "ipc.get_session_tail", session_id = %session_id, max_bytes = ?max_bytes, max_spans = ?max_spans))]
fn get_session_tail(
    state: tauri::State<AppState>,
    session_id: String,
    max_bytes: Option<u64>,
    max_spans: Option<usize>,
) -> SessionTailPayload {
    let cap_bytes = max_bytes.unwrap_or(crate::tail_reader::DEFAULT_MAX_BYTES);
    let cap_spans = max_spans.unwrap_or(crate::tail_reader::DEFAULT_MAX_SPANS);
    let path = match state.index.file_path_for_session(&session_id) {
        Some(p) => p,
        None => {
            return SessionTailPayload {
                spans: Vec::new(),
                bytes_read: 0,
                file_size: 0,
                trimmed_partial_head: false,
            };
        }
    };
    let res = crate::tail_reader::read_tail_spans(&path, cap_bytes, cap_spans);
    // AC4 guard — fail loud in dev if the reader ever overshoots its budget.
    debug_assert!(
        res.bytes_read <= cap_bytes,
        "tail reader overshot byte budget ({} > {})",
        res.bytes_read,
        cap_bytes
    );
    SessionTailPayload {
        spans: res.spans,
        bytes_read: res.bytes_read,
        file_size: res.file_size,
        trimmed_partial_head: res.trimmed_partial_head,
    }
}

#[derive(serde::Serialize)]
#[serde(rename_all = "camelCase")]
struct SessionTailPayload {
    spans: Vec<Span>,
    bytes_read: u64,
    file_size: u64,
    trimmed_partial_head: bool,
}

/// Batch primer used by the swimlane: one IPC fetches recent spans for N
/// lanes. Returns sessionId → Vec<Span>; sessions with no spans newer than
/// `since_ms` are omitted from the map.
#[tauri::command]
fn get_recent_spans(
    state: tauri::State<AppState>,
    session_ids: Vec<String>,
    since_ms: i64,
) -> std::collections::HashMap<String, Vec<Span>> {
    state.index.get_recent_spans(&session_ids, since_ms)
}

/// Force a full re-scan of the projects root. Returns (files, sessions).
#[tauri::command]
fn rescan(state: tauri::State<AppState>) -> Result<(usize, usize), String> {
    let root = watcher::default_root().ok_or("no home dir")?;
    if !root.exists() {
        return Ok((0, 0));
    }
    Ok(state.index.scan_root(&root))
}

/// replay-page-refactor-v2 — list canonical agent role names by enumerating
/// `<cwd>/.claude/agents/*.md`. Returns the file stems (without `.md`) so
/// the renderer can render one card per role. The renderer applies the
/// canonical-order + alphabetical-extras sort itself (`roleRoster.ts`); on
/// any error this command returns an empty Vec and the renderer falls back
/// to the hardcoded canonical 5.
///
/// Read-only, one-shot — meant to be called once at app startup and cached.
#[tauri::command]
#[tracing::instrument(skip_all, fields(name = "ipc.list_agent_roles"))]
fn list_agent_roles() -> Vec<String> {
    let cwd = match std::env::current_dir() {
        Ok(p) => p,
        Err(_) => return Vec::new(),
    };
    let agents_dir = cwd.join(".claude").join("agents");
    let entries = match std::fs::read_dir(&agents_dir) {
        Ok(it) => it,
        Err(_) => return Vec::new(),
    };
    let mut out = Vec::new();
    for entry in entries.flatten() {
        let path = entry.path();
        if path.extension().and_then(|s| s.to_str()) != Some("md") {
            continue;
        }
        if let Some(stem) = path.file_stem().and_then(|s| s.to_str()) {
            let trimmed = stem.trim();
            if !trimmed.is_empty() {
                out.push(trimmed.to_string());
            }
        }
    }
    out
}

/// PERFLOG bridge — frontend writes a single line to the shared log file.
/// Lets us interleave TS-side timings with Rust tracing on one wall clock.
#[tauri::command]
fn perflog(msg: String) {
    perflog_write(&format!("[FE] {msg}"));
}

/// Direct file appender that bypasses tracing. Used by everything we want
/// to guarantee lands in /tmp/agent-viz-perf.log regardless of subscriber state.
fn perflog_write(msg: &str) {
    use std::io::Write;
    if let Ok(mut f) = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open("/tmp/agent-viz-perf.log")
    {
        let _ = writeln!(
            f,
            "[RS] {} {}",
            chrono::Local::now().format("%H:%M:%S%.3f"),
            msg
        );
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    // PERFLOG: bypass tracing entirely for the launch marker so we can verify
    // the file path actually works before the subscriber is in play.
    {
        use std::io::Write;
        if let Ok(mut f) = std::fs::OpenOptions::new()
            .create(true)
            .append(true)
            .open("/tmp/agent-viz-perf.log")
        {
            let _ = writeln!(
                f,
                "[RS] {} launch.run_called",
                chrono::Local::now().format("%H:%M:%S%.3f")
            );
        }
    }
    // perf-monitoring iter-1 (spec AC1): always-on tracing fmt subscriber so
    // tracing::info! / warn! actually surface in `cargo tauri dev`. Tracy
    // layer is opt-in via the `dev-profiling` Cargo feature (AC7).
    init_tracing();
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let index = SessionIndex::new();
            // Initial scan synchronously so the first list_sessions() call has
            // data. (Spec AC: < 2s for ≤500 sessions.)
            if let Some(root) = watcher::default_root() {
                if root.exists() {
                    let started = std::time::Instant::now();
                    let (files, sessions) = index.scan_root(&root);
                    let elapsed = started.elapsed();
                    perflog_write(&format!(
                        "initial_scan files={} sessions={} elapsed_ms={}",
                        files,
                        sessions,
                        elapsed.as_millis()
                    ));
                    tracing::info!(
                        "initial scan: {files} jsonl files → {sessions} sessions in {:?}",
                        elapsed
                    );
                }
                // Then start the live watcher.
                watcher::spawn_watcher(app.handle().clone(), index.clone(), root);
            }
            app.manage(AppState { index });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            list_sessions,
            get_session_spans,
            get_session_tail,
            get_recent_spans,
            rescan,
            list_agent_roles,
            crate::perf::get_perf_buffer,
            perflog
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
