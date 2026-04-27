//! #[ignore] — exports a real merged-session JSON for the swimlane fixture.
//! Run with: cargo test --release --test diagnose_iter3 -- --ignored --nocapture

use agent_viz_lib::session_index::SessionIndex;
use std::path::PathBuf;

#[test]
#[ignore]
fn dump_eyeguard_parent_with_subagents() {
    let home = std::env::var("HOME").expect("HOME");
    let root = PathBuf::from(home).join(".claude/projects");
    let idx = SessionIndex::new();
    let started = std::time::Instant::now();
    let (files, sessions) = idx.scan_root(&root);
    eprintln!("scanned {files} files / {sessions} sessions in {:?}", started.elapsed());

    // Find a session with at least one subagent_dispatch AND >=1 sidechain span.
    let mut best: Option<(String, usize, usize)> = None;
    for s in idx.list_sessions() {
        let spans = idx.get_spans(&s.id, None);
        let dispatches = spans
            .iter()
            .filter(|sp| matches!(sp.action, agent_viz_lib::model::AgentAction::SubagentDispatch { .. }))
            .count();
        let sidechains = spans.iter().filter(|sp| sp.is_sidechain).count();
        if dispatches > 0 && sidechains > 0 {
            let score = dispatches + sidechains;
            if best.as_ref().map_or(true, |b| score > b.1 + b.2) {
                best = Some((s.id.clone(), dispatches, sidechains));
            }
        }
    }
    let (sid, d, sc) = best.expect("expected at least one merged parent session");
    eprintln!("best session: {sid} — {d} dispatches, {sc} sidechain spans");
    let session = idx
        .list_sessions()
        .into_iter()
        .find(|s| s.id == sid)
        .unwrap();
    let spans = idx.get_spans(&sid, None);
    eprintln!("total spans: {}", spans.len());

    let out = serde_json::json!({
        "session": session,
        "spans": spans,
    });
    let path = "/tmp/iter3-real-session.json";
    std::fs::write(path, serde_json::to_vec_pretty(&out).unwrap()).unwrap();
    eprintln!("wrote {path}");
}
