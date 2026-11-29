<div align="center">

# Where I Left Off: persistent memory for Claude Code

**Every new Claude Code chat starts knowing where you left off.**<br>
No notes to keep, no vault, no MCP server, no API key. It reads what is already on your computer: your earlier Claude Code sessions and git.

[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?style=flat-square)](#install-with-one-message)
[![Setup: one link](https://img.shields.io/badge/setup-one_link-2ea44f?style=flat-square)](#install-with-one-message)
[![No MCP server](https://img.shields.io/badge/MCP_server-not_needed-5B9BD5?style=flat-square)](#built-entirely-inside-claude)
[![Any language](https://img.shields.io/badge/languages-any-8A63D2?style=flat-square)](#any-language)
[![Local only](https://img.shields.io/badge/data-stays_on_your_computer-555?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

**[English](#why) · [Türkçe](#türkçe)**

<img src="docs/images/app-english.png" alt="Where I Left Off desktop app for Claude Code: the last session of a project, Claude's recap, your last request, a Continue button and a warning that recent work is not committed to git yet" width="100%">

</div>

## Install with one message

Open the **Code** tab in the Claude desktop app (or `claude` in a terminal), start a chat and paste:

```text
https://github.com/YildizDikme/claude-memory install this
```

That's it. Claude reads [INSTALL.md](INSTALL.md), installs the plugin, shows you which of your projects it found, and offers to build the desktop app. Open a new chat in any project and ask *"where did we leave off?"*

<details>
<summary>Prefer to install it yourself?</summary>

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory
```

Or in the Claude desktop app: **+** next to the message box → **Plugins** → **Add marketplace** → `YildizDikme/claude-memory` → **Add plugin**.

</details>

## Why

You close a project on Friday. On Monday the first half hour goes to one question: *what was I doing?*

- **Claude Code starts every chat from zero.** It either doesn't know where you stopped, or it opens file after file to find out.
- **Git doesn't know either.** With an agent writing the code, days of work pile up between commits. The last commit says Tuesday; the real work stopped Friday.
- **Memory setups take work.** Obsidian vaults, memory servers, hand-written notes: all useful, all something to set up and keep feeding.

Where I Left Off takes none of that. Everything it needs is already on your computer.

## What you get

### 🧠 New chats already know where you left off
The first message of every new chat carries a short note: the last session that really worked in this project, Claude's own recap of it, the steps left unfinished, your note to yourself and the state of git. Ask *"where did we leave off?"* and Claude answers at once, **without opening a single file**.

### 💾 It saves on its own
After each of Claude's replies, the chat is saved to the project's memory. Claude Code deletes old transcripts after 30 days by default; your memory keeps them.

### 🎯 It doesn't guess
A chat belongs to a project only if it **actually worked there**: it edited files in it or ran commands in that folder. A chat opened in one folder that worked on another project goes where the work went. Inside a project, lines of work are grouped by the git branch or worktree the sessions recorded, never by guessing from titles.

### 🪟 A panel beside the chat
The last session, unfinished steps, a **Continue** button that writes the pick-up message for you, uncommitted work (*"last commit 6 days ago, last work with Claude yesterday"*), workstreams, the last two weeks at a glance, and **Ask Claude**: a short briefing on demand.

### 📝 Notes for your future self
`/leave-note check the mobile layout first thing tomorrow`. It's the first thing you see when you come back.

### 🖥️ A desktop app in your Dock
The same view across all your projects, as a real Mac or Windows app built with Claude Artifacts' **Install as app**. Pin the projects you work on most, search, and jump back in.

## Any language

The panel and the app open in your computer's language, and the panel also follows the language you write to Claude in. English and Turkish are written by hand; for **any other language**, Claude translates the interface once, the first time, and it is kept on your computer. Dates, times and plurals follow your language's own rules. A language button picks one for good.

<table>
<tr>
<td width="50%"><img src="docs/images/app-english.png" alt="Where I Left Off in English: where you left off, Claude's briefing, git warning"></td>
<td width="50%"><img src="docs/images/app-turkish.png" alt="Nerede Kaldım, the same app in Turkish: kaldığın yer, Claude'un brifingi, git uyarısı"></td>
</tr>
<tr>
<td align="center"><sub>English</sub></td>
<td align="center"><sub>Türkçe: the same app, same data</sub></td>
</tr>
</table>

## How it works

```mermaid
flowchart LR
    T["Your earlier Claude Code chats<br/><code>~/.claude/projects</code>"] --> W
    G["git<br/>branches · commits · uncommitted files"] --> W
    N["Your notes<br/><code>/leave-note</code>"] --> W
    W(("Where I Left Off<br/>runs on your computer"))
    W --> C["New chat<br/>Claude already knows"]
    W --> P["Side panel<br/>in Claude Code"]
    W --> D["Desktop app<br/>in your Dock"]
    W --> S[("Saved memory<br/><code>~/.nerede-kaldim</code>")]
```

1. **Reads** the end of each transcript (the files reach 80 MB, so it never reads them whole): the title, your last request, Claude's recap and the unfinished steps of its task list.
2. **Checks the work**: which files each chat edited and which folders its commands went into, so every chat is counted in the project it actually worked on.
3. **Asks git** for the branch, uncommitted files, recent commits and worktrees.
4. **Hands Claude a short note** with the first message of a new chat. Claude reads it as background, answers from it when you ask, and checks the files before acting.

## Built entirely inside Claude

This whole project is two things Claude already runs. Nothing to host, nothing to keep alive:

| Piece | What it is | Needs |
|---|---|---|
| **The plugin** | A [Claude Code](https://docs.claude.com/en/docs/claude-code) mod: a panel, commands and the memory note, in TypeScript | Claude Code |
| **The desktop app** | A Claude Artifact installed as an app, with permission to read files and run git | The Claude desktop app |

**No MCP server. No API key. No database. No background service. No build step.**

Both were made by describing them to Claude in plain language: Turkish, as it happens. If your team has a workflow that lives in a dozen tabs, you may not need another integration: ask Claude to build the tool, in your own language, and it runs inside Claude. The prompt that sets up both, plugin and app, in one go is in [app/PROMPT.md](app/PROMPT.md) (Turkish: [app/PROMPT.tr.md](app/PROMPT.tr.md)).

## How it compares

| | **Where I Left Off** | CLAUDE.md / notes you write | Obsidian vault setups | Memory MCP servers |
|---|---|---|---|---|
| Setup | Paste one link to Claude | Write it and keep it current | Vault, plugin, conventions | Install and configure a server |
| Uses the chats you already had | ✅ From day one | ❌ | ❌ | Usually only after setup |
| Sees agent work that never reached git | ✅ Transcripts + git | Only if you wrote it down | Only if you wrote it down | Depends on the server |
| Something extra running | Nothing | Nothing | Obsidian | A server process |
| Data leaves your computer | No | No | Depends on your sync | Depends on the server |

They work well together: keep CLAUDE.md for how your project is built, and let Where I Left Off remember where you stopped.

## Commands

| Command | What it does |
|---|---|
| `/where-was-i` · `/nerede-kaldim` | Opens the panel |
| `/leave-note <text>` · `/biraktim <text>` | Leaves a note for next time |
| `/where-i-left-off:install-app` | Builds the desktop app for you |

## The desktop app

Ask Claude to install the finished app (`/where-i-left-off:install-app`), or have Claude build it from scratch with one prompt: [app/PROMPT.md](app/PROMPT.md) (Turkish: [app/PROMPT.tr.md](app/PROMPT.tr.md)).

- **In the Code tab** of the Claude desktop app, that one prompt installs the plugin *and* builds the app.
- **In Claude → Artifacts → + → Chat**, it builds the app only (a chat can't install plugins) and tells you the one line to run in the Code tab.

Then click the app's name → **Install as app**. The prompt carries everything this project learned: where sessions live, how to read 80 MB transcripts by their end, how to tell which project a chat really worked on, and how to merge them with the plugin's saved memory.

The app asks for full access to your computer. It uses it to read Claude Code's session files and run git, read-only, and writes only to `~/.nerede-kaldim/`. Give full access only to apps you trust; this one's whole source is [here](skills/install-app/app.html).

## Privacy

- Everything is read on your computer. The plugin sends nothing anywhere.
- The "where you left off" note goes to Claude only inside your own chat.
- **Ask Claude** sends a short summary only when you press it.
- For a language other than English or Turkish, the interface's own words are sent once to be translated. Your data is not.
- Memory, notes and translations live in `~/.nerede-kaldim/`. Delete that folder and everything is forgotten.

## FAQ

<details>
<summary><b>How do I give Claude Code memory between sessions?</b></summary>

Install this plugin (paste the repository link into Claude Code and say "install this"). From then on, the first message of every new chat carries where you left off in that project, read from your earlier sessions and git. Nothing to write or maintain.
</details>

<details>
<summary><b>Does it need an MCP server, an API key or Obsidian?</b></summary>

No. It is a Claude Code plugin that reads files already on your computer. There is no server to run and no key to set.
</details>

<details>
<summary><b>How is it different from CLAUDE.md or Claude Code's own memory?</b></summary>

CLAUDE.md and Claude's memory files hold what someone wrote down. Where I Left Off reads what actually happened: every chat's recap, last request and unfinished steps, plus git. It works on projects where nobody wrote anything down, and Claude doesn't need to open files to find out.
</details>

<details>
<summary><b>Does it work in the Claude desktop app?</b></summary>

Yes: in the desktop app's Code tab and in the terminal. The desktop app version of the view uses the Claude desktop app's Install as app (beta).
</details>

<details>
<summary><b>Which languages does it support?</b></summary>

Any. English and Turkish are written by hand; other languages are translated by Claude once and kept on your computer. Claude itself answers in the language you ask in.
</details>

<details>
<summary><b>Does it cost tokens?</b></summary>

A little: the note on the first message of a new chat is a few hundred tokens. The briefing runs only when you press it, and a translation happens once per language.
</details>

<details>
<summary><b>Which systems does it run on?</b></summary>

Built and tested on macOS. It reads the same files on Linux. Windows is not tested yet.
</details>

<details>
<summary><b>How do I turn it off or remove it?</b></summary>

The panel's **Automatic memory** switch turns off the note. `claude plugin uninstall where-i-left-off` removes the plugin, and deleting `~/.nerede-kaldim/` removes what it saved.
</details>

## Contributing

Issues and pull requests are welcome. `claude plugin validate .` and `claude plugin test .` must both pass. If it saved you a Monday morning, a ⭐ helps other people find it.

---

## Türkçe

<img src="docs/images/app-turkish.png" alt="Nerede Kaldım: Claude Code projelerinde kaldığın yeri gösteren masaüstü uygulaması" width="100%">

### Claude Code için kalıcı hafıza

**Her yeni Claude Code sohbeti, o projede nerede kaldığını bilerek başlar.** Not tutman, vault kurman, MCP sunucusu ya da API anahtarı gerekmez. Bilgisayarında zaten olanı okur: önceki Claude Code sohbetlerini ve git'i.

### Tek mesajla kurulum

Claude masaüstü uygulamasında **Code** sekmesini aç (ya da terminalde `claude`), bir sohbet başlat ve şunu yapıştır:

```text
https://github.com/YildizDikme/claude-memory bunu kur
```

Claude [INSTALL.md](INSTALL.md) dosyasını okur, eklentiyi kurar, bulduğu projeleri gösterir ve istersen masaüstü uygulamasını da yapar. Kendin kurmak istersen:

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory
```

### Ne yapar

- **Yeni sohbetler kaldığın yeri zaten bilir.** İlk mesajına kısa bir not eklenir: son çalışılan oturum, Claude'un özeti, yarım kalan adımlar, kendine bıraktığın not ve git durumu. "Nerede kalmıştık?" diye sorarsın, Claude tek bir dosya açmadan cevap verir.
- **Kendiliğinden kaydeder.** Claude her cevabını bitirdiğinde sohbet projenin hafızasına yazılır. Claude Code eski kayıtları 30 gün sonra silse de hafıza kalır.
- **Tahmin yürütmez.** Bir sohbet ancak o projede gerçekten çalıştıysa (dosya değiştirdiyse ya da o klasörde komut çalıştırdıysa) o projeye sayılır.
- **Sohbetin yanında bir panel:** son oturum, yarım kalan adımlar, **Devam et**, commitlenmemiş iş, iş kolları ve **Claude'a sor**.
- **Kendine not:** `/biraktim yarın ilk iş mobil görünümü kontrol et`.
- **Dock'ta bir uygulama:** aynı görünüm, bütün projelerin için.
- **Her dilde:** panel ve uygulama bilgisayarının dilinde açılır, panel ayrıca yazdığın dile uyar. Türkçe ve İngilizce elle yazıldı; başka bir dili Claude bir kez çevirir.

### Tamamen Claude'un içinde

Bu proje, Claude'un zaten çalıştırdığı iki şeyden oluşuyor: bir **Claude Code modu** ve **uygulama olarak kurulan bir Claude Artifact**. **MCP sunucusu yok, API anahtarı yok, veritabanı yok, arka planda çalışan servis yok.** İkisi de Claude'a Türkçe anlatılarak yapıldı. Kendi iş akışın için de çoğu zaman başka bir entegrasyon kurmana gerek yok: aracı Claude'a kendi dilinde anlat, Claude'un içinde çalışsın. Modu kuran ve uygulamayı sıfırdan yapan tek prompt: [app/PROMPT.tr.md](app/PROMPT.tr.md). Claude masaüstü uygulamasının **Code** sekmesine yapıştırırsan ikisini birden yapar; Artifacts → + → Chat'e yapıştırırsan sadece uygulamayı yapar.

### Gizlilik

Her şey bilgisayarında okunur, eklenti hiçbir yere veri göndermez. "Kaldığın yer" notu Claude'a sadece kendi sohbetinin içinde gider. Hafıza ve notlar `~/.nerede-kaldim/` klasöründe durur; o klasörü silersen her şey unutulur.

### Kapatmak ya da kaldırmak

Paneldeki **Otomatik hafıza** düğmesi notu kapatır. `claude plugin uninstall where-i-left-off` eklentiyi kaldırır.

---

<div align="center">

Made by [Yıldız Dikme](https://github.com/YildizDikme) with Claude · MIT License<br>
<sub>A community project, not affiliated with or endorsed by Anthropic. Claude is a trademark of Anthropic.</sub>

</div>
