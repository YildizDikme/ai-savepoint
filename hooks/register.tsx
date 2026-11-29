// Where I Left Off (repo: claude-memory): memory for Claude Code. Every new chat in a project starts
// knowing where you left off there, read from your own earlier sessions and git
// on this computer, and a side panel shows the same at a glance. After each of
// Claude's turns the running chat is saved to the project's memory, so it
// outlives Claude Code's cleanup of old transcripts.
import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Brief, Note, Snapshot } from '../types'

import { ago, clockTime, type Lang, systemLang, WORDS, writtenLang } from './i18n'
import { baseName, configDir, homeDir, readGit, readSessionFile, readSessions } from './scan'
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
const AUTO_KEY = 'autoMemory'
const LANG_KEY = 'lang'
const LANG_GUESS_KEY = 'langGuess'
const isLang = (v: unknown): v is Lang => v === 'tr' || v === 'en'

async function words($: Engine) {
  return WORDS[await read($, language)]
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
    const cwd = await $.session.cwd()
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
  const [have, cwd] = await Promise.all([read($, snapshot), $.session.cwd()])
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
  const cwd = await $.session.cwd()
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
  $.ui.toast(isOn ? w.toastOn : w.toastOff)
}

async function setLanguage($: Engine, lang: Lang): Promise<void> {
  await $.store.set(LANG_KEY, lang)
  await update($, language, () => lang)
}

/** Runs a load outside the dispatch that asked for it, so no hook waits on it. */
const kick = ($: Engine) => void $.clock.after(0, () => void load($))

async function refreshGit($: Engine): Promise<void> {
  const current = await read($, snapshot)
  if (!current?.git) return
  const repo = await readGit($, await $.session.cwd())
  if (!repo) return
  await update($, snapshot, s => (s && s.key === repo.mainRoot ? { ...s, git: repo.info } : s))
}

async function saveNote($: Engine, text: string): Promise<boolean> {
  const clean = text.trim()
  const h = await getHome($)
  if (clean === '' || !h) return false
  const current = await read($, snapshot)
  const key = current?.key || (await $.session.cwd())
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
  const w = WORDS[lang]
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
      : { key: current.key, status: 'error', text: w.briefFail(result.reason), at: startedAt }
  } catch (error) {
    answer = { key: current.key, status: 'error', text: w.briefError(error instanceof Error ? error.message : String(error)), at: startedAt }
  }
  await update($, brief, () => answer)
  const h = await getHome($)
  if (answer.status === 'done' && h) await saveBrief($, h, current.key, answer, lang).catch(() => {})
}

async function openPane($: Engine, focus = false): Promise<void> {
  await $.ui.open({ id: PANE, title: (await words($)).title, ...(focus ? { focus: true } : {}) })
}

/**
 * Without a choice on the TR/EN button, the panel follows the language the
 * person writes in, and remembers it for the next chat. A Mac set to English
 * whose owner writes Turkish gets a Turkish panel.
 */
