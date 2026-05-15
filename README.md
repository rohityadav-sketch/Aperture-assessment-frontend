# Aperture Web

Next.js 14 frontend for the Aperture backend. Covers all three surfaces:
customer (jobs), developer (filters), admin (review queue).

## Stack

- **Next.js 14** (App Router, RSC + client components where appropriate)
- **TypeScript**
- **Tailwind CSS** with a custom editorial-technical theme
- **TanStack Query** for polling and mutations
- Direct browser → S3 uploads via presigned URLs (the Scenario A upload fix in action)

## Run it locally

```bash
# 1. Install
npm install

# 2. Point it at your deployed backend
cp .env.example .env.local
# Edit .env.local — paste the ApiUrl from your CDK deploy output

# 3. Go
npm run dev
```

Open <http://localhost:3000>.

## Routes

| Path | What it does |
|------|---|
| `/` | Customer dashboard — recent jobs, polls every 5s |
| `/jobs/new` | Compose a pipeline, drop images, kick off a job |
| `/jobs/[jobId]` | Live job status, per-image step ladder, download links |
| `/developer` | Developer's published filters |
| `/developer/filters/new` | Submit a new filter to the marketplace |
| `/admin/review` | Admin moderation — activate/deprecate/remove filters |

## Hardcoded for the demo

```ts
// lib/config.ts
export const DEMO_ORG_ID = 'org_demo_aperture';
export const DEMO_DEVELOPER_ID = 'dev_demo_aperture';
```

In a real build, swap these for whatever your auth provider returns. Cognito,
Auth0, Clerk — all of them give you a user ID + org ID claim that drops in
where these constants are used.

## Design notes

- **Typography** — Fraunces (variable serif) for display, Instrument Sans for UI, JetBrains Mono for IDs/timestamps. All loaded from Google Fonts; no local font files to manage.
- **Color** — warm cream paper, near-black ink, single amber accent. Sage for success, rust for errors. No purple gradients.
- **Aperture motif** — the `.aperture-mark` class is a CSS-only camera iris (small circle in larger circle). Used in the header and in empty states.
- **Subtle texture** — a low-opacity SVG noise overlay on the body gives surfaces a faint paper grain. Disable by removing the `body::before` rule in `globals.css`.

## File layout

```
aperture-web/
├── app/
│   ├── layout.tsx            Shell with header + footer
│   ├── providers.tsx         React Query provider
│   ├── globals.css           Tailwind + custom theme
│   ├── page.tsx              / — jobs dashboard
│   ├── jobs/
│   │   ├── new/page.tsx      Pipeline builder + uploader
│   │   └── [jobId]/page.tsx  Live job status
│   ├── developer/
│   │   ├── page.tsx          My filters
│   │   └── filters/new/page.tsx  Submit filter
│   └── admin/
│       └── review/page.tsx   Admin moderation
├── components/
│   ├── StatusPill.tsx
│   └── EmptyState.tsx
└── lib/
    ├── api.ts                fetch() wrappers
    ├── config.ts             Hardcoded org/dev IDs + API URL
    └── types.ts              Shared types (mirrors backend)
```

## Talking to the backend

All API calls go through `lib/api.ts`. The contract:

- **Jobs**: `POST /jobs` → presigned URLs → `PUT` to S3 → `POST /jobs/:id/start` → poll `GET /jobs/:id`
- **Filters**: `GET /filters` (list), `POST /filters` (submit), `PATCH /filters/:id/:version` (admin status update)

The backend returns presigned PUT URLs for uploads. The browser uses them
directly — bytes never touch the API Lambda. That's the whole architectural
point of Scenario A.
