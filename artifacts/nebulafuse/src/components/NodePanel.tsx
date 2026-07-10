import { Node } from '@workspace/api-client-react';
import { X, ExternalLink, Activity, Hash, Tag } from 'lucide-react';
import { Button } from './ui/button';

interface NodePanelProps {
  node: Node;
  onClose: () => void;
  onExpand: () => void;
}

export function NodePanel({ node, onClose, onExpand }: NodePanelProps) {
  return (
    <div className="absolute right-6 top-6 w-80 bg-card/90 backdrop-blur-xl border border-border rounded-xl shadow-2xl overflow-hidden z-20 flex flex-col animate-slide-left opacity-0">
      <div className="p-4 border-b border-border flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-mono uppercase tracking-wider border border-primary/20">
              {node.type}
            </span>
            {node.dimension && (
              <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent text-[10px] font-mono uppercase tracking-wider border border-accent/20">
                {node.dimension}
              </span>
            )}
          </div>
          <h2 className="text-lg font-bold text-foreground leading-tight">{node.label}</h2>
        </div>
        <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground -mr-2 -mt-2" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>
      
      <div className="p-4 flex-1 overflow-y-auto">
        {node.description ? (
          <p className="text-sm text-muted-foreground leading-relaxed mb-6">
            {node.description}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground italic mb-6">No description available.</p>
        )}
        
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs border-b border-border/50 pb-2">
            <span className="text-muted-foreground flex items-center gap-1"><Activity className="w-3 h-3"/> Weight</span>
            <span className="font-mono text-foreground">{node.weight.toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between text-xs border-b border-border/50 pb-2">
            <span className="text-muted-foreground flex items-center gap-1"><Hash className="w-3 h-3"/> Depth</span>
            <span className="font-mono text-foreground">{node.depth}</span>
          </div>
          <div className="flex items-center justify-between text-xs pb-2">
            <span className="text-muted-foreground flex items-center gap-1"><Tag className="w-3 h-3"/> Island ID</span>
            <span className="font-mono text-foreground">{node.islandId ?? 'None'}</span>
          </div>
        </div>
      </div>
      
      <div className="p-4 border-t border-border bg-black/20">
        <Button className="w-full gap-2" onClick={onExpand}>
          <ExternalLink className="w-4 h-4" />
          Expand Node
        </Button>
      </div>
    </div>
  );
}
