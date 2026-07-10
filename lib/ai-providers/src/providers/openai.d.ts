import type { AIProviderFactory } from "../types.js";
/**
 * OpenAI factory.
 *
 * Required secrets (checked in order):
 *   1. OPENAI_API_KEY                — direct OpenAI access
 *   2. AI_INTEGRATIONS_OPENAI_API_KEY + AI_INTEGRATIONS_OPENAI_BASE_URL
 *                                    — Replit-managed OpenAI proxy
 *
 * Returns null (never throws) when neither is present.
 */
export declare const openaiFactory: AIProviderFactory;
