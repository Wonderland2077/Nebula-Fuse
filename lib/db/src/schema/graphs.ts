import { pgTable, text, serial, timestamp, integer, real } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const graphPhaseEnum = ["expanding", "clustering", "fused"] as const;

export const graphs = pgTable("graphs", {
  id: serial("id").primaryKey(),
  rootConcept: text("root_concept").notNull(),
  description: text("description"),
  phase: text("phase").notNull().default("expanding"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertGraphSchema = createInsertSchema(graphs).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertGraph = z.infer<typeof insertGraphSchema>;
export type Graph = typeof graphs.$inferSelect;

export const nodeTypeEnum = ["root", "concept", "bridge", "cluster-center"] as const;

export const nodes = pgTable("nodes", {
  id: serial("id").primaryKey(),
  graphId: integer("graph_id").notNull().references(() => graphs.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  description: text("description"),
  type: text("type").notNull().default("concept"),
  islandId: integer("island_id"),
  parentId: integer("parent_id"),
  depth: integer("depth").notNull().default(0),
  dimension: text("dimension"),
  weight: real("weight").notNull().default(1.0),
  x: real("x"),
  y: real("y"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertNodeSchema = createInsertSchema(nodes).omit({ id: true, createdAt: true });
export type InsertNode = z.infer<typeof insertNodeSchema>;
export type Node = typeof nodes.$inferSelect;

export const edgeTypeEnum = ["semantic", "bridge", "cluster"] as const;

export const edges = pgTable("edges", {
  id: serial("id").primaryKey(),
  graphId: integer("graph_id").notNull().references(() => graphs.id, { onDelete: "cascade" }),
  sourceId: integer("source_id").notNull().references(() => nodes.id, { onDelete: "cascade" }),
  targetId: integer("target_id").notNull().references(() => nodes.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("semantic"),
  label: text("label"),
  weight: real("weight").notNull().default(1.0),
});

export const insertEdgeSchema = createInsertSchema(edges).omit({ id: true });
export type InsertEdge = z.infer<typeof insertEdgeSchema>;
export type Edge = typeof edges.$inferSelect;
