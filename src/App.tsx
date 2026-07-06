import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useDataStore } from '@/hooks/use-data-store'
import type { Node } from '@/types'

// Temporary plumbing harness: proves the store works end-to-end. The real
// data room UI replaces this in the next milestone.
function App() {
  const store = useDataStore()
  const [nodes, setNodes] = useState<Node[]>([])
  const [name, setName] = useState('')

  const refresh = useCallback(async () => {
    setNodes(await store.listChildren(null))
  }, [store])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const addFolder = async () => {
    await store.createFolder(name.trim() || 'Untitled folder', null)
    setName('')
    await refresh()
  }

  const removeNode = async (id: string) => {
    await store.remove(id)
    await refresh()
  }

  return (
    <div className="mx-auto max-w-xl p-8">
      <h1 className="mb-4 text-2xl font-semibold">Data Room</h1>

      <div className="mb-6 flex gap-2">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="New folder name"
          onKeyDown={(e) => e.key === 'Enter' && void addFolder()}
        />
        <Button onClick={() => void addFolder()}>Create folder</Button>
      </div>

      <ul className="divide-y rounded-md border">
        {nodes.length === 0 && (
          <li className="p-3 text-sm text-muted-foreground">No items yet.</li>
        )}
        {nodes.map((node) => (
          <li key={node.id} className="flex items-center justify-between p-3">
            <span>
              {node.type === 'folder' ? '📁' : '📄'} {node.name}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => void removeNode(node.id)}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default App
