//! File-watcher loop: notify-debouncer-full streams events for the projects
//! root, and we re-ingest changed jsonl files into the SessionIndex, then
//! emit a Tauri event so the frontend can refresh.

use crate::session_index::SessionIndex;
use notify::{RecursiveMode, Watcher};
use notify_debouncer_full::new_debouncer;
use std::path::{Path, PathBuf};
use std::sync::Arc;
use std::time::Duration;
use tauri::{AppHandle, Emitter};

pub fn spawn_watcher(app: AppHandle, index: Arc<SessionIndex>, root: PathBuf) {
    std::thread::spawn(move || {
        let (tx, rx) = std::sync::mpsc::channel();
        let mut debouncer = match new_debouncer(Duration::from_millis(250), None, tx) {
            Ok(d) => d,
            Err(e) => {
                tracing::warn!("notify init failed: {e}");
                return;
            }
        };
        if let Err(e) = debouncer
            .watcher()
            .watch(&root, RecursiveMode::Recursive)
        {
            tracing::warn!("watch failed for {}: {e}", root.display());
            return;
        }

        for events in rx.iter().flatten() {
            let mut touched: Vec<PathBuf> = Vec::new();
            for ev in events {
                for p in ev.event.paths {
                    if p.extension().and_then(|e| e.to_str()) == Some("jsonl") {
                        touched.push(p);
                    }
                }
            }
            touched.sort();
            touched.dedup();
            for p in touched {
                if let Some(sid) = index.refresh_file(&p) {
                    let _ = app.emit("session-updated", &sid);
                }
            }
            // Also emit a coarse list-changed signal so the left pane reorders.
            let _ = app.emit("session-list-changed", ());
        }
    });
}

/// Default Claude Code projects root: `~/.claude/projects/`
pub fn default_root() -> Option<PathBuf> {
    dirs::home_dir().map(|h| h.join(".claude").join("projects"))
}

#[allow(dead_code)]
pub fn root_or_default(p: Option<&Path>) -> Option<PathBuf> {
    p.map(PathBuf::from).or_else(default_root)
}
