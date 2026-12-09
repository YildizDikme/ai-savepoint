# AGENTS.md: ai-savepoint

If the person asked you to install this repository, follow [INSTALL.md](INSTALL.md) step by step. Everything below is for working on the plugin itself.

## What this is

AI Savepoint is the `where-i-left-off` Claude Code plugin plus Nerede Kaldım, a desktop app published as a Claude Artifact. It reads Claude Code sessions, Codex chats and git on the person's own computer, so every new chat starts knowing where they left off. MIT licensed.

## Layout

- `.claude-plugin/`: `plugin.json` (plugin `where-i-left-off`, its version, `types` contract) and `marketplace.json` (marketplace `yildizdikme`, source `./`).
- `hooks/`: the mod, in TypeScript that Claude Code loads directly (`hooks.json` lists `register.tsx`), and its tests in `register.test.tsx`.
- `skills/install-app/`: the `install-app` skill (`SKILL.md`) and the whole desktop app in one file (`app.html`).
- `types/`: `index.d.ts`, shared types (`Snapshot`, `SessionCard`, `GitInfo`, ...) and the panel's `PluginState`.
- `docs/images/`: README screenshots and logos.
- Root: `README.md` (English, then Turkish), `INSTALL.md` (steps Claude follows to install), `LICENSE`, `tsconfig.json`, `CLAUDE.md` (imports this file).

`tsconfig.json` extends `.claude-plugin/types/tsconfig.json`, which is generated locally and gitignored. Never commit it.

## The mod (`hooks/`)

The plugin (`where-i-left-off`) is a Claude Code mod:

- `hooks/register.tsx`: panel, automatic memory, commands (`/where-was-i`, `/leave-note`, `/biraktim`), and `/nerede-kaldim`, which writes `~/.nerede-kaldim/ac.json` and opens the desktop app.
- `hooks/scan.ts`: reads transcripts and git. It reads only the tail of each transcript (they reach 80 MB) and caches what each one touched in `~/.nerede-kaldim/mod-touched.json`.
- `hooks/store.ts`: saved memory and notes in `~/.nerede-kaldim/`.
- `hooks/text.ts`: prompts and the note new chats start with.
- `hooks/i18n.ts`: any language. English and Turkish are hand-written (`EN`, `TR`); other languages are translated by Claude and cached in `~/.nerede-kaldim/i18n/`; Intl handles times and plurals.

## The desktop app (`skills/install-app/app.html`)

The desktop app, Nerede Kaldım, is `skills/install-app/app.html`, published as is by the `install-app` skill. It is one self-contained page with no external URLs and no `fetch`: an artifact manifest, `sh-*` scripts (macOS, and Linux with GNU tools), `ps-*` PowerShell scripts (Windows), a `core` script for files and commands, and the UI module with its `TR` and `EN` words.

It shares `~/.nerede-kaldim/` with the mod:

- shared: `notlar.json` (notes, pins, hidden sessions);
- read only: `memory/`, `mod-touched.json`, `ac.json`;
- its own: `baglantilar.json` (tags and links), `app-data.json` (closed steps, recipes, weekly stories), `tarifler/` (recipe skills), `app-cache.json`, `app-settings.json`, `app-i18n-<lang>.json`, `devir/` (Codex handoff notes) and, on Windows, `ps/` (its read-only scripts).

It writes nowhere else. It also reads Codex's chats in `~/.codex` (or `CODEX_HOME`) read only: the chat list from a copy in a temporary folder inside `~/.nerede-kaldim` that is deleted right after, the history with SQLite's `immutable=1`, or the Codex CLI's `sessions/**/rollout-*.jsonl` when there is no database.

The app runs on macOS, Windows and Linux, and on any other system it shows a short message and stops without reading anything. Windows and Linux are new; their scripts must keep giving the same results as the macOS ones on the same data.

## Run, test, build

There is no build step, no `package.json` and no dependencies. `claude plugin validate .` and `claude plugin test .` must both pass.

```bash
claude plugin validate .    # manifests, skill, hooks module and types
claude plugin test .        # every *.test.ts(x) under the folder, with the 'claude-code/testing' kit
claude --plugin-dir .       # a Claude Code session with this folder loaded as the plugin
```

`validate` ends with "Validation passed with warnings" today: CLAUDE.md at the plugin root, three type warnings in `hooks/register.test.tsx`, and no icon. Don't add new ones.

If the released plugin is also installed, `claude plugin disable where-i-left-off` while you test (and `claude plugin enable where-i-left-off` after) keeps it clear which copy is running.

The app has no automated tests. To try a change to `app.html`, open the Code tab of the Claude desktop app in this folder (it needs the `Artifact` tool) and follow `skills/install-app/SKILL.md` from this repository, as INSTALL.md step 4 does. That publishes your local `app.html` as your own artifact; then **Install as app**.

## Conventions

- Match the surrounding style: the TypeScript in `hooks/` has no semicolons and uses single quotes; `app.html` is plain JavaScript with semicolons. Comments explain why, in plain English.
- Test names are plain sentences about behaviour (`'only going into a folder counts as working there'`). A change to the mod's behaviour comes with a test in `hooks/register.test.tsx`.
- Every user-facing string is written in English and Turkish: in `hooks/i18n.ts` for the panel and in `app.html` for the app. Other languages come from Claude's translation and fall back to English key by key.
- Paths go through the existing helpers (`toKey`, `normPath`, `onWindows` in `scan.ts`; `Core.keyOf` and friends in `app.html`) so macOS, Windows and Linux stay alike.
- A release bumps `version` in `.claude-plugin/plugin.json`. When features change, keep README (both the English and the Turkish part), INSTALL.md, `SKILL.md` and the descriptions in `plugin.json` and `marketplace.json` saying the same thing.
- Commit subjects are short plain sentences about what changed for the user, with no prefixes.
- The README screenshots in `docs/images/` are taken from the app with invented example projects, never with someone's real sessions.

## Do not

- Write anywhere outside `~/.nerede-kaldim/`, or write anything to `~/.codex` (not even lock files).
- Send data anywhere on your own. Beyond the where-you-left-off note inside the person's own chat, something goes to Claude only when they press a button for it (briefing, recipes, weekly story, Hand off to Claude), and a translation sends the interface's words, never their data.
- Add an MCP server, an API key, a background service, a database of its own, a build step or npm dependencies.
- Load whole transcripts; read their tails as `scan.ts` does.
- Rename the files in `~/.nerede-kaldim/`: the mod, the app and people's existing data depend on those names.
- Change `app.html` at publish time. The skill publishes it unchanged, so it behaves exactly as tested.
- Use real sessions, project names or paths in screenshots, tests or docs.

## Verify a change

1. `claude plugin validate .` passes.
2. `claude plugin test .` passes (all tests, none skipped).
3. Mod changes: start `claude --plugin-dir .` in a project with earlier sessions, open a new chat, ask "where did we leave off?", open `/where-was-i`, try `/leave-note test`, and switch the panel's language.
4. App changes: publish your local `app.html` as above and click through what you changed, in English and Turkish; check Windows and Linux paths if you touched scripts or paths.
5. Docs agree with the behaviour: README (English and Turkish), INSTALL.md, `SKILL.md`, `plugin.json`.
