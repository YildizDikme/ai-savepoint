import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'

import type { Snapshot } from '../types'

import { ago, checkTranslation, translationRequest, wordsFor, writtenLang } from './i18n'
import { baseName, encodeProject, judgeWork, normPath, parseTail, toKey, touchScriptWindows, workFolders } from './scan'
import type { Touched } from './scan'
import { mergeSessions } from './store'
import { memoryNote, workstreams } from './text'

const NOW = Date.parse('2026-11-28T09:00:00Z')
const DAY = 86_400_000

const SNAP: Snapshot = {
  key: '/Users/me/my-app',
  cwd: '/Users/me/my-app',
  name: 'my-app',
  loadedAt: NOW,
  git: {
    root: '/Users/me/my-app',
    branch: 'test-normal',
    changes: 8,
    changedFiles: ['apps/desktop/src/main/settings.ts', 'apps/desktop/src/renderer/screens/Settings.tsx'],
    commits: [{ hash: '785273e', at: NOW - 14 * DAY, subject: 'Depo adresi güncellendi' }],
    worktrees: [
      { name: 'my-app', path: '/Users/me/my-app', branch: 'test-normal', changes: 8, lastCommitAt: NOW - 14 * DAY, isMain: true, isHere: true },
      { name: 'ses-senkron', path: '/Users/me/my-app/.claude/worktrees/ses-senkron', branch: 'fix/ses', changes: 3, lastCommitAt: NOW - 2 * DAY, isMain: false, isHere: false },
    ],
    commitDays: ['2026-11-14'],
  },
  sessions: [
    {
      id: 'a',
      title: 'Windows ses kaydı',
      lastAt: NOW - 3 * DAY,
      branch: 'test-normal',
      worktree: null,
      lastPrompt: 'uzun kayıtta ses kayıyor mu bak',
      recap: 'Windows mikrofonu düzeldi. Uzun kayıt testi henüz yapılmadı.',
      lastReply: null,
      openSteps: [{ text: '20 dakikalık kayıtta senkronu ölç', isActive: true }],
      insideWork: true,
    },
    {
      id: 'b',
      title: 'Ayarlar ekranı çevirisi',
      lastAt: NOW - 5 * DAY,
      branch: 'test-normal',
      worktree: 'ses-senkron',
      lastPrompt: null,
      recap: 'Ayarlar ekranı beş dile çevrildi.',
      lastReply: null,
      openSteps: [],
      insideWork: false,
    },
  ],
  sessionDays: ['2026-11-20', '2026-11-25'],
  notes: [{ text: 'Yarın ilk iş 20 dakikalık kayıtta sese bak', at: NOW - 3 * DAY, branch: 'test-normal' }],
  scanned: 2,
  memorySavedAt: NOW - 5 * 60_000,
  memoryCount: 2,
  error: null,
}

const PANE = {
  plugin: 'where-i-left-off',
  component: 'Pane',
  requestId: 'where-i-left-off',
  props: {
    title: 'Where I Left Off',
    isFocused: false,
    bodyColumns: 48,
    placement: 'dock',
    scroll: { offset: 0, bodyRows: 40 },
    view: {},
  },
} as const

test('a transcript tail gives its title, recap, last prompt and open steps', async () => {
  const rows = [
    '{"type":"user","uuid":"u0","timestamp":"2026-11-19T08:00:00.000Z","gitBranch":"main","message":{"role":"user","content":"önce"}}',
    '{"type":"custom-title","customTitle":"Windows ses kaydı","sessionId":"s"}',
    '{"type":"last-prompt","lastPrompt":"@\\"/Users/me/Downloads/kayit.mov\\" uzun kayıtta ses kayıyor mu bak","sessionId":"s"}',
    '{"parentUuid":"u0","isSidechain":false,"message":{"role":"assistant","content":[{"type":"tool_use","id":"t1","name":"mcp__ccd_turn__wrap_up","input":{"recap":"Mikrofon düzeldi."}}]},"type":"assistant","uuid":"a1","timestamp":"2026-11-20T08:00:00.000Z","gitBranch":"test-normal"}',
    '{"parentUuid":"a1","isSidechain":false,"message":{"role":"assistant","content":[{"type":"tool_use","id":"t2","name":"mcp__ccd_turn__update_plan","input":{"items":[{"content":"Kaydı başlat","status":"completed"},{"content":"Senkronu ölç","status":"in_progress"}]}}]},"type":"assistant","uuid":"a2","timestamp":"2026-11-20T09:00:00.000Z","gitBranch":"test-normal"}',
    '{"type":"queue-operation","operation":"enqueue","timestamp":"2026-11-27T10:00:00.000Z","content":"sonra"}',
  ]
  const tail = parseTail(rows.join('\n'), true)

  expect(tail.title).toBe('Windows ses kaydı')
  expect(tail.recap).toBe('Mikrofon düzeldi.')
  expect(tail.lastPrompt).toBe('[kayit.mov] uzun kayıtta ses kayıyor mu bak')
  expect(tail.branch).toBe('test-normal')
  expect(tail.lastAt).toBe(Date.parse('2026-11-20T09:00:00.000Z'))
  // The plan came after the recap, so its unfinished step is still open.
  expect(tail.openSteps).toEqual([{ text: 'Senkronu ölç', isActive: true }])
  // A queued prompt is no work: its day is not counted.
  expect(tail.days.includes('2026-11-27')).toBe(false)
})

