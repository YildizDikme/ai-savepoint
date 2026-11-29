Make me an artifact I can install as an app in my Mac's Dock: **Where I Left Off**. When I come back to a project I work on with Claude Code after a few days, it should answer three questions at a glance: What was I doing last? What's unfinished? What should I do first?

## What it does
- Lists the Claude Code projects on my computer. When I pick one, it shows where I left off there.
- Takes its information from three places: Claude Code session history, git, and the notes I leave.
- Never changes any of my files; it only reads. The only thing it writes is its own notes file.

## Technical (follow these)
- **Permission:** Once installed as an app, it asks for full access to the computer, to read files and run commands. It asks when I press "Start", not as soon as the page opens. If permission isn't given, or the page is opened in a browser, it shows a screen explaining what to do and an "Install as app" button.
- **Where sessions live:** Sessions are under `~/.claude/projects/`, one folder per project. The folder name is the project path with every character that isn't a letter or digit turned into `-`. Sessions of agents working in worktrees are in `<project folder>--claude-worktrees-<name>` folders; count them as the same project.
- **Reading the files:** Each session is a `.jsonl` file, one JSON record per line. These files can reach 80 MB, so never read them whole. Read only the last ~600 KB (`tail -c`). The first line of what you read may be cut; skip it.
- **What to take from a session** (scan the lines from the end):
  - Title: `customTitle` on the `type: "custom-title"` line.
  - My last request: `lastPrompt` on the `type: "last-prompt"` line.
  - Claude's last summary: on `type: "assistant"` lines, the `input.recap` of a tool_use whose `name` ends with `wrap_up`.
  - Unfinished steps: in the `input.items` list of a tool_use whose `name` ends with `update_plan`, the ones whose `status` isn't "completed". If a recap came after that list, count the steps as done.
  - Last working time, branch and the project's real path: `timestamp`, `gitBranch` and `cwd` on lines whose `type` is "user" or "assistant". Don't trust the file's modified date; take the time from the lines.
- **Git** (run in the project folder):
  - current branch
  - uncommitted files with `git status --porcelain`
  - the last 5 commits
  - worktrees with `git worktree list --porcelain`; each one's branch and number of changes
  - the days with a commit in the last 14 days
- **Warning:** If the last commit is more than 2 days older than the last work with Claude and there are uncommitted files, show: "Last commit X days ago, last work with Claude Y days ago. The work in between isn't in git yet."
- **Notes:** Keep them in `~/.nerede-kaldim/notlar.json`, by project path.
- **"Ask Claude" button:** Sends the summaries of the last 6 sessions, the git state and my notes to Claude and has it write a short briefing: one bold sentence on what was done last, then at most 3 first steps. No made-up information. It only runs when I press it; keep the result so it's there when I open the app again.

## Screens
- **Left side:** the project list with a search box above it. Each row has:
  - the project name
  - when I last worked on it, e.g. "3 days ago"
  - a small dot if there's uncommitted work
- **Right side:** the selected project, top to bottom:
  1. **My note to myself:** if there is one, a highlighted card at the very top.
  2. **Where you left off card:** the last session's title, when it was, Claude's summary, my last request, unfinished steps and branch/worktree. Two buttons:
     - "Continue": copies a ready-made message that picks up where I left off.
     - "Open folder": opens the project folder.
  3. **Claude's briefing:** a button, a loading state and the result.
  4. **Leave a note box:** says "What should you remember next time?" and saves on Enter.
  5. **Git:** the commit warning, changed files, recent commits and worktrees.
  6. **Last 14 days:** two rows of dots. One for the days I worked with Claude, one for the days with a commit.
  7. **Earlier sessions:** a list with short summaries.

## Design
- It should feel like a real Mac app, not a website: hidden title bar, calm and readable.
- The eye goes to the "Where you left off" card first; everything else stays secondary.
- Light and dark theme, a single accent color, aligned numbers.
- Design the loading, empty ("no sessions in this project") and error states separately. On an error, say what went wrong and what I should do.
- Draw its own Dock icon.
- Keyboard shortcuts: ⌘R refresh, ⌘K search projects, ⌘N write a note.
- **Language:** The interface is in English and Turkish.
  - On first launch it looks at the device language: Turkish opens in Turkish, anything else in English.
  - A TR/EN button at the top right switches the language, and the choice is remembered.
  - Claude's briefing, the "Continue" message and time phrases like "3 days ago" are in the chosen language too.
