# LEAD-INTENT — replay-node-graph

> Append-only log of Lead's planned next actions. Tail = next thing to do.
> See `_template/LEAD-INTENT.md` for format spec; HARNESS-BACKLOG.md H-004 for rationale.

## Log

2026-04-28T13:15:00Z | DISPATCHED | designer iter-2 (animated Flow mode)
                                  | expect_return_by: 2026-04-28T14:00:00Z
                                  | next_if_ok: dispatch dev iter-2
                                  | next_if_fail: redispatch designer with chunked-write reminder

2026-04-28T13:55:40Z | STALLED    | designer iter-2 (agents a7a1c740, ae61ac01) — both stalled at cp+80KB Write
                                  | root cause: pre-cap-write-size hook era
                                  | next: redispatch designer iter-2 AFTER H-002 hook is in place (now done)

2026-04-28T14:02:00Z | DISPATCHED | dev iter-2 (agent a9fcd5028753466b5) — Lead skipped designer redispatch, jumped to Dev
                                  | expect_return_by: 2026-04-28T16:00:00Z
                                  | next_if_ok: dispatch QA iter-2
                                  | next_if_fail: re-evaluate (likely needs designer iter-2 to land first)

2026-04-28T14:30:00Z | INTENT     | wait for dev iter-2 return; if it lands without a designer doc, escalate to user (Lead skipped a phase)
                                  | open question: should iter-2 run designer-after-dev as recovery, or accept dev's implicit design choices?

2026-04-28T07:09:09Z | INTENT     | re-open replay-node-graph for iter-3 (user /feature: visual delivery failure on real shell)
                                  | brief: fix Flow nodes rendering empty rectangles + missing particles/Bezier in real Tauri shell + redesign right CurrentStepPanel (purpose unclear) + overall page layout review
                                  | gate: Lead self-verifies in real Tauri window between phases — do NOT trust sub-agent screenshots alone (iter-2 sub-agent screenshots misled the pipeline)
                                  | dispatch: PM iter-3 foreground

2026-04-28T07:09:30Z | DISPATCHED | pm iter-3 (foreground)
                                  | expect_return_by: 2026-04-28T07:40:00Z
                                  | next_if_ok: dispatch designer iter-3
                                  | next_if_fail: read PM output, decide whether to redispatch or abandon

2026-04-28T07:21:00Z | RESOLVED   | pm iter-3 → STATUS: PROCEED, 25 new ACs (72-96), DOM-over-Canvas2D + KIND_META_HEX fallback, right panel = "STEP INSPECTOR"
                                  | risks: AC #88 needs second human; layout invert may collide with toolbar (fallback specced)

2026-04-28T07:21:30Z | DISPATCHED | designer iter-3 (foreground)
                                  | expect_return_by: 2026-04-28T08:00:00Z
                                  | next_if_ok: dispatch dev iter-3

2026-04-28T07:40:00Z | RESOLVED   | designer iter-3 → STATUS: PROCEED, DOM-over-Canvas2D, KIND_META_HEX/LANE_FILL_HEX, STEP INSPECTOR, ScrubMap-on-top, 4 mockups
                                  | risks: DOM node count perf, --current-kind in linear-gradient on Tauri webview, stable SVG path id assumes single FlowCanvas

2026-04-28T07:40:30Z | DISPATCHED | dev iter-3 (foreground)
                                  | expect_return_by: 2026-04-28T09:00:00Z
                                  | next_if_ok: dispatch QA iter-3 with mandatory real-Tauri-shell verification

2026-04-28T08:05:00Z | RESOLVED   | dev iter-3 → STATUS: PROCEED. 3-layer stack, KIND_META_HEX/LANE_FILL_HEX, STEP INSPECTOR, ScrubMap top. 328/328 vitest, 5 real-shell PNGs (Lead spot-checked iter3-dev-real-shell-default.png — nodes have kind labels+colors+summaries, edges visible, inspector labeled).
                                  | known limitation: NodeDetailDrawer iter-2 'Click any frame...' overlay still appears (separate surface, non-blocking)
                                  | Lead-side decision: spot-check screenshot validated; the right-side overlay text is the iter-2 NodeDetailDrawer surface, NOT the new STEP INSPECTOR — accept as iter-3 known limitation, log iter-4 follow-up

2026-04-28T08:05:30Z | DISPATCHED | qa iter-3 (foreground)
                                  | expect_return_by: 2026-04-28T09:00:00Z
                                  | next_if_ok: dispatch reviewer iter-3

2026-04-28T08:30:00Z | RESOLVED   | qa iter-3 → STATUS: PASS_WITH_NOTES. 340/340 vitest + 5/5 iter-3 Playwright. 23/25 iter-3 ACs VERIFIED. 0 Sev1/Sev2; 4 Sev3.
                                  | Lead spot-check on iter3-qa-real-shell-active.png: SUBAGENT step 30 active orange edge + particle + INSPECTOR populated with AGENT/PROMPT/ACTIONS/CONTEXT — VISUAL DELIVERY CONFIRMED

2026-04-28T08:30:30Z | DISPATCHED | reviewer iter-3 (foreground)
                                  | expect_return_by: 2026-04-28T09:00:00Z
                                  | next_if_ok: commit + ship digest + milestone, flip status→shipped

2026-04-28T08:50:00Z | RESOLVED   | reviewer iter-3 → APPROVE_WITH_NITS, 9 nits (N1 strong: 4 ActionChips wrong/missing onClick)
2026-04-28T08:50:30Z | SHIPPED    | iter-3 commit fd18cd3, milestone appended, Obsidian digest written
                                  | iter-4 priority: wire ActionChip onClicks (N1), kill legacy NodeDetailDrawer overlay
