import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Node } from '@/types'
import type { DataStore } from '@/lib/storage'

const DB_NAME = 'dataroom'
const DB_VERSION = 1
const NODES = 'nodes'
const BLOBS = 'blobs'

interface DataRoomDB extends DBSchema {
  [NODES]: {
    key: string
    value: Node
    indexes: { byParent: string }
  }
  [BLOBS]: {
    key: string
    value: Blob
  }
}

const uid = () => crypto.randomUUID()

/** IndexedDB-backed implementation of {@link DataStore} using `idb`. */
export class IndexedDbStore implements DataStore {
  private dbPromise: Promise<IDBPDatabase<DataRoomDB>>

  constructor() {
    this.dbPromise = openDB<DataRoomDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        const nodes = db.createObjectStore(NODES, { keyPath: 'id' })
        nodes.createIndex('byParent', 'parentId')
        db.createObjectStore(BLOBS)
      },
    })
  }

  private db() {
    return this.dbPromise
  }

  // IndexedDB skips records whose indexed key path is null, so the byParent
  // index only covers non-root nodes. Root children (parentId === null) are
  // resolved by scanning + filtering instead.
  private async childrenOf(
    db: IDBPDatabase<DataRoomDB>,
    parentId: string | null,
  ): Promise<Node[]> {
    if (parentId === null) {
      const all = await db.getAll(NODES)
      return all.filter((n) => n.parentId === null)
    }
    return db.getAllFromIndex(NODES, 'byParent', parentId)
  }

  async listChildren(parentId: string | null): Promise<Node[]> {
    const db = await this.db()
    const children = await this.childrenOf(db, parentId)
    return children.sort(byFolderThenName)
  }

  async getNode(id: string): Promise<Node | undefined> {
    const db = await this.db()
    return db.get(NODES, id)
  }

  async createFolder(name: string, parentId: string | null): Promise<Node> {
    const now = Date.now()
    const node: Node = {
      id: uid(),
      name,
      type: 'folder',
      parentId,
      createdAt: now,
      updatedAt: now,
    }
    const db = await this.db()
    await db.put(NODES, node)
    return node
  }

  async uploadFile(file: File, parentId: string | null): Promise<Node> {
    const now = Date.now()
    const blobKey = uid()
    const node: Node = {
      id: uid(),
      name: file.name,
      type: 'file',
      parentId,
      createdAt: now,
      updatedAt: now,
      size: file.size,
      mime: file.type,
      blobKey,
    }
    const db = await this.db()
    const tx = db.transaction([NODES, BLOBS], 'readwrite')
    await Promise.all([
      tx.objectStore(BLOBS).put(file, blobKey),
      tx.objectStore(NODES).put(node),
      tx.done,
    ])
    return node
  }

  async rename(id: string, name: string): Promise<Node> {
    const db = await this.db()
    const node = await db.get(NODES, id)
    if (!node) throw new Error(`Node not found: ${id}`)
    const updated: Node = { ...node, name, updatedAt: Date.now() }
    await db.put(NODES, updated)
    return updated
  }

  async remove(id: string): Promise<void> {
    const db = await this.db()
    const node = await db.get(NODES, id)
    if (!node) return

    // Collect the node and every descendant via breadth-first traversal.
    const toDelete: Node[] = [node]
    const queue: string[] = [id]
    while (queue.length) {
      const folderId = queue.shift()!
      const children = await db.getAllFromIndex(NODES, 'byParent', folderId)
      for (const child of children) {
        toDelete.push(child)
        if (child.type === 'folder') queue.push(child.id)
      }
    }

    const tx = db.transaction([NODES, BLOBS], 'readwrite')
    const nodesStore = tx.objectStore(NODES)
    const blobsStore = tx.objectStore(BLOBS)
    for (const n of toDelete) {
      void nodesStore.delete(n.id)
      if (n.blobKey) void blobsStore.delete(n.blobKey)
    }
    await tx.done
  }

  async getFileBlob(blobKey: string): Promise<Blob | undefined> {
    const db = await this.db()
    return db.get(BLOBS, blobKey)
  }

  async searchByName(query: string): Promise<Node[]> {
    const q = query.trim().toLowerCase()
    if (!q) return []
    const db = await this.db()
    const all = await db.getAll(NODES)
    return all.filter((n) => n.name.toLowerCase().includes(q)).sort(byFolderThenName)
  }
}

function byFolderThenName(a: Node, b: Node): number {
  if (a.type !== b.type) return a.type === 'folder' ? -1 : 1
  return a.name.localeCompare(b.name)
}
