<div align="center">

<img src="https://cdn.simpleicons.org/claude/D97757" height="52" alt="Claude">&nbsp;&nbsp;<img src="docs/images/handoff-arrows.svg" height="52" alt="and">&nbsp;&nbsp;<picture><source media="(prefers-color-scheme: dark)" srcset="docs/images/codex-logo-light.png"><img src="docs/images/codex-logo-dark.png" height="52" alt="Codex"></picture>

# AI Savepoint

### Where you left off, in every Claude Code project and every Codex chat

**Every new Claude Code chat starts knowing where you left off. A desktop app for Windows, macOS and Linux shows it for all your projects at once, reads your Codex chats too, and hands a Codex chat over to Claude in one click.**<br>
No notes to keep, no vault, no MCP server, no API key. It reads what is already on your computer: your Claude Code sessions, your Codex chats and git.

[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?style=flat-square)](#install-with-one-message)
[![Codex chats too](https://img.shields.io/badge/Codex-chats_too-111111?style=flat-square)](#-your-codex-chats-on-their-own-page)
[![Windows](https://img.shields.io/badge/Windows-0078D4?style=flat-square&logo=data:image/svg%2bxml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0iI2ZmZmZmZiIgZD0iTTMgM2g4LjV2OC41SDN6TTEyLjUgM0gyMXY4LjVoLTguNXpNMyAxMi41aDguNVYyMUgzek0xMi41IDEyLjVIMjFWMjFoLTguNXoiLz48L3N2Zz4=)](#the-desktop-app)
[![macOS](https://img.shields.io/badge/macOS-000000?style=flat-square&logo=apple&logoColor=white)](#the-desktop-app)
[![Linux](https://img.shields.io/badge/Linux-FCC624?style=flat-square&logo=linux&logoColor=black)](#the-desktop-app)
[![Setup: one link](https://img.shields.io/badge/setup-one_link-2ea44f?style=flat-square)](#install-with-one-message)
[![No MCP server](https://img.shields.io/badge/MCP_server-not_needed-5B9BD5?style=flat-square)](#built-entirely-inside-claude)
[![Any language](https://img.shields.io/badge/languages-any-8A63D2?style=flat-square)](#any-language)
[![Local only](https://img.shields.io/badge/data-stays_on_your_computer-555?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

▶ **Video (Turkish):** [building AI Savepoint as a desktop app with Claude Artifacts](https://youtu.be/_oSWqD4JbJE)

**[English](#why) · [Türkçe](#türkçe)**

https://github.com/user-attachments/assets/8fa10c40-8078-44a6-9535-cb19fd086ee4

<img src="docs/images/where-you-left-off.png" alt="Nerede Kaldım desktop app: where you left off in a project, with Claude's summary, your last request, unfinished steps, tags, links to related sessions, a Continue button, Claude's briefing and a Codex button at the top of the sidebar" width="100%">

<sub>Screenshots use example projects.</sub>

</div>

## Claude Code and Codex, in one place

<table>
<tr>
<td width="50%" valign="top">

### 👀 See it all in one place

Every Claude Code project and every Codex chat, in **one app**: where you left off in each, what is still unfinished, which files changed and what never made it into git. No more opening two apps and scrolling back through old chats to remember what you were doing.

</td>
<td width="50%" valign="top">

### 🔁 Hit your limit? Switch, don't start over

Codex says you've reached your limit in the middle of a task? Press **Hand off to Claude**. A new Claude Code session opens **in the same folder** with the whole story already typed in: what you asked for, what Codex did, which files it changed and what is still open. Claude checks it against the files and carries on.

</td>
</tr>
</table>

| 1. Codex stops mid-task | 2. One click | 3. Claude carries on |
|---|---|---|
| Your limit runs out, or you want a second opinion | **Hand off to Claude** on the chat's card | Same folder, same story, no explaining again |

## Install with one message

Open the **Code** tab in the Claude desktop app (or `claude` in a terminal), start a chat and paste:

```text
https://github.com/YildizDikme/ai-savepoint install this
```

> [!CAUTION]
> **Install it from inside Claude Code, by giving Claude this link.** The desktop app is a Claude **Artifact**: Claude publishes it for you as your own app, which only works from the **Code** tab of the Claude desktop app. Downloading or cloning the repository by hand does not set up the app, and a terminal `claude` installs the mod only.
>
> **What it keeps track of today:** your **Claude Code** sessions and your **Codex** chats, on their own and as you work. Regular chats in claude.ai, the Claude app's Chat tab or ChatGPT are not included yet.

That's it. Claude reads [INSTALL.md](INSTALL.md), installs the plugin, shows you which of your projects it found, and offers to set up the desktop app. Open a new chat in any project and ask *"where did we leave off?"*, or type `/nerede-kaldim` to open the app right at that project.

<details>
<summary>Prefer to install it yourself?</summary>

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/ai-savepoint
```

Or in the Claude desktop app: **+** next to the message box → **Plugins** → **Add marketplace** → `YildizDikme/ai-savepoint` → **Add plugin**. Then run `/where-i-left-off:install-app` in a chat to get the desktop app.

</details>

## Why

You close a project on Friday. On Monday the first half hour goes to one question: *what was I doing?*

- **Claude Code starts every chat from zero.** It either doesn't know where you stopped, or it opens file after file to find out.
- **Git doesn't know either.** With an agent writing the code, days of work pile up between commits. The last commit says Tuesday; the real work stopped Friday.
- **Two AIs, two memories.** Half the work happened in Codex, half in Claude, and neither knows what the other did.
- **Memory setups take work.** Obsidian vaults, memory servers, hand-written notes: all useful, all something to set up and keep feeding.

AI Savepoint takes none of that. Everything it needs is already on your computer.

## What you get

It comes in two parts that share one memory: a **mod** inside Claude Code (the `where-i-left-off` plugin), and **Nerede Kaldım** (*Where I Left Off*), a desktop app.

### ⭐ Highlights: what needs you right now
The app opens on the few things that need you most across all your projects, picked out on its own: a step left unfinished (and for how many sessions), changes that never made it into git, a Codex chat cut short. Each comes with a suggestion and one click: **Continue in Claude** opens a new Claude Code session in that folder with the whole context typed in, **Have Claude prepare commits** asks Claude to split the changes into commits (and wait for your yes), **Hand off to Claude** moves a Codex chat over. Hide anything with ×. No tokens: it is all worked out from what is already on your computer.

<img src="docs/images/highlights.png" alt="Highlights: unfinished steps, uncommitted files and a Codex chat cut short, each with Continue in Claude, Have Claude prepare commits or Hand off to Claude" width="100%">

### 🔎 Search the past, months back
**⌘F** searches every session it has ever seen, in every project: titles, your requests, Claude's recaps and replies, the steps left open, and Codex chats too, ignoring case and accents. Press **Enter** to search inside the full text of every chat still on disk, so a reason you gave in the middle of a conversation months ago turns up too (a few gigabytes take about a second). Nothing is forgotten: when Claude Code deletes old transcripts (after 30 days unless you change it), the app keeps what it read from them and the mod keeps a card for every session.

<img src="docs/images/search-past.png" alt="Searching the past for scroll: matches in the session summaries and, inside the chats, the sentences where scroll was discussed, with dates" width="100%">

### 🧠 New chats already know where you left off
The first message of every new chat carries a short note: the last session that really worked in this project, Claude's own recap of it, the steps left unfinished, your note to yourself and the state of git. Ask *"where did we leave off?"* and Claude answers at once, **without opening a single file**. After each of Claude's replies the chat is saved to the project's memory, so it outlives Claude Code's cleanup of old transcripts.
 It opens with what matters most right now: work that is not in git yet, and the step that has stayed open the longest.
### 📍 Where you left off, in every project
The app lists all your Claude Code projects: pinned ones first, then the ones you worked on most in the last 30 days. Pick one and the first card is where you left off: the session's title, Claude's summary, your last request, the unfinished steps and the branch or worktree. **Continue** copies a message that picks the work back up, including what you did in the sessions you linked to it. Below it: **Claude's briefing** on demand, a note for your future self, lines of work, git (with *"last commit 4 days ago, last work with Claude today: the work in between is not in git yet"*) and the last 14 days at a glance.

### 🧩 Your Codex chats, on their own page

<img src="docs/images/codex.png" alt="The Codex page: where you left off in Codex with your last request, Codex's last reply, the files it changed and uncommitted changes, with Continue in Codex, Hand off to Claude and Open folder buttons, and the chats still in progress below" width="100%">

The big **Codex** button at the top of the sidebar (⌘4) opens your Codex chats on a page of their own; your Claude projects stay Claude-only.

- **Where you left off in Codex:** your last request, Codex's last reply, the files it changed and the folder's uncommitted changes.
- **In progress:** chats that were interrupted, or whose last reply says something is still open (*"Safari autoplay is not tested yet"*).
- **All chats,** grouped by project. When the same folder is also a Claude project, one click takes you to its Claude side.
- **Continue in Codex** opens that exact chat in the Codex app. If Codex was closed, it waits for Codex to start before opening the chat.

It reads both the Codex desktop app's chats and the Codex CLI's log files, read only.

<img src="docs/images/codex-all.png" alt="All Codex chats grouped by project, one of them opened: its request, Codex's reply, what was left open and the files it changed" width="100%">

### 🤝 Hand a Codex chat to Claude

**Hand off to Claude** turns a Codex chat into a handoff note and opens a **new Claude Code session in the same folder** with the note already typed in, ready for you to send. The files are already in the folder; what Claude was missing is the story. The note carries what you asked for at the start and after, Codex's last reply, the files it changed, what was left open, the branch and the git state, and it asks Claude to check all that against the files first (and to trust the files where they disagree).

<details>
<summary>What a handoff note looks like</summary>

```markdown
I started this work in Codex and want to continue it here in Claude Code. Below is a summary of that
Codex chat. First look at the files in this folder and the git state and compare them with the summary,
then tell me briefly where we left off and what the next step is. Where the summary and the files
disagree, trust the files. This session should be open in /Users/demo/code/podcast-landing; if it is
not, stop and tell me.

# Codex chat: Hero video for the landing page
- Folder: /Users/demo/code/podcast-landing
- Branch: main
- Last worked on: Saturday, November 28, 2026 at 11:40 AM · 3 turns

## What I asked for at the start
> put a short muted hero video at the top of the landing page

## My last request
> show a light image instead of the video on mobile

## Codex's last reply
> On desktop the video plays muted and looped; on mobile a compressed image takes its place.
> The poster frame for the video is still missing. Safari autoplay is not tested yet.

## Files Codex changed
- src/components/Hero.astro (changed)
- public/hero.mp4 (added)
- public/hero-mobile.webp (added)

## Left open in the reply
- The poster frame for the video is still missing
- Safari autoplay is not tested yet
```

</details>

The first time for a folder, Claude asks whether you trust it. The note is also copied to the clipboard and kept in `~/.nerede-kaldim/devir/`, in case Claude can't be opened.

### ✅ Unfinished, across every project

<img src="docs/images/unfinished.png" alt="Unfinished: open steps from every project grouped by project, each with how long it has waited, and Continue, Done and Drop buttons" width="100%">

Every step Claude's task lists left open, from every project, in one list, with how long each has waited. It also reads Claude's own end-of-session summaries for what they say is still open (*"Safari on iPhone is not checked yet"*, *"4K henüz alınmadı"*) and lists those too, marked **from summary**; lines that only say nothing was committed are left out, since the git section shows that live. **Continue** copies a message that starts from that exact step; **Done** and **Drop** close it (and can be undone).

### 🕸️ Tags and links, and a map of them

<table>
<tr>
<td width="50%"><img src="docs/images/link-map.png" alt="Link Map: every session is a dot, every link you made is a line, with suggested links on the side"></td>
<td width="50%"><img src="docs/images/link-map-tag.png" alt="Link Map filtered by the #animation tag: only the sessions with that tag and the links between them"></td>
</tr>
<tr>
<td align="center"><sub>Every session is a dot, every link you made a line</sub></td>
<td align="center"><sub>Filtered by a tag</sub></td>
</tr>
</table>

Tag any session (`#video`, `#performance`) and link sessions that belong together, across projects. The app **suggests** links when two sessions worked on the same thing (*"You worked on “subtitle” and “timing” in both of these sessions. Do you want to link them?"*), but nothing is linked until you say so, and **a shared tag never links two sessions by itself**. The **Link Map** (⌘L) draws it all: click a dot to open that session, filter by a tag to see only what you gave it.

### 📖 Recipes from work you keep repeating

<img src="docs/images/recipes.png" alt="Recipes: a job done in four projects, turned by Claude into a Claude Code skill with steps and things to watch out for" width="100%">

When you do the same job in three or more projects, it shows up under **Recipes**. Press **Make recipe** and Claude turns those sessions into a step-by-step Claude Code skill (a `SKILL.md`), so next time Claude doesn't start from scratch. The app saves it in `~/.nerede-kaldim/tarifler/` and gives you the one command that installs it in `~/.claude/skills`.

### 🗓️ The story of your week

<img src="docs/images/this-week.png" alt="This week: sessions, projects, days, commits, new links and steps done, a story of the week written by Claude, and the projects worked on" width="100%">

Sessions, projects, days, commits, new links and finished steps for any week, with the projects you touched. **Ask Claude to write it** turns the week into a short story: a ready draft for a video narration, a standup or a post.

### ⚡ From anywhere

<img src="docs/images/quick-switch.png" alt="Quick switch: type a project name, Enter opens it, Command Enter opens it and copies the Continue message" width="100%">

- `/nerede-kaldim` in Claude Code opens the app **right at the project you are in**.
- **⌥⇧K** brings the app up from any app with **Quick switch**: type a project, ↵ opens it, ⌘↵ opens it and copies the Continue message.
- A **menu bar** item lists your recent projects, Unfinished, This week, Recipes and the map.

## Any language

The mod's panel and the app open in your computer's language, and the panel also follows the language you write to Claude in. English and Turkish are written by hand; for **any other language**, Claude translates the interface once, the first time, and it is kept on your computer. Dates, times and plurals follow your language's own rules. A language picker chooses one for good.

## How it works

```mermaid
flowchart LR
    T["Your Claude Code chats<br/>~/.claude/projects"] --> M
    G["git<br/>branches · commits · uncommitted files"] --> M
    T --> A
    G --> A
    X["Your Codex chats<br/>~/.codex, read only"] --> A
    M(("The mod<br/>inside Claude Code"))
    A(("Nerede Kaldım<br/>desktop app"))
    M --> C["New chat<br/>already knows where you left off"]
    M --> P["Side panel<br/>/where-was-i"]
    M -- "/nerede-kaldim" --> A
    M <--> S[("~/.nerede-kaldim<br/>memory · notes · tags · links · recipes")]
    A <--> S
    A --> V["Highlights · Search the past · Where you left off<br/>Unfinished · This week · Recipes · Link Map · Codex"]
    A -- "Hand off to Claude" --> N["New Claude Code session<br/>with the Codex chat's story"]
```

1. **Reads** the end of each transcript (the files reach 80 MB, so it never loads them whole): the title, your last request, Claude's recap and the unfinished steps of its task list.
2. **Checks the work**: which files each chat edited and which folders its commands went into, so every chat is counted in the project it actually worked on. For long sessions the app also searches the whole file with `grep` for the files Claude changed, once per file and in the background after it opens, so a session that ended with only questions still counts as the work it did earlier. A chat opened in one folder that worked on another project goes where the work went, and you can move a wrong one with *"This session doesn't belong to this project"*.
3. **Asks git** for the branch, uncommitted files, recent commits and worktrees.
4. **Reads Codex**, if you have it: the Codex app's own database (the chat list from a copy made in a temporary folder and deleted right after, the history opened without taking any lock), or the Codex CLI's log files when there is no database. Nothing of Codex's is ever written to.
5. **Hands Claude a short note** with the first message of a new chat, and **shows it all** in the panel and the app. Everything the two write goes to `~/.nerede-kaldim/`, which they share.

## Commands and shortcuts

| In Claude Code | What it does |
|---|---|
| `/nerede-kaldim` | Opens the Nerede Kaldım app at this project (the panel, if the app isn't installed; on Windows the panel, and the app goes there when you open it) |
| `/where-was-i` | Opens the side panel |
| `/leave-note <text>` · `/biraktim <text>` | Leaves a note for next time |
| `/where-i-left-off:install-app` | Sets up the desktop app for you |

| In the app | |
|---|---|
| ⌥⇧K | Bring the app up from anywhere, with Quick switch |
| ⌘P | Quick switch |
| ⌘K | Search projects |
| ⌘1 · ⌘2 · ⌘3 · ⌘4 | Unfinished · This week · Recipes · Codex |
| ⌘L | Link Map |
| ⌘0 | Highlights |
| ⌘F | Search the past |
| ⌘N | Write a note |
| ⌘R | Refresh (it also keeps itself current while open) |

## The desktop app

Run `/where-i-left-off:install-app` in Claude Code (or say yes when the installer offers it). Claude publishes the app from [skills/install-app/app.html](skills/install-app/app.html) as your own Claude Artifact; then click its name → **Install as app**, open **Nerede Kaldım** from the Dock (on Windows the Start menu, on Linux the applications menu) and press **Start**.

- **Windows, macOS and Linux.** On a Mac the app reads with macOS's own tools (`sh`, `grep`, `awk`, `sqlite3`, `open`), and on Linux with the same scripts and Linux's own versions of those tools (`xdg-open` for links; without `sqlite3`, Codex chats come from Codex's log files). Linux needs Claude's desktop app for Linux (Ubuntu 22.04+ and Debian 12+). On Windows it lists files through the Claude app and does the rest with Windows PowerShell, which every Windows 10 and 11 has: its small read-only scripts are written to `~/.nerede-kaldim/ps/` and run from there. Shortcuts use Ctrl instead of ⌘, the settings live under the **⋯** button, and Codex chats are read from Codex's own log files (Windows has no `sqlite3` for its database). On Windows and Linux the shortcuts use Ctrl and the settings sit under the **⋯** button. Anywhere else it shows a short message and stops, without reading or changing anything.
- **Windows and Linux are new.** Their scripts give the same results as the macOS ones on the same data (Windows: 336 real chats and Codex logs, plus a simulated Windows disk; Linux: the same chats read in Ubuntu 24.04). If something looks wrong on your system, please open an issue.
- **It stays current while open.** Every few seconds it looks at the sizes and times of your Claude and Codex chat files (nothing is opened) and reads again only the side that changed. The new chat shows up while you watch, without a spinner, and where you were stays: the scroll position, the open project, open cards and a half-typed note. It waits while you click, type, select text or have a dialog open, and a very long chat never keeps your computer busy.
- **Its window fits your screen.** The first time, it opens in the middle of the screen with room around it (at most 1280 × 840, never smaller than 720 × 520). After that it keeps the size you give it; only a window that ended up partly off the screen is moved back.
- **Full access.** The app asks for full access to your computer. It uses it to read Claude Code's session files and your Codex chats and to run git, all read-only, and writes only to `~/.nerede-kaldim/`. Give full access only to apps you trust; its whole source is [one file](skills/install-app/app.html). It also asks to show its menu bar item and to register ⌥⇧K. Every update of the app asks for access again.
- **Full screen.** Claude can't show its permission dialog over a full-screen window, so while a permission is still needed the window leaves full screen by itself and can go full screen again right after.

## Built entirely inside Claude

This whole project is two things Claude already runs. Nothing to host, nothing to keep alive:

| Piece | What it is | Needs |
|---|---|---|
| **The mod** | A [Claude Code](https://docs.claude.com/en/docs/claude-code) plugin: the memory note, a side panel and commands, in TypeScript | Claude Code |
| **The desktop app** | A Claude Artifact installed as an app, with permission to read files and run git | The Claude desktop app on macOS or Windows |

**No MCP server. No API key. No database of its own. No background service. No build step.**

Both were made by describing them to Claude in plain language: Turkish, as it happens, over a few conversations. If your team has a workflow that lives in a dozen tabs, you may not need another integration: ask Claude to build the tool, in your own language, and it runs inside Claude.

## How it compares

| | **AI Savepoint** | CLAUDE.md / notes you write | Obsidian vault setups | Memory MCP servers |
|---|---|---|---|---|
| Setup | Paste one link to Claude | Write it and keep it current | Vault, plugin, conventions | Install and configure a server |
| Uses the chats you already had | ✅ From day one | ❌ | ❌ | Usually only after setup |
| Sees agent work that never reached git | ✅ Transcripts + git | Only if you wrote it down | Only if you wrote it down | Depends on the server |
| Your Codex chats too | ✅ Read, and handed to Claude | ❌ | ❌ | Depends on the server |
| Tags and links between work | ✅ Yours, with suggestions | ❌ | ✅ By hand | Depends on the server |
| Something extra running | Nothing | Nothing | Obsidian | A server process |
| Data leaves your computer | No | No | Depends on your sync | Depends on the server |

They work well together: keep CLAUDE.md for how your project is built, and let AI Savepoint remember where you stopped.

## Privacy

- Everything is read on your computer. The mod and the app send nothing anywhere on their own.
- The "where you left off" note goes to Claude only inside your own chat.
- **Ask Claude**, **Make recipe** and **Ask Claude to write it** send a short summary of the sessions involved, only when you press them.
- **Hand off to Claude** puts the Codex chat's note into a new Claude Code chat only when you press it, and you read it there before you send it.
- Codex is only read. The app never writes to `~/.codex`, not even its lock files.
- For a language other than English or Turkish, the interface's own words are sent once to be translated. Your data is not.
- Link suggestions are worked out on your computer; nothing is sent for them.
- Everything lives in `~/.nerede-kaldim/`: `memory/` (the mod's saved sessions), `notlar.json` (notes, pins, hidden sessions), `baglantilar.json` (tags and links), `app-data.json` (closed steps, recipes, weekly stories), `tarifler/` (recipe skills), `devir/` (handoff notes). Delete the folder and everything is forgotten.

## FAQ

<details>
<summary><b>How do I give Claude Code memory between sessions?</b></summary>

Install this plugin (paste the repository link into Claude Code and say "install this"). From then on, the first message of every new chat carries where you left off in that project, read from your earlier sessions and git. Nothing to write or maintain.
</details>

<details>
<summary><b>Does it work with Codex?</b></summary>

Yes, in the desktop app. It reads the Codex desktop app's chats and the Codex CLI's log files (in `~/.codex`, or wherever `CODEX_HOME` points), read only, and shows them on their own page. **Continue in Codex** opens a chat in the Codex app (with only the CLI, it copies `codex resume <id>` for you instead), and **Hand off to Claude** continues it in Claude Code. If you don't use Codex, the Codex button simply doesn't appear.
</details>

<details>
<summary><b>Does it need an MCP server, an API key or Obsidian?</b></summary>

No. It is a Claude Code plugin and a Claude Artifact that read files already on your computer. There is no server to run and no key to set.
</details>

<details>
<summary><b>How is it different from CLAUDE.md or Claude Code's own memory?</b></summary>

CLAUDE.md and Claude's memory files hold what someone wrote down. AI Savepoint reads what actually happened: every chat's recap, last request and unfinished steps, plus git. It works on projects where nobody wrote anything down, and Claude doesn't need to open files to find out.
</details>

<details>
<summary><b>Will it link my sessions on its own?</b></summary>

No. It suggests links when two sessions worked on the same thing, and you decide. Tags never create links by themselves either.
</details>

<details>
<summary><b>Does it work in the Claude desktop app?</b></summary>

Yes: the mod works in the desktop app's Code tab and in the terminal, and the app uses the Claude desktop app's Install as app.
</details>

<details>
<summary><b>Does it cost tokens?</b></summary>

A little: the note on the first message of a new chat is a few hundred tokens. The briefing, recipes and the weekly story run only when you press them, and a translation happens once per language.
</details>

<details>
<summary><b>Which systems does it run on?</b></summary>

The desktop app runs on **Windows**, **macOS** and **Linux** (with Claude's desktop app for Linux, on Ubuntu 22.04+ or Debian 12+). The mod runs on all three. On Windows and Linux, `/nerede-kaldim` can't start the installed app yet: it opens the side panel, and the app goes to that project as soon as you open it from the Start menu or your applications menu. Windows and Linux support is new: their scripts give the same results as the macOS ones on the same real data.
</details>

<details>
<summary><b>How do I turn it off or remove it?</b></summary>

The panel's **Automatic memory** switch turns off the note. `claude plugin uninstall where-i-left-off` removes the mod; the app is removed like any other app on your computer (on a Mac it is in `~/Applications/Claude Apps`). Deleting `~/.nerede-kaldim/` removes what they saved.
</details>

## Contributing

Issues and pull requests are welcome. `claude plugin validate .` and `claude plugin test .` must both pass. If it saved you a Monday morning, a ⭐ helps other people find it.

---

## Türkçe

<img src="docs/images/kaldigin-yer.png" alt="Nerede Kaldım: bir projede kaldığın yer, Claude'un özeti, son isteğin, yarım kalan adımlar, etiketler, bağlantılı oturumlar ve Devam et düğmesi" width="100%">

<sub>Ekran görüntüleri örnek projelerle çekildi.</sub>

### Claude Code ve Codex için kayıt noktası

**Her yeni Claude Code sohbeti, o projede nerede kaldığını bilerek başlar. Nerede Kaldım uygulaması da bunu bütün projelerin için tek yerde gösterir, Codex sohbetlerini de okur ve bir Codex sohbetini tek tıkla Claude'a devreder.** Not tutman, vault kurman, MCP sunucusu ya da API anahtarı gerekmez. Bilgisayarında zaten olanı okur: Claude Code sohbetlerini, Codex sohbetlerini ve git'i.

### Claude Code ve Codex, tek yerde

- **👀 Hepsini tek yerde gör.** Bütün Claude Code projelerin ve bütün Codex sohbetlerin **tek bir uygulamada**: her birinde nerede kaldığın, nelerin yarım kaldığı, hangi dosyaların değiştiği ve neyin henüz git'e girmediği. İki uygulama açıp eski sohbetlerde ne yaptığını aramana gerek kalmaz.
- **🔁 Limitin mi doldu? Baştan başlama, geç.** Codex işin ortasında limitin dolduğunu mu söyledi? **Claude'a devret**'e bas. Aynı klasörde yeni bir Claude Code oturumu açılır ve bütün hikâye içine yazılı gelir: ne istediğin, Codex'in ne yaptığı, hangi dosyaları değiştirdiği ve neyin yarım kaldığı. Claude bunu dosyalarla karşılaştırır ve kaldığın yerden devam eder.

| 1. Codex işin ortasında durur | 2. Tek tık | 3. Claude devam eder |
|---|---|---|
| Limitin doldu ya da ikinci bir görüş istiyorsun | Sohbetin kartında **Claude'a devret** | Aynı klasör, aynı hikâye, baştan anlatmak yok |

### Tek mesajla kurulum

Claude masaüstü uygulamasında **Code** sekmesini aç (ya da terminalde `claude`), bir sohbet başlat ve şunu yapıştır:

```text
https://github.com/YildizDikme/ai-savepoint bunu kur
```

> [!CAUTION]
> **Dikkat: Claude Code'un içinden, Claude'a bu linki vererek kur.** Masaüstü uygulaması bir Claude **Artifact**'i: Claude onu senin için kendi uygulaman olarak yayınlıyor, bu da yalnızca Claude masaüstü uygulamasının **Code** sekmesinden olur. Repoyu elle indirmek ya da klonlamak uygulamayı kurmaz; terminaldeki `claude` yalnızca modu kurar.
>
> **Şu an neyi kaydediyor:** **Claude Code** oturumlarını ve **Codex** sohbetlerini, sen çalıştıkça kendiliğinden. claude.ai'deki, Claude uygulamasının Sohbet sekmesindeki ya da ChatGPT'deki normal sohbetler henüz dahil değil.

Claude [INSTALL.md](INSTALL.md) dosyasını okur, modu kurar, bulduğu projeleri gösterir ve istersen masaüstü uygulamasını da kurar. Kendin kurmak istersen:

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/ai-savepoint
```

Uygulama için bir sohbette `/where-i-left-off:install-app` yaz.

### Ne yapar

- **Yeni sohbetler kaldığın yeri zaten bilir.** İlk mesajına kısa bir not eklenir: son çalışılan oturum, Claude'un özeti, yarım kalan adımlar, kendine bıraktığın not ve git durumu. "Nerede kalmıştık?" diye sorarsın, Claude tek bir dosya açmadan cevap verir. Her sohbet projenin hafızasına kaydedilir. Notun başında şu an en önemli olan durur: git'e girmemiş iş ve en uzun süredir açık kalan adım.
- **Öne çıkanlar.** Uygulama, bütün projelerinde şu an en çok dikkat isteyen birkaç işle açılır: yarım kalan bir adım (kaç oturumdur açık olduğuyla), git'e girmemiş değişiklikler, Codex'te yarıda kalan bir sohbet. Her birinin yanında bir öneri ve tek tık var: **Claude'da devam et** o klasörde bütün bağlamı yazılı yeni bir Claude Code oturumu açar, **Claude'a commit hazırlat** değişiklikleri commit'lere ayırtır (onayını bekler), **Claude'a devret** Codex sohbetini taşır. Token harcamaz.
- **Geçmişte ara (⌘F).** Bütün projelerdeki bütün oturumlarda arar: başlıklar, isteklerin, Claude'un özetleri ve cevapları, yarım kalanlar ve Codex sohbetleri. **Enter**'a basınca diskteki bütün sohbetlerin tamamında arar; aylar önce bir konuşmanın ortasında söylediğin bir gerekçe de bulunur. Hiçbir şey unutulmaz: Claude Code eski sohbetleri silse de (varsayılan 30 gün) uygulama onlardan okuduğunu, mod da her oturumun kartını saklar.

<img src="docs/images/highlights-tr.png" alt="Öne çıkanlar: yarım kalan adımlar, commit edilmemiş dosyalar ve Codex'te yarıda kalan bir sohbet; Claude'da devam et, Claude'a commit hazırlat ve Claude'a devret düğmeleri" width="100%">

- **Kaldığın yer, bütün projelerinde.** Uygulama bütün projelerini listeler. Birini seçince kaldığın yeri, Claude'un özetini, son isteğini ve yarım kalan adımları gösterir. **Devam et**, bağladığın oturumların özetiyle birlikte kaldığın yerden devam ettiren mesajı kopyalar.
- **Codex sohbetlerin de.** Kenar çubuğunun üstündeki büyük **Codex** butonu (⌘4) Codex sohbetlerini ayrı bir sayfada açar. Sayfada şunlar var:
  - Codex'te kaldığın yer, yarıda kalan ya da cevabında yarım iş bırakan sohbetler ve proje proje bütün sohbetler.
  - **Codex'te devam et** o sohbeti Codex'te açar; Codex kapalıysa açılmasını bekler.
  - Codex'in masaüstü uygulamasını da terminaldeki Codex CLI'ı da okur, yalnızca okuyarak.
- **Claude'a devret.** Bir Codex sohbetini devir notuna çevirir ve aynı klasörde, not içine yazılmış yeni bir Claude Code oturumu açar. Notta neler istediğin, Codex'in son cevabı, değiştirdiği dosyalar ve yarım kalanlar var. Claude'dan önce dosyalarla karşılaştırmasını ister; göndermek sende.
- **Yarım işler:** bütün projelerdeki tamamlanmamış adımlar tek listede, her birinin kaç gündür beklediğiyle. Claude'un oturum sonu özetlerinde "henüz denenmedi" gibi yazan yarım kalanlar da **özetten** etiketiyle eklenir. **Bitti** ve **Bırak** ile kapatırsın.
- **Etiketler ve bağlantılar:** oturumlara etiket ekler, birbiriyle ilgili oturumları bağlarsın. Uygulama benzer işleri fark edip bağlantı **önerir**, karar sende. Ortak etiket kendiliğinden bağlantı kurmaz. **Bağlantı Haritası**'nda her oturum bir nokta, her bağlantı bir çizgi; noktaya tıklayınca oturum açılır, etikete göre filtrelenir.
- **Tarifler:** aynı işi üç ya da daha fazla projede yaptıysan Claude bu oturumlardan bir Claude Code skill'i yazar.
- **Bu hafta:** haftanın oturumları, projeleri, commitleri ve biten adımları; Claude'a video anlatımı ya da paylaşım için kısa bir hikâye yazdırabilirsin.
- **Her yerden:** Claude Code'da `/nerede-kaldim` uygulamayı o projede açar. **⌥⇧K** uygulamayı her yerden Hızlı geçiş ile açar. Menü çubuğunda son projelerin durur.
- **Her dilde:** panel ve uygulama bilgisayarının dilinde açılır. Türkçe ve İngilizce elle yazıldı; başka bir dili Claude bir kez çevirir.

<img src="docs/images/codex-tr.png" alt="Codex sayfası: Codex'te kaldığın yer, son isteğin, Codex'in son cevabı, değişen dosyalar, Codex'te devam et ve Claude'a devret düğmeleri" width="100%">

### Komutlar

| Claude Code'da | Ne yapar |
|---|---|
| `/nerede-kaldim` | Nerede Kaldım uygulamasını bu projede açar (uygulama kurulu değilse paneli) |
| `/where-was-i` | Yan paneli açar |
| `/biraktim <not>` | Bir dahaki sefer için not bırakır |
| `/where-i-left-off:install-app` | Masaüstü uygulamasını kurar |

Uygulamada: **⌘0** Öne çıkanlar, **⌘F** Geçmişte ara, **⌘K** proje ara, **⌘1–4** Yarım işler, Bu hafta, Tarifler, Codex. Windows ve Linux'ta ⌘ yerine Ctrl.

### Sistem

Masaüstü uygulaması **Windows**, **macOS** ve **Linux**'ta çalışır. Linux'ta Claude'un Linux uygulaması gerekir (Ubuntu 22.04+ ya da Debian 12+); Mac'teki betiklerin aynısını Linux'un kendi araçlarıyla çalıştırır. Windows'ta dosyaları Claude uygulaması üzerinden listeler, gerisini her Windows 10 ve 11'de olan PowerShell ile yapar. Windows ve Linux'ta kısayollar ⌘ yerine Ctrl ile, ayarlar **⋯** düğmesinde. Windows ve Linux desteği yeni: betikleri aynı gerçek verilerde Mac'teki karşılıklarıyla aynı sonucu veriyor. Açık dururken kendini yeniler: birkaç saniyede bir Claude ve Codex sohbet dosyalarının yalnızca boyutuna ve saatine bakar, bir şey değiştiyse o tarafı sessizce yeniden okur. Kaydırdığın yer, açık proje ve yarım yazdığın not yerinde kalır; tıklarken ya da yazarken bekler. İlk açılışta pencere ekranın ortasında, kenarlardan pay bırakarak açılır; sonra senin verdiğin boyutu korur. Tam ekrandayken izin gerekirse pencere tam ekrandan kendisi çıkar, izin verilince yeniden tam ekran yapabilirsin.

### Tamamen Claude'un içinde

Bu proje, Claude'un zaten çalıştırdığı iki şeyden oluşuyor: bir **Claude Code modu** ve **uygulama olarak kurulan bir Claude Artifact**. **MCP sunucusu yok, API anahtarı yok, kendi veritabanı yok, arka planda çalışan servis yok.** İkisi de Claude'a Türkçe anlatılarak yapıldı. Kendi iş akışın için de çoğu zaman başka bir entegrasyon kurmana gerek yok: aracı Claude'a kendi dilinde anlat, Claude'un içinde çalışsın.

### Gizlilik

Her şey bilgisayarında okunur, mod da uygulama da kendiliğinden hiçbir yere veri göndermez. "Kaldığın yer" notu Claude'a sadece kendi sohbetinin içinde gider. Brifing, tarif ve haftalık hikâye ancak sen basınca Claude'a kısa bir özet gönderir. **Claude'a devret** notu ancak sen basınca yeni bir Claude Code sohbetine yazar, göndermeden önce okursun. Codex yalnızca okunur; `~/.codex` içine hiçbir şey yazılmaz. Bağlantı önerileri bilgisayarında hesaplanır. Hafıza, notlar, etiketler, bağlantılar, tarifler ve devir notları `~/.nerede-kaldim/` klasöründe durur; o klasörü silersen her şey unutulur.

### Kapatmak ya da kaldırmak

Paneldeki **Otomatik hafıza** düğmesi notu kapatır. `claude plugin uninstall where-i-left-off` modu kaldırır; uygulama bilgisayarındaki diğer uygulamalar gibi kaldırılır (Mac'te `~/Applications/Claude Apps` içinde durur).

---

<div align="center">

Made by [Yıldız Dikme](https://github.com/YildizDikme) with Claude · MIT License<br>
<sub>A community project, not affiliated with or endorsed by Anthropic or OpenAI. Claude is a trademark of Anthropic; Codex and ChatGPT are trademarks of OpenAI.</sub>

</div>
