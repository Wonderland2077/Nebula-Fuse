import { Router } from "express";
import { db } from "@workspace/db";
import { graphs, nodes, edges } from "@workspace/db";
import { eq, and, or } from "drizzle-orm";
import {
  CreateGraphBody,
  GetGraphParams,
  DeleteGraphParams,
  ExpandNodeParams,
  ExpandNodeBody,
  ClusterGraphParams,
  FuseGraphParams,
  FuseGraphBody,
  DeleteNodeParams,
  GetGraphStatsParams,
} from "@workspace/api-zod";
import {
  expandConcept,
  chooseInitialIslandDimensions,
  identifyBridges,
  computeRadialPosition,
  ALL_DIMENSIONS,
  type Dimension,
} from "../lib/semantic-engine.js";
import { aiRegistry } from "@workspace/ai-providers";

// ── helpers ──────────────────────────────────────────────────────────────────

/**
 * Expand a concept via the active AI provider with rule-based fallback.
 * Always resolves — never throws.
 */
async function expandConceptSafe(
  concept: string,
  dimension: Dimension,
  depth: number,
): Promise<Array<{ label: string; description: string; weight: number }>> {
  const provider = aiRegistry.getProvider();
  if (provider) {
    try {
      const nodes = await provider.expandConcept(concept, dimension, depth);
      if (nodes.length > 0) return nodes;
    } catch {
      // fall through to rule-based
    }
  }
  return expandConcept(concept, dimension, depth);
}

/**
 * Identify bridge concepts via the active AI provider with rule-based fallback.
 * Always resolves — never throws.
 */
async function identifyBridgesSafe(
  rootConcept: string,
  label1: string,
  label2: string,
): Promise<Array<{ label: string; description: string; confidence: number }>> {
  const provider = aiRegistry.getProvider();
  if (provider) {
    try {
      const bridges = await provider.identifyBridges(rootConcept, label1, label2);
      if (bridges.length > 0) return bridges;
    } catch {
      // fall through to rule-based
    }
  }
  return identifyBridges(rootConcept, label1, label2);
}

const router = Router();

// ---------- helpers ----------

async function buildGraphWithNodes(graphId: number) {
  const [graph] = await db.select().from(graphs).where(eq(graphs.id, graphId));
  if (!graph) return null;

  const allNodes = await db.select().from(nodes).where(eq(nodes.graphId, graphId));
  const allEdges = await db.select().from(edges).where(eq(edges.graphId, graphId));

  const islandCount = new Set(allNodes.map((n) => n.islandId).filter(Boolean)).size;

  return {
    graph: {
      ...graph,
      phase: graph.phase,
      nodeCount: allNodes.length,
      edgeCount: allEdges.length,
      islandCount,
      description: graph.description ?? null,
      createdAt: graph.createdAt.toISOString(),
      updatedAt: graph.updatedAt.toISOString(),
    },
    nodes: allNodes.map(serializeNode),
    edges: allEdges.map(serializeEdge),
  };
}

function serializeNode(n: typeof nodes.$inferSelect) {
  return {
    ...n,
    description: n.description ?? null,
    islandId: n.islandId ?? null,
    parentId: n.parentId ?? null,
    dimension: n.dimension ?? null,
    x: n.x ?? null,
    y: n.y ?? null,
    createdAt: n.createdAt.toISOString(),
  };
}

function serializeEdge(e: typeof edges.$inferSelect) {
  return {
    ...e,
    label: e.label ?? null,
  };
}

// ---------- GET /graphs ----------
router.get("/graphs", async (req, res) => {
  try {
    const allGraphs = await db.select().from(graphs).orderBy(graphs.createdAt);
    const result = await Promise.all(
      allGraphs.map(async (g) => {
        const allNodes = await db.select().from(nodes).where(eq(nodes.graphId, g.id));
        const allEdges = await db.select().from(edges).where(eq(edges.graphId, g.id));
        const islandCount = new Set(allNodes.map((n) => n.islandId).filter(Boolean)).size;
        return {
          ...g,
          nodeCount: allNodes.length,
          edgeCount: allEdges.length,
          islandCount,
          description: g.description ?? null,
          createdAt: g.createdAt.toISOString(),
          updatedAt: g.updatedAt.toISOString(),
        };
      })
    );
    res.json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to list graphs" });
  }
});

