//! Perf benchmark: scan_root over the real `~/.claude/projects/`.
//!
//! Run with: `cargo test --release --test perf_real_corpus -- --nocapture --ignored`
//! Marked `#[ignore]` so CI-style `cargo test` doesn't touch user data.

use agent_viz_lib::session_index::SessionIndex;

#[test]
#[ignore]
fn scan_real_corpus() {
    let home = dirs::home_dir().expect("no home");
    let root = home.join(".claude").join("projects");
    if !root.exists() {
        eprintln!("skip: {} does not exist", root.display());
        return;
    }
    let idx = SessionIndex::new();
    let started = std::time::Instant::now();
    let (files, sessions) = idx.scan_root(&root);
    let elapsed = started.elapsed();
    let list = idx.list_sessions();
    let total_spans: usize = list.iter().map(|s| s.span_count).sum();
    let total_unparsed: usize = list.iter().map(|s| s.unparsed_count).sum();
    let unparsed_pct = if total_spans + total_unparsed > 0 {
        100.0 * total_unparsed as f64 / (total_spans + total_unparsed) as f64
    } else {
        0.0
    };
    eprintln!("=== agent-viz scan_root benchmark ===");
    eprintln!("  files scanned   : {files}");
    eprintln!("  sessions        : {sessions}");
    eprintln!("  total spans     : {total_spans}");
    eprintln!("  unparsed spans  : {total_unparsed} ({unparsed_pct:.2}%)");
    eprintln!("  elapsed         : {:?}", elapsed);
    eprintln!(
        "  per session     : {:.2} ms",
        elapsed.as_secs_f64() * 1000.0 / sessions.max(1) as f64
    );
}
