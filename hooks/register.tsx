// Where I Left Off (repo: ai-savepoint): memory for Claude Code. Every new chat in a project starts
// knowing where you left off there, read from your own earlier sessions and git
// on this computer, and a side panel shows the same at a glance. After each of
// Claude's turns the running chat is saved to the project's memory, so it
// outlives Claude Code's cleanup of old transcripts.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Brief, Note, Snapshot } from '../types'

import {
  ago,
  BUILT_IN,
  baseOf,
  checkTranslation,
  cleanTag,
  clockTime,
  type Lang,
  languageName,
  OFFERED,
  parseJson,
  systemLang,
  translationRequest,
  wordsFor,
  type Words,
  writtenLang,
} from './i18n'
import { baseName, configDir, homeDir, onWindows, readGit, readSessionFile, readSessions, toKey } from './scan'
import { changeProject, mergeSessions, readMemory, readProject, saveBrief, saveSession, writeMemory } from './store'
import {
  activitySvg,
  briefPrompt,
  briefSystem,
  commitGapDays,
  memoryNote,
  pickLast,
  resumePrompt,
  workstreams,
} from './text'

type Engine = EngineInterface

const PANE = 'where-i-left-off'

const snapshot = atom({ plugin: 'where-i-left-off', key: 'snapshot' } as const, null, { shape: 'snapshot-4' })
const loading = atom({ plugin: 'where-i-left-off', key: 'loading' } as const, false)
const brief = atom({ plugin: 'where-i-left-off', key: 'brief' } as const, null, { shape: 'brief-1' })
const autoMemory = atom({ plugin: 'where-i-left-off', key: 'autoMemory' } as const, true)
const injected = atom({ plugin: 'where-i-left-off', key: 'injected' } as const, false)
const language = atom({ plugin: 'where-i-left-off', key: 'lang' } as const, 'en')
/** The language picked on the panel, or '' to follow the person's writing and the computer. */
const langChoice = atom({ plugin: 'where-i-left-off', key: 'langChoice' } as const, '')
/** Claude's translation of the panel, for a language without hand-written words. */
const translated = atom({ plugin: 'where-i-left-off', key: 'translated' } as const, null, { shape: 'i18n-1' })
const translating = atom({ plugin: 'where-i-left-off', key: 'translating' } as const, false)
const picking = atom({ plugin: 'where-i-left-off', key: 'picking' } as const, false)
const AUTO_KEY = 'autoMemory'
const LANG_KEY = 'lang'
const LANG_GUESS_KEY = 'langGuess'
const isLang = (v: unknown): v is Lang => typeof v === 'string' && /^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(v)

/** One translation per language variant worth telling apart. */
function cacheKey(tag: Lang): string {
  const base = baseOf(tag)
  if (base === 'zh') return /Hant|-TW|-HK|-MO/.test(tag) ? 'zh-Hant' : 'zh-Hans'
  if (base === 'pt') return /-BR/.test(tag) ? 'pt-BR' : 'pt'
  return base
}

async function words($: Engine): Promise<Words> {
  const [lang, tr] = await Promise.all([read($, language), read($, translated)])
  return wordsFor(lang, tr && tr.lang === cacheKey(lang) ? tr.table : null)
}

// ---------------------------------------------------------------- loading

let running: Promise<void> | null = null
let lastGitAt = 0
let lastSaveAt = 0
let home = ''
/** The folder the last load started for, so a failed load is not retried on every redraw. */
let triedCwd = ''

/**
 * The desktop app starts each new chat in a spare folder (~/.claude/spares/…)
 * and moves it into the project when the first message is sent. A spare
 * folder is no project: nothing is read or saved for it.
 */
const isSpare = (cwd: string): boolean => /\/\.claude\/spares\//.test(`${cwd}/`)

async function getHome($: Engine): Promise<string> {
  if (home === '') home = await homeDir($).catch(() => '')
  return home
}

/**
 * The folder this chat is in, in the mod's one path form: on Windows
 * C:/Users/x/proj, as the project's key in ~/.nerede-kaldim/ and the desktop app
 * have it; elsewhere exactly as Claude Code gives it.
 */
async function sessionCwd($: Engine): Promise<string> {
  const [cwd, isWin] = await Promise.all([$.session.cwd(), onWindows($)])
  return toKey(cwd, isWin)
}

/** Reads sessions, saved memory, git and notes; a second call while one runs waits for that one. */
function load($: Engine): Promise<void> {
  running ??= loadOnce($).finally(() => {
    running = null
  })
  return running
}

