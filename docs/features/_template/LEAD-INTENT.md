# LEAD-INTENT — &lt;feature-slug&gt;

> Append-only log of Lead's planned next actions. Each dispatch and each
> intent-resolving event adds one line at the bottom. The TAIL of this file
> is what a resumed Lead reads to know "what was I about to do."
>
> See HARNESS-BACKLOG.md H-004.

## Format

```
<ISO8601> | <STATE> | <action>
                    | expect_return_by: <ISO8601>
                    | next_if_ok: <action>
                    | next_if_fail: <action>
```

`<STATE>` is one of:
- `INTENT`     — Lead is about to dispatch / take this action
- `DISPATCHED` — agent successfully started; waiting for return
- `RESOLVED`   — action completed (success), see HANDOFFS.md tail for return text
- `FAILED`     — action returned with failure verdict
- `STALLED`    — watchdog killed a stuck agent; Lead should re-dispatch
- `ABANDONED`  — Lead chose to skip / supersede this intent

## Tail-only contract

A resumed Lead reads ONLY the last unresolved (INTENT / DISPATCHED / STALLED) line.
That line tells it the next action without re-reading conversation history.

If the tail is RESOLVED → pipeline is at a clean stop point; Lead consults
PIPELINE-STATE.json for which phase to advance to next.

---

## Log

