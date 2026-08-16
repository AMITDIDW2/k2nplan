# Infrastructure Planning & Task Management (K2N Plan)

Full-stack Next.js 14 app for infrastructure planning, zone/sub-item costing, task management, and role-based sharing — backed by Supabase Auth + Postgres RLS.

## Stack

- **Frontend:** Next.js 14 (App Router), TypeScript, Tailwind CSS
- **Backend:** Supabase (Auth, Postgres, Row Level Security)
- **API:** Next.js Route Handlers under `/api/*`

## Features

- Create / edit / delete infrastructure
- Zones and zone sub-items with auto cost & area totals
- Infra total cost from zones
- Tasks with status + assignee
- Invite users by email and assign `viewer` / `editor` / `admin`
- RLS-enforced access control

## Setup

### 1. Install

```bash
npm install
cp .env.example .env.local
```

### 2. Create a free Supabase project

1. Go to [https://supabase.com](https://supabase.com) and create a project
2. Copy **Project URL** and **anon public** key into `.env.local`
3. In the SQL Editor, run the migration file:

`supabase/migrations/001_schema.sql`

4. (Auth) In Authentication → Providers, enable Email
5. Optional: disable “Confirm email” while developing

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Roles

| Role | Capabilities |
|------|----------------|
| viewer | Read infra, zones, sub-items, tasks, access list |
| editor | Everything viewers can do + modify zones/sub-items/tasks |
| admin | Everything editors can do + edit/delete infra + manage access |

Creators automatically receive `admin` on new infrastructure.

## Calculations

- Zone total cost = Σ sub-item `cost`
- Zone total area = Σ sub-item `sub_area` (also mirrored onto `zones.area`)
- Infra total cost = Σ zone total costs

## API routes

| Resource | Endpoints |
|----------|-----------|
| Infra | `GET/POST /api/infra`, `GET/PUT/DELETE /api/infra/:id` |
| Zones | `GET/POST /api/zones?infra_id=`, `PUT/DELETE /api/zones/:id` |
| Sub-items | `GET/POST /api/zone_subitems?zone_id=`, `PUT/DELETE /api/zone_subitems/:id` |
| Tasks | `GET/POST /api/tasks?infra_id=`, `PUT/DELETE /api/tasks/:id` |
| Access | `GET/POST /api/infra_access?infra_id=`, `PUT/DELETE /api/infra_access/:id` |

## Pages

- `/dashboard` — list + create infrastructure
- `/infra/[id]` — summary, zones, tasks, access tabs
- `/infra/[id]/zones/[zoneId]` — zone detail + sub-items
- `/tasks` — task manager with filters
- `/access` — invite users and assign roles
- `/login`, `/signup` — Supabase Auth

## Deploy

### Vercel / Node host

1. Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
2. Deploy the Next.js app (`npm run build && npm start`)

### Lovable

This repo is a production Next.js app. For Lovable hosting, import/connect the repository (or recreate screens against the same Supabase project). Keep using the SQL migration and env keys above so Auth + RLS stay identical.

## Scripts

- `npm run dev` — development server
- `npm run build` — production build
- `npm run start` — production server
- `npm run lint` — ESLint
