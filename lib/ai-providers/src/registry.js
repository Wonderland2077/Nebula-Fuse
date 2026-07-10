/**
 * Registry that tries each registered factory in priority order.
 * Only factories whose prerequisites (env vars / secrets) are satisfied
 * will be initialized. Missing secrets never block startup.
 *
 * Usage:
 *   aiRegistry.register(groqFactory).register(openaiFactory);
 *   aiRegistry.initialize(logger);
 *   const provider = aiRegistry.getProvider(); // null if none available
 */
class AIProviderRegistry {
    factories = [];
    initialized = false;
    activeProvider = null;
    availableProviders = [];
    /**
     * Register a factory. Call before initialize().
     * Priority = registration order (first registered = highest priority).
     */
    register(factory) {
        this.factories.push(factory);
        return this;
    }
    /**
     * Try every registered factory. Factories that succeed are stored;
     * the first one becomes the primary provider. Safe to call once at startup.
     */
    initialize(log) {
        if (this.initialized)
            return;
        this.initialized = true;
        for (const factory of this.factories) {
            try {
                const provider = factory.tryCreate();
                if (provider) {
                    this.availableProviders.push(provider);
                    log?.info(`[ai-providers] ✓ ${factory.providerName} initialized`);
                }
                else {
                    log?.info(`[ai-providers] ✗ ${factory.providerName} skipped (required secret not set)`);
                }
            }
            catch (err) {
                log?.warn(`[ai-providers] ✗ ${factory.providerName} failed to initialize: ${err}`);
            }
        }
        this.activeProvider = this.availableProviders[0] ?? null;
        if (this.activeProvider) {
            log?.info(`[ai-providers] Active provider: ${this.activeProvider.name}`);
        }
        else {
            log?.info("[ai-providers] No AI provider available — rule-based engine will be used");
        }
    }
    /** Primary provider (first that initialized), or null if none. */
    getProvider() {
        return this.activeProvider;
    }
    /** All providers that successfully initialized, in priority order. */
    getAllProviders() {
        return [...this.availableProviders];
    }
    /** True if at least one provider is available. */
    hasProvider() {
        return this.activeProvider !== null;
    }
    /** Names of every provider that initialized (for health checks / logs). */
    getActiveProviderNames() {
        return this.availableProviders.map((p) => p.name);
    }
}
export const aiRegistry = new AIProviderRegistry();
