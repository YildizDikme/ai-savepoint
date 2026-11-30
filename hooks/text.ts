// What the panel says and sends: the briefing prompt for Claude, the resume
// prompt, the note a new chat starts with, the workstreams and the two-week strip.
import type { SessionCard, Snapshot } from '../types'

import { ago, clockTime, type Lang, languageName, shortDate, type Words } from './i18n'
import { dayKey } from './scan'

const DAY = 86_400_000

const saysSomething = (c: SessionCard): boolean =>
  Boolean(c.recap || c.lastReply || c.openSteps.length > 0 || (c.lastPrompt && !c.lastPrompt.startsWith('/')))

/**
 * Where you left off: the newest session that really worked in this project's
 * files, over one that only talked (checked mail, asked a question) from its folder.
 */
export function pickLast(sessions: readonly SessionCard[]): SessionCard | null {
  return sessions.find(c => c.insideWork && saysSomething(c)) ?? sessions.find(saysSomething) ?? sessions[0] ?? null
}

/** The newest moment Claude worked in this project, across sessions. */
export const lastSessionAt = (s: Snapshot): number => s.sessions[0]?.lastAt ?? 0

/**
 * Whether recent Claude work sits on top of an old commit: the gap the panel
 * warns about. Answers the days between them, or 0 when there is no gap.
 */
export function commitGapDays(s: Snapshot): number {
  const commitAt = s.git?.commits[0]?.at
  const sessionAt = lastSessionAt(s)
  if (!commitAt || !sessionAt || !s.git || s.git.changes === 0) return 0
  const gap = Math.floor((sessionAt - commitAt) / DAY)
  return gap >= 2 ? gap : 0
}

/**
 * Whether a session did work worth remembering: it changed files here, or
 * Claude wrapped it up with a recap, or it left steps open. A chat that only
 * asked something ("where did we leave off?") did not.
 */
export const didWork = (c: SessionCard): boolean => c.insideWork || Boolean(c.recap) || c.openSteps.length > 0

export type Workstream = { label: string; count: number; last: SessionCard }

/**
 * The project's lines of work, grouped by what the sessions themselves recorded:
 * the worktree they ran in, else the git branch they were on. No guessing from
 * titles, and chats that did no work do not count.
 */
export function workstreams(sessions: readonly SessionCard[]): Workstream[] {
  const groups = new Map<string, Workstream>()
  for (const c of sessions) {
    if (!didWork(c)) continue
    const label = c.worktree ? `worktree ${c.worktree}` : c.branch
    if (!label) continue
    const g = groups.get(label)
    if (g) g.count += 1
    else groups.set(label, { label, count: 1, last: c })
  }
  return [...groups.values()].sort((a, b) => b.last.lastAt - a.last.lastAt)
}

export function briefSystem(lang: Lang): string {
  return [
    "You are a developer's project memory. You get summaries from a project's recent Claude Code sessions, its git state and the notes the developer left for themselves.",
    'Your job: answer "where did I leave off?" for when they come back to the project.',
    `Rules: use only the information given, invent nothing. Write in ${languageName(lang)}, plainly and briefly.`,
    'Format (Markdown):',
    '1. First line: one bold sentence saying what was last worked on.',
    '2. One or two sentences: what got done, what was left unfinished.',
    '3. Under a bold heading that says "First steps" in that language, at most three bullets: what to do first, with file, branch or worktree names where you know them.',
    'If work is uncommitted or spread over several worktrees, say so in one sentence. If the developer left a note, it comes first.',
    'Stay under 130 words. No greeting, no intro, no sign-off.',
  ].join('\n')
}

