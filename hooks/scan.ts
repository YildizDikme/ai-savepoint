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

// ---------------------------------------------------------------- paths
//
// On Windows, Claude Code's folders, transcripts and the paths written in them
// read C:\Users\x\proj. Inside the mod every path takes one form, the one the
// desktop app reads too: forward slashes, an upper-case drive letter, no
// trailing slash, "." and ".." resolved (C:/Users/x/proj). Its folder name in
// projects/ and memory/ is the same either way (C--Users-x-proj). A macOS or
// Linux path is left exactly as it is.

/**
 * A Windows path as Windows writes it: on a drive (C:\, C:/) or a network share
 * (\\server\share). One starting with // is read as POSIX, which also leaves a
 * share already in the mod's form (//server/share) as it is.
 */
export const isWinPath = (p: string): boolean => /^[A-Za-z]:(?:[\\/]|$)/.test(p) || /^\\\\[^\\/]/.test(p)

/** A path in the mod's one form: a Windows path as C:/Users/x/proj, any other as it is. */
export function normPath(p: string): string {
  if (!isWinPath(p)) return p
  const isShare = !/^[A-Za-z]:/.test(p)
  const segs = p.split(/[\\/]+/).filter(s => s !== '' && s !== '.')
  const root = isShare ? `//${segs.slice(0, 2).join('/')}` : (segs[0] ?? '').toUpperCase()
  const rest: string[] = []
  for (const s of segs.slice(isShare ? 2 : 1)) {
    if (s === '..') rest.pop()
    else rest.push(s)
  }
  return rest.length > 0 ? `${root}/${rest.join('/')}` : isShare ? root : `${root}/`
}

/** `normPath`, and on Windows a Git Bash path too: /c/Users/x → C:/Users/x. */
export function toKey(p: string, isWin: boolean): string {
  const m = isWin ? /^\/([A-Za-z])(?=\/|$)(.*)$/.exec(p) : null
  return normPath(m ? `${m[1]}:${m[2] || '/'}` : p)
}

/** What follows `dir/` in `p`, or null when it is not inside; on Windows letter case does not count. */
function within(p: string, dir: string): string | null {
  if (p.startsWith(dir + '/')) return p.slice(dir.length + 1)
  if (isWinPath(dir) && p.toLowerCase().startsWith(dir.toLowerCase() + '/')) return p.slice(dir.length + 1)
  return null
}

/** A name as the system compares it: on Windows letter case does not count. */
const fold = (isWin: boolean) => (s: string): string => (isWin ? s.toLowerCase() : s)

export const baseName = (path: string): string => normPath(path).replace(/\/+$/, '').split('/').pop() ?? path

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

/**
 * Whether Claude Code runs on Windows itself (WSL is Linux): as the session
 * says, else by the shape of its folder.
 */
export async function onWindows($: Engine): Promise<boolean> {
  try {
    const { platform } = await $.session.info()
    if (platform) return platform === 'windows'
  } catch {}
  try {
    return isWinPath(await $.session.cwd())
  } catch {
    return false
  }
}

/** Windows has no sh: the home folder is the profile folder, as for Claude Code itself. */
async function windowsHome($: Engine): Promise<string> {
  const profile = (await $.env.get('USERPROFILE'))?.trim()
  if (profile) return toKey(profile, true)
  const [drive, path] = await Promise.all([$.env.get('HOMEDRIVE'), $.env.get('HOMEPATH')])
  return drive && path ? toKey(drive + path, true) : ''
}

export async function homeDir($: Engine): Promise<string> {
  if (await onWindows($)) return windowsHome($)
  const r = await $.process.run(['sh', '-c', 'printf %s "$HOME"'], { timeoutMs: 5000 })
  return r.stdout.trim()
}

