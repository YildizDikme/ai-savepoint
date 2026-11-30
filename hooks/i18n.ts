// The panel's words, in any language. English and Turkish are written by hand;
// any other language is translated from English by Claude once, on first use,
// and kept in ~/.nerede-kaldim/i18n/. Times, dates and plurals come from Intl,
// so they are right in every language.
import type { EngineInterface } from 'claude-code'

/** A BCP-47 language tag: "en", "tr", "es-MX", "zh-Hans", … */
export type Lang = string

/** A word or phrase; plural phrases hold one form per CLDR plural category. */
export type Entry = string | { zero?: string; one?: string; two?: string; few?: string; many?: string; other: string }

export const baseOf = (tag: Lang): string => (tag.split(/[-_]/)[0] ?? 'en').toLowerCase() || 'en'

/** "en_US.UTF-8" or "en-TR" → a tag Intl accepts, else "en". */
export function cleanTag(raw: string): Lang {
  const tag = raw.trim().replace(/\..*$/, '').replace(/@.*$/, '').replace(/_/g, '-')
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(tag)) return 'en'
  try {
    return Intl.getCanonicalLocales(tag)[0] ?? 'en'
  } catch {
    return 'en'
  }
}

/** The language's name, in English ("Spanish") or in itself ("español"). */
export function languageName(tag: Lang, inLang: Lang = 'en'): string {
  try {
    return new Intl.DisplayNames([inLang], { type: 'language' }).of(tag) ?? tag
  } catch {
    return tag
  }
}

export const isRtl = (tag: Lang): boolean => ['ar', 'he', 'fa', 'ur', 'ps', 'sd', 'yi'].includes(baseOf(tag))

export function shortDate(ms: number, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short' }).format(ms)
  } catch {
    return new Date(ms).toISOString().slice(0, 10)
  }
}

