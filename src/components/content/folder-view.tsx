import type { ReactNode } from 'react'
import { EmptyState } from '@/components/content/empty-state'
import { ErrorState } from '@/components/content/error-state'
import { LoadingState } from '@/components/content/loading-state'
import { NodeGrid } from '@/components/content/node-grid'
import type { Node } from '@/types'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface FolderViewProps {
  parentId: string | null
  nodes: Node[]
  status: Status
  error: string | null
  emptyActions?: ReactNode
  onRetry: () => void
  onNavigate: (node: Node) => void
  onRename: (node: Node) => void
  onDelete: (node: Node) => void
}

export function FolderView({
  parentId,
  nodes,
  status,
  error,
  emptyActions,
  onRetry,
  onNavigate,
  onRename,
  onDelete,
}: FolderViewProps) {
  if (status === 'loading' || status === 'idle') return <LoadingState />

  if (status === 'error') {
    return <ErrorState message={error ?? 'Failed to load contents.'} onRetry={onRetry} />
  }

  if (nodes.length === 0) {
    const isRoot = parentId === null
    return (
      <EmptyState
        title={isRoot ? 'This data room is empty' : 'This folder is empty'}
        description={
          isRoot
            ? 'Create a folder or upload a PDF to get started.'
            : 'Add folders or upload PDF files here.'
        }
        actions={emptyActions}
      />
    )
  }

  return (
    <NodeGrid
      nodes={nodes}
      onNavigate={onNavigate}
      onRename={onRename}
      onDelete={onDelete}
    />
  )
}
