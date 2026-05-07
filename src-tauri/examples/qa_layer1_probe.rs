//! Dump first 5 SubagentReturn spans from session 448b1f38 as JSON exactly as IPC would.
use agent_viz_lib::model::AgentAction;
use agent_viz_lib::session_index::SessionIndex;
use std::path::PathBuf;

fn main() {
    let root = PathBuf::from("/Users/mengxionghan/.claude/projects/-Users-mengxionghan-workspace-agent-viz");
    let idx = SessionIndex::new();
    let _ = idx.scan_root(&root);
    let sid = "448b1f38-c099-44e8-a68f-e422fcc03de7";
    let spans = idx.get_spans(sid, None);
    println!("total spans for {sid}: {}", spans.len());
    let returns: Vec<_> = spans.iter().filter(|s| matches!(s.action, AgentAction::SubagentReturn{..})).collect();
    let dispatches: Vec<_> = spans.iter().filter(|s| matches!(s.action, AgentAction::SubagentDispatch{..})).collect();
    println!("dispatches: {}, returns: {}", dispatches.len(), returns.len());
    for sp in returns.iter().take(3) {
        println!("RET: {}", serde_json::to_string(sp).unwrap());
    }
    for sp in dispatches.iter().take(3) {
        println!("DISP: {}", serde_json::to_string(sp).unwrap());
    }
}
