import OpenAI from "openai";
import { buildExpandPrompt, buildBridgePrompt, parseConceptNodes, parseBridgeNodes, } from "./shared-prompts.js";
/** Model to use for knowledge-graph expansion tasks */
const MODEL = "gpt-4o-mini";
class OpenAIProvider {
    client;
    name = "OpenAI";
    constructor(client) {
        this.client = client;
    }
    async expandConcept(concept, dimension, depth) {
        const { system, user } = buildExpandPrompt(concept, dimension, depth);
        const response = await this.client.chat.completions.create({
            model: MODEL,
            max_completion_tokens: 512,
            messages: [
                { role: "system", content: system },
                { role: "user", content: user },
            ],
        });
        const raw = response.choices[0]?.message?.content ?? "";
        return parseConceptNodes(raw) ?? [];
    }
    async identifyBridges(rootConcept, label1, label2) {
        const { system, user } = buildBridgePrompt(rootConcept, label1, label2);
        const response = await this.client.chat.completions.create({
            model: MODEL,
            max_completion_tokens: 256,
            messages: [
                { role: "system", content: system },
                { role: "user", content: user },
            ],
        });
        const raw = response.choices[0]?.message?.content ?? "";
        return parseBridgeNodes(raw) ?? [];
    }
}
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
export const openaiFactory = {
    providerName: "OpenAI",
    tryCreate() {
        // 1. Direct key
        const directKey = process.env["OPENAI_API_KEY"];
        if (directKey) {
            return new OpenAIProvider(new OpenAI({ apiKey: directKey }));
        }
        // 2. Replit AI Integrations proxy
        const proxyKey = process.env["AI_INTEGRATIONS_OPENAI_API_KEY"];
        const proxyBase = process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"];
        if (proxyKey && proxyBase) {
            return new OpenAIProvider(new OpenAI({ apiKey: proxyKey, baseURL: proxyBase }));
        }
        return null;
    },
};
