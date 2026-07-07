import type { Node } from '@/types'

export function isPdf(file: File): boolean {
  const extOk = file.name.toLowerCase().endsWith('.pdf')
  const mimeOk = file.type === 'application/pdf' || file.type === ''
  return extOk && mimeOk
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`
}

export function resolveUniqueName(desired: string, siblingNames: string[]): string {
  const lowerSiblings = siblingNames.map((n) => n.toLowerCase())
  if (!lowerSiblings.includes(desired.toLowerCase())) return desired

  const base = desired.replace(/\.pdf$/i, '')
  let n = 1
  while (true) {
    const candidate = `${base} (${n}).pdf`
    if (!lowerSiblings.includes(candidate.toLowerCase())) return candidate
    n++
  }
}

export function ensurePdfExtension(name: string): string {
  const trimmed = name.trim()
  if (trimmed.toLowerCase().endsWith('.pdf')) return trimmed
  return `${trimmed}.pdf`
}

/**
 * Short type badge for a file card, derived from the name extension (falling
 * back to MIME). PDF-only today; unknown types get a generic FILE badge.
 */
export function fileTypeLabel(node: Node): string {
  const ext = node.name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1]
  if (ext) return ext.toUpperCase()
  if (node.mime === 'application/pdf') return 'PDF'
  return 'FILE'
}