async function loadOnce($: Engine): Promise<void> {
  await update($, loading, () => true)
  const now = await $.clock.now()
  try {
    const cwd = await sessionCwd($)
    triedCwd = cwd
    if (isSpare(cwd)) return
    const [dir, sessionId, repo, h] = await Promise.all([
      configDir($),
      $.session.id().catch(() => null),
      readGit($, cwd),
      getHome($),
    ])
    const key = repo?.mainRoot ?? cwd
    const [scan, project, kept] = await Promise.all([
      readSessions($, dir, key, sessionId),
      h ? readProject($, h, key) : Promise.resolve({ notes: [], excluded: new Set<string>(), brief: null }),
      h ? readMemory($, h, key) : Promise.resolve(null),
    ])
    // A saved session the live scan judged again and dropped (it worked elsewhere) stays dropped.
    const dropped = new Set(scan.seen.filter(id => !scan.sessions.some(c => c.id === id)))
    const saved = (kept?.sessions ?? []).filter(c => !dropped.has(c.id))
    const all = mergeSessions(scan.sessions, saved, project.excluded)
    let memorySavedAt = kept?.savedAt ?? null
    if (h && all.length > 0) {
      await writeMemory($, h, { version: 1, key, name: baseName(key), savedAt: now, sessions: all }).catch(() => {})
      memorySavedAt = now
    }
    const next: Snapshot = {
      key,
      cwd,
      name: baseName(key),
      loadedAt: now,
      git: repo?.info ?? null,
      sessions: all.filter(c => c.id !== sessionId),
      sessionDays: scan.days,
      notes: project.notes,
      scanned: scan.scanned,
      memorySavedAt,
      memoryCount: all.length,
      error: null,
    }
    await update($, snapshot, () => next)
    const fromFile: Brief | null = project.brief ? { key, status: 'done', text: project.brief.text, at: project.brief.at } : null
    await update($, brief, current => (current?.key === key && current.status !== 'error' ? current : fromFile))
    lastGitAt = now
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    await update($, snapshot, current =>
      current ? { ...current, error: message } : {
        key: '', cwd: '', name: '', loadedAt: now, git: null, sessions: [], sessionDays: [], notes: [], scanned: 0,
        memorySavedAt: null, memoryCount: 0, error: message,
      },
    )
  } finally {
    await update($, loading, () => false)
  }
}

/** The snapshot, if it was read for the folder this chat is in now. */
async function currentSnapshot($: Engine): Promise<Snapshot | null> {
  const [have, cwd] = await Promise.all([read($, snapshot), sessionCwd($)])
  return have && !have.error && have.cwd === cwd ? have : null
}

/**
 * The snapshot for the folder this chat is in now, loading it if needed (also
 * when the chat moved since the last read), waiting at most `waitMs`.
 */
async function snapshotSoon($: Engine, waitMs: number): Promise<Snapshot | null> {
  const deadline = (await $.clock.now()) + waitMs
  // Twice: a load already running may have started for the folder the chat left.
  for (let round = 0; round < 2; round++) {
    const have = await currentSnapshot($)
    if (have) return have
    const left = deadline - (await $.clock.now())
    if (left <= 0) break
    const stop = new AbortController()
    await Promise.race([load($), $.clock.sleep(left, { signal: stop.signal }).catch(() => {})])
    stop.abort()
  }
  return currentSnapshot($)
}

/** When the live read is slow, the saved memory answers instead: no transcript is opened. */
async function savedSnapshot($: Engine, now: number): Promise<Snapshot | null> {
  const h = await getHome($)
  if (!h) return null
  const cwd = await sessionCwd($)
  if (isSpare(cwd)) return null
  const repo = await readGit($, cwd).catch(() => null)
  const key = repo?.mainRoot ?? cwd
  const [kept, project, sessionId] = await Promise.all([readMemory($, h, key), readProject($, h, key), $.session.id().catch(() => null)])
  if (!kept) return null
  return {
    key, cwd, name: baseName(key), loadedAt: now, git: repo?.info ?? null,
    sessions: kept.sessions.filter(c => c.id !== sessionId && !project.excluded.has(c.id)),
    sessionDays: [], notes: project.notes, scanned: 0, memorySavedAt: kept.savedAt, memoryCount: kept.sessions.length, error: null,
  }
}

/** Saves the running chat to the project's memory, at most every 20 seconds. */
async function saveThisChat($: Engine): Promise<void> {
  const now = await $.clock.now()
  if (now - lastSaveAt < 20_000) return
  lastSaveAt = now
  // Read again first when the chat has moved (out of a spare folder, into another project).
  if (!(await currentSnapshot($))) await load($)
  const current = await currentSnapshot($)
  const h = await getHome($)
  if (!current || current.key === '' || !h) return
  const { transcriptPath } = await $.session.info()
  if (!transcriptPath) return
  const card = await readSessionFile($, transcriptPath, current.key, h).catch(() => null)
  if (!card) return
  const m = await saveSession($, h, current.key, current.name, card, now)
  await update($, snapshot, s => (s && s.key === current.key ? { ...s, memorySavedAt: m.savedAt, memoryCount: m.sessions.length } : s))
}

