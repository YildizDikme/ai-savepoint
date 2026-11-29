Claude Code ile çalıştığım projeler için bana **Nerede Kaldım** sistemini kur. Amaç şu: bir projeye günler sonra döndüğümde tek bakışta üç sorunun cevabını görmek. En son ne yapıyordum? Ne yarım kaldı? İlk ne yapmalıyım? Sistem iki parçadan oluşacak ve ikisi aynı hafızayı paylaşacak.

## 1. Önce modu kur
- Bilgisayarımda komut çalıştırabiliyorsan şunu çalıştır: `claude plugin install where-i-left-off --marketplace YildizDikme/claude-memory`
- Bu mod Claude Code'a bir yan panel ekliyor. Her yeni sohbetin ilk mesajına kaldığım yeri kendiliğinden ekliyor ve her sohbeti `~/.nerede-kaldim/memory/` klasörüne kaydediyor.
- Komut çalıştıramıyorsan (örneğin normal bir sohbetteysen) bu adımı atla. İşin sonunda bana Code sekmesine ne yazmam gerektiğini tek cümleyle söyle.

## 2. Sonra masaüstü uygulamasını sıfırdan yap
Mac'te Dock'a uygulama olarak kurabileceğim bir artifact yap: **Nerede Kaldım**.
- Bilgisayarımdaki bütün Claude Code projelerini listelesin.
- Birini seçince o projede gerçekten nerede kaldığımı toplayıp derleyerek göstersin.
- Hiçbir dosyamı değiştirmesin. Yazdığı tek yer `~/.nerede-kaldim/` olsun.

### Bilgiyi nereden toplayacak
1. Claude Code oturumları: `~/.claude/projects/`
2. Modun kaydettiği hafıza: `~/.nerede-kaldim/memory/*.json`. Claude Code eski oturumları sildiğinde bile bunlar burada kalıyor.
3. Git
4. Notlarım ve ayarlar: `~/.nerede-kaldim/notlar.json`. Bu dosya modla ortak. İçinde `projects[proje yolu]` altında `notes`, `brief` ve `excluded` var, ayrıca bir `pinned` listesi var.

### Teknik (bunlara mutlaka uy)
- **İzin:**
  - Uygulama olarak kurulunca, dosya okumak ve komut çalıştırmak için bilgisayara tam erişim istesin.
  - İzni sayfa açılır açılmaz değil, "Başla"ya basınca istesin.
  - İzin yoksa ya da sayfa tarayıcıda açıldıysa, ne yapmam gerektiğini anlatan bir ekran ve "Uygulama olarak yükle" düğmesi göstersin.
  - Güncellemeden hemen sonra izin birkaç saniye "hazır değil" görünebilir. Bu durumda tekrar denesin.
- **Komutlar:**
  - Her komutu `/bin/sh -c` içinde çalıştır; kullanıcının kabuğu zsh olabilir ve kelimeleri bölmez.
  - macOS'taki grep, 255'ten büyük tekrar sayısını kabul etmiyor.
  - `-` ile başlayan klasör adlarının önüne `./` koy.
- **Oturumların yeri:**
  - Her proje için bir klasör var. Klasörün adı, proje yolundaki harf ve rakam dışındaki her karakterin `-` yapılmış hali.
  - Worktree'lerdeki oturumlar `<proje klasörü>--claude-worktrees-<ad>` klasörlerinde duruyor; bunları da aynı projeye say.
  - `~/.claude/spares/` altındaki geçici klasörleri hiç sayma.
- **Okuma:**
  - Her oturum bir `.jsonl` dosyası ve 80 MB'a kadar çıkabiliyor. Asla tamamını okuma; sondaki yaklaşık 600 KB'ı oku (`tail -c`).
  - Okuduğun parçanın ilk satırı yarım olabilir, onu atla.
  - Değişmeyen bir dosyanın sonucunu boyutuna göre sakla ve tekrar okuma.
- **Oturumdan çıkarılacaklar** (satırları sondan başa doğru tara):
  - Başlık: `type: "custom-title"` satırındaki `customTitle`.
  - Son isteğim: `type: "last-prompt"` satırındaki `lastPrompt`.
  - Claude'un son özeti: `name` alanı `wrap_up` ile biten tool_use'un `input.recap` değeri.
  - Yarım kalan adımlar: `name` alanı `update_plan` ile biten tool_use'un `input.items` listesinde tamamlanmamış olanlar. Bu listeden sonra bir özet geldiyse adımları bitmiş say.
  - Zaman, dal ve proje yolu: yalnızca `type` değeri "user" ya da "assistant" olan satırlardaki `timestamp`, `gitBranch` ve `cwd`. Dosyanın değiştirilme tarihine güvenme.
