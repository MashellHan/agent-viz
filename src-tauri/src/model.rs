//! Canonical Session / Span / AgentAction types.
//!
//! These mirror the TypeScript interfaces in `src/types/agent.ts`. The serde
//! camelCase rename gives us field names that match the TS contract on the
//! wire — so a TS consumer just calls `invoke<Session[]>(...)` and gets the
//! shape it expects.
//!
//! Schema source of truth: `docs/features/session-foundation/00-spec.md`.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Session {
    pub id: String,
    /// Provenance of the session jsonl. v0.2 only emits `"claude-code"`,
    /// but the field is `String` (not `&'static str`) so a future adapter
    /// can construct a `Session { source: "codex-cli".into(), .. }` without
    /// changing this type. See AC 11 + 03-tech.md § Iteration 2.
    pub source: String,
    pub cwd: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub git_branch: Option<String>,
    pub started_at: i64,        // ms epoch
    pub last_activity_at: i64,  // ms epoch
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ended_at: Option<i64>,  // heuristic — never sticky (see Q3)
    pub span_count: usize,
    pub unparsed_count: usize,  // Q1: surface partial-parse honestly
    pub file_path: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub jsonl_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TokenUsage {
    pub input: u64,
    pub output: u64,
    pub cache_read: u64,
    pub cache_create: u64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Span {
    pub id: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub parent_id: Option<String>,
    pub session_id: String,
    pub timestamp: i64, // ms epoch
    #[serde(skip_serializing_if = "Option::is_none")]
    pub duration_ms: Option<u64>,
    pub is_sidechain: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub token_usage: Option<TokenUsage>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub model: Option<String>,
    pub action: AgentAction,
    /// Raw original entry — kept so future features can recover fields we
    /// didn't lift, without re-reading files. (Langfuse "immutable
    /// observation" lesson.)
    pub raw: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "snake_case")]
pub enum AgentAction {
    UserMessage { text: String, is_meta: bool },
    AssistantText { text: String },
    AssistantThinking { text: String },

    FileRead {
        file_path: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        offset: Option<u64>,
        #[serde(skip_serializing_if = "Option::is_none")]
        limit: Option<u64>,
        #[serde(skip_serializing_if = "Option::is_none")]
        bytes_returned: Option<u64>,
    },
    FileEdit {
        file_path: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        old_string: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        new_string: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        diff: Option<String>,
        replace_all: bool,
    },
    FileWrite {
        file_path: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        bytes_written: Option<u64>,
    },
    Bash {
        command: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        description: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        exit_code: Option<i32>,
        #[serde(skip_serializing_if = "Option::is_none")]
        stdout: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        stderr: Option<String>,
        timed_out: bool,
    },
    Grep {
        pattern: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        path: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        match_count: Option<u64>,
    },
    Glob {
        pattern: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        path: Option<String>,
        #[serde(skip_serializing_if = "Option::is_none")]
        match_count: Option<u64>,
    },
    TodoUpdate { todos: Vec<TodoItem> },
    WebFetch { url: String, ok: bool },
    WebSearch {
        query: String,
        #[serde(skip_serializing_if = "Option::is_none")]
        result_count: Option<u64>,
    },

    McpToolCall {
        server: String,
        tool: String,
        args: serde_json::Value,
        #[serde(skip_serializing_if = "Option::is_none")]
        result: Option<serde_json::Value>,
        ok: bool,
    },
    SkillInvoke {
        skill_name: String,
        args: serde_json::Value,
    },
    SubagentDispatch {
        #[serde(skip_serializing_if = "Option::is_none")]
        child_session_id: Option<String>,
        agent_type: String,
        prompt: String,
    },
    SubagentReturn {
        parent_span_id: String,
        ok: bool,
        #[serde(skip_serializing_if = "Option::is_none")]
        result_preview: Option<String>,
    },

    HookFired { hook_event: String, payload: serde_json::Value },

    ToolOther {
        tool_name: String,
        input: serde_json::Value,
        #[serde(skip_serializing_if = "Option::is_none")]
        output: Option<serde_json::Value>,
        ok: bool,
    },
    Unknown { reason: String, raw_type: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct TodoItem {
    pub content: String,
    pub status: String, // "pending" | "in_progress" | "completed"
    #[serde(skip_serializing_if = "Option::is_none")]
    pub active_form: Option<String>,
}
