import { useCallback, useEffect, useRef, useState } from 'react'
import { useDataStore } from '@/hooks/use-data-store'
import type { Node } from '@/types'

type Status = 'idle' | 'loading' | 'ready' | 'error'

interface FolderContents {
  nodes: Node[]
  status: Status
  error: string | null
  refresh: () => void
}

export function useFolderContents(parentId: string | null): FolderContents {
  const store = useDataStore()
  const [nodes, setNodes] = useState<Node[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(null)
  const abortRef = useRef<boolean>(false)

  const load = useCallback(async () => {
    abortRef.current = false
    setStatus('loading')
    setError(null)
    try {
      const result = await store.listChildren(parentId)
      if (abortRef.current) return
      setNodes(result)
      setStatus('ready')
    } catch (err) {
      if (abortRef.current) return
      setError(err instanceof Error ? err.message : 'Failed to load contents')
      setStatus('error')
    }
  }, [store, parentId])

  useEffect(() => {
    void load()
    return () => {
      abortRef.current = true
    }
  }, [load])

  return { nodes, status, error, refresh: load }
}
