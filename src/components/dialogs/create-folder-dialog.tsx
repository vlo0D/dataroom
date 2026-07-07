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

interface CreateFolderDialogProps {
  open: boolean
  siblingNames: string[]
  onClose: () => void
  onCreate: (name: string) => Promise<void>
}

export function CreateFolderDialog({
  open,
  siblingNames,
  onClose,
  onCreate,
}: CreateFolderDialogProps) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [touched, setTouched] = useState(false)

  useEffect(() => {
    setName('')
    setTouched(false)
  }, [open])

  const trimmed = name.trim()
  const isEmpty = trimmed === ''
  const isDuplicate =
    !isEmpty &&
    siblingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())
  const canConfirm = !isEmpty && !isDuplicate && !busy
  const showError = touched && !busy
  const showEmptyError = showError && isEmpty
  const showDuplicateError = showError && isDuplicate

  const handleConfirm = async () => {
    setTouched(true)
    if (!canConfirm) return
    setBusy(true)
    try {
      await onCreate(trimmed)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New folder</DialogTitle>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Input
            autoFocus
            placeholder="Folder name"
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setTouched(true)
            }}
            onKeyDown={(e) => e.key === 'Enter' && void handleConfirm()}
            aria-invalid={showDuplicateError}
          />
          {showEmptyError && (
            <p className="text-xs text-destructive">Name cannot be empty.</p>
          )}
          {showDuplicateError && (
            <p className="text-xs text-destructive">
              A folder named &quot;{trimmed}&quot; already exists here.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={() => void handleConfirm()} disabled={!canConfirm}>
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
