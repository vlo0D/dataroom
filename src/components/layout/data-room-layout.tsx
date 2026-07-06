import type { ReactNode } from 'react'

interface DataRoomLayoutProps {
  header: ReactNode
  toolbar: ReactNode
  content: ReactNode
}

export function DataRoomLayout({ header, toolbar, content }: DataRoomLayoutProps) {
  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {header}
      <main className="flex min-h-0 flex-1 flex-col px-4">
        {toolbar}
        <div className="min-h-0 flex-1 overflow-y-auto pb-6">
          {content}
        </div>
      </main>
    </div>
  )
}
