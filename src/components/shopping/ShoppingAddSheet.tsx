'use client'

import { useState } from 'react'
import { Check, ChevronLeft, X } from 'lucide-react'
import { shoppingCategoryIcons } from './categoryIcons'

export type CatalogCategory = { id: string; name: string; items: string[] }
export type ShopPick = { name: string; category: string | null }

const norm = (s: string) => s.trim().toLocaleLowerCase('da')

/** Catalogue items matching the typed text (prefix matches first, then substring), at most `max`. */
function suggestions(catalog: CatalogCategory[], text: string, max = 12): ShopPick[] {
  const q = norm(text)
  if (!q) return []
  const all = catalog.flatMap(c => c.items.map(name => ({ name, category: c.id })))
  const starts = all.filter(i => norm(i.name).startsWith(q))
  const contains = all.filter(i => !norm(i.name).startsWith(q) && norm(i.name).includes(q))
  const seen = new Set<string>()
  return [...starts, ...contains].filter(i => !seen.has(norm(i.name)) && seen.add(norm(i.name))).slice(0, max)
}

/**
 * "Tilføj vare" as a bottom sheet (same flow as the kitchen wall dashboard): tap a category, tap items,
 * or type to search/add a free-text item. Picks collect in the footer and are added with one tap.
 */
export default function ShoppingAddSheet({
  catalog,
  onList,
  onClose,
  onSubmit,
}: {
  catalog: CatalogCategory[]
  /** Lower-cased names already (unchecked) on the list. */
  onList: Set<string>
  onClose: () => void
  onSubmit: (picks: ShopPick[]) => Promise<void>
}) {
  const [text, setText] = useState('')
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [picked, setPicked] = useState<ShopPick[]>([])
  const [busy, setBusy] = useState(false)
  const category = catalog.find(c => c.id === categoryId)

  const isPicked = (name: string) => picked.some(p => norm(p.name) === norm(name))
  const toggle = (p: ShopPick) =>
    setPicked(list => (isPicked(p.name) ? list.filter(x => norm(x.name) !== norm(p.name)) : [...list, p]))

  const addTyped = () => {
    const name = text.trim().replace(/\s+/g, ' ').slice(0, 80)
    if (!name) return
    const known = suggestions(catalog, name, 50).find(s => norm(s.name) === norm(name))
    if (!isPicked(name)) {
      setPicked(list => [...list, known ?? { name: name.charAt(0).toLocaleUpperCase('da') + name.slice(1), category: null }])
    }
    setText('')
  }

  const submit = async () => {
    if (!picked.length) return
    setBusy(true)
    try {
      await onSubmit(picked)
    } finally {
      setBusy(false)
    }
  }

  const chip = (p: ShopPick) => {
    const already = onList.has(norm(p.name))
    const on = isPicked(p.name)
    return (
      <button
        key={p.name}
        type="button"
        disabled={already}
        onClick={() => toggle(p)}
        className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[15px] font-medium border transition-colors active:scale-95 ${
          on
            ? 'bg-orange-500 border-orange-500 text-white'
            : already
              ? 'bg-stone-50 border-stone-100 text-stone-400'
              : 'bg-white border-stone-200 text-stone-700'
        }`}
      >
        {(on || already) && <Check size={14} />}
        {p.name}
        {already && <span className="text-[11px] font-normal">på listen</span>}
      </button>
    )
  }

  const typed = text.trim()
  const matches = suggestions(catalog, typed)

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-end md:items-center justify-center md:p-4 safe-top" onClick={onClose}>
      <div
        className="bg-white w-full md:max-w-lg rounded-t-2xl md:rounded-2xl flex flex-col h-[85dvh] md:h-[80vh] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        {/* Header + search */}
        <div className="p-4 pb-3 border-b border-stone-100 space-y-3 shrink-0">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-stone-800">Tilføj vare</h2>
            <button onClick={onClose} className="p-1.5 -mr-1.5 hover:bg-stone-100 rounded-lg" aria-label="Luk">
              <X size={20} />
            </button>
          </div>
          <form
            className="relative"
            onSubmit={e => {
              e.preventDefault()
              addTyped()
            }}
          >
            <input
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Skriv en vare, eller vælg nedenfor"
              maxLength={80}
              enterKeyHint="done"
              autoComplete="off"
              aria-label="Vare"
              className="w-full border border-stone-200 rounded-xl pl-3 pr-9 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
            {typed && (
              <button
                type="button"
                onClick={() => setText('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-stone-400"
                aria-label="Ryd"
              >
                <X size={16} />
              </button>
            )}
          </form>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {typed ? (
            <div className="flex flex-wrap gap-2">
              {matches.map(chip)}
              {!matches.some(m => norm(m.name) === norm(typed)) && (
                <button
                  type="button"
                  onClick={addTyped}
                  className="px-3.5 py-2.5 rounded-xl text-[15px] font-medium border border-dashed border-orange-300 text-orange-600 bg-orange-50"
                >
                  + Tilføj “{typed}”
                </button>
              )}
            </div>
          ) : category ? (
            <>
              <button
                type="button"
                onClick={() => setCategoryId(null)}
                className="flex items-center gap-1 text-sm text-stone-500 mb-2 -ml-1"
              >
                <ChevronLeft size={16} /> Alle kategorier
              </button>
              <h3 className="font-semibold text-stone-800 mb-3">{category.name}</h3>
              <div className="flex flex-wrap gap-2">{category.items.map(name => chip({ name, category: category.id }))}</div>
            </>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {catalog.map(c => {
                const icon = shoppingCategoryIcons[c.id]
                const count = picked.filter(p => p.category === c.id).length
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCategoryId(c.id)}
                    className="relative flex flex-col items-center justify-center gap-1.5 rounded-xl border border-stone-100 bg-stone-50 px-1 py-3 text-xs font-medium text-stone-700 text-center leading-tight active:scale-95 transition-transform"
                  >
                    <span className="text-[28px]" style={{ color: icon?.color ?? '#f97316' }}>
                      {icon && <icon.Icon />}
                    </span>
                    {c.name}
                    {count > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-[1.25rem] h-5 px-1 rounded-full bg-orange-500 text-white text-[11px] font-bold flex items-center justify-center">
                        {count}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer: picks + submit */}
        <div
          className="border-t border-stone-100 p-4 pt-3 space-y-3 shrink-0"
          style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom, 0px))' }}
        >
          {picked.length > 0 && (
            <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
              {picked.map(p => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => toggle(p)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-orange-50 text-orange-700 text-sm"
                  aria-label={`Fjern ${p.name} fra valget`}
                >
                  {p.name} <X size={12} />
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={submit}
            disabled={!picked.length || busy}
            className="w-full bg-orange-500 text-white py-3 rounded-xl font-semibold text-sm hover:bg-orange-600 disabled:opacity-40"
          >
            {busy
              ? 'Sætter på …'
              : picked.length === 0
                ? 'Vælg varer'
                : picked.length === 1
                  ? 'Sæt 1 vare på listen'
                  : `Sæt ${picked.length} varer på listen`}
          </button>
        </div>
      </div>
    </div>
  )
}
