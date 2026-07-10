/**
 * @workspace/ai-providers
 *
 * AI provider factory system for NebulaFuse.
 *
 * How it works:
 *   - Register factories in priority order (first registered = tried first)
 *   - Call aiRegistry.initialize(logger) once at startup
 *   - Each factory checks its own required env vars / secrets
 *   - Factories that find their secrets initialize successfully
 *   - Factories that don't are silently skipped — app continues normally
 *   - aiRegistry.getProvider() returns the first available provider (or null)
 *
 * Adding a new provider:
 *   1. Create src/providers/<name>.ts implementing AIProviderFactory + AIProvider
 *   2. import and register it below (insert at the desired priority position)
 *   3. Add the SDK to this package's dependencies and run pnpm install
 */
export { aiRegistry } from "./registry.js";
export type { AIProvider, AIProviderFactory, ConceptNode, BridgeNode, } from "./types.js";
