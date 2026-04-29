//! Bounded tail-from-EOF jsonl reader for the Flow live cockpit cold render.
//!
//! Spec contract (flow-live-activity AC4): opening ⌘1 Flow on a session whose
//! backing jsonl is ≥ 50 MB MUST NOT read more than ~256 KB from disk during
//! the initial render. The legacy `get_session_spans` IPC returns the full
//! in-memory cache, which transports the entire span history over the IPC
//! boundary on every cockpit attach — even though the cockpit only wants the
//! most recent N spans. This module provides the bounded alternative.
//!
//! Algorithm:
//!   1. `seek(SeekFrom::End(-max_bytes))` (or 0 if file smaller than budget).
//!   2. If we seeked into the middle of a line, discard bytes up to and
//!      including the next `\n` (partial first line is unparseable JSON).
//!   3. Stream `read_line` to EOF, parse each complete line via the existing
//!      `parser::parse_line`.
//!   4. Return the LAST `max_spans` parsed spans plus the number of disk
//!      bytes actually consumed (the AC4 budget assertion key).
//!
//! Hard guarantee: `bytes_read <= max_bytes`. The skip-partial-first-line
//! step counts toward the budget — there is no way to read more than we
//! seeked past, by construction.

use crate::model::Span;
use crate::parser::{parse_line, ParseOutcome};
use std::fs::File;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom};
use std::path::Path;

/// Default cold-render budget per spec § 4.2.
pub const DEFAULT_MAX_BYTES: u64 = 256 * 1024; // 256 KB
/// Default cold-render span cap per spec § 4.2 + AC5.
pub const DEFAULT_MAX_SPANS: usize = 500;

#[derive(Debug, Clone)]
pub struct TailReadResult {
    pub spans: Vec<Span>,
    /// Total bytes physically read from disk during this call. Frontend perf
    /// instrumentation surfaces this as `useLiveFlowStore.bytesRead`.
    pub bytes_read: u64,
    /// File size at read time. Useful for QA assertions ("we capped 50 MB
    /// down to 256 KB"). Not exposed to TS yet.
    pub file_size: u64,
    /// True when we seeked into the middle of a line and had to drop a
    /// partial leading line. Diagnostic only.
    pub trimmed_partial_head: bool,
}

/// Read up to `max_bytes` from the end of `path`, parse complete jsonl lines,
/// and return the LAST `max_spans` parsed spans. The byte budget is hard:
/// the returned `bytes_read` is guaranteed `<= max_bytes`.
///
/// Errors collapse to an empty result with `bytes_read = 0` — the caller
/// (Flow cockpit) treats absence as "no recent activity" rather than crashing.
pub fn read_tail_spans(path: &Path, max_bytes: u64, max_spans: usize) -> TailReadResult {
    let mut file = match File::open(path) {
        Ok(f) => f,
        Err(_) => return empty(),
    };
    let file_size = match file.metadata() {
        Ok(m) => m.len(),
        Err(_) => return empty(),
    };
    if file_size == 0 || max_bytes == 0 || max_spans == 0 {
        return TailReadResult {
            spans: Vec::new(),
            bytes_read: 0,
            file_size,
            trimmed_partial_head: false,
        };
    }

    // Seek to file_size - max_bytes (clamped to 0 if file smaller than budget).
    let read_window = max_bytes.min(file_size);
    let start_offset = file_size - read_window;
    if file.seek(SeekFrom::Start(start_offset)).is_err() {
        return empty();
    }

    // Read exactly `read_window` bytes — this is our hard budget. We use
    // `take()` to ensure we never consume more than the budget, even if the
    // BufReader's internal buffering would otherwise round up.
    let mut buf = Vec::with_capacity(read_window as usize);
    let mut limited = (&mut file).take(read_window);
    if limited.read_to_end(&mut buf).is_err() {
        return empty();
    }
    let bytes_read = buf.len() as u64;

    // Find first newline; everything before it is a partial line we cannot
    // safely parse (unless we started exactly at offset 0).
    let mut trimmed_partial_head = false;
    let parse_start: usize = if start_offset == 0 {
        0
    } else if let Some(nl_pos) = buf.iter().position(|&b| b == b'\n') {
        trimmed_partial_head = nl_pos + 1 < buf.len();
        nl_pos + 1
    } else {
        // No newline in our window at all → the entire window is one
        // partial line. Nothing parseable.
        return TailReadResult {
            spans: Vec::new(),
            bytes_read,
            file_size,
            trimmed_partial_head: true,
        };
    };

    // Parse line-by-line. Use BufReader over the buffer slice so we get the
    // same `read_line` behavior as the SessionIndex full-scan path.
    let reader = BufReader::new(&buf[parse_start..]);
    let mut spans: Vec<Span> = Vec::new();
    for line_res in reader.lines() {
        let line = match line_res {
            Ok(l) => l,
            Err(_) => continue,
        };
        if line.is_empty() {
            continue;
        }
        match parse_line(&line) {
            Some(ParseOutcome::Span(s)) => spans.push(*s),
            Some(ParseOutcome::Skip) => {}
            None => {
                // Malformed JSON — silently skip. The full-scan path keeps
                // an unparsed_count; we don't surface that here because the
                // cockpit isn't authoritative, just "show me the recent
                // ones".
            }
        }
    }

    // Cap to last `max_spans` (the cockpit only renders the live window).
    if spans.len() > max_spans {
        let drop_n = spans.len() - max_spans;
        spans.drain(0..drop_n);
    }

    TailReadResult {
        spans,
        bytes_read,
        file_size,
        trimmed_partial_head,
    }
}