test('the pane shows the note, the last session, the gap and resumes, on every surface', async ($, on) => {
  let filled = ''
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } }
      : e.key === 'loading'
        ? { value: { value: false, version: 1 } }
        : e.key === 'lang'
          ? { value: { value: 'tr', version: 1 } }
          : { value: { value: undefined, version: 0 } },
  )
  on('prompt.fill', (_, e) => {
    filled = e.text
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })

  for (const surface of ['desktop', 'terminal'] as const) {
    const ui = await $.ui.mount({ ...PANE, surface })

    expect(await ui.find({ type: 'Text', text: /Yarın ilk iş/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /^Windows ses kaydı$/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Senkronu ölç|senkronu ölç/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /Aradaki 11 günün işi/ })).toBeDefined()
    expect(await ui.find({ type: 'Text', text: /8 dosya commitlenmemiş/ })).toBeDefined()

    await ui.press({ key: 'resume' })
    expect(filled).toContain('Kaldığımız yerden devam edelim.')
    expect(filled).toContain('20 dakikalık kayıtta senkronu ölç')
    await ui.unmount()
  }
})

test('as a widget the pane is a glance', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } }
      : { value: { value: undefined, version: 0 } },
  )

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop', props: { ...PANE.props, placement: 'widget' } })

  expect((await ui.find({ type: 'Text', text: /Yarın ilk iş/ }))?.text).toBe('Yarın ilk iş 20 dakikalık kayıtta sese bak')
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  await ui.unmount()
})

test('before the first scan the pane says it is reading, in English by default', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })

  expect(await ui.find({ type: 'Text', text: /Everything is read on this computer/ })).toBeDefined()
  await ui.unmount()
})

test('the first prompt of a new conversation carries where you left off, once, unless memory is off', async ($, on) => {
  let isOff = false
  let turns = 0
  const seen: (readonly string[] | undefined)[] = []
  on('clock.now', () => ({ value: NOW }))
  on('session.turns', () => ({ value: turns }))
  on('session.cwd', () => ({ value: '/Users/me/my-app' }))
  on('store.get', (_, e) => ({ value: e.key === 'autoMemory' && isOff ? false : undefined }))
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } }
      : { value: { value: undefined, version: 0 } },
  )
  on('prompt.submit', (_, e) => {
    seen.push(e.context)
    return { text: e.text, context: e.context }
  })

  isOff = true
  await $.prompt.submit({ text: 'selam', wait: false, origin: { kind: 'composer' } })
  expect(seen[0]?.some(c => c.includes('Where the user left off')) ?? false).toBe(false)

  isOff = false
  await $.prompt.submit({ text: 'nerede kalmıştık?', wait: false, origin: { kind: 'composer' } })
  const note = seen[1]?.find(c => c.includes('Where the user left off'))
  expect(note).toContain('Last working session: "Windows ses kaydı"')
  expect(note).toContain('Yarın ilk iş 20 dakikalık kayıtta sese bak')
  expect(note).toContain('8 uncommitted files')
  expect(note).toContain('3 days ago')
  expect(note).toContain('Lines of work here')

  turns = 1
  await $.prompt.submit({ text: 'devam', wait: false, origin: { kind: 'composer' } })
  expect(seen[2]?.some(c => c.includes('Where the user left off')) ?? false).toBe(false)
})

