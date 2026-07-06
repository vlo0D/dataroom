import { useRef } from 'react'
import { UploadIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface UploadButtonProps {
  onFiles: (files: FileList) => void
  disabled?: boolean
}

export function UploadButton({ onFiles, disabled }: UploadButtonProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            onFiles(e.target.files)
          }
          e.target.value = ''
        }}
      />
      <Button
        variant="outline"
        size="sm"
        disabled={disabled}
        onClick={() => inputRef.current?.click()}
      >
        <UploadIcon />
        Upload
      </Button>
    </>
  )
}
