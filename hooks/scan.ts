// Reads where the work stands: git for the repository, and the tail of each
// recent Claude Code transcript for what was being done. Everything is read
// on this computer; nothing here sends data anywhere.
import type { EngineInterface } from 'claude-code'

import type { Commit, GitInfo, OpenStep, SessionCard, Worktree } from '../types'

type Engine = EngineInterface

/** How much of each transcript's end is read. Transcripts reach 80 MB. */
const TAIL_BYTES = 640 * 1024
/** How many of the most recently touched transcripts are read. */
const MAX_FILES = 14
const WORKTREE_PREFIX = '--claude-worktrees-'

/** Claude Code names a project's folder after its path, every other character a hyphen. */
export const encodeProject = (path: string): string => path.replace(/[^a-zA-Z0-9]/g, '-')

export const baseName = (path: string): string => path.replace(/\/+$/, '').split('/').pop() ?? path

/** A local calendar day as YYYY-MM-DD. */
export function dayKey(ms: number): string {
  const d = new Date(ms)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

const oneLine = (text: string, max: number): string => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length > max ? `${flat.slice(0, max - 1).trimEnd()}…` : flat
}

function tryParse(line: string): Record<string, unknown> | null {
  try {
    const value: unknown = JSON.parse(line)
    return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() !== '' ? v : null)

export async function homeDir($: Engine): Promise<string> {
  const r = await $.process.run(['sh', '-c', 'printf %s "$HOME"'], { timeoutMs: 5000 })
  return r.stdout.trim()
}

export async function configDir($: Engine): Promise<string> {
  const r = await $.process.run(['sh', '-c', 'printf %s "${CLAUDE_CONFIG_DIR:-$HOME/.claude}"'], { timeoutMs: 5000 })
  return r.stdout.trim()
}

// ---------------------------------------------------------------- git

async function git($: Engine, cwd: string, args: string[]): Promise<string | null> {
  try {
    const r = await $.process.run(['git', ...args], { cwd, timeoutMs: 10_000 })
    return r.exitCode === 0 ? r.stdout : null
  } catch {
    return null
  }
}

const statusPaths = (porcelain: string | null): string[] =>
  (porcelain ?? '')
    .split('\n')
    .filter(line => line.length > 3)
    .map(line => {
      const path = line.slice(3)
      const arrow = path.indexOf(' -> ')
      return (arrow >= 0 ? path.slice(arrow + 4) : path).replace(/^"|"$/g, '')
    })

type RawWorktree = { path: string; branch: string | null }

export function parseWorktrees(porcelain: string): RawWorktree[] {
  return porcelain
    .split('\n\n')
    .map(block => {
      const lines = block.split('\n')
      const path = lines.find(l => l.startsWith('worktree '))?.slice(9) ?? ''
      const ref = lines.find(l => l.startsWith('branch '))?.slice(7) ?? null
      const isGone = lines.some(l => l.startsWith('prunable'))
      return { path, branch: ref ? ref.replace(/^refs\/heads\//, '') : null, isGone }
    })
    .filter(w => w.path !== '' && !w.isGone)
    .map(({ path, branch }) => ({ path, branch }))
}

export async function readGit($: Engine, cwd: string): Promise<{ info: GitInfo; mainRoot: string } | null> {
  const top = (await git($, cwd, ['rev-parse', '--show-toplevel']))?.trim()
  if (!top) return null
  const common = (await git($, cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']))?.trim()
  const mainRoot = common?.endsWith('/.git') ? common.slice(0, -5) : top

  const [branch, status, log, worktreeList, recent] = await Promise.all([
    git($, top, ['branch', '--show-current']),
    git($, top, ['status', '--porcelain=v1']),
    git($, top, ['log', '-5', '--format=%h%x1f%ct%x1f%s']),
    git($, top, ['worktree', 'list', '--porcelain']),
    git($, top, ['log', '--all', '--since=15.days.ago', '--format=%ct']),
  ])

  const commits: Commit[] = (log ?? '')
    .split('\n')
    .filter(Boolean)
    .map(line => {
      const [hash = '', at = '0', subject = ''] = line.split('\x1f')
      return { hash, at: Number(at) * 1000, subject }
    })

  const raw = parseWorktrees(worktreeList ?? '').slice(0, 12)
  const worktrees: Worktree[] = await Promise.all(
    raw.map(async w => {
      const isHere = w.path === top
      const [st, last] = await Promise.all([
        isHere ? Promise.resolve(status) : git($, w.path, ['status', '--porcelain=v1']),
        git($, w.path, ['log', '-1', '--format=%ct']),
      ])
      return {
        name: baseName(w.path),
        path: w.path,
        branch: w.branch,
        changes: statusPaths(st).length,
        lastCommitAt: last?.trim() ? Number(last.trim()) * 1000 : null,
        isMain: w.path === mainRoot,
        isHere,
      }
    }),
  )

  const changedFiles = statusPaths(status)
  const commitDays = [...new Set((recent ?? '').split('\n').filter(Boolean).map(s => dayKey(Number(s) * 1000)))]

  return {
    mainRoot,
    info: {
      root: top,
      branch: branch?.trim() || null,
      changes: changedFiles.length,
      changedFiles: changedFiles.slice(0, 40),
      commits,
      worktrees,
      commitDays,
    },
  }
}

// ---------------------------------------------------------------- transcripts

export type TailRead = Omit<SessionCard, 'id' | 'worktree' | 'insideWork'> & { days: string[] }

/**
 * Reads what a transcript's last rows say: its title, the last prompt,
 * Claude's last recap and task list, and the last reply. Walks backwards and
 * parses only the rows it needs, since a tail can hold thousands.
 */
export function parseTail(text: string, isWhole: boolean): TailRead {
  const lines = text.split('\n')
  if (!isWhole) lines.shift()

  let title: string | null = null
  let agentName: string | null = null
  let lastPrompt: string | null = null
  let recap: string | null = null
  let recapAt = 0
  let plan: OpenStep[] | null = null
  let planAt = 0
  let lastReply: string | null = null
  let lastAt = 0
  let branch: string | null = null
  let isBranchRead = false

  // Only conversation rows count as work: queued prompts and bookkeeping rows
  // carry timestamps too, sometimes days after the last real message.
  const days = new Set<string>()
  for (const m of text.matchAll(/"type":"(?:user|assistant)","uuid":"[^"]+","timestamp":"(\d{4}-\d{2}-\d{2}T[^"]+)"/g)) {
    const ms = Date.parse(m[1] ?? '')
    if (Number.isNaN(ms)) continue
    days.add(dayKey(ms))
    if (ms > lastAt) lastAt = ms
  }

  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i]
    if (!line) continue
    if (title && lastPrompt && recap && plan && lastReply && isBranchRead) break

    if (!title && line.includes('custom-title')) {
      const o = tryParse(line)
      if (o?.type === 'custom-title') title = str(o.customTitle)
      continue
    }
    if (!agentName && line.includes('agent-name')) {
      const o = tryParse(line)
      if (o?.type === 'agent-name') agentName = str(o.agentName)
      continue
    }
    if (!lastPrompt && line.includes('last-prompt')) {
      const o = tryParse(line)
      if (o?.type === 'last-prompt') lastPrompt = str(o.lastPrompt)
      continue
    }

    const isAssistant = line.includes('"type":"assistant"')
    const isUser = !isAssistant && line.includes('"type":"user"')
    if (!isAssistant && !isUser) continue
    if (line.includes('"isSidechain":true')) continue

    const wantsRow =
      !isBranchRead ||
      (isAssistant &&
        ((!recap && line.includes('wrap_up')) ||
          (!plan && line.includes('update_plan')) ||
          (!lastReply && line.includes('"type":"text"'))))
    if (!wantsRow) continue

    const o = tryParse(line)
    if (!o) continue
    const at = Date.parse(String(o.timestamp ?? ''))
    if (!isBranchRead) {
      isBranchRead = true
      // Outside a repository the transcript records the branch as "HEAD".
      branch = o.gitBranch === 'HEAD' ? null : str(o.gitBranch)
    }
    if (!isAssistant) continue

    const message = o.message as { content?: unknown } | undefined
    const content = Array.isArray(message?.content) ? (message.content as Record<string, unknown>[]) : []
    for (const block of content) {
      const name = typeof block.name === 'string' ? block.name : ''
      const input = (block.input ?? {}) as Record<string, unknown>
      if (block.type === 'tool_use' && !recap && name.endsWith('wrap_up') && str(input.recap)) {
        recap = str(input.recap)
        recapAt = Number.isNaN(at) ? 0 : at
      }
      if (block.type === 'tool_use' && !plan && name.endsWith('update_plan') && Array.isArray(input.items)) {
        plan = (input.items as Record<string, unknown>[])
          .filter(item => item.status !== 'completed' && str(item.content))
          .map(item => ({ text: oneLine(String(item.content), 90), isActive: item.status === 'in_progress' }))
        planAt = Number.isNaN(at) ? 0 : at
      }
      if (block.type === 'text' && !lastReply && typeof block.text === 'string' && block.text.trim().length > 40) {
        lastReply = block.text
      }
    }
  }

  // A recap after the last task list means that list was wrapped up.
  const openSteps = plan && planAt > recapAt ? plan.slice(0, 6) : []
  // A mentioned file reads as its name alone: @"/Users/…/kayit.mov" → [kayit.mov]
  const prompt = lastPrompt
    ? oneLine(lastPrompt.replace(/@"([^"]+)"|@(\/\S+)/g, (_m, quoted: string | undefined, bare: string | undefined) => `[${baseName(quoted ?? bare ?? '')}]`), 280)
    : null

  return {
    title: oneLine(title ?? agentName ?? (prompt ? prompt.slice(0, 60) : 'Adsız oturum'), 80),
    lastAt,
    branch,
    lastPrompt: prompt,
    recap: recap ? oneLine(recap, 600) : null,
    lastReply: lastReply ? oneLine(lastReply, 500) : null,
    openSteps,
    days: [...days],
  }
}

type FoundFile = { path: string; id: string; size: number; mtimeMs: number; worktree: string | null }

/**
 * One transcript as a session card of the project at `key`, or null when it has
 * nothing yet or mostly worked in another folder. Used for the session that is
 * running now, which `readSessions` leaves out.
 */
export async function readSessionFile($: Engine, path: string, key: string, home: string): Promise<SessionCard | null> {
  const { size } = await $.fs.stat(path)
  if (size === 0) return null
  const offset = Math.max(0, size - TAIL_BYTES)
  const tail = parseTail(await $.fs.read(path, { offset, length: size - offset }), offset === 0)
  if (!tail.lastAt) return null
  const touched = home ? await readTouched($, [{ path, size }], home).catch(() => new Map<string, Touched>()) : new Map<string, Touched>()
  const verdict = judgeWork(touched.get(path), key, home)
  if (verdict.away !== null) return null
  const parts = path.split('/')
  const folder = parts[parts.length - 2] ?? ''
  const base = encodeProject(key)
  const id = (parts[parts.length - 1] ?? '').replace(/\.jsonl$/, '')
  const { days: _days, ...card } = tail
  return {
    ...card,
    id,
    worktree: folder.startsWith(base + WORKTREE_PREFIX) ? folder.slice(base.length + WORKTREE_PREFIX.length) : null,
    insideWork: verdict.insideEdits > 0 || verdict.inside >= 20,
  }
}

export async function readSessions(
  $: Engine,
  dir: string,
  key: string,
  currentId: string | null,
): Promise<{ sessions: SessionCard[]; days: string[]; scanned: number; seen: string[] }> {
  const projects = `${dir}/projects`
  const base = encodeProject(key)
  const entries = await $.fs.list(projects).catch(() => [])
  const folders = entries.filter(
    d => d.kind === 'dir' && (d.name === base || d.name.startsWith(base + WORKTREE_PREFIX)),
  )

  const files: FoundFile[] = []
  for (const folder of folders) {
    const list = await $.fs.list(`${projects}/${folder.name}`).catch(() => [])
    for (const f of list) {
      if (f.kind !== 'file' || !f.name.endsWith('.jsonl') || f.size === 0) continue
      const id = f.name.slice(0, -6)
      if (id === currentId) continue
      files.push({
        path: `${projects}/${folder.name}/${f.name}`,
        id,
        size: f.size,
        mtimeMs: f.mtimeMs,
        worktree: folder.name === base ? null : folder.name.slice(base.length + WORKTREE_PREFIX.length),
      })
    }
  }

  files.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const picked = files.slice(0, MAX_FILES)

  const reads = await Promise.all(
    picked.map(async (f): Promise<(SessionCard & { days: string[]; file: string }) | null> => {
      try {
        const offset = Math.max(0, f.size - TAIL_BYTES)
        const text = await $.fs.read(f.path, { offset, length: f.size - offset })
        const tail = parseTail(text, offset === 0)
        if (!tail.lastAt) return null
        return { ...tail, id: f.id, worktree: f.worktree, insideWork: false, file: f.path }
      } catch {
        return null
      }
    }),
  )

  const all = reads.filter((r): r is SessionCard & { days: string[]; file: string } => r !== null)
  // A session opened here that mostly worked in another folder is not where you left off here.
  const home = await homeDir($).catch(() => '')
  const touched = home ? await readTouched($, picked, home).catch(() => new Map<string, Touched>()) : new Map<string, Touched>()
  const found = all.filter(c => {
    const verdict = judgeWork(touched.get(c.file), key, home)
    c.insideWork = verdict.insideEdits > 0 || verdict.inside >= 20
    return verdict.away === null
  })
  found.sort((a, b) => b.lastAt - a.lastAt)
  const days = [...new Set(found.flatMap(r => r.days))]
  const sessions = found.map(({ days: _days, file: _file, ...card }) => card)

  // `seen`: every session judged here, kept or not, so a saved card of one now judged away is dropped.
  return { sessions, days, scanned: picked.length, seen: picked.map(f => f.id) }
}

// ---------------------------------------------------------------- what a session worked on

/** Paths a session edited and folders its commands went into, each with how often. */
export type Touched = { size: number; edits: [string, number][]; cmds: [string, number][] }

const tally = (paths: string[], max: number): [string, number][] => {
  const counts = new Map<string, number>()
  for (const p of paths) counts.set(p, (counts.get(p) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, max)
}

/**
 * Only a command that goes into a folder to work there counts: "cd X && …" or
 * "git -C X …". Looking around (du, ls, find, rm on caches) names many folders
 * without working in any of them.
 */
export function workFolders(command: string, home: string): string[] {
  const out: string[] = []
  const re = /(?:^|&&|;|\|\||\\n)\s*(?:cd|pushd)\s+\\?["']?((?:~|\/)[^\s"'\;&|)]+)|\bgit\s+-C\s+\\?["']?((?:~|\/)[^\s"'\;&|)]+)/g
  for (let m = re.exec(command); m; m = re.exec(command)) out.push((m[1] ?? m[2] ?? '').replace(/^~(?=\/|$)/, home))
  return out.filter(Boolean)
}

/** Temp files, memory notes, caches and system folders are bookkeeping, not the work itself. */
export function isNeutral(p: string, home: string): boolean {
  if (!home || !p.startsWith(home + '/')) return true
  const rest = p.slice(home.length + 1)
  if (/^(Library|Applications|\.Trash|\.cache|\.npm|\.nvm|\.config|\.local|\.ssh|\.zsh|\.bash|\.git)(\/|$)/.test(rest)) return true
  return /^\.claude(\/|$)/.test(rest) && !/^\.claude\/dev-mods\//.test(rest)
}

function folderKey(p: string, isFile: boolean, home: string): string {
  if (home && p.startsWith(home + '/')) {
    const segs = p.slice(home.length + 1).split('/')
    const depth = (segs[0] ?? '').startsWith('.') ? 4 : 2
    return home + '/' + segs.slice(0, Math.max(1, Math.min(depth, segs.length - (isFile ? 1 : 0)))).join('/')
  }
  return p.split('/').slice(0, 4).join('/')
}

/** How much a session worked inside `root`, and where else it mostly worked. */
export function judgeWork(t: Touched | undefined, root: string, home: string): { away: string | null; inside: number; insideEdits: number } {
  if (!t || !root) return { away: null, inside: 0, insideEdits: 0 }
  const inRoot = (p: string) => p === root || p.startsWith(root + '/')
  let inside = 0
  let outside = 0
  let insideEdits = 0
  const counts = new Map<string, number>()
  const add = (p: string, n: number, weight: number, isFile: boolean) => {
    if (inRoot(p)) {
      inside += weight * n
      if (isFile) insideEdits += n
      return
    }
    if (isNeutral(p, home)) return
    outside += weight * n
    const k = folderKey(p, isFile, home)
    counts.set(k, (counts.get(k) ?? 0) + weight * n)
  }
  for (const [p, n] of t.edits) add(p, n, 3, true)
  for (const [p, n] of t.cmds) add(p, n, 2, false)
  if (outside < 6 || outside <= inside * 2) return { away: null, inside, insideEdits }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1])[0]
  return { away: top ? top[0] : null, inside, insideEdits }
}

const TOUCH_SCRIPT = `while IFS= read -r f; do
  printf '@@F %s\\n' "$f"
  tail -c 20000000 "$f" | grep -aoE '"name":"(Edit|Write|MultiEdit|NotebookEdit)","input":\\{[^{}]{0,200}"(file_path|notebook_path)":"[^"]+"|"name":"Bash","input":\\{"command":"[^"]{0,250}' | sed -E 's/^"name":"Bash","input":\\{"command":"/B /; s/^"name":"[A-Za-z]+","input":\\{.*_path":"(.*)"$/E \\1/' | tail -n 700
done`

/**
 * Reads what each transcript touched, from its last 20 MB. A transcript that has
 * not grown since the last read comes from a cache file instead of being read again.
 */
export async function readTouched($: Engine, files: { path: string; size: number }[], home: string): Promise<Map<string, Touched>> {
  const cachePath = `${home}/.nerede-kaldim/mod-touched.json`
  let cache: Record<string, Touched> = {}
  try {
    const parsed: unknown = JSON.parse(await $.fs.read(cachePath))
    if (parsed && typeof parsed === 'object') cache = parsed as Record<string, Touched>
  } catch {}
  const out = new Map<string, Touched>()
  const todo: string[] = []
  for (const f of files) {
    const hit = cache[f.path]
    if (hit && hit.size === f.size && Array.isArray(hit.edits) && Array.isArray(hit.cmds)) out.set(f.path, hit)
    else todo.push(f.path)
  }
  if (todo.length === 0) return out

  const sizes = new Map(files.map(f => [f.path, f.size]))
  const chunks: string[][] = [[], [], []]
  todo.forEach((p, i) => chunks[i % 3]?.push(p))
  const results = await Promise.all(
    chunks.filter(c => c.length > 0).map(list =>
      $.process.run(['/bin/sh', '-c', TOUCH_SCRIPT], { stdin: list.join('\n') + '\n', timeoutMs: 90_000 }).catch(() => null),
    ),
  )
  for (const r of results) {
    if (!r) continue
    let file: string | null = null
    let edits: string[] = []
    let cmds: string[] = []
    const flush = () => {
      if (file === null) return
      const t: Touched = { size: sizes.get(file) ?? 0, edits: tally(edits, 120), cmds: tally(cmds, 120) }
      out.set(file, t)
      cache[file] = t
    }
    for (const line of r.stdout.split('\n')) {
      if (line.startsWith('@@F ')) {
        flush()
        file = line.slice(4).trim()
        edits = []
        cmds = []
        continue
      }
      if (line.length < 3) continue
      if (line[0] === 'E') edits.push(line.slice(2).replace(/^~(?=\/)/, home))
      else if (line[0] === 'B') cmds.push(...workFolders(line.slice(2), home))
    }
    flush()
  }
  // Keep the cache small: the 300 most recently seen transcripts.
  const keys = Object.keys(cache)
  if (keys.length > 300) for (const k of keys.slice(0, keys.length - 300)) delete cache[k]
  await $.fs.write(cachePath, JSON.stringify(cache)).catch(() => {})
  return out
}
