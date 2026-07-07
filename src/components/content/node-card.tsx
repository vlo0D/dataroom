import { FileTextIcon, FolderIcon } from 'lucide-react'
import { NodeActionsMenu } from '@/components/content/node-actions-menu'
import { fileTypeLabel, formatSize } from '@/lib/file'
import { cn } from '@/lib/utils'
import type { Node } from '@/types'

interface NodeCardProps {
  node: Node
  subtitle?: string
  onClick: () => void
  onRename: () => void
  onDelete: () => void
}

export function NodeCard({ node, subtitle, onClick, onRename, onDelete }: NodeCardProps) {
  const isFolder = node.type === 'folder'

  return (
    <div
      role="button"
      tabIndex={0}
      title={node.name}
      onClick={onClick}
      onKeyDown={(e) => e.key === 'Enter' && onClick()}
      className={cn(
        'group relative flex flex-col gap-2 rounded-xl border bg-card p-3 text-left',
        'cursor-pointer transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
      )}
    >
      <div className="flex items-start justify-between gap-1">
        {isFolder ? (
          <FolderIcon className="size-9 fill-primary text-primary" strokeWidth={1.5} />
        ) : (
          <div className="relative">
            <FileTextIcon className="size-9 text-muted-foreground" strokeWidth={1.5} />
            <span className="absolute -bottom-0.5 -right-1.5 rounded bg-primary px-1 text-[9px] font-semibold uppercase leading-normal tracking-wide text-primary-foreground">
              {fileTypeLabel(node)}
            </span>
          </div>
        )}
        <div className="opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          <NodeActionsMenu onRename={onRename} onDelete={onDelete} />
        </div>
      </div>

      <div className="min-w-0">
        <p className="truncate text-sm font-medium leading-tight">{node.name}</p>
        {subtitle ? (
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{subtitle}</p>
        ) : (
          !isFolder && node.size !== undefined && (
            <p className="mt-0.5 text-xs text-muted-foreground">{formatSize(node.size)}</p>
          )
        )}
      </div>
    </div>
  )
}
