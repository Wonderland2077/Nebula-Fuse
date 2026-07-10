/**
 * NebulaFuse Semantic Expansion Engine
 *
 * Rule-based semantic expansion that generates concept hierarchies
 * across multiple dimensions for any root concept.
 */

export type Dimension =
  | "causes"
  | "effects"
  | "components"
  | "examples"
  | "opposites"
  | "applications"
  | "related-fields"
  | "critiques"
  | "historical"
  | "future"
  | "mechanisms"
  | "actors";

export const ALL_DIMENSIONS: Dimension[] = [
  "causes",
  "effects",
  "components",
  "examples",
  "opposites",
  "applications",
  "related-fields",
  "critiques",
  "historical",
  "future",
  "mechanisms",
  "actors",
];

export const DIMENSION_LABELS: Record<Dimension, string> = {
  causes: "Causal Factors",
  effects: "Emergent Effects",
  components: "Structural Components",
  examples: "Manifestations",
  opposites: "Contrasting Concepts",
  applications: "Applied Domains",
  "related-fields": "Adjacent Fields",
  critiques: "Critical Perspectives",
  historical: "Historical Origins",
  future: "Future Trajectories",
  mechanisms: "Underlying Mechanisms",
  actors: "Key Actors & Agents",
};

interface ConceptExpansion {
  dimension: Dimension;
  nodes: Array<{ label: string; description: string; weight: number }>;
}

// Seed expansions for well-known concepts
const CONCEPT_SEEDS: Record<string, ConceptExpansion[]> = {
  "人工智能": [
    { dimension: "components", nodes: [
      { label: "机器学习", description: "通过数据训练模型的统计方法", weight: 0.95 },
      { label: "深度学习", description: "多层神经网络的学习架构", weight: 0.93 },
      { label: "自然语言处理", description: "计算机理解和生成人类语言", weight: 0.90 },
      { label: "计算机视觉", description: "机器感知和理解视觉信息", weight: 0.88 },
    ]},
    { dimension: "effects", nodes: [
      { label: "劳动力市场变革", description: "自动化对就业结构的深层影响", weight: 0.85 },
      { label: "认知增强", description: "AI辅助人类决策和创造力", weight: 0.82 },
      { label: "算法偏见", description: "训练数据中隐含的系统性歧视", weight: 0.78 },
    ]},
    { dimension: "critiques", nodes: [
      { label: "黑盒问题", description: "模型决策过程的不可解释性", weight: 0.88 },
      { label: "数据隐私侵蚀", description: "大规模数据收集引发的隐私危机", weight: 0.85 },
      { label: "超级智能风险", description: "AI能力超越人类控制的生存风险", weight: 0.80 },
    ]},
    { dimension: "related-fields", nodes: [
      { label: "认知科学", description: "研究智能和思维的跨学科领域", weight: 0.82 },
      { label: "伦理学", description: "AI发展中的道德哲学问题", weight: 0.80 },
      { label: "神经科学", description: "人脑运作机制对AI的启发", weight: 0.78 },
    ]},
  ],
  "consciousness": [
    { dimension: "components", nodes: [
      { label: "Qualia", description: "The subjective feel of experience", weight: 0.95 },
      { label: "Self-awareness", description: "Metacognitive reflection on one's own states", weight: 0.92 },
      { label: "Intentionality", description: "The aboutness of mental states", weight: 0.88 },
      { label: "Phenomenal experience", description: "Raw qualitative character of perception", weight: 0.85 },
    ]},
    { dimension: "related-fields", nodes: [
      { label: "Neuroscience", description: "Neural correlates of conscious experience", weight: 0.90 },
      { label: "Quantum mechanics", description: "Penrose-Hameroff orchestrated reduction", weight: 0.72 },
      { label: "Philosophy of mind", description: "Conceptual frameworks for mental phenomena", weight: 0.95 },
    ]},
  ],
};

/**
 * Generate semantic children for a concept along a given dimension.
 * Falls back to template-based generation for unknown concepts.
 */
export function expandConcept(
  concept: string,
  dimension: Dimension,
  depth: number = 1
): Array<{ label: string; description: string; weight: number }> {
  // Check seed data first (case-insensitive)
  const seedKey = Object.keys(CONCEPT_SEEDS).find(
    (k) => k.toLowerCase() === concept.toLowerCase()
  );
  if (seedKey) {
    const seed = CONCEPT_SEEDS[seedKey]!;
    const dimData = seed.find((d) => d.dimension === dimension);
    if (dimData) return dimData.nodes;
  }

  // Template-based generation
  return generateFromTemplates(concept, dimension, depth);
}

