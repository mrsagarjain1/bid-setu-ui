# bid-setu UI

A Next.js interface for the [bid-setu](https://github.com/mrsagarjain1/bid-setu) API: road tenders, read and checked. Browse tenders, read each tender's brief and corrigendum timeline, open the exact PDF page behind every fact, ask questions, compare two tenders, and run collection from one screen.

It is **light mode only** and runs on your PC. It needs the bid-setu API running, and you sign in with [Clerk](https://clerk.com) (see [Sign-in](#sign-in-clerk)).

## What you can do

| Page | What it shows | Where the data comes from |
|---|---|---|
| `/` Landing | What bid-setu does, how a fact is checked, live counts (shown only when signed in). Open to everyone | `/stats` |
| `/sign-in`, `/sign-up` | Clerk's sign-in and sign-up forms. Open to everyone | Clerk |
| `/dashboard` | Active, closing in 7 days, updated today, with a corrigendum; closing soon; amended tenders; portal status | `/stats`, `/tenders`, `/sources` |
| `/tenders` | Cards with value, bid security, days left, "changed" badge and the start of the brief. Search, state, type of work, portal, value, closing dates, corrigendum, sort. Filters live in the address, so Back returns to the same list | `/tenders`, `/filters` |
| `/tenders/[id]` | Tabs: **Brief** (one page, or full, which opens with a card of what each corrigendum changed; a tender with no corrigenda has no full view; check-before-you-rely warnings), **Dates** (every corrigendum applied, calendar download), **Documents**, **Facts and sources** (each fact with its quote), **Ask** | `/brief`, `/timeline`, `/documents`, `/ask` |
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
npx -y clerk@latest auth login    # once: opens a browser, sign in with the Clerk account that owns the app
npx -y clerk@latest env pull      # writes Clerk's keys into .env.local
npm run dev                       # http://127.0.0.1:3000
```

On a fresh checkout, do the two `clerk` lines before `npm run dev`. Without the keys, the sign-in does not use the BIDSETU.AI application, so none of its users can get in.

`.env.local`:

| Variable | Meaning |
|---|---|
| `BID_SETU_API_URL` | Where the API runs. Default `http://127.0.0.1:8000` |
| `BID_SETU_API_KEY` | The value of `ADMIN_API_KEY` in the bid-setu `.env`. Needed for questions, briefs, reading documents and the Collect and read page. Without it those actions say so, and everything else still works |
| `BID_SETU_UI_ALLOWED_HOSTS` | Optional. Host names, besides localhost and 127.0.0.1, that the UI may answer on (a comma-separated list). Leave it empty on your own PC |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Clerk's publishable key. It is meant for the browser. `clerk env pull` writes it |
| `CLERK_SECRET_KEY` | Clerk's secret key. Server only, never in a `NEXT_PUBLIC_` variable. `clerk env pull` writes it |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Where Clerk's pages live: `/sign-in` and `/sign-up` |
| `NEXT_PUBLIC_CLERK_SIGN_IN_FALLBACK_REDIRECT_URL`, `NEXT_PUBLIC_CLERK_SIGN_UP_FALLBACK_REDIRECT_URL` | Where a user lands after signing in or up, when no page was asked for first: `/dashboard` |

The dev server and `npm start` listen on `127.0.0.1` only, so nobody else on your network can reach the UI (and so spend money through it).

## How it talks to the API, and what it keeps safe

The browser never sees the API key and never calls the API directly. It calls `/api/bid/...` on the UI's own server (`src/app/api/bid/[...path]/route.ts`), which passes the call on and adds the key for the calls that need it. That route:

- passes on only the calls listed in `src/lib/proxy-rules.ts` (anything else is a 404), with ids restricted to safe characters;
- answers only on localhost (or a host you list), which stops a web page that points its own domain at 127.0.0.1;
- accepts a `POST` only from this UI (JSON, same origin), so a page on another site cannot start a question or a brief;
- refuses request bodies over 64,000 characters and waits up to 290 seconds for the API.

Every one of these calls also needs a signed-in user (next section). Anyone who can use the UI can spend money (a question about 5 cents, a brief about $0.8), so keep the list of people who may sign up short.

## Sign-in (Clerk)

Sign-in uses [Clerk](https://clerk.com) (`@clerk/nextjs`). The Clerk application is **BIDSETU.AI**, linked to this folder with `npx -y clerk@latest link`. This setup uses its **development** keys (`pk_test_`, `sk_test_`), which is right for your own PC.

| Visitor | What they can open |
|---|---|
| Not signed in | The landing page (without the live numbers), `/sign-in` and `/sign-up`. Any other page sends them to the sign-in page, and back to the page they asked for afterwards |
| Signed in | Everything |

Two layers keep a visitor who is not signed in away from the API key:

1. `src/proxy.ts` runs before every page and every `/api` call (Next.js 16's name for middleware). It redirects pages to the sign-in page and answers `/api/...` with `401 sign_in_required`. Which pages stay open is decided in `src/lib/access-rules.ts`.
2. The two server routes, `/api/bid/...` and `/api/config`, check for a session again themselves (`src/lib/require-sign-in.ts`). They do it right after the host check and before they look at the path, so without a session no call is passed on, no key is added, and the answer does not say which paths exist.

**Who may sign up.** The Clerk app is set to **Invite-only**: only people who were invited can create an account, and the sign-up page says so to everyone else. To add a person, open the [Clerk Dashboard](https://dashboard.clerk.com), choose the BIDSETU.AI application, then Users, then Invite user. To see or change the mode: `npx -y clerk@latest config pull --keys auth_access_control` (the field is `sign_up_mode`: `restricted` is Invite-only, `public` is open). Everyone who has an account can use every page and every paid action.

**Sign-in methods** (as set in the Clerk app): email address with a one-time code or a password (at least 15 characters). No social sign-in.

**Why `src/lib/middleware-rewrite.ts` exists.** `npm run dev` and `npm start` listen on `127.0.0.1` only. On that address Next.js 16 treats Clerk's "carry on" answer (a rewrite of the request to its own address) as a call to another server and forwards the request to itself again and again, so no page loads ("Failed to proxy http://localhost:3000/ ... socket hang up"). The file turns that answer into a plain "carry on". Keep it unless the listening address changes.

**Hosting it on another address** is a separate step. It needs Clerk's production keys, which need a domain you own (`npx -y clerk@latest deploy`), and that host name in `BID_SETU_UI_ALLOWED_HOSTS`. The development keys are not for a public site.

The keys are in `.env.local`, which Git ignores. If a secret key was ever pasted anywhere public, create a new one on the Dashboard's API keys page.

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
│   │   └── layout.tsx              # Sidebar, account menu, health dot, Ctrl+K palette, document viewer
│   ├── sign-in/  sign-up/          # Clerk's forms
│   ├── api/bid/[...path]/route.ts  # The pass-through that adds the API key (signed-in users only)
│   ├── api/config/route.ts         # Says whether a key is set (never the key; signed-in users only)
│   └── globals.css                 # Light theme tokens, markdown styles
├── proxy.ts                        # Runs before every page and /api call: the sign-in gate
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
    ├── access-rules.ts  require-sign-in.ts             # Which pages are open; the session check of the routes
    ├── format.ts  facts.ts  compare.ts  quote.ts  tender-filters.ts  brief-markdown.ts
    └── hooks/                                          # TanStack Query hooks
```

## Tests

`npm test` covers the logic that has no screen: the pass-through rules (what may be forwarded, host and origin checks), which pages are open without a sign-in, that both server routes refuse a call without a session and pass on one with it (Clerk's session check is replaced in those tests), Indian-time and rupee formatting, matching a quote on a page, the filter address, the facts list, the comparison and the health back-off.

The pages were checked against the live API and real tender data (the Singhpora-Vailoo tunnel tender, a consultancy RFP, a GeM bid and a lease notice) with browser screenshots, with the PC set to dark mode to confirm the UI stays light.

## Limits

- The quote is marked on the **Text** view of a page, not on the drawn PDF page. On the PDF view it is shown in a box above the page.
- Each question is answered on its own; a follow-up does not remember the one before.
- Drawings are listed but not read, so they have no viewer.
- A tender that has not been read has no brief, facts or answers until you read it from its page or from Collect and read.
- No saved searches, no alerts, and no roles: everyone who can sign in can also use the paid actions.
