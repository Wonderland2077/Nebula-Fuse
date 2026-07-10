/**
 * Shared prompt builders and JSON parsers used by all providers.
 * Providers differ only in their SDK client — prompts are identical.
 */
import type { ConceptNode, BridgeNode } from "../types.js";
export declare function buildExpandPrompt(concept: string, dimension: string, depth: number): {
    system: string;
    user: string;
};
export declare function buildBridgePrompt(rootConcept: string, label1: string, label2: string): {
    system: string;
    user: string;
};
/** Parse LLM JSON output with fallback — never throws. */
export declare function parseConceptNodes(raw: string): ConceptNode[] | null;
export declare function parseBridgeNodes(raw: string): BridgeNode[] | null;