// ---------- POST /graphs ----------
router.post("/graphs", async (req, res) => {
  const parsed = CreateGraphBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const { rootConcept, description } = parsed.data;

  try {
    const graphTx = await db.transaction(async (tx) => {
      // Create graph
      const [graph] = await tx
        .insert(graphs)
        .values({ rootConcept, description: description ?? null, phase: "expanding" })
        .returning();

      if (!graph) throw new Error("Failed to create graph");

      // Create root node (island 1)
      const [rootNode] = await tx
        .insert(nodes)
        .values({
          graphId: graph.id,
          label: rootConcept,
          description: description ?? `核心概念：${rootConcept}`,
          type: "root",
          islandId: 1,
          parentId: null,
          depth: 0,
          dimension: null,
          weight: 1.0,
          x: 600,
          y: 400,
        })
        .returning();

      if (!rootNode) throw new Error("Failed to create root node");

      return { graphId: graph.id, rootNodeId: rootNode.id };
    });

    // ── AI / rule-based expansion (outside transaction — no connection held during LLM latency) ──
    const dims = chooseInitialIslandDimensions(rootConcept);
    const totalIslands = dims.length + 1;
    const islandData = await Promise.all(
      dims.map(async (dim, i) => ({
        dim,
        islandId: i + 2,
        children: await expandConceptSafe(rootConcept, dim, 1),
      })),
    );

    // ── Insert island nodes in a second transaction ──
    await db.transaction(async (tx) => {
      for (const { dim, islandId, children } of islandData) {
        for (let j = 0; j < children.length; j++) {
          const child = children[j]!;
          const pos = computeRadialPosition(islandId, j, children.length, 1, totalIslands);
          await tx.insert(nodes).values({
            graphId: graphTx.graphId,
            label: child.label,
            description: child.description,
            type: "concept",
            islandId,
            parentId: graphTx.rootNodeId,
            depth: 1,
            dimension: dim,
            weight: child.weight,
            x: pos.x,
            y: pos.y,
          });
        }
      }
    });

    const result = await buildGraphWithNodes(graphTx.graphId);
    res.status(201).json(result);
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to create graph" });
  }
});