test('the note picks the session that worked here, and says nothing for an empty project', async () => {
  const chatty = { ...SNAP.sessions[1]!, id: 'c', title: 'Slack kontrolü', lastAt: NOW - DAY, insideWork: false }
  const note = memoryNote({ ...SNAP, sessions: [chatty, ...SNAP.sessions] }, NOW)
  expect(note).toContain('Last working session: "Windows ses kaydı"')
  expect(memoryNote({ ...SNAP, sessions: [], notes: [] }, NOW)).toBe(null)
})

test('only going into a folder counts as working there', async () => {
  const home = '/Users/y'
  expect(workFolders('du -sh ~/proje/a ~/Library/Caches', home)).toEqual([])
  expect(workFolders('cd ~/proje/a && npm test', home)).toEqual(['/Users/y/proje/a'])
  expect(workFolders('git -C /Users/y/proje/b log -1', home)).toEqual(['/Users/y/proje/b'])

  const root = '/Users/y/proje/a'
  const elsewhere: Touched = { size: 1, edits: [['/Users/y/proje/b/x.ts', 4]], cmds: [['/Users/y/proje/b', 3]] }
  const here: Touched = { size: 1, edits: [['/Users/y/proje/a/x.ts', 1]], cmds: [['/Users/y/proje/b', 3]] }
  expect(judgeWork(elsewhere, root, home).away).toBe('/Users/y/proje/b')
  const v = judgeWork(here, root, home)
  expect(v.away).toBe(null)
  expect(v.insideEdits).toBe(1)
})

test('in English the pane speaks English, lists the workstreams and shows the saved memory', async ($, on) => {
  let filled = ''
  on('clock.now', () => ({ value: NOW }))
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } }
      : e.key === 'lang'
        ? { value: { value: 'en', version: 1 } }
        : { value: { value: undefined, version: 0 } },
  )
  on('prompt.fill', (_, e) => {
    filled = e.text
    return { isFilled: true, text: e.text, cursor: e.text.length }
  })

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'UNFINISHED STEPS' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'WORKSTREAMS' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: 'worktree ses-senkron' })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /Memory saved 5 minutes ago · 2 sessions/ })).toBeDefined()
  expect(await ui.find({ type: 'Text', text: /11 days of work are not in git yet/ })).toBeDefined()
  await ui.press({ key: 'resume' })
  expect(filled).toContain("Let's pick up where we left off.")
  await ui.unmount()
})

test('workstreams come from what the sessions recorded, newest first', async () => {
  const streams = workstreams(SNAP.sessions)
  expect(streams.map(s => s.label)).toEqual(['test-normal', 'worktree ses-senkron'])
})

test('saved memory keeps sessions whose transcripts are gone; the live card wins; hidden ones go', async () => {
  const live = [{ ...SNAP.sessions[0]!, recap: 'yeni özet' }]
  const saved = [{ ...SNAP.sessions[0]!, recap: 'eski özet' }, { ...SNAP.sessions[1]!, id: 'old', lastAt: NOW - 40 * DAY }, SNAP.sessions[1]!]
  const merged = mergeSessions(live, saved, new Set(['b']))
  expect(merged.map(c => c.id)).toEqual(['a', 'old'])
  expect(merged[0]?.recap).toBe('yeni özet')
})

test('a chat still in its spare folder gets no note, and a snapshot read for another folder is not used', async ($, on) => {
  let cwd = '/Users/me/.claude/spares/spare-AB12'
  const seen: (readonly string[] | undefined)[] = []
  on('clock.now', () => ({ value: NOW }))
  on('session.turns', () => ({ value: 0 }))
  on('session.cwd', () => ({ value: cwd }))
  on('session.id', () => ({ value: 'now' }))
  on('store.get', () => ({ value: undefined }))
  on('process.run', () => ({ value: { exitCode: 1, stdout: '', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('fs.list', () => ({ value: [] }))
  on('fs.read', () => {
    throw new Error('missing')
  })
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: { ...SNAP, cwd: '/Users/me/other' } }, version: 1 } }
      : { value: { value: undefined, version: 0 } },
  )
  on('prompt.submit', (_, e) => {
    seen.push(e.context)
    return { text: e.text, context: e.context }
  })

  await $.prompt.submit({ text: 'nerede kalmıştık?', wait: false, origin: { kind: 'composer' } })
  expect(seen[0]?.some(c => c.includes('Where the user left off')) ?? false).toBe(false)

  cwd = '/Users/me/my-app'
  await $.prompt.submit({ text: 'nerede kalmıştık?', wait: false, origin: { kind: 'composer' } })
  // The stored snapshot was read for /Users/me/other: it is not passed off as this folder's.
  expect(seen[1]?.some(c => c.includes('Project: my-app (/Users/me/my-app)')) ?? false).toBe(false)
})

