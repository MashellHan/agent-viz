//! agent-viz Tauri backend.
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
        .unwrap_or_else(|_| tracing_subscriber::EnvFilter::new("agent_viz_lib=info,info"));
    let fmt_layer = tracing_subscriber::fmt::layer().with_target(false);

    #[cfg(feature = "dev-profiling")]
    let registry = tracing_subscriber::registry()
        .with(env_filter)
        .with(fmt_layer)
        .with(tracing_tracy::TracyLayer::default());
    #[cfg(not(feature = "dev-profiling"))]
    let registry = tracing_subscriber::registry().with(env_filter).with(fmt_layer);

    let _ = registry.try_init();
}

#[tauri::command]
#[tracing::instrument(skip_all, fields(name = "ipc.list_sessions"))]
fn list_sessions(state: tauri::State<AppState>) -> Vec<Session> {
    state.index.list_sessions()
}

#[tauri::command]
#[tracing::instrument(skip_all, fields(name = "ipc.get_session_spans", session_id = %session_id, since = ?since))]
fn get_session_spans(
    state: tauri::State<AppState>,
    session_id: String,
    since: Option<i64>,
) -> Vec<Span> {
    state.index.get_spans(&session_id, since)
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

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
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
                    tracing::info!(
                        "initial scan: {files} jsonl files → {sessions} sessions in {:?}",
                        started.elapsed()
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
            get_recent_spans,
            rescan,
            crate::perf::get_perf_buffer
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
