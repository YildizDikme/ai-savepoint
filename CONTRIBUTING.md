# Contributing to AI Savepoint

Thanks for taking the time. AI Savepoint is two pieces that share one memory: the `where-i-left-off` Claude Code plugin (the mod in `hooks/`) and Nerede Kaldım, the desktop app in `skills/install-app/app.html`. Bug reports, ideas and pull requests are all welcome.

## Reporting a bug

Open an issue at <https://github.com/YildizDikme/ai-savepoint/issues> and include:

- **Your system:** macOS, Windows or Linux, with its version (on Linux, the distribution too).
- **Claude Code version:** the output of `claude --version`, and whether you use the terminal or the Code tab of the Claude desktop app.
- **Plugin version:** `claude plugin list` shows it under `where-i-left-off`.
- **Codex,** if the bug is about Codex chats or Hand off to Claude: whether you use the Codex desktop app or the Codex CLI, and its version.
- **Which part:** the mod (panel, the note in new chats, `/where-was-i`, `/leave-note`, `/nerede-kaldim`) or the desktop app (which page or button).
- **Steps to reproduce,** what you expected, and what happened instead.
- **Screenshots** if they help.

Your sessions can hold private things. Before you post a screenshot or log, cut out or blur project names, paths and chat text you don't want public.

Windows and Linux support is new, so reports from those systems are especially useful.

## Proposing a feature

Open an issue first and describe the problem it solves, before writing code. It helps if the idea fits what the project already promises:

- everything is read on your own computer, and the mod and the app send nothing anywhere on their own;
- no MCP server, no API key, no background service, no build step;
- it writes only to `~/.nerede-kaldim/`, and Codex's files are only ever read;
- it works in any language.

## Local setup

You need [Claude Code](https://docs.claude.com/en/docs/claude-code) and git. There is no build step and nothing to install with npm.

```bash
git clone https://github.com/YildizDikme/ai-savepoint.git
cd ai-savepoint
claude plugin validate .    # checks the manifests, the skill and the hooks
claude plugin test .        # runs the mod's tests in hooks/register.test.tsx
claude --plugin-dir .       # starts Claude Code with your copy loaded as the plugin
```

If you also have the released plugin installed, run `claude plugin disable where-i-left-off` while you test so only your copy is running, and `claude plugin enable where-i-left-off` when you are done.

**Trying the mod:** in that session, work in a project that has earlier Claude Code sessions. Open a new chat and ask "where did we leave off?", open the panel with `/where-was-i`, and leave a note with `/leave-note test`.

**Trying the desktop app:** the app is a Claude Artifact, so it has to be published from the Code tab of the Claude desktop app. Open the Code tab in your clone and ask Claude to follow `skills/install-app/SKILL.md` from this folder. It publishes your local `app.html` as your own artifact; then click its name, choose **Install as app**, and open it.

## Where things are

- `hooks/`: the mod. `register.tsx` (panel, memory note, commands), `scan.ts` (transcripts and git), `store.ts` (saved memory and notes), `text.ts` (prompts and the note), `i18n.ts` (languages).
- `skills/install-app/`: the `install-app` skill and `app.html`, the whole desktop app in one file.
- `types/index.d.ts`: types shared by the mod and its panel.
- `.claude-plugin/`: the plugin and marketplace manifests.
- `docs/images/`: README screenshots.

For more detail, including the shared files in `~/.nerede-kaldim/` and the project's conventions, read [AGENTS.md](AGENTS.md).

## Pull requests

- Keep each pull request to one change, and say in the description what it does for the person using it.
- `claude plugin validate .` and `claude plugin test .` must both pass.
- A change to the mod's behaviour comes with a test in `hooks/register.test.tsx`.
- New words on screen go in both English and Turkish (`hooks/i18n.ts` for the panel, `app.html` for the app). If you can't write the Turkish, say so in the pull request.
- If you touch the app's scripts or paths, say which systems you tried it on (macOS, Windows, Linux).
- Update the README, in both its English and Turkish parts, when something people see changes.
- Screenshots use invented example projects, never real sessions.
- No need to bump the version in `.claude-plugin/plugin.json`; that happens when a release goes out.

## License

AI Savepoint is released under the [MIT License](LICENSE). By contributing, you agree that your contributions are licensed under it too.

---

## Türkçe özet

Katkın için teşekkürler. Hata bildirmek için [issue aç](https://github.com/YildizDikme/ai-savepoint/issues) ve şunları yaz: işletim sistemin ve sürümü, `claude --version` çıktısı, `claude plugin list`'te görünen eklenti sürümü, Codex'le ilgiliyse Codex uygulaması mı CLI mı olduğu ve sürümü, sorunun modda mı uygulamada mı olduğu, adımlar, beklediğin ve olan. Ekran görüntülerinden özel proje adlarını ve yolları çıkar.

Yeni bir özellik için önce bir issue aç ve çözdüğü sorunu anlat. Proje her şeyi bilgisayarında okur, yalnızca `~/.nerede-kaldim/` içine yazar, Codex dosyalarını yalnızca okur; MCP sunucusu, API anahtarı ya da derleme adımı yoktur.

Yerelde çalıştırmak için: `claude plugin validate .`, `claude plugin test .` ve kendi kopyanla denemek için `claude --plugin-dir .`. Pull request'lerde iki kontrol de geçmeli, mod davranışı değişiyorsa test eklenmeli, ekranda görünen yeni metinler hem İngilizce hem Türkçe yazılmalı. Kodun haritası için [AGENTS.md](AGENTS.md) dosyasına bak. Proje MIT lisanslıdır.