fn empty() -> TailReadResult {
    TailReadResult {
        spans: Vec::new(),
        bytes_read: 0,
        file_size: 0,
        trimmed_partial_head: false,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::TempDir;

    const USER_LINE: &str = r#"{"parentUuid":null,"isSidechain":false,"type":"user","message":{"role":"user","content":"hello"},"uuid":"u1","timestamp":"2026-04-22T10:58:29.101Z","sessionId":"sess1","cwd":"/tmp/x","gitBranch":"main"}"#;

    fn write_lines(dir: &Path, name: &str, lines: &[String]) -> std::path::PathBuf {
        let path = dir.join(name);
        let mut f = File::create(&path).unwrap();
        for l in lines {
            writeln!(f, "{}", l).unwrap();
        }
        path
    }

    #[test]
    fn returns_empty_for_missing_file() {
        let r = read_tail_spans(Path::new("/no/such/file.jsonl"), 1024, 10);
        assert_eq!(r.bytes_read, 0);
        assert!(r.spans.is_empty());
    }

    #[test]
    fn small_file_reads_all() {
        let td = TempDir::new().unwrap();
        let path = write_lines(td.path(), "s.jsonl", &[USER_LINE.to_string(), USER_LINE.replace("u1", "u2")]);
        let r = read_tail_spans(&path, 1024 * 1024, 100);
        assert_eq!(r.spans.len(), 2);
        assert!(r.bytes_read > 0);
        assert!(r.bytes_read <= r.file_size);
        assert!(!r.trimmed_partial_head);
    }

    #[test]
    fn budget_is_hard_cap() {
        // Synthesize a 50 MB jsonl (as required by AC4) and assert
        // bytes_read <= 256 KB.
        let td = TempDir::new().unwrap();
        let path = td.path().join("big.jsonl");
        let mut f = File::create(&path).unwrap();
        // 50 MB / ~250 bytes per line = ~200_000 lines.
        let mut written: u64 = 0;
        let target: u64 = 50 * 1024 * 1024;
        let mut i = 0u64;
        while written < target {
            let line = USER_LINE.replace("u1", &format!("u{}", i));
            writeln!(f, "{}", line).unwrap();
            written += line.len() as u64 + 1;
            i += 1;
        }
        drop(f);
        let file_size = std::fs::metadata(&path).unwrap().len();
        assert!(file_size >= target, "fixture should be >= 50 MB");

        let max_bytes: u64 = 256 * 1024;
        let r = read_tail_spans(&path, max_bytes, 500);
        // The hard guarantee — this is the AC4 contract.
        assert!(
            r.bytes_read <= max_bytes,
            "bytes_read ({}) must be <= max_bytes ({})",
            r.bytes_read,
            max_bytes
        );
        // We should still get *some* spans out of the tail.
        assert!(!r.spans.is_empty(), "should parse at least one tail span");
        // And we should be honest about having dropped a partial head.
        assert!(r.trimmed_partial_head, "50 MB file with 256 KB window must have skipped a partial leading line");
        // Cap honored.
        assert!(r.spans.len() <= 500);
    }

    #[test]
    fn caps_to_max_spans() {
        let td = TempDir::new().unwrap();
        let mut lines: Vec<String> = Vec::new();
        for i in 0..50 {
            lines.push(USER_LINE.replace("u1", &format!("u{}", i)));
        }
        let path = write_lines(td.path(), "s.jsonl", &lines);
        let r = read_tail_spans(&path, 10 * 1024 * 1024, 10);
        assert_eq!(r.spans.len(), 10);
        // Should be the LAST 10.
        let last_id = &r.spans[r.spans.len() - 1].id;
        assert_eq!(last_id, "u49");
    }

    #[test]
    fn skips_partial_leading_line_when_seeking_mid_file() {
        let td = TempDir::new().unwrap();
        // 5 lines, ~250 bytes each → ~1250 bytes total. Budget 600 bytes
        // forces a mid-file seek.
        let mut lines: Vec<String> = Vec::new();
        for i in 0..5 {
            lines.push(USER_LINE.replace("u1", &format!("u{}", i)));
        }
        let path = write_lines(td.path(), "s.jsonl", &lines);
        let r = read_tail_spans(&path, 600, 100);
        assert!(r.bytes_read <= 600);
        // We should have parsed at least 1 line (the tail), not 5.
        assert!(!r.spans.is_empty());
        assert!(r.spans.len() < 5);
        assert!(r.trimmed_partial_head);
    }
}
