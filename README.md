<div align="center">

# Where I Left Off: persistent memory for Claude Code

**Every new Claude Code chat starts knowing where you left off. A desktop app shows it for every project at once.**<br>
No notes to keep, no vault, no MCP server, no API key. It reads what is already on your computer: your earlier Claude Code sessions and git.

[![Claude Code plugin](https://img.shields.io/badge/Claude_Code-plugin-D97757?style=flat-square)](#install-with-one-message)
[![Setup: one link](https://img.shields.io/badge/setup-one_link-2ea44f?style=flat-square)](#install-with-one-message)
[![No MCP server](https://img.shields.io/badge/MCP_server-not_needed-5B9BD5?style=flat-square)](#built-entirely-inside-claude)
[![Any language](https://img.shields.io/badge/languages-any-8A63D2?style=flat-square)](#any-language)
[![Local only](https://img.shields.io/badge/data-stays_on_your_computer-555?style=flat-square)](#privacy)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)

**[English](#why) · [Türkçe](#türkçe)**

<img src="docs/images/where-you-left-off.png" alt="Nerede Kaldım desktop app: where you left off in a project, with Claude's summary, your last request, unfinished steps, tags, links to related sessions, a Continue button and Claude's briefing" width="100%">

<sub>Screenshots use example projects.</sub>

</div>

## Install with one message

Open the **Code** tab in the Claude desktop app (or `claude` in a terminal), start a chat and paste:

```text
https://github.com/YildizDikme/claude-memory install this
```

That's it. Claude reads [INSTALL.md](INSTALL.md), installs the plugin, shows you which of your projects it found, and offers to set up the desktop app. Open a new chat in any project and ask *"where did we leave off?"*, or type `/nerede-kaldim` to open the app right at that project.

<details>
<summary>Prefer to install it yourself?</summary>

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory
```

Or in the Claude desktop app: **+** next to the message box → **Plugins** → **Add marketplace** → `YildizDikme/claude-memory` → **Add plugin**. Then run `/where-i-left-off:install-app` in a chat to get the desktop app.

</details>

## Why

You close a project on Friday. On Monday the first half hour goes to one question: *what was I doing?*

- **Claude Code starts every chat from zero.** It either doesn't know where you stopped, or it opens file after file to find out.
- **Git doesn't know either.** With an agent writing the code, days of work pile up between commits. The last commit says Tuesday; the real work stopped Friday.
- **Memory setups take work.** Obsidian vaults, memory servers, hand-written notes: all useful, all something to set up and keep feeding.

Where I Left Off takes none of that. Everything it needs is already on your computer.

## What you get

It comes in two parts that share one memory: a **mod** inside Claude Code, and **Nerede Kaldım**, a desktop app in your Dock.

### 🧠 New chats already know where you left off
The first message of every new chat carries a short note: the last session that really worked in this project, Claude's own recap of it, the steps left unfinished, your note to yourself and the state of git. Ask *"where did we leave off?"* and Claude answers at once, **without opening a single file**. After each of Claude's replies the chat is saved to the project's memory, so it outlives Claude Code's cleanup of old transcripts.

### 📍 Where you left off, in every project
The app lists all your Claude Code projects: pinned ones first, then the ones you worked on most in the last 30 days. Pick one and the first card is where you left off: the session's title, Claude's summary, your last request, the unfinished steps and the branch or worktree. **Continue** copies a message that picks the work back up, including what you did in the sessions you linked to it. Below it: **Claude's briefing** on demand, a note for your future self, lines of work, git (with *"last commit 4 days ago, last work with Claude today: the work in between is not in git yet"*) and the last 14 days at a glance.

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
    M(("The mod<br/>inside Claude Code"))
    A(("Nerede Kaldım<br/>app in your Dock"))
    M --> C["New chat<br/>already knows where you left off"]
    M --> P["Side panel<br/>/where-was-i"]
    M -- "/nerede-kaldim" --> A
    M <--> S[("~/.nerede-kaldim<br/>memory · notes · tags · links · recipes")]
    A <--> S
    A --> V["Where you left off · Unfinished · This week<br/>Recipes · Link Map · Quick switch"]
```

1. **Reads** the end of each transcript (the files reach 80 MB, so it never loads them whole): the title, your last request, Claude's recap and the unfinished steps of its task list.
2. **Checks the work**: which files each chat edited and which folders its commands went into, so every chat is counted in the project it actually worked on. For long sessions the app also searches the whole file with `grep` for the files Claude changed, once per file and in the background after it opens, so a session that ended with only questions still counts as the work it did earlier. A chat opened in one folder that worked on another project goes where the work went, and you can move a wrong one with *"This session doesn't belong to this project"*.
3. **Asks git** for the branch, uncommitted files, recent commits and worktrees.
4. **Hands Claude a short note** with the first message of a new chat, and **shows it all** in the panel and the app. Everything the two write goes to `~/.nerede-kaldim/`, which they share.

## Commands and shortcuts

| In Claude Code | What it does |
|---|---|
| `/nerede-kaldim` | Opens the Nerede Kaldım app at this project (the panel, if the app isn't installed) |
| `/where-was-i` | Opens the side panel |
| `/leave-note <text>` · `/biraktim <text>` | Leaves a note for next time |
| `/where-i-left-off:install-app` | Sets up the desktop app for you |

| In the app | |
|---|---|
| ⌥⇧K | Bring the app up from anywhere, with Quick switch |
| ⌘P | Quick switch |
| ⌘K | Search projects |
| ⌘1 · ⌘2 · ⌘3 | Unfinished · This week · Recipes |
| ⌘L | Link Map |
| ⌘N | Write a note |
| ⌘R | Refresh |

## The desktop app

Run `/where-i-left-off:install-app` in Claude Code (or say yes when the installer offers it). Claude publishes the app from [skills/install-app/app.html](skills/install-app/app.html) as your own Claude Artifact; then click its name → **Install as app**, open **Nerede Kaldım** from the Dock and press **Start**.

The app asks for **full access** to your computer. It uses it to read Claude Code's session files and run git, read-only, and writes only to `~/.nerede-kaldim/`. Give full access only to apps you trust; its whole source is [one file](skills/install-app/app.html). It also asks to show its menu bar item and to register ⌥⇧K. Claude can't show its permission dialog over a full-screen window, so while a permission is still needed the window leaves full screen by itself and can go full screen again right after. Every update of the app asks for access again.

## Built entirely inside Claude

This whole project is two things Claude already runs. Nothing to host, nothing to keep alive:

| Piece | What it is | Needs |
|---|---|---|
| **The mod** | A [Claude Code](https://docs.claude.com/en/docs/claude-code) plugin: the memory note, a side panel and commands, in TypeScript | Claude Code |
| **The desktop app** | A Claude Artifact installed as an app, with permission to read files and run git | The Claude desktop app |

**No MCP server. No API key. No database. No background service. No build step.**

Both were made by describing them to Claude in plain language: Turkish, as it happens, over a few conversations. If your team has a workflow that lives in a dozen tabs, you may not need another integration: ask Claude to build the tool, in your own language, and it runs inside Claude.

## How it compares

| | **Where I Left Off** | CLAUDE.md / notes you write | Obsidian vault setups | Memory MCP servers |
|---|---|---|---|---|
| Setup | Paste one link to Claude | Write it and keep it current | Vault, plugin, conventions | Install and configure a server |
| Uses the chats you already had | ✅ From day one | ❌ | ❌ | Usually only after setup |
| Sees agent work that never reached git | ✅ Transcripts + git | Only if you wrote it down | Only if you wrote it down | Depends on the server |
| Tags and links between work | ✅ Yours, with suggestions | ❌ | ✅ By hand | Depends on the server |
| Something extra running | Nothing | Nothing | Obsidian | A server process |
| Data leaves your computer | No | No | Depends on your sync | Depends on the server |

They work well together: keep CLAUDE.md for how your project is built, and let Where I Left Off remember where you stopped.

## Privacy

- Everything is read on your computer. The mod and the app send nothing anywhere on their own.
- The "where you left off" note goes to Claude only inside your own chat.
- **Ask Claude**, **Make recipe** and **Ask Claude to write it** send a short summary of the sessions involved, only when you press them.
- For a language other than English or Turkish, the interface's own words are sent once to be translated. Your data is not.
- Link suggestions are worked out on your computer; nothing is sent for them.
- Everything lives in `~/.nerede-kaldim/`: `memory/` (the mod's saved sessions), `notlar.json` (notes, pins, hidden sessions), `baglantilar.json` (tags and links), `app-data.json` (closed steps, recipes, weekly stories), `tarifler/` (recipe skills). Delete the folder and everything is forgotten.

## FAQ

<details>
<summary><b>How do I give Claude Code memory between sessions?</b></summary>

Install this plugin (paste the repository link into Claude Code and say "install this"). From then on, the first message of every new chat carries where you left off in that project, read from your earlier sessions and git. Nothing to write or maintain.
</details>

<details>
<summary><b>Does it need an MCP server, an API key or Obsidian?</b></summary>

No. It is a Claude Code plugin and a Claude Artifact that read files already on your computer. There is no server to run and no key to set.
</details>

<details>
<summary><b>How is it different from CLAUDE.md or Claude Code's own memory?</b></summary>

CLAUDE.md and Claude's memory files hold what someone wrote down. Where I Left Off reads what actually happened: every chat's recap, last request and unfinished steps, plus git. It works on projects where nobody wrote anything down, and Claude doesn't need to open files to find out.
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

Built and tested on macOS. The mod reads the same files on Linux. Windows is not tested yet.
</details>

<details>
<summary><b>How do I turn it off or remove it?</b></summary>

The panel's **Automatic memory** switch turns off the note. `claude plugin uninstall where-i-left-off` removes the mod; the app is removed like any app in `~/Applications/Claude Apps`. Deleting `~/.nerede-kaldim/` removes what they saved.
</details>

## Contributing

Issues and pull requests are welcome. `claude plugin validate .` and `claude plugin test .` must both pass. If it saved you a Monday morning, a ⭐ helps other people find it.

---

## Türkçe

<img src="docs/images/kaldigin-yer.png" alt="Nerede Kaldım: bir projede kaldığın yer, Claude'un özeti, son isteğin, yarım kalan adımlar, etiketler, bağlantılı oturumlar ve Devam et düğmesi" width="100%">

<sub>Ekran görüntüleri örnek projelerle çekildi.</sub>

### Claude Code için kalıcı hafıza

**Her yeni Claude Code sohbeti, o projede nerede kaldığını bilerek başlar. Nerede Kaldım uygulaması da bunu bütün projelerin için tek yerde gösterir.** Not tutman, vault kurman, MCP sunucusu ya da API anahtarı gerekmez. Bilgisayarında zaten olanı okur: önceki Claude Code sohbetlerini ve git'i.

### Tek mesajla kurulum

Claude masaüstü uygulamasında **Code** sekmesini aç (ya da terminalde `claude`), bir sohbet başlat ve şunu yapıştır:

```text
https://github.com/YildizDikme/claude-memory bunu kur
```

Claude [INSTALL.md](INSTALL.md) dosyasını okur, modu kurar, bulduğu projeleri gösterir ve istersen masaüstü uygulamasını da kurar. Kendin kurmak istersen:

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory
```

Uygulama için bir sohbette `/where-i-left-off:install-app` yaz.

### Ne yapar

- **Yeni sohbetler kaldığın yeri zaten bilir.** İlk mesajına kısa bir not eklenir: son çalışılan oturum, Claude'un özeti, yarım kalan adımlar, kendine bıraktığın not ve git durumu. "Nerede kalmıştık?" diye sorarsın, Claude tek bir dosya açmadan cevap verir. Her sohbet projenin hafızasına kaydedilir.
- **Kaldığın yer, bütün projelerinde.** Uygulama bütün projelerini listeler. Birini seçince kaldığın yeri, Claude'un özetini, son isteğini ve yarım kalan adımları gösterir. **Devam et**, bağladığın oturumların özetiyle birlikte kaldığın yerden devam ettiren mesajı kopyalar.
- **Yarım işler:** bütün projelerdeki tamamlanmamış adımlar tek listede, her birinin kaç gündür beklediğiyle. Claude'un oturum sonu özetlerinde "henüz denenmedi" gibi yazan yarım kalanlar da **özetten** etiketiyle eklenir. **Bitti** ve **Bırak** ile kapatırsın.
- **Etiketler ve bağlantılar:** oturumlara etiket ekler, birbiriyle ilgili oturumları bağlarsın. Uygulama benzer işleri fark edip bağlantı **önerir**, karar sende. Ortak etiket kendiliğinden bağlantı kurmaz. **Bağlantı Haritası**'nda her oturum bir nokta, her bağlantı bir çizgi; noktaya tıklayınca oturum açılır, etikete göre filtrelenir.
- **Tarifler:** aynı işi üç ya da daha fazla projede yaptıysan Claude bu oturumlardan bir Claude Code skill'i yazar.
- **Bu hafta:** haftanın oturumları, projeleri, commitleri ve biten adımları; Claude'a video anlatımı ya da paylaşım için kısa bir hikâye yazdırabilirsin.
- **Her yerden:** Claude Code'da `/nerede-kaldim` uygulamayı o projede açar. **⌥⇧K** uygulamayı her yerden Hızlı geçiş ile açar. Menü çubuğunda son projelerin durur.
- **Her dilde:** panel ve uygulama bilgisayarının dilinde açılır. Türkçe ve İngilizce elle yazıldı; başka bir dili Claude bir kez çevirir.

### Komutlar

| Claude Code'da | Ne yapar |
|---|---|
| `/nerede-kaldim` | Nerede Kaldım uygulamasını bu projede açar (uygulama kurulu değilse paneli) |
| `/where-was-i` | Yan paneli açar |
| `/biraktim <not>` | Bir dahaki sefer için not bırakır |
| `/where-i-left-off:install-app` | Masaüstü uygulamasını kurar |

### Tamamen Claude'un içinde

Bu proje, Claude'un zaten çalıştırdığı iki şeyden oluşuyor: bir **Claude Code modu** ve **uygulama olarak kurulan bir Claude Artifact**. **MCP sunucusu yok, API anahtarı yok, veritabanı yok, arka planda çalışan servis yok.** İkisi de Claude'a Türkçe anlatılarak yapıldı. Kendi iş akışın için de çoğu zaman başka bir entegrasyon kurmana gerek yok: aracı Claude'a kendi dilinde anlat, Claude'un içinde çalışsın.

### Gizlilik

Her şey bilgisayarında okunur, mod da uygulama da kendiliğinden hiçbir yere veri göndermez. "Kaldığın yer" notu Claude'a sadece kendi sohbetinin içinde gider. Brifing, tarif ve haftalık hikâye ancak sen basınca Claude'a kısa bir özet gönderir. Bağlantı önerileri bilgisayarında hesaplanır. Hafıza, notlar, etiketler, bağlantılar ve tarifler `~/.nerede-kaldim/` klasöründe durur; o klasörü silersen her şey unutulur.

### Kapatmak ya da kaldırmak

Paneldeki **Otomatik hafıza** düğmesi notu kapatır. `claude plugin uninstall where-i-left-off` modu kaldırır; uygulama `~/Applications/Claude Apps` içindeki her uygulama gibi kaldırılır.

---

<div align="center">

Made by [Yıldız Dikme](https://github.com/YildizDikme) with Claude · MIT License<br>
<sub>A community project, not affiliated with or endorsed by Anthropic. Claude is a trademark of Anthropic.</sub>

</div>
