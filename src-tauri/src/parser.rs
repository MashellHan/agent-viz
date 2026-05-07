//! Parses one Claude Code jsonl entry into our normalized `Span` shape.
//!
//! Empirical schema notes (verified against real `~/.claude/projects/`,
//! Claude Code versions 2.1.76 and 2.1.89):
//!
//! Top-level `type` values observed:
//!   - `"user"`         → user message OR a tool_result wrapper
//!   - `"assistant"`    → text / thinking / tool_use content array
//!   - `"system"`       → meta entries (subtype `stop_hook_summary`,
//!                        `turn_duration`, `compact_boundary`, …)
//!   - `"queue-operation"` → background queue housekeeping (skipped)
//!   - `"file-history-snapshot"` → editor cache (skipped)
//!   - `"last-prompt"`  → cli memo (skipped)
//!   - `"summary"`      → recap (skipped — handled by hook bridge in v0.5)
//!
//! Tool naming (Q2):
//!   - Skill is literally a tool named `"Skill"` with `input.skill` / `input.args`
//!   - MCP tools have name pattern `mcp__<server>__<tool>`
//!   - Subagent dispatch is the `"Agent"` tool (NOT `"Task"` in current builds)
//!
//! We tolerate unknown variants — they collapse to `AgentAction::Unknown`
//! with a `reason` string. The session's `unparsed_count` surfaces how many.

use crate::model::{AgentAction, Span, TodoItem, TokenUsage};
use serde_json::Value;

/// Outcome of parsing one jsonl line. `Skip` covers entries we deliberately
/// drop (queue-operation, file-history-snapshot, …) — these are not errors.
pub enum ParseOutcome {
    Span(Box<Span>),
    Skip,
}

/// Parse one jsonl line. Returns `None` on malformed JSON; otherwise either
/// a Span or a Skip directive.
#[tracing::instrument(skip_all, fields(name = "parser.parse_line", len = line.len()))]
pub fn parse_line(line: &str) -> Option<ParseOutcome> {
    let v: Value = serde_json::from_str(line).ok()?;
    Some(parse_value(v))
}

pub fn parse_value(v: Value) -> ParseOutcome {
    let ty = v.get("type").and_then(|x| x.as_str()).unwrap_or("");

    // Drop entries that aren't user-relevant actions.
    match ty {
        "queue-operation" | "file-history-snapshot" | "last-prompt" | "summary" => {
            return ParseOutcome::Skip;
        }
        _ => {}
    }

    let session_id = v
        .get("sessionId")
        .and_then(|x| x.as_str())
        .unwrap_or("")
        .to_string();
    let id = v
        .get("uuid")
        .and_then(|x| x.as_str())
        .unwrap_or("")
        .to_string();
    let parent_id = v
        .get("parentUuid")
        .and_then(|x| x.as_str())
        .map(String::from);
    let timestamp = parse_iso_to_ms(v.get("timestamp").and_then(|x| x.as_str()).unwrap_or(""));
    let is_sidechain = v
        .get("isSidechain")
        .and_then(|x| x.as_bool())
        .unwrap_or(false);
    let model = v
        .get("message")
        .and_then(|m| m.get("model"))
        .and_then(|x| x.as_str())
        .map(String::from);
    let token_usage = v
        .get("message")
        .and_then(|m| m.get("usage"))
        .and_then(parse_usage);
    let duration_ms = v
        .get("durationMs")
        .and_then(|x| x.as_u64());

    let action = match ty {
        "user" => parse_user(&v),
        "assistant" => parse_assistant(&v),
        "system" => parse_system(&v),
        "progress" => parse_progress(&v),
        other => AgentAction::Unknown {
            reason: format!("unrecognized top-level type {:?}", other),
            raw_type: other.to_string(),
        },
    };

    let span = Span {
        id,
        parent_id,
        session_id,
        timestamp,
        duration_ms,
        is_sidechain,
        token_usage,
        model,
        action,
        raw: v,
    };
    ParseOutcome::Span(Box::new(span))
}

