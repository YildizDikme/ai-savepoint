# Installing AI Savepoint (the where-i-left-off plugin): instructions for Claude

You are Claude, and someone gave you this repository and asked you to install it. Follow these steps in order. Say what each step does in one short line, in the person's language (whatever it is: answer in the language they wrote to you in). Do nothing that is not listed here without asking first.

## 0. Make sure you can run commands

This needs Claude Code: the **Code** tab of the Claude desktop app, or `claude` in a terminal. If you cannot run shell commands on the person's computer (for example in a claude.ai chat), tell them to open the Code tab, paste the repository link there and say "install this", then stop.

## 1. Install the plugin

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/ai-savepoint
```

This adds the marketplace and installs the plugin for the user (every project). If `claude` is not found, or the command fails, give the person the clicks instead: in the Claude desktop app, **+** next to the message box → **Plugins** → **Add marketplace** → `YildizDikme/ai-savepoint` → **Add plugin**.

Check it with `claude plugin list`: `where-i-left-off` should be listed and enabled.

## 2. Show them what memory will cover

Run this read-only summary. It lists the projects with Claude Code sessions in the last 30 days and how many:

```sh
P="${CLAUDE_CONFIG_DIR:-$HOME/.claude}/projects"
for d in "$P"/*/; do
  n=$(find "$d" -maxdepth 1 -name '*.jsonl' -mtime -30 2>/dev/null | wc -l | tr -d ' ')
  [ "$n" -gt 0 ] || continue
  f=$(ls -t "$d"*.jsonl 2>/dev/null | head -1)
  cwd=$(tail -c 300000 "$f" | grep -ao '"cwd":"[^"]*"' | tail -1 | sed 's/^"cwd":"//; s/"$//; s#/\.claude/worktrees/.*##')
  printf '%s\t%s\n' "$n" "${cwd:-?}"
done | awk -F'\t' '{c[$2]+=$1} END {for (p in c) printf "%d\t%s\n", c[p], p}' | sort -rn | head -10
```

Tell them, briefly: how many projects it found and the top few by name (the last folder of each path, not the full path). Say that inside a project, a chat is only counted when it really worked there (edited files or ran commands in that folder), not just because it was opened there.

## 3. Tell them how to use it

- Open a **new chat** in any of those projects. The plugin loads in new chats, not in this one.
- A **Where I Left Off** panel opens on the right: the last session, unfinished steps, git, notes.
- They do not need a command: their first message in a new chat already carries where they left off. Asking "where did we leave off?" gets an answer straight away, without Claude opening files.
- After each of Claude's replies, the chat is saved to the project's memory, so it survives Claude Code deleting old transcripts.
- `/where-was-i` opens the panel, `/leave-note <text>` leaves a note for next time (`/biraktim` in Turkish). `/nerede-kaldim` opens the Nerede Kaldım desktop app at the current project, or the panel when the app isn't installed.
- The panel has an on/off switch for the automatic memory. It works in any language: it opens in the computer's language, follows the language they write in, and the 🌐 button picks one for good. For a language other than English or Turkish, Claude translates the panel once on first use (a small, one-time request) and keeps it in `~/.nerede-kaldim/i18n/`.

## 4. Offer the desktop app (optional)

Ask whether they also want **Nerede Kaldım**, the desktop app: where they left off in every project, unfinished steps across projects, their Codex chats with a button that hands one over to Claude, tags and links with a map, recipes from repeated work and a weekly story, in their Dock. The app runs on macOS only; on another system, say so and skip this step. If yes and you have the `Artifact` tool, follow `skills/install-app/SKILL.md` from this repository now (in a later chat they can also run `/where-i-left-off:install-app`). Without the Artifact tool, tell them to run `/where-i-left-off:install-app` in the Code tab of the Claude desktop app.

## Privacy, in one line for them

Everything is read on their computer, Codex's chats included (read only). Nothing is sent anywhere, except that the note about where they left off goes to Claude inside their own chat, and the app's briefing, recipes, weekly story and Hand off to Claude send a short summary to Claude only when they press those buttons.

## Uninstall

```bash
claude plugin uninstall where-i-left-off
```

The saved memory, notes, tags, links and recipes are in `~/.nerede-kaldim/`; deleting that folder removes them. The desktop app is removed like any other app on their computer (on a Mac it is in `~/Applications/Claude Apps`).
