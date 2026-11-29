import { expect, mock, test } from 'claude-code/testing'

import type { Snapshot } from '../types'

import { ago, checkTranslation, translationRequest, wordsFor, writtenLang } from './i18n'
import { judgeWork, parseTail, workFolders } from './scan'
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
