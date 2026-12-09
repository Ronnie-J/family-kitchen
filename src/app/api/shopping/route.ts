import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { addManualItem, getSettingItems, getShoppingItems, getShoppingWeekStart } from '@/lib/shoppingList'
import { SHOPPING_CATEGORIES, getShoppingCatalog } from '@/lib/shoppingCatalog'

export async function GET(req: NextRequest) {
  const db = getDb()
  const week = req.nextUrl.searchParams.get('week') || getShoppingWeekStart()

  const items = getShoppingItems(db, week)
  const settingItems = getSettingItems(db, items)

  return NextResponse.json({ week_start: week, items: [...settingItems, ...items], catalog: getShoppingCatalog(db) })
}

export async function POST(req: NextRequest) {
  const db = getDb()
  const body = await req.json()
  const { name, quantity, is_permanent = false } = body
  const category = SHOPPING_CATEGORIES.some(c => c.id === body.category) ? body.category as string : null

  if (!name?.trim()) return NextResponse.json({ error: 'Navn er påkrævet' }, { status: 400 })

  if (is_permanent) {
    const result = db.prepare(`
      INSERT INTO shopping_items (name, quantity, week_start, is_permanent, source) VALUES (?, ?, NULL, 1, 'manual')
    `).run(name.trim(), quantity || null)
    return NextResponse.json(db.prepare('SELECT * FROM shopping_items WHERE id = ?').get(result.lastInsertRowid), { status: 201 })
  }

  // Added by hand: belongs to no week and stays until checked off.
  const { item, created } = addManualItem(db, name.trim(), quantity || null, category)
  return NextResponse.json(item, { status: created ? 201 : 200 })
}

export async function PUT(req: NextRequest) {
  const db = getDb()
  const body = await req.json()
  const { week_start, action } = body

  const week = week_start || getShoppingWeekStart()

  if (action === 'generate') {
    const plan = db.prepare(`
      SELECT meal_ingredients FROM weekly_plan
      WHERE week_start = ? AND status NOT IN ('eaten_out', 'no_cooking') AND meal_name IS NOT NULL
    `).all(week) as { meal_ingredients: string }[]

    const inventory = db.prepare(`
      SELECT name FROM inventory_items WHERE removed_at IS NULL
    `).all() as { name: string }[]
    const inventoryNames = inventory.map(i => i.name.toLowerCase())

    // Only the plan's own items are replaced; items added by hand are kept.
    db.prepare(`DELETE FROM shopping_items WHERE week_start = ? AND is_permanent = 0 AND source = 'plan'`).run(week)

    const addedIngredients = new Set<string>()
    for (const entry of plan) {
      try {
        const ingredients: string[] = JSON.parse(entry.meal_ingredients || '[]')
        for (const ing of ingredients) {
          const ingLower = ing.toLowerCase()
          const alreadyInStock = inventoryNames.some(n => ingLower.includes(n) || n.includes(ingLower.split(' ')[0]))
          if (!alreadyInStock && !addedIngredients.has(ingLower)) {
            addedIngredients.add(ingLower)
            db.prepare(`INSERT INTO shopping_items (name, week_start, source) VALUES (?, ?, 'plan')`).run(ing, week)
          }
        }
      } catch { /* skip */ }
    }

    return NextResponse.json({ ok: true, generated: addedIngredients.size })
  }

  return NextResponse.json({ error: 'Ukendt handling' }, { status: 400 })
}
