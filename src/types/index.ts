export type NodeType = 'folder' | 'file'

/**
 * A single entry in the data room tree. Folders and files share the same
 * shape; file-only fields are optional. Root-level nodes have `parentId` null.
 */
export interface Node {
  id: string
  name: string
  type: NodeType
  parentId: string | null
  createdAt: number
  updatedAt: number
  size?: number
  mime?: string
  blobKey?: string
}