function generateFromTemplates(
  concept: string,
  dimension: Dimension,
  depth: number
): Array<{ label: string; description: string; weight: number }> {
  const c = concept;
  const count = depth === 0 ? 5 : depth === 1 ? 4 : 3;

  const templates: Record<Dimension, Array<{ label: string; description: string; weight: number }>> = {
    causes: [
      { label: `${c}的历史根源`, description: `${c}在历史演变中的起源与形成条件`, weight: 0.88 },
      { label: `${c}的结构性动因`, description: `系统内部推动${c}产生的深层机制`, weight: 0.85 },
      { label: `${c}的环境诱因`, description: `外部环境因素对${c}的催化作用`, weight: 0.82 },
      { label: `${c}的认知前提`, description: `理解和接受${c}所需的先验认知框架`, weight: 0.78 },
      { label: `${c}的社会条件`, description: `使${c}得以发展的社会文化土壤`, weight: 0.75 },
    ],
    effects: [
      { label: `${c}的直接影响`, description: `${c}在短时间尺度内的可观测后果`, weight: 0.90 },
      { label: `${c}的系统性变革`, description: `${c}对更大系统的结构性重塑`, weight: 0.85 },
      { label: `${c}的涌现效应`, description: `多个因素叠加后产生的非线性结果`, weight: 0.80 },
      { label: `${c}的长期演化`, description: `${c}在时间维度上的演变轨迹`, weight: 0.78 },
      { label: `${c}的反作用力`, description: `系统对${c}产生的逆向调节机制`, weight: 0.75 },
    ],
    components: [
      { label: `${c}的核心要素`, description: `构成${c}不可或缺的基本单元`, weight: 0.92 },
      { label: `${c}的运作机制`, description: `${c}内部各要素的协作与互动方式`, weight: 0.88 },
      { label: `${c}的边界条件`, description: `定义${c}适用范围的约束与限制`, weight: 0.82 },
      { label: `${c}的支撑基础设施`, description: `维持${c}运转所需的底层支撑体系`, weight: 0.80 },
      { label: `${c}的接口与耦合`, description: `${c}与外部系统的连接与交互方式`, weight: 0.77 },
    ],
    examples: [
      { label: `${c}的典型案例`, description: `${c}在现实中的标志性实例`, weight: 0.88 },
      { label: `${c}的边缘案例`, description: `检验${c}概念边界的极端或异常情形`, weight: 0.82 },
      { label: `${c}的历史先例`, description: `历史上与${c}相似的参照案例`, weight: 0.78 },
      { label: `${c}的反例`, description: `帮助厘清${c}定义的否定性案例`, weight: 0.75 },
    ],
    opposites: [
      { label: `${c}的对立概念`, description: `与${c}形成逻辑对立的核心概念`, weight: 0.88 },
      { label: `${c}的消解力量`, description: `试图否定或瓦解${c}的力量`, weight: 0.82 },
      { label: `${c}的替代路径`, description: `在不预设${c}的情况下达成同等目标的方式`, weight: 0.78 },
      { label: `${c}的内在矛盾`, description: `${c}内部蕴含的悖论与张力`, weight: 0.75 },
    ],
    applications: [
      { label: `${c}在工程领域的应用`, description: `${c}原理在技术系统中的落地实践`, weight: 0.85 },
      { label: `${c}在政策制定中的运用`, description: `${c}视角如何指导治理决策`, weight: 0.82 },
      { label: `${c}在教育中的实践`, description: `${c}如何重塑知识传递与学习方式`, weight: 0.78 },
      { label: `${c}的商业化应用`, description: `${c}转化为可交付产品或服务的路径`, weight: 0.75 },
    ],
    "related-fields": [
      { label: `${c}与复杂系统理论`, description: `${c}在涌现与自组织框架下的诠释`, weight: 0.82 },
      { label: `${c}的跨学科接口`, description: `${c}与其他知识领域的交叉地带`, weight: 0.85 },
      { label: `${c}的哲学根基`, description: `${c}所依托的形而上学与认识论预设`, weight: 0.80 },
      { label: `${c}的数学化表达`, description: `${c}的形式化建模与量化分析方法`, weight: 0.78 },
    ],
    critiques: [
      { label: `对${c}的认识论批判`, description: `质疑${c}知识论基础的根本性挑战`, weight: 0.85 },
      { label: `${c}的权力结构分析`, description: `揭示${c}背后的权力关系与意识形态`, weight: 0.82 },
      { label: `${c}的实践局限`, description: `${c}在现实应用中遭遇的具体困境`, weight: 0.80 },
      { label: `${c}的伦理争议`, description: `围绕${c}产生的价值冲突与道德困境`, weight: 0.78 },
    ],
    historical: [
      { label: `${c}的思想起源`, description: `${c}概念在思想史上的最早表述`, weight: 0.88 },
      { label: `${c}的范式转换`, description: `历史上对${c}理解方式的根本性转变`, weight: 0.85 },
      { label: `${c}的制度化进程`, description: `${c}如何从思想演变为社会制度`, weight: 0.80 },
      { label: `${c}的历史争议`, description: `历史上围绕${c}产生的重大论争`, weight: 0.77 },
    ],
    future: [
      { label: `${c}的近期演化趋势`, description: `${c}在未来十年可预期的发展走向`, weight: 0.85 },
      { label: `${c}的技术奇点`, description: `技术突破可能引发的对${c}的颠覆性影响`, weight: 0.80 },
      { label: `${c}的生态位演变`, description: `${c}在未来知识图谱中的位置迁移`, weight: 0.77 },
      { label: `${c}的消亡或超越`, description: `${c}被更高阶概念取代的可能情景`, weight: 0.73 },
    ],
    mechanisms: [
      { label: `${c}的反馈回路`, description: `${c}系统内部的正负反馈调节机制`, weight: 0.88 },
      { label: `${c}的相变动力学`, description: `${c}从一种状态跃迁到另一种状态的临界条件`, weight: 0.85 },
      { label: `${c}的信息传递路径`, description: `${c}中信号与意义的传导机制`, weight: 0.82 },
      { label: `${c}的能量/资源流动`, description: `${c}运作所依赖的资源分配与转化模式`, weight: 0.78 },
    ],
    actors: [
      { label: `${c}的推动者`, description: `积极塑造和推进${c}的关键行动者`, weight: 0.85 },
      { label: `${c}的阻力来源`, description: `抵制或减缓${c}发展的利益相关方`, weight: 0.82 },
      { label: `${c}的受益群体`, description: `从${c}中获益最多的社会群体`, weight: 0.80 },
      { label: `${c}的边缘化群体`, description: `在${c}进程中被忽视或受损的群体`, weight: 0.78 },
    ],
  };

  const result = templates[dimension] || templates.components!;
  return result.slice(0, count);
}

