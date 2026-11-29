# bid-setu UI

A Next.js interface for the [bid-setu](https://github.com/mrsagarjain1/bid-setu) API: road tenders, read and checked. Browse tenders, read each tender's brief and corrigendum timeline, open the exact PDF page behind every fact, ask questions, compare two tenders, and run collection from one screen.

It is **light mode only** and runs on your PC. It needs the bid-setu API running.

## What you can do

| Page | What it shows | Where the data comes from |
|---|---|---|
| `/` Landing | What bid-setu does, how a fact is checked, live counts | `/stats` |
| `/dashboard` | Active, closing in 7 days, updated today, with a corrigendum; closing soon; amended tenders; portal status | `/stats`, `/tenders`, `/sources` |
| `/tenders` | Cards with value, bid security, days left, "changed" badge and the start of the brief. Search, state, type of work, portal, value, closing dates, corrigendum, sort. Filters live in the address, so Back returns to the same list | `/tenders`, `/filters` |
| `/tenders/[id]` | Tabs: **Brief** (one page or full, with check-before-you-rely warnings), **Dates** (every corrigendum applied, calendar download), **Documents**, **Facts and sources** (each fact with its quote), **Ask** | `/brief`, `/timeline`, `/documents`, `/ask` |
| Document viewer | A panel that opens from any source link: the PDF at the cited page, or the text read from that page with the quote marked | `/documents/{id}/file`, `/pages/{n}` |
| `/ask` | Questions about all tenders or chosen ones. Each claim has numbered sources, a "not found" note when only part is answered, and the passages the model read | `/ask`, `/tenders/{id}/ask` |
| `/compare` | Two tenders side by side, differences shaded, from the stored briefs (no model call) | `/brief` |
| `/admin` Collect and read | Collect tenders, read documents (with or without briefs), run history, mark expired | `/admin/*` |
| `/settings` | API address, whether the key is set, API health, what each action costs | `/api/config`, `/health` |

Ctrl+K (Cmd+K) opens a palette to jump to a page or find a tender by title, id or place.

## Run it

You need Node 20.9 or newer (22 was used) and the bid-setu API.

```powershell
# 1. Start the API (in the bid-setu folder)
uv run bid-setu-api

# 2. Set up and start the UI (in this folder)
npm install
copy .env.example .env.local      # then put the API key in it (see below)
npm run dev                       # http://127.0.0.1:3000
```

`.env.local`:

| Variable | Meaning |
|---|---|
| `BID_SETU_API_URL` | Where the API runs. Default `http://127.0.0.1:8000` |
| `BID_SETU_API_KEY` | The value of `ADMIN_API_KEY` in the bid-setu `.env`. Needed for questions, briefs, reading documents and the Collect and read page. Without it those actions say so, and everything else still works |
| `BID_SETU_UI_ALLOWED_HOSTS` | Optional. Host names, besides localhost and 127.0.0.1, that the UI may answer on (a comma-separated list). Leave it empty on your own PC |

The dev server and `npm start` listen on `127.0.0.1` only, so nobody else on your network can reach the UI (and so spend money through it).

## How it talks to the API, and what it keeps safe

The browser never sees the API key and never calls the API directly. It calls `/api/bid/...` on the UI's own server (`src/app/api/bid/[...path]/route.ts`), which passes the call on and adds the key for the calls that need it. That route:

- passes on only the calls listed in `src/lib/proxy-rules.ts` (anything else is a 404), with ids restricted to safe characters;
- answers only on localhost (or a host you list), which stops a web page that points its own domain at 127.0.0.1;
- accepts a `POST` only from this UI (JSON, same origin), so a page on another site cannot start a question or a brief;
- refuses request bodies over 64,000 characters and waits up to 290 seconds for the API.

This is a tool for one PC, not a login system. If you host it, put a login in front of it first: anyone who can open it can spend money (a question about 5 cents, a brief about $0.8).

## What actions cost

Worked out from token counts at the model's price, not from a bill. Every action that spends asks first.

| Action | Cost |
|---|---|
| Asking a question | about 5 cents |
| Reading a tender's documents | a few cents |
| Making a brief | about $0.8 (from $0.24 to $1.27 on nine real tenders) |
| Collecting tenders, comparing, calendar files | nothing |

## Scripts

| Command | Does |
|---|---|
| `npm run dev` | Dev server with Turbopack |
| `npm run build` / `npm start` | Production build and server |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript, no output |
| `npm test` | Unit tests (Vitest) |
| `npm run gen:types` | Rebuild `src/lib/api-schema.d.ts` from `openapi.json` |

The API types are generated, so they cannot drift from the API. After the API changes, export its schema and regenerate. Run this in the bid-setu folder (no database is needed):

```powershell
uv run python -c "import json,sys; from bid_setu.app import create_app; from bid_setu.core.config import Settings; open(sys.argv[1],'w',encoding='utf-8').write(json.dumps(create_app(Settings(), connect_db=False).openapi(), indent=2, ensure_ascii=False))" ..\ui-bid-setu\openapi.json
```

then `npm run gen:types` here.

## Folder structure

```text
src/
├── app/
│   ├── (marketing)/page.tsx        # Landing page
│   ├── (app)/                      # Pages with the sidebar
│   │   ├── dashboard/  tenders/  tenders/[id]/  ask/  compare/  admin/  settings/
│   │   └── layout.tsx              # Sidebar, health dot, Ctrl+K palette, document viewer
│   ├── api/bid/[...path]/route.ts  # The pass-through that adds the API key
│   ├── api/config/route.ts         # Says whether a key is set (never the key)
│   └── globals.css                 # Light theme tokens, markdown styles
├── components/
│   ├── ui/                         # shadcn primitives (Base UI)
│   ├── layout/  shared/            # Sidebar, drawer, pagination, empty and error states
│   ├── tenders/                    # Tender card, closing badge, filter bar
│   ├── brief/                      # Brief, dates, documents and facts tabs; read-and-brief; run progress
│   ├── documents/                  # Viewer panel, PDF page, source chips
│   ├── ask/                        # Chat panel, answer view, tender pickers
│   └── marketing/                  # Landing page parts
└── lib/
    ├── api-client.ts  api-types.ts  api-schema.d.ts   # Calls and generated types
    ├── proxy-rules.ts                                  # What the pass-through may forward
    ├── format.ts  facts.ts  compare.ts  quote.ts  tender-filters.ts  brief-markdown.ts
    └── hooks/                                          # TanStack Query hooks
```

## Tests

`npm test` covers the logic that has no screen: the pass-through rules (what may be forwarded, host and origin checks), Indian-time and rupee formatting, matching a quote on a page, the filter address, the facts list, the comparison and the health back-off.

The pages were checked against the live API and real tender data (the Singhpora-Vailoo tunnel tender, a consultancy RFP, a GeM bid and a lease notice) with browser screenshots, with the PC set to dark mode to confirm the UI stays light.

## Limits

- The quote is marked on the **Text** view of a page, not on the drawn PDF page. On the PDF view it is shown in a box above the page.
- Each question is answered on its own; a follow-up does not remember the one before.
- Drawings are listed but not read, so they have no viewer.
- A tender that has not been read has no brief, facts or answers until you read it from its page or from Collect and read.
- No login, no saved searches, no alerts.
