import { useListGraphs, useDeleteGraph, getListGraphsQueryKey } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from './ui/button';
import { PanelLeftClose, PanelLeftOpen, Trash2, Plus, Orbit } from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'wouter';
import { formatDistanceToNow } from 'date-fns';

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { data: graphs, isLoading } = useListGraphs();
  const deleteGraph = useDeleteGraph();
  const queryClient = useQueryClient();
  const [location, setLocation] = useLocation();

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.preventDefault();
    e.stopPropagation();
    await deleteGraph.mutateAsync({ graphId: id });
    queryClient.invalidateQueries({ queryKey: getListGraphsQueryKey() });
    if (location === `/graph/${id}`) {
      setLocation('/');
    }
  };

  if (collapsed) {
    return (
      <div className="w-16 h-full bg-card border-r border-border flex flex-col items-center py-4 z-10 transition-all duration-300">
        <Button variant="ghost" size="icon" onClick={() => setCollapsed(false)} className="text-muted-foreground">
          <PanelLeftOpen className="w-5 h-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="w-80 h-full bg-card/80 backdrop-blur-xl border-r border-border flex flex-col z-10 transition-all duration-300 shrink-0">
      <div className="p-4 flex items-center justify-between border-b border-border">
        <div className="flex items-center gap-2">
          <Orbit className="w-6 h-6 text-primary" />
          <h1 className="font-sans font-bold text-lg tracking-wide bg-gradient-to-r from-blue-300 via-white to-purple-300 bg-clip-text text-transparent">NebulaFuse</h1>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setCollapsed(true)} className="text-muted-foreground">
          <PanelLeftClose className="w-5 h-5" />
        </Button>
      </div>

      <div className="p-4">
        <Link href="/">
          <Button className="w-full justify-start gap-2 bg-primary/10 text-primary hover:bg-primary/20 border border-primary/20" variant="outline">
            <Plus className="w-4 h-4" />
            New Constellation
          </Button>
        </Link>
      </div>

      <div className="flex-1 overflow-y-auto px-4 pb-4 flex flex-col gap-2">
        <h2 className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-2">Saved Sessions</h2>
        
        {isLoading ? (
          <div className="text-sm text-muted-foreground">Loading...</div>
        ) : graphs?.length === 0 ? (
          <div className="text-sm text-muted-foreground">No sessions yet.</div>
        ) : (
          graphs?.map(graph => {
            const isActive = location === `/graph/${graph.id}`;
            return (
              <Link key={graph.id} href={`/graph/${graph.id}`}>
                <div className={`group p-3 rounded-lg border transition-all cursor-pointer ${isActive ? 'bg-primary/10 border-primary/30' : 'bg-transparent border-transparent hover:bg-white/5 hover:border-border'}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-medium text-sm text-foreground mb-1">{graph.rootConcept}</h3>
                      <div className="flex gap-2 text-xs text-muted-foreground font-mono">
                        <span>{graph.nodeCount} nodes</span>
                        <span>•</span>
                        <span>{formatDistanceToNow(new Date(graph.updatedAt), { addSuffix: true })}</span>
                      </div>
                    </div>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="opacity-0 group-hover:opacity-100 h-6 w-6 text-muted-foreground hover:text-destructive transition-opacity"
                      onClick={(e) => handleDelete(e, graph.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </Link>
            )
          })
        )}
      </div>
    </div>
  );
}
