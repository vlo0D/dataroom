import { Loader2Icon } from 'lucide-react'
import { NodeSection } from '@/components/content/node-section'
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

  const folders = results.filter((node) => node.type === 'folder')
  const files = results.filter((node) => node.type === 'file')
  const getSubtitle = (node: Node) => {
    if (!node.parentId) return 'Data Room'
    return breadcrumbLabels.get(node.parentId) ?? 'Data Room'
  }

  return (
    <div className="flex flex-col gap-6">
      <p className="text-sm text-muted-foreground">
        {results.length} result{results.length !== 1 ? 's' : ''}
      </p>
      <NodeSection
        title="Folders"
        nodes={folders}
        onNavigate={onNavigate}
        onRename={onRename}
        onDelete={onDelete}
        getSubtitle={getSubtitle}
      />
      <NodeSection
        title="Files"
        nodes={files}
        onNavigate={onNavigate}
        onRename={onRename}
        onDelete={onDelete}
        getSubtitle={getSubtitle}
      />
    </div>
  )
}
