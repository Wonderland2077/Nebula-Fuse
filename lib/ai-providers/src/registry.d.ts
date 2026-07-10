import type { AIProvider, AIProviderFactory } from "./types.js";
/** Minimal logger interface — compatible with pino and console */
interface Logger {
    info(msg: string): void;
    warn(msg: string): void;
}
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
declare class AIProviderRegistry {
    private factories;
    private initialized;
    private activeProvider;
    private availableProviders;
    /**
     * Register a factory. Call before initialize().
     * Priority = registration order (first registered = highest priority).
     */
    register(factory: AIProviderFactory): this;
    /**
     * Try every registered factory. Factories that succeed are stored;
     * the first one becomes the primary provider. Safe to call once at startup.
     */
    initialize(log?: Logger): void;
    /** Primary provider (first that initialized), or null if none. */
    getProvider(): AIProvider | null;
    /** All providers that successfully initialized, in priority order. */
    getAllProviders(): AIProvider[];
    /** True if at least one provider is available. */
    hasProvider(): boolean;
    /** Names of every provider that initialized (for health checks / logs). */
    getActiveProviderNames(): string[];
}
export declare const aiRegistry: AIProviderRegistry;
export {};
