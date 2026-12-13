# CLAUDE.md — FamilyKitchen

Guidance for Claude Code when working in this project.

> **Language:** All code, commits, documentation, and communication in this console must be in English. The app UI strings remain in Danish.

## Running and testing

**Local dev container (preferred):**
```bash
docker compose -f docker-compose.dev.yml up --build -d
# App available at http://localhost:8093
```

**Stop the container:**
```bash
docker compose -f docker-compose.dev.yml down
```

Never use `npm run dev` for testing — it starts a dev server with HMR WebSockets that crashes Firefox on restart. Use Docker.

Do not run `npx next build` alone as verification — use the Docker build instead, as it catches native addon issues (better-sqlite3 is compiled for Linux inside the container).

## Stack and patterns

- **Next.js 15 App Router** — all pages in `src/app/`, all components in `src/components/`
- **SQLite** via `better-sqlite3` — synchronous, server-side only. Never in Client Components.
- **Tailwind CSS** — stone colour palette as base. Orange (`orange-500`) as primary colour. Rounded cards (`rounded-xl/2xl`). Mobile-first.
- **Claude (Anthropic API)** via `@anthropic-ai/sdk`. All calls go through `askClaudeJson()` in `src/lib/ai.ts` (structured JSON output, logging, Danish error messages). API key: env `ANTHROPIC_API_KEY` only; model: setting `ai_model` (selectable in Settings) (default `claude-opus-5-5`, list in `src/lib/aiModels.ts`, which must stay free of server-only imports because the Settings page uses it). Server-side refusal fallback (`fallbacks: "default"`) is on for Opus 5.5 and Sonnet 5.5.
- **App language is Danish** — all UI text, AI prompts, and user-facing error messages must remain in Danish.

## Database

`getDb()` from `src/lib/db.ts` — returns a singleton SQLite instance.

New columns are added via migrations with try/catch in `initSchema()`:
```typescript
try { db.exec(`ALTER TABLE foo ADD COLUMN bar TEXT`) } catch { /* already exists */ }
```

Types are exported from `db.ts` — update them when the schema changes.

## Important details

**Week calculation:** Always use local date fields (`d.getFullYear()`, `d.getMonth()+1`, `d.getDate()`) — never `toISOString()` which converts to UTC and gives the wrong date in CEST (+2).

**AI logging:** All AI calls are logged to the `ai_logs` table (type, model, prompt, then `response_preview`; failures are stored as `FEJL: ...`). `askClaudeJson()` does this — don't call the SDK directly from routes.

**Family size in AI prompts:** `persons = parseInt(adults) + parseInt(children)` — used to scale ingredient quantities.

**Leftovers:** `is_leftover = 1` in `weekly_plan` marks a day as leftovers from the previous day. Shown with a 🥘 badge and amber colour in the UI.

**Suggestions flow:** AI suggestions are not automatically assigned to days — the user selects a day via day chips (Mon–Sun) on each suggestion card.

**AI suggestion count:** Sent as `Math.max(2, empty days)` — never fewer than 2, never more than needed.

**History window:** Only meals made within the last 14 days appear in the "avoid repetition" list in the AI prompt. Older meals can freely be suggested again.

**Favourites:** `is_favorite = 1` in the `meals` table. Set automatically when a meal is rated at or above `favorite_min_stars` (default 4). Favourites appear in a collapsible panel in the week view and can be planned directly to a day.

**Rating model:** Exactly one rating per meal. A new rating DELETEs the existing one and INSERTs the new one. `rating_count` is always 1. No counter is shown in the UI.

**PATCH vs POST for plan updates:** Use PATCH `/api/plan` when only updating `status` — POST is a full upsert and will overwrite meal name and other fields with null if they are not included.

