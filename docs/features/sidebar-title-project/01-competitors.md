# sidebar-title-project — 01-competitors

> Survey of how peer tools render "the row that represents one work-unit"
> in a left sidebar. Specifically: do they surface a **project / workspace
> label** as a first-class line above secondary metadata?
>
> Date: 2026-04-28. PM (Lead-dispatched).

---

## 1. Why this competitive cut matters

agent-viz's sidebar shows **active agent sessions**. The unit is closer to
"a work-in-progress thread inside a project" than to "a project" or "a
chat". So we look at three classes of competitor:

1. **Code-editor history / recent-projects** (Cursor, VS Code) — the
   "which workspace?" answer is the dominant primitive.
2. **Task / project managers** (Linear, Things 3) — long history of
   surfacing a project label as primary metadata in dense list rows.
3. **Agent-tool sidebars** (Warp, Claude Desktop) — what the closest
   peers actually do today.

---

## 2. Competitors

### 2.1 Cursor — chat history sidebar
- **URL**: <https://forum.cursor.com/t/chat-history-folder/7653>
- **What they show per row**: auto-generated chat title (from first user
  message) + relative time. The workspace/project the chat happened in
  is **not** surfaced in the row — it's implicit (you opened the chat
  from inside a workspace).
- **What's good**: title is the dominant primitive — easy to scan
  semantically.
- **What's bad / missing for our use case**: zero surface for "which
  project did this happen in" when the user has multiple workspaces. The
  Cursor team relies on "chats are scoped to a workspace" which doesn't
  hold for our parallel-multi-repo dogfood pattern.
- **Reference**: Cursor 2026 review describing the chat history layout
  at <https://prismic.io/blog/cursor-ai>; community discussion at
  <https://forum.cursor.com/t/chat-history-folder/7653>.

### 2.2 Claude Desktop — conversation history sidebar
- **URL**: <https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context>
- **What they show per row**: auto-generated chat title (editable) +
  relative time. No project / workspace concept at all — Claude Desktop
  has no workspace primitive.
- **What's good**: editable titles let the user impose meaning the AI
  missed.
