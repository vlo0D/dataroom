import { Loader2Icon } from 'lucide-react'
import { NodeGrid } from '@/components/content/node-grid'
import { EmptyState } from '@/components/content/empty-state'
import type { Node } from '@/types'

interface SearchResultsProps {
  query: string
  results: Node[]
  status: 'idle' | 'loading' | 'ready'
  breadcrumbLabels: Map<string, string>
  onNavigate: (node: Node) => void
  onRename: (node: Node) => void
  onDelete: (node: Node) => void
}

export function SearchResults({
  query,
  results,
  status,
  breadcrumbLabels,
  onNavigate,
  onRename,
  onDelete,
}: SearchResultsProps) {
  if (status === 'loading') {
    return (
      <div className="flex items-center justify-center py-16">
        <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
      </div>
    )
  }

  if (status === 'ready' && results.length === 0) {
    return (
      <EmptyState
        title={`No results for "${query.trim()}"`}
        description="Try a different search term."
      />
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-muted-foreground">
        {results.length} result{results.length !== 1 ? 's' : ''}
      </p>
      <NodeGrid
        nodes={results}
        onNavigate={onNavigate}
        onRename={onRename}
        onDelete={onDelete}
        getSubtitle={(node) => {
          if (!node.parentId) return 'Data Room'
          return breadcrumbLabels.get(node.parentId) ?? 'Data Room'
        }}
      />
    </div>
  )
}
