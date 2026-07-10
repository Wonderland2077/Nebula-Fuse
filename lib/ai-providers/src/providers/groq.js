import Groq from "groq-sdk";
import { buildExpandPrompt, buildBridgePrompt, parseConceptNodes, parseBridgeNodes, } from "./shared-prompts.js";
/**
 * Model to use for knowledge-graph expansion tasks.
 * llama-3.3-70b-versatile: fast, high-quality, generous free tier on Groq.
 */
const MODEL = "llama-3.3-70b-versatile";
class GroqProvider {
    client;
    name = "Groq";
    constructor(client) {
        this.client = client;
    }
    async expandConcept(concept, dimension, depth) {
        const { system, user } = buildExpandPrompt(concept, dimension, depth);
        const response = await this.client.chat.completions.create({
            model: MODEL,
            max_tokens: 512,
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
            max_tokens: 256,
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
 * Groq factory.
 *
 * Required secret: GROQ_API_KEY
 * Get a free key at: https://console.groq.com/keys
 *
 * Returns null (never throws) when the secret is absent.
 */
export const groqFactory = {
    providerName: "Groq",
    tryCreate() {
        const apiKey = process.env["GROQ_API_KEY"];
        if (!apiKey)
            return null;
        return new GroqProvider(new Groq({ apiKey }));
    },
};