// ---------- GET /graphs/:graphId ----------
router.get("/graphs/:graphId", async (req, res) => {
  const parsed = GetGraphParams.safeParse({ graphId: Number(req.params["graphId"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid graphId" });
    return;
  }
  const { graphId } = parsed.data;
  const result = await buildGraphWithNodes(graphId);
  if (!result) {
    res.status(404).json({ error: "Graph not found" });
    return;
  }
  res.json(result);
});

// ---------- DELETE /graphs/:graphId ----------
router.delete("/graphs/:graphId", async (req, res) => {
  const parsed = DeleteGraphParams.safeParse({ graphId: Number(req.params["graphId"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid graphId" });
    return;
  }
  await db.delete(graphs).where(eq(graphs.id, parsed.data.graphId));
  res.status(204).send();
});

// ---------- POST /graphs/:graphId/nodes/:nodeId/expand ----------
router.post("/graphs/:graphId/nodes/:nodeId/expand", async (req, res) => {
  const paramsParsed = ExpandNodeParams.safeParse({
    graphId: Number(req.params["graphId"]),
    nodeId: Number(req.params["nodeId"]),
  });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const bodyParsed = ExpandNodeBody.safeParse(req.body ?? {});
  const { graphId, nodeId } = paramsParsed.data;
  const dimension = (bodyParsed.success ? bodyParsed.data.dimension : undefined) as Dimension | undefined;
  const asNewIsland = bodyParsed.success ? bodyParsed.data.asNewIsland : false;

  try {
    const [graph] = await db.select().from(graphs).where(eq(graphs.id, graphId));
    if (!graph) {
      res.status(404).json({ error: "Graph not found" });
      return;
    }

    const [parentNode] = await db.select().from(nodes).where(and(eq(nodes.id, nodeId), eq(nodes.graphId, graphId)));
    if (!parentNode) {
      res.status(404).json({ error: "Node not found" });
      return;
    }

    // Pick dimension
    const chosenDim: Dimension = dimension ?? (ALL_DIMENSIONS[Math.floor(Math.random() * ALL_DIMENSIONS.length)] as Dimension);

    // Determine island
    const allNodes = await db.select().from(nodes).where(eq(nodes.graphId, graphId));
    const existingIslands = new Set(allNodes.map((n) => n.islandId).filter(Boolean));
    const maxIslandId = Math.max(0, ...Array.from(existingIslands).map(Number));

    const targetIslandId = asNewIsland ? maxIslandId + 1 : (parentNode.islandId ?? maxIslandId + 1);
    const newIsland = targetIslandId > maxIslandId;

    // Generate children (AI provider if available, rule-based fallback)
    const concept = graph.rootConcept;
    const childConcept = parentNode.type === "root" ? concept : parentNode.label;
    const children = await expandConceptSafe(childConcept, chosenDim, parentNode.depth + 1);

    const totalIslands = newIsland ? maxIslandId + 1 : maxIslandId;
    const { newNodes, newEdges } = await db.transaction(async (tx) => {
      const insertedNodes: (typeof nodes.$inferSelect)[] = [];
      const insertedEdges: (typeof edges.$inferSelect)[] = [];

      for (let j = 0; j < children.length; j++) {
        const child = children[j]!;
        const pos = computeRadialPosition(
          targetIslandId,
          j,
          children.length,
          parentNode.depth + 1,
          totalIslands
        );

        const [childNode] = await tx
          .insert(nodes)
          .values({
            graphId,
            label: child.label,
            description: child.description,
            type: "concept",
            islandId: targetIslandId,
            parentId: nodeId,
            depth: parentNode.depth + 1,
            dimension: chosenDim,
            weight: child.weight,
            x: pos.x,
            y: pos.y,
          })
          .returning();

        if (!childNode) continue;
        insertedNodes.push(childNode);

        if (!asNewIsland && parentNode.islandId === targetIslandId) {
          const [edge] = await tx
            .insert(edges)
            .values({
              graphId,
              sourceId: nodeId,
              targetId: childNode.id,
              type: "semantic",
              label: chosenDim,
              weight: child.weight,
            })
            .returning();
          if (edge) insertedEdges.push(edge);
        }
      }

      return { newNodes: insertedNodes, newEdges: insertedEdges };
    });

    res.json({
      newNodes: newNodes.map(serializeNode),
      newEdges: newEdges.map(serializeEdge),
      islandId: targetIslandId,
      message: `在「${chosenDim}」维度上扩展了 ${newNodes.length} 个新概念节点${newIsland ? "（新孤岛）" : ""}`,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to expand node" });
  }
});

// ---------- POST /graphs/:graphId/cluster ----------
router.post("/graphs/:graphId/cluster", async (req, res) => {
  const parsed = ClusterGraphParams.safeParse({ graphId: Number(req.params["graphId"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid graphId" });
    return;
  }
  const { graphId } = parsed.data;

  try {
    const [graph] = await db.select().from(graphs).where(eq(graphs.id, graphId));
    if (!graph) {
      res.status(404).json({ error: "Graph not found" });
      return;
    }

    const allNodes = await db.select().from(nodes).where(eq(nodes.graphId, graphId));

    // Group by island
    const islandMap = new Map<number, typeof allNodes>();
    for (const node of allNodes) {
      const id = node.islandId ?? 0;
      if (!islandMap.has(id)) islandMap.set(id, []);
      islandMap.get(id)!.push(node);
    }

    const clusters = Array.from(islandMap.entries()).map(([islandId, islandNodes]) => {
      const dims = [...new Set(islandNodes.map((n) => n.dimension).filter(Boolean))];
      const center = islandNodes.find((n) => n.type === "root") ?? islandNodes[0]!;
      return {
        islandId,
        nodeIds: islandNodes.map((n) => n.id),
        centerLabel: center.label,
        theme: dims.join(" · ") || graph.rootConcept,
      };
    });

    // Identify bridge candidates between island pairs
    const islandIds = Array.from(islandMap.keys());
    const bridgeCandidates: Array<{
      label: string;
      description: string;
      connectsIslands: number[];
      confidence: number;
    }> = [];

    for (let i = 0; i < islandIds.length; i++) {
      for (let j = i + 1; j < islandIds.length; j++) {
        const id1 = islandIds[i]!;
        const id2 = islandIds[j]!;
        const island1 = clusters.find((c) => c.islandId === id1)!;
        const island2 = clusters.find((c) => c.islandId === id2)!;
        if (!island1 || !island2) continue;

        const bridges = await identifyBridgesSafe(graph.rootConcept, island1.theme, island2.theme);
        for (const b of bridges.slice(0, 1)) {
          bridgeCandidates.push({
            ...b,
            connectsIslands: [id1, id2],
          });
        }
      }
    }

    // Update graph phase
    await db.update(graphs).set({ phase: "clustering", updatedAt: new Date() }).where(eq(graphs.id, graphId));

    res.json({
      clusters,
      bridgeCandidates,
      message: `发现 ${clusters.length} 个知识孤岛，识别出 ${bridgeCandidates.length} 个候选桥接节点`,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to cluster graph" });
  }
});

// ---------- POST /graphs/:graphId/fuse ----------
router.post("/graphs/:graphId/fuse", async (req, res) => {
  const paramsParsed = FuseGraphParams.safeParse({ graphId: Number(req.params["graphId"]) });
  if (!paramsParsed.success) {
    res.status(400).json({ error: "Invalid graphId" });
    return;
  }
  const bodyParsed = FuseGraphBody.safeParse(req.body ?? {});
  const { graphId } = paramsParsed.data;

  try {
    const [graph] = await db.select().from(graphs).where(eq(graphs.id, graphId));
    if (!graph) {
      res.status(404).json({ error: "Graph not found" });
      return;
    }

    const allNodes = await db.select().from(nodes).where(eq(nodes.graphId, graphId));
    const islandMap = new Map<number, typeof allNodes>();
    for (const node of allNodes) {
      const id = node.islandId ?? 0;
      if (!islandMap.has(id)) islandMap.set(id, []);
      islandMap.get(id)!.push(node);
    }

    const islandIds = Array.from(islandMap.keys()).filter((id) => id > 0);
    const cx = 600;
    const cy = 400;

    // ── Pre-compute bridges outside the transaction (no DB connection held during LLM call) ──
    interface BridgePlan {
      rep1: (typeof allNodes)[number];
      rep2: (typeof allNodes)[number];
      bridge: { label: string; description: string; confidence: number };
      island1Center: (typeof allNodes)[number];
      island2Center: (typeof allNodes)[number];
    }

    const bridgePlans: BridgePlan[] = [];
    await Promise.all(
      islandIds.flatMap((id1, i) =>
        islandIds.slice(i + 1).map(async (id2) => {
          const island1Nodes = islandMap.get(id1) ?? [];
          const island2Nodes = islandMap.get(id2) ?? [];

          const rep1 = [...island1Nodes].sort((a, b) => b.weight - a.weight)[0];
          const rep2 = [...island2Nodes].sort((a, b) => b.weight - a.weight)[0];
          if (!rep1 || !rep2) return;

          const bridges = await identifyBridgesSafe(graph.rootConcept, rep1.label, rep2.label);
          const bridge = bridges[0];
          if (!bridge) return;

          const island1Center =
            island1Nodes.find((n) => n.depth === Math.min(...island1Nodes.map((x) => x.depth))) ?? island1Nodes[0];
          const island2Center =
            island2Nodes.find((n) => n.depth === Math.min(...island2Nodes.map((x) => x.depth))) ?? island2Nodes[0];
          if (!island1Center || !island2Center) return;

          bridgePlans.push({ rep1, rep2, bridge, island1Center, island2Center });
        }),
      ),
    );

    // ── Insert all bridges in a single transaction ──
    const { newNodes, newEdges } = await db.transaction(async (tx) => {
      const insertedNodes: (typeof nodes.$inferSelect)[] = [];
      const insertedEdges: (typeof edges.$inferSelect)[] = [];

      for (const { rep1, rep2, bridge, island1Center, island2Center } of bridgePlans) {
        const bridgeX = ((island1Center.x ?? cx) + (island2Center.x ?? cx)) / 2;
        const bridgeY = ((island1Center.y ?? cy) + (island2Center.y ?? cy)) / 2;

        const [bridgeNode] = await tx
          .insert(nodes)
          .values({
            graphId,
            label: bridge.label,
            description: bridge.description,
            type: "bridge",
            islandId: null,
            parentId: null,
            depth: 0,
            dimension: "bridge",
            weight: bridge.confidence,
            x: bridgeX,
            y: bridgeY,
          })
          .returning();

        if (!bridgeNode) continue;
        insertedNodes.push(bridgeNode);

        const [e1] = await tx
          .insert(edges)
          .values({ graphId, sourceId: rep1.id, targetId: bridgeNode.id, type: "bridge", label: "连通", weight: bridge.confidence })
          .returning();
        const [e2] = await tx
          .insert(edges)
          .values({ graphId, sourceId: bridgeNode.id, targetId: rep2.id, type: "bridge", label: "连通", weight: bridge.confidence })
          .returning();

        if (e1) insertedEdges.push(e1);
        if (e2) insertedEdges.push(e2);
      }

      await tx.update(graphs).set({ phase: "fused", updatedAt: new Date() }).where(eq(graphs.id, graphId));
      return { newNodes: insertedNodes, newEdges: insertedEdges };
    });

    res.json({
      newNodes: newNodes.map(serializeNode),
      newEdges: newEdges.map(serializeEdge),
      phase: "fused",
      message: `拓扑融合完成：生成 ${newNodes.length} 个桥接节点，建立 ${newEdges.length} 条跨岛连接，多中心复杂网络已形成`,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to fuse graph" });
  }
});

// ---------- DELETE /graphs/:graphId/nodes/:nodeId ----------
router.delete("/graphs/:graphId/nodes/:nodeId", async (req, res) => {
  const parsed = DeleteNodeParams.safeParse({
    graphId: Number(req.params["graphId"]),
    nodeId: Number(req.params["nodeId"]),
  });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid params" });
    return;
  }
  const { graphId, nodeId } = parsed.data;
  // FK ON DELETE CASCADE on edges.sourceId/targetId handles edge cleanup automatically
  await db.delete(nodes).where(and(eq(nodes.id, nodeId), eq(nodes.graphId, graphId)));
  res.status(204).send();
});

// ---------- GET /graphs/:graphId/stats ----------
router.get("/graphs/:graphId/stats", async (req, res) => {
  const parsed = GetGraphStatsParams.safeParse({ graphId: Number(req.params["graphId"]) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid graphId" });
    return;
  }
  const { graphId } = parsed.data;

  try {
    const [graph] = await db.select().from(graphs).where(eq(graphs.id, graphId));
    if (!graph) {
      res.status(404).json({ error: "Graph not found" });
      return;
    }

    const allNodes = await db.select().from(nodes).where(eq(nodes.graphId, graphId));
    const allEdges = await db.select().from(edges).where(eq(edges.graphId, graphId));

    const islands = new Set(allNodes.map((n) => n.islandId).filter((id) => id !== null)).size;
    const bridgeNodes = allNodes.filter((n) => n.type === "bridge").length;
    const maxDepth = allNodes.length > 0 ? Math.max(...allNodes.map((n) => n.depth)) : 0;
    const avgConnections = allNodes.length > 0 ? (allEdges.length * 2) / allNodes.length : 0;
    const dims = [...new Set(allNodes.map((n) => n.dimension).filter(Boolean))];

    res.json({
      graphId,
      phase: graph.phase,
      totalNodes: allNodes.length,
      totalEdges: allEdges.length,
      islands,
      bridgeNodes,
      maxDepth,
      avgConnections: Math.round(avgConnections * 100) / 100,
      expansionDimensions: dims,
    });
  } catch (err) {
    req.log.error(err);
    res.status(500).json({ error: "Failed to get stats" });
  }
});

export default router;
