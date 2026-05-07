# inspector-row-detail — 02-design

> Designer: 2026-05-07. Hotfix design for the Inspector transcript-row
> content-density gap. Surgical: zero new colors, zero new motion, zero new
> DESIGN-SYSTEM tokens. Reuses the **Terminal-style action line** pattern
> already codified in DESIGN-SYSTEM.md §Replay-specific tokens (lines
> 1960-2012). Resolves Q-DESIGN-1/2/3/4. Confirms PM's 120-char defensive
> cap, recommends adjusted visual treatment (CSS ellipsis at column width
> handles the actual visible cutoff — see §Truncation).

---

## 0. Resolutions to PM's open questions

### Q-DESIGN-1 — Mono vs. sans for line 2 → **kind-aware (mono for path/cmd, sans for prose), with the table below as canon**

PM's bias was kind-aware; I confirm it. Three reasons it's not just a stylistic preference:

1. **The user named the failure as "terminal 显示的更具体".** The surfaces they want to feel terminal-like are the ones rendering paths, commands, args. Forcing prose previews (`SUBAGENT_DISPATCH` natural-language prompt, `SUBAGENT_RETURN` result message, `WEB_SEARCH` query, `TODO_UPDATE` items) into mono would make those rows feel *less* like prose without making them feel *more* like a shell — a worse-of-both-worlds outcome.
2. **Variable-width text in mono is wasteful.** `--type-mono` at 12px averages ~7.2 px/glyph in SF Mono vs. ~6.0 px/glyph for `--type-body` at 13px. A natural-language sentence renders ~20% fewer characters before ellipsis in mono. For prompts and queries — the kinds where actually reading the words is the goal — mono actively reduces information density.
3. **Precedent already locked.** The `CurrentActionBlock` Row B (left column, just shipped in `replay-content-density`) uses mono *for the action line as a whole* — but it has no prose-only kinds: every Row B is `KindLabel(args)` where `KindLabel` is a verb (mono is fine). Inspector rows include thinking/prompt previews; PM's table correctly splits them. Designer holds the same line.

We are NOT adopting full-row monospace (option a) because the prose kinds suffer. We are NOT adopting "label sans + value mono span" (option b) because line 2 here is *only* the value — the label already lives on line 1 in the existing chrome. We adopt the per-kind boolean (option matching PM table) and apply it via a single `data-mono` attribute on the row's preview div.

### Q-DESIGN-2 — `tool_other` formatter salience when `toolName` is empty → **first-non-empty input key with stable priority order, never the first arbitrary key**

PM's bias of "first key:value" is correct in spirit but `JSON.stringify` of an object literal in JS does NOT preserve a useful ordering across all engines / payload shapes. We need a deterministic priority:

1. **Priority list of "salient input keys" (first non-empty wins):**
   `command` → `pattern` → `query` → `path` → `filePath` → `file_path` → `url` → `prompt` → `description` → `name` → `text` → `content`
