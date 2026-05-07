# Clients — Master List

Internal Next.js app that lists all your agency clients from a ClickUp list, with a clean searchable table and edit-back-to-ClickUp support. Designed to deploy on Vercel with one shared password for the whole team.

## What it does

- Reads your ClickUp clients list **live** on every load (with a 30-second cache to be polite to ClickUp's rate limiter).
- Auto-discovers your custom fields — no schema hardcoded. Whatever fields you have on your client tasks (URL, email, dropdowns, dates, etc.) become editable inputs automatically.
- Edit a client in the app → saves back to ClickUp via the API.
- One shared password for the whole team. HTTP-only cookie session.
- Dark-on-cream refined-minimal aesthetic, dense data table, sortable columns.

## Local setup

### 1. Get your ClickUp API token

ClickUp → click your avatar (bottom-left) → **Settings** → **Apps** (left sidebar) → **API Token** → **Generate**. Token starts with `pk_`.

### 2. Find your list ID

The URL `app.clickup.com/.../v/l/15avg-135997` shows a short ID. The real API list ID is usually that number padded out (e.g. `901512135997`).

Easiest way to find it for sure — once you have your token, run:

```bash
# Get team IDs
curl -s -H "Authorization: pk_YOUR_TOKEN" \
  https://api.clickup.com/api/v2/team | jq '.teams[] | {id, name}'

# Then with your team_id, walk the spaces
curl -s -H "Authorization: pk_YOUR_TOKEN" \
  https://api.clickup.com/api/v2/team/TEAM_ID/space?archived=false \
  | jq '.spaces[] | {id, name}'

# Then folders in the space
curl -s -H "Authorization: pk_YOUR_TOKEN" \
  https://api.clickup.com/api/v2/space/SPACE_ID/folder?archived=false \
  | jq '.folders[] | {id, name, lists: [.lists[] | {id, name}]}'

# (Or for folderless lists in a space)
curl -s -H "Authorization: pk_YOUR_TOKEN" \
  https://api.clickup.com/api/v2/space/SPACE_ID/list?archived=false \
  | jq '.lists[] | {id, name}'
```

Find the list named "Clients" (or whatever yours is called) — the `id` is what goes in `CLICKUP_LIST_ID`.

### 3. Install + configure

```bash
cd clients-app
pnpm install         # or npm install / yarn

cp .env.example .env.local
# then edit .env.local with your token, list id, and chosen password
```

Generate a session secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the output into `SESSION_SECRET` in `.env.local`.

### 4. Run

```bash
pnpm dev
```

Open `http://localhost:3000` — you'll be redirected to `/login`. Enter your `APP_PASSWORD` and you're in.

## Deploying to Vercel

1. Push this folder to a GitHub repo (private).
2. On vercel.com → **Add New Project** → import the repo.
3. In project settings → **Environment Variables**, add the same four vars from `.env.local`:
   - `CLICKUP_TOKEN`
   - `CLICKUP_LIST_ID`
   - `APP_PASSWORD`
   - `SESSION_SECRET`
4. Deploy. Vercel auto-detects Next.js — no build config needed.

Share the Vercel URL + the password with your team.

## Project structure

```
app/
  api/
    auth/login/route.ts       POST → set session cookie
    auth/logout/route.ts      POST → clear session
    clients/route.ts          GET  → list + fields + statuses
    clients/[id]/route.ts     GET  → one client / PATCH → update
  clients/[id]/page.tsx       detail server page
  clients/[id]/ClientEditor.tsx  edit form, dynamic by field type
  login/page.tsx              login page
  page.tsx                    master list (server-rendered)
components/
  ClientsTable.tsx            search, sort, filter, click-through
  Header.tsx
lib/
  auth.ts                     iron-session helpers
  session.ts                  cookie config
  clickup.ts                  ClickUp REST wrapper (server-only)
  fields.ts                   field rendering helpers
middleware.ts                 redirects unauthed → /login
```

## Notes

- **Token never reaches the browser.** All ClickUp calls happen in `/app/api/*` route handlers and server components. The browser only talks to `/api/clients/*`.
- **Edits are sequential.** When you save, custom fields are written one at a time so we don't overrun ClickUp's rate limiter (~100 req/min per token). Slow on tasks with many fields, but reliable.
- **Caching.** ClickUp responses are cached 30 seconds in Next.js's data cache. After a save, the cache for the `clients` tag is invalidated so the fresh data shows up immediately.
- **Long-text fields are excluded from the table** to keep rows tidy, but you can still edit them on the detail page.
- **No DB.** If you need offline mode, full-text search across thousands of clients, or fields the app adds beyond what ClickUp has — that's when to introduce Supabase. For now, live-fetch keeps things simple.

## Common issues

**"CLICKUP_TOKEN not set"** — `.env.local` missing or you forgot to restart `pnpm dev` after editing it.

**ClickUp 401** — Token is wrong, expired, or doesn't have access to the list's workspace.

**ClickUp 404 on the list** — `CLICKUP_LIST_ID` is wrong. Use the curl commands above to find the right one.

**ClickUp 429** — Rate limited. Wait a minute. If it keeps happening, increase the cache duration in `lib/clickup.ts` (the `revalidate: 30` line).
