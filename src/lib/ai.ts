import Anthropic from '@anthropic-ai/sdk'
import { getDb } from './db'
import { AI_MODELS, DEFAULT_AI_MODEL } from './aiModels'

// Server-side refusal fallback is available on these models (not on Haiku).
const FALLBACK_MODELS = new Set(['claude-opus-5-5', 'claude-sonnet-5-5'])

export class AiError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

function getSetting(key: string): string {
  const row = getDb().prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined
  return row?.value ?? ''
}

export function getAiModel(): string {
  const model = getSetting('ai_model')
  return AI_MODELS.some(m => m.id === model) ? model : DEFAULT_AI_MODEL
}

export function hasAiKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY)
}

type ImageInput = { mediaType: 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp'; base64: string }

/**
 * Ask Claude for a JSON answer that matches `schema` (structured outputs).
 * Logs the call to ai_logs and throws AiError with a Danish, user-facing message on failure.
 */
export async function askClaudeJson<T>(opts: {
  type: string
  system: string
  prompt: string
  schema: Record<string, unknown>
  effort?: 'low' | 'medium' | 'high'
  image?: ImageInput
  logPrompt?: string
}): Promise<T> {
  // The API key lives in the server environment (.env), never in the database.
  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) throw new AiError('AI er ikke sat op: ANTHROPIC_API_KEY mangler i serverens .env.', 400)

  const model = getAiModel()
  const db = getDb()
  const logId = db.prepare(`INSERT INTO ai_logs (type, model, prompt) VALUES (?, ?, ?)`)
    .run(opts.type, model, opts.logPrompt ?? `${opts.system}\n\n${opts.prompt}`).lastInsertRowid
  const logResponse = (text: string) =>
    db.prepare(`UPDATE ai_logs SET response_preview = ? WHERE id = ?`).run(text.slice(0, 300), logId)

  const content: Anthropic.Beta.BetaContentBlockParam[] = []
  if (opts.image) {
    content.push({ type: 'image', source: { type: 'base64', media_type: opts.image.mediaType, data: opts.image.base64 } })
  }
  content.push({ type: 'text', text: opts.prompt })

  const client = new Anthropic({ apiKey })
  try {
    const response = await client.beta.messages.create({
      model,
      max_tokens: 16000,
      system: opts.system,
      messages: [{ role: 'user', content }],
      output_config: {
        effort: opts.effort ?? 'medium',
        format: { type: 'json_schema', schema: opts.schema },
      },
      ...(FALLBACK_MODELS.has(model)
        ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
        : {}),
    })

    if (response.stop_reason === 'refusal') {
      logResponse('FEJL: refusal')
      throw new AiError('AI\'en afviste forespørgslen. Prøv igen.', 502)
    }
    if (response.stop_reason === 'max_tokens') {
      logResponse('FEJL: max_tokens')
      throw new AiError('AI-svaret blev for langt. Prøv igen.', 502)
    }

    const text = response.content
      .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
      .map(b => b.text)
      .join('')
    logResponse(text)
    return JSON.parse(text) as T
  } catch (e) {
    if (e instanceof AiError) throw e
    logResponse(`FEJL: ${String(e).slice(0, 280)}`)
    throw toAiError(e)
  }
}

function toAiError(e: unknown): AiError {
  if (e instanceof Anthropic.AuthenticationError) {
    return new AiError('Claude API-nøglen er ugyldig. Tjek ANTHROPIC_API_KEY i serverens .env.', 401)
  }
  if (e instanceof Anthropic.PermissionDeniedError) {
    return new AiError('API-nøglen har ikke adgang til den valgte model. Vælg en anden model under Indstillinger.', 403)
  }
  if (e instanceof Anthropic.RateLimitError) {
    return new AiError('For mange AI-kald lige nu. Prøv igen om lidt.', 429)
  }
  if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) {
    return new AiError('Claude-kontoen mangler kredit. Tilføj kredit på platform.claude.com → Billing.', 402)
  }
  if (e instanceof Anthropic.APIConnectionError) {
    return new AiError('Kunne ikke forbinde til Claude. Tjek internetforbindelsen og prøv igen.', 503)
  }
  if (e instanceof SyntaxError) {
    return new AiError('Kunne ikke læse AI-svaret. Prøv igen.', 502)
  }
  return new AiError('AI-kaldet fejlede. Se AI-loggen under Indstillinger for detaljer.', 500)
}