2. **If none of the priority keys hit:** take the first key in `Object.keys(input)` order whose value is a non-empty string, number, or boolean (skip nested objects/arrays — they're never readable on one line).
3. **If even that misses:** fall back to `JSON.stringify(input).slice(0, 80)`. This is the absolute last-resort branch; QA expects to see this only on truly anomalous payloads.
4. **The literal word `tool` is forbidden as line 2 content** (AC7 in the spec).

Render as: `<key>: <value-clip-60>` with `<key>` rendered in `--text-secondary` and `<value-clip-60>` in `--text-primary`, both in `--type-mono`. A subtle `:` separator (regular ASCII, no special spacing) keeps it scannable.

When `toolName` IS set, fall back to PM's existing AC8 rule: `<toolName> · {"key":"v"}` mono.

### Q-DESIGN-3 — Multi-line wrap policy → **strictly 1 line + CSS ellipsis + `title=` hover for ALL kinds, including thinking**

The spec already excludes thinking from this branch (it's rendered via the USER/ASSISTANT branch as a `<pre>` block — full text, native wrap). For the *tool branch* rows, single-line is correct for three reasons:

1. **Visual rhythm.** A scanner needs every row to occupy the same vertical real estate to scan-down efficiently. Once one kind is allowed to wrap to 2 lines, the eye breaks rhythm and re-anchors per row.
2. **Inspector width is variable (320 px → 1100 px+).** Allowing 2 lines at narrow widths means the row height is width-dependent — content jumps as the user resizes. This is exactly the Slack/Linear "list reflow on resize" pattern users hate.
3. **The hover affordance already covers the long case.** `title={fullPreview}` is native, accessible, zero-cost, and matches Cursor's pattern (validated in `01-competitors.md` §5).

Allowing 2 lines specifically for thinking (option b) is moot here because thinking rows do not enter this code path.

### Q-DESIGN-4 — `metaLine` (3rd line: duration / exit-code) → **render always when non-null; no toggle**

PM's iter-1 default; I confirm. The cost is one ~14 px line in `--type-mono-sm` `--text-tertiary`, only when there's actual data. Hiding it behind a toggle adds complexity for a trivial visual addition that the user explicitly said they want ("看到具体命令、文件路径、参数或结果片段"). Result fragments — exit codes, durations, byte counts — are part of "结果片段".

---

## 1. UX flow

```
USER ACTION                       INSPECTOR ROW STATE
───────────────────────────       ──────────────────────────────────────
Click sub-agent card              Inspector header → SUB AGENT chrome
                                  Body → AgentConversationBody, scroll=bottom
                                  Each row → richer line 2 + optional line 3

Hover a tool row                  Native title tooltip after ~500 ms
                                  shows full untruncated preview (line 2 +
                                  any meta line content)

Resize Inspector narrower         CSS `text-overflow: ellipsis` clips
                                  visual line 2; full text remains in `title`

User scrolls up                   Existing pinned-only state machine and
                                  ↓ N new pill behavior unchanged

Click any tool row                No-op (today's behavior preserved — rows
                                  are non-interactive in iter-1)
```

ASCII wireframe at default 560 px width — the hero state, sub-agent
selected, 7 mixed rows visible:

```
║ Inspector — 560 px ═══════════════════════════════════════════════ ║
║ [SUB AGENT]  subagent · dev               7 spans       [⌃→]      ║   ← header (unchanged)
║ session-2025-05-07 · main → dev            [⧉]                    ║
║ ────────────────────────────────────────────────────────────────  ║
║                                                                   ║
║ USER  4:30:09 PM                                                  ║   (USER row chrome — unchanged,
║ Refactor inspector row formatter to be per-kind.                  ║    green tint preserved)
║                                                                   ║
║ FILE_READ        4:30:11 PM                                       ║   ← line 1 (unchanged)
║ src/inspector/AgentConversationBody.tsx · offset 100 · limit 50   ║   ← line 2 — MONO, path-aware
║                                                                   ║
║ FILE_EDIT        4:30:12 PM · 84 ms                               ║
║ src/inspector/AgentConversationBody.tsx · replaceAll              ║   ← MONO
║   replaceAll · 84ms                                               ║   ← line 3 metaLine (mono-sm, tertiary)
║                                                                   ║
║ BASH             4:30:14 PM · 612 ms                              ║
║ bun run typecheck && bun test                                     ║   ← MONO
║   exit 0 · 612ms                                                  ║   ← line 3 metaLine
║                                                                   ║
║ SUBAGENT_DISPATCH  4:30:18 PM                                     ║
║ dev: Refactor the inspector row formatter to be per-kind.         ║   ← SANS prose, agentType+prompt
║                                                                   ║
║ MCP_TOOL_CALL    4:30:21 PM · 142 ms                              ║
║ context7.search · {"q":"react 19 use hook"}                       ║   ← MONO
║                                                                   ║
║ TOOL_OTHER       4:30:25 PM                                       ║
║ command: "ls -la"                                                 ║   ← MONO, key:value (no toolName)
║                                                                   ║
║ TODO_UPDATE      4:30:28 PM                                       ║
║ 3 items: Wire formatter, Add tests, Capture screenshots           ║   ← SANS prose
║                                                                   ║
║                                                       ┌─────────┐ ║
║                                                       │ ↓ 2 new │ ║   ← jump pill (unchanged)
║                                                       └─────────┘ ║
╚═══════════════════════════════════════════════════════════════════╝
```

At 320 px (min width), the FILE_EDIT row line 2 visually clips to roughly
`src/inspector/AgentConv…` via CSS ellipsis; the full string stays in
`title` so hover reveals it.

---

## 2. Screens / states

### S1 — Tool row, default density (the hero state)

Three visual lines maximum, in the existing `convo-row.convo-row-tool`
chrome. NO new chrome elements; we are repurposing the existing
`.convo-row-summary` and adding ONE optional sibling `.convo-row-meta-line`
for the meta line.

```
.convo-row.convo-row-tool                          ← unchanged container
├── .convo-row-meta                                ← unchanged (line 1)
│   ├── .convo-kind        FILE_EDIT
│   ├── .convo-ts          4:30:12 PM
│   └── .convo-dur         · 84 ms
├── .convo-row-summary                             ← line 2, behavior changed
│   data-mono="true"|"false"                       ← NEW attribute
│   data-tool-key="path"                           ← NEW attribute (test-targetable)
│   title="<full preview>"                         ← NEW
│   text content: e.g. "src/inspector/AgentConvers…"
└── .convo-row-meta-line                           ← line 3, NEW (optional)
    text content: e.g. "replaceAll · 84ms"        (only when metaLine() ≠ null)
```

### S2 — Tool row, USER row (regression-guarded)

Per AC14, USER rows are byte-identical to today: green tint, full text in `<pre>`, full visual chrome preserved. The new formatter does not run on USER / ASSISTANT / THINKING branches — those branches are the existing `convo-row.convo-row-user_message` etc. and are not touched.

Verification: the `data-role="USER"` selector in inspector.css line 191 (`background: rgba(52, 199, 89, 0.10)`, `border-left: 3px solid #34c759`) is matched by `.convo-row[data-role='USER']` and is independent of `.convo-row-tool` styles. No CSS overlap.

### S3 — Tool row in `no-child` empty-state dispatch preview

Per AC15, the `EmptyState` `no-child` variant renders the dispatch row inside `.agent-convo-dispatch-preview` at 70% opacity. The dispatch row passes through the SAME `ConvoRow` → new formatter. So even at 70% opacity, the user sees `dev: Refactor the inspector row formatter…`, NEVER the literal word `subagent`.

Verification: `<ConvoRow span={dispatch} />` at AgentConversationBody.tsx:404 is the only consumer of the dispatch span in the empty branch.

### S4 — Tool row at narrow width (320 px)

```
║ INSP — 320 px ═════════════════════════════║
║ FILE_EDIT      4:30:12 PM · 84 ms          ║
║ src/inspector/AgentConvers…                 ║   ← visual clip, CSS ellipsis
║   replaceAll · 84ms                         ║
║                                             ║
║ BASH           4:30:14 PM · 612 ms          ║
║ bun run typecheck && bun te…                ║   ← visual clip
║   exit 0 · 612ms                            ║
╚═════════════════════════════════════════════╝
```

Hover any line 2 → native browser tooltip shows the full string. Hover any line 3 → no special tooltip (meta is short by construction; if metaLine ever exceeds the line, we don't add a tooltip in iter-1).

### S5 — Tool row at wide width (1100 px)

```
║ INSP — 1100 px ═════════════════════════════════════════════════════════════════════════════════════ ║
║ FILE_EDIT  4:30:12 PM · 84 ms                                                                       ║
║ src/inspector/AgentConversationBody.tsx · replaceAll                                                ║
║   replaceAll · 84ms                                                                                  ║
║                                                                                                      ║
║ BASH       4:30:14 PM · 612 ms                                                                      ║
║ bun run typecheck && bun test                                                                       ║
║   exit 0 · 612ms                                                                                     ║
╚══════════════════════════════════════════════════════════════════════════════════════════════════════╝
```

The 120-char defensive cap (per AC11) ensures that even at 1100 px, no row consumes more than its allotted line — and that fallback strings (`JSON.stringify` of large payloads) are bounded before they ever reach the DOM.

### S6 — Light mode contrast

The Inspector pins its child text tokens to dark-mode values regardless of OS theme (`inspector.css:42-52` already does this). Therefore:

- Line 2 mono on dark `#0E1B1F` panel: `--text-primary` `#f4f5f7` → 14:1 (AAA at small text in either theme).
- Line 3 mono-sm on dark panel: `--text-tertiary` `#9ca0a8` → 4.8:1 (AA at small text).
- Key/value split inside `tool_other`: `--text-secondary` `#b9bcc4` for the key on dark panel → 8.2:1; `--text-primary` for the value → 14:1.

No light-mode regression possible because the Inspector's chrome forces dark-mode token resolution. (This is intentional — see inspector.css:38-52 comment block.)

---

## 3. Interactions

### I1 — Hover for full preview

- After 500 ms hover (native browser behavior — varies by OS), the OS tooltip surfaces `title` content.
- Zero JS. Zero new component. Zero motion. Matches `inspector-agent-conversation` ship's existing hover pattern.
- The `title` attribute carries the **full untruncated preview string**, including any data PM's per-kind formatter discarded for visual clipping (e.g. the bash command in full, the absolute file path including stripped `cwd` prefix, the full MCP args JSON).

### I2 — Click — no-op in iter-1

Per spec §Out of Scope, click does nothing. The row remains non-interactive. No `cursor: pointer`, no hover background change. This makes the iter-2 drilldown spec a clean opt-in: the day we add `cursor: pointer + onClick`, every row becomes interactive at once.

### I3 — Keyboard / focus

Rows are not focusable in iter-1 (consistent with today). The scroll container `.agent-convo-scroll` retains its `tabIndex=0` so PgUp/PgDn work to scroll past the rows. This is unchanged and explicitly preserved (AC16).

### I4 — Live-append behavior

When a new tool span arrives via `onSessionUpdated`, the existing pinned-only auto-scroll machine handles it. Each new row renders with the new formatter immediately. The `↓ N new` pill shows count of *new tool spans* (existing behavior; no formatter awareness needed). All existing AgentConversationBody contracts intact.

---

## 4. Visual tokens

### Reused only — zero new tokens

| Token | Where | Why |
|---|---|---|
| `--type-mono` (12/18, 400) | Line 2 for path/cmd kinds (`data-mono="true"`) | Codified pattern from DESIGN-SYSTEM.md §Terminal-style action line |
| `--type-body` (13/18, 400) | Line 2 for prose kinds (`data-mono="false"`) | The default UI text token |
| `--type-mono-sm` (11/16, 400) | Line 3 metaLine | Already used for "inline path in row meta" — exact spirit |
| `--text-primary` (`#f4f5f7` dark) | Line 2 main value text, mono kinds | Same as today's `.convo-row-summary` |
| `--text-secondary` (`#b9bcc4` dark) | Line 2 key prefix in `tool_other` (`command:`) | Existing `.convo-kind` precedent |
| `--text-tertiary` (`#9ca0a8` dark) | Line 3 metaLine | Already used for `.convo-ts` and `.convo-dur` |
| `--font-mono` | Mono branches | Already declared on `.agent-convo-scroll` (we keep the cascade) |
| `--font-sans` | Sans branches | Default, no new declaration needed |
| `--space-1` (4 px) | Line 2 → line 3 vertical gap | Existing rhythm |

### CSS additions (not tokens — local rules)

Two attribute selectors and one new class. All scoped to `.convo-row-tool`:

```css
/* Line 2 — mono variant (path/cmd kinds) */
.convo-row-tool .convo-row-summary[data-mono="true"] {
  font-family: var(--font-mono);
  font-size: 12px;
  line-height: 18px;
}

/* Line 2 — sans variant (prose kinds) */
.convo-row-tool .convo-row-summary[data-mono="false"] {
  font-family: var(--font-sans);
  font-size: 13px;
  line-height: 18px;
}

/* Line 2 — both variants share single-line-with-ellipsis behavior.
 * OVERRIDES today's `.convo-row-summary { white-space: pre-wrap; word-break: break-word }`
 * which would let it wrap to 2+ lines. We need single-line. */
.convo-row-tool .convo-row-summary {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--text-primary);
  margin-top: 0;
}

/* Line 2 — `tool_other` key:value split.
 * Renders as <span class="convo-row-summary-key">command:</span> <span>"ls -la"</span>
 * Inline; key receives `--text-secondary` and a trailing space. */
.convo-row-tool .convo-row-summary-key {
  color: var(--text-secondary);
  margin-right: 4px;
}

/* Line 3 — meta line (duration / exit code / byte count) */
.convo-row-tool .convo-row-meta-line {
  font-family: var(--font-mono);
  font-size: 11px;
  line-height: 16px;
  color: var(--text-tertiary);
  margin-top: 2px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
```

Note: today's `.convo-row-summary` rule (inspector.css:208-212) sets `white-space: pre-wrap; word-break: break-word`. That was correct when the summary was a single short word; it must be replaced (not extended) for the new single-line policy. The above `.convo-row-tool .convo-row-summary` block has higher specificity and wins, but Dev should remove the now-dead `pre-wrap` / `break-word` rules from the legacy block to avoid confusion (see Q-DEV-* below).

### Truncation — value cap vs. visual cap

The 120-char value cap (PM's spec, AC11) is preserved as a **defensive value cap** — applied inside the formatter before the string ever reaches the DOM. This bounds DOM size for absurdly long inputs (e.g. a 5 KB MCP `result` JSON blob).

The **visible cutoff** is delegated to CSS `text-overflow: ellipsis` at the actual column width. At 560 px / 12 px mono, that's ~70 chars; at 320 px, ~38 chars; at 1100 px, ~140 chars. The `title` hover always carries the FULL formatted preview (post-cwd-strip, post-data-extraction, but before the 120-char cap *only if the full preview is meaningfully different* — i.e. we put the un-clipped-at-120 string in `title` so hover always reveals more than the visible row).

**Recommendation (deviation from PM spec — minor):** raise the value cap from 120 → 200 chars. At 1100 px wide Inspector, 120 chars renders ~860 px — leaving 240 px of empty row that could carry more content. 200 chars is still safely bounded but enables the wide-Inspector user to read more without hovering. This is a small win; if Dev finds it adds bench-perf cost, revert to 120. **Logging this here as the design's recommendation; AC11 wording still references 120 — Reviewer to align before close.**

---

## 5. Components

### Modified — `ConvoRow` (in `src/inspector/AgentConversationBody.tsx`)

The tool branch (lines 452-461 today) gains:

- A call to a new selector `formatRowPreview(span, sessionCwd)` (Dev-owned; lives at `src/inspector/selectors/formatRowPreview.ts` per Q-DEV-1 PM bias).
- A call to the existing `metaLine(span)` helper from `src/replay/flow/FlowNodeDom.tsx` (re-imported, unchanged — per spec §Deduplication).
- Renders line 2 and line 3 with the new attributes / classes above.

The user/assistant/thinking branch (lines 431-450) is **unchanged**. The `EmptyState` rendering (lines 339-426) is **unchanged**. The header (lines 281-294) is **unchanged**.

### NEW — `formatRowPreview` selector module

**Owned by Dev**, name suggested by PM. Pure function, signature:

```ts
export interface RowPreview {
  kind: 'path' | 'cmd' | 'prose' | 'kv';   // hint for renderer (mono vs sans, key:value split)
  text: string;          // visible string, capped at 200 chars
  fullText: string;      // for `title=` (only differs from `text` when capped)
  keyPrefix?: string;    // only when kind === 'kv' (e.g. `command:`)
}
export function formatRowPreview(span: Span, sessionCwd?: string): RowPreview;
```

Render mapping in ConvoRow:
- `kind: 'path' | 'cmd' | 'kv'` → `data-mono="true"` (uses `--font-mono`)
- `kind: 'prose'` → `data-mono="false"` (uses `--font-sans`)
- `kind: 'kv'` → render `<span class="convo-row-summary-key">{keyPrefix}</span>{text}` inside the summary div

This 4-value enum is intentionally narrow — it lets Designer change the mono/sans rule for any kind by editing the formatter's return value, without touching CSS or the renderer.

### NEW — none beyond the formatter

No new React components. No new design-system entries. No new tokens.

---

## 6. Accessibility

### Keyboard
- No change — rows remain non-interactive (per spec). Scroll container's `tabIndex=0` and `aria-label="Conversation transcript"` remain.

### Screen readers
- Native title-attribute behavior: VoiceOver reads `title` on focus or hover. Since rows aren't focusable, the SR announcement is the visible row text + (on hover-equivalent in VO rotor) the `title`.
- The mono/sans split is purely visual; SRs read both identically. No `aria-label` change needed.
- For `tool_other` `kv` rows, the key prefix and value are read as a single string ("command colon space quote ls space dash la quote") — natural enough.
- `aria-live="polite"` on `.agent-convo-scroll` (existing) makes new rows announceable as they arrive.

### Contrast
- All values verified above (§S6) under the Inspector's pinned dark-mode tokens.
- The `tool_other` key (`--text-secondary`) on the dark panel: 8.2:1 — AAA at small text.
- Line 3 metaLine (`--text-tertiary` on dark): 4.8:1 — AA at small text.

### Reduced motion
- No new motion in this feature. Native browser title tooltip honors OS reduced-motion settings already.

### USER row regression guard
- The `.convo-row[data-role='USER']` selector (inspector.css:191-196) targets USER rows specifically and applies green tint + 3 px stripe. Our changes target `.convo-row-tool` and its descendants. The two selectors share no specificity overlap — USER rows are unaffected.
- Visual-regression baseline from `inspector-agent-conversation` should diff < 1% on any USER-row screenshot (AC14).

---

## 7. Edge cases

| Case | Treatment |
|---|---|
| `bash` span with both empty `command` and empty `description` | Line 2 reads `(empty bash call)` in `--text-tertiary` italic. Better than rendering blank — signals the row is real but the data is missing. |
| `file_read` with no `filePath` | Line 2 reads `(no path)` in `--text-tertiary` italic. metaLine for offset/limit STILL renders if those fields are set. |
| `file_*` where `filePath` is shorter than `cwd` (path is outside the workspace) | Don't strip; show the absolute path. Left-ellipsis handles overflow. |
| `subagent_dispatch` with very long `prompt` (multi-paragraph) | Single-line whitespace-collapse, then clip to 60 chars after `<agentType>: ` prefix. Newlines become spaces. |
| `mcp_tool_call` where `args` is `null` or `undefined` | Render `<server>.<tool>` only, no ` · ...` suffix. |
| `mcp_tool_call` where `args` contains binary or circular ref | Dev-owned `safeStringify` (Q-DEV-2) returns `<unrenderable>`; line 2 reads `<server>.<tool> · <unrenderable>`. |
| `tool_other` with non-priority key whose value is an object (e.g. `{params: {…}}`) | Skip that key per the priority-list rules; fall through to JSON.stringify of the whole `input`. |
| `tool_other` where `input` is empty | Line 2 reads `(no input)` italic tertiary. |
| `web_fetch` with malformed URL | Render the raw URL string clipped; don't crash on URL parsing failure. |
| `todo_update` with 0 items | Line 2 reads `0 items`. Edge but possible. |
| `unknown` kind | Line 2 reads `<rawType> (unparsed)` per PM spec. Sans, since it's prose-y. |
| Span has no `durationMs` AND no exit-code-like data | metaLine returns `null`; line 3 not rendered (DOM has no empty `<div>`). |
| Inspector at 320 px min — line 2 shows just first 30-40 chars | CSS ellipsis handles it visually; full text in `title` hover. |
| Live append while user hovers a row (title visible) | Browser native — title persists until hover ends, then re-shows on next hover. No special handling. |
| Row in `no-child` empty-state dispatch preview, `subagent_dispatch` with empty agentType + empty prompt | New formatter returns `(no agentType, no prompt)` per PM spec AC5. NEVER literal `subagent`. |

---

## 8. Design system — NO updates required

The **Terminal-style action line** pattern in DESIGN-SYSTEM.md §Replay-specific tokens (lines 1960-2012) already covers everything we need:

- Mono font + per-kind args formatting → already specified
- KindLabel verb form vs. ALL-CAPS chip → already specified (we use the chip on line 1, the args on line 2 — same surface, two complementary chrome elements)
- Single line + ellipsis + tooltip on hover → already specified
- Per-kind args table → already enumerated

The Inspector row is the **second adoption** of this pattern (after `CurrentActionBlock` Row B and active `RoleCard` body). The pattern's notes in DESIGN-SYSTEM.md (line 1962-1965) explicitly invite "anywhere the user needs to read a single tool call at a glance and recognize it as the same thing they would see in their terminal" — Inspector rows fit exactly.

**One optional refinement** (not required for ship — Designer's nice-to-have for the next dispatch): expand the §Terminal-style action line table to include `tool_other` and `unknown` rows so the next adopter doesn't have to re-derive them. Logging this here for `gstack-design-review` to pick up; not blocking iter-1.

`Badge` is unaffected. `IdentityBadge` is unaffected. `ResizeHandle` is unaffected. No new aliases.

**Decision: DESIGN_SYSTEM_UPDATED = no.**

---

## 9. References

- **DESIGN-SYSTEM.md §Terminal-style action line** (lines 1960-2012) — the pattern this feature adopts. Codified during `replay-content-density`.
- **`replay-content-density` 02-design.md §Terminal-style action line** (lines 386-424) — the original prose explanation; reread here to ensure mono/sans split is consistent with the left column's behavior. Conclusion: left column is mono-only because all its kinds are commands/paths; Inspector mixes prose, so the per-kind boolean is the natural extension.
- **`inspector-agent-conversation` 02-design.md §S3 / §I3** — USER row chrome, jump-pill behavior, header anatomy. All preserved.
- **`01-competitors.md` §1 (Claude Code terminal)** — verbatim "never the bare type word"; we comply per AC5/AC7.
- **`01-competitors.md` §5 (Cursor IDE Composer)** — per-kind preview rules + truncation+hover. Our formatter mirrors Cursor's choices: path for FILE_*, command for BASH, query for GREP/GLOB, full prompt for Task/SUBAGENT_DISPATCH.
- **`inspector.css:38-52`** — the Inspector's pinned dark-mode token override. Confirms our contrast calculations are dark-only and need not be re-checked under light mode.
- **`AgentConversationBody.tsx:452-461`** — the existing tool branch we're modifying. The `summarizeSpan` call on line 459 is the single line replaced by `formatRowPreview` + meta-line render.

---

## 10. Open questions for Dev

- **Q-DEV-FORMATTER-LOCATION** (carried from PM Q-DEV-1): place `formatRowPreview.ts` at `src/inspector/selectors/formatRowPreview.ts` per PM bias. Designer agrees.
- **Q-DEV-SAFE-STRINGIFY** (carried from PM Q-DEV-2): yes, ship `safeStringify(x): string` returning `<unrenderable>` on throw. Designer agrees.
- **Q-DEV-CWD-PROP** (carried from PM Q-DEV-3): thread `cwd` through props from `AgentConversationBody`. Designer agrees — formatter stays pure.
- **Q-DEV-LEGACY-CSS-CLEANUP** (NEW from this design): the existing `.convo-row-summary { white-space: pre-wrap; word-break: break-word }` rule (inspector.css:208-212) becomes dead under our scoped override. Dev should *replace* (not extend) it to keep the cascade clean. Add the new `.convo-row-tool .convo-row-summary { white-space: nowrap; overflow: hidden; text-overflow: ellipsis }` block in the same edit.
- **Q-DEV-VALUE-CAP** (NEW): Designer recommends raising the defensive value cap from 120 → 200 chars (see §Truncation). If accepted, AC11's "120 characters" wording needs alignment. If Reviewer prefers AC fidelity, keep 120. Either is shippable.
```

STATUS: DONE
DESIGN: /Users/mengxionghan/workspace/agent-viz/docs/features/inspector-row-detail/02-design.md
DESIGN_SYSTEM_UPDATED: no
OPEN_QS_FOR_DEV: Q-DEV-FORMATTER-LOCATION, Q-DEV-SAFE-STRINGIFY, Q-DEV-CWD-PROP, Q-DEV-LEGACY-CSS-CLEANUP, Q-DEV-VALUE-CAP
SUMMARY: Per-kind boolean (mono for path/cmd/kv, sans for prose) on line 2 with single-line CSS ellipsis + native `title=` hover; metaLine line 3 always renders when non-null; tool_other uses priority-key list (command/pattern/query/path/...) with `key:value` split; reuses existing DESIGN-SYSTEM Terminal-style action line pattern, zero new tokens; USER row + EmptyStates + auto-scroll byte-identical (regression-guarded).
