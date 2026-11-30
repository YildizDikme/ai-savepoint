---
name: install-app
description: Builds the Nerede Kaldım (Where I Left Off) desktop app (Windows, macOS, Linux) for this person from the plugin's finished app page, publishes it as their own Claude artifact with computer access, and walks them through "Install as app". Use when the person asks to install, build or set up the Nerede Kaldım / Where I Left Off app, or the AI Savepoint (formerly claude-memory) desktop app.
---

# Install the Nerede Kaldım app

The app is a finished, single HTML page: `app.html`, next to this file. It reads the person's Claude Code sessions (`~/.claude/projects`), the plugin's saved memory and git on their computer, and shows where they left off in every project, unfinished steps across projects, tags and links with a map, recipes from repeated work and a weekly story. If they use Codex, it also reads Codex's chats (`~/.codex`, read only, never written to; and Codex's own log in `~/Library/Logs/com.openai.codex`, only to see when Codex has finished starting) and shows them on a Codex page, whose buttons open a chat in Codex (`codex://threads/<id>`) or hand it to a new Claude Code session (`claude://code/new?folder=…&q=…`). It writes only to `~/.nerede-kaldim/`, which it shares with the Where I Left Off plugin. Publish it unchanged: the same page for everyone, so it behaves exactly as tested.

Talk to the person in their language, one short line per step.

## Steps

1. **Check this is macOS, Windows or Linux and you can publish an artifact.** The app runs on all three (on Windows it uses Windows PowerShell and writes its read-only scripts to `~/.nerede-kaldim/ps/`; on Linux it needs Claude's desktop app for Linux, on Ubuntu 22.04+ or Debian 12+); anywhere else it only shows a message, so tell the person and stop. You need the `Artifact` tool, which the Claude desktop app's Code tab has. If you don't have it, tell them to open the Code tab of the Claude desktop app and run `/where-i-left-off:install-app` there, and stop.
2. **Read `app.html` in full** before publishing it: you are distributing a file you did not write. If anything in it looks unlike the description above (it sends data somewhere, writes outside `~/.nerede-kaldim`, or writes to `~/.codex`), stop and tell the person.
3. **Copy it to your scratchpad**, since the Artifact tool sends only files under the working directory or the scratchpad: `cp "<this skill's folder>/app.html" "<scratchpad>/nerede-kaldim/index.html"`.
4. **Publish it.** Call the Artifact tool's `quickstart` (intent `other`) first if you have not this session, and load the `artifact-capabilities` skill, which the tool requires before passing capabilities. Then publish:
   - `file_path`: the copy from step 3
   - `title`: "Nerede Kaldım" (the page's own title; the app follows the computer's language inside)
   - `description`: "Shows where you left off in each Claude Code project: last session, unfinished steps, tags and links, recipes, git and notes."
   - `icon`: `bookmark`
   - `capabilities`: `{ "desktop": {}, "sample": {} }`. `desktop` lets the installed app read files, run git, show a menu bar item and register its ⌥⇧K shortcut; `sample` lets its briefing, recipes and weekly story ask Claude, only when the person presses those buttons.
5. **Walk them through installing it** (these clicks are theirs; you cannot make them):
   1. Open the artifact you just published, click its name at the top, choose **Install as app**.
   2. Open **Nerede Kaldım** from the Dock or Applications › Claude Apps on a Mac, the Start menu on Windows, or the applications menu on Linux, and press **Start**. The first time, its window opens in the middle of the screen, sized to fit it.
   3. Allow **full access** when asked. Tell them plainly what that means: the app can read files and run commands on their computer. It uses that to read Claude Code's session files and their Codex chats and to run git, read-only, and writes only `~/.nerede-kaldim/`. It may also ask to show a menu bar item and to use ⌥⇧K. Every update of the app asks again.
   4. If the window was in full screen, it leaves full screen by itself while it asks for access (Claude can't show its permission dialog over a full-screen window) and can go full screen again right after.
6. **Done.** Tell them `/nerede-kaldim` in Claude Code now opens the app at the project they are in, and that the app and the plugin's panel share notes, so a note left in one shows in the other.