export async function configDir($: Engine): Promise<string> {
  if (await onWindows($)) {
    // Where this session's own transcript is: <config dir>/projects/<folder>/<id>.jsonl.
    const transcript = toKey(await $.session.info().then(i => i.transcriptPath, () => ''), true)
    const m = /^(.+)\/projects\/[^/]+\/[^/]+\.jsonl$/.exec(transcript)
    if (m?.[1]) return m[1]
    const set = (await $.env.get('CLAUDE_CONFIG_DIR'))?.trim()
    if (set) return toKey(set, true)
    const home = await windowsHome($)
    return home ? `${home}/.claude` : ''
  }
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
      const path = normPath(lines.find(l => l.startsWith('worktree '))?.slice(9) ?? '')
      const ref = lines.find(l => l.startsWith('branch '))?.slice(7) ?? null
      const isGone = lines.some(l => l.startsWith('prunable'))
      return { path, branch: ref ? ref.replace(/^refs\/heads\//, '') : null, isGone }
    })
    .filter(w => w.path !== '' && !w.isGone)
    .map(({ path, branch }) => ({ path, branch }))
}

export async function readGit($: Engine, cwd: string): Promise<{ info: GitInfo; mainRoot: string } | null> {
  // Git for Windows answers C:/Users/x/proj, nearly the mod's own form already.
  const top = normPath((await git($, cwd, ['rev-parse', '--show-toplevel']))?.trim() ?? '')
  if (!top) return null
  const common = normPath((await git($, cwd, ['rev-parse', '--path-format=absolute', '--git-common-dir']))?.trim() ?? '')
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
  // A mentioned file reads as its name alone: @"/Users/…/kayit.mov" or @C:\Users\…\kayit.mov → [kayit.mov]
  const prompt = lastPrompt
    ? oneLine(lastPrompt.replace(/@"([^"]+)"|@(\/\S+|[A-Za-z]:[\\/]\S+)/g, (_m, quoted: string | undefined, bare: string | undefined) => `[${baseName(quoted ?? bare ?? '')}]`), 280)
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
export async function readSessionFile($: Engine, transcript: string, key: string, home: string): Promise<SessionCard | null> {
  const path = normPath(transcript)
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
  const same = fold(isWinPath(key))
  const id = (parts[parts.length - 1] ?? '').replace(/\.jsonl$/, '')
  const { days: _days, ...card } = tail
  return {
    ...card,
    id,
    worktree: same(folder).startsWith(same(base + WORKTREE_PREFIX)) ? folder.slice(base.length + WORKTREE_PREFIX.length) : null,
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
  // On Windows c:\x and C:\x are one folder, which Claude Code may have filed under either.
  const same = fold(isWinPath(key))
  const entries = await $.fs.list(projects).catch(() => [])
  const folders = entries.filter(
    d => d.kind === 'dir' && (same(d.name) === same(base) || same(d.name).startsWith(same(base + WORKTREE_PREFIX))),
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
        worktree: same(folder.name) === same(base) ? null : folder.name.slice(base.length + WORKTREE_PREFIX.length),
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

const JSON_ESCAPES: Record<string, string> = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f' }

/** A piece of a JSON string as it reads, its escapes undone; one cut off at the end stays as it is. */
const unescapeJson = (s: string): string =>
  s.replace(/\\(?:u([0-9a-fA-F]{4})|([^u]))/g, (all: string, hex: string | undefined, c: string | undefined) =>
    hex ? String.fromCharCode(parseInt(hex, 16)) : c !== undefined ? (JSON_ESCAPES[c] ?? c) : all,
  )

/** A path a Windows transcript holds, in the mod's form: C:\x, C:/x and /c/x alike, ~ the home folder. */
function windowsPath(p: string, home: string): string {
  return toKey(/^~(?=[\\/]|$)/.test(p) ? home + p.slice(1) : p, true)
}

/**
 * Only a command that goes into a folder to work there counts: "cd X && …" or
 * "git -C X …". Looking around (du, ls, find, rm on caches) names many folders
 * without working in any of them. `command` is the text the transcript's JSON
 * holds, escapes and all.
 */
export function workFolders(command: string, home: string): string[] {
  if (isWinPath(home)) return windowsWorkFolders(unescapeJson(command), home)
  const out: string[] = []
  const re = /(?:^|&&|;|\|\||\\n)\s*(?:cd|pushd)\s+\\?["']?((?:~|\/)[^\s"'\;&|)]+)|\bgit\s+-C\s+\\?["']?((?:~|\/)[^\s"'\;&|)]+)/g
  for (let m = re.exec(command); m; m = re.exec(command)) out.push((m[1] ?? m[2] ?? '').replace(/^~(?=\/|$)/, home))
  return out.filter(Boolean)
}

/**
 * On Windows a command runs in Git Bash, PowerShell or cmd, and its folder may
 * be C:\x, C:/x, /c/x or ~/x, quoted when it has spaces (C:\Users\First Last).
 */
function windowsWorkFolders(command: string, home: string): string[] {
  const at = String.raw`(?:~|\/|[A-Za-z]:)`
  const folder = String.raw`(?:"(${at}[^"]*)"|'(${at}[^']*)'|(${at}[^\s"';&|)]*))`
  const re = new RegExp(
    String.raw`(?:^|&&|;|\|\||\n)\s*(?:cd|pushd|chdir|Set-Location)\s+(?:\/d\s+|-(?:Literal)?Path\s+)?${folder}|\bgit\s+-C\s+${folder}`,
    'gi',
  )
  const out: string[] = []
  for (let m = re.exec(command); m; m = re.exec(command)) out.push(windowsPath(m.slice(1).find(Boolean) ?? '', home))
  return out.filter(Boolean)
}

/** Temp files, memory notes, caches and system folders are bookkeeping, not the work itself. */
export function isNeutral(p: string, home: string): boolean {
  const rest = home ? within(p, home) : null
  if (rest === null) return true
  if (isWinPath(home)) {
    if (/^(AppData|Application Data|Local Settings|\.cache|\.npm|\.nvm|\.config|\.local|\.ssh|\.git)(\/|$)/i.test(rest)) return true
    return /^\.claude(\/|$)/i.test(rest) && !/^\.claude\/dev-mods\//i.test(rest)
  }
  if (/^(Library|Applications|\.Trash|\.cache|\.npm|\.nvm|\.config|\.local|\.ssh|\.zsh|\.bash|\.git)(\/|$)/.test(rest)) return true
  return /^\.claude(\/|$)/.test(rest) && !/^\.claude\/dev-mods\//.test(rest)
}

function folderKey(p: string, isFile: boolean, home: string): string {
  const rest = home ? within(p, home) : null
  if (rest !== null) {
    const segs = rest.split('/')
    const depth = (segs[0] ?? '').startsWith('.') ? 4 : 2
    return home + '/' + segs.slice(0, Math.max(1, Math.min(depth, segs.length - (isFile ? 1 : 0)))).join('/')
  }
  return p.split('/').slice(0, 4).join('/')
}

/** How much a session worked inside `root`, and where else it mostly worked. */
export function judgeWork(t: Touched | undefined, root: string, home: string): { away: string | null; inside: number; insideEdits: number } {
  if (!t || !root) return { away: null, inside: 0, insideEdits: 0 }
  const same = fold(isWinPath(root))
  const inRoot = (p: string) => p === root || within(p, root) !== null || same(p) === same(root)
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
 * TOUCH_SCRIPT for Windows, which has no sh, tail, grep or sed: Windows
 * PowerShell 5.1 reads the last 20 MB of each file named in it and writes the
 * same lines, as UTF-8 whatever the console's code page. A command is kept up
 * to 250 characters with its quotes, since Windows folders often have spaces.
 * One line, every statement ended by ";", and no double quote, so it passes
 * as one argument untouched.
 */
export function touchScriptWindows(files: readonly string[]): string {
  // PowerShell takes ‘ ’ ‚ ‛ for single quotes too; each is doubled inside one.
  const list = files.map(f => `'${f.replace(/['‘’‚‛]/g, q => q + q)}'`).join(',')
  return String.raw`
$re = [regex]'\x22name\x22:\x22(?:Edit|Write|MultiEdit|NotebookEdit)\x22,\x22input\x22:\{[^{}\n]{0,200}\x22(?:file_path|notebook_path)\x22:\x22([^\x22\n]+)\x22|\x22name\x22:\x22(?:Bash|PowerShell)\x22,\x22input\x22:\{\x22command\x22:\x22((?:[^\x22\\\n]|\\.){0,250})';
$sb = New-Object System.Text.StringBuilder;
foreach ($f in @(${list})) {
  [void]$sb.Append('@@F ').Append($f).Append([char]10);
  try {
    $s = [IO.File]::Open($f, [IO.FileMode]::Open, [IO.FileAccess]::Read, ([IO.FileShare]::ReadWrite -bor [IO.FileShare]::Delete));
    try {
      $n = [int][Math]::Min($s.Length, 20000000);
      [void]$s.Seek(-$n, [IO.SeekOrigin]::End);
      $b = New-Object byte[] $n;
      $r = 0;
      while ($r -lt $n) { $k = $s.Read($b, $r, $n - $r); if ($k -le 0) { break }; $r += $k }
    } finally { $s.Close() };
    $ms = $re.Matches([Text.Encoding]::UTF8.GetString($b, 0, $r));
    $i = [Math]::Max(0, $ms.Count - 700);
    while ($i -lt $ms.Count) { $m = $ms[$i]; if ($m.Groups[1].Success) { [void]$sb.Append('E ').Append($m.Groups[1].Value) } else { [void]$sb.Append('B ').Append($m.Groups[2].Value) }; [void]$sb.Append([char]10); $i++ }
  } catch {}
};
$y = [Text.Encoding]::UTF8.GetBytes($sb.ToString());
$o = [Console]::OpenStandardOutput();
$o.Write($y, 0, $y.Length);
$o.Flush()`.replace(/\n\s*/g, ' ').trim()
}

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
  const isWin = isWinPath(home)
  const chunks: string[][] = [[], [], []]
  todo.forEach((p, i) => chunks[i % 3]?.push(p))
  const run = (list: string[]) =>
    (isWin
      ? $.process.run(['powershell', '-NoLogo', '-NoProfile', '-NonInteractive', '-Command', touchScriptWindows(list)], { stdin: '', timeoutMs: 90_000 })
      : $.process.run(['/bin/sh', '-c', TOUCH_SCRIPT], { stdin: list.join('\n') + '\n', timeoutMs: 90_000 })
    ).catch(() => null)
  // On Windows the paths travel inside the command line, which holds 32 767 characters:
  // 40 paths at a time, three PowerShells at once.
  const parts = isWin ? todo.reduce<string[][]>((a, p, i) => (i % 40 ? a[a.length - 1]?.push(p) : a.push([p]), a), []) : chunks.filter(c => c.length > 0)
  const results: Awaited<ReturnType<typeof run>>[] = []
  for (let i = 0; i < parts.length; i += 3) results.push(...(await Promise.all(parts.slice(i, i + 3).map(run))))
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
    for (const row of r.stdout.split('\n')) {
      const line = isWin ? row.replace(/\r$/, '') : row
      if (line.startsWith('@@F ')) {
        flush()
        file = line.slice(4).trim()
        edits = []
        cmds = []
        continue
      }
      if (line.length < 3) continue
      if (line[0] === 'E') edits.push(isWin ? windowsPath(unescapeJson(line.slice(2)), home) : line.slice(2).replace(/^~(?=\/)/, home))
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