async function followWriting($: Engine, text: string): Promise<void> {
  if (isLang(await $.store.get(LANG_KEY))) return
  const lang = writtenLang(text)
  if (!lang) return
  await $.store.set(LANG_GUESS_KEY, lang)
  await update($, language, () => lang)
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

async function openCommand($: Engine) {
  await openPane($, true)
  kick($)
  return { text: (await words($)).paneOpened, isTextDisplayOnly: true as const }
}

async function noteCommand($: Engine, e: { args: string }) {
  const w = await words($)
  if (!(await saveNote($, e.args))) {
    await openPane($, true)
    return { text: w.noteHow, isTextDisplayOnly: true as const }
  }
  void openPane($)
  return { text: w.noteSaved, isTextDisplayOnly: true as const }
}

// ---------------------------------------------------------------- hooks

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'nerede-kaldim', description: WORDS.tr.cmdPanel })
    await $.command.register({ name: 'biraktim', description: WORDS.tr.cmdNote, argumentHint: WORDS.tr.cmdNoteHint })
    await $.command.register({ name: 'where-was-i', description: WORDS.en.cmdPanel })
    await $.command.register({ name: 'leave-note', description: WORDS.en.cmdNote, argumentHint: WORDS.en.cmdNoteHint })

    // The panel's language: the TR/EN button's choice, else the language the
    // person wrote in last time, else the computer's.
    const [storedAuto, storedLang, guessed] = await Promise.all([
      $.store.get(AUTO_KEY).catch(() => undefined),
      $.store.get(LANG_KEY).catch(() => undefined),
      $.store.get(LANG_GUESS_KEY).catch(() => undefined),
    ])
    await update($, autoMemory, () => storedAuto !== false)
    const known = isLang(storedLang) ? storedLang : isLang(guessed) ? guessed : null
    await update($, language, () => known ?? 'en')
    if (!known) {
      void $.clock.after(0, async () => {
        const lang = await systemLang($)
        await update($, language, () => lang)
      })
    }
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

  on('command.run', { command: 'nerede-kaldim' }, openCommand)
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

    const [snap, isBusy, briefing, now, isAuto, wasGiven, lang] = await Promise.all([
      read($, snapshot),
      read($, loading),
      read($, brief),
      $.clock.now(),
      read($, autoMemory),
      read($, injected),
      read($, language),
    ])
    const w = WORDS[lang]
    const when = (ms: number) => ago(ms, now, lang)

    // The chat moved (out of the spare folder it started in): read the new folder.
    const cwd = await $.session.cwd().catch(() => '')
    if (cwd !== '' && !isBusy && !isSpare(cwd) && cwd !== triedCwd && snap?.cwd !== cwd) kick($)

    // ------------------------------------------------ first load
    if (!snap) {
      return (
        <Box flexDirection="column" gap="md" padding="sm">
          <Text size="heading" weight="semibold">{w.heading}</Text>
          <Progress label={w.scanning} />
          <Text size="footnote" dimColor>{w.localOnly}</Text>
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
          <Text size="caption" color="claude" weight="semibold">{w.widgetLabel}</Text>
          <Text weight="semibold" maxLines={2}>{note ? note.text : last ? last.title : w.nothingYet}</Text>
          <Text size="caption" dimColor>
            {[last ? when(last.lastAt) : null, git && git.changes > 0 ? w.changes(git.changes) : null].filter(Boolean).join(' · ')}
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
            <Text size="heading" weight="semibold">{w.heading}</Text>
            <Box flexDirection="row" gap="sm" alignItems="center">
              <Button key="lang" plain dimColor label={w.langButton} onPress={() => setLanguage($, lang === 'tr' ? 'en' : 'tr')} />
              <Button key="refresh" plain dimColor label={isBusy ? w.reading : w.refresh} onPress={() => kick($)} />
            </Box>
          </Box>
          <Text size="footnote" dimColor mono wrap="truncate-middle">
            {[snap.name, git?.branch].filter(Boolean).join(' · ') || snap.key}
          </Text>
        </Box>

        {snap.error !== null && <Text size="footnote" color="error">{w.readError(snap.error)}</Text>}

        {/* ------------------------------------------ your note */}
        {note && (
          <Box flexDirection="column" gap="xs" borderStyle="round" borderColor="warning" paddingX="md" paddingY="sm">
            <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
              <Text size="caption" weight="semibold" color="warning">{w.yourNote}</Text>
              <Button key="drop-note" plain dimColor label={w.delete} onPress={() => dropNote($, note.at)} />
            </Box>
            <Text>{note.text}</Text>
            <Text size="caption" dimColor>{[when(note.at), note.branch].filter(Boolean).join(' · ')}</Text>
          </Box>
        )}

        {/* ------------------------------------------ where you left off */}
        {last ? (
          <Box flexDirection="column" gap="sm" borderStyle="round" borderColor="claude" paddingX="md" paddingY="md">
            <Text size="caption" weight="semibold" color="claude">{`${w.lastSession} · ${when(last.lastAt).toLocaleUpperCase(lang)}`}</Text>
            <Text size="body" weight="semibold">{last.title}</Text>
            {last.recap ? (
              <Text size="footnote">{last.recap}</Text>
            ) : last.lastReply ? (
              <Text size="footnote" maxLines={5}>{last.lastReply}</Text>
            ) : null}
            {last.lastPrompt && (
              <Box flexDirection="column" gap="xs">
                <Text size="caption" dimColor weight="semibold">{w.lastRequest}</Text>
                <Text size="footnote" dimColor italic maxLines={3}>{`“${last.lastPrompt}”`}</Text>
              </Box>
            )}
            {last.openSteps.length > 0 && (
              <Box flexDirection="column" gap="xs">
                <Text size="caption" dimColor weight="semibold">{w.openSteps}</Text>
                {last.openSteps.map(step => (
                  <Text size="footnote" color={step.isActive ? 'claude' : undefined}>{`${step.isActive ? '◐' : '○'}  ${step.text}`}</Text>
                ))}
              </Box>
            )}
            {where !== '' && <Text size="caption" dimColor mono>{where}</Text>}
            <Box flexDirection="row" gap="sm" flexWrap="wrap">
              <Button key="resume" variant="primary" label={w.resume} onPress={() => $.prompt.fill({ text: resumePrompt(snap, lang), mode: 'replace' })} />
            </Box>
          </Box>
        ) : (
          <Box flexDirection="column" gap="xs" borderStyle="round" borderColor="subtle" paddingX="md" paddingY="md">
            <Text weight="semibold">{w.noSession}</Text>
            <Text size="footnote" dimColor>{w.noSessionHint}</Text>
          </Box>
        )}

        {/* ------------------------------------------ Claude's briefing */}
        <Box flexDirection="column" gap="sm">
          <Text size="caption" dimColor weight="semibold">{w.briefTitle}</Text>
          {briefing?.status === 'loading' ? (
            <Progress label={w.briefLoading} />
          ) : briefing?.status === 'done' ? (
            <Box flexDirection="column" gap="xs">
              <Markdown key="brief" text={briefing.text} />
              <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
                <Text size="caption" dimColor>{w.briefMade(when(briefing.at))}</Text>
                <Button key="brief-again" plain dimColor label={w.briefAgain} onPress={() => void $.clock.after(0, () => void makeBrief($))} />
              </Box>
            </Box>
          ) : (
            <Box flexDirection="column" gap="xs">
              {briefing?.status === 'error' && <Text size="footnote" color="error">{briefing.text}</Text>}
              <Text size="footnote" dimColor>{w.briefHint}</Text>
              <Button key="brief" variant="primary" label={w.briefButton} onPress={() => void $.clock.after(0, () => void makeBrief($))} />
            </Box>
          )}
        </Box>

        {/* ------------------------------------------ automatic memory */}
        <Box flexDirection="column" gap="xs">
          <Box flexDirection="row" justifyContent="space-between" alignItems="center" gap="sm">
            <Text size="caption" dimColor weight="semibold">{w.autoTitle}</Text>
            <Button key="auto-memory" plain dimColor={!isAuto} label={isAuto ? w.on : w.off} onPress={() => setAutoMemory($, !isAuto)} />
          </Box>
          <Text size="footnote" dimColor={!(isAuto && wasGiven)} color={isAuto && wasGiven ? 'success' : undefined}>
            {!isAuto ? w.autoOff : wasGiven ? w.autoGiven : w.autoWaiting}
          </Text>
          {snap.memorySavedAt !== null && (
            <Text size="caption" dimColor>{w.autoSaved(when(snap.memorySavedAt), snap.memoryCount)}</Text>
          )}
        </Box>

        {/* ------------------------------------------ leave a note */}
        <Box flexDirection="column" gap="xs">
          <Text size="caption" dimColor weight="semibold">{w.leaving}</Text>
          <Input
            key="note"
            placeholder={w.notePlaceholder}
            submitLabel={w.save}
            onSubmit={async value => {
              if (await saveNote($, value)) $.ui.toast(w.noteSaved)
            }}
          />
        </Box>

        {/* ------------------------------------------ workstreams */}
        {streams.length > 1 && (
          <Box flexDirection="column" gap="sm">
            <Text size="caption" dimColor weight="semibold">{w.workstreams}</Text>
            {streams.slice(0, 5).map(s => (
              <Box flexDirection="column" gap="xs">
                <Box flexDirection="row" justifyContent="space-between" gap="sm">
                  <Text size="footnote" weight="medium" mono wrap="truncate-end">{s.label}</Text>
                  <Text size="caption" dimColor tabular>{`${w.sessionsN(s.count)} · ${when(s.last.lastAt)}`}</Text>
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
                <Text size="footnote" weight="semibold" color="warning">{w.gapTitle}</Text>
                <Text size="footnote">{w.gapText(when(git.commits[0]?.at ?? 0), when(last?.lastAt ?? 0), gap)}</Text>
              </Box>
            )}
            <Text size="footnote" color={git.changes > 0 ? 'warning' : 'success'}>{git.changes > 0 ? w.dirty(git.changes) : w.clean}</Text>
            {git.changedFiles.slice(0, 5).map(path => (
              <Text size="caption" dimColor mono wrap="truncate-start">{`  ${path}`}</Text>
            ))}
            {git.changes > 5 && <Text size="caption" dimColor>{w.moreFiles(git.changes - 5)}</Text>}

            {git.commits.length > 0 && (
              <Box flexDirection="column" gap="xs" marginTop="xs">
                <Text size="caption" dimColor weight="semibold">{w.recentCommits}</Text>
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
                <Text size="caption" dimColor weight="semibold">{w.worktrees(git.worktrees.length)}</Text>
                {[...git.worktrees]
                  .sort((a, b) => Number(b.isHere) - Number(a.isHere) || b.changes - a.changes)
                  .slice(0, 8)
                  .map(wt => (
                    <Box flexDirection="row" justifyContent="space-between" gap="sm">
                      <Text size="footnote" wrap="truncate-end" color={wt.isHere ? 'claude' : undefined}>
                        {`${wt.isMain ? w.mainFolder : wt.name}${wt.branch ? `  ${wt.branch}` : ''}`}
                      </Text>
                      <Text size="caption" dimColor tabular>
                        {[wt.changes > 0 ? w.changesShort(wt.changes) : w.cleanShort, wt.lastCommitAt ? when(wt.lastCommitAt) : null]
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
            <Text size="caption" dimColor weight="semibold">{w.twoWeeks}</Text>
            <Svg source={activitySvg(snap.sessionDays, git?.commitDays ?? [], now, lang)} alt={w.twoWeeksAlt} />
          </Box>
        )}

        {/* ------------------------------------------ earlier sessions */}
        {snap.sessions.length > 1 && (
          <Box flexDirection="column" gap="sm">
            <Text size="caption" dimColor weight="semibold">{w.earlier}</Text>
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
        <Text size="caption" dimColor>{w.footer(snap.scanned, clockTime(snap.loadedAt))}</Text>
      </Box>
    )
  })
}
