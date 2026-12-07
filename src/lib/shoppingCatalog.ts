import type Database from 'better-sqlite3'

/**
 * Catalogue of items the family usually buys, grouped by category. Used by the kitchen wall dashboard
 * ("Tilføj til indkøb": tap a category, then an item). Each category is stored as a newline-separated
 * setting `shopping_catalog_<id>` and edited under Settings. The ids are stable (the dashboard draws an icon per id).
 */
export const SHOPPING_CATEGORIES = [
  { id: 'groent', name: 'Grøntsager', items: ['Gulerødder', 'Løg', 'Rødløg', 'Hvidløg', 'Kartofler', 'Agurk', 'Tomater', 'Peberfrugt', 'Broccoli', 'Salat', 'Squash', 'Champignon', 'Porrer', 'Ingefær'] },
  { id: 'frugt', name: 'Frugt', items: ['Bananer', 'Æbler', 'Pærer', 'Appelsiner', 'Clementiner', 'Vindruer', 'Citroner', 'Blåbær'] },
  { id: 'mejeri', name: 'Mejeri og æg', items: ['Mælk', 'Letmælk', 'Skyr', 'Yoghurt', 'Smør', 'Ost', 'Revet ost', 'Fløde', 'Creme fraiche', 'Æg'] },
  { id: 'brod', name: 'Brød og morgenmad', items: ['Rugbrød', 'Toastbrød', 'Boller', 'Knækbrød', 'Havregryn', 'Müsli', 'Cornflakes', 'Marmelade', 'Nutella'] },
  { id: 'kod', name: 'Kød, fisk og pålæg', items: ['Hakket oksekød', 'Kyllingebryst', 'Bacon', 'Medister', 'Laks', 'Leverpostej', 'Skinke', 'Spegepølse', 'Pålæg'] },
  { id: 'kolonial', name: 'Kolonial', items: ['Pasta', 'Ris', 'Mel', 'Sukker', 'Hakkede tomater', 'Bouillon', 'Olivenolie', 'Rapsolie', 'Tun', 'Kokosmælk', 'Linser'] },
  { id: 'krydderier', name: 'Krydderier', items: ['Salt', 'Peber', 'Paprika', 'Karry', 'Oregano', 'Kanel', 'Spidskommen'] },
  { id: 'saucer', name: 'Saucer og dressinger', items: ['Ketchup', 'Remoulade', 'Mayonnaise', 'Sennep', 'Soja', 'Pesto', 'Dressing'] },
  { id: 'frost', name: 'Frost', items: ['Ærter', 'Majs', 'Frosne bær', 'Pommes frites', 'Fiskefrikadeller', 'Spinat', 'Is'] },
  { id: 'drikke', name: 'Drikke', items: ['Kaffe', 'Te', 'Juice', 'Danskvand', 'Saft'] },
  { id: 'snacks', name: 'Snacks og slik', items: ['Chips', 'Popcorn', 'Slik', 'Chokolade', 'Kiks', 'Nødder'] },
  { id: 'rengoring', name: 'Rengøring og hjem', items: ['Opvasketabs', 'Opvaskemiddel', 'Vaskemiddel', 'Skyllemiddel', 'Køkkenrulle', 'Toiletpapir', 'Affaldsposer', 'Svampe', 'Bagepapir', 'Fryseposer'] },
  { id: 'pleje', name: 'Personlig pleje', items: ['Tandpasta', 'Shampoo', 'Balsam', 'Håndsæbe', 'Deodorant', 'Plastre'] },
] as const

export type ShoppingCategoryId = (typeof SHOPPING_CATEGORIES)[number]['id']

export const catalogKey = (id: string) => `shopping_catalog_${id}`

/** Seed the default catalogue (only keys that do not exist yet, so edits are kept). */
export function seedShoppingCatalog(db: Database.Database) {
  const insert = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)')
  for (const c of SHOPPING_CATEGORIES) insert.run(catalogKey(c.id), c.items.join('\n'))
}

/** The catalogue as stored in settings. */
export function getShoppingCatalog(db: Database.Database) {
  const get = db.prepare('SELECT value FROM settings WHERE key = ?')
  return SHOPPING_CATEGORIES.map(c => {
    const value = (get.get(catalogKey(c.id)) as { value: string } | undefined)?.value ?? ''
    return { id: c.id, name: c.name, items: value.split('\n').map(s => s.trim()).filter(Boolean) }
  })
}
