import { useCallback, useEffect, useRef, useState } from 'react'
import { useDataStore } from '@/hooks/use-data-store'
import type { Node } from '@/types'

type Status = 'idle' | 'loading' | 'ready'

interface SearchResult {
  results: Node[]
  status: Status
  refresh: () => void
}

export function useSearch(query: string): SearchResult {
  const store = useDataStore()
  const [results, setResults] = useState<Node[]>([])
  const [status, setStatus] = useState<Status>('idle')
  const [version, setVersion] = useState(0)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const abortRef = useRef(false)

  const runSearch = useCallback(
    (q: string) => {
      abortRef.current = false
      setStatus('loading')
      void store.searchByName(q).then((res) => {
        if (abortRef.current) return
        setResults(res)
        setStatus('ready')
      }).catch(() => {
        if (abortRef.current) return
        setResults([])
        setStatus('ready')
      })
    },
    [store],
  )

  useEffect(() => {
    const trimmed = query.trim()
    if (!trimmed) {
      setResults([])
      setStatus('idle')
      return
    }

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      runSearch(trimmed)
    }, 250)

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      abortRef.current = true
    }
  }, [query, version, runSearch])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])

  return { results, status, refresh }
}
