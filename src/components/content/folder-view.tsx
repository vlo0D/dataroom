import type { ReactNode } from 'react'
import { EmptyState } from '@/components/content/empty-state'
import { ErrorState } from '@/components/content/error-state'
import { LoadingState } from '@/components/content/loading-state'
import { NodeSection } from '@/components/content/node-section'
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

  const folders = nodes.filter((node) => node.type === 'folder')
  const files = nodes.filter((node) => node.type === 'file')

  return (
    <div className="flex flex-col gap-6">
      <NodeSection
        title="Folders"
        nodes={folders}
        onNavigate={onNavigate}
        onRename={onRename}
        onDelete={onDelete}
      />
      <NodeSection
        title="Files"
        nodes={files}
        onNavigate={onNavigate}
        onRename={onRename}
        onDelete={onDelete}
      />
    </div>
  )
}