async function setAutoMemory($: Engine, isOn: boolean): Promise<void> {
  await $.store.set(AUTO_KEY, isOn)
  await update($, autoMemory, () => isOn)
  const w = await words($)
  $.ui.toast(isOn ? w.t('toastOn') : w.t('toastOff'))
}

let deviceLang: Lang = 'en'
let lastSeen: Lang | null = null
const failed = new Set<string>()

/** Picks the panel's language: a tag, or null for automatic (the person's writing, else the computer's). */
async function setLanguage($: Engine, choice: Lang | null): Promise<void> {
  await $.store.set(LANG_KEY, choice ?? '')
  await update($, langChoice, () => choice ?? '')
  await update($, picking, () => false)
  const guessed = await $.store.get(LANG_GUESS_KEY).catch(() => undefined)
  await useLanguage($, choice ?? (isLang(guessed) ? guessed : deviceLang))
}

async function useLanguage($: Engine, lang: Lang): Promise<void> {
  await update($, language, () => lang)
  void $.clock.after(0, () => void ensureTranslation($, lang).catch(() => {}))
}

/**
 * Makes sure the panel has words in `lang`: hand-written ones, else a saved
 * translation, else Claude translates the English words once and they are saved
 * in ~/.nerede-kaldim/i18n/. Until then, and if that fails, the panel is in English.
 */
async function ensureTranslation($: Engine, lang: Lang): Promise<void> {
  const key = cacheKey(lang)
  if (BUILT_IN[baseOf(lang)] || failed.has(key)) return
  if ((await read($, translated))?.lang === key || (await read($, translating))) return
  const h = await getHome($)
  const path = h ? `${h}/.nerede-kaldim/i18n/panel-${key}.json` : ''
  if (path) {
    try {
      const saved = parseJson(await $.fs.read(path)) as { table?: unknown } | null
      const table = checkTranslation(saved?.table)
      if (Object.keys(table).length > 0) {
        await update($, translated, () => ({ lang: key, table }))
        return
      }
    } catch {}
  }
  await update($, translating, () => true)
  try {
    const req = translationRequest(key)
    const result = await $.model.complete({
      model: await $.session.model(),
      system: req.system,
      prompt: req.prompt,
      maxTokens: 8000,
      effort: 'low',
      timeoutMs: 180_000,
    })
    const table = result.isAnswered ? checkTranslation(parseJson(result.text)) : {}
    if (Object.keys(table).length === 0) {
      failed.add(key)
      return
    }
    if (path) await $.fs.write(path, JSON.stringify({ version: 1, lang: key, table }, null, 1)).catch(() => {})
    await update($, translated, () => ({ lang: key, table }))
  } catch {
    failed.add(key)
  } finally {
    await update($, translating, () => false)
  }
}

/** Runs a load outside the dispatch that asked for it, so no hook waits on it. */
const kick = ($: Engine) => void $.clock.after(0, () => void load($))

async function refreshGit($: Engine): Promise<void> {
  const current = await read($, snapshot)
  if (!current?.git) return
  const repo = await readGit($, await sessionCwd($))
  if (!repo) return
  await update($, snapshot, s => (s && s.key === repo.mainRoot ? { ...s, git: repo.info } : s))
}

async function saveNote($: Engine, text: string): Promise<boolean> {
  const clean = text.trim()
  const h = await getHome($)
  if (clean === '' || !h) return false
  const current = await read($, snapshot)
  const key = current?.key || (await sessionCwd($))
  const note: Note = { text: clean.slice(0, 600), at: await $.clock.now(), branch: current?.git?.branch ?? null }
  let notes: Note[] = []
  await changeProject($, h, key, entry => {
    notes = [note, ...(Array.isArray(entry.notes) ? (entry.notes as Note[]) : [])].slice(0, 20)
    entry.notes = notes
  })
  await update($, snapshot, s => (s ? { ...s, notes } : s))
  return true
}

async function dropNote($: Engine, at: number): Promise<void> {
  const current = await read($, snapshot)
  const h = await getHome($)
  if (!current || !h) return
  let notes: Note[] = []
  await changeProject($, h, current.key, entry => {
    notes = (Array.isArray(entry.notes) ? (entry.notes as Note[]) : []).filter(n => n.at !== at)
    entry.notes = notes
  })
  await update($, snapshot, s => (s ? { ...s, notes } : s))
}

