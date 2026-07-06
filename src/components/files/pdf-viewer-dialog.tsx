import { useEffect, useRef, useState } from 'react'
import { AlertCircleIcon, Loader2Icon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useDataStore } from '@/hooks/use-data-store'
import type { Node } from '@/types'

interface PdfViewerDialogProps {
  node: Node | null
  onClose: () => void
}

type ViewerStatus = 'idle' | 'loading' | 'ready' | 'error'

export function PdfViewerDialog({ node, onClose }: PdfViewerDialogProps) {
  const store = useDataStore()
  const [status, setStatus] = useState<ViewerStatus>('idle')
  const objectUrlRef = useRef<string | null>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)

  const open = node !== null

  useEffect(() => {
    if (!open || !node?.blobKey) {
      return
    }

    let cancelled = false
    setStatus('loading')
    setObjectUrl(null)

    void store.getFileBlob(node.blobKey).then((blob) => {
      if (cancelled) return
      if (!blob) {
        setStatus('error')
        return
      }
      const url = URL.createObjectURL(blob)
      objectUrlRef.current = url
      setObjectUrl(url)
      setStatus('ready')
    }).catch(() => {
      if (cancelled) return
      setStatus('error')
    })

    return () => {
      cancelled = true
    }
  }, [open, node?.blobKey, store])

  const handleClose = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    setObjectUrl(null)
    setStatus('idle')
    onClose()
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && handleClose()}>
      <DialogContent
        className="flex h-[90vh] max-w-5xl flex-col gap-0 p-0 sm:max-w-5xl"
        showCloseButton={false}
      >
        <DialogHeader className="flex flex-row items-center justify-between border-b px-4 py-3">
          <DialogTitle className="truncate text-sm font-medium">
            {node?.name}
          </DialogTitle>
          <Button variant="ghost" size="sm" onClick={handleClose}>
            Close
          </Button>
        </DialogHeader>

        <div className="min-h-0 flex-1">
          {status === 'loading' && (
            <div className="flex h-full items-center justify-center">
              <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {status === 'error' && (
            <div className="flex h-full flex-col items-center justify-center gap-3 text-center">
              <AlertCircleIcon className="size-10 text-destructive" />
              <p className="text-sm text-muted-foreground">
                Couldn&apos;t load this file.
              </p>
              <Button variant="outline" size="sm" onClick={handleClose}>
                Close
              </Button>
            </div>
          )}
          {status === 'ready' && objectUrl && (
            <iframe
              src={objectUrl}
              title={node?.name}
              className="h-full w-full border-0"
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
