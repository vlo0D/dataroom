import { ChevronRightIcon } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Node } from '@/types'

interface BreadcrumbsProps {
  crumbs: Node[]
  onNavigate: (folderId: string | null) => void
}

export function Breadcrumbs({ crumbs, onNavigate }: BreadcrumbsProps) {
  const MAX_VISIBLE = 2

  const renderCrumb = (label: string, folderId: string | null, isLast: boolean) => (
    <button
      key={folderId ?? 'root'}
      onClick={() => onNavigate(folderId)}
      className={cn(
        'truncate text-sm transition-colors',
        isLast
          ? 'font-medium text-foreground'
          : 'text-muted-foreground hover:text-foreground',
      )}
    >
      {label}
    </button>
  )

  const sep = (key: string) => (
    <ChevronRightIcon key={key} className="size-4 shrink-0 text-muted-foreground" />
  )

  const items: React.ReactNode[] = [renderCrumb('Data Room', null, crumbs.length === 0)]

  if (crumbs.length === 0) return <nav className="flex items-center gap-1">{items}</nav>

  if (crumbs.length <= MAX_VISIBLE) {
    for (let i = 0; i < crumbs.length; i++) {
      items.push(sep(`s${i}`))
      items.push(renderCrumb(crumbs[i].name, crumbs[i].id, i === crumbs.length - 1))
    }
  } else {
    items.push(sep('s0'))
    items.push(
      <span key="ellipsis" className="text-sm text-muted-foreground">
        …
      </span>,
    )
    const tail = crumbs.slice(-MAX_VISIBLE)
    for (let i = 0; i < tail.length; i++) {
      items.push(sep(`st${i}`))
      items.push(renderCrumb(tail[i].name, tail[i].id, i === tail.length - 1))
    }
  }

  return <nav className="flex min-w-0 items-center gap-1">{items}</nav>
}
