import { useState } from 'react'
import { toast } from 'sonner'
import { useDataStore } from '@/hooks/use-data-store'
import { isPdf, resolveUniqueName } from '@/lib/file'
import type { Node } from '@/types'

interface UseUploadResult {
  uploading: boolean
  upload: (files: FileList | File[]) => Promise<void>
}

export function useUpload(
  parentId: string | null,
  siblings: Node[],
  onDone: () => void,
): UseUploadResult {
  const store = useDataStore()
  const [uploading, setUploading] = useState(false)

  const upload = async (files: FileList | File[]) => {
    const fileArray = Array.from(files)
    if (fileArray.length === 0) return

    const valid: File[] = []
    const rejected: string[] = []

    for (const file of fileArray) {
      if (isPdf(file)) {
        valid.push(file)
      } else {
        rejected.push(file.name)
      }
    }

    if (rejected.length > 0) {
      toast.error(
        `Only PDF files are supported. Skipped: ${rejected.join(', ')}`,
      )
    }

    if (valid.length === 0) return

    setUploading(true)
    const siblingNames = siblings.map((n) => n.name)
    const uploaded: string[] = []

    for (const file of valid) {
      const resolvedName = resolveUniqueName(file.name, [
        ...siblingNames,
        ...uploaded,
      ])
      const renamedFile = resolvedName !== file.name
        ? new File([file], resolvedName, { type: file.type })
        : file

      try {
        await store.uploadFile(renamedFile, parentId)
        uploaded.push(resolvedName)
        if (resolvedName !== file.name) {
          toast.success(`Uploaded as "${resolvedName}"`)
        }
      } catch {
        toast.error(`Failed to upload "${file.name}"`)
      }
    }

    setUploading(false)
    onDone()
  }

  return { uploading, upload }
}
