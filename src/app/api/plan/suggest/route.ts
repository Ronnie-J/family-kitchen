import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { AiError, askClaudeJson } from '@/lib/ai'

type Suggestion = {
  name: string
  description: string
  prep_time: number
  ingredients: string[]
  recipe: string[]
  uses_inventory: boolean
}

const SUGGESTION_SCHEMA = {
  type: 'object',
  properties: {
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          prep_time: { type: 'integer' },
          ingredients: { type: 'array', items: { type: 'string' } },
          recipe: { type: 'array', items: { type: 'string' } },
          uses_inventory: { type: 'boolean' },
        },
        required: ['name', 'description', 'prep_time', 'ingredients', 'recipe', 'uses_inventory'],
        additionalProperties: false,
      },
    },
  },
  required: ['suggestions'],
  additionalProperties: false,
}

const SYSTEM = `Du er en familiekogebog-assistent, der foreslår aftensmad til en dansk familie.

- Alle navne, beskrivelser, ingredienser og trin skrives på dansk.
- Ingrediensmængder afpasses præcis til det antal personer, familieprofilen angiver.
- "ingredients" er strenge med mængde + navn, fx "500g pasta" eller "3 fed hvidløg".
- "recipe" er 4-8 korte trin, der beskriver fremgangsmåden.
- "description" er 2-3 appetitlige sætninger.
- "prep_time" er den samlede tid i minutter.
- "uses_inventory" er true, hvis retten bruger noget fra familiens lager.
- Prioritér retter, der bruger det, der allerede er på lager.
- Varier mellem hurtige hverdagsretter og lidt mere festlige retter til weekenden.
- Respektér familiens allergier og præferencer nøje.`

export async function POST(req: NextRequest) {
  const db = getDb()
  const body = await req.json()
  const { days = 5 } = body

  const getS = (key: string) => (db.prepare('SELECT value FROM settings WHERE key = ?').get(key) as { value: string } | undefined)?.value ?? ''

  const inventory = db.prepare(`
    SELECT name, category, quantity, location FROM inventory_items
    WHERE removed_at IS NULL ORDER BY location, category, name
  `).all() as { name: string; category: string; quantity: string; location: string }[]

  const recentHistory = db.prepare(`
    SELECT meal_name, made_at FROM meal_history
    WHERE made_at >= date('now', '-14 days', 'localtime')
    ORDER BY made_at DESC
  `).all() as { meal_name: string; made_at: string }[]

  const favorites = db.prepare(`
    SELECT name, avg_rating FROM meals
    WHERE is_favorite = 1 AND exclude_from_suggestions = 0
    ORDER BY avg_rating DESC LIMIT 10
  `).all() as { name: string; avg_rating: number }[]

  const excluded = db.prepare(`
    SELECT name FROM meals WHERE exclude_from_suggestions = 1 ORDER BY name
  `).all() as { name: string }[]

  const adults = getS('family_adults')
  const children = getS('family_children')
  const childAges = getS('family_children_ages')
  const allergies = getS('allergies')
  const kitchenType = getS('kitchen_type')
  const aiPreferences = getS('ai_preferences')

  const freezerItems = inventory.filter(i => i.location === 'freezer')
  const pantryItems = inventory.filter(i => i.location === 'pantry')
  const listItems = (items: typeof inventory) => items.length > 0
    ? items.map(i => `- ${i.name} (${i.category})${i.quantity ? ` – ${i.quantity}` : ''}`).join('\n')
    : 'Tomt'

  const persons = (parseInt(adults) || 2) + (parseInt(children) || 0)

  const prompt = `Foreslå ${days} forskellige middagsretter.

FAMILIEPROFIL:
- ${adults} voksne og ${children} børn (alder: ${childAges || 'ikke angivet'}) = ${persons} personer i alt
- Allergier/præferencer: ${allergies || 'ingen'}
- Køkkentype: ${kitchenType}
- Madpræferencer: ${aiPreferences || 'ingen angivet'}

LAGER – FRYSER:
${listItems(freezerItems)}

LAGER – SPISEKAMMER:
${listItems(pantryItems)}

SENESTE RETTER (undgå gentagelse — lavet inden for 14 dage):
${recentHistory.length > 0 ? recentHistory.map(h => `- ${h.meal_name} (${h.made_at.split(/[T ]/)[0]})`).join('\n') : 'Ingen historik'}

FAVORITTER (forsøg at inkludere 1-2):
${favorites.length > 0 ? favorites.map(f => `- ${f.name} (${f.avg_rating.toFixed(1)}★)`).join('\n') : 'Ingen favoritter endnu'}

FORESLÅ IKKE (familien vil ikke have dem igen):
${excluded.length > 0 ? excluded.map(e => `- ${e.name}`).join('\n') : 'Ingen'}

Alle ingrediensmængder skal være til præcis ${persons} personer.`

  try {
    const { suggestions } = await askClaudeJson<{ suggestions: Suggestion[] }>({
      type: 'suggest',
      system: SYSTEM,
      prompt,
      schema: SUGGESTION_SCHEMA,
      effort: 'medium',
    })

    const unsplashKey = process.env.UNSPLASH_ACCESS_KEY
    const enriched = await Promise.all(suggestions.map(async s => {
      let image_url: string | null = null
      if (unsplashKey) {
        try {
          const imgRes = await fetch(
            `https://api.unsplash.com/photos/random?query=${encodeURIComponent(s.name + ' food')}&orientation=landscape`,
            { headers: { Authorization: `Client-ID ${unsplashKey}` } }
          )
          const imgData = await imgRes.json() as { urls?: { regular: string } }
          image_url = imgData.urls?.regular || null
        } catch { /* no image */ }
      }
      return { ...s, recipe: s.recipe || [], image_url }
    }))

    return NextResponse.json({ suggestions: enriched })
  } catch (e) {
    if (e instanceof AiError) return NextResponse.json({ error: e.message }, { status: e.status })
    return NextResponse.json({ error: 'AI-forslag fejlede.' }, { status: 500 })
  }
}