test('a chat that only asked something is left out of the other sessions and the workstreams', async () => {
  const asked = {
    ...SNAP.sessions[0]!, id: 'q', title: 'Nerede kalmıştık?', lastAt: NOW - 60_000, branch: 'test-normal', worktree: null,
    recap: null, lastReply: 'Dosyalara bakmadan…', openSteps: [], insideWork: false, lastPrompt: 'nerede kalmıştık?',
  }
  const note = memoryNote({ ...SNAP, sessions: [asked, ...SNAP.sessions] }, NOW) ?? ''
  expect(note).toContain('Last working session: "Windows ses kaydı"')
  expect(note.includes('"Nerede kalmıştık?"')).toBe(false)
  expect(workstreams([asked, ...SNAP.sessions]).find(w => w.label === 'test-normal')?.last.title).toBe('Windows ses kaydı')
})

test('the panel can tell Turkish from English in what the person writes', async () => {
  expect(writtenLang('Dosyalara bakmadan söyle: nerede kalmıştık?')).toBe('tr')
  expect(writtenLang('tamam şimdi devam et')).toBe('tr')
  expect(writtenLang('where did we leave off?')).toBe('en')
  expect(writtenLang('Fix the login bug and run the tests')).toBe('en')
  expect(writtenLang('ok')).toBe(null)
  expect(writtenLang('npm run build')).toBe(null)
})

test('any language: a translation fills in, keeps plurals, and falls back to English key by key', async () => {
  const es = checkTranslation({
    openSteps: 'PASOS SIN TERMINAR',
    sessionsN: { one: '{n} sesión', other: '{n} sesiones' },
    dirty: '● {count} archivos', // wrong placeholder: falls back to English
    resume: 42, // not text: falls back to English
  })
  const w = wordsFor('es', es)
  expect(w.t('openSteps')).toBe('PASOS SIN TERMINAR')
  expect(w.t('sessionsN', { n: 1 })).toBe('1 sesión')
  expect(w.t('sessionsN', { n: 3 })).toBe('3 sesiones')
  expect(w.t('dirty', { n: 2 })).toBe('● 2 uncommitted files')
  expect(w.t('resume')).toBe('Continue')
  // Turkish and English need no translation.
  expect(wordsFor('tr-TR').t('resume')).toBe('Devam et')
  expect(wordsFor('en-GB').t('sessionsN', { n: 1 })).toBe('1 session')
  // The request names the language and the plural forms it needs.
  const ru = translationRequest('ru')
  expect(ru.prompt).toContain('Russian (ru)')
  expect(ru.prompt).toContain('one, few, many, other')
})

test('times are written by the system in each language', async () => {
  expect(ago(NOW - 3 * DAY, NOW, 'es')).toBe('hace 3 días')
  expect(ago(NOW - 3 * DAY, NOW, 'tr')).toBe('3 gün önce')
  expect(ago(NOW - DAY, NOW, 'fr')).toBe('hier')
  expect(ago(NOW - 30_000, NOW, 'de')).toBe('jetzt')
})

test('the written language is told apart for many languages', async () => {
  expect(writtenLang('¿Dónde nos quedamos con el proyecto?')).toBe('es')
  expect(writtenLang('Où en est-on avec le projet, et pourquoi le test échoue ?')).toBe('fr')
  expect(writtenLang('Wo waren wir stehen geblieben und warum ist das nicht fertig?')).toBe('de')
  expect(writtenLang('前回どこまで進めましたか？')).toBe('ja')
  expect(writtenLang('Где мы остановились в прошлый раз?')).toBe('ru')
})

test('in Spanish the pane shows Claude’s translation and English for what it lacks', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  on('session.cwd', () => ({ value: '/Users/me/my-app' }))
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } }
      : e.key === 'lang'
        ? { value: { value: 'es', version: 1 } }
        : e.key === 'translated'
          ? { value: { value: { shape: 'i18n-1', value: { lang: 'es', table: { openSteps: 'PASOS SIN TERMINAR', resume: 'Continuar' } } }, version: 1 } }
          : { value: { value: undefined, version: 0 } },
  )
  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  expect(await ui.find({ type: 'Text', text: 'PASOS SIN TERMINAR' })).toBeDefined()
  expect((await ui.find({ type: 'Button', key: 'resume' }))?.props?.label).toBe('Continuar')
  expect(await ui.find({ type: 'Text', text: 'WORKSTREAMS' })).toBeDefined()
  expect((await ui.find({ type: 'Button', key: 'lang' }))?.props?.label).toBe('🌐 Español')
  await ui.unmount()
})

