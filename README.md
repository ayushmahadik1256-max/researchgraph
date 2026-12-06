# ResearchGraph

An interactive research workspace that combines a visual knowledge graph with a team of AI agents to help you read papers, cluster ideas, run scoped reproductions, and branch what-if scenarios — all inside one living graph.

## Features

- **Visual Knowledge Graph** — Interactive canvas (React Flow) for papers, datasets, code repos, questions, notes, experiments, and memories
- **Agent Team** — Four specialized agents that work autonomously:
  - **Literature Reader** — Extracts claims, methods, limitations with paragraph-level citations
  - **Cluster Architect** — Builds topic clusters from citations + shared vocabulary
  - **Env & Repro Runner** — Pins dependencies, records lockfile hashes, runs scoped reproductions
  - **Debugger** — Maps tracebacks to environment/data/code causes, proposes patches
- **Human-in-the-loop** — Every agent action requires your approval; pause, redirect, or override at any time
- **Neon-backed Persistence** — Per-user workspaces persisted to Neon Postgres (signup/login with email/password)
- **Demo Mode** — Try the full experience instantly with a pre-seeded workspace (no account needed)
- **Time-travel Replay** — Step through the journey or replay any session
- **Export** — Markdown or JSON export of your workspace

## Quick Start

### Prerequisites

- Node.js 18+
- A Neon Postgres database (for real workspaces) — [Get a free tier at neon.tech](https://neon.tech)

### Installation

```bash
# Clone the repo
git clone https://github.com/YOUR_USERNAME/researchgraph.git
cd researchgraph

# Install dependencies
npm.cmd install

# Configure Neon (for real workspaces)
cp .env.example .env.local
# Edit .env.local and add your DATABASE_URL from Neon dashboard

# Start development server
npm.cmd run dev
```

Open http://127.0.0.1:5173

### Without Neon (Demo Only)

If you don't have a Neon database, the app still works in **demo mode** — just skip the `.env.local` step. Click "Try demo" on the landing page.

## Project Structure

```
src/
├── App.tsx                 # App entry, mode switching (landing → auth → demo/real)
├── components/
│   ├── Landing.tsx         # Landing page with auth CTA
│   ├── AuthDialog.tsx      # Signup / signin modal
│   ├── Workspace.tsx       # Main workspace orchestrator
│   ├── TopBar.tsx          # Search, view switcher, sync status, user menu
│   ├── GraphCanvas.tsx     # React Flow canvas + empty-state CTA
│   ├── AddSourceDialog.tsx # Add paper/dataset/code/question/note
│   ├── AgentPanel.tsx      # Agent team sidebar
│   ├── StatusBar.tsx       # Bottom status (nodes, links, memories, sync)
│   ├── WorkspaceDialogs.tsx# Inspect/redirect/override/reset modals
│   ├── ListView.tsx        # Tabular view of nodes
│   ├── ExportDialog.tsx    # Markdown/JSON export
│   ├── BottomDrawer.tsx    # Experiment details, what-if branch
│   └── ui/primitives.tsx   # Design system (Button, ModalShell, etc.)
├── canvas/
│   ├── GraphCanvas.tsx     # React Flow wrapper
│   └── nodes/              # Custom node components (Paper, Experiment, Memory, etc.)
├── data/
│   ├── seed.ts             # Demo workspace seed data (12 nodes, 4 agents, journey)
│   └── real.ts             # Real workspace factory + hydration from Neon JSONB
├── lib/
│   ├── api.ts              # Client API (signup, login, workspace CRUD)
│   ├── persist.ts          # Workspace snapshot serialization (excludes transient UI)
│   └── journey.ts          # Scripted demo journey (6 steps)
├── state/
│   └── reducer.ts          # Single reducer for all workspace actions
└── types.ts                # TypeScript domain types

server/                     # Node HTTP API (runs in Vite dev & production)
├── index.mjs               # Production static server + API
├── api.mjs                 # REST endpoints (/api/auth/*, /api/workspace, /api/health)
├── auth.mjs                # scrypt password hashing, HttpOnly cookie sessions
├── db.mjs                  # pg pool + schema init (users, sessions, workspaces)
├── env.mjs                 # Minimal .env.local loader
└── schema.sql              # Postgres schema (auto-created on first API call)
```

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm.cmd run dev` | Start Vite dev server (port 5173) with API middleware |
| `npm.cmd run build` | Type-check + production build to `dist/` |
| `npm.cmd run start` | Run production server (serves `dist/` + API) — requires `DATABASE_URL` |
| `npm.cmd run preview` | Alias for `start` |

## Deployment

### Vercel (Recommended)

1. Push to GitHub
2. Import repo in [Vercel Dashboard](https://vercel.com/new)
3. Add `DATABASE_URL` in **Project Settings → Environment Variables**
4. Deploy — every push to `main` auto-deploys

The production server (`server/index.mjs`) serves the built `dist/` folder and the same API routes under `/api/*`.

### Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `DATABASE_URL` | Yes (for real mode) | Neon pooled connection string, e.g. `postgresql://user:pass@ep-xxx-pooler.region.aws.neon.tech/neondb?sslmode=require` |
| `PORT` | No | Production server port (default: 4173) |
| `HOST` | No | Production server host (default: 0.0.0.0) |

## Architecture Notes

- **Single-reducer state machine** — All mutations go through `reducer.ts`; enables replay, time-travel, deterministic simulation
- **Optimistic UI** — Local state updates instantly; Neon sync is debounced (~850ms) with status indicator
- **No secrets in browser** — `DATABASE_URL` only lives in `.env.local` / Vercel env; server uses `pg` + `node:crypto` (scrypt)
- **Deterministic agents** — Agent "behavior" is simulated with heuristic value scores; metrics are clearly labelled *simulated*
- **Schema auto-migration** — `server/db.mjs` runs `schema.sql` on first API call; safe to re-run

## Demo vs Real Mode

| Aspect | Demo Mode | Real Mode (Neon) |
|--------|-----------|------------------|
| Data | Pre-seeded (4 sources, A0/F0 runs) | Empty — you add sources |
| Persistence | Session only (lost on refresh) | Neon Postgres (survives refresh) |
| Auth | None | Email/password + HttpOnly cookie |
| Journey | 6-step scripted tour | Hidden (start from scratch) |
| Reset | Returns to seed | Clears your Neon workspace |

## License

MIT — feel free to use, modify, and distribute.