---
name: install-app
description: Builds the "Where I Left Off" (Nerede Kaldım) desktop app for this person from the plugin's finished app page, publishes it as their own Claude artifact with computer access, and walks them through "Install as app". Use when the person asks to install, build or set up the Where I Left Off / Nerede Kaldım app, or the claude-memory desktop app.
---

# Install the Where I Left Off app

The app is a finished, single HTML page: `app.html`, next to this file. It reads the person's Claude Code sessions (`~/.claude/projects`) and git on their computer, and writes only its own notes file, `~/.nerede-kaldim/notlar.json`, which the Where I Left Off plugin shares. Publish it unchanged: the same page for everyone, so it behaves exactly as tested.

Talk to the person in their language, one short line per step.

## Steps

1. **Check you can publish an artifact.** You need the `Artifact` tool, which the Claude desktop app's Code tab has. If you don't have it, say so and give the other way: open Claude → Artifacts → **+** → **Chat**, paste the prompt from `app/PROMPT.md` in this repository (`app/PROMPT.tr.md` in Turkish), then continue from step 5. Stop here.
2. **Read `app.html` in full** before publishing it: you are distributing a file you did not write. If anything in it looks unlike the description above (it sends data somewhere, or writes outside `~/.nerede-kaldim`), stop and tell the person.
3. **Copy it to your scratchpad**, since the Artifact tool sends only files under the working directory or the scratchpad: `cp "<this skill's folder>/app.html" "<scratchpad>/where-i-left-off/index.html"`.
4. **Publish it.** Call the Artifact tool's `quickstart` (intent `other`) first if you have not this session, and load the `artifact-capabilities` skill, which the tool requires before passing capabilities. Then publish:
   - `file_path`: the copy from step 3
   - `title`: "Where I Left Off" (or "Nerede Kaldım" for a Turkish speaker; the app itself follows the computer's language)
   - `description`: "Shows where you left off in each Claude Code project: last session, unfinished steps, git, notes."
   - `icon`: `bookmark`
   - `capabilities`: `{ "desktop": {}, "sample": {} }`. `desktop` lets the installed app read files and run git; `sample` lets its "Ask Claude" button ask Claude for a briefing.
5. **Walk them through installing it** (these clicks are theirs; you cannot make them):
   1. Open the artifact you just published, click its name at the top, choose **Install as app**.
   2. Open it from the Dock (or Applications › Claude Apps) and press **Start**.
   3. Allow **full access** when asked. Tell them plainly what that means: the app can read files and run commands on their computer. It uses that to read Claude Code's session files and run git, read-only, and writes only `~/.nerede-kaldim/`. Every update of the app asks again.
6. **Done.** Tell them the app and the Where I Left Off panel share notes, so a note left in one shows in the other.
