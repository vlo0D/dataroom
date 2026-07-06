import { useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import type { Node } from '@/types'

interface DeleteConfirmDialogProps {
  open: boolean
  node: Node | null
  descendantCount?: number
  onClose: () => void
  onDelete: (id: string) => Promise<void>
}

export function DeleteConfirmDialog({
  open,
  node,
  descendantCount = 0,
  onClose,
  onDelete,
}: DeleteConfirmDialogProps) {
  const [busy, setBusy] = useState(false)

  if (!node) return null

  const handleDelete = async () => {
    setBusy(true)
    try {
      await onDelete(node.id)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  const isFolder = node.type === 'folder'
  const hasContents = isFolder && descendantCount > 0

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete &quot;{node.name}&quot;?</DialogTitle>
          {hasContents && (
            <DialogDescription>
              This will also delete {descendantCount} item
              {descendantCount !== 1 ? 's' : ''} inside.
            </DialogDescription>
          )}
          {!hasContents && (
            <DialogDescription>This action cannot be undone.</DialogDescription>
          )}
        </DialogHeader>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => void handleDelete()}
            disabled={busy}
          >
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