export function clockTime(ms: number): string {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

const DAY = 86_400_000

/** "now", "12 minutes ago", "yesterday", "3 days ago", "Nov 10": in the given language. */
export function ago(ms: number, now: number, lang: Lang): string {
  const minutes = Math.max(0, now - ms) / 60_000
  const days = Math.floor((now - ms) / DAY)
  let rtf: Intl.RelativeTimeFormat
  try {
    rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto', style: 'long' })
  } catch {
    rtf = new Intl.RelativeTimeFormat('en', { numeric: 'auto', style: 'long' })
  }
  if (minutes < 2) return rtf.format(0, 'second')
  if (minutes < 60) return rtf.format(-Math.round(minutes), 'minute')
  if (minutes < 1440) return rtf.format(-Math.round(minutes / 60), 'hour')
  if (days < 7) return rtf.format(-Math.max(1, days), 'day')
  return shortDate(ms, lang)
}

/** The computer's language: macOS's first preferred language, else Windows' culture, else $LC_ALL/$LANG. */
export async function systemLang($: EngineInterface): Promise<Lang> {
  try {
    const out = await $.process.run(
      [
        '/bin/sh',
        '-c',
        'defaults read -g AppleLanguages 2>/dev/null | sed -n 2p; printf "%s\\n" "${LC_ALL:-${LC_MESSAGES:-${LANG:-}}}"',
      ],
      { timeoutMs: 3000 },
    )
    const first = out.stdout.split('\n').map(l => l.replace(/[\s",()]/g, '')).find(l => l !== '' && l !== 'C' && l !== 'POSIX')
    if (first) return cleanTag(first)
  } catch {}
  try {
    // stdin closed at once: Windows PowerShell 5.1 can wait on an open one before it exits.
    const out = await $.process.run(['powershell', '-NoProfile', '-NonInteractive', '-Command', '(Get-Culture).Name'], { stdin: '', timeoutMs: 5000 })
    if (out.exitCode === 0 && out.stdout.trim()) return cleanTag(out.stdout)
  } catch {}
  return 'en'
}

// ---------------------------------------------------------------- what someone writes in

const STOPWORDS: Record<string, string[]> = {
  en: ['the', 'and', 'is', 'are', 'what', 'where', 'how', 'why', 'please', 'this', 'that', 'with', 'you', 'we', 'did', 'left', 'off', 'can', "let's", 'now', 'then', 'should'],
  tr: ['ve', 'bir', 'bu', 'şu', 'ne', 'neden', 'nasıl', 'için', 'ile', 'mı', 'mi', 'mu', 'mü', 'ama', 'çok', 'daha', 'yap', 'yaz', 'bak', 'söyle', 'değil', 'var', 'yok', 'evet', 'tamam', 'şimdi', 'nerede', 'hadi', 'sonra'],
  es: ['el', 'la', 'los', 'las', 'y', 'que', 'qué', 'de', 'en', 'por', 'para', 'con', 'es', 'dónde', 'cómo', 'esto', 'pero', 'muy', 'ahora', 'quedamos', 'hacer'],
  fr: ['le', 'la', 'les', 'et', 'est', 'que', 'qui', 'dans', 'pour', 'avec', 'où', 'comment', 'pourquoi', 'nous', 'vous', 'pas', 'mais', 'très', 'maintenant', 'fait', 'une'],
  de: ['der', 'die', 'das', 'und', 'ist', 'nicht', 'wo', 'wie', 'warum', 'wir', 'ich', 'mit', 'für', 'auf', 'jetzt', 'noch', 'bitte', 'aufgehört', 'eine', 'ein'],
  pt: ['o', 'os', 'as', 'e', 'que', 'não', 'onde', 'como', 'por', 'para', 'com', 'paramos', 'agora', 'isso', 'mas', 'muito', 'fazer', 'uma', 'você'],
  it: ['il', 'lo', 'gli', 'e', 'che', 'non', 'dove', 'come', 'perché', 'per', 'con', 'siamo', 'rimasti', 'adesso', 'questo', 'ma', 'molto', 'fare', 'una'],
  nl: ['de', 'het', 'een', 'en', 'is', 'niet', 'waar', 'hoe', 'waarom', 'wij', 'we', 'met', 'voor', 'nu', 'gebleven', 'maar', 'ook', 'dit'],
  pl: ['i', 'w', 'na', 'nie', 'gdzie', 'jak', 'dlaczego', 'to', 'jest', 'się', 'że', 'co', 'teraz', 'skończyliśmy', 'ale', 'bardzo', 'dla'],
  id: ['dan', 'yang', 'di', 'ini', 'itu', 'tidak', 'dimana', 'bagaimana', 'kenapa', 'kita', 'saya', 'dengan', 'untuk', 'sekarang', 'sampai', 'mana'],
}

const SCRIPTS: [RegExp, string][] = [
  [/[぀-ヿ]/, 'ja'],
  [/[가-힯]/, 'ko'],
  [/[一-鿿]/, 'zh'],
  [/[Ѐ-ӿ]/, 'ru'],
  [/[؀-ۿ]/, 'ar'],
  [/[ऀ-ॿ]/, 'hi'],
  [/[Ͱ-Ͽ]/, 'el'],
  [/[֐-׿]/, 'he'],
  [/[฀-๿]/, 'th'],
]

/**
 * The language a message is clearly written in, or null when it is too short
 * or mixed to tell. Writing systems decide first; Latin-script languages by
 * their most common words, Turkish also by the letters only it uses.
 */
export function writtenLang(text: string): Lang | null {
  const letters = text.replace(/[\s\d\p{P}\p{S}]/gu, '')
  if (letters.length < 4) return null
  for (const [re, lang] of SCRIPTS) {
    const hits = (text.match(new RegExp(re.source, 'g')) ?? []).length
    if (hits >= 2 && hits / letters.length > 0.3) return lang
  }
  const words = text.toLocaleLowerCase().split(/[^\p{L}']+/u).filter(Boolean)
  const scores = Object.entries(STOPWORDS).map(([lang, list]) => {
    let n = words.filter(w => list.includes(w)).length
    if (lang === 'tr') n += 2 * (text.match(/[ğışİ]/g) ?? []).length
    return [lang, n] as const
  })
  scores.sort((a, b) => b[1] - a[1])
  const [best, second] = scores
  if (!best || best[1] < 2) return null
  if (second && second[1] >= best[1]) return null
  return best[0]
}

// ---------------------------------------------------------------- the words

const EN = {
  title: 'Where I Left Off',
  heading: 'Where did I leave off?',
  scanning: 'Reading sessions and git…',
  localOnly: 'Everything is read on this computer and sent nowhere.',
  widgetLabel: 'WHERE I LEFT OFF',
  nothingYet: 'Nothing yet',
  changes: { one: '{n} change', other: '{n} changes' },
  refresh: 'Refresh',
  reading: 'Reading…',
  translating: 'Translating the panel…',
  readError: 'Something went wrong while reading: {m}',
  yourNote: 'YOUR NOTE TO YOURSELF',
  delete: 'Delete',
  lastSession: 'LAST SESSION',
  lastRequest: 'YOUR LAST REQUEST',
  openSteps: 'UNFINISHED STEPS',
  resume: 'Continue',
  noSession: 'No earlier Claude session in this project.',
  noSessionHint: 'Your notes and git state still show here.',
  briefTitle: "CLAUDE'S BRIEFING",
  briefLoading: 'Reading your sessions, git and notes…',
  briefMade: 'made {when}',
  briefAgain: 'Brief again',
  briefHint: 'Reads your recent sessions, git state and notes together and writes a short status and your first steps.',
  briefButton: 'Ask Claude: where did I leave off?',
  briefFail: "Claude couldn't answer ({why}). Try again in a moment.",
  briefError: "Couldn't get a briefing: {m}",
  autoTitle: 'AUTOMATIC MEMORY',
  on: '● On',
  off: '○ Off',
  autoOff: 'Off: new chats start without knowing where you left off.',
  autoGiven: '✓ Claude was told where you left off in this chat.',
  autoWaiting: 'When you open a new chat in this project, Claude is told where you left off, automatically.',
  autoSaved: { one: 'Memory saved {when} · {n} session', other: 'Memory saved {when} · {n} sessions' },
  toastOn: 'Automatic memory on: new chats start knowing where you left off.',
  toastOff: 'Automatic memory off.',
  leaving: 'BEFORE YOU STOP',
  notePlaceholder: 'What should you remember next time?',
  save: 'Save',
  noteSaved: "Note saved. It's the first thing you'll see when you come back.",
  gapTitle: 'Uncommitted work is piling up',
  gapText: {
    one: 'Last commit {commitAgo}, last work with Claude {workAgo}. {n} day of work is not in git yet.',
    other: 'Last commit {commitAgo}, last work with Claude {workAgo}. {n} days of work are not in git yet.',
  },
  dirty: { one: '● {n} uncommitted file', other: '● {n} uncommitted files' },
  clean: '● Working tree clean',
  moreFiles: '  and {n} more',
  recentCommits: 'RECENT COMMITS',
  worktrees: 'WORKTREES · {n}',
  mainFolder: 'main folder',
  changesShort: '{n} chg.',
  cleanShort: 'clean',
  twoWeeks: 'LAST TWO WEEKS',
  twoWeeksAlt: 'Days with Claude work and days with a commit, over the last 14 days',
  daysAgo14: '14 days ago',
  today: 'today',
  workstreams: 'WORKSTREAMS',
  sessionsN: { one: '{n} session', other: '{n} sessions' },
  earlier: 'EARLIER SESSIONS',
  footer: { one: '{n} session read · updated {time} · Everything stays on this computer.', other: '{n} sessions read · updated {time} · Everything stays on this computer.' },
  paneOpened: 'Where I Left Off panel opened.',
  appOpened: 'Opening the Where I Left Off app at {name}.',
  appMissing: "The Where I Left Off app isn't installed on this computer, so the panel opened instead. To install it, ask Claude to set up the Where I Left Off app.",
  appMacOnly: 'On Windows the app can’t be started from here yet: open Where I Left Off from the Start menu and it goes to this project by itself. The panel is open meanwhile.',
  appLinux: 'On Linux the app can’t be started from here yet: open Where I Left Off from your applications menu and it goes to this project by itself. The panel is open meanwhile.',
  cmdApp: 'Opens the Where I Left Off app at this project',
  noteHow: 'Write your note after the command: /leave-note check the mobile layout first thing tomorrow',
  cmdPanel: 'Opens the panel showing where you left off in this project',
  cmdNote: 'Leaves a note for yourself, shown first when you come back to this project',
  cmdNoteHint: '<what should you remember next time?>',
  language: 'LANGUAGE',
  langAuto: 'Automatic',
  langAutoHint: 'Follows the language you write in, else your computer’s.',
  langOther: 'Another language code (nl, sv, uk…)',
  resumeIntro: "Let's pick up where we left off.",
  resumeLast: 'Last session: "{title}"{where}.',
  resumeBranch: 'branch {name}',
  resumeRecap: 'Its recap: {recap}',
  resumeSteps: 'Unfinished steps:',
  resumeNote: 'My note to myself: {note}',
  resumeCheck: 'First check the current state briefly (git status, the relevant files), then start with the first open step.',
} satisfies Record<string, Entry>

export type Key = keyof typeof EN
export type Table = Record<Key, Entry>

const TR: Table = {
  title: 'Nerede Kaldım',
  heading: 'Nerede kaldım?',
  scanning: 'Oturumlar ve git taranıyor…',
  localOnly: 'Her şey bu bilgisayarda okunur, hiçbir yere gönderilmez.',
  widgetLabel: 'NEREDE KALDIM',
  nothingYet: 'Henüz iz yok',
  changes: '{n} değişiklik',
  refresh: 'Yenile',
  reading: 'Taranıyor…',
  translating: 'Panel çevriliyor…',
  readError: 'Okurken bir sorun çıktı: {m}',
  yourNote: 'KENDİNE BIRAKTIĞIN NOT',
  delete: 'Sil',
  lastSession: 'SON OTURUM',
  lastRequest: 'SON İSTEĞİN',
  openSteps: 'YARIM KALAN ADIMLAR',
  resume: 'Devam et',
  noSession: 'Bu projede önceki bir Claude oturumu bulunamadı.',
  noSessionHint: 'Bırakacağın notlar ve git durumu yine burada görünür.',
  briefTitle: "CLAUDE'UN ÖZETİ",
  briefLoading: 'Oturumların, git ve notların okunuyor…',
  briefMade: '{when} hazırlandı',
  briefAgain: 'Yeniden özetle',
  briefHint: 'Son oturumları, git durumunu ve notlarını birlikte okuyup sana kısa bir durum ve ilk adımları yazar.',
  briefButton: "Claude'a sor: nerede kaldım?",
  briefFail: 'Claude cevap veremedi ({why}). Biraz sonra tekrar dene.',
  briefError: 'Özet istenemedi: {m}',
  autoTitle: 'OTOMATİK HAFIZA',
  on: '● Açık',
  off: '○ Kapalı',
  autoOff: 'Kapalı: yeni sohbetler kaldığın yeri bilmeden başlar.',
  autoGiven: '✓ Bu sohbete kaldığın yer Claude’a verildi.',
  autoWaiting: 'Bu projede yeni bir sohbet açtığında kaldığın yer Claude’a kendiliğinden verilir.',
  autoSaved: 'Hafıza {when} kaydedildi · {n} oturum',
  toastOn: 'Otomatik hafıza açık: yeni sohbetler kaldığın yeri bilerek başlar.',
  toastOff: 'Otomatik hafıza kapalı.',
  leaving: 'BUGÜNLÜK BIRAKIRKEN',
  notePlaceholder: 'Döndüğünde ne hatırlamalısın?',
  save: 'Kaydet',
  noteSaved: 'Not kaydedildi. Döndüğünde ilk bunu göreceksin.',
  gapTitle: 'Commitlenmemiş iş birikmiş',
  gapText: "Son commit {commitAgo}, Claude'la son çalışma {workAgo}. Aradaki {n} günün işi henüz git'te değil.",
  dirty: '● {n} dosya commitlenmemiş',
  clean: '● Çalışma alanı temiz',
  moreFiles: '  ve {n} dosya daha',
  recentCommits: 'SON COMMITLER',
  worktrees: "WORKTREE'LER · {n}",
  mainFolder: 'ana klasör',
  changesShort: '{n} değ.',
  cleanShort: 'temiz',
  twoWeeks: 'SON İKİ HAFTA',
  twoWeeksAlt: 'Son 14 günde Claude ile çalışılan günler ve commit atılan günler',
  daysAgo14: '14 gün önce',
  today: 'bugün',
  workstreams: 'İŞ KOLLARI',
  sessionsN: '{n} oturum',
  earlier: 'ÖNCEKİ OTURUMLAR',
  footer: "{n} oturum tarandı · {time}'de güncellendi · Her şey bu bilgisayarda kalır.",
  paneOpened: 'Nerede Kaldım paneli açıldı.',
  appOpened: 'Nerede Kaldım uygulaması {name} projesinde açılıyor.',
  appMissing: "Nerede Kaldım uygulaması bu bilgisayarda kurulu değil, o yüzden paneli açtım. Kurmak için Claude'a Nerede Kaldım uygulamasını kurmasını söyle.",
  appMacOnly: "Windows'ta uygulama buradan henüz başlatılamıyor: Nerede Kaldım'ı Başlat menüsünden aç, bu projeye kendisi geçer. Bu arada paneli açtım.",
  appLinux: "Linux'ta uygulama buradan henüz başlatılamıyor: Nerede Kaldım'ı uygulama menüsünden aç, bu projeye kendisi geçer. Bu arada paneli açtım.",
  cmdApp: 'Nerede Kaldım uygulamasını bu projede açar',
  noteHow: 'Notunu komutun yanına yaz: /biraktim yarın ilk iş mobil görünümü kontrol et',
  cmdPanel: 'Bu projede en son nerede kaldığını gösteren paneli açar',
  cmdNote: 'Döndüğünde ilk göreceğin notu bu projeye bırakır',
  cmdNoteHint: '<döndüğünde neyi hatırlamak istersin?>',
  language: 'DİL',
  langAuto: 'Otomatik',
  langAutoHint: 'Yazdığın dile, yoksa bilgisayarının diline uyar.',
  langOther: 'Başka bir dil kodu (nl, sv, uk…)',
  resumeIntro: 'Kaldığımız yerden devam edelim.',
  resumeLast: 'Son oturum: "{title}"{where}.',
  resumeBranch: 'dal {name}',
  resumeRecap: 'O oturumun özeti: {recap}',
  resumeSteps: 'Yarım kalan adımlar:',
  resumeNote: 'Kendime bıraktığım not: {note}',
  resumeCheck: 'Önce durumu kısaca kontrol et (git status, ilgili dosyalar), sonra ilk açık adımla başla.',
}

export const ENGLISH: Table = EN
export const BUILT_IN: Record<string, Table> = { en: EN, tr: TR }

/** Languages offered in the picker, besides the device's own and any code typed in. */
export const OFFERED: Lang[] = ['en', 'tr', 'es', 'fr', 'de', 'pt', 'it', 'nl', 'pl', 'ru', 'uk', 'ja', 'zh', 'ko', 'ar', 'hi', 'id']

// ---------------------------------------------------------------- filling in

const placeholders = (s: string): string => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort().join(',')

function pick(entry: Entry, n: number | undefined, lang: Lang): string {
  if (typeof entry === 'string') return entry
  if (n === undefined) return entry.other
  let cat: Intl.LDMLPluralRule = 'other'
  try {
    cat = new Intl.PluralRules(lang).select(n)
  } catch {}
  return entry[cat] ?? entry.other
}

export type Vars = Record<string, string | number>

/** The words of one language, with English for any key the translation lacks. */
export type Words = { lang: Lang; t: (key: Key, vars?: Vars) => string }

export function wordsFor(lang: Lang, translated: Partial<Record<string, Entry>> | null = null): Words {
  const own = BUILT_IN[baseOf(lang)] ?? null
  return {
    lang,
    t: (key, vars) => {
      const entry = (own ? own[key] : (translated?.[key] as Entry | undefined)) ?? EN[key]
      const text = pick(entry, typeof vars?.n === 'number' ? vars.n : undefined, lang)
      return vars ? text.replace(/\{(\w+)\}/g, (all, name: string) => (name in vars ? String(vars[name]) : all)) : text
    },
  }
}

/**
 * Keeps the keys of a translation that match English: a string, or plural
 * forms with an "other", holding the same {placeholders}. The rest fall back.
 */
export function checkTranslation(value: unknown): Partial<Record<Key, Entry>> {
  const out: Partial<Record<Key, Entry>> = {}
  if (!value || typeof value !== 'object') return out
  const got = value as Record<string, unknown>
  for (const key of Object.keys(EN) as Key[]) {
    const en = EN[key]
    const want = placeholders(typeof en === 'string' ? en : en.other)
    const v = got[key]
    if (typeof v === 'string' && v.trim() && placeholders(v) === want) {
      out[key] = v
    } else if (v && typeof v === 'object' && typeof (v as { other?: unknown }).other === 'string') {
      const forms = v as Record<string, unknown>
      const clean: Record<string, string> = {}
      for (const [cat, s] of Object.entries(forms)) {
        if (['zero', 'one', 'two', 'few', 'many', 'other'].includes(cat) && typeof s === 'string' && placeholders(s) === want) clean[cat] = s
      }
      if (clean.other) out[key] = clean as Entry
    }
  }
  return out
}

/** The request that has Claude translate the panel into `lang`. */
export function translationRequest(lang: Lang): { system: string; prompt: string } {
  let categories = 'one, other'
  try {
    categories = new Intl.PluralRules(lang).resolvedOptions().pluralCategories.join(', ')
  } catch {}
  return {
    system: 'You translate the user interface of a developer tool. Answer with one JSON object and nothing else.',
    prompt: [
      `Translate the values of this JSON object from English into ${languageName(lang)} (${lang}).`,
      '- Keep every key, and every {placeholder} exactly as written.',
      '- Keep it short and natural, like labels in a well-made app. Values in capitals are section labels: keep them in capitals where the script has capitals.',
      '- Keep git, commit, worktree, branch names and Claude the way developers who speak this language usually write them.',
      `- A value that is an object holds plural forms. Answer with the forms this language uses: ${categories}.`,
      '- Keep the symbols ●, ○, ✓, … and the slash commands (/leave-note) as they are.',
      '',
      JSON.stringify(EN),
    ].join('\n'),
  }
}

/** The answer's JSON object, also when Claude wrapped it in a code fence. */
export function parseJson(text: string): unknown {
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start < 0 || end <= start) return null
  try {
    return JSON.parse(text.slice(start, end + 1))
  } catch {
    return null
  }
}
