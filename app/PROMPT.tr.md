Mac'te Dock'a uygulama olarak yükleyebileceğim bir artifact yap: **Nerede Kaldım**. Claude Code ile çalıştığım bir projeye günler sonra döndüğümde, tek bakışta şu üç soruyu cevaplasın: En son ne yapıyordum? Ne yarım kaldı? İlk ne yapmalıyım?

## Ne yapacak
- Bilgisayarımdaki Claude Code projelerini listelesin. Birini seçince o projede nerede kaldığımı göstersin.
- Bilgiyi üç yerden alsın: Claude Code oturum geçmişi, git ve benim bıraktığım notlar.
- Hiçbir dosyamı değiştirmesin, sadece okusun. Yazdığı tek şey kendi not dosyası olsun.

## Teknik (bunlara uy)
- **İzin:** Uygulama olarak yüklenince, dosya okumak ve komut çalıştırmak için bilgisayara tam erişim istesin. İzni sayfa açılır açılmaz değil, "Başla" düğmesine basınca istesin. İzin verilmemişse ya da sayfa tarayıcıda açılmışsa, ne yapmam gerektiğini anlatan bir ekran ve "Uygulama olarak yükle" düğmesi göstersin.
- **Oturumların yeri:** Oturumlar `~/.claude/projects/` altında, her proje için bir klasör. Klasör adı, proje yolundaki harf ve rakam dışındaki her karakterin `-` yapılmış hali. Worktree'lerde çalışan ajanların oturumları `<proje klasörü>--claude-worktrees-<ad>` klasörlerinde; bunları da aynı projeye say.
- **Dosyaları okuma:** Her oturum bir `.jsonl` dosyası, her satırı bir JSON kaydı. Bu dosyalar 80 MB'a kadar çıkabiliyor, o yüzden tamamını okuma. Sadece sondaki yaklaşık 600 KB'ı oku (`tail -c`). Okuduğun parçanın ilk satırı yarım olabilir, onu atla.
- **Oturumdan çıkarılacaklar** (satırları sondan başa doğru tara):
  - Başlık: `type: "custom-title"` satırındaki `customTitle`.
  - Son isteğim: `type: "last-prompt"` satırındaki `lastPrompt`.
  - Claude'un son özeti: `type: "assistant"` satırlarında, `name` alanı `wrap_up` ile biten tool_use'un `input.recap` değeri.
  - Yarım kalan adımlar: `name` alanı `update_plan` ile biten tool_use'un `input.items` listesinde, `status` değeri "completed" olmayanlar. Bu listeden sonra bir özet (recap) geldiyse adımları bitmiş say.
  - Son çalışma zamanı, dal ve projenin gerçek yolu: `type` değeri "user" veya "assistant" olan satırlardaki `timestamp`, `gitBranch` ve `cwd`. Dosyanın değiştirilme tarihine güvenme; zamanı satırlardan al.
- **Git** (proje klasöründe çalıştır):
  - mevcut dal
  - `git status --porcelain` ile commitlenmemiş dosyalar
  - son 5 commit
  - `git worktree list --porcelain` ile worktree'ler; her birinin dalı ve değişiklik sayısı
  - son 14 günde commit atılan günler
- **Uyarı:** Son commit, Claude'la son çalışmadan 2 günden daha eskiyse ve commitlenmemiş dosya varsa şunu göster: "Son commit X gün önce, Claude'la son çalışma Y gün önce. Aradaki iş henüz git'te değil."
- **Notlar:** `~/.nerede-kaldim/notlar.json` dosyasında, proje yoluna göre sakla.
- **"Claude'a sor" düğmesi:** Son 6 oturumun özetlerini, git durumunu ve notlarımı Claude'a gönderip kısa bir brifing yazdırsın: kalın tek bir cümleyle en son ne yapıldığı, ardından ilk yapılacak en fazla 3 adım. Uydurma bilgi eklemesin. Sadece ben basınca çalışsın; sonucu sakla, uygulamayı tekrar açınca görünsün.

## Ekranlar
- **Sol taraf:** proje listesi ve üstünde arama kutusu. Her satırda:
  - proje adı
  - son çalışma zamanı, örneğin "3 gün önce"
  - commitlenmemiş iş varsa küçük bir nokta
- **Sağ taraf:** seçili proje, yukarıdan aşağıya:
  1. **Kendime bıraktığım not:** varsa en üstte, öne çıkan bir kart.
  2. **Kaldığın yer kartı:** son oturumun başlığı, ne zaman olduğu, Claude'un özeti, son isteğim, yarım kalan adımlar ve dal/worktree. İki düğme:
     - "Devam et": kaldığım yerden devam ettiren hazır bir mesajı panoya kopyalar.
     - "Klasörü aç": projenin klasörünü açar.
  3. **Claude'un brifingi:** düğme, yükleniyor hali ve sonuç.
  4. **Not bırakma kutusu:** "Döndüğünde neyi hatırlamak istersin?" yazsın, Enter ile kaydetsin.
  5. **Git:** commit uyarısı, değişen dosyalar, son commitler ve worktree'ler.
  6. **Son 14 gün:** iki sıra nokta. Biri Claude'la çalışılan günler, diğeri commit atılan günler.
  7. **Önceki oturumlar:** kısa özetleriyle liste.

## Tasarım
- Web sitesi gibi değil, gerçek bir Mac uygulaması gibi hissettirsin: gizli başlık çubuğu, sakin ve okunaklı.
- Göz önce "Kaldığın yer" kartına gitsin; geri kalan her şey ikincil kalsın.
- Açık ve koyu tema olsun, tek bir vurgu rengi kullan, sayılar hizalı dursun.
- Yükleniyor, boş ("bu projede oturum yok") ve hata durumlarını ayrı ayrı tasarla. Hata olunca neyin ters gittiğini ve ne yapmam gerektiğini yaz.
- Kendi Dock ikonunu çiz.
- Klavye kısayolları: ⌘R yenile, ⌘K proje ara, ⌘N not yaz.
- **Dil:** Arayüz Türkçe ve İngilizce olsun.
  - İlk açılışta cihazın diline baksın: Türkçeyse Türkçe, değilse İngilizce açılsın.
  - Sağ üstteki TR/EN düğmesiyle dil değiştirilebilsin ve seçim hatırlansın.
  - Claude'un brifingi, "Devam et" mesajı ve "3 gün önce" gibi zaman ifadeleri de seçili dilde olsun.
