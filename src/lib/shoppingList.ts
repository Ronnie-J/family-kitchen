import type Database from 'better-sqlite3'
import type { ShoppingItem } from '@/lib/db'

/**
 * The week the shopping list is for. The family shops on Saturday or Sunday for the coming week, so from Saturday
 * it is the next week (the meal plan made at the weekend is for that week). Monday-Friday it is the current week.
 * Local date fields (not toISOString, which is UTC).
 */
export function getShoppingWeekStart(date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const day = d.getDay() // 0 = Sunday, 6 = Saturday
  const toMonday = day === 6 ? 2 : day === 0 ? 1 : 1 - day
  d.setDate(d.getDate() + toMonday)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Checked items added by hand stay visible this long (so a mis-tap in the shop can be undone), then they are gone. */
export const CHECKED_VISIBLE_HOURS = 6

/**
 * The shopping list for a week:
 * - items from the meal plan (source 'plan') belong to the week,
 * - items added by hand (source 'manual') belong to no week and stay until checked off,
 * - permanent items (is_permanent = 1, source 'permanent') get a row per shopping week from the
 *   `permanent_shopping_items` setting, so checking one off is saved and the next week starts unchecked.
 */
export function getShoppingItems(db: Database.Database, week: string): ShoppingItem[] {
  syncPermanentItems(db, week)
  return db.prepare(`
    SELECT * FROM shopping_items
    WHERE (is_permanent = 1 AND week_start = ?)
       OR (source = 'plan' AND week_start = ?)
       OR (source = 'manual' AND (is_checked = 0 OR checked_at >= datetime('now', 'localtime', ?)))
    ORDER BY is_permanent DESC, is_checked ASC, name ASC
  `).all(week, week, `-${CHECKED_VISIBLE_HOURS} hours`) as ShoppingItem[]
}

/** The names in the `permanent_shopping_items` setting. */
export function getPermanentNames(db: Database.Database): string[] {
  const value = (db.prepare('SELECT value FROM settings WHERE key = ?').get('permanent_shopping_items') as { value: string } | undefined)?.value ?? ''
  return value.split('\n').map(s => s.trim()).filter(Boolean)
}

/**
 * Make the week's permanent rows match the setting: add missing items (unchecked), remove items no longer in the
 * setting, and drop rows from earlier weeks (their check marks no longer matter).
 */
export function syncPermanentItems(db: Database.Database, week: string) {
  const names = getPermanentNames(db)
  db.transaction(() => {
    db.prepare(`DELETE FROM shopping_items WHERE is_permanent = 1 AND week_start < ?`).run(week)
    const rows = db.prepare(`SELECT id, name FROM shopping_items WHERE is_permanent = 1 AND week_start = ?`).all(week) as { id: number; name: string }[]
    for (const row of rows) {
      if (!names.some(n => same(n, row.name))) db.prepare('DELETE FROM shopping_items WHERE id = ?').run(row.id)
    }
    const insert = db.prepare(`INSERT INTO shopping_items (name, week_start, is_permanent, source) VALUES (?, ?, 1, 'permanent')`)
    for (const name of names) {
      if (!rows.some(r => same(r.name, name))) insert.run(name, week)
    }
  })()
}

/** Danish-aware comparison (SQLite's lower() only knows ASCII, so "Æg" and "æg" would differ). */
const same = (a: string, b: string) => a.trim().toLocaleLowerCase('da') === b.trim().toLocaleLowerCase('da')

/**
 * Add an item by hand (no week). If the same item is already on the list and not checked off (also a permanent
 * item), that one is returned instead: no duplicates when two people add milk.
 */
export function addManualItem(db: Database.Database, name: string, quantity: string | null, category: string | null): { item: Pick<ShoppingItem, 'id' | 'name'>; created: boolean } {
  const open = getShoppingItems(db, getShoppingWeekStart()).filter(i => !i.is_checked && i.source !== 'plan')
  const existing = open.find(i => same(i.name, name))
  if (existing) return { item: existing, created: false }
  const result = db.prepare(`
    INSERT INTO shopping_items (name, quantity, week_start, is_permanent, source, category) VALUES (?, ?, NULL, 0, 'manual', ?)
  `).run(name, quantity, category)
  return { item: db.prepare('SELECT * FROM shopping_items WHERE id = ?').get(result.lastInsertRowid) as ShoppingItem, created: true }
}
