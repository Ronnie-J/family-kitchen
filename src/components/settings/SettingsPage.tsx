'use client'

import { useState, useEffect } from 'react'
import { Save, Check, ChevronDown, ChevronUp, Trash2, CircleCheck, CircleAlert } from 'lucide-react'
import { SHOPPING_CATEGORIES, catalogKey } from '@/lib/shoppingCatalog'
import { AI_MODELS, DEFAULT_AI_MODEL } from '@/lib/aiModels'
import ChipListEditor from './ChipListEditor'

type Settings = Record<string, string>

type AiLog = {
  id: number
  sent_at: string
  type: string
  model: string
  prompt: string
  response_preview: string | null
}

const LOG_TYPES: Record<string, { label: string; className: string }> = {
  suggest: { label: 'Forslag', className: 'bg-orange-50 text-orange-600' },
  scale: { label: '2 dage', className: 'bg-amber-50 text-amber-700' },
  vision: { label: 'Foto', className: 'bg-blue-50 text-blue-600' },
}

const splitList = (value: string | undefined) => (value ?? '').split('\n').map(s => s.trim()).filter(Boolean)

function EnvStatus({ ok, okText, missingText }: { ok: boolean; okText: string; missingText: string }) {
  return (
    <div className={`mb-3 flex items-start gap-2 px-3 py-2.5 rounded-xl text-sm ${ok ? 'bg-green-50 text-green-700' : 'bg-amber-50 text-amber-700'}`}>
      {ok ? <CircleCheck size={16} className="shrink-0 mt-0.5" /> : <CircleAlert size={16} className="shrink-0 mt-0.5" />}
      <span>{ok ? okText : missingText}</span>
    </div>
  )
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>({})
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [logs, setLogs] = useState<AiLog[]>([])
  const [logsOpen, setLogsOpen] = useState(false)
  const [expandedLog, setExpandedLog] = useState<number | null>(null)

  useEffect(() => {
    fetch('/api/settings').then(r => r.json()).then(d => {
      setSettings(d)
      setLoading(false)
    })
  }, [])

  const loadLogs = () => fetch('/api/ai-logs').then(r => r.json()).then(setLogs)

  const clearLogs = async () => {
    await fetch('/api/ai-logs', { method: 'DELETE' })
    setLogs([])
  }

  const set = (key: string, value: string) => setSettings(s => ({ ...s, [key]: value }))

  const save = async () => {
    setSaving(true)
    await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(settings),
    })
    setSaving(false)
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  if (loading) return <div className="p-6 text-stone-400">Indlæser...</div>

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-stone-800">Indstillinger</h1>
        <button
          onClick={save}
          disabled={saving}
          className="flex items-center gap-1.5 bg-orange-500 text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-orange-600 disabled:opacity-50"
        >
          {saved ? <Check size={15} /> : <Save size={15} />}
          {saved ? 'Gemt!' : saving ? 'Gemmer...' : 'Gem'}
        </button>
      </div>

      <div className="space-y-6">
        {/* Family */}
        <section className="bg-white rounded-2xl border border-stone-100 p-5">
          <h2 className="font-semibold text-stone-800 mb-4">👨‍👩‍👧‍👦 Familieprofil</h2>
          <div className="grid grid-cols-2 gap-3 mb-3">
            <div>
              <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Antal voksne</label>
              <input
                type="number" min="1" max="10"
                value={settings.family_adults || '2'}
                onChange={e => set('family_adults', e.target.value)}
                className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Antal børn</label>
              <input
                type="number" min="0" max="10"
                value={settings.family_children || '0'}
                onChange={e => set('family_children', e.target.value)}
                className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
              />
            </div>
          </div>
          {parseInt(settings.family_children || '0') > 0 && (
            <div className="mb-3">
              <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Børnenes alder</label>
              <div className="mt-1 space-y-2">
                {Array.from({ length: parseInt(settings.family_children) }, (_, i) => {
                  const ages = (settings.family_children_ages || '').split(',').map(s => s.trim())
                  return (
                    <div key={i} className="flex items-center gap-3">
                      <span className="text-sm text-stone-500 w-14 shrink-0">Barn {i + 1}</span>
                      <div className="flex items-center gap-1.5 flex-1">
                        <input
                          type="number"
                          min="0"
                          max="18"
                          value={ages[i] || ''}
                          onChange={e => {
                            const updated = Array.from({ length: parseInt(settings.family_children) }, (_, j) =>
                              j === i ? e.target.value : (ages[j] || '')
                            )
                            set('family_children_ages', updated.join(', '))
                          }}
                          placeholder="Alder"
                          className="w-20 border border-stone-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
                        />
                        <span className="text-sm text-stone-400">år</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
          <div className="mb-3">
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Allergier / præferencer</label>
            <input
              value={settings.allergies || ''}
              onChange={e => set('allergies', e.target.value)}
              placeholder="fx Laktoseintolerant, ingen svinekød"
              className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Køkkentype</label>
            <select
              value={settings.kitchen_type || 'blandet'}
              onChange={e => set('kitchen_type', e.target.value)}
              className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
            >
              <option value="dansk">Dansk</option>
              <option value="internationalt">Internationalt</option>
              <option value="blandet">Blandet</option>
            </select>
          </div>
        </section>

        {/* AI */}
        <section className="bg-white rounded-2xl border border-stone-100 p-5">
          <h2 className="font-semibold text-stone-800 mb-4">🤖 AI-indstillinger</h2>
          <EnvStatus
            ok={settings.ai_configured === 'true'}
            okText="Claude er sat op"
            missingText="Claude er ikke sat op: tilføj ANTHROPIC_API_KEY i serverens .env"
          />
          <div className="mb-3">
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">AI-model</label>
            <select
              value={settings.ai_model || DEFAULT_AI_MODEL}
              onChange={e => set('ai_model', e.target.value)}
              className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
            >
              {AI_MODELS.map(m => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Madpræferencer til AI</label>
            <textarea
              value={settings.ai_preferences || ''}
              onChange={e => set('ai_preferences', e.target.value)}
              rows={4}
              placeholder="Beskriv familiens madpræferencer, hvad I kan lide, hvad der virker godt..."
              className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300 resize-none"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-stone-500 uppercase tracking-wide">Gem automatisk som favorit ved</label>
            <select
              value={settings.favorite_min_stars || '4'}
              onChange={e => set('favorite_min_stars', e.target.value)}
              className="w-full mt-1 border border-stone-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-300"
            >
              <option value="3">3 stjerner eller mere</option>
              <option value="4">4 stjerner eller mere</option>
              <option value="5">Kun 5 stjerner</option>
            </select>
            <p className="text-xs text-stone-400 mt-1">Retter der bedømmes til dette antal stjerner gemmes automatisk i Favoritter under Ugeplaner</p>
          </div>
        </section>

        {/* Unsplash */}
        <section className="bg-white rounded-2xl border border-stone-100 p-5">
          <h2 className="font-semibold text-stone-800 mb-3">🖼️ Billeder</h2>
          <EnvStatus
            ok={settings.images_configured === 'true'}
            okText="AI-forslag får madbilleder fra Unsplash"
            missingText="Ingen madbilleder på AI-forslag: tilføj UNSPLASH_ACCESS_KEY i serverens .env (valgfrit)"
          />
        </section>

        {/* Telegram (configured in .env) */}
        <section className="bg-white rounded-2xl border border-stone-100 p-5">
          <h2 className="font-semibold text-stone-800 mb-3">📱 Telegram</h2>
          <EnvStatus
            ok={settings.telegram_configured === 'true'}
            okText={`Ugeplan og indkøbsliste sendes søndag kl. ${settings.telegram_send_time_env || '09:00'}`}
            missingText="Telegram er ikke sat op: tilføj TELEGRAM_BOT_TOKEN og TELEGRAM_CHAT_ID i serverens .env"
          />
        </section>

        {/* Permanent shopping items */}
        <section className="bg-white rounded-2xl border border-stone-100 p-5">
          <h2 className="font-semibold text-stone-800 mb-3">🛒 Faste indkøbsvarer</h2>
          <ChipListEditor
            label="Varer"
            items={splitList(settings.permanent_shopping_items)}
            onChange={items => set('permanent_shopping_items', items.join('\n'))}
          />
          <p className="text-xs text-stone-400 mt-2">Disse varer tilføjes automatisk til ugentlige indkøbslister</p>
        </section>

        {/* Catalogue for the kitchen wall dashboard */}
        <section className="bg-white rounded-2xl border border-stone-100 p-5">
          <h2 className="font-semibold text-stone-800 mb-1">🧺 Varekatalog (vægskærmen)</h2>
          <p className="text-xs text-stone-400 mb-4">
            Varer I plejer at købe. På vægskærmen i køkkenet trykker man på en kategori og derefter en vare for at sætte den på indkøbslisten.
          </p>
          <div className="grid gap-6 sm:grid-cols-2">
            {SHOPPING_CATEGORIES.map(c => (
              <ChipListEditor
                key={c.id}
                label={c.name}
                items={splitList(settings[catalogKey(c.id)])}
                onChange={items => set(catalogKey(c.id), items.join('\n'))}
              />
            ))}
          </div>
        </section>

        {/* AI Log */}
        <section className="bg-white rounded-2xl border border-stone-100 overflow-hidden">
          <button
            onClick={() => { setLogsOpen(o => !o); if (!logsOpen) loadLogs() }}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-stone-50 transition-colors"
          >
            <h2 className="font-semibold text-stone-800">📋 AI-anmodningslog</h2>
            {logsOpen ? <ChevronUp size={16} className="text-stone-400" /> : <ChevronDown size={16} className="text-stone-400" />}
          </button>

          {logsOpen && (
            <div className="border-t border-stone-100">
              <div className="flex items-center justify-between px-5 py-3 border-b border-stone-50">
                <span className="text-xs text-stone-400">{logs.length} seneste kald (maks 50)</span>
                {logs.length > 0 && (
                  <button onClick={clearLogs} className="flex items-center gap-1 text-xs text-red-400 hover:text-red-600">
                    <Trash2 size={12} /> Ryd log
                  </button>
                )}
              </div>

              {logs.length === 0 ? (
                <div className="px-5 py-6 text-sm text-stone-400 text-center">Ingen AI-kald endnu</div>
              ) : (
                <div className="divide-y divide-stone-50 max-h-[32rem] overflow-y-auto">
                  {logs.map(log => (
                    <div key={log.id} className="px-5 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={`shrink-0 text-xs px-2 py-0.5 rounded-full font-medium ${LOG_TYPES[log.type]?.className ?? 'bg-stone-100 text-stone-600'}`}>
                            {LOG_TYPES[log.type]?.label ?? log.type}
                          </span>
                          <span className="text-xs text-stone-400 shrink-0">{log.model}</span>
                          <span className="text-xs text-stone-300 shrink-0">·</span>
                          <span className="text-xs text-stone-400 shrink-0">{log.sent_at.replace('T', ' ').slice(0, 16)}</span>
                        </div>
                        <button
                          onClick={() => setExpandedLog(expandedLog === log.id ? null : log.id)}
                          className="shrink-0 text-xs text-stone-400 hover:text-stone-600 flex items-center gap-0.5"
                        >
                          {expandedLog === log.id ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      </div>

                      {expandedLog === log.id && (
                        <div className="mt-3 space-y-2">
                          <div>
                            <div className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-1">Prompt</div>
                            <pre className="text-xs text-stone-600 bg-stone-50 rounded-lg p-3 whitespace-pre-wrap break-words font-mono leading-relaxed max-h-64 overflow-y-auto">{log.prompt}</pre>
                          </div>
                          {log.response_preview && (
                            <div>
                              <div className="text-xs font-semibold text-stone-400 uppercase tracking-wide mb-1">Svar (uddrag)</div>
                              <pre className="text-xs text-stone-600 bg-stone-50 rounded-lg p-3 whitespace-pre-wrap break-words font-mono leading-relaxed max-h-32 overflow-y-auto">{log.response_preview}</pre>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      <div className="mt-6 pb-8">
        <button
          onClick={save}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 bg-orange-500 text-white py-3.5 rounded-xl font-semibold hover:bg-orange-600 disabled:opacity-50"
        >
          {saved ? <Check size={16} /> : <Save size={16} />}
          {saved ? 'Gemt!' : saving ? 'Gemmer...' : 'Gem alle indstillinger'}
        </button>
      </div>
    </div>
  )
}