async function makeBrief($: Engine): Promise<void> {
  const current = await read($, snapshot)
  if (!current || current.key === '') return
  const lang = await read($, language)
  const w = await words($)
  const startedAt = await $.clock.now()
  await update($, brief, () => ({ key: current.key, status: 'loading', text: '', at: startedAt }))
  let answer: Brief
  try {
    const model = await $.session.model()
    const result = await $.model.complete({
      model,
      system: briefSystem(lang),
      prompt: briefPrompt(current, startedAt),
      maxTokens: 800,
      effort: 'low',
      timeoutMs: 120_000,
    })
    answer = result.isAnswered
      ? { key: current.key, status: 'done', text: result.text.trim(), at: await $.clock.now() }
      : { key: current.key, status: 'error', text: w.t('briefFail', { why: result.reason }), at: startedAt }
  } catch (error) {
    answer = { key: current.key, status: 'error', text: w.t('briefError', { m: error instanceof Error ? error.message : String(error) }), at: startedAt }
  }
  await update($, brief, () => answer)
  const h = await getHome($)
  if (answer.status === 'done' && h) await saveBrief($, h, current.key, answer, lang).catch(() => {})
}

async function openPane($: Engine, focus = false): Promise<void> {
  await $.ui.open({ id: PANE, title: (await words($)).t('title'), ...(focus ? { focus: true } : {}) })
}

/**
 * Without a language picked on the panel, it follows the language the person
 * writes in (a Mac set to English whose owner writes Spanish gets a Spanish
 * panel), and remembers it for the next chat. One pasted message in another
 * language does not flip it: the new language has to come twice in a row.
 */
async function followWriting($: Engine, text: string): Promise<void> {
  if (isLang(await $.store.get(LANG_KEY))) return
  const seen = writtenLang(text)
  if (!seen) return
  const current = await read($, language)
  if (baseOf(seen) === baseOf(current)) {
    lastSeen = null
    return
  }
  const guessed = await $.store.get(LANG_GUESS_KEY).catch(() => undefined)
  const isFirst = !isLang(guessed) && baseOf(current) === baseOf(deviceLang)
  if (!isFirst && lastSeen !== seen) {
    lastSeen = seen
    return
  }
  lastSeen = null
  await $.store.set(LANG_GUESS_KEY, seen)
  await useLanguage($, seen)
}

/** The "where you left off" note for this chat's first message, or null (later messages, memory off, nothing known). */
async function firstChatNote($: Engine): Promise<string | null> {
  if (await read($, injected)) return null
  if ((await $.store.get(AUTO_KEY)) === false) return null
  if ((await $.session.turns()) > 0) return null
  const now = await $.clock.now()
  const live = await snapshotSoon($, 8000)
  const snap = live && !live.error ? live : await savedSnapshot($, now).catch(() => null)
  const text = snap ? memoryNote(snap, now) : null
  if (text) await update($, injected, () => true)
  return text
}

/** A language's own name, capitalised: "Español", "Türkçe", "日本語". */
function nativeName(tag: Lang): string {
  const name = languageName(tag, tag)
  return upper(name.slice(0, 1), tag) + name.slice(1)
}

function upper(text: string, lang: Lang): string {
  try {
    return text.toLocaleUpperCase(lang)
  } catch {
    return text.toUpperCase()
  }
}

/** The device's language, the one in use and the offered ones, once each. */
function languageOptions(current: Lang): Lang[] {
  const seen = new Set<string>()
  return [deviceLang, current, ...OFFERED].filter(tag => {
    const k = cacheKey(tag)
    if (seen.has(k)) return false
    seen.add(k)
    return true
  })
}

/**
 * Opens the Nerede Kaldım desktop app (an installed Claude artifact app) at this
 * project: the project's folder goes into ~/.nerede-kaldim/ac.json, which the app
 * reads when it opens or comes to the front. Apps are found in Claude Apps by name
 * and opened by their path, so an old copy in the Trash is never the one opened.
 * On macOS the installed app is an .app bundle in Claude Apps that OPEN_APP starts; on
 * Windows the mod has no way to start it yet, so the panel opens, and the app goes to
 * this project (ac.json) as soon as the person opens it.
 */
const APP_NAMES = ['Nerede Kaldım', 'Where I Left Off', 'Kaldığım Yer']
const OPEN_APP = `for d in "$HOME/Applications/Claude Apps" "/Applications/Claude Apps"; do
  for a in "$d"/*.app; do
    [ -d "$a" ] || continue
    n=$(/usr/libexec/PlistBuddy -c 'Print :CFBundleName' "$a/Contents/Info.plist" 2>/dev/null)
    for want in ${APP_NAMES.map(n => `'${n}'`).join(' ')}; do
      if [ "$n" = "$want" ]; then open "$a" && exit 0; fi
    done
  done
done
exit 1`

