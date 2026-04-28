# swimlane-retire — Open Questions

| ID | Sev | Owner | Question | Working assumption |
|---|---|---|---|---|
| Q-DEV-1 | Sev3 | Dev | Should `App.tsx` retain the `centerMode === 'swimlane'` exitReplay effect (current line 253-257) as defensive code against a race between localStorage migration and first render? | No — strip it. The migration runs synchronously inside the lazy `useState` initializer, so first render never sees `'swimlane'`. |
| Q-DESIGN-1 | RESOLVED | Designer | Overview tab tooltip wording: `Overview (⌘2 / ⌘3)` vs `Overview (⌘3)` with ⌘2 as undocumented alias. | **Resolved (2026-04-28, Designer iter-1)**: ship `Overview (⌘2 / ⌘3)`. Discoverability beats minimalism. See `02-design.md` § 3. |
| Q-DESIGN-2 | Sev3 / backlog | Designer | Once muscle memory rebuilds (~1 month post-ship), should we drop `⌘2` from the Overview tooltip and let it remain a silent alias? | Defer. Re-evaluate during the next dogfood cycle if the tooltip feels noisy. |
| Q-DESIGN-3 | Sev3 / backlog | Designer | DESIGN-SYSTEM.md still carries ~270 lines of swimlane vocabulary (`--swimlane-*`, `--lane-h-*`, `--sublane-*`, `Swimlane*` components, swimlane-specific keymap rows). Several Flow / Replay tokens **alias** `--lane-h-*`. Should we (a) leave as historical record, (b) move to a `## Retired` appendix, or (c) hard-delete and re-promote density tokens to neutral names? | (b) in a future `design-system-cleanup` micro-feature. **Not** this pass — risk of breaking shipped Flow / Replay snapshots. See `02-design.md` § 4. |
| Q-PM-1 | Sev3 / backlog | PM | If a future user requests "bring back the multi-session timeline," do we (a) revive swimlane from git `e8a6295`, (b) build a new minimal version, or (c) decline and point at sidebar Active tab? | (c) until at least 3 distinct users ask. Document as a P3 backlog item if request count rises. |
| Q-DEV-2 | Sev3 | Dev | Should we delete `docs/features/swimlane-live-view/screenshots/` to avoid dead images in the repo? | No — they are shipped historical artifacts. Keep them. The Roadmap "Retired" section will reference them. |

None of these block Designer or Dev.
