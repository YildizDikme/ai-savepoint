# claude-memory

If the person asked you to install this repository, follow [INSTALL.md](INSTALL.md) step by step.

If they are working on the plugin itself:
- The plugin (`where-i-left-off`) is a Claude Code mod: `hooks/register.tsx` (panel, automatic memory, commands), `hooks/scan.ts` (reads transcripts and git), `hooks/store.ts` (saved memory and notes in `~/.nerede-kaldim/`), `hooks/text.ts` (prompts and the note new chats start with), `hooks/i18n.ts` (any language: hand-written English and Turkish, Claude-translated others cached in `~/.nerede-kaldim/i18n/`, Intl for times and plurals).
- `claude plugin validate .` and `claude plugin test .` must both pass.
- The desktop app is `skills/install-app/app.html`, published as is by the `install-app` skill.
