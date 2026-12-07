import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { requireDashboardToken } from '@/lib/externalAuth'

/** DELETE: remove an item from the list (kitchen wall dashboard). Permanent items are edited in FamilyKitchen. */
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireDashboardToken(req)
  if (denied) return denied
  const id = Number((await params).id)
  if (!Number.isInteger(id) || id <= 0) return NextResponse.json({ error: 'Faste varer rettes i FamilyKitchen' }, { status: 400 })
  const db = getDb()
  const item = db.prepare('SELECT is_permanent FROM shopping_items WHERE id = ?').get(id) as { is_permanent: number } | undefined
  if (!item) return NextResponse.json({ error: 'Varen findes ikke' }, { status: 404 })
  if (item.is_permanent) return NextResponse.json({ error: 'Faste varer rettes i FamilyKitchen' }, { status: 400 })
  db.prepare('DELETE FROM shopping_items WHERE id = ?').run(id)
  return NextResponse.json({ ok: true })
}
