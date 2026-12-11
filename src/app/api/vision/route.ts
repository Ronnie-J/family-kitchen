import { NextRequest, NextResponse } from 'next/server'
import { AiError, askClaudeJson } from '@/lib/ai'

const SUPPORTED = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'] as const
const MAX_BYTES = 5 * 1024 * 1024

const CATEGORIES = ['kød', 'fisk', 'grønt', 'mejeri', 'desserter', 'andet']

const VISION_SCHEMA = {
  type: 'object',
  properties: {
    name: { type: 'string' },
    category: { type: 'string', enum: CATEGORIES },
  },
  required: ['name', 'category'],
  additionalProperties: false,
}

export async function POST(req: NextRequest) {
  const formData = await req.formData()
  const file = formData.get('image') as File | null
  if (!file) return NextResponse.json({ error: 'Ingen billed-data modtaget' }, { status: 400 })

  const mediaType = (file.type || 'image/jpeg') as typeof SUPPORTED[number]
  if (!SUPPORTED.includes(mediaType)) {
    return NextResponse.json({ error: 'Billedformatet understøttes ikke. Brug JPEG eller PNG.' }, { status: 415 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Billedet er for stort (maks 5 MB).' }, { status: 413 })
  }

  const base64 = Buffer.from(await file.arrayBuffer()).toString('base64')
  const prompt = `Identificer madvareproduktet på billedet. Giv produktets navn på dansk og vælg den kategori, der passer bedst (${CATEGORIES.join(', ')}). Hvis du ikke kan identificere produktet sikkert, så gæt ud fra hvad du ser.`

  try {
    const result = await askClaudeJson<{ name: string; category: string }>({
      type: 'vision',
      system: 'Du identificerer madvarer ud fra billeder for en dansk families lagerliste. Svar på dansk.',
      prompt,
      schema: VISION_SCHEMA,
      effort: 'low',
      image: { mediaType, base64 },
      logPrompt: `[Billedanalyse – base64 billede]\n\n${prompt}`,
    })
    return NextResponse.json(result)
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status })
    return NextResponse.json({ error: 'Billedanalyse fejlede.' }, { status: 500 })
  }
}
