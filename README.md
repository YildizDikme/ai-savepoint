# claude-memory

**Memory for Claude Code.** Every new chat starts knowing where you left off in that project: no notes to keep, no vault to set up. It reads what is already on your computer: your earlier Claude Code sessions and git. In any language.

**[English](#english) · [Türkçe](#türkçe)**

---

## English

### Install: give this link to Claude

Open the **Code** tab in the Claude desktop app (or `claude` in a terminal), start a chat and paste:

```text
https://github.com/YildizDikme/claude-memory install this
```

Claude reads [INSTALL.md](INSTALL.md), installs the plugin, shows you which projects it found, and offers to build the desktop app too. Then open a new chat in one of your projects.

<details><summary>Install it yourself instead</summary>

In a terminal:

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory
```

Or in the Claude desktop app: **+** next to the message box → **Plugins** → **Add marketplace** → `YildizDikme/claude-memory` → **Add plugin**.

</details>

### What it does

- **New chats already know where you left off.** Your first message in a new chat carries a short note: the last session that really worked in this project, Claude's own recap of it, the steps left unfinished, your note to yourself and the git state. Ask "where did we leave off?" and Claude answers straight away, without opening a single file.
- **It saves on its own.** After each of Claude's replies, the chat is saved to the project's memory. Claude Code deletes old transcripts after 30 days by default; the memory keeps them.
- **It does not guess.** A chat belongs to a project only when it actually worked there: it edited files in it, or ran commands in that folder. Opening a chat in one folder and working on another project does not fool it. Inside a project, lines of work are grouped by the worktree or git branch the sessions recorded.
- **A panel beside the chat.** "Where I Left Off" shows the last session, unfinished steps, a **Continue** button, uncommitted work ("last commit 6 days ago, last work with Claude yesterday"), workstreams, the last two weeks and earlier sessions. **Ask Claude** writes a short briefing on demand.
- **Notes for your future self.** `/leave-note check the mobile layout first thing tomorrow`: it is the first thing you see when you come back.
- **Any language.** The panel opens in your computer's language and follows the language you write to Claude in; the 🌐 button picks one for good. English and Turkish are written by hand; for any other language Claude translates the panel once, the first time, and it is kept on your computer. Dates and times are written the way your language writes them, and Claude answers in the language you ask in.

| Command | What it does |
|---|---|
| `/where-was-i` · `/nerede-kaldim` | Opens the panel |
| `/leave-note <text>` · `/biraktim <text>` | Leaves a note for next time |
| `/where-i-left-off:install-app` | Builds the desktop app |

### The desktop app

**Where I Left Off** is the same view across all your projects, as an app in your Dock, built with Claude Artifacts' **Install as app**. Ask Claude to install it (`/where-i-left-off:install-app`), or build it yourself: paste [app/PROMPT.md](app/PROMPT.md) into Claude → Artifacts → **+** → **Chat**.

The app asks for full access to your computer. It uses it to read Claude Code's session files and run git, read-only, and writes only `~/.nerede-kaldim/`. Give full access only to apps you trust: this one's source is [here](skills/install-app/app.html).

### Privacy

Everything is read on your computer, and the plugin sends nothing anywhere. The "where you left off" note goes to Claude only inside your own chat; **Ask Claude** sends a short summary only when you press it. The memory and notes live in `~/.nerede-kaldim/`. Delete that folder to forget everything.

### Turn it off or remove it

- The panel's **Automatic memory** switch turns off the note new chats start with.
- `claude plugin uninstall where-i-left-off` removes the plugin.

---

## Türkçe

### Kurulum: bu linki Claude'a ver

Claude masaüstü uygulamasında **Code** sekmesini aç (ya da terminalde `claude`), bir sohbet başlat ve şunu yapıştır:

```text
https://github.com/YildizDikme/claude-memory bunu kur
```

Claude [INSTALL.md](INSTALL.md) dosyasını okur, eklentiyi kurar, bulduğu projeleri gösterir ve istersen masaüstü uygulamasını da yapar. Sonra projelerinden birinde yeni bir sohbet aç.

<details><summary>Kendin kurmak istersen</summary>

Terminalde:

```bash
claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory
```

Ya da Claude masaüstü uygulamasında: mesaj kutusunun yanındaki **+** → **Plugins** → **Add marketplace** → `YildizDikme/claude-memory` → **Add plugin**.

</details>

### Ne yapar

- **Yeni sohbetler kaldığın yeri zaten bilir.** Yeni bir sohbetteki ilk mesajına kısa bir not eklenir: bu projede gerçekten çalışan son oturum, Claude'un o oturumun sonunda yazdığı özet, yarım kalan adımlar, kendine bıraktığın not ve git durumu. "Nerede kalmıştık?" diye sorarsın, Claude tek bir dosya açmadan hemen cevap verir.
- **Kendiliğinden kaydeder.** Claude her cevabını bitirdiğinde sohbet projenin hafızasına kaydedilir. Claude Code eski sohbet kayıtlarını varsayılan olarak 30 gün sonra siler; hafıza onları saklar.
- **Tahmin yürütmez.** Bir sohbet ancak o projede gerçekten çalıştıysa o projeye sayılır: içindeki dosyaları değiştirdiyse ya da o klasörde komut çalıştırdıysa. Bir klasörde açılıp başka bir proje üzerinde çalışan sohbet onu yanıltmaz. Proje içindeki iş kolları, oturumların kaydettiği worktree'ye ya da git dalına göre ayrılır.
- **Sohbetin yanında bir panel.** "Nerede Kaldım"; son oturumu, yarım kalan adımları, **Devam et** düğmesini, commitlenmemiş işi ("son commit 6 gün önce, Claude'la son çalışma dün"), iş kollarını, son iki haftayı ve önceki oturumları gösterir. **Claude'a sor** istediğinde kısa bir özet yazar.
- **Kendine notlar.** `/biraktim yarın ilk iş mobil görünümü kontrol et`: döndüğünde ilk bunu görürsün.
- **Her dilde.** Panel bilgisayarının dilinde açılır ve Claude'a hangi dilde yazıyorsan o dile geçer; 🌐 düğmesiyle istediğin dili sabitleyebilirsin. Türkçe ve İngilizce elle yazıldı; başka bir dilde Claude paneli ilk seferde bir kez çevirir ve çeviri bilgisayarında saklanır. Tarih ve saatler o dilin kendi biçimiyle yazılır, Claude da hangi dilde sorduysan o dilde cevap verir.

| Komut | Ne yapar |
|---|---|
| `/nerede-kaldim` · `/where-was-i` | Paneli açar |
| `/biraktim <not>` · `/leave-note <not>` | Bir dahaki sefere not bırakır |
| `/where-i-left-off:install-app` | Masaüstü uygulamasını yapar |

### Masaüstü uygulaması

**Nerede Kaldım**, aynı görünümü bütün projelerin için Dock'ta bir uygulama olarak verir; Claude Artifacts'in **Install as app** özelliğiyle yapılır. Claude'dan kurmasını iste (`/where-i-left-off:install-app`) ya da kendin yap: [app/PROMPT.tr.md](app/PROMPT.tr.md) dosyasını Claude → Artifacts → **+** → **Chat**'e yapıştır.

Uygulama bilgisayarına tam erişim ister. Bunu Claude Code'un oturum dosyalarını okumak ve git'i çalıştırmak için kullanır; sadece okur ve yalnızca `~/.nerede-kaldim/` klasörüne yazar. Tam erişimi sadece güvendiğin uygulamalara ver: bu uygulamanın kaynağı [burada](skills/install-app/app.html).

### Gizlilik

Her şey bilgisayarında okunur, eklenti hiçbir yere veri göndermez. "Kaldığın yer" notu Claude'a sadece kendi sohbetinin içinde gider; **Claude'a sor** kısa bir özeti yalnızca sen bastığında gönderir. Hafıza ve notlar `~/.nerede-kaldim/` klasöründe durur; o klasörü silersen her şey unutulur.

### Kapatmak ya da kaldırmak

- Paneldeki **Otomatik hafıza** düğmesi, yeni sohbetlere eklenen notu kapatır.
- `claude plugin uninstall where-i-left-off` eklentiyi kaldırır.

---

MIT License · [Yıldız Dikme](https://github.com/YildizDikme)
