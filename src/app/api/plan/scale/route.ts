import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { askClaudeJson, hasAiKey } from '@/lib/ai'

const SCALE_SCHEMA = {
  type: 'object',
  properties: { ingredients: { type: 'array', items: { type: 'string' } } },
  required: ['ingredients'],
  additionalProperties: false,
}

export async function POST(req: NextRequest) {
  const db = getDb()
  const body = await req.json()
  const { name, ingredients } = body as { name: string; ingredients: string[] }

  const getS = (key: string) =>
    (db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined)?.value ?? ''

  // Without AI the unscaled ingredients are kept, so planning still works.
  if (!hasAiKey()) return NextResponse.json({ ingredients })

  const persons = (parseInt(getS('family_adults')) || 2) + (parseInt(getS('family_children')) || 0)

  const prompt = `Du har en opskrift på "${name}" til ${persons} personer (1 dag). Juster ingrediensmængderne så der er nok til 2 dage — altså at man laver dobbelt portion dag 1 og gemmer rester til dag 2.

Ingredienser til ${persons} personer / 1 dag:
${ingredients.map(i => `- ${i}`).join('\n')}

Regler:
- Primæringredienser (kød, fisk, pasta, ris, kartofler, bønner) fordobles
- Smaggivere (hvidløg, løg, krydderier, olie) øges med ca. 50%
- Væsker (bouillon, fløde, kokosmælk) fordobles

Returnér de justerede ingredienser på dansk, i samme rækkefølge og format (mængde + navn).`

  try {
    const result = await askClaudeJson<{ ingredients: string[] }>({
      type: 'scale',
      system: 'Du justerer ingrediensmængder i danske opskrifter. Svar altid på dansk.',
      prompt,
      schema: SCALE_SCHEMA,
      effort: 'low',
    })
    return NextResponse.json({ ingredients: result.ingredients })
  } catch {
    return NextResponse.json({ ingredients })
  }
}