test('picking a language without hand-written words has Claude translate the panel once and saves it', async ($, on) => {
  const writes: string[] = []
  const sets: { key: string; value: unknown }[] = []
  let asked = ''
  const clock = mock.clock(on, { now: NOW })
  on('session.cwd', () => ({ value: '/Users/me/my-app' }))
  on('session.model', () => ({ value: 'claude-test' }))
  on('process.run', () => ({ value: { exitCode: 0, stdout: '/Users/me', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('fs.read', () => {
    throw new Error('missing')
  })
  on('fs.write', (_, e) => {
    writes.push(e.path)
    return { value: undefined }
  })
  on('model.complete', (_, e) => {
    asked = e.prompt
    return { value: { isAnswered: true as const, text: '```json\n{"openSteps":"PASOS SIN TERMINAR","resume":"Continuar"}\n```', usage: { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } }
  })
  on('state.set', (_, e) => {
    sets.push({ key: e.key, value: e.value })
    return { value: { isSet: true as const, version: 2 } }
  })
  on('state.get', (_, e) =>
    e.key === 'snapshot'
      ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } }
      : e.key === 'picking'
        ? { value: { value: true, version: 1 } }
        : { value: { value: undefined, version: 0 } },
  )

  const ui = await $.ui.mount({ ...PANE, surface: 'desktop' })
  await ui.press({ key: 'lang-es' })
  await clock.settle()
  expect(asked).toContain('Spanish (es)')
  expect(writes).toContain('/Users/me/.nerede-kaldim/i18n/panel-es.json')
  const saved = sets.find(s => s.key === 'translated')?.value as { value?: { lang?: string; table?: Record<string, unknown> } } | undefined
  expect(saved?.value?.lang).toBe('es')
  expect(saved?.value?.table?.openSteps).toBe('PASOS SIN TERMINAR')
  await ui.unmount()
})

/** The engine beneath the plugin for /nerede-kaldim, with or without the desktop app installed. */
function appWorld(on: Parameters<Parameters<typeof test>[1]>[1], installed: boolean) {
  const seen = { writes: [] as { path: string; text: string }[], script: '', paneOpened: false }
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.open', () => {
    seen.paneOpened = true
    return { value: { isPlaced: true } }
  })
  on('clock.now', () => ({ value: NOW }))
  on('session.cwd', () => ({ value: '/Users/me/my-app' }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('state.get', (_, e) => (e.key === 'snapshot' ? { value: { value: { shape: 'snapshot-4', value: SNAP }, version: 1 } } : { value: { value: undefined, version: 0 } }))
  on('state.set', () => ({ value: { isSet: true as const, version: 2 } }))
  on('fs.read', () => {
    throw new Error('missing')
  })
  on('fs.write', (_, e) => {
    seen.writes.push({ path: e.path, text: e.text })
    return { value: undefined }
  })
  on('process.run', (_, e) => {
    const isOpen = e.argv[0] === '/bin/sh' && /Claude Apps/.test(String(e.argv[2]))
    if (isOpen) seen.script = String(e.argv[2])
    return { value: { exitCode: isOpen && !installed ? 1 : 0, stdout: '/Users/me', stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  return seen
}

test('/nerede-kaldim opens the desktop app at this project', async ($, on) => {
  const seen = appWorld(on, true)
  const out = await $.command.run({ command: 'nerede-kaldim', args: '' })
  const req = seen.writes.find(w => w.path === '/Users/me/.nerede-kaldim/ac.json')
  expect(req && JSON.parse(req.text)).toEqual({ key: '/Users/me/my-app', at: NOW })
  expect(seen.script).toContain('Nerede Kaldım')
  expect(seen.script).toContain('open "$a"')
  expect(out.text).toContain('my-app')
  expect(seen.paneOpened).toBe(false)
})

test('/nerede-kaldim opens the panel when the desktop app is not installed', async ($, on) => {
  const seen = appWorld(on, false)
  await $.command.run({ command: 'nerede-kaldim', args: '' })
  expect(seen.writes.some(w => w.path === '/Users/me/.nerede-kaldim/ac.json')).toBe(true)
  expect(seen.paneOpened).toBe(true)
})

// ---------------------------------------------------------------- Windows

test('on Windows every path takes the desktop app’s one form, and a macOS path is left as it is', async () => {
  expect(normPath(String.raw`C:\Users\x\proj`)).toBe('C:/Users/x/proj')
  expect(normPath('c:\\Users\\x\\proj\\')).toBe('C:/Users/x/proj')
  expect(normPath(String.raw`C:\Users\x\proj\..\other\.\src`)).toBe('C:/Users/x/other/src')
  expect(normPath('C:/Users/x/proj/')).toBe('C:/Users/x/proj')
  expect(normPath('C:\\')).toBe('C:/')
  expect(normPath(String.raw`\\server\share\proj`)).toBe('//server/share/proj')
  // A Git Bash path, only on Windows.
  expect(toKey('/c/Users/x/proj', true)).toBe('C:/Users/x/proj')
  expect(toKey('/c/Users/x/proj', false)).toBe('/c/Users/x/proj')
  expect(toKey('/tmp/x', true)).toBe('/tmp/x')
  // macOS paths do not change, odd ones included.
  for (const p of ['/Users/me/my-app', '/Users/me/my-app/', '/Users/me/a\\b', '/Users/me/../x', '/Volumes/C:/x']) expect(normPath(p)).toBe(p)
  // Claude Code's project folder and the memory file's name are the same in either form.
  expect(encodeProject(String.raw`C:\Users\x\proj`)).toBe('C--Users-x-proj')
  expect(encodeProject(normPath(String.raw`C:\Users\x\proj`))).toBe('C--Users-x-proj')
  expect(baseName('C:\\Users\\x\\proj\\')).toBe('proj')
  expect(baseName('/Users/me/my-app')).toBe('my-app')
})

test('on Windows a mentioned file reads as its name alone', async () => {
  const rows = [
    String.raw`{"type":"last-prompt","lastPrompt":"@\"C:\\Users\\me\\Downloads\\kayit 1.mov\" ve @C:\\Users\\me\\notlar.txt bak","sessionId":"s"}`,
    '{"type":"user","uuid":"u0","timestamp":"2026-11-19T08:00:00.000Z","gitBranch":"main","message":{"role":"user","content":"önce"}}',
  ]
  expect(parseTail(rows.join('\n'), true).lastPrompt).toBe('[kayit 1.mov] ve [notlar.txt] bak')
})

test('on Windows the folders a session worked in are read from Windows paths', async () => {
  const home = 'C:/Users/y'
  // As the transcript's JSON holds a command: backslashes doubled, quotes escaped.
  expect(workFolders(String.raw`cd C:\\Users\\y\\proje\\a && npm test`, home)).toEqual(['C:/Users/y/proje/a'])
  expect(workFolders(String.raw`cd \"C:\\Users\\y\\My Projects\\c\" && npm test`, home)).toEqual(['C:/Users/y/My Projects/c'])
  expect(workFolders('cd /c/Users/y/proje/b && git status', home)).toEqual(['C:/Users/y/proje/b'])
  expect(workFolders('cd ~/proje/a; ls', home)).toEqual(['C:/Users/y/proje/a'])
  expect(workFolders('git -C C:/Users/y/proje/b log -1', home)).toEqual(['C:/Users/y/proje/b'])
  expect(workFolders(String.raw`Set-Location -Path 'D:\\code\\x'; npm test`, home)).toEqual(['D:/code/x'])
  expect(workFolders(String.raw`cd /d C:\\Users\\nina\\proje`, home)).toEqual(['C:/Users/nina/proje'])
  expect(workFolders('du -sh ~/proje/a ~/AppData/Local/Temp', home)).toEqual([])

  const root = 'C:/Users/y/proje/a'
  const elsewhere: Touched = { size: 1, edits: [['C:/Users/y/proje/b/x.ts', 4]], cmds: [['C:/Users/y/proje/b', 3]] }
  expect(judgeWork(elsewhere, root, home).away).toBe('C:/Users/y/proje/b')
  // Letter case does not count on Windows, and AppData is bookkeeping.
  const here: Touched = {
    size: 1,
    edits: [['c:/users/y/proje/a/x.ts', 1], ['C:/Users/y/AppData/Local/Temp/t.txt', 9]],
    cmds: [['C:/Users/y/proje/b', 3]],
  }
  const v = judgeWork(here, root, home)
  expect(v.away).toBe(null)
  expect(v.insideEdits).toBe(1)
})

test('the Windows touch script is one line with no double quote, and finds what the sh one finds', async () => {
  const script = touchScriptWindows(['C:/Users/me/.claude/projects/C--Users-me-a/s.jsonl', "C:/Users/O'Neil/x.jsonl"])
  expect(script.includes('"')).toBe(false)
  expect(script.includes('\n')).toBe(false)
  expect(script).toContain("@('C:/Users/me/.claude/projects/C--Users-me-a/s.jsonl','C:/Users/O''Neil/x.jsonl')")
  // The pattern it hands .NET reads the same in JavaScript.
  const pattern = /\[regex\]'([^']+)'/.exec(script)?.[1] ?? ''
  const text = [
    String.raw`{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Edit","input":{"replace_all":false,"file_path":"C:\\Users\\me\\a\\x.ts","old_string":"a"}}]}}`,
    String.raw`{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Bash","input":{"command":"cd \"C:\\Users\\me\\My a\" && npm test","description":"t"}}]}}`,
    String.raw`{"type":"assistant","message":{"content":[{"type":"tool_use","name":"Read","input":{"file_path":"C:\\Users\\me\\b\\y.ts"}}]}}`,
  ].join('\n')
  const lines = [...text.matchAll(new RegExp(pattern, 'g'))].map(m => (m[1] !== undefined ? `E ${m[1]}` : `B ${m[2]}`))
  expect(lines).toEqual([String.raw`E C:\\Users\\me\\a\\x.ts`, String.raw`B cd \"C:\\Users\\me\\My a\" && npm test`])
  expect(workFolders(lines[1]!.slice(2), 'C:/Users/me')).toEqual(['C:/Users/me/My a'])
})

/**
 * A Windows computer beneath the plugin: Claude Code in C:\Users\me, the chat in
 * C:\Users\me\my-app. The kit runs on this computer, where C:/… is no absolute
 * path and reaches a hook under the working directory: `win` takes that off.
 */
function windowsWorld(on: On) {
  const win = (p: string) => p.slice(Math.max(0, p.indexOf('C:/')))
  const seen = { writes: new Map<string, string>(), runs: [] as { argv: readonly string[]; cwd?: string }[], listed: [] as string[], paneOpened: false }
  mock.env(on, { USERPROFILE: String.raw`C:\Users\me` })
  on('session.info', () => ({ value: { platform: 'windows' as const, transcriptPath: String.raw`C:\Users\me\.claude\projects\C--Users-me-my-app\now.jsonl` } }))
  on('session.cwd', () => ({ value: String.raw`C:\Users\me\my-app` }))
  on('session.id', () => ({ value: 'now' }))
  on('session.turns', () => ({ value: 0 }))
  on('store.get', () => ({ value: undefined }))
  on('store.set', () => ({ value: undefined }))
  on('command.register', () => ({ value: { command: 'x' } }))
  on('ui.open', () => {
    seen.paneOpened = true
    return { value: { isPlaced: true } }
  })
  on('process.run', (_, e) => {
    seen.runs.push({ argv: e.argv, cwd: e.init?.cwd === undefined ? undefined : win(e.init.cwd) })
    const isPs = e.argv[0] === 'powershell'
    // What Windows PowerShell answers for the file its script names: an edit and a cd, as the JSON holds them.
    const named = /@\('([^']+)'\)/.exec(String(e.argv.at(-1)))?.[1] ?? ''
    const stdout = isPs
      ? [`@@F ${named}`, String.raw`E C:\\Users\\me\\my-app\\src\\kayit.ts`, String.raw`B cd C:\\Users\\me\\my-app && npm test`, ''].join('\r\n')
      : ''
    return { value: { exitCode: isPs ? 0 : 128, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false } }
  })
  const old = [
    '{"type":"custom-title","customTitle":"Windows ses kaydı","sessionId":"old"}',
    '{"parentUuid":null,"isSidechain":false,"message":{"role":"assistant","content":[{"type":"tool_use","id":"t1","name":"mcp__ccd_turn__wrap_up","input":{"recap":"Mikrofon düzeldi."}}]},"type":"assistant","uuid":"a1","timestamp":"2026-11-25T08:00:00.000Z","gitBranch":"HEAD"}',
  ].join('\n')
  const dir = (name: string) => ({ name, kind: 'dir' as const, size: 0, mtimeMs: 0, isLink: false })
  const file = (name: string, size: number) => ({ name, kind: 'file' as const, size, mtimeMs: NOW - DAY, isLink: false })
  on('fs.list', (_, e) => {
    const path = win(e.path)
    seen.listed.push(path)
    if (path === 'C:/Users/me/.claude/projects') return { value: [dir('c--Users-me-my-app'), dir('C--Users-me-other')] }
    if (path === 'C:/Users/me/.claude/projects/c--Users-me-my-app') return { value: [file('old.jsonl', old.length), file('now.jsonl', 10)] }
    return { value: [] }
  })
  on('fs.read', (_, e) => {
    if (win(e.path) === 'C:/Users/me/.claude/projects/c--Users-me-my-app/old.jsonl') return { value: old }
    throw new Error('missing')
  })
  on('fs.write', (_, e) => {
    seen.writes.set(win(e.path), e.text)
    return { value: undefined }
  })
  return seen
}

test('on Windows the memory is read from Claude Code’s folders and kept under the desktop app’s key', async ($, on) => {
  mock.clock(on, { now: NOW })
  const seen = windowsWorld(on)
  const context: (readonly string[] | undefined)[] = []
  on('prompt.submit', (_, e) => {
    context.push(e.context)
    return { text: e.text, context: e.context }
  })

  await $.prompt.submit({ text: 'nerede kalmıştık?', wait: false, origin: { kind: 'composer' } })

  const note = context[0]?.find(c => c.includes('Where the user left off')) ?? ''
  expect(note).toContain('Project: my-app (C:/Users/me/my-app)')
  expect(note).toContain('Last working session: "Windows ses kaydı"')
  expect(note).toContain('Mikrofon düzeldi.')
  // Nothing went to sh, which Windows does not have; git ran in the chat's folder.
  expect(seen.runs.some(r => r.argv[0] === 'sh' || r.argv[0] === '/bin/sh')).toBe(false)
  expect(seen.runs.find(r => r.argv[0] === 'git')?.cwd).toBe('C:/Users/me/my-app')
  expect(seen.listed).toContain('C:/Users/me/.claude/projects')
  const ps = seen.runs.find(r => r.argv[0] === 'powershell')
  expect(String(ps?.argv.at(-1))).toContain("'C:/Users/me/.claude/projects/c--Users-me-my-app/old.jsonl'")

  // The memory file keeps its name; its key is the desktop app's form; the session worked here.
  const memory = JSON.parse(seen.writes.get('C:/Users/me/.nerede-kaldim/memory/C--Users-me-my-app.json') ?? '{}') as { key?: string; sessions?: { id: string; insideWork: boolean }[] }
  expect(memory.key).toBe('C:/Users/me/my-app')
  expect(memory.sessions?.map(c => [c.id, c.insideWork])).toEqual([['old', true]])
  // What it touched is kept by the transcript's path in the same form.
  const touched = JSON.parse(seen.writes.get('C:/Users/me/.nerede-kaldim/mod-touched.json') ?? '{}') as Record<string, Touched>
  expect(touched['C:/Users/me/.claude/projects/c--Users-me-my-app/old.jsonl']).toEqual({
    size: expect.any(Number),
    edits: [['C:/Users/me/my-app/src/kayit.ts', 1]],
    cmds: [['C:/Users/me/my-app', 1]],
  })
  expect([...seen.writes.keys()].every(p => p.startsWith('C:/Users/me/.nerede-kaldim/'))).toBe(true)
})

test('/nerede-kaldim on Windows writes the project for the app and opens the panel', async ($, on) => {
  on('clock.now', () => ({ value: NOW }))
  const seen = windowsWorld(on)
  const out = await $.command.run({ command: 'nerede-kaldim', args: '', origin: { kind: 'composer' }, presentation: { isFullscreen: false, columns: 80 } })
  expect(JSON.parse(seen.writes.get('C:/Users/me/.nerede-kaldim/ac.json') ?? '{}')).toEqual({ key: 'C:/Users/me/my-app', at: NOW })
  expect(seen.runs.some(r => r.argv[0] === '/bin/sh')).toBe(false)
  expect(seen.paneOpened).toBe(true)
  expect(out.text).toContain('Start menu')
})