/// `"2026-04-22T10:58:29.101Z"` → ms epoch. Returns 0 on parse failure.
fn parse_iso_to_ms(s: &str) -> i64 {
    chrono::DateTime::parse_from_rfc3339(s)
        .map(|d| d.timestamp_millis())
        .unwrap_or(0)
}

fn parse_usage(u: &Value) -> Option<TokenUsage> {
    Some(TokenUsage {
        input: u.get("input_tokens").and_then(|x| x.as_u64()).unwrap_or(0),
        output: u.get("output_tokens").and_then(|x| x.as_u64()).unwrap_or(0),
        cache_read: u
            .get("cache_read_input_tokens")
            .and_then(|x| x.as_u64())
            .unwrap_or(0),
        cache_create: u
            .get("cache_creation_input_tokens")
            .and_then(|x| x.as_u64())
            .unwrap_or(0),
    })
}

fn parse_user(v: &Value) -> AgentAction {
    let is_meta = v.get("isMeta").and_then(|x| x.as_bool()).unwrap_or(false);
    let msg = match v.get("message") {
        Some(m) => m,
        None => {
            return AgentAction::Unknown {
                reason: "user entry missing message".into(),
                raw_type: "user".into(),
            };
        }
    };
    let content = msg.get("content");
    // String content → straight user message.
    if let Some(s) = content.and_then(|c| c.as_str()) {
        return AgentAction::UserMessage {
            text: s.to_string(),
            is_meta,
        };
    }
    // Array content → may include tool_result; we fold tool_result into the
    // ToolOther / specific-tool span via the matching tool_use's id.
    // For the basic case, if there's a single text item, treat as user message.
    if let Some(arr) = content.and_then(|c| c.as_array()) {
        // Tool result entries appear here as `{type:"tool_result", tool_use_id, content}`
        // We surface them as a `tool_other` Unknown variant marker — the
        // session-level joiner will reconcile them with their tool_use parent
        // (out of scope for v0.2; we keep raw available for future joining).
        if arr.iter().any(|i| i.get("type").and_then(|t| t.as_str()) == Some("tool_result")) {
            // Find the first tool_result and surface it.
            //
            // subagent-status-and-roster-fix Layer 1: we now preserve
            // `tool_use_id` and the structured `is_error` flag in the
            // ToolOther's `input` so the session-level joiner
            // (`SessionIndex::join_subagent_returns`) can promote
            // tool_results paired with `Agent`/`Task` dispatches into
            // first-class `AgentAction::SubagentReturn` spans.
            //
            // We do NOT decide here whether the tool_result belongs to a
            // subagent dispatch — that requires knowledge of the matching
            // tool_use's `name`, which is on a different jsonl line.
            let tr = arr
                .iter()
                .find(|i| i.get("type").and_then(|t| t.as_str()) == Some("tool_result"))
                .unwrap();
            let tool_use_id = tr.get("tool_use_id").and_then(|x| x.as_str()).unwrap_or("");
            let is_error = tr.get("is_error").and_then(|x| x.as_bool()).unwrap_or(false);
            let result_text = tool_result_to_string(tr.get("content"));
            return AgentAction::ToolOther {
                tool_name: "tool_result".into(),
                input: serde_json::json!({
                    "tool_use_id": tool_use_id,
                    "is_error": is_error,
                }),
                output: Some(serde_json::Value::String(result_text)),
                ok: !is_error,
            };
        }
        // Fallback: if first item is text, treat as user message
        if let Some(text) = arr
            .iter()
            .find_map(|i| {
                if i.get("type").and_then(|t| t.as_str()) == Some("text") {
                    i.get("text").and_then(|t| t.as_str()).map(String::from)
                } else {
                    None
                }
            })
        {
            return AgentAction::UserMessage { text, is_meta };
        }
    }
    AgentAction::Unknown {
        reason: "user entry with unrecognized content shape".into(),
        raw_type: "user".into(),
    }
}

