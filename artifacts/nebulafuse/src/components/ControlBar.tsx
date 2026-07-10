import { useGetGraphStats, GraphPhase } from '@workspace/api-client-react';
import { Button } from './ui/button';
import { Network, Orbit, Activity, Fingerprint } from 'lucide-react';

interface ControlBarProps {
  graphId: number;
  phase: string;
  onCluster: () => void;
  onFuse: () => void;
  isClustering: boolean;
  isFusing: boolean;
}

export function ControlBar({ graphId, phase, onCluster, onFuse, isClustering, isFusing }: ControlBarProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: stats } = useGetGraphStats(graphId, {
    query: { enabled: !!graphId, refetchInterval: 5000 } as any
  });

  const getPhaseColor = () => {
    switch(phase) {
      case 'expanding': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'clustering': return 'bg-amber-500/20 text-amber-400 border-amber-500/30';
      case 'fused': return 'bg-teal-500/20 text-teal-400 border-teal-500/30';
      default: return 'bg-gray-500/20 text-gray-400 border-gray-500/30';
    }
  };

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-card/90 backdrop-blur-xl border border-border rounded-2xl shadow-2xl p-2 flex items-center gap-4 z-20">
      
      {/* Phase Indicator */}
      <div className={`px-4 py-2 rounded-xl border flex items-center gap-2 ${getPhaseColor()}`}>
        <div className="w-2 h-2 rounded-full bg-current animate-pulse"></div>
        <span className="font-mono text-xs uppercase tracking-wider font-bold">{phase}</span>
      </div>
      
      {/* Stats */}
      <div className="flex items-center gap-4 px-4 border-r border-l border-border/50">
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-muted-foreground font-mono uppercase">Nodes</span>
          <span className="font-bold text-foreground">{stats?.totalNodes || 0}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-muted-foreground font-mono uppercase">Edges</span>
          <span className="font-bold text-foreground">{stats?.totalEdges || 0}</span>
        </div>
        <div className="flex flex-col items-center">
          <span className="text-[10px] text-muted-foreground font-mono uppercase">Islands</span>
          <span className="font-bold text-foreground">{stats?.islands || 0}</span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 pr-2">
        <Button 
          variant="outline" 
          size="sm"
          className="gap-2 bg-card hover:bg-amber-500/20 hover:text-amber-400 hover:border-amber-500/50 text-slate-200 border-border/70"
          onClick={onCluster}
          disabled={isClustering || phase === 'fused'}
        >
          <Fingerprint className="w-4 h-4" />
          {isClustering ? 'Clustering...' : 'Cluster'}
        </Button>
        <Button 
          variant="outline"
          size="sm"
          className="gap-2 bg-card hover:bg-teal-500/20 hover:text-teal-400 hover:border-teal-500/50 text-slate-200 border-border/70"
          onClick={onFuse}
          disabled={isFusing || phase !== 'clustering'}
        >
          <Network className="w-4 h-4" />
          {isFusing ? 'Fusing...' : 'Fuse Islands'}
        </Button>
      </div>

    </div>
  );
}
