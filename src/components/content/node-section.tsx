import { NodeGrid } from '@/components/content/node-grid'
import type { Node } from '@/types'

interface NodeSectionProps {
  title: string
  nodes: Node[]
  onNavigate: (node: Node) => void
  onRename: (node: Node) => void
  onDelete: (node: Node) => void
  getSubtitle?: (node: Node) => string | undefined
}

export function NodeSection({
  title,
  nodes,
  onNavigate,
  onRename,
  onDelete,
  getSubtitle,
}: NodeSectionProps) {
  if (nodes.length === 0) return null

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
        {title}
      </h2>
      <NodeGrid
        nodes={nodes}
        onNavigate={onNavigate}
        onRename={onRename}
        onDelete={onDelete}
        getSubtitle={getSubtitle}
      />
    </section>
  )
}
