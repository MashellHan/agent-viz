// agent-viz: visualize running Claude Code agents from ~/.claude/
use serde::{Deserialize, Serialize};
use std::fs;
use std::path::PathBuf;

fn claude_dir() -> Option<PathBuf> {
    dirs::home_dir().map(|h| h.join(".claude"))
}

#[derive(Serialize, Deserialize, Debug, Clone)]
struct LiveSession {
    pid: u32,
    #[serde(rename = "sessionId")]
    session_id: String,
    cwd: String,
    #[serde(rename = "startedAt")]
    started_at: i64,
    #[serde(default)]
    kind: String,
    #[serde(default)]
    entrypoint: String,
    #[serde(default)]
    alive: bool,
}

/// Check if a process with given pid is alive (unix: kill -0).
#[cfg(unix)]
fn is_alive(pid: u32) -> bool {
    unsafe { libc::kill(pid as i32, 0) == 0 }
}
#[cfg(not(unix))]
fn is_alive(_pid: u32) -> bool {
    true
}

#[tauri::command]
fn list_live_sessions() -> Result<Vec<LiveSession>, String> {
    let dir = claude_dir().ok_or("no home")?.join("sessions");
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut out = vec![];
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let path = entry.path();
        if path.extension().map(|e| e != "json").unwrap_or(true) {
            continue;
        }
        let txt = match fs::read_to_string(&path) {
            Ok(t) => t,
            Err(_) => continue,
        };
        if let Ok(mut s) = serde_json::from_str::<LiveSession>(&txt) {
            s.alive = is_alive(s.pid);
            out.push(s);
        }
    }
    out.sort_by_key(|s| -s.started_at);
    Ok(out)
}

#[derive(Serialize, Debug, Clone)]
struct TranscriptEvent {
    ts: Option<String>,
    role: Option<String>,
    kind: String, // "message" | "tool_use" | "tool_result" | "other"
    summary: String,
}

/// Read last N events from a session jsonl. cwd is the original cwd of the session;
/// we encode it the same way Claude Code does (replace `/` with `-`).
#[tauri::command]
fn read_transcript(cwd: String, session_id: String, limit: usize) -> Result<Vec<TranscriptEvent>, String> {
    let encoded = cwd.replace('/', "-");
    let path = claude_dir()
        .ok_or("no home")?
        .join("projects")
        .join(&encoded)
        .join(format!("{session_id}.jsonl"));
    if !path.exists() {
        return Ok(vec![]);
    }
    let txt = fs::read_to_string(&path).map_err(|e| e.to_string())?;
    let mut events = vec![];
    for line in txt.lines() {
        let v: serde_json::Value = match serde_json::from_str(line) {
            Ok(v) => v,
            Err(_) => continue,
        };
        let ts = v.get("timestamp").and_then(|x| x.as_str()).map(String::from);
        let msg = v.get("message");
        let role = msg.and_then(|m| m.get("role")).and_then(|x| x.as_str()).map(String::from);

        let (kind, summary) = if let Some(content) = msg.and_then(|m| m.get("content")) {
            if let Some(arr) = content.as_array() {
                let mut k = "message".to_string();
                let mut s = String::new();
                for item in arr {
                    let t = item.get("type").and_then(|x| x.as_str()).unwrap_or("");
                    match t {
                        "tool_use" => {
                            k = "tool_use".into();
                            let name = item.get("name").and_then(|x| x.as_str()).unwrap_or("?");
                            s = format!("→ {name}");
                        }
                        "tool_result" => {
                            k = "tool_result".into();
                            s = "← result".into();
                        }
                        "text" => {
                            let txt = item.get("text").and_then(|x| x.as_str()).unwrap_or("");
                            s = txt.chars().take(200).collect();
                        }
                        _ => {}
                    }
                    if !s.is_empty() {
                        break;
                    }
                }
                (k, s)
            } else if let Some(text) = content.as_str() {
                ("message".into(), text.chars().take(200).collect())
            } else {
                ("other".into(), String::new())
            }
        } else {
            ("other".into(), String::new())
        };

        events.push(TranscriptEvent { ts, role, kind, summary });
    }
    let n = events.len();
    let start = n.saturating_sub(limit);
    Ok(events.into_iter().skip(start).collect())
}

#[derive(Serialize, Debug, Clone)]
struct TodoItem {
    content: String,
    status: String,
    #[serde(rename = "activeForm")]
    active_form: Option<String>,
}

#[tauri::command]
fn read_todos(session_id: String) -> Result<Vec<TodoItem>, String> {
    let dir = claude_dir().ok_or("no home")?.join("todos");
    if !dir.exists() {
        return Ok(vec![]);
    }
    // todo files are named "<sessionId>-agent-<sessionId>.json" or similar; match by prefix
    for entry in fs::read_dir(&dir).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();
        if name.starts_with(&session_id) {
            let txt = fs::read_to_string(entry.path()).map_err(|e| e.to_string())?;
            #[derive(Deserialize)]
            struct Wrap {
                #[serde(default)]
                content: String,
                #[serde(default)]
                status: String,
                #[serde(default, rename = "activeForm")]
                active_form: Option<String>,
            }
            // file is either a top-level array or an object with "todos"
            let v: serde_json::Value = serde_json::from_str(&txt).map_err(|e| e.to_string())?;
            let arr = v.as_array().cloned().or_else(|| {
                v.get("todos").and_then(|t| t.as_array()).cloned()
            });
            if let Some(arr) = arr {
                let items: Vec<TodoItem> = arr
                    .into_iter()
                    .filter_map(|x| {
                        let w: Wrap = serde_json::from_value(x).ok()?;
                        Some(TodoItem {
                            content: w.content,
                            status: w.status,
                            active_form: w.active_form,
                        })
                    })
                    .collect();
                return Ok(items);
            }
        }
    }
    Ok(vec![])
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .invoke_handler(tauri::generate_handler![
            list_live_sessions,
            read_transcript,
            read_todos
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
