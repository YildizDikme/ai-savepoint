Set up the **Where I Left Off** system for the projects I work on with Claude Code. The goal: when I come back to a project after a few days, I see the answer to three questions at a glance. What was I doing last? What's unfinished? What should I do first? It has two parts, and both share the same memory.

## 1. First, install the plugin
- If you can run commands on my computer, run: `claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory`
- This plugin adds a side panel to Claude Code. It adds where I left off to the first message of every new chat on its own, and it saves every chat to `~/.nerede-kaldim/memory/`.
- If you can't run commands (in a regular chat, for example), skip this step. At the end, tell me in one sentence what to type in the Code tab.

## 2. Then build the desktop app from scratch
Make me an artifact I can install as an app in my Mac's Dock: **Where I Left Off**.
- It lists every Claude Code project on my computer.
- When I pick one, it collects and pulls together where I really left off in that project.
- It never changes any of my files. The only place it writes is `~/.nerede-kaldim/`.

### Where it collects from
1. Claude Code sessions: `~/.claude/projects/`
2. The memory the plugin saved: `~/.nerede-kaldim/memory/*.json`. These stay even after Claude Code deletes old sessions.
3. Git
4. My notes and settings: `~/.nerede-kaldim/notlar.json`. This file is shared with the plugin. Under `projects[project path]` it holds `notes`, `brief` and `excluded`, plus a `pinned` list.

### Technical (follow these)
- **Permission:**
  - Once installed as an app, it asks for full access to the computer, to read files and run commands.
  - It asks when I press "Start", not as soon as the page opens.
  - If permission isn't given, or the page is open in a browser, it shows a screen explaining what to do and an "Install as app" button.
  - Right after an update, permission can read as "not ready" for a few seconds. In that case it tries again.
- **Commands:**
  - Run every command inside `/bin/sh -c`; the user's shell may be zsh, which doesn't split words.
  - grep on macOS rejects repetition counts above 255.
  - Put `./` in front of folder names that start with `-`.
- **Where sessions live:**
  - There is one folder per project. Its name is the project path with every character that isn't a letter or digit turned into `-`.
  - Sessions in worktrees are in `<project folder>--claude-worktrees-<name>` folders; count them as the same project.
  - Never count the temporary folders under `~/.claude/spares/`.
- **Reading:**
  - Each session is a `.jsonl` file and can reach 80 MB. Never read one whole; read only the last ~600 KB (`tail -c`).
  - The first line of what you read may be cut; skip it.
  - Keep the result for a file that hasn't changed, keyed by its size, and don't read it again.
- **What to take from a session** (scan the lines from the end):
  - Title: `customTitle` on the `type: "custom-title"` line.
  - My last request: `lastPrompt` on the `type: "last-prompt"` line.
  - Claude's last recap: the `input.recap` of a tool_use whose `name` ends with `wrap_up`.
  - Unfinished steps: in the `input.items` of a tool_use whose `name` ends with `update_plan`, the ones not completed. If a recap came after that list, count the steps as done.
  - Time, branch and project path: `timestamp`, `gitBranch` and `cwd`, only from lines whose `type` is "user" or "assistant". Don't trust the file's modified date.
- **The real-work rule (the most important one):** A chat belongs to the project it actually worked on, not to the folder it was opened in.
  - For each session, count the file paths changed with Edit or Write. Also count the folders that Bash commands entered with `cd`, `pushd` or `git -C`. File changes weigh more.
  - Don't count `~/Library`, `~/.claude` or temporary folders.
  - If a chat mostly worked in another project, move it there and show "↪ opened from X".
  - If `cwd` is a subfolder, walk up to the project's root.
  - Let me fix a wrong match with a "This session isn't about this project" button. The fix can be undone, and it is kept in `notlar.json`.
- **Where you left off:**
  - The newest session that actually changed files in the project.
  - A chat that only asked something, or looked at things without changing anything, doesn't count as where I left off.
- **Pulling it together:**
  - Merge the live sessions with the memory the plugin saved. If the same session is in both, the live one wins.
  - Group lines of work by the branch or worktree the sessions recorded; never guess from titles.
- **Git** (in the project folder):
  - the current branch
  - uncommitted files with `git status --porcelain`
  - the last 5 commits
  - worktrees with `git worktree list --porcelain`, with the number of changes in each
  - the days with a commit in the last 14 days
  - If the last commit is more than 2 days older than the last work with Claude and there are uncommitted files, show: "Last commit X days ago, last work with Claude Y days ago. The work in between isn't in git yet."
- **"Ask Claude" button:**
  - It sends the summaries of the last 6 sessions, the git state and my notes to Claude and has it write a short briefing: one bold sentence on what was done last, then at most 3 first steps.
  - No made-up information.
  - It runs only when I press it, and it keeps the result.

### Screens
- **Left:**
  - A search box and the project list.
  - The list order: first the projects I pinned (☆), then the ones I worked on most in the last 30 days, then the rest.
  - Each row shows the project name, when I last worked on it, and a small dot if there's uncommitted work.
  - Take the project name from the git remote. If two projects have the same name, add the folder name next to it.
- **Right, top to bottom:**
  1. My note to myself, at the very top if there is one.
  2. The **Where you left off** card: the session's title, when it was, Claude's recap, my last request, the unfinished steps and the branch/worktree. Under it, two buttons:
     - "Continue": copies a message that picks up where I left off.
     - "Open folder": opens the project folder.
  3. Claude's briefing.
  4. A note box that says "What should you remember next time?" and saves on Enter.
  5. Workstreams.
  6. Git: the warning, changed files, recent commits and worktrees.
  7. Last 14 days: two rows of dots. One for days with Claude work, one for days with a commit.
  8. Earlier sessions, and sessions that worked in another folder.

### Design and language
- It should feel like a real Mac app, not a website: hidden title bar, calm and readable. The eye goes to the "Where you left off" card first.
- Light and dark themes, one accent color, aligned numbers.
- Design the loading, empty and error states separately. On an error, say what went wrong and what I should do.
- Draw its own Dock icon.
- Keyboard shortcuts: ⌘R refresh, ⌘K search projects, ⌘N write a note.
- **Language:**
  - The app opens in the device's language.
  - English and Turkish are written by hand. For any other language, Claude translates the interface once on first launch, and the translation is kept.
  - There is a language picker at the top right.
  - Time phrases like "3 days ago" and dates are in that language's own format.

## 3. When you're done
Publish the app as an artifact. Then tell me briefly what to do:
1. Click the app's name and choose "Install as app".
2. Open it from the Dock and press "Start".
3. Allow full access.

If the plugin couldn't be installed, also tell me what to type in the Code tab.
