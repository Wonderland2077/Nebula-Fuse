/**
 * Shared types for the AI provider factory system.
 */
export interface ConceptNode {
    label: string;
    description: string;
    weight: number;
}
export interface BridgeNode {
    label: string;
    description: string;
    confidence: number;
}
/**
 * Capabilities every AI provider must implement.
 * All methods fall back gracefully to rule-based output on failure.
 */
export interface AIProvider {
    /** Human-readable provider name (e.g. "Groq", "OpenAI") */
    readonly name: string;
    /**
     * Generate concept nodes along a semantic dimension.
     * @param concept   Root concept being explored
     * @param dimension Semantic axis (e.g. "causes", "effects", "components")
     * @param depth     Current graph depth (0 = root, higher = more specific)
     */
    expandConcept(concept: string, dimension: string, depth: number): Promise<ConceptNode[]>;
    /**
     * Find bridge concepts connecting two island themes.
     * @param rootConcept The top-level graph concept
     * @param label1      Representative label from island A
     * @param label2      Representative label from island B
     */
    identifyBridges(rootConcept: string, label1: string, label2: string): Promise<BridgeNode[]>;
}
/**
 * A factory that knows how to check its own prerequisites and create
 * an AIProvider. Returns null if required secrets are absent.
 */
export interface AIProviderFactory {
    /** Human-readable provider name — used in logs before the provider exists */
    readonly providerName: string;
    /**
     * Inspect process.env synchronously.
     * Return an AIProvider if all required secrets are present, null otherwise.
     * Must NOT throw.
     */
    tryCreate(): AIProvider | null;
}
