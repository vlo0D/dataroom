import { SearchIcon, XIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <div className={cn('relative flex items-center')}>
      <SearchIcon className="absolute left-2.5 size-4 text-muted-foreground pointer-events-none" />
      <input
        type="search"
        placeholder="Search…"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-8 w-56 rounded-lg border border-input bg-transparent pl-8 pr-8 text-sm outline-none',
          'transition-colors placeholder:text-muted-foreground',
          'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/50',
        )}
      />
      {value && (
        <Button
          variant="ghost"
          size="icon-xs"
          className="absolute right-1"
          onClick={() => onChange('')}
        >
          <XIcon className="size-3.5" />
          <span className="sr-only">Clear search</span>
        </Button>
      )}
    </div>
  )
}
