// Shared by the server (src/lib/ai.ts) and the Settings page, so no server-only imports here.
export const AI_MODELS = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5 (bedst, anbefalet)' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5 (hurtigere, billigere)' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5 (hurtigst, billigst)' },
] as const

export const DEFAULT_AI_MODEL = AI_MODELS[0].id
