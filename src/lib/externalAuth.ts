import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'

/**
 * Token auth for endpoints used by the kitchen wall dashboard (`/api/external/*`).
 * The token is set in the env var KITCHEN_DASHBOARD_TOKEN. Without it, the endpoints are closed.
 * Returns a response to send back if the request is not allowed, otherwise null.
 */
export function requireDashboardToken(req: NextRequest): NextResponse | null {
  const expected = process.env.KITCHEN_DASHBOARD_TOKEN
  if (!expected) return NextResponse.json({ error: 'KITCHEN_DASHBOARD_TOKEN er ikke sat' }, { status: 503 })
  const header = req.headers.get('authorization') ?? ''
  const given = header.startsWith('Bearer ') ? header.slice(7) : ''
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Ingen adgang' }, { status: 401 })
  return null
}