fn tool_result_to_string(c: Option<&Value>) -> String {
    match c {
        None => String::new(),
        Some(Value::String(s)) => s.clone(),
        Some(Value::Array(arr)) => arr
            .iter()
            .filter_map(|i| i.get("text").and_then(|t| t.as_str()).map(String::from))
            .collect::<Vec<_>>()
            .join("\n"),
        Some(other) => other.to_string(),
    }
}

fn parse_assistant(v: &Value) -> AgentAction {
    let msg = match v.get("message") {
        Some(m) => m,
        None => {
            return AgentAction::Unknown {
                reason: "assistant entry missing message".into(),
                raw_type: "assistant".into(),
            };
        }
    };
    let content = msg.get("content").and_then(|c| c.as_array());
    let arr = match content {
        Some(a) => a,
        None => {
            return AgentAction::Unknown {
                reason: "assistant.message.content is not an array".into(),
                raw_type: "assistant".into(),
            };
        }
    };
    // Pick the first salient content item — prefer tool_use > thinking > text.
    if let Some(tu) = arr
        .iter()
        .find(|i| i.get("type").and_then(|t| t.as_str()) == Some("tool_use"))
    {
        return parse_tool_use(tu);
    }
    if let Some(th) = arr
        .iter()
        .find(|i| i.get("type").and_then(|t| t.as_str()) == Some("thinking"))
    {
        return AgentAction::AssistantThinking {
            text: th
                .get("thinking")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
        };
    }
    if let Some(t) = arr
        .iter()
        .find(|i| i.get("type").and_then(|t| t.as_str()) == Some("text"))
    {
        return AgentAction::AssistantText {
            text: t
                .get("text")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
        };
    }
    AgentAction::Unknown {
        reason: "assistant entry with no recognized content item".into(),
        raw_type: "assistant".into(),
    }
}

