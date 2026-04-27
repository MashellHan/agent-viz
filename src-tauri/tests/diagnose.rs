use agent_viz_lib::session_index::SessionIndex;
use agent_viz_lib::model::AgentAction;
use std::collections::HashMap;

#[test]
#[ignore]
fn diagnose_unknown_variants() {
    let home = dirs::home_dir().expect("no home");
    let root = home.join(".claude").join("projects");
    if !root.exists() {
        return;
    }
    let idx = SessionIndex::new();
    idx.scan_root(&root);
    let mut counts: HashMap<String, usize> = HashMap::new();
    let mut unknown_reasons: HashMap<String, usize> = HashMap::new();
    for s in idx.list_sessions() {
        for span in idx.get_spans(&s.id, None) {
            let key = match &span.action {
                AgentAction::UserMessage { .. } => "user_message",
                AgentAction::AssistantText { .. } => "assistant_text",
                AgentAction::AssistantThinking { .. } => "assistant_thinking",
                AgentAction::FileRead { .. } => "file_read",
                AgentAction::FileEdit { .. } => "file_edit",
                AgentAction::FileWrite { .. } => "file_write",
                AgentAction::Bash { .. } => "bash",
                AgentAction::Grep { .. } => "grep",
                AgentAction::Glob { .. } => "glob",
                AgentAction::TodoUpdate { .. } => "todo_update",
                AgentAction::WebFetch { .. } => "web_fetch",
                AgentAction::WebSearch { .. } => "web_search",
                AgentAction::McpToolCall { .. } => "mcp_tool_call",
                AgentAction::SkillInvoke { .. } => "skill_invoke",
                AgentAction::SubagentDispatch { .. } => "subagent_dispatch",
                AgentAction::SubagentReturn { .. } => "subagent_return",
                AgentAction::HookFired { .. } => "hook_fired",
                AgentAction::ToolOther { tool_name, .. } => {
                    *counts.entry(format!("tool_other/{}", tool_name)).or_default() += 1;
                    continue;
                }
                AgentAction::Unknown { reason, .. } => {
                    *unknown_reasons.entry(reason.clone()).or_default() += 1;
                    "unknown"
                }
            };
            *counts.entry(key.to_string()).or_default() += 1;
        }
    }
    let mut sorted: Vec<_> = counts.into_iter().collect();
    sorted.sort_by_key(|(_, v)| std::cmp::Reverse(*v));
    eprintln!("=== variant distribution ===");
    for (k, v) in &sorted {
        eprintln!("  {:>8}  {}", v, k);
    }
    eprintln!("=== unknown reasons ===");
    let mut ur: Vec<_> = unknown_reasons.into_iter().collect();
    ur.sort_by_key(|(_, v)| std::cmp::Reverse(*v));
    for (k, v) in ur.iter().take(20) {
        eprintln!("  {:>8}  {}", v, k);
    }
}
