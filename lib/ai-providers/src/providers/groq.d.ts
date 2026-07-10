import type { AIProviderFactory } from "../types.js";
/**
 * Groq factory.
 *
 * Required secret: GROQ_API_KEY
 * Get a free key at: https://console.groq.com/keys
 *
 * Returns null (never throws) when the secret is absent.
 */
export declare const groqFactory: AIProviderFactory;