fn parse_tool_use(tu: &Value) -> AgentAction {
    let name = tu.get("name").and_then(|x| x.as_str()).unwrap_or("");
    let input = tu.get("input").cloned().unwrap_or(Value::Null);
    // MCP detection (Q2): `mcp__<server>__<tool>`.
    if let Some(rest) = name.strip_prefix("mcp__") {
        let mut parts = rest.splitn(2, "__");
        let server = parts.next().unwrap_or("").to_string();
        let tool = parts.next().unwrap_or("").to_string();
        return AgentAction::McpToolCall {
            server,
            tool,
            args: input,
            result: None,
            ok: true,
        };
    }
    match name {
        "Skill" => {
            let skill_name = input
                .get("skill")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string();
            AgentAction::SkillInvoke {
                skill_name,
                args: input,
            }
        }
        "Bash" => AgentAction::Bash {
            command: input
                .get("command")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            description: input
                .get("description")
                .and_then(|x| x.as_str())
                .map(String::from),
            exit_code: None,
            stdout: None,
            stderr: None,
            timed_out: false,
        },
        "Read" => AgentAction::FileRead {
            file_path: input
                .get("file_path")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            offset: input.get("offset").and_then(|x| x.as_u64()),
            limit: input.get("limit").and_then(|x| x.as_u64()),
            bytes_returned: None,
        },
        "Edit" => AgentAction::FileEdit {
            file_path: input
                .get("file_path")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            old_string: input
                .get("old_string")
                .and_then(|x| x.as_str())
                .map(String::from),
            new_string: input
                .get("new_string")
                .and_then(|x| x.as_str())
                .map(String::from),
            diff: None,
            replace_all: input
                .get("replace_all")
                .and_then(|x| x.as_bool())
                .unwrap_or(false),
        },
        "Write" => AgentAction::FileWrite {
            file_path: input
                .get("file_path")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            bytes_written: input
                .get("content")
                .and_then(|x| x.as_str())
                .map(|s| s.len() as u64),
        },
        "Grep" => AgentAction::Grep {
            pattern: input
                .get("pattern")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            path: input.get("path").and_then(|x| x.as_str()).map(String::from),
            match_count: None,
        },
        "Glob" => AgentAction::Glob {
            pattern: input
                .get("pattern")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            path: input.get("path").and_then(|x| x.as_str()).map(String::from),
            match_count: None,
        },
        "WebFetch" => AgentAction::WebFetch {
            url: input
                .get("url")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            ok: true,
        },
        "WebSearch" => AgentAction::WebSearch {
            query: input
                .get("query")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            result_count: None,
        },
        "TodoWrite" | "TaskUpdate" => {
            let todos = input
                .get("todos")
                .and_then(|t| t.as_array())
                .map(|arr| {
                    arr.iter()
                        .filter_map(|t| {
                            Some(TodoItem {
                                content: t.get("content")?.as_str()?.to_string(),
                                status: t.get("status")?.as_str()?.to_string(),
                                active_form: t
                                    .get("activeForm")
                                    .and_then(|x| x.as_str())
                                    .map(String::from),
                            })
                        })
                        .collect()
                })
                .unwrap_or_default();
            AgentAction::TodoUpdate { todos }
        }
        // Subagent dispatch — `Agent` (modern) or `Task` (legacy).
        "Agent" | "Task" => AgentAction::SubagentDispatch {
            // The jsonl entry does NOT carry the child session UUID; the
            // sub-agent runs in the same file (sidechain) or in
            // <sid>/subagents/agent-*.jsonl. The session-level joiner
            // (`SessionIndex::resolve_subagent_links`) populates this
            // field from the hook-driven `dispatches.jsonl` table or
            // from `<sid>/subagents/agent-*.meta.json` reverse-lookup.
            child_session_id: None,
            agent_type: input
                .get("subagent_type")
                .or_else(|| input.get("description"))
                .and_then(|x| x.as_str())
                .unwrap_or("agent")
                .to_string(),
            prompt: input
                .get("prompt")
                .and_then(|x| x.as_str())
                .unwrap_or("")
                .to_string(),
            tool_use_id: tu
                .get("id")
                .and_then(|x| x.as_str())
                .map(String::from),
        },
        other => AgentAction::ToolOther {
            tool_name: other.to_string(),
            input,
            output: None,
            ok: true,
        },
    }
}

fn parse_system(v: &Value) -> AgentAction {
    let subtype = v
        .get("subtype")
        .and_then(|x| x.as_str())
        .unwrap_or("system");
    // Most system entries are hook-related. Surface them as hook_fired so the
    // UI's pink "HOOK" pill renders, with the subtype as the event name.
    AgentAction::HookFired {
        hook_event: subtype.to_string(),
        payload: v.clone(),
    }
}

