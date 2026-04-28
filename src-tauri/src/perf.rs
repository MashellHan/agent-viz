//! perf-monitoring · Layer-1 Rust ring buffer.
//!
//! Always-on (per spec §4.1): no Cargo feature gate. Overhead is one
//! parking_lot mutex acquire + one VecDeque push, bounded at 256 slots.
//!
//! The frontend HUD polls `get_perf_buffer` every 1 s (PerfHud.tsx). Rust
//! call-sites that want to record a phase call `emit_phase(name, ms)` from
//! anywhere; the AppHandle is *not* required (the buffer is process-global)
//! but if one is provided we also emit a `perf://phase` Tauri event so a
//! future "live perf stream" listener can subscribe without polling.
//!
//! Phase-naming convention mirrors the TS side: `<surface>.<step>`,
//! snake_case, ≤ 24 chars. We do not enforce the cap here — the TS side
//! clamps on read so a buggy Rust call-site never crashes the HUD.

use parking_lot::Mutex;
use serde::Serialize;
use std::collections::VecDeque;
use std::sync::OnceLock;
use std::time::{SystemTime, UNIX_EPOCH};

/// Bounded ring capacity. Mirrors `PERF_BUFFER_CAPACITY` in src/perf/store.ts.
pub const PERF_BUFFER_CAPACITY: usize = 256;

/// One recorded phase event. Field names are snake_case so serde_json output
/// matches the `RustPerfEvent` interface declared in src/perf/PerfHud.tsx.
#[derive(Debug, Clone, Serialize)]
pub struct PerfEvent {
    pub name: String,
    pub duration_ms: f64,
    pub recorded_at_ms: i64,
}

fn buffer() -> &'static Mutex<VecDeque<PerfEvent>> {
    static BUFFER: OnceLock<Mutex<VecDeque<PerfEvent>>> = OnceLock::new();
    BUFFER.get_or_init(|| Mutex::new(VecDeque::with_capacity(PERF_BUFFER_CAPACITY)))
}

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as i64)
        .unwrap_or(0)
}

/// Append a phase to the ring buffer. If `app` is supplied, also fan-out a
/// `perf://phase` Tauri event for any subscribed JS listener. The event arm
/// is best-effort — emit failures are ignored so a closed window never
/// crashes a Rust hot path.
pub fn emit_phase<R: tauri::Runtime>(app: Option<&tauri::AppHandle<R>>, name: &str, duration_ms: f64) {
    let ev = PerfEvent {
        name: name.to_string(),
        duration_ms,
        recorded_at_ms: now_ms(),
    };
    {
        let mut buf = buffer().lock();
        if buf.len() >= PERF_BUFFER_CAPACITY {
            buf.pop_front();
        }
        buf.push_back(ev.clone());
    }
    if let Some(handle) = app {
        // Best-effort fan-out. The HUD currently polls; this is here so a
        // future "live stream" subscriber doesn't need a backend change.
        let _ = tauri::Emitter::emit(handle, "perf://phase", &ev);
    }
}

/// Convenience for hot-path call-sites that don't have an AppHandle in
/// scope (e.g., parser inner loops). Skips the Tauri event fan-out.
pub fn emit_phase_local(name: &str, duration_ms: f64) {
    let ev = PerfEvent {
        name: name.to_string(),
        duration_ms,
        recorded_at_ms: now_ms(),
    };
    let mut buf = buffer().lock();
    if buf.len() >= PERF_BUFFER_CAPACITY {
        buf.pop_front();
    }
    buf.push_back(ev);
}

/// Tauri command consumed by `src/perf/PerfHud.tsx` once per second.
#[tauri::command]
pub fn get_perf_buffer() -> Vec<PerfEvent> {
    buffer().lock().iter().cloned().collect()
}

/// Test helper. Drops every event; preserves the OnceLock instance.
#[cfg(test)]
pub fn reset_for_tests() {
    buffer().lock().clear();
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn ring_buffer_caps_at_capacity() {
        reset_for_tests();
        for i in 0..(PERF_BUFFER_CAPACITY + 50) {
            emit_phase_local(&format!("t.{}", i), i as f64);
        }
        let snap = get_perf_buffer();
        assert_eq!(snap.len(), PERF_BUFFER_CAPACITY);
        // Oldest should be t.50 (the first 50 popped off the front).
        assert_eq!(snap[0].name, "t.50");
        assert_eq!(snap[snap.len() - 1].name, format!("t.{}", PERF_BUFFER_CAPACITY + 49));
    }

    #[test]
    fn duration_is_preserved() {
        reset_for_tests();
        emit_phase_local("phase.x", 12.5);
        let snap = get_perf_buffer();
        assert_eq!(snap.len(), 1);
        assert!((snap[0].duration_ms - 12.5).abs() < 1e-9);
    }
}
