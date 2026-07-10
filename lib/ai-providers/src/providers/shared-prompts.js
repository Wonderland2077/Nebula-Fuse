/**
 * Shared prompt builders and JSON parsers used by all providers.
 * Providers differ only in their SDK client — prompts are identical.
 */
const DIMENSION_LABELS = {
    causes: "Causal Factors / Origins",
    effects: "Emergent Effects & Consequences",
    components: "Structural Components & Sub-parts",
    examples: "Concrete Manifestations & Instances",
    opposites: "Contrasting & Opposing Concepts",
    applications: "Applied Domains & Use-cases",
    "related-fields": "Adjacent Fields & Cross-disciplines",
    critiques: "Critical Perspectives & Challenges",
    historical: "Historical Origins & Evolution",
    future: "Future Trajectories & Possibilities",
    mechanisms: "Underlying Mechanisms & Processes",
    actors: "Key Actors, Agents & Stakeholders",
};
export function buildExpandPrompt(concept, dimension, depth) {
    const dimLabel = DIMENSION_LABELS[dimension] ?? dimension;
    const count = depth === 0 ? 5 : depth === 1 ? 4 : 3;
    const system = [
        "You are a knowledge-graph expert that generates conceptual nodes for academic and research purposes.",
        "Respond ONLY with a valid JSON array. No markdown fences, no explanation, no extra text.",
        "Each element must have exactly these fields: label (string), description (string), weight (number 0.70–0.97).",
    ].join(" ");
    const user = [
        `Root concept: "${concept}"`,
        `Semantic dimension: "${dimension}" (${dimLabel})`,
        `Graph depth of parent node: ${depth} (0 = root; higher = more specific)`,
        "",
        `Generate exactly ${count} child concept nodes that represent the **${dimLabel}** of "${concept}".`,
        "",
        "Rules:",
        "- label: 2–7 words, evocative and distinctive",
        "- description: 12–25 words, precise and informative",
        "- weight: higher (0.90+) for more central/important concepts",
        "- Mix languages if the input concept uses a non-English language",
        "- Do NOT repeat the root concept verbatim as the label",
        "",
        `Return a JSON array of ${count} objects. Example format:`,
        `[{"label":"Example Node","description":"Brief precise description of this concept node.","weight":0.88}]`,
    ].join("\n");
    return { system, user };
}
export function buildBridgePrompt(rootConcept, label1, label2) {
    const system = [
        "You are a knowledge-graph expert that finds conceptual bridges between isolated idea clusters.",
        "Respond ONLY with a valid JSON array. No markdown fences, no explanation, no extra text.",
        "Each element must have exactly these fields: label (string), description (string), confidence (number 0.65–0.95).",
    ].join(" ");
    const user = [
        `Root concept: "${rootConcept}"`,
        `Island A representative: "${label1}"`,
        `Island B representative: "${label2}"`,
        "",
        `Find 2–3 bridge concepts that **connect** "${label1}" and "${label2}" as facets of "${rootConcept}".`,
        "A bridge concept is a higher-order idea, shared mechanism, or conceptual interface linking the two.",
        "",
        "Rules:",
        "- label: 2–7 words",
        "- description: 15–28 words explaining HOW this concept bridges the two islands",
        "- confidence: higher (0.90+) for stronger, more obvious bridges",
        "",
        `Return a JSON array of 2–3 objects. Example format:`,
        `[{"label":"Integrative Framework","description":"Unifies the causal logic of Island A with the structural patterns of Island B.","confidence":0.85}]`,
    ].join("\n");
    return { system, user };
}
/** Parse LLM JSON output with fallback — never throws. */
export function parseConceptNodes(raw) {
    try {
        // Strip markdown fences if the model ignores the system prompt
        const cleaned = raw
            .replace(/^```(?:json)?\s*/m, "")
            .replace(/\s*```$/m, "")
            .trim();
        const parsed = JSON.parse(cleaned);
        if (!Array.isArray(parsed))
            return null;
        return parsed
            .filter((n) => typeof n.label === "string" &&
            typeof n.description === "string" &&
            typeof n.weight === "number")
            .map((n) => ({
            label: String(n.label).trim(),
            description: String(n.description).trim(),
            weight: Math.min(1, Math.max(0, Number(n.weight))),
        }));
    }
    catch {
        return null;
    }
}
export function parseBridgeNodes(raw) {
    try {
        const cleaned = raw
            .replace(/^```(?:json)?\s*/m, "")
            .replace(/\s*```$/m, "")
            .trim();
        const parsed = JSON.parse(cleaned);
        if (!Array.isArray(parsed))
            return null;
        return parsed
            .filter((n) => typeof n.label === "string" &&
            typeof n.description === "string" &&
            typeof n.confidence === "number")
            .map((n) => ({
            label: String(n.label).trim(),
            description: String(n.description).trim(),
            confidence: Math.min(1, Math.max(0, Number(n.confidence))),
        }));
    }
    catch {
        return null;
    }
}
