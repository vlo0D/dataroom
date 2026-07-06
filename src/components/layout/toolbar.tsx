import { FolderPlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { UploadButton } from '@/components/files/upload-button'
import { Breadcrumbs } from '@/components/navigation/breadcrumbs'
import type { Node } from '@/types'

interface ToolbarProps {
  crumbs: Node[]
  uploading: boolean
  onNavigate: (folderId: string | null) => void
  onNewFolder: () => void
  onUpload: (files: FileList) => void
}

export function Toolbar({
  crumbs,
  uploading,
  onNavigate,
  onNewFolder,
  onUpload,
}: ToolbarProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-3">
      <Breadcrumbs crumbs={crumbs} onNavigate={onNavigate} />
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="outline" size="sm" onClick={onNewFolder}>
          <FolderPlusIcon />
          New folder
        </Button>
        <UploadButton onFiles={onUpload} disabled={uploading} />
      </div>
    </div>
  )
}
