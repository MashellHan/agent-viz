---
description: Daily review report — show what the harness shipped today, with key screenshots and any decisions that need human validation.
---

You are the Lead. The user wants their daily review.

## What to do

1. Read today's milestone log: `/Users/mengxionghan/workspace/agent-viz/docs/milestones/$(date +%Y-%m-%d).md`. If missing, fall back to the most recent file in `milestones/`.
2. For each feature listed today, read its `04-qa-report.md` and `05-review.md` under `/Users/mengxionghan/workspace/agent-viz/docs/features/<slug>/`.
3. Read `/Users/mengxionghan/workspace/agent-viz/docs/ROADMAP.md` to see what's next.

## Output format

```
# Daily Review · <date>

## Shipped today
<for each feature>
### <feature-slug>
- 1-line description
- Key screenshot(s): <paths, embedded as ![]() so user can preview>
- Status: shipped / blocked / needs-review-decision
- Reviewer verdict: <one line>

## Decisions you should validate
<bullet list of assumptions Lead made autonomously>

## Bugs / follow-ups discovered
<list>

## Tomorrow's plan
<top 3 items from ROADMAP that Lead intends to start, with reasoning>
```

Keep it scannable. The user is doing their once-a-day check-in.
