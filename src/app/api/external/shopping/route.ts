import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { requireDashboardToken } from '@/lib/externalAuth'
import { getShoppingCatalog, SHOPPING_CATEGORIES } from '@/lib/shoppingCatalog'
import { addManualItem, getSettingItems, getShoppingItems, getShoppingWeekStart } from '@/lib/shoppingList'

/**
 * For the kitchen wall dashboard (token: KITCHEN_DASHBOARD_TOKEN).
 * GET: the shopping list (only items not checked off) and the catalogue of usual items.
 */
export async function GET(req: NextRequest) {
  const denied = requireDashboardToken(req)
  if (denied) return denied
  const db = getDb()
  const week = getShoppingWeekStart()
  const rows = getShoppingItems(db, week).filter(i => !i.is_checked)
  const items = [...getSettingItems(db, rows), ...rows].map(i => ({
    id: i.id,
    name: i.name,
    quantity: i.quantity,
    category: i.category,
    source: i.source === 'plan' ? 'plan' : 'manual',
    permanent: i.is_permanent === 1,
  }))
  return NextResponse.json({ week_start: week, items, catalog: getShoppingCatalog(db) })
}

/** POST { name, category? }: add an item by hand (no week; stays until checked off). An existing unchecked item is reused. */
export async function POST(req: NextRequest) {
  const denied = requireDashboardToken(req)
  if (denied) return denied
  const body = (await req.json().catch(() => null)) as { name?: unknown; category?: unknown } | null
  const name = typeof body?.name === 'string' ? body.name.trim() : ''
  if (!name || name.length > 80) return NextResponse.json({ error: 'Navn skal være 1-80 tegn' }, { status: 400 })
  const category = typeof body?.category === 'string' ? body.category : null
  if (category !== null && !SHOPPING_CATEGORIES.some(c => c.id === category)) return NextResponse.json({ error: 'Ukendt kategori' }, { status: 400 })
  const { item, created } = addManualItem(getDb(), name, null, category)
  return NextResponse.json({ id: item.id, name: item.name, created }, { status: created ? 201 : 200 })
}