/// `progress` entries carry hook telemetry; we surface them as hook_fired
/// using the inner `data.hookEvent` (e.g. "PostToolUse") when present.
fn parse_progress(v: &Value) -> AgentAction {
    let data = v.get("data");
    let hook_event = data
        .and_then(|d| d.get("hookEvent"))
        .and_then(|x| x.as_str())
        .or_else(|| data.and_then(|d| d.get("type")).and_then(|x| x.as_str()))
        .unwrap_or("progress")
        .to_string();
    AgentAction::HookFired {
        hook_event,
        payload: data.cloned().unwrap_or(Value::Null),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse_one(s: &str) -> Span {
        match parse_line(s).unwrap() {
            ParseOutcome::Span(b) => *b,
            ParseOutcome::Skip => panic!("expected Span, got Skip"),
        }
    }

    #[test]
    fn skips_file_history_snapshot() {
        let line = r#"{"type":"file-history-snapshot","messageId":"x"}"#;
        assert!(matches!(parse_line(line), Some(ParseOutcome::Skip)));
    }

    #[test]
    fn skips_queue_operation() {
        let line = r#"{"type":"queue-operation","operation":"enqueue"}"#;
        assert!(matches!(parse_line(line), Some(ParseOutcome::Skip)));
    }

    #[test]
    fn skips_summary() {
        let line = r#"{"type":"summary","summary":"x"}"#;
        assert!(matches!(parse_line(line), Some(ParseOutcome::Skip)));
    }

    #[test]
    fn parses_user_message_string_content() {
        let line = r#"{"parentUuid":null,"isSidechain":false,"type":"user","message":{"role":"user","content":"hello"},"uuid":"u1","timestamp":"2026-04-22T10:58:29.101Z","sessionId":"s1"}"#;
        let span = parse_one(line);
        assert_eq!(span.id, "u1");
        assert_eq!(span.session_id, "s1");
        assert!(!span.is_sidechain);
        match span.action {
            AgentAction::UserMessage { text, is_meta } => {
                assert_eq!(text, "hello");
                assert!(!is_meta);
            }
            other => panic!("wrong variant: {:?}", other),
        }
    }

    #[test]
    fn parses_assistant_text() {
        let line = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"text":"hi","type":"text"}],"model":"claude-opus-4-7","usage":{"input_tokens":10,"output_tokens":2,"cache_read_input_tokens":0,"cache_creation_input_tokens":0}},"uuid":"u2","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s1"}"#;
        let span = parse_one(line);
        assert_eq!(span.model.as_deref(), Some("claude-opus-4-7"));
        assert_eq!(span.token_usage.as_ref().unwrap().input, 10);
        match span.action {
            AgentAction::AssistantText { text } => assert_eq!(text, "hi"),
            other => panic!("wrong variant: {:?}", other),
        }
    }

    #[test]
    fn parses_assistant_thinking() {
        let line = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"thinking":"hmm","type":"thinking"}]},"uuid":"u3","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s1"}"#;
        let span = parse_one(line);
        match span.action {
            AgentAction::AssistantThinking { text } => assert_eq!(text, "hmm"),
            other => panic!("wrong variant: {:?}", other),
        }
    }

    #[test]
    fn parses_bash_tool() {
        let line = r#"{"isSidechain":false,"type":"assistant","message":{"content":[{"id":"t1","input":{"command":"ls -la","description":"list"},"name":"Bash","type":"tool_use"}]},"uuid":"u4","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s1"}"#;
        let span = parse_one(line);
        match span.action {
            AgentAction::Bash { command, description, .. } => {
                assert_eq!(command, "ls -la");
                assert_eq!(description.as_deref(), Some("list"));
            }
            other => panic!("wrong variant: {:?}", other),
        }
    }

    #[test]
    fn parses_read_edit_write() {
        let read = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"file_path":"/a","offset":1,"limit":50},"name":"Read","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(read).action {
            AgentAction::FileRead { file_path, offset, limit, .. } => {
                assert_eq!(file_path, "/a");
                assert_eq!(offset, Some(1));
                assert_eq!(limit, Some(50));
            }
            other => panic!("{:?}", other),
        }
        let edit = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"file_path":"/b","old_string":"x","new_string":"y","replace_all":true},"name":"Edit","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(edit).action {
            AgentAction::FileEdit { file_path, old_string, new_string, replace_all, .. } => {
                assert_eq!(file_path, "/b");
                assert_eq!(old_string.as_deref(), Some("x"));
                assert_eq!(new_string.as_deref(), Some("y"));
                assert!(replace_all);
            }
            other => panic!("{:?}", other),
        }
        let write = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"file_path":"/c","content":"hello"},"name":"Write","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(write).action {
            AgentAction::FileWrite { file_path, bytes_written } => {
                assert_eq!(file_path, "/c");
                assert_eq!(bytes_written, Some(5));
            }
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn parses_grep_glob_web() {
        for (name, raw, check) in [
            (
                "Grep",
                r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"pattern":"foo","path":"/x"},"name":"Grep","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#,
                "Grep" as &str,
            ),
            (
                "Glob",
                r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"pattern":"**/*.rs"},"name":"Glob","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#,
                "Glob",
            ),
            (
                "WebFetch",
                r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"url":"https://x"},"name":"WebFetch","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#,
                "WebFetch",
            ),
            (
                "WebSearch",
                r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"query":"foo"},"name":"WebSearch","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#,
                "WebSearch",
            ),
        ] {
            let span = parse_one(raw);
            match (&span.action, check) {
                (AgentAction::Grep { pattern, .. }, "Grep") => assert_eq!(pattern, "foo"),
                (AgentAction::Glob { pattern, .. }, "Glob") => assert_eq!(pattern, "**/*.rs"),
                (AgentAction::WebFetch { url, .. }, "WebFetch") => assert_eq!(url, "https://x"),
                (AgentAction::WebSearch { query, .. }, "WebSearch") => assert_eq!(query, "foo"),
                _ => panic!("variant mismatch for {}", name),
            }
        }
    }

    #[test]
    fn parses_skill_first_class() {
        // Q2: Skill is literally a tool named "Skill" with input.skill / input.args.
        let line = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"skill":"feature","args":"do x"},"name":"Skill","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::SkillInvoke { skill_name, .. } => assert_eq!(skill_name, "feature"),
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn parses_mcp_first_class() {
        // Q2: mcp__server__tool naming convention.
        let line = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"x":1},"name":"mcp__experimentation__list_scorecards","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::McpToolCall { server, tool, .. } => {
                assert_eq!(server, "experimentation");
                assert_eq!(tool, "list_scorecards");
            }
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn parses_subagent_dispatch_via_agent_tool() {
        let line = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"description":"sub","prompt":"do it","subagent_type":"dev"},"name":"Agent","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::SubagentDispatch { agent_type, prompt, .. } => {
                assert_eq!(agent_type, "dev");
                assert_eq!(prompt, "do it");
            }
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn unknown_tool_falls_back_to_tool_other() {
        let line = r#"{"type":"assistant","message":{"content":[{"id":"t","input":{"foo":1},"name":"CustomLinter","type":"tool_use"}]},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::ToolOther { tool_name, .. } => assert_eq!(tool_name, "CustomLinter"),
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn unknown_top_level_falls_back_to_unknown() {
        let line = r#"{"type":"v3-msg","uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::Unknown { reason, raw_type } => {
                assert!(reason.contains("v3-msg"));
                assert_eq!(raw_type, "v3-msg");
            }
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn malformed_json_returns_none() {
        assert!(parse_line("{not json").is_none());
    }

    #[test]
    fn system_subtype_becomes_hook_fired() {
        let line = r#"{"type":"system","subtype":"stop_hook_summary","hookCount":1,"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::HookFired { hook_event, .. } => assert_eq!(hook_event, "stop_hook_summary"),
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn progress_becomes_hook_fired_with_inner_event() {
        let line = r#"{"type":"progress","data":{"type":"hook_progress","hookEvent":"PostToolUse","hookName":"PostToolUse:Bash"},"uuid":"u","timestamp":"2026-04-22T10:58:30.000Z","sessionId":"s"}"#;
        match parse_one(line).action {
            AgentAction::HookFired { hook_event, .. } => assert_eq!(hook_event, "PostToolUse"),
            other => panic!("{:?}", other),
        }
    }

    #[test]
    fn iso_timestamp_parses_to_ms() {
        assert_eq!(
            parse_iso_to_ms("2026-04-22T10:58:29.101Z"),
            1776855509101
        );
        assert_eq!(parse_iso_to_ms("garbage"), 0);
    }
}
