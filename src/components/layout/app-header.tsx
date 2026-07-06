import { DatabaseIcon } from 'lucide-react'
import { SearchBar } from '@/components/navigation/search-bar'

interface AppHeaderProps {
  searchQuery: string
  onSearchChange: (value: string) => void
}

export function AppHeader({ searchQuery, onSearchChange }: AppHeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b px-4 gap-4">
      <div className="flex items-center gap-2">
        <DatabaseIcon className="size-5 text-primary" />
        <span className="font-semibold tracking-tight">Data Room</span>
      </div>
      <SearchBar value={searchQuery} onChange={onSearchChange} />
    </header>
  )
}
