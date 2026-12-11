import { NextResponse } from 'next/server'
import { sendTelegramMessage, buildWeeklyMessage, isTelegramConfigured } from '@/lib/telegram'

// Called by server.ts cron job every Sunday
export async function POST() {
  if (!isTelegramConfigured()) {
    return NextResponse.json({ ok: false, reason: 'Telegram ikke konfigureret' })
  }

  const text = buildWeeklyMessage()
  const result = await sendTelegramMessage(text)
  return NextResponse.json(result)
}
