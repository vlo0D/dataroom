import { useCallback, useEffect, useState } from 'react'
import { useDataStore } from '@/hooks/use-data-store'
import type { Node } from '@/types'

export function useBreadcrumbs(folderId: string | null): Node[] {
  const store = useDataStore()
  const [crumbs, setCrumbs] = useState<Node[]>([])

  const resolve = useCallback(async () => {
    if (folderId === null) {
      setCrumbs([])
      return
    }
    const path: Node[] = []
    let current: string | null = folderId
    while (current !== null) {
      const node = await store.getNode(current)
      if (!node) break
      path.unshift(node)
      current = node.parentId
    }
    setCrumbs(path)
  }, [store, folderId])

  useEffect(() => {
    void resolve()
  }, [resolve])

  return crumbs
}
