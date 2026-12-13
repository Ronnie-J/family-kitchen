'use client'

import { useState, useEffect } from 'react'
import { Plus, RefreshCw, Send, Trash2, Check } from 'lucide-react'
import type { ShoppingItem } from '@/lib/db'
import ShoppingAddSheet, { type CatalogCategory, type ShopPick } from './ShoppingAddSheet'

/** ISO week number of a Monday (YYYY-MM-DD): the week of its Thursday, counted from 1 January of that year. */
function weekNumber(weekStart: string) {
  const [y, m, d] = weekStart.split('-').map(Number)
  const thursday = Date.UTC(y, m - 1, d + 3)
  const jan1 = Date.UTC(new Date(thursday).getUTCFullYear(), 0, 1)
  return Math.floor((thursday - jan1) / 86400000 / 7) + 1
}

export default function ShoppingPage() {
  // The server decides the week (from Saturday: the coming week, since the family shops at the weekend)
  const [weekStart, setWeekStart] = useState<string | null>(null)
  const [items, setItems] = useState<ShoppingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [sending, setSending] = useState(false)
  const [catalog, setCatalog] = useState<CatalogCategory[]>([])
  const [showAdd, setShowAdd] = useState(false)
  const [sendResult, setSendResult] = useState<string | null>(null)

  const load = async () => {
    setLoading(true)
    const res = await fetch('/api/shopping')
    const data = await res.json()
    setItems(data.items)
    setWeekStart(data.week_start)
    setCatalog(data.catalog ?? [])
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const generate = async () => {
    setGenerating(true)
    const res = await fetch('/api/shopping', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'generate' }),
    })
    const data = await res.json()
    setGenerating(false)
    load()
  }

  const addItems = async (picks: ShopPick[]) => {
    await Promise.all(picks.map(p => fetch('/api/shopping', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: p.name, category: p.category }),
    })))
    setShowAdd(false)
    load()
  }

  const toggle = async (id: number, checked: boolean) => {
    await fetch(`/api/shopping/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_checked: checked }),
    })
    setItems(prev => prev.map(i => i.id === id ? { ...i, is_checked: checked ? 1 : 0 } : i))
  }

  const remove = async (id: number) => {
    await fetch(`/api/shopping/${id}`, { method: 'DELETE' })
    load()
  }

  const sendTelegram = async () => {
    setSending(true)
    const res = await fetch('/api/telegram/send', { method: 'POST' })
    const data = await res.json()
    setSending(false)
    setSendResult(data.ok ? 'Besked sendt til Telegram!' : `Fejl: ${data.error}`)
    setTimeout(() => setSendResult(null), 4000)
  }

  const unchecked = items.filter(i => !i.is_checked)
  const checked = items.filter(i => i.is_checked)
  const permanent = items.filter(i => i.is_permanent)
  const weekly = items.filter(i => !i.is_permanent)

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-800">Indkøb</h1>
          {weekStart && <p className="text-xs text-stone-400">Madplanens varer: uge {weekNumber(weekStart)}</p>}
        </div>
        <div className="flex gap-2">
          <button
            onClick={generate}
            disabled={generating}
            className="flex items-center gap-1.5 border border-stone-200 bg-white text-stone-700 px-3 py-2 rounded-xl text-sm font-medium hover:bg-stone-50 disabled:opacity-50"
          >
            <RefreshCw size={14} className={generating ? 'animate-spin' : ''} />
            {generating ? '...' : 'Fra plan'}
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 bg-orange-500 text-white px-3 py-2 rounded-xl text-sm font-semibold hover:bg-orange-600"
          >
            <Plus size={15} /> Tilføj
          </button>
        </div>
      </div>

      {sendResult && (
        <div className={`mb-4 px-4 py-3 rounded-xl text-sm font-medium ${sendResult.includes('Fejl') ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
          {sendResult}
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-stone-400">Indlæser...</div>
      ) : items.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-stone-400 text-sm">Indkøbslisten er tom</p>
          <button onClick={generate} className="mt-2 text-orange-500 text-sm">Generer fra ugeplanen</button>
        </div>
      ) : (
        <div className="space-y-4">
          {unchecked.length > 0 && (
            <div className="space-y-2">
              {unchecked.map(item => (
                <div key={item.id} className="bg-white rounded-xl border border-stone-100 px-4 py-3 flex items-center gap-3">
                  <button
                    onClick={() => toggle(item.id, true)}
                    className="w-5 h-5 rounded-full border-2 border-stone-300 hover:border-orange-400 transition-colors shrink-0 flex items-center justify-center"
                  />
                  <div className="flex-1 min-w-0">
                    <span className="text-stone-800 text-sm">{item.name}</span>
                    {item.quantity && <span className="text-stone-400 text-xs ml-1.5">({item.quantity})</span>}
                    {item.is_permanent ? <span className="ml-2 text-xs text-stone-400 bg-stone-100 px-1.5 py-0.5 rounded">Fast</span> : null}
                  </div>
                  {!item.is_permanent && (
                    <button onClick={() => remove(item.id)} className="text-stone-300 hover:text-red-400 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {checked.length > 0 && (
            <div>
              <div className="text-xs font-medium text-stone-400 uppercase tracking-wide px-1 mb-2">Fundet ({checked.length})</div>
              <div className="space-y-2">
                {checked.map(item => (
                  <div key={item.id} className="bg-stone-50 rounded-xl border border-stone-100 px-4 py-3 flex items-center gap-3">
                    <button
                      onClick={() => toggle(item.id, false)}
                      className="w-5 h-5 rounded-full bg-green-400 flex items-center justify-center shrink-0"
                    >
                      <Check size={12} className="text-white" />
                    </button>
                    <span className="flex-1 text-stone-400 line-through text-sm">{item.name}</span>
                    {!item.is_permanent && (
                      <button onClick={() => remove(item.id)} className="text-stone-300 hover:text-red-400"><Trash2 size={14} /></button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Send to Telegram */}
      <div className="mt-6 pt-4 border-t border-stone-100">
        <button
          onClick={sendTelegram}
          disabled={sending}
          className="w-full flex items-center justify-center gap-2 py-3 bg-[#0088cc] text-white rounded-xl font-semibold text-sm hover:bg-[#0077bb] disabled:opacity-50 transition-colors"
        >
          <Send size={16} />
          {sending ? 'Sender...' : 'Send ugeplanen til Telegram'}
        </button>
      </div>

      {showAdd && (
        <ShoppingAddSheet
          catalog={catalog}
          onList={new Set(items.filter(i => !i.is_checked).map(i => i.name.trim().toLocaleLowerCase('da')))}
          onClose={() => setShowAdd(false)}
          onSubmit={addItems}
        />
      )}
    </div>
  )
}