async function openAppCommand($: Engine) {
  const w = await words($)
  const h = await getHome($)
  const current = await read($, snapshot)
  const key = current?.key || (await sessionCwd($))
  if (h && key) {
    await $.fs.write(`${h}/.nerede-kaldim/ac.json`, JSON.stringify({ key, at: await $.clock.now() })).catch(() => {})
  }
  const isWin = await onWindows($)
  // OPEN_APP looks for the macOS .app bundle; on Linux there is none to find.
  const isLinux = !isWin && (await $.session.info().then(i => i.platform === 'linux' || i.platform === 'wsl', () => false))
  const r = isWin || isLinux ? null : await $.process.run(['/bin/sh', '-c', OPEN_APP], { timeoutMs: 15_000 }).catch(() => null)
  if (r && r.exitCode === 0) return { text: w.t('appOpened', { name: baseName(key || '') }), isTextDisplayOnly: true as const }
  await openPane($, true)
  kick($)
  return { text: w.t(isWin ? 'appMacOnly' : isLinux ? 'appLinux' : 'appMissing'), isTextDisplayOnly: true as const }
}

async function openCommand($: Engine) {
  await openPane($, true)
  kick($)
  return { text: (await words($)).t('paneOpened'), isTextDisplayOnly: true as const }
}

async function noteCommand($: Engine, e: { args: string }) {
  const w = await words($)
  if (!(await saveNote($, e.args))) {
    await openPane($, true)
    return { text: w.t('noteHow'), isTextDisplayOnly: true as const }
  }
  void openPane($)
  return { text: w.t('noteSaved'), isTextDisplayOnly: true as const }
}

