import type { Node } from '@/types'

/**
 * Backend-agnostic persistence contract for the data room. Implementations
 * (IndexedDB, in-memory, a remote API, ...) must satisfy this interface so the
 * UI never depends on a concrete storage engine.
 */
export interface DataStore {
  /** Direct children of `parentId` (`null` for the root), sorted by the impl. */
  listChildren(parentId: string | null): Promise<Node[]>

  /** Fetch a single node by id, or `undefined` if it does not exist. */
  getNode(id: string): Promise<Node | undefined>

  /** Create an empty folder under `parentId` and return the new node. */
  createFolder(name: string, parentId: string | null): Promise<Node>

  /** Persist a file's blob + metadata under `parentId` and return the node. */
  uploadFile(file: File, parentId: string | null): Promise<Node>

  /** Rename a node (folder or file); returns the updated node. */
  rename(id: string, name: string): Promise<Node>

  /** Remove a node. Folders are removed recursively, blobs included. */
  remove(id: string): Promise<void>

  /** Resolve a stored blob by its `blobKey`, or `undefined` if missing. */
  getFileBlob(blobKey: string): Promise<Blob | undefined>

  /** Case-insensitive substring match on node names across the whole tree. */
  searchByName(query: string): Promise<Node[]>
}
