# NebulaFuse

AI-driven dynamic knowledge graph system — type a concept, watch it explode into a multi-island radial tree graph, then cluster and fuse the islands into a unified multi-centric network via bridge nodes.

## Run & Operate

- `pnpm --filter @workspace/nebulafuse run dev` — frontend (port from workflow, preview at `/`)
- `pnpm --filter @workspace/api-server run dev` — API server (port 8080, prefix `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 18 + Vite + D3.js (force simulation, radial graph layout)
- API: Express 5 + Drizzle ORM (PostgreSQL)
- Validation: Zod (v4), drizzle-zod
- API codegen: Orval (from OpenAPI spec at `lib/api-spec/openapi.yaml`)
- Styling: Tailwind CSS v4, dark cosmic theme

## Where things live

- `lib/api-spec/openapi.yaml` — source of truth for all API contracts
- `lib/db/src/schema/graphs.ts` — DB schema: graphs, nodes, edges tables
- `artifacts/api-server/src/routes/graphs.ts` — all graph/node/cluster/fuse route handlers
- `artifacts/api-server/src/lib/semantic-engine.ts` — rule-based semantic expansion engine
- `artifacts/nebulafuse/src/pages/Home.tsx` — main app page (empty state + graph view)
- `artifacts/nebulafuse/src/components/GraphCanvas.tsx` — D3 force-directed graph visualization
- `artifacts/nebulafuse/src/components/Sidebar.tsx` — graph history panel
- `artifacts/nebulafuse/src/components/ControlBar.tsx` — phase controls (cluster/fuse)
- `artifacts/nebulafuse/src/components/NodePanel.tsx` — node detail & expand panel

## AI Provider Factory (`lib/ai-providers/`)

A pluggable factory system for AI-powered knowledge expansion. Factories are registered in priority order; only those whose secrets are present initialize. Missing secrets are silently skipped — the app always runs.

**Factories registered (priority order):**
1. **Groq** — requires `GROQ_API_KEY`. Free key at https://console.groq.com/keys. Model: `llama-3.3-70b-versatile`.
2. **OpenAI** — requires `OPENAI_API_KEY` OR (`AI_INTEGRATIONS_OPENAI_API_KEY` + `AI_INTEGRATIONS_OPENAI_BASE_URL` for Replit proxy). Model: `gpt-4o-mini`.

**Adding a new provider:**
1. Create `lib/ai-providers/src/providers/<name>.ts` — implement `AIProviderFactory` + `AIProvider`
2. Add the SDK to `lib/ai-providers/package.json` dependencies, run `pnpm install`
3. Import and `aiRegistry.register(yourFactory)` in `lib/ai-providers/src/index.ts`
4. No other files need to change

**Startup behavior** — logged at INFO level:
- `✓ Groq initialized` when `GROQ_API_KEY` is set
- `✗ Groq skipped (required secret not set)` when missing
- `No AI provider available — rule-based engine will be used` when all skip

**Runtime behavior:**
- `expandConceptSafe()` and `identifyBridgesSafe()` in `routes/graphs.ts` try the active provider first, fall back to rule-based on failure or empty result
- AI calls happen **before** DB transactions (never holds a connection open during LLM latency)
- All providers share the same prompt format (`lib/ai-providers/src/providers/shared-prompts.ts`)

## Architecture decisions

- **No AI API required**: semantic expansion uses a rule-based engine with vocabulary templates across 12 semantic dimensions (causes, effects, components, examples, opposites, applications, related-fields, critiques, historical, future, mechanisms, actors). Can be upgraded to LLM later.
- **Multi-island isolation**: initial graph creation generates 4 independent islands (no edges between them), one per semantic dimension. Bridge nodes are created only during the fuse phase.
- **DB-enforced integrity**: edges.sourceId and edges.targetId have FK constraints to nodes.id with ON DELETE CASCADE, so node deletion automatically cleans up incident edges at the DB level.
- **Atomic writes**: createGraph, expandNode, and fuseGraph all use `db.transaction()` to prevent partial state on errors.
- **Three-phase model**: expanding → clustering → fused. Phase controls cluster analysis and bridge node materialization.

## Product

Users enter a root concept (e.g. "人工智能", "climate change", "consciousness"). The system:
1. **Expands** it into 4 isolated knowledge islands, each representing a semantic dimension
2. **Clusters** the islands to identify candidate bridge nodes connecting related concepts across islands
3. **Fuses** the islands into a unified multi-centric network via bridge nodes

Users can click nodes to see details, right-click to expand further, and use the control bar to progress through phases.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After any change to `lib/db/src/schema/`, run `pnpm run typecheck:libs` then `pnpm --filter @workspace/db run push`.
- After any OpenAPI spec change, run `pnpm --filter @workspace/api-spec run codegen` before using updated types.
- The `or` import in graphs.ts is imported but only conditionally used — keep it to avoid TS errors.
- D3 simulation is re-initialized on every `nodes`/`edges` change; the cleanup `return () => sim.stop()` in GraphCanvas is critical.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