// ---------------------------------------------------------------- hooks

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'nerede-kaldim', description: wordsFor('tr').t('cmdApp') })
    await $.command.register({ name: 'biraktim', description: wordsFor('tr').t('cmdNote'), argumentHint: wordsFor('tr').t('cmdNoteHint') })
    await $.command.register({ name: 'where-was-i', description: wordsFor('en').t('cmdPanel') })
    await $.command.register({ name: 'leave-note', description: wordsFor('en').t('cmdNote'), argumentHint: wordsFor('en').t('cmdNoteHint') })

    // The panel's language: the one picked on the panel, else the language the
    // person wrote in last time, else the computer's. Any language: those
    // without hand-written words are translated by Claude once.
    const [storedAuto, storedLang, guessed] = await Promise.all([
      $.store.get(AUTO_KEY).catch(() => undefined),
      $.store.get(LANG_KEY).catch(() => undefined),
      $.store.get(LANG_GUESS_KEY).catch(() => undefined),
    ])
    await update($, autoMemory, () => storedAuto !== false)
    await update($, langChoice, () => (isLang(storedLang) ? storedLang : ''))
    const known = isLang(storedLang) ? storedLang : isLang(guessed) ? guessed : null
    if (known) await useLanguage($, known)
    void $.clock.after(0, async () => {
      deviceLang = await systemLang($)
      if (!known) await useLanguage($, deviceLang)
    })
    if (e.isInteractive) void openPane($)
    kick($)

    return next(e)
  })

  // Automatic memory: the first message of a new conversation carries where you
  // left off in this project, so Claude starts already knowing it. It rides as
  // context beside the prompt (the model reads it, the screen does not show it).
  on('prompt.submit', async ($, e, next) => {
    if (e.command || e.isMeta) return next(e)
    void followWriting($, e.text).catch(() => {})
    const text = await firstChatNote($).catch(() => null)
    if (!text) return next(e)
    return next({ ...e, context: [...(e.context ?? []), text] })
  })

  on('command.run', { command: 'nerede-kaldim' }, openAppCommand)
  on('command.run', { command: 'where-was-i' }, openCommand)
  on('command.run', { command: 'biraktim' }, noteCommand)
  on('command.run', { command: 'leave-note' }, noteCommand)

  // After each turn: keep git fresh and save this chat to the project's memory.
  on('turn.complete', async ($, e, next) => {
    const result = await next(e)
    const now = await $.clock.now()
    if (now - lastGitAt > 15_000) {
      lastGitAt = now
      void $.clock.after(0, () => void refreshGit($))
    }
    void $.clock.after(0, () => void saveThisChat($).catch(() => {}))
    return result
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const ui = $.ui.resolve(e)
    const { Box, Text, Button, Input, Progress, Markdown } = ui
    const Svg = 'Svg' in ui ? ui.Svg : null

    const [snap, isBusy, briefing, now, isAuto, wasGiven, lang, tr, isTranslating, isPicking, choice] = await Promise.all([
      read($, snapshot),
      read($, loading),
      read($, brief),
      $.clock.now(),
      read($, autoMemory),
      read($, injected),
      read($, language),
      read($, translated),
      read($, translating),
      read($, picking),
      read($, langChoice),
    ])
    const w = wordsFor(lang, tr && tr.lang === cacheKey(lang) ? tr.table : null)
    const when = (ms: number) => ago(ms, now, lang)

    // The chat moved (out of the spare folder it started in): read the new folder.
    const cwd = await sessionCwd($).catch(() => '')
    if (cwd !== '' && !isBusy && !isSpare(cwd) && cwd !== triedCwd && snap?.cwd !== cwd) kick($)

    // ------------------------------------------------ first load
    if (!snap) {
      return (
        <Box flexDirection="column" gap="md" padding="sm">
          <Text size="heading" weight="semibold">{w.t('heading')}</Text>
          <Progress label={w.t('scanning')} />
          <Text size="footnote" dimColor>{w.t('localOnly')}</Text>
        </Box>
      )
    }

    const last = pickLast(snap.sessions)
    const note = snap.notes[0]
    const gap = commitGapDays(snap)
    const git = snap.git

    // ------------------------------------------------ widget: a glance
    if (e.props.placement === 'widget') {
      return (
        <Box flexDirection="column" gap="xs" padding="xs">
          <Text size="caption" color="claude" weight="semibold">{w.t('widgetLabel')}</Text>
          <Text weight="semibold" maxLines={2}>{note ? note.text : last ? last.title : w.t('nothingYet')}</Text>
          <Text size="caption" dimColor>
            {[last ? when(last.lastAt) : null, git && git.changes > 0 ? w.t('changes', { n: git.changes }) : null].filter(Boolean).join(' · ')}
          </Text>
        </Box>
      )
    }

    const where = [git?.branch, last?.worktree ? `worktree ${last.worktree}` : null].filter(Boolean).join(' · ')
    const streams = workstreams(snap.sessions)

    return (
      <Box flexDirection="column" gap="lg" paddingX="sm" paddingY="sm">
        {/* ------------------------------------------ header */}
        <Box flexDirection="column" gap="xs">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
            <Text size="heading" weight="semibold">{w.t('heading')}</Text>
            <Box flexDirection="row" gap="sm" alignItems="center">
              <Button key="lang" plain dimColor label={`🌐 ${nativeName(lang)}`} onPress={() => update($, picking, v => !v)} />
              <Button key="refresh" plain dimColor label={isBusy ? w.t('reading') : w.t('refresh')} onPress={() => kick($)} />
            </Box>
          </Box>
          <Text size="footnote" dimColor mono wrap="truncate-middle">
            {[snap.name, git?.branch].filter(Boolean).join(' · ') || snap.key}
          </Text>
          {isTranslating && <Progress label={w.t('translating')} />}
        </Box>

        {/* ------------------------------------------ language picker */}
        {isPicking && (
          <Box flexDirection="column" gap="sm" borderStyle="round" borderColor="subtle" paddingX="md" paddingY="sm">
            <Text size="caption" dimColor weight="semibold">{w.t('language')}</Text>
            <Box flexDirection="column" gap="xs">
              <Button key="lang-auto" plain dimColor={choice !== ''} label={`${choice === '' ? '●' : '○'} ${w.t('langAuto')}`} onPress={() => setLanguage($, null)} />
              <Text size="caption" dimColor>{w.t('langAutoHint')}</Text>
            </Box>
            <Box flexDirection="row" flexWrap="wrap" gap="sm">
              {languageOptions(lang).map(tag => (
                <Button key={`lang-${tag}`} plain dimColor={baseOf(tag) !== baseOf(lang)} label={nativeName(tag)} onPress={() => setLanguage($, tag)} />
              ))}
            </Box>
            <Input
              key="lang-other"
              placeholder={w.t('langOther')}
              submitLabel="OK"
              onSubmit={value => {
                const tag = cleanTag(value)
                if (value.trim() !== '' && (tag !== 'en' || /^en\b/i.test(value.trim()))) void setLanguage($, tag)
              }}
            />
          </Box>
        )}

        {snap.error !== null && <Text size="footnote" color="error">{w.t('readError', { m: snap.error })}</Text>}

        {/* ------------------------------------------ your note */}
        {note && (
          <Box flexDirection="column" gap="xs" borderStyle="round" borderColor="warning" paddingX="md" paddingY="sm">
            <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
              <Text size="caption" weight="semibold" color="warning">{w.t('yourNote')}</Text>
              <Button key="drop-note" plain dimColor label={w.t('delete')} onPress={() => dropNote($, note.at)} />
            </Box>
            <Text>{note.text}</Text>
            <Text size="caption" dimColor>{[when(note.at), note.branch].filter(Boolean).join(' · ')}</Text>
          </Box>
        )}

        {/* ------------------------------------------ where you left off */}
        {last ? (
          <Box flexDirection="column" gap="sm" borderStyle="round" borderColor="claude" paddingX="md" paddingY="md">
            <Text size="caption" weight="semibold" color="claude">{`${w.t('lastSession')} · ${upper(when(last.lastAt), lang)}`}</Text>
            <Text size="body" weight="semibold">{last.title}</Text>
            {last.recap ? (
              <Text size="footnote">{last.recap}</Text>
            ) : last.lastReply ? (
              <Text size="footnote" maxLines={5}>{last.lastReply}</Text>
            ) : null}
            {last.lastPrompt && (
              <Box flexDirection="column" gap="xs">
                <Text size="caption" dimColor weight="semibold">{w.t('lastRequest')}</Text>
                <Text size="footnote" dimColor italic maxLines={3}>{`“${last.lastPrompt}”`}</Text>
              </Box>
            )}
            {last.openSteps.length > 0 && (
              <Box flexDirection="column" gap="xs">
                <Text size="caption" dimColor weight="semibold">{w.t('openSteps')}</Text>
                {last.openSteps.map(step => (
                  <Text size="footnote" color={step.isActive ? 'claude' : undefined}>{`${step.isActive ? '◐' : '○'}  ${step.text}`}</Text>
                ))}
              </Box>
            )}
            {where !== '' && <Text size="caption" dimColor mono>{where}</Text>}
            <Box flexDirection="row" gap="sm" flexWrap="wrap">
              <Button key="resume" variant="primary" label={w.t('resume')} onPress={() => $.prompt.fill({ text: resumePrompt(snap, w), mode: 'replace' })} />
            </Box>
          </Box>
        ) : (
          <Box flexDirection="column" gap="xs" borderStyle="round" borderColor="subtle" paddingX="md" paddingY="md">
            <Text weight="semibold">{w.t('noSession')}</Text>
            <Text size="footnote" dimColor>{w.t('noSessionHint')}</Text>
          </Box>
        )}

        {/* ------------------------------------------ Claude's briefing */}
        <Box flexDirection="column" gap="sm">
          <Text size="caption" dimColor weight="semibold">{w.t('briefTitle')}</Text>
          {briefing?.status === 'loading' ? (
            <Progress label={w.t('briefLoading')} />
          ) : briefing?.status === 'done' ? (
            <Box flexDirection="column" gap="xs">
              <Markdown key="brief" text={briefing.text} />
              <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
                <Text size="caption" dimColor>{w.t('briefMade', { when: when(briefing.at) })}</Text>
                <Button key="brief-again" plain dimColor label={w.t('briefAgain')} onPress={() => void $.clock.after(0, () => void makeBrief($))} />
              </Box>
            </Box>
          ) : (
            <Box flexDirection="column" gap="xs">
              {briefing?.status === 'error' && <Text size="footnote" color="error">{briefing.text}</Text>}
              <Text size="footnote" dimColor>{w.t('briefHint')}</Text>
              <Button key="brief" variant="primary" label={w.t('briefButton')} onPress={() => void $.clock.after(0, () => void makeBrief($))} />
            </Box>
          )}
        </Box>

        {/* ------------------------------------------ automatic memory */}
        <Box flexDirection="column" gap="xs">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
            <Text size="caption" dimColor weight="semibold">{w.t('autoTitle')}</Text>
            <Button key="auto-memory" plain dimColor={!isAuto} label={isAuto ? w.t('on') : w.t('off')} onPress={() => setAutoMemory($, !isAuto)} />
          </Box>
          <Text size="footnote" dimColor={!(isAuto && wasGiven)} color={isAuto && wasGiven ? 'success' : undefined}>
            {!isAuto ? w.t('autoOff') : wasGiven ? w.t('autoGiven') : w.t('autoWaiting')}
          </Text>
          {snap.memorySavedAt !== null && (
            <Text size="caption" dimColor>{w.t('autoSaved', { when: when(snap.memorySavedAt), n: snap.memoryCount })}</Text>
          )}
        </Box>

        {/* ------------------------------------------ leave a note */}
        <Box flexDirection="column" gap="xs">
          <Text size="caption" dimColor weight="semibold">{w.t('leaving')}</Text>
          <Input
            key="note"
            placeholder={w.t('notePlaceholder')}
            submitLabel={w.t('save')}
            onSubmit={async value => {
              if (await saveNote($, value)) $.ui.toast(w.t('noteSaved'))
            }}
          />
        </Box>

        {/* ------------------------------------------ workstreams */}
        {streams.length > 1 && (
          <Box flexDirection="column" gap="sm">
            <Text size="caption" dimColor weight="semibold">{w.t('workstreams')}</Text>
            {streams.slice(0, 5).map(s => (
              <Box flexDirection="column" gap="xs">
                <Box flexDirection="row" justifyContent="space-between" gap="sm">
                  <Text size="footnote" weight="medium" mono wrap="truncate-end">{s.label}</Text>
                  <Text size="caption" dimColor tabular>{`${w.t('sessionsN', { n: s.count })} · ${when(s.last.lastAt)}`}</Text>
                </Box>
                <Text size="caption" dimColor maxLines={1}>{s.last.title}</Text>
              </Box>
            ))}
          </Box>
        )}

        {/* ------------------------------------------ git */}
        {git && (
          <Box flexDirection="column" gap="sm">
            <Text size="caption" dimColor weight="semibold">GIT</Text>
            {gap > 0 && (
              <Box flexDirection="column" gap="xs" borderStyle="round" borderColor="warning" paddingX="md" paddingY="sm">
                <Text size="footnote" weight="semibold" color="warning">{w.t('gapTitle')}</Text>
                <Text size="footnote">{w.t('gapText', { commitAgo: when(git.commits[0]?.at ?? 0), workAgo: when(last?.lastAt ?? 0), n: gap })}</Text>
              </Box>
            )}
            <Text size="footnote" color={git.changes > 0 ? 'warning' : 'success'}>{git.changes > 0 ? w.t('dirty', { n: git.changes }) : w.t('clean')}</Text>
            {git.changedFiles.slice(0, 5).map(path => (
              <Text size="caption" dimColor mono wrap="truncate-start">{`  ${path}`}</Text>
            ))}
            {git.changes > 5 && <Text size="caption" dimColor>{w.t('moreFiles', { n: git.changes - 5 })}</Text>}

            {git.commits.length > 0 && (
              <Box flexDirection="column" gap="xs" marginTop="xs">
                <Text size="caption" dimColor weight="semibold">{w.t('recentCommits')}</Text>
                {git.commits.slice(0, 3).map(c => (
                  <Box flexDirection="row" justifyContent="space-between" gap="sm">
                    <Text size="footnote" wrap="truncate-end">{c.subject}</Text>
                    <Text size="caption" dimColor tabular>{when(c.at)}</Text>
                  </Box>
                ))}
              </Box>
            )}

            {git.worktrees.length > 1 && (
              <Box flexDirection="column" gap="xs" marginTop="xs">
                <Text size="caption" dimColor weight="semibold">{w.t('worktrees', { n: git.worktrees.length })}</Text>
                {[...git.worktrees]
                  .sort((a, b) => Number(b.isHere) - Number(a.isHere) || b.changes - a.changes)
                  .slice(0, 8)
                  .map(wt => (
                    <Box flexDirection="row" justifyContent="space-between" gap="sm">
                      <Text size="footnote" wrap="truncate-end" color={wt.isHere ? 'claude' : undefined}>
                        {`${wt.isMain ? w.t('mainFolder') : wt.name}${wt.branch ? `  ${wt.branch}` : ''}`}
                      </Text>
                      <Text size="caption" dimColor tabular>
                        {[wt.changes > 0 ? w.t('changesShort', { n: wt.changes }) : w.t('cleanShort'), wt.lastCommitAt ? when(wt.lastCommitAt) : null]
                          .filter(Boolean)
                          .join(' · ')}
                      </Text>
                    </Box>
                  ))}
              </Box>
            )}
          </Box>
        )}

        {/* ------------------------------------------ two weeks */}
        {Svg && (snap.sessionDays.length > 0 || (git?.commitDays.length ?? 0) > 0) && (
          <Box flexDirection="column" gap="xs">
            <Text size="caption" dimColor weight="semibold">{w.t('twoWeeks')}</Text>
            <Svg source={activitySvg(snap.sessionDays, git?.commitDays ?? [], now, w)} alt={w.t('twoWeeksAlt')} />
          </Box>
        )}

        {/* ------------------------------------------ earlier sessions */}
        {snap.sessions.length > 1 && (
          <Box flexDirection="column" gap="sm">
            <Text size="caption" dimColor weight="semibold">{w.t('earlier')}</Text>
            {snap.sessions.filter(c => c !== last).slice(0, 6).map(c => (
              <Box flexDirection="column" gap="xs">
                <Box flexDirection="row" justifyContent="space-between" gap="sm">
                  <Text size="footnote" weight="medium" wrap="truncate-end">{c.title}</Text>
                  <Text size="caption" dimColor tabular>{when(c.lastAt)}</Text>
                </Box>
                {(c.recap ?? c.lastPrompt) && <Text size="caption" dimColor maxLines={2}>{c.recap ?? `“${c.lastPrompt}”`}</Text>}
                {(c.worktree || c.branch) && (
                  <Text size="caption" dimColor mono>{[c.branch, c.worktree ? `worktree ${c.worktree}` : null].filter(Boolean).join(' · ')}</Text>
                )}
              </Box>
            ))}
          </Box>
        )}

        {/* ------------------------------------------ footer */}
        <Text size="caption" dimColor>{w.t('footer', { n: snap.scanned, time: clockTime(snap.loadedAt) })}</Text>
      </Box>
    )
  })
}
