// The panel's words in Turkish and English. The language follows the
// computer's (macOS AppleLanguages, else $LANG); the TR/EN button overrides it.
import type { EngineInterface } from 'claude-code'

export type Lang = 'tr' | 'en'

const DAY = 86_400_000
const MONTHS: Record<Lang, string[]> = {
  tr: ['Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz', 'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}

export function shortDate(ms: number, lang: Lang): string {
  const d = new Date(ms)
  return lang === 'tr' ? `${d.getDate()} ${MONTHS.tr[d.getMonth()]}` : `${MONTHS.en[d.getMonth()]} ${d.getDate()}`
}

export function clockTime(ms: number): string {
  const d = new Date(ms)
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

/** "az önce" / "just now", "12 dk önce" / "12 min ago", … "10 Kas" / "Nov 10". */
export function ago(ms: number, now: number, lang: Lang): string {
  const minutes = Math.max(0, now - ms) / 60_000
  const days = Math.floor((now - ms) / DAY)
  if (lang === 'tr') {
    if (minutes < 2) return 'az önce'
    if (minutes < 60) return `${Math.round(minutes)} dk önce`
    if (minutes < 1440) return `${Math.round(minutes / 60)} sa önce`
    if (days <= 1) return 'dün'
    if (days < 7) return `${days} gün önce`
    return shortDate(ms, lang)
  }
  if (minutes < 2) return 'just now'
  if (minutes < 60) return `${Math.round(minutes)} min ago`
  if (minutes < 1440) return `${Math.round(minutes / 60)} h ago`
  if (days <= 1) return 'yesterday'
  if (days < 7) return `${days} days ago`
  return shortDate(ms, lang)
}

/** The computer's language: Turkish when its first preferred language is Turkish, else English. */
export async function systemLang($: EngineInterface): Promise<Lang> {
  try {
    const out = await $.process.run(
      ['/bin/sh', '-c', 'defaults read -g AppleLanguages 2>/dev/null | sed -n 2p; printf "%s\\n" "${LC_ALL:-${LANG:-}}"'],
      { timeoutMs: 3000 },
    )
    const first = out.stdout.split('\n').map(l => l.replace(/[\s",()]/g, '')).find(l => l !== '') ?? ''
    return first.toLowerCase().startsWith('tr') ? 'tr' : 'en'
  } catch {
    return 'en'
  }
}

const TR_WORDS =
  /(^|[\s,.!?:;"'(])(ve|bir|bu|şu|ne|neden|nasıl|için|ile|mı|mi|mu|mü|da|de|ama|çok|daha|yap|yaz|bak|söyle|değil|var|yok|evet|hayır|tamam|şimdi|nerede|hadi|sonra|önce)(?=$|[\s,.!?:;"')])/g
const EN_WORDS =
  /(^|[\s,.!?:;"'(])(the|and|is|are|what|where|how|why|please|this|that|with|for|you|we|did|left|off|can|should|let's|now|next|first|then)(?=$|[\s,.!?:;"')])/g

/**
 * The language a message is written in, when it is clearly Turkish or English;
 * null when it is too short or mixed to tell. Letters only Turkish uses (ğ, ı, ş, İ)
 * weigh more than words.
 */
export function writtenLang(text: string): Lang | null {
  const t = text.toLocaleLowerCase('tr')
  const tr = (t.match(TR_WORDS) ?? []).length + 2 * (t.match(/[ğış]/g) ?? []).length
  const en = (t.match(EN_WORDS) ?? []).length
  if (tr >= 2 && tr > en) return 'tr'
  if (en >= 2 && en > tr) return 'en'
  return null
}

const TR = {
  title: 'Nerede Kaldım',
  heading: 'Nerede kaldım?',
  scanning: 'Oturumlar ve git taranıyor…',
  localOnly: 'Her şey bu bilgisayarda okunur, hiçbir yere gönderilmez.',
  widgetLabel: 'NEREDE KALDIM',
  nothingYet: 'Henüz iz yok',
  changes: (n: number) => `${n} değişiklik`,
  refresh: 'Yenile',
  reading: 'Taranıyor…',
  readError: (m: string) => `Okurken bir sorun çıktı: ${m}`,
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
  briefMade: (when: string) => `${when} hazırlandı`,
  briefAgain: 'Yeniden özetle',
  briefHint: 'Son oturumları, git durumunu ve notlarını birlikte okuyup sana kısa bir durum ve ilk adımları yazar.',
  briefButton: "Claude'a sor: nerede kaldım?",
  briefFail: (why: string) => `Claude cevap veremedi (${why}). Biraz sonra tekrar dene.`,
  briefError: (m: string) => `Özet istenemedi: ${m}`,
  autoTitle: 'OTOMATİK HAFIZA',
  on: '● Açık',
  off: '○ Kapalı',
  autoOff: 'Kapalı: yeni sohbetler kaldığın yeri bilmeden başlar.',
  autoGiven: '✓ Bu sohbete kaldığın yer Claude’a verildi.',
  autoWaiting: 'Bu projede yeni bir sohbet açtığında kaldığın yer Claude’a kendiliğinden verilir.',
  autoSaved: (when: string, n: number) => `Hafıza ${when} kaydedildi · ${n} oturum`,
  toastOn: 'Otomatik hafıza açık: yeni sohbetler kaldığın yeri bilerek başlar.',
  toastOff: 'Otomatik hafıza kapalı.',
  leaving: 'BUGÜNLÜK BIRAKIRKEN',
  notePlaceholder: 'Döndüğünde ne hatırlamalısın?',
  save: 'Kaydet',
  noteSaved: 'Not kaydedildi. Döndüğünde ilk bunu göreceksin.',
  gapTitle: 'Commitlenmemiş iş birikmiş',
  gapText: (commitAgo: string, workAgo: string, days: number) =>
    `Son commit ${commitAgo}, Claude'la son çalışma ${workAgo}. Aradaki ${days} günün işi henüz git'te değil.`,
  dirty: (n: number) => `● ${n} dosya commitlenmemiş`,
  clean: '● Çalışma alanı temiz',
  moreFiles: (n: number) => `  ve ${n} dosya daha`,
  recentCommits: 'SON COMMITLER',
  worktrees: (n: number) => `WORKTREE'LER · ${n}`,
  mainFolder: 'ana klasör',
  changesShort: (n: number) => `${n} değ.`,
  cleanShort: 'temiz',
  twoWeeks: 'SON İKİ HAFTA',
  twoWeeksAlt: 'Son 14 günde Claude ile çalışılan günler ve commit atılan günler',
  daysAgo14: '14 gün önce',
  today: 'bugün',
  workstreams: 'İŞ KOLLARI',
  sessionsN: (n: number) => `${n} oturum`,
  earlier: 'ÖNCEKİ OTURUMLAR',
  footer: (n: number, time: string) => `${n} oturum tarandı · ${time}'de güncellendi · Her şey bu bilgisayarda kalır.`,
  paneOpened: 'Nerede Kaldım paneli açıldı.',
  noteHow: 'Notunu komutun yanına yaz: /biraktim yarın ilk iş mobil görünümü kontrol et',
  cmdPanel: 'Bu projede en son nerede kaldığını gösteren paneli açar',
  cmdNote: 'Döndüğünde ilk göreceğin notu bu projeye bırakır',
  cmdNoteHint: '<döndüğünde neyi hatırlamak istersin?>',
  langButton: 'EN',
} as const

export type Words = { [K in keyof typeof TR]: (typeof TR)[K] extends (...args: infer A) => string ? (...args: A) => string : string }

const EN: Words = {
  title: 'Where I Left Off',
  heading: 'Where did I leave off?',
  scanning: 'Reading sessions and git…',
  localOnly: 'Everything is read on this computer and sent nowhere.',
  widgetLabel: 'WHERE I LEFT OFF',
  nothingYet: 'Nothing yet',
  changes: n => `${n} changes`,
  refresh: 'Refresh',
  reading: 'Reading…',
  readError: m => `Something went wrong while reading: ${m}`,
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
  briefMade: when => `made ${when}`,
  briefAgain: 'Brief again',
  briefHint: 'Reads your recent sessions, git state and notes together and writes a short status and your first steps.',
  briefButton: 'Ask Claude: where did I leave off?',
  briefFail: why => `Claude couldn't answer (${why}). Try again in a moment.`,
  briefError: m => `Couldn't get a briefing: ${m}`,
  autoTitle: 'AUTOMATIC MEMORY',
  on: '● On',
  off: '○ Off',
  autoOff: 'Off: new chats start without knowing where you left off.',
  autoGiven: '✓ Claude was told where you left off in this chat.',
  autoWaiting: 'When you open a new chat in this project, Claude is told where you left off, automatically.',
  autoSaved: (when, n) => `Memory saved ${when} · ${n} sessions`,
  toastOn: 'Automatic memory on: new chats start knowing where you left off.',
  toastOff: 'Automatic memory off.',
  leaving: 'BEFORE YOU STOP',
  notePlaceholder: 'What should you remember next time?',
  save: 'Save',
  noteSaved: "Note saved. It's the first thing you'll see when you come back.",
  gapTitle: 'Uncommitted work is piling up',
  gapText: (commitAgo, workAgo, days) =>
    `Last commit ${commitAgo}, last work with Claude ${workAgo}. ${days} days of work are not in git yet.`,
  dirty: n => `● ${n} uncommitted files`,
  clean: '● Working tree clean',
  moreFiles: n => `  and ${n} more`,
  recentCommits: 'RECENT COMMITS',
  worktrees: n => `WORKTREES · ${n}`,
  mainFolder: 'main folder',
  changesShort: n => `${n} chg.`,
  cleanShort: 'clean',
  twoWeeks: 'LAST TWO WEEKS',
  twoWeeksAlt: 'Days with Claude work and days with a commit, over the last 14 days',
  daysAgo14: '14 days ago',
  today: 'today',
  workstreams: 'WORKSTREAMS',
  sessionsN: n => `${n} ${n === 1 ? 'session' : 'sessions'}`,
  earlier: 'EARLIER SESSIONS',
  footer: (n, time) => `${n} sessions read · updated ${time} · Everything stays on this computer.`,
  paneOpened: 'Where I Left Off panel opened.',
  noteHow: 'Write your note after the command: /leave-note check the mobile layout first thing tomorrow',
  cmdPanel: 'Opens the panel showing where you left off in this project',
  cmdNote: 'Leaves a note for yourself, shown first when you come back to this project',
  cmdNoteHint: '<what should you remember next time?>',
  langButton: 'TR',
}

export const WORDS: Record<Lang, Words> = { tr: TR, en: EN }
