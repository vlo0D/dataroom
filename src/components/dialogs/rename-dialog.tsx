import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { ensurePdfExtension } from '@/lib/file'
import type { Node } from '@/types'

interface RenameDialogProps {
  open: boolean
  node: Node | null
  siblingNames: string[]
  onClose: () => void
  onRename: (id: string, name: string) => Promise<void>
}

export function RenameDialog({
  open,
  node,
  siblingNames,
  onClose,
  onRename,
}: RenameDialogProps) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    setTouched(false)
    if (open && node) {
      const displayName =
        node.type === 'file'
          ? node.name.replace(/\.pdf$/i, '')
          : node.name
      setName(displayName)
    }
  }, [open, node])

  if (!node) return null

  const trimmed = name.trim()
  const finalName =
    node.type === 'file' ? ensurePdfExtension(trimmed) : trimmed

  const isEmpty = trimmed === ''
  const isDuplicate =
    !isEmpty &&
    finalName.toLowerCase() !== node.name.toLowerCase() &&
    siblingNames.some((n) => n.toLowerCase() === finalName.toLowerCase())
  const unchanged = finalName.toLowerCase() === node.name.toLowerCase()
  const canConfirm = !isEmpty && !isDuplicate && !busy && !unchanged
  const showError = touched && !busy
  const showEmptyError = showError && isEmpty
  const showDuplicateError = showError && isDuplicate

  const handleConfirm = async () => {
    setTouched(true)
    if (!canConfirm) return
    setBusy(true)
    try {
      await onRename(node.id, finalName)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename {node.type}</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1">
            <Input
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                setTouched(true)
              }}
              onKeyDown={(e) => e.key === 'Enter' && void handleConfirm()}
              aria-invalid={showDuplicateError}
            />
            {node.type === 'file' && (
              <span className="shrink-0 text-sm text-muted-foreground">.pdf</span>
            )}
          </div>
          {showEmptyError && (
            <p className="text-xs text-destructive">Name cannot be empty.</p>
          )}
          {showDuplicateError && (
            <p className="text-xs text-destructive">
              &quot;{finalName}&quot; already exists here.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void handleConfirm()} disabled={!canConfirm}>
            Rename
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
