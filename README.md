# agent-viz

A small desktop app that visualizes running Claude Code agents on your machine in real time.

It reads from `~/.claude/`:

- `sessions/<pid>.json` — currently running Claude Code instances
- `projects/<encoded-cwd>/<sessionId>.jsonl` — full conversation + tool-call transcripts
- `todos/<sessionId>-...json` — agent todo lists

No telemetry, no network. Pure local file watching.

## Stack

- **Tauri 2** (Rust) — native shell + filesystem access
- **React + TypeScript + Vite** — UI

## Develop

```bash
bun install
bun run tauri dev
```

## Build

```bash
bun run tauri build
```

The `.app` / `.dmg` lands in `src-tauri/target/release/bundle/`.

## Roadmap

- [ ] Hook integration: register a `PostToolUse` hook so events stream via socket instead of polling
- [ ] Per-session token + cost view
- [ ] Tree view for sub-agents (Task tool)
- [ ] Replay timeline scrubber for ended sessions

## License

MIT
