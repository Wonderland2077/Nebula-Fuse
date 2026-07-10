import { useState, useRef, useEffect } from 'react';
import { useLocation, useParams } from 'wouter';
import { 
  useCreateGraph, 
  useGetGraph, 
  useExpandNode,
  useClusterGraph,
  useFuseGraph,
  Node,
  getGetGraphQueryKey,
  getListGraphsQueryKey,
  getGetGraphStatsQueryKey
} from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Sidebar } from '@/components/Sidebar';
import { GraphCanvas } from '@/components/GraphCanvas';
import { NodePanel } from '@/components/NodePanel';
import { ControlBar } from '@/components/ControlBar';
import { Sparkles } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function MainApp() {
  const [location, setLocation] = useLocation();
  const params = useParams();
  const graphId = params.id ? parseInt(params.id, 10) : null;
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [inputConcept, setInputConcept] = useState('');
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);

  const createGraph = useCreateGraph();
  const expandNode = useExpandNode();
  const clusterGraph = useClusterGraph();
  const fuseGraph = useFuseGraph();

  // Load graph data
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: graphData, isLoading: isLoadingGraph } = useGetGraph(graphId!, {
    query: { enabled: !!graphId } as any
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputConcept.trim()) return;
    try {
      const res = await createGraph.mutateAsync({ data: { rootConcept: inputConcept } });
      queryClient.invalidateQueries({ queryKey: getListGraphsQueryKey() });
      setLocation(`/graph/${res.graph.id}`);
      setInputConcept('');
    } catch (err) {
      toast({ title: 'Error creating graph', variant: 'destructive' });
    }
  };

  const handleExpandNode = async (nodeToExpand: Node) => {
    if (!graphId) return;
    try {
      const res = await expandNode.mutateAsync({ 
        graphId, 
        nodeId: nodeToExpand.id 
      });
      toast({ title: 'Node expanded', description: res.message });
      queryClient.invalidateQueries({ queryKey: getGetGraphQueryKey(graphId) });
      queryClient.invalidateQueries({ queryKey: getGetGraphStatsQueryKey(graphId) });
    } catch (err) {
      toast({ title: 'Expansion failed', variant: 'destructive' });
    }
  };

  const handleCluster = async () => {
    if (!graphId) return;
    try {
      const res = await clusterGraph.mutateAsync({ graphId });
      toast({ title: 'Clustering complete', description: res.message });
      queryClient.invalidateQueries({ queryKey: getGetGraphQueryKey(graphId) });
      queryClient.invalidateQueries({ queryKey: getGetGraphStatsQueryKey(graphId) });
    } catch (err) {
      toast({ title: 'Clustering failed', variant: 'destructive' });
    }
  };

  const handleFuse = async () => {
    if (!graphId) return;
    try {
      const res = await fuseGraph.mutateAsync({ graphId });
      toast({ title: 'Fusion complete', description: res.message });
      queryClient.invalidateQueries({ queryKey: getGetGraphQueryKey(graphId) });
      queryClient.invalidateQueries({ queryKey: getGetGraphStatsQueryKey(graphId) });
    } catch (err) {
      toast({ title: 'Fusion failed', variant: 'destructive' });
    }
  };

  // Close panel if selection is cleared or graph changes
  useEffect(() => {
    setSelectedNode(null);
  }, [graphId]);

  return (
    <div className="flex h-screen w-full bg-background overflow-hidden font-sans">
      <Sidebar />
      
      <main className="flex-1 relative flex flex-col">
        {!graphId ? (
          // Empty State
          <div className="flex-1 flex flex-col items-center justify-center p-8 starfield relative z-0">
            <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/30 to-background/70 pointer-events-none" />
            
            <div className="z-10 max-w-2xl w-full text-center space-y-8 animate-slide-up opacity-0" style={{animationFillMode: 'forwards'}}>
              <div className="space-y-4">
                <div className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 text-primary mb-4 border border-primary/20">
                  <Sparkles className="w-8 h-8" />
                </div>
                <h1 className="text-5xl md:text-7xl font-bold tracking-tight drop-shadow-2xl bg-gradient-to-br from-white via-slate-100 to-blue-200 bg-clip-text text-transparent">
                  Cognitive Telescope
                </h1>
                <p className="text-lg text-slate-300 font-mono">
                  Type a concept. Watch it explode into a galaxy of ideas.
                </p>
              </div>

              <form onSubmit={handleCreate} className="relative group max-w-xl mx-auto mt-12">
                <div className="absolute -inset-1 bg-gradient-to-r from-primary to-accent rounded-lg blur opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                <div className="relative flex items-center bg-card rounded-lg border border-border p-2">
                  <Input 
                    autoFocus
                    value={inputConcept}
                    onChange={(e) => setInputConcept(e.target.value)}
                    placeholder="Enter a root concept (e.g. Quantum Entanglement, Stoicism)" 
                    className="flex-1 border-0 bg-transparent text-lg h-14 focus-visible:ring-0 px-4 placeholder:text-muted-foreground/50"
                  />
                  <Button type="submit" size="lg" className="h-14 px-8 font-bold tracking-wide" disabled={createGraph.isPending || !inputConcept.trim()}>
                    {createGraph.isPending ? 'Igniting...' : 'Ignite'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        ) : (
          // Graph View
          <div className="flex-1 relative">
            {isLoadingGraph ? (
              <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-sm z-50">
                <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
              </div>
            ) : graphData ? (
              <>
                <GraphCanvas 
                  nodes={graphData.nodes} 
                  edges={graphData.edges}
                  selectedNodeId={selectedNode?.id || null}
                  onSelectNode={setSelectedNode}
                  onExpandNode={(n) => {
                    setSelectedNode(n);
                    handleExpandNode(n);
                  }}
                />
                
                {selectedNode && (
                  <NodePanel 
                    node={selectedNode} 
                    onClose={() => setSelectedNode(null)} 
                    onExpand={() => handleExpandNode(selectedNode)}
                  />
                )}
                
                <ControlBar 
                  graphId={graphId}
                  phase={graphData.graph.phase}
                  onCluster={handleCluster}
                  onFuse={handleFuse}
                  isClustering={clusterGraph.isPending}
                  isFusing={fuseGraph.isPending}
                />
              </>
            ) : null}
          </div>
        )}
      </main>
    </div>
  );
}
