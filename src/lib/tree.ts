import type { Node } from '@/types'

export function buildBreadcrumb(nodesById: Map<string, Node>, folderId: string | null): Node[] {
  if (folderId === null) return []
  const crumbs: Node[] = []
  let current: string | null = folderId
  while (current !== null) {
    const node = nodesById.get(current)
    if (!node) break
    crumbs.unshift(node)
    current = node.parentId
  }
  return crumbs
}

export function nearestExistingAncestor(
  folderId: string | null,
  existsById: (id: string) => boolean,
  getParentId: (id: string) => string | null | undefined,
): string | null {
  let current: string | null = folderId
  while (current !== null) {
    if (existsById(current)) return current
    const parentId = getParentId(current)
    if (parentId === undefined) break
    current = parentId
  }
  return null
}