/**
 * Choose which dimensions to auto-expand as separate islands
 * when first creating a graph.
 */
export function chooseInitialIslandDimensions(concept: string): Dimension[] {
  // Always create 3-4 islands for visual interest
  const preferred: Dimension[] = ["components", "effects", "related-fields", "critiques"];
  return preferred;
}

/**
 * Identify potential bridge concepts between two island themes.
 */
export function identifyBridges(
  concept: string,
  island1Theme: string,
  island2Theme: string
): Array<{ label: string; description: string; confidence: number }> {
  return [
    {
      label: `${island1Theme}与${island2Theme}的接合点`,
      description: `连接${island1Theme}和${island2Theme}两个维度的关键过渡概念`,
      confidence: 0.88,
    },
    {
      label: `${concept}的整合框架`,
      description: `能够同时容纳${island1Theme}和${island2Theme}视角的统一分析框架`,
      confidence: 0.82,
    },
    {
      label: `跨维度涌现`,
      description: `${island1Theme}与${island2Theme}交叉碰撞时产生的新概念节点`,
      confidence: 0.78,
    },
  ];
}

/**
 * Compute a pseudo-radial layout position for a node.
 */
export function computeRadialPosition(
  islandId: number,
  nodeIndex: number,
  totalInIsland: number,
  depth: number,
  islandCount: number
): { x: number; y: number } {
  const CANVAS_W = 1200;
  const CANVAS_H = 800;
  const CENTER_X = CANVAS_W / 2;
  const CENTER_Y = CANVAS_H / 2;

  // Place each island center around the main center
  const islandAngle = ((islandId - 1) / Math.max(islandCount, 1)) * Math.PI * 2;
  const islandRadius = islandCount <= 1 ? 0 : 280;
  const islandCX = CENTER_X + Math.cos(islandAngle) * islandRadius;
  const islandCY = CENTER_Y + Math.sin(islandAngle) * islandRadius;

  if (depth === 0) return { x: islandCX, y: islandCY };

  const nodeAngle = islandAngle + ((nodeIndex / totalInIsland) * Math.PI * 2 - Math.PI);
  const nodeRadius = depth * 120 + 60;
  return {
    x: islandCX + Math.cos(nodeAngle) * nodeRadius,
    y: islandCY + Math.sin(nodeAngle) * nodeRadius,
  };
}
