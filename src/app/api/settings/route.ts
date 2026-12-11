import { NextRequest, NextResponse } from 'next/server'
import { getDb } from '@/lib/db'
import { hasAiKey } from '@/lib/ai'
import { getTelegramConfig, isTelegramConfigured } from '@/lib/telegram'

// Secrets live in the environment; db.ts deletes these old rows on startup. Never returned or written by this API.
const SERVER_ONLY_SETTINGS = new Set(['telegram_bot_token', 'telegram_chat_id', 'telegram_send_time', 'unsplash_access_key'])

// Derived from the environment, read-only for the UI.
const STATUS_KEYS = new Set(['ai_configured', 'telegram_configured', 'telegram_send_time_env', 'images_configured'])

function readSettings() {
  const db = getDb()
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[]
  const settings: Record<string, string> = {}
  rows.forEach(r => { if (!SERVER_ONLY_SETTINGS.has(r.key)) settings[r.key] = r.value })
  settings.ai_configured = String(hasAiKey())
  settings.telegram_configured = String(isTelegramConfigured())
  settings.telegram_send_time_env = getTelegramConfig().sendTime
  settings.images_configured = String(Boolean(process.env.UNSPLASH_ACCESS_KEY))
  return settings
}

export async function GET() {
  return NextResponse.json(readSettings())
}

export async function PUT(req: NextRequest) {
  const db = getDb()
  const body = await req.json() as Record<string, string>

  const update = db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)')
  const updateAll = db.transaction((data: Record<string, string>) => {
    for (const [key, value] of Object.entries(data)) {
      if (SERVER_ONLY_SETTINGS.has(key) || STATUS_KEYS.has(key)) continue
      update.run(key, String(value))
    }
  })
  updateAll(body)

  return NextResponse.json(readSettings())
}