export function briefPrompt(s: Snapshot, now: number): string {
  const en = (ms: number) => ago(ms, now, 'en')
  const out: string[] = [`Project: ${s.name}`, `Now: ${shortDate(now, 'en')} ${clockTime(now)}`]

  if (s.notes.length > 0) {
    out.push('', "THE DEVELOPER'S NOTES (newest first):")
    for (const n of s.notes.slice(0, 3)) out.push(`- (${en(n.at)}) ${n.text}`)
  }

  out.push('', 'RECENT CLAUDE SESSIONS (newest first):')
  for (const c of s.sessions.slice(0, 6)) {
    out.push(`## ${c.title} — ${en(c.lastAt)}${c.branch ? `, branch: ${c.branch}` : ''}${c.worktree ? `, worktree: ${c.worktree}` : ''}`)
    if (c.lastPrompt) out.push(`Last request: ${c.lastPrompt}`)
    if (c.recap) out.push(`Claude's last recap: ${c.recap}`)
    else if (c.lastReply) out.push(`From Claude's last reply: ${c.lastReply.slice(0, 300)}`)
    if (c.openSteps.length > 0) out.push(`Unfinished steps: ${c.openSteps.map(x => x.text).join(' | ')}`)
  }
  if (s.sessions.length === 0) out.push('(no sessions found)')

  const g = s.git
  if (g) {
    out.push('', 'GIT:', `Branch: ${g.branch ?? '(detached)'}`, `Uncommitted files: ${g.changes}`)
    if (g.changedFiles.length > 0) out.push(`Changed files: ${g.changedFiles.slice(0, 15).join(', ')}`)
    for (const c of g.commits.slice(0, 4)) out.push(`Commit ${c.hash} (${en(c.at)}): ${c.subject}`)
    const busy = g.worktrees.filter(w => !w.isHere && w.changes > 0)
    for (const w of busy.slice(0, 6)) out.push(`Worktree ${w.name} (${w.branch ?? 'detached'}): ${w.changes} changes`)
  } else {
    out.push('', 'GIT: this folder is not a git repository.')
  }
  return out.join('\n')
}

/** The message "Continue" puts in the composer, in the panel's language. */
export function resumePrompt(s: Snapshot, w: Words): string {
  const c = pickLast(s.sessions)
  const note = s.notes[0]
  const lines = [w.t('resumeIntro')]
  if (c) {
    const where = [c.branch ? w.t('resumeBranch', { name: c.branch }) : null, c.worktree ? `worktree ${c.worktree}` : null]
      .filter(Boolean)
      .join(', ')
    lines.push(w.t('resumeLast', { title: c.title, where: where ? ` (${where})` : '' }))
    if (c.recap) lines.push(w.t('resumeRecap', { recap: c.recap }))
    if (c.openSteps.length > 0) lines.push(`${w.t('resumeSteps')}\n${c.openSteps.map(x => `- ${x.text}`).join('\n')}`)
  }
  if (note) lines.push(w.t('resumeNote', { note: note.text }))
  lines.push(w.t('resumeCheck'))
  return lines.join('\n')
}

/**
 * Two rows of dots over the last 14 days: days Claude worked in the project,
 * and days something was committed. A run of orange with no blue under it is
 * work that never reached git.
 */
