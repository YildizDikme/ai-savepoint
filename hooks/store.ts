// What Where I Left Off keeps on this computer, in ~/.nerede-kaldim/ (shared with
// the "Where I Left Off" desktop app, so both show the same thing):
//   notlar.json         notes, briefings and hidden sessions per project
//   memory/<project>.json  the saved memory: every session card seen for the
//                       project, kept after Claude Code deletes old transcripts
import type { EngineInterface } from 'claude-code'

import type { Brief, Note, SessionCard } from '../types'

import { encodeProject } from './scan'

type Engine = EngineInterface

// Every session card stays (each is about 1 KB), so months-old work is never lost; the cap
// only guards against a runaway file.
const MAX_SAVED = 2000

type ProjectEntry = Record<string, unknown> & { notes?: unknown; brief?: unknown; excluded?: unknown }
type NotesFile = Record<string, unknown> & { version?: number; projects: Record<string, ProjectEntry>; pinned?: unknown }

const notesPath = (home: string) => `${home}/.nerede-kaldim/notlar.json`
const memoryPath = (home: string, key: string) => `${home}/.nerede-kaldim/memory/${encodeProject(key)}.json`

export function asNotes(value: unknown): Note[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((n): n is Note => typeof n === 'object' && n !== null && typeof (n as Note).text === 'string' && typeof (n as Note).at === 'number')
    .map(n => ({ text: n.text, at: n.at, branch: typeof n.branch === 'string' ? n.branch : null }))
}

async function readNotesFile($: Engine, home: string): Promise<NotesFile> {
  try {
    const parsed: unknown = JSON.parse(await $.fs.read(notesPath(home)))
    if (parsed && typeof parsed === 'object' && 'projects' in parsed && typeof parsed.projects === 'object' && parsed.projects) {
      return parsed as NotesFile
    }
  } catch {}
  return { version: 1, projects: {}, pinned: [] }
}

export type ProjectData = { notes: Note[]; excluded: Set<string>; brief: { text: string; at: number } | null }

/** The project's notes, hidden sessions and last briefing, as the app also sees them. */
export async function readProject($: Engine, home: string, key: string): Promise<ProjectData> {
  const entry = (await readNotesFile($, home)).projects[key] ?? {}
  const b = entry.brief as { text?: unknown; at?: unknown } | null | undefined
  return {
    notes: asNotes(entry.notes),
    excluded: new Set(Array.isArray(entry.excluded) ? entry.excluded.filter((x): x is string => typeof x === 'string') : []),
    brief: b && typeof b.text === 'string' && typeof b.at === 'number' ? { text: b.text, at: b.at } : null,
  }
}

/** Changes one project's entry, re-reading the file first so the app's own changes are kept. */
export async function changeProject($: Engine, home: string, key: string, change: (entry: ProjectEntry) => void): Promise<void> {
  const file = await readNotesFile($, home)
  const entry: ProjectEntry = file.projects[key] ?? { notes: [], brief: null }
  change(entry)
  file.projects[key] = entry
  await $.fs.write(notesPath(home), JSON.stringify(file, null, 2))
}

export async function saveBrief($: Engine, home: string, key: string, b: Brief, lang: string): Promise<void> {
  await changeProject($, home, key, entry => {
    entry.brief = { text: b.text, at: b.at, lang }
  })
}

// ---------------------------------------------------------------- saved memory

export type Memory = { version: 1; key: string; name: string; savedAt: number; sessions: SessionCard[] }

const isCard = (c: unknown): c is SessionCard =>
  typeof c === 'object' && c !== null && typeof (c as SessionCard).id === 'string' && typeof (c as SessionCard).lastAt === 'number' &&
  typeof (c as SessionCard).title === 'string' && Array.isArray((c as SessionCard).openSteps)

export async function readMemory($: Engine, home: string, key: string): Promise<Memory | null> {
  try {
    const parsed = JSON.parse(await $.fs.read(memoryPath(home, key))) as Partial<Memory>
    if (!Array.isArray(parsed.sessions)) return null
    return {
      version: 1,
      key,
      name: typeof parsed.name === 'string' ? parsed.name : key,
      savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : 0,
      sessions: parsed.sessions.filter(isCard),
    }
  } catch {
    return null
  }
}

/** Newest first, one card per session, the live one winning, hidden ones left out. */
export function mergeSessions(live: readonly SessionCard[], saved: readonly SessionCard[], excluded: ReadonlySet<string>): SessionCard[] {
  const byId = new Map<string, SessionCard>()
  for (const c of saved) byId.set(c.id, c)
  for (const c of live) byId.set(c.id, c)
  return [...byId.values()].filter(c => !excluded.has(c.id)).sort((a, b) => b.lastAt - a.lastAt).slice(0, MAX_SAVED)
}

export async function writeMemory($: Engine, home: string, m: Memory): Promise<void> {
  await $.fs.write(memoryPath(home, m.key), JSON.stringify({ ...m, sessions: m.sessions.slice(0, MAX_SAVED) }))
}

/** Adds or replaces one session in the project's saved memory. Answers the saved memory. */
export async function saveSession($: Engine, home: string, key: string, name: string, card: SessionCard, now: number): Promise<Memory> {
  const kept = await readMemory($, home, key)
  const m: Memory = { version: 1, key, name, savedAt: now, sessions: mergeSessions([card], kept?.sessions ?? [], new Set()) }
  await writeMemory($, home, m)
  return m
}