**Shopping list sources:** `shopping_items.source` is `plan` (generated from the week plan, belongs to `week_start`; "Fra plan" replaces only these) or `manual` (added by hand, `week_start` NULL, stays on the list until checked off; checked manual items stay visible for 6 hours, then disappear). `checked_at` is set when an item is checked. The shopping week is decided by the server (`getShoppingWeekStart`): Monday-Friday the current week, from Saturday the coming week (the family shops at the weekend for the week ahead, and makes that week's meal plan then). List logic lives in `src/lib/shoppingList.ts`; adding by hand reuses an existing unchecked item with the same name (Danish-aware comparison).

**Shopping catalogue:** usual items per category for the kitchen wall dashboard, stored as settings `shopping_catalog_<id>` (newline-separated) and edited under Settings as removable chips (`src/components/settings/ChipListEditor.tsx`). Category ids are stable (the dashboard draws an icon per id): see `src/lib/shoppingCatalog.ts`.

**External API (kitchen wall dashboard):** `/api/external/*` requires `Authorization: Bearer $KITCHEN_DASHBOARD_TOKEN` (closed if the env var is unset). The app's own UI has no login and keeps using `/api/shopping`. Endpoints: `GET /api/external/shopping` (unchecked items + catalogue), `POST /api/external/shopping` `{ name, category? }`, `DELETE /api/external/shopping/{id}` (not permanent items).

**Secrets live in the environment, never in the database:** `ANTHROPIC_API_KEY`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `TELEGRAM_SEND_TIME` (default `09:00`), `UNSPLASH_ACCESS_KEY` (optional), `KITCHEN_DASHBOARD_TOKEN`. Locally in `.env` (git-ignored, template `.env.example`), in production on the Portainer stack. `/api/settings` adds read-only status keys (`ai_configured`, `telegram_configured`, `telegram_send_time_env`, `images_configured`) and never returns or accepts `telegram_*` / `unsplash_access_key` keys; `initSchema()` deletes any such old rows on startup. There is no test-data feature.

**Permanent shopping items:** The `permanent_shopping_items` setting stores a newline-separated list (edited as chips in Settings). `syncPermanentItems()` in `src/lib/shoppingList.ts` (called by `getShoppingItems()`) gives each item one row per shopping week (`is_permanent = 1`, `source = 'permanent'`), so checking one off is saved and the next week starts unchecked. Rows from earlier weeks and items removed from the setting are deleted. Permanent items have no delete button; they are managed in Settings.

## Business rules

### Week planning
- Week starts on Monday. Navigate up to 2 weeks forward and 2 weeks back.
- Days can be marked as "Eating out", "No cooking", or have a planned meal.
- Leftovers: a meal can stretch over two days. The next day is marked `is_leftover = 1` and shown as "Leftovers from [day]" with no ingredients.
- The done button (✓) sets status to `done` and opens the rating dialog.

### AI suggestions (`/api/plan/suggest`)
- Suggestion count = `Math.max(2, empty days in the week)`
- History window = meals made within the **last 14 days** (avoid repetition)
- Favourites (`is_favorite=1`) are included as inspiration in the prompt
- Ingredients scaled to `parseInt(adults) + parseInt(children)` people
- Each suggestion includes: name, description, prep time, ingredients with quantities, recipe (4–8 steps)
- Suggestions are not auto-assigned to days — the user selects via chips

### 2-day meal (`/api/plan/scale`)
- When "Stretches over 2 days" is toggled on an AI suggestion, Claude is called to scale the ingredients up
- Primary ingredients (meat, fish, pasta, rice, potatoes, beans) are doubled
- Flavourings (garlic, onion, spices, oil) are increased by ~50%
- Liquids (stock, cream, coconut milk) are doubled
- Day 1 is saved with scaled ingredients; day 2 is automatically set as `is_leftover = 1`

### Ratings and favourites
- Rating 1–5 stars given after marking a meal as done
- Threshold `favorite_min_stars` (default: 4) configured in Settings
- If stars ≥ threshold → `is_favorite = 1` is set automatically on the meal
- Tag `ikke_igen` → `exclude_from_suggestions = 1`
- Favourites are shown in the week view and can be planned directly to a day
- Favourites can be removed manually via ✕ (sets `is_favorite = 0`, does not delete the meal)

### Inventory
- Two locations: `freezer` and `pantry`
- Colour-coded category badges: meat (red), fish (blue), produce (green), dairy (yellow), desserts (pink), other (purple)
- Items can be scanned via barcode (Open Food Facts) or image analysis (Claude vision)

## AI prompts

Prompts are hardcoded in the route files and can be tweaked directly; dynamic values are injected at runtime. Prompt text stays in Danish so Claude answers in Danish. Each route passes a JSON schema, so the response shape is enforced by the API (no regex parsing).

- **Meal suggestions** (`src/app/api/plan/suggest/route.ts`): system prompt with the rules (Danish, quantities per person, 4–8 recipe steps, prefer inventory, vary weekday/weekend); user prompt with the family profile, freezer and pantry inventory, meals from the last 14 days (avoid), favourites (include 1–2), and meals marked `exclude_from_suggestions` (never suggest). Returns `{ suggestions: [{ name, description, prep_time, ingredients[], recipe[], uses_inventory }] }`.
- **2-day scaling** (`src/app/api/plan/scale/route.ts`): returns `{ ingredients[] }` scaled by the rules above. On any failure the original ingredients are returned.
- **Image analysis** (`src/app/api/vision/route.ts`): JPEG/PNG/GIF/WebP up to 5 MB; returns `{ name, category }` with category from the fixed Danish list.

## Key files

| File | Responsibility |
|------|----------------|
| `src/lib/db.ts` | SQLite schema, migrations, exported types |
| `src/lib/telegram.ts` | Weekly message building and Telegram dispatch |
| `src/lib/ai.ts` | Claude client, `askClaudeJson()`, logging and error mapping |
| `src/app/api/plan/suggest/route.ts` | AI meal suggestions with recipe and ingredients |
| `src/app/api/plan/scale/route.ts` | AI ingredient scaling for 2-day meals |
| `src/app/api/meals/[id]/rate/route.ts` | Rating + auto-favourite at threshold |
| `src/app/api/vision/route.ts` | Claude image analysis for inventory scanning |
| `src/app/api/stats/route.ts` | Statistics API (cooking rate, inventory age, badges) |
| `src/components/plan/PlanPage.tsx` | Week planning including favourites and AI suggestions |
| `src/components/settings/SettingsPage.tsx` | Settings including AI log and favourite threshold |
| `src/components/stats/StatsPage.tsx` | Statistics page with badges and charts |
| `server.ts` | Custom Next.js server with node-cron for Telegram |
| `Dockerfile` | Multi-stage build; `.dockerignore` excludes macOS node_modules |

## Docker setup

- `.dockerignore` excludes `node_modules` and `.next` so the container always uses Linux-compiled native addons
- `deps` stage runs `npm ci` inside the container
- `runner` stage copies `node_modules` from `builder` (required for `node-cron` and `node-telegram-bot-api` which are not bundled in Next.js standalone output)
- `GIT_COMMIT` and `GIT_BUILT_AT` are passed as build args from GitHub Actions and baked in as `NEXT_PUBLIC_*` env vars during `next build`
- Production: `docker-compose.prod.yml` → port 8088, bind mount `/opt/family-kitchen/data:/data`
- Dev: `docker-compose.dev.yml` → port 8093, local `./data-dev/`
- Container runs as root to avoid permission issues with bind-mounted host directories
- The image sets `TZ=Europe/Copenhagen` and installs `tzdata` (Alpine/musl needs it), so Node dates and SQLite `'localtime'` are Danish time