export function activitySvg(sessionDays: string[], commitDays: string[], now: number, w: Words): string {
  const days = 14
  const left = 52
  const step = 17
  const width = left + step * (days - 1) + 12
  const sessions = new Set(sessionDays)
  const commits = new Set(commitDays)
  const label = 'font-family="-apple-system,BlinkMacSystemFont,system-ui,sans-serif" font-size="10" fill="#8C8C8C"'
  const dots: string[] = []
  for (let i = 0; i < days; i++) {
    const key = dayKey(now - (days - 1 - i) * DAY)
    const x = left + i * step
    dots.push(
      sessions.has(key)
        ? `<circle cx="${x}" cy="16" r="5" fill="#D97757"/>`
        : `<circle cx="${x}" cy="16" r="2.5" fill="#8C8C8C" fill-opacity="0.35"/>`,
      commits.has(key)
        ? `<circle cx="${x}" cy="38" r="5" fill="#5B9BD5"/>`
        : `<circle cx="${x}" cy="38" r="2.5" fill="#8C8C8C" fill-opacity="0.35"/>`,
    )
  }
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="64" viewBox="0 0 ${width} 64">`,
    `<text x="0" y="19.5" ${label}>Claude</text>`,
    `<text x="0" y="41.5" ${label}>Commit</text>`,
    ...dots,
    `<text x="${left - 4}" y="60" ${label}>${w.t('daysAgo14')}</text>`,
    `<text x="${left + step * (days - 1) + 5}" y="60" text-anchor="end" ${label}>${w.t('today')}</text>`,
    '</svg>',
  ].join('')
}

/**
 * The note a new conversation starts with when automatic memory is on: where
 * the person left off in this project, from their own earlier sessions and git.
 * Always English (the model reads it); Claude answers in the user's language.
 * Answers null when there is nothing worth saying.
 */
/**
 * The two or three things that matter most in this project right now, most pressing first:
 * work that is not in git yet, and the unfinished step that has stayed open the longest.
 */
export function mostImportant(s: Snapshot, now: number): string[] {
  const out: string[] = []
  const g = s.git
  if (g && g.changes > 0) {
    const gap = commitGapDays(s)
    out.push(`${g.changes} uncommitted file${g.changes === 1 ? '' : 's'}${gap > 0 ? ` (about ${gap} day${gap === 1 ? '' : 's'} of work not committed)` : ''}`)
  }
  const last = pickLast(s.sessions)
  const step = last?.openSteps.find(x => x.isActive) ?? last?.openSteps[0]
  if (last && step) {
    const open = s.sessions.filter(c => c.openSteps.some(x => x.text === step.text))
    const since = Math.min(...open.map(c => c.lastAt))
    const days = Math.floor((now - since) / 864e5)
    out.push(`unfinished "${step.text.length > 140 ? `${step.text.slice(0, 139).trimEnd()}…` : step.text}"${open.length > 1 ? ` (open in ${open.length} sessions${days > 0 ? `, ${days} day${days === 1 ? '' : 's'}` : ''})` : ''}`)
  }
  return out
}

export function memoryNote(s: Snapshot, now: number): string | null {
  const last = pickLast(s.sessions)
  const note = s.notes[0]
  if (!last && !note) return null
  const en = (ms: number) => ago(ms, now, 'en')
  const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)
  const out: string[] = [
    `Where the user left off in this project, read from their own earlier Claude Code sessions and git on this computer by the Where I Left Off plugin (${shortDate(now, 'en')}).`,
    `Project: ${s.name} (${s.key})`,
  ]
  const top = mostImportant(s, now)
  if (top.length > 0) out.push(`Most important now: ${top.join('; ')}.`)
  if (note) out.push(`The user's note to themselves (${en(note.at)}): ${cut(note.text, 400)}`)
  if (last) {
    const where = [last.branch ? `branch ${last.branch}` : null, last.worktree ? `worktree ${last.worktree}` : null].filter(Boolean).join(', ')
    out.push(`Last working session: "${last.title}", ${en(last.lastAt)}${where ? ` (${where})` : ''}.`)
    if (last.recap) out.push(`Claude's recap at the end of it: ${cut(last.recap, 700)}`)
    else if (last.lastReply) out.push(`From Claude's last reply in it: ${cut(last.lastReply, 400)}`)
    if (last.lastPrompt) out.push(`The user's last request in it: "${cut(last.lastPrompt, 300)}"`)
    if (last.openSteps.length > 0) out.push(`Steps left unfinished:\n${last.openSteps.map(x => `- ${x.text}`).join('\n')}`)
  }
  const others = s.sessions.filter(c => c !== last && didWork(c) && (c.recap || c.lastPrompt)).slice(0, 3)
  if (others.length > 0) {
    out.push(`Other recent sessions here:\n${others.map(c => `- "${c.title}" (${en(c.lastAt)}): ${cut(c.recap ?? `"${c.lastPrompt}"`, 180)}`).join('\n')}`)
  }
  const streams = workstreams(s.sessions)
  if (streams.length > 1) {
    out.push(`Lines of work here: ${streams.slice(0, 5).map(w => `${w.label} ("${cut(w.last.title, 60)}", ${en(w.last.lastAt)})`).join('; ')}.`)
  }
  const g = s.git
  if (g) {
    const parts = [`branch ${g.branch ?? '(detached)'}`, g.changes > 0 ? `${g.changes} uncommitted files` : 'clean working tree']
    const c = g.commits[0]
    if (c) parts.push(`last commit ${en(c.at)}: "${cut(c.subject, 120)}"`)
    out.push(`Git now: ${parts.join('; ')}.`)
    if (g.changes > 0) out.push(`Uncommitted: ${g.changedFiles.slice(0, 8).join(', ')}${g.changes > 8 ? ` and ${g.changes - 8} more` : ''}.`)
    const gap = commitGapDays(s)
    if (gap > 0) out.push(`Note: about ${gap} days of Claude work since the last commit is not in git yet.`)
  }
  out.push(
    "Use this as background only. If the user greets you, asks where they left off, or asks to continue, answer from it briefly, in the user's language, and check the files before acting. Otherwise do not bring it up. It may be out of date.",
  )
  return out.join('\n')
}
