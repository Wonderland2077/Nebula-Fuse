---
name: AI Provider Factory
description: lib/ai-providers factory pattern — how to add providers, wiring decisions, and the pre-transaction AI call pattern
---

## Pattern

`AIProviderFactory.tryCreate()` checks its own env vars synchronously and returns `AIProvider | null` (never throws). `aiRegistry.initialize(logger)` at server startup tries all registered factories in registration order; the first that returns non-null becomes the primary provider.

**Why:** Factories must be independently gated on their own secrets so missing one never blocks the others or crashes the app.

**How to apply:** Register new factories in `lib/ai-providers/src/index.ts` via `aiRegistry.register(factory)`. Priority = registration order (first = highest).

## Pre-transaction AI call rule

AI/LLM calls (`expandConceptSafe`, `identifyBridgesSafe`) must happen BEFORE any `db.transaction()` block in the routes. Holding a DB connection open during LLM latency risks pool exhaustion.

**Why:** Discovered when restructuring createGraph and fuse routes — the original code called rule-based functions inside transactions, which was fine, but AI calls with multi-second latency inside a transaction would hold the connection.

**How to apply:** Always: (1) gather all AI-generated content, (2) then start transaction to insert it all.

## Secret env vars per provider

- Groq: `GROQ_API_KEY`
- OpenAI direct: `OPENAI_API_KEY`
- OpenAI via Replit proxy: both `AI_INTEGRATIONS_OPENAI_API_KEY` AND `AI_INTEGRATIONS_OPENAI_BASE_URL`

## Shared prompt format

`lib/ai-providers/src/providers/shared-prompts.ts` — both providers use identical prompts so output shape is consistent regardless of which provider is active. JSON-only responses with markdown-fence stripping as fallback.