- **Gerçek iş kuralı (en önemlisi):** Bir sohbet, açıldığı klasöre değil, gerçekten çalıştığı projeye aittir.
  - Her oturumda Edit ya da Write ile değiştirilen dosya yollarını say. Bash komutlarında `cd`, `pushd` ya da `git -C` ile girilen klasörleri de say. Dosya değişikliği daha ağır bassın.
  - `~/Library`, `~/.claude` ve geçici klasörler sayılmasın.
  - Bir sohbet çoğunlukla başka bir projede çalıştıysa onu o projeye taşı ve "↪ X klasöründen açıldı" diye göster.
  - `cwd` bir alt klasörse projenin köküne çık.
  - Yanlış eşleşmeyi "Bu oturum bu projeye ait değil" düğmesiyle düzeltebileyim. Bu düzeltme geri alınabilsin ve `notlar.json` içinde saklansın.
- **Kaldığın yer:**
  - Projede gerçekten dosya değiştiren en yeni oturum.
  - Sadece soru soran ya da bir şeye bakıp hiçbir şeyi değiştirmeyen sohbetler "kaldığın yer" sayılmasın.
- **Derleme:**
  - Canlı oturumlarla modun kaydettiği hafızayı birleştir. Aynı oturum ikisinde de varsa canlı olan kazansın.
  - İş kollarını, oturumların kaydettiği dala ya da worktree'ye göre grupla; başlıktan tahmin yürütme.
- **Git** (proje klasöründe):
  - mevcut dal
  - `git status --porcelain` ile commitlenmemiş dosyalar
  - son 5 commit
  - `git worktree list --porcelain` ile worktree'ler ve her birinin değişiklik sayısı
  - son 14 günde commit atılan günler
  - Son commit, Claude'la son çalışmadan 2 günden daha eskiyse ve commitlenmemiş dosya varsa şunu göster: "Son commit X gün önce, Claude'la son çalışma Y gün önce. Aradaki iş henüz git'te değil."
- **"Claude'a sor" düğmesi:**
  - Son 6 oturumun özetlerini, git durumunu ve notlarımı Claude'a göndersin ve kısa bir brifing yazdırsın: kalın tek bir cümleyle en son ne yapıldığı, ardından en fazla 3 ilk adım.
  - Uydurma bilgi eklemesin.
  - Sadece ben basınca çalışsın ve sonucu saklasın.

### Ekranlar
- **Sol taraf:**
  - Arama kutusu ve proje listesi.
  - Liste sırası: önce sabitlediklerim (☆), sonra son 30 günde en çok çalıştıklarım, sonra diğerleri.
  - Her satırda proje adı, son çalışma zamanı ve commitlenmemiş iş varsa küçük bir nokta.
  - Proje adını git'in uzak adresinden al. Aynı adda iki proje varsa yanına klasör adını ekle.
- **Sağ taraf, yukarıdan aşağıya:**
  1. Kendime bıraktığım not; varsa en üstte.
  2. **Kaldığın yer** kartı: oturumun başlığı, ne zaman olduğu, Claude'un özeti, son isteğim, yarım kalan adımlar ve dal/worktree. Altında iki düğme:
     - "Devam et": kaldığım yerden devam ettiren mesajı panoya kopyalasın.
     - "Klasörü aç": projenin klasörünü açsın.
  3. Claude'un brifingi.
  4. "Döndüğünde neyi hatırlamak istersin?" yazan not kutusu; Enter ile kaydetsin.
  5. İş kolları.
  6. Git: uyarı, değişen dosyalar, son commitler ve worktree'ler.
  7. Son 14 gün: iki sıra nokta. Biri Claude'la çalışılan günler, diğeri commit atılan günler.
  8. Önceki oturumlar ve başka klasörde çalışan oturumlar.

### Tasarım ve dil
- Web sitesi gibi değil, gerçek bir Mac uygulaması gibi hissettirsin: gizli başlık çubuğu, sakin ve okunaklı. Göz önce "Kaldığın yer" kartına gitsin.
- Açık ve koyu tema olsun, tek bir vurgu rengi kullan, sayılar hizalı dursun.
- Yükleniyor, boş ve hata durumlarını ayrı ayrı tasarla. Hata olunca neyin ters gittiğini ve ne yapmam gerektiğini yazsın.
- Kendi Dock ikonunu çiz.
- Klavye kısayolları: ⌘R yenile, ⌘K proje ara, ⌘N not yaz.
- **Dil:**
  - Uygulama cihazın dilinde açılsın.
  - Türkçe ve İngilizce elle yazılsın. Başka bir dilse, arayüzü ilk açılışta Claude'a bir kez çevirtsin ve çeviriyi saklasın.
  - Sağ üstte bir dil seçici olsun.
  - "3 gün önce" gibi zaman ifadeleri ve tarihler o dilin kendi biçiminde olsun.

## 3. Bitirince
Uygulamayı artifact olarak yayınla. Sonra bana kısaca neler yapmam gerektiğini söyle:
1. Uygulamanın adına tıklayıp "Install as app" demem.
2. Dock'tan açıp "Başla"ya basmam.
3. Tam erişime izin vermem.

Mod kurulamadıysa, Code sekmesine ne yazacağımı da söyle.
