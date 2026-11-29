/** A step the session's task list still had open. */
export type OpenStep = { text: string; isActive: boolean }

/** One earlier Claude Code session of this project, read from its transcript. */
export type SessionCard = {
  id: string
  title: string
  /** Milliseconds since the epoch of the last user or assistant row. */
  lastAt: number
  branch: string | null
  /** The worktree folder name when the session ran in one. */
  worktree: string | null
  lastPrompt: string | null
  /** Claude's own end-of-turn recap, when the session wrote one. */
  recap: string | null
  lastReply: string | null
  openSteps: OpenStep[]
  /** Whether it changed files in this project, or kept working inside it. */
  insideWork: boolean
}

export type Commit = { hash: string; at: number; subject: string }

export type Worktree = {
  name: string
  path: string
  branch: string | null
  changes: number
  lastCommitAt: number | null
  isMain: boolean
  isHere: boolean
}

export type GitInfo = {
  root: string
  branch: string | null
  changes: number
  changedFiles: string[]
  commits: Commit[]
  worktrees: Worktree[]
  /** Local days (YYYY-MM-DD) with a commit on any branch, last 15 days. */
  commitDays: string[]
}

/** A note the person left for their future self. */
export type Note = { text: string; at: number; branch: string | null }

export type Snapshot = {
  /** The project's main folder: the repository's main worktree, else the cwd. */
  key: string
  /** The folder this chat was in when it was read; a chat the app moves is read again. */
  cwd: string
  name: string
  loadedAt: number
  git: GitInfo | null
  /** Live sessions merged with the saved memory, newest first, this chat left out. */
  sessions: SessionCard[]
  /** Local days (YYYY-MM-DD) with Claude session activity. */
  sessionDays: string[]
  notes: Note[]
  scanned: number
  /** When the project's memory was last saved, and how many sessions it holds. */
  memorySavedAt: number | null
  memoryCount: number
  error: string | null
}

export type Brief = {
  key: string
  status: 'loading' | 'done' | 'error'
  text: string
  at: number
}

declare module 'claude-code' {
  interface PluginState {
    'where-i-left-off': {
      snapshot: Shaped<Snapshot | null>
      loading: boolean
      brief: Shaped<Brief | null>
      /** Whether new conversations get "where you left off" as context. */
      autoMemory: boolean
      /** Whether this conversation was given it. */
      injected: boolean
      /** The panel's language, a BCP-47 tag. */
      lang: string
      /** The language picked on the panel, or '' for automatic. */
      langChoice: string
      /** Claude's translation of the panel's words, for a language without hand-written ones. */
      translated: Shaped<{ lang: string; table: Record<string, string | { other: string; [form: string]: string }> } | null>
      translating: boolean
      /** Whether the language picker is open. */
      picking: boolean
    }
  }
}
