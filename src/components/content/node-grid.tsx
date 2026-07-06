import { NodeCard } from '@/components/content/node-card'
import type { Node } from '@/types'

interface NodeGridProps {
  nodes: Node[]
  onNavigate: (node: Node) => void
  onRename: (node: Node) => void
  onDelete: (node: Node) => void
  getSubtitle?: (node: Node) => string | undefined
}

export function NodeGrid({ nodes, onNavigate, onRename, onDelete, getSubtitle }: NodeGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {nodes.map((node) => (
        <NodeCard
          key={node.id}
          node={node}
          subtitle={getSubtitle?.(node)}
          onClick={() => onNavigate(node)}
          onRename={() => onRename(node)}
          onDelete={() => onDelete(node)}
        />
      ))}
    </div>
  )
}
