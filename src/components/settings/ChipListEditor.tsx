'use client'

import { useState } from 'react'
import { Plus, X } from 'lucide-react'

type Props = {
  label: string
  items: string[]
  onChange: (items: string[]) => void
}

const same = (a: string, b: string) => a.localeCompare(b, 'da', { sensitivity: 'base' }) === 0

/** A list edited as removable chips plus an input to add new ones (Enter or +). */
export default function ChipListEditor({ label, items, onChange }: Props) {
  const [draft, setDraft] = useState('')

  const add = () => {
    const name = draft.trim()
    if (!name) return
    if (!items.some(i => same(i, name))) onChange([...items, name])
    setDraft('')
  }

  return (
    <div>
      <div className="text-xs font-medium text-stone-500 uppercase tracking-wide mb-2">
        {label} <span className="normal-case font-normal text-stone-400">({items.length})</span>
      </div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {items.map(item => (
          <span key={item} className="inline-flex items-center gap-1 pl-2.5 pr-1 py-1 rounded-full bg-orange-50 text-orange-700 text-sm">
            {item}
            <button
              onClick={() => onChange(items.filter(i => i !== item))}
              aria-label={`Fjern ${item}`}
              className="p-0.5 rounded-full text-orange-400 hover:bg-orange-100 hover:text-orange-700"
            >
              <X size={13} />
            </button>
          </span>
        ))}
        {items.length === 0 && <span className="text-xs text-stone-400">Ingen varer endnu</span>}
      </div>
      <div className="flex gap-1.5">
        <input
          value={draft}
          onChange={e => setDraft(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); add() } }}
          placeholder="Tilføj vare..."
          className="flex-1 min-w-0 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
        />
        <button
          onClick={add}
          disabled={!draft.trim()}
          aria-label="Tilføj"
          className="px-3 rounded-xl bg-stone-100 text-stone-600 hover:bg-stone-200 disabled:opacity-40"
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  )
}
