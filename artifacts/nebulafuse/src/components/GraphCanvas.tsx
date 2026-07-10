import { useEffect, useRef, useState, useCallback } from 'react';
import * as d3 from 'd3';
import { Node, Edge } from '@workspace/api-client-react';
import { Maximize2 } from 'lucide-react';
import { Button } from './ui/button';

interface GraphCanvasProps {
  nodes: Node[];
  edges: Edge[];
  selectedNodeId: number | null;
  onSelectNode: (node: Node) => void;
  onExpandNode: (node: Node) => void;
}

/** Convert any #rrggbb hex color to rgba(..., alpha). Safe regardless of input format. */
function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.trim();
  const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(clean);
  if (!m) return `rgba(148,163,184,${alpha})`;
  return `rgba(${parseInt(m[1]!, 16)},${parseInt(m[2]!, 16)},${parseInt(m[3]!, 16)},${alpha})`;
}

// Cosmic color palette for islands
const cosmicColors = [
  '#a855f7', // deep purple
  '#3b82f6', // electric blue
  '#10b981', // nebula green
  '#f97316', // pulsar orange
  '#ec4899', // void magenta
  '#06b6d4', // teal
  '#eab308', // amber
];

export function GraphCanvas({ nodes, edges, selectedNodeId, onSelectNode, onExpandNode }: GraphCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  // Refs shared between the D3 effect and the fit-to-view button
  const svgRef = useRef<SVGSVGElement | null>(null);
  const zoomRef = useRef<d3.ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const simNodesRef = useRef<any[]>([]);

  // Update dimensions on mount and resize
  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const { width, height } = entries[0]!.contentRect;
      setDimensions({ width, height });
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // ── Fit-to-view: zooms + pans so all nodes are visible with padding ──
  const fitToView = useCallback(() => {
    const svgEl = svgRef.current;
    const zoom = zoomRef.current;
    const pts = simNodesRef.current;
    if (!svgEl || !zoom || pts.length === 0) return;

    const { width, height } = dimensions;
    const padding = 80;

    const xs = pts.map(n => n.x ?? 0);
    const ys = pts.map(n => n.y ?? 0);
    const minX = Math.min(...xs), maxX = Math.max(...xs);
    const minY = Math.min(...ys), maxY = Math.max(...ys);

    const graphW = maxX - minX || 1;
    const graphH = maxY - minY || 1;
    const cx = (minX + maxX) / 2;
    const cy = (minY + maxY) / 2;

    // Keep scale between 0.15 and 1.5; center the bounding box at SVG origin
    const k = Math.min(
      (width  - padding * 2) / graphW,
      (height - padding * 2) / graphH,
      1.5,
      Math.max(0.15, 1),
    );

    d3.select(svgEl)
      .transition()
      .duration(700)
      .ease(d3.easeCubicInOut)
      .call(zoom.transform, d3.zoomIdentity.translate(-cx * k, -cy * k).scale(k));
  }, [dimensions]);

  useEffect(() => {
    if (!containerRef.current || dimensions.width === 0 || dimensions.height === 0 || nodes.length === 0) return;

    // Clear previous SVG
    d3.select(containerRef.current).selectAll('svg').remove();

    const width = dimensions.width;
    const height = dimensions.height;

    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .extent([[0, 0], [width, height]])
      .scaleExtent([0.08, 6])
      .on('zoom', (event) => {
        g.attr('transform', event.transform);
      });

    const svg = d3.select(containerRef.current)
      .append('svg')
      .attr('width', width)
      .attr('height', height)
      .attr('viewBox', [-width / 2, -height / 2, width, height])
      .call(zoom);

    // Store refs for external access
    svgRef.current = svg.node();
    zoomRef.current = zoom;

    // Zoom container
    const g = svg.append('g');

    // Prepare simulation data
    const simulationNodes = nodes.map(d => ({ ...d }));
    const simulationEdges = edges.map(d => ({ ...d, source: d.sourceId, target: d.targetId }));

    // Sync live positions so fit-to-view always reads current coords
    simNodesRef.current = simulationNodes;

    // Helper: color generator based on islandId
    const getColor = (islandId: number | null) => {
      if (islandId === null) return '#94a3b8';
      return cosmicColors[islandId % cosmicColors.length]!;
    };

    const linkGroup = g.append('g');

    const link = linkGroup
      .selectAll('path')
      .data(simulationEdges)
      .join('path')
      .attr('stroke', (d: any) => {
        if (d.type === 'bridge') return 'rgba(125,220,255,0.9)';
        const srcId = typeof d.source === 'object' ? d.source.id : d.source;
        const sourceNode = simulationNodes.find(n => n.id === srcId);
        return hexToRgba(getColor(sourceNode?.islandId ?? null), 0.65);
      })
      .attr('stroke-width', (d: any) => d.type === 'bridge' ? 2.5 : 1.5)
      .attr('fill', 'none');

    // Edge labels — rendered at the visual midpoint of each edge
    const linkLabel = linkGroup
      .selectAll('text.edge-label')
      .data(simulationEdges.filter((d: any) => d.label && d.label !== 'bridge'))
      .join('text')
      .attr('class', 'edge-label')
      .text((d: any) => d.label ?? '')
      // Bridge labels: bright + pill-style; semantic: muted, small
      .attr('font-size', (d: any) => d.type === 'bridge' ? '10px' : '9px')
      .attr('font-weight', (d: any) => d.type === 'bridge' ? '700' : '400')
      .attr('fill', (d: any) => d.type === 'bridge' ? '#7ddcff' : 'rgba(203,213,225,0.70)')
      .attr('stroke', '#09101f')
      .attr('stroke-width', '2.5')
      .attr('stroke-linejoin', 'round')
      .attr('paint-order', 'stroke')
      .attr('text-anchor', 'middle')
      .attr('dominant-baseline', 'middle')
      .attr('class', 'font-mono select-none pointer-events-none');

    // Mutable ref so drag handlers always read the live sim value at call-time,
    // avoiding the JS temporal dead zone that `let sim!` hits at runtime.
    const simRef = { current: null as d3.Simulation<d3.SimulationNodeDatum, undefined> | null };

    const node = g.append('g')
      .selectAll('g')
      .data(simulationNodes)
      .join('g')
      .attr('class', 'cursor-pointer group')
      .call(drag());

    // Outer glow
    node.append('circle')
      .attr('r', (d: any) => getRadius(d) + 6)
      .attr('fill', (d: any) => getColor(d.islandId))
      .attr('opacity', 0.18);

    // Node circle
    node.append('circle')
      .attr('r', (d: any) => getRadius(d))
      .attr('fill', (d: any) => {
        if (d.type === 'bridge') return '#e0f2fe';
        if (d.type === 'root') return getColor(d.islandId);
        return hexToRgba(getColor(d.islandId), 0.22);
      })
      .attr('stroke', (d: any) => getColor(d.islandId))
      .attr('stroke-width', 2.5);

    // Selected ring
    node.append('circle')
      .attr('r', (d: any) => getRadius(d) + 8)
      .attr('fill', 'none')
      .attr('stroke', '#ffffff')
      .attr('stroke-width', 1.5)
      .attr('opacity', (d: any) => d.id === selectedNodeId ? 0.8 : 0);

    // Labels — paint-order: stroke gives a crisp outline on any background
    node.append('text')
      .text((d: any) => d.label)
      .attr('x', (d: any) => getRadius(d) + 6)
      .attr('y', 4)
      .attr('font-size', (d: any) => d.type === 'root' ? '14px' : '11px')
      .attr('font-weight', (d: any) => d.type === 'root' ? '700' : '500')
      .attr('fill', (d: any) => d.type === 'root' ? '#ffffff' : '#e2e8f0')
      .attr('stroke', '#09101f')
      .attr('stroke-width', '3')
      .attr('stroke-linejoin', 'round')
      .attr('paint-order', 'stroke')
      .attr('class', 'font-sans select-none pointer-events-none');

    // Interactions
    node.on('click', (_event: any, d: any) => {
      onSelectNode(nodes.find(n => n.id === d.id)!);
    });
    node.on('contextmenu', (event: any, d: any) => {
      event.preventDefault();
      onExpandNode(nodes.find(n => n.id === d.id)!);
    });

    // Force simulation — assign to simRef so drag handlers can access it
    simRef.current = d3.forceSimulation(simulationNodes as d3.SimulationNodeDatum[])
      .force('link', d3.forceLink(simulationEdges).id((d: any) => d.id).distance((d: any) => d.type === 'bridge' ? 200 : 80))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(0, 0))
      .force('collision', d3.forceCollide().radius((d: any) => getRadius(d) + 20))
      .on('tick', () => {
        link.attr('d', (d: any) => {
          const dx = d.target.x - d.source.x;
          const dy = d.target.y - d.source.y;
          const dr = Math.sqrt(dx * dx + dy * dy);
          if (d.type === 'bridge') return `M${d.source.x},${d.source.y} L${d.target.x},${d.target.y}`;
          return `M${d.source.x},${d.source.y}A${dr},${dr} 0 0,1 ${d.target.x},${d.target.y}`;
        });

        // Position edge labels at the visual midpoint of each edge.
        // For arcs, the visible peak is offset perpendicular to the chord —
        // we place the label there so it follows the line naturally.
        linkLabel.attr('transform', (d: any) => {
          const sx = d.source.x, sy = d.source.y;
          const tx = d.target.x, ty = d.target.y;
          if (d.type === 'bridge') {
            // straight line: simple midpoint
            return `translate(${(sx + tx) / 2},${(sy + ty) / 2})`;
          }
          // arc: midpoint is offset perpendicular to the chord by ~20% of chord length
          const mx = (sx + tx) / 2;
          const my = (sy + ty) / 2;
          const dx = tx - sx, dy2 = ty - sy;
          const len = Math.sqrt(dx * dx + dy2 * dy2) || 1;
          // perpendicular unit vector, offset toward the arc bulge
          const px = -dy2 / len, py = dx / len;
          const offset = len * 0.18; // how far to push the label off the chord
          return `translate(${mx + px * offset},${my + py * offset})`;
        });

        node.attr('transform', (d: any) => `translate(${d.x},${d.y})`);
        simNodesRef.current = simulationNodes;
      });

    // Drag behavior — reads simRef.current at handler call-time (always populated by then)
    function drag() {
      return d3.drag<SVGGElement, any>()
        .on('start', (event) => {
          if (!event.active) simRef.current?.alphaTarget(0.3).restart();
          event.subject.fx = event.subject.x;
          event.subject.fy = event.subject.y;
        })
        .on('drag', (event) => {
          event.subject.fx = event.x;
          event.subject.fy = event.y;
        })
        .on('end', (event) => {
          if (!event.active) simRef.current?.alphaTarget(0);
          event.subject.fx = null;
          event.subject.fy = null;
        });
    }

    return () => { simRef.current?.stop(); };
  }, [nodes, edges, dimensions, selectedNodeId, onSelectNode, onExpandNode]);

  return (
    <div ref={containerRef} className="w-full h-full relative bg-background">
      {/* Star dust atmosphere */}
      <div className="absolute inset-0 pointer-events-none starfield opacity-60" />

      {/* Fit-to-view button — top-right corner of canvas */}
      {nodes.length > 0 && (
        <button
          onClick={fitToView}
          title="Fit all nodes into view"
          className="absolute top-4 right-4 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-lg
                     bg-card/80 backdrop-blur border border-border/70 text-muted-foreground
                     hover:text-foreground hover:border-border hover:bg-card
                     transition-all duration-200 text-xs font-mono select-none"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          Fit view
        </button>
      )}
    </div>
  );
}

function getRadius(node: any) {
  switch (node.type) {
    case 'root': return 24;
    case 'cluster-center': return 18;
    case 'bridge': return 14;
    default: return 12;
  }
}