- **What's bad / missing**: search only matches title text, not body
  (per <https://www.youtube.com/watch?v=UPbNG2YPN5M>). For our
  multi-repo problem, irrelevant — there's no project axis.

### 2.3 VS Code — File > Open Recent + Recent Workspaces sidebar
- **URL**: <https://code.visualstudio.com/docs/editing/workspaces/workspaces>
- **What they show per row**: workspace name (folder basename) on the
  primary line, full path on a secondary muted line below. **This is
  exactly the layout we're proposing**, applied to workspaces instead of
  sessions.
- **What's good**: workspace name is the headline; path is the
  disambiguator. Pre-attentively scannable. Solves the "which clone of
  the same repo?" case via the path subline.
- **What's bad / missing for us**: VS Code only has one work-unit per
  row (the workspace). It doesn't carry a chat / agent title on top, so
  it doesn't have to solve the 3-line problem we have.
- **Reference**: <https://code.visualstudio.com/docs/editing/workspaces/multi-root-workspaces>;
  taskbar recent-workspaces UI at
  <https://lewdev.hashnode.dev/show-recent-workspaces-or-pinned-in-the-taskbar-in-vscode-right-click-taskbar-menu>.

### 2.4 Linear — Inbox sidebar item layout
- **URL**: <https://linear.app/docs/labels>, <https://linear.app/docs/project-labels>
- **What they show per row**: issue title (line 1, primary) + a row of
  meta chips (project, status, assignee — line 2, smaller, with color).
  Project is rendered as a **named chip with project icon**, NOT as raw
  text. Status as a colored circle. Assignee as an avatar.
- **What's good**: chips are pre-attentive — the user can spot "all my
  issues in Project Foo" by chip color/icon without reading any text.
  Title-first ordering matches our proposal.
- **What's bad for us / why we don't ship chips in v1**: chip rendering
  is much more design + dev work (color assignment policy, icon picker,
  chip overflow handling). It's a clear 10x version of our line 2;
  filed as P1 follow-up `sidebar-project-chip`.
- **Reference**: blog walkthrough at <https://xavd.id/blog/post/perfect-project-management-with-linear/>
  shows the actual two-line layout in screenshots.

### 2.5 Things 3 — Today / Anytime list rows
- **URL**: <https://culturedcode.com/things/support/articles/9651894/>
- **What they show per row**: task title (line 1, primary) + a smaller
  muted line containing "in **Project Name**" and any tags. Project name
  is the only thing on line 2 that's bolded — making it the primary
  scan target after the title.
- **What's good**: a 20-year-validated pattern. The project name's
  visual weight on line 2 is exactly what we want.
- **What's bad / missing for us**: nothing — Things 3 is the cleanest
  reference for our exact layout. We deliberately copy the "bold project
  name on a secondary line" treatment.
- **Reference (sidebar quirks discussion)**:
  <https://accordingtoandrea.com/2019/10/29/quirks-with-the-things-3-sidebar/>.

### 2.6 Warp — terminal blocks / sessions
- **URL**: <https://docs.warp.dev/terminal/blocks/find>;
  community feature request:
  <https://github.com/warpdotdev/Warp/issues/8843>
- **What they show per row**: command + output blocks; sessions are
  flat tabs at the top. **No project / workspace label primitive
  exists** — there's an open community request (#8843) to add IDE-like
  project tabs.
- **What's good**: nothing — they don't ship this yet.
- **What's bad / missing**: this is a concrete data point that the
  closest agent-tool peer has identified the same gap and not
  shipped a fix. Our v1 lands inside the gap.

---

## 3. Comparison matrix

| Capability | Cursor history | Claude Desktop | VS Code recents | Linear inbox | Things 3 | Warp | **agent-viz today** | **agent-viz after this feature** |
|---|---|---|---|---|---|---|---|---|
| Row has a title primitive | ✅ chat title | ✅ chat title | ❌ (workspace-only) | ✅ issue title | ✅ task title | ❌ (no list) | ✅ derived title | ✅ derived title (unchanged) |
| Project / workspace shown on its own line | ❌ | ❌ (no concept) | ✅ workspace name | ⚠️ chip (not own line) | ✅ "in Project X" | ❌ | ❌ buried in path | ✅ **bold dedicated line** |
| Project visually distinguished from path / metadata | n/a | n/a | ✅ name vs path | ✅ chip color/icon | ✅ bold project name | n/a | ❌ | ✅ bold + primary color |
| Disambiguation when basenames collide | n/a | n/a | path subline | chip color | tag system | n/a | tooltip on path | ✅ tooltip + parent-disambig rule |
| Pre-attentive (no reading required) | ❌ | ❌ | ❌ | ✅ chips | ⚠️ partial (bold) | n/a | ❌ | ⚠️ partial (bold) — **chip variant deferred to P1** |
| Group / filter by project | ❌ | ❌ | ❌ | ✅ | ✅ areas | ❌ | ❌ | ❌ (out of scope; future) |
| Editable label | ✅ chat title | ✅ chat title | ❌ | issue title | task title | n/a | ❌ | ❌ (out of scope) |
| Multiple work-units per project visible at once | ⚠️ implicit | n/a | n/a | ✅ | ✅ | n/a | ✅ but project unclear | ✅ + project clear |

---

## 4. Differentiation — what makes agent-viz's sidebar unique

agent-viz's row represents something none of the surveyed tools represent:
**"a live agent thread, scoped to a project, with both a semantic title
(what the user asked for) and a project context (where it's running)"**.

- VS Code surfaces the project but has no concept of a per-project
  thread title.
- Cursor / Claude Desktop surface the thread title but have no project
  primitive.
- Linear / Things 3 surface a task-in-project, but the task is static —
  they don't carry agent state, span counts, or stuck/active badges.
- Warp doesn't ship this at all.

After this feature:

> **agent-viz is the only sidebar that lets you scan, in three lines per
> row, "what is the agent doing", "where is it doing it", and "how is it
> going" — without reading any path strings.**

That's the differentiation sentence. It's earned by combining a known
pattern (Things 3's bold-project-on-line-2) with our unique data-plane
vocabulary (state badge + derived title + span count + stuck heuristic).

The 10x version (P1 follow-up `sidebar-project-chip`) would push us past
Linear: hash-colored project chips that make multi-project scanning
pre-attentive. Out of scope for v1; documented so we don't lose the
direction.

---

## 5. References

- Cursor history (2026 review): <https://prismic.io/blog/cursor-ai>
- Cursor chat history forum thread: <https://forum.cursor.com/t/chat-history-folder/7653>
- Claude Desktop chat search docs: <https://support.claude.com/en/articles/11817273-use-claude-s-chat-search-and-memory-to-build-on-previous-context>
- VS Code workspaces docs: <https://code.visualstudio.com/docs/editing/workspaces/workspaces>
- VS Code multi-root workspaces: <https://code.visualstudio.com/docs/editing/workspaces/multi-root-workspaces>
- Linear labels docs: <https://linear.app/docs/labels>
- Linear project labels docs: <https://linear.app/docs/project-labels>
- Linear workflow walkthrough: <https://xavd.id/blog/post/perfect-project-management-with-linear/>
- Things 3 moving-items support article: <https://culturedcode.com/things/support/articles/9651894/>
- Things 3 sidebar UX discussion: <https://accordingtoandrea.com/2019/10/29/quirks-with-the-things-3-sidebar/>
- Warp blocks docs: <https://docs.warp.dev/terminal/blocks/find>
- Warp open feature request for project tabs: <https://github.com/warpdotdev/Warp/issues/8843>
