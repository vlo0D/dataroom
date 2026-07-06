import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Toaster } from '@/components/ui/sonner'
import { DeleteConfirmDialog } from '@/components/dialogs/delete-confirm-dialog'
import { CreateFolderDialog } from '@/components/dialogs/create-folder-dialog'
import { RenameDialog } from '@/components/dialogs/rename-dialog'
import { PdfViewerDialog } from '@/components/files/pdf-viewer-dialog'
import { UploadDropzone } from '@/components/files/upload-dropzone'
import { AppHeader } from '@/components/layout/app-header'
import { DataRoomLayout } from '@/components/layout/data-room-layout'
import { Toolbar } from '@/components/layout/toolbar'
import { FolderView } from '@/components/content/folder-view'
import { SearchResults } from '@/components/content/search-results'
import { useBreadcrumbs } from '@/hooks/use-breadcrumbs'
import { useFolderContents } from '@/hooks/use-folder-contents'
import { useSearch } from '@/hooks/use-search'
import { useUpload } from '@/hooks/use-upload'
import { useDataStore } from '@/hooks/use-data-store'
import type { DataStore } from '@/lib/storage'
import type { Node } from '@/types'

type DialogState =
  | { type: 'none' }
  | { type: 'create-folder' }
  | { type: 'rename'; node: Node; siblingNames: string[] }
  | { type: 'delete'; node: Node; descendantCount: number }
  | { type: 'view-pdf'; node: Node }

function App() {
  const store = useDataStore()
  const [currentFolderId, setCurrentFolderId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [dialog, setDialog] = useState<DialogState>({ type: 'none' })
  const [parentLabels, setParentLabels] = useState<Map<string, string>>(new Map())

  const isSearching = searchQuery.trim().length > 0

  const { nodes, status, error, refresh } = useFolderContents(currentFolderId)
  const crumbs = useBreadcrumbs(currentFolderId)
  const { results: searchResults, status: searchStatus, refresh: refreshSearch } = useSearch(searchQuery)
  const { uploading, upload } = useUpload(currentFolderId, nodes, refresh)

  // Resolve parent folder labels for search result subtitles
  useEffect(() => {
    if (!isSearching || searchResults.length === 0) return
    const unknownParents = [
      ...new Set(
        searchResults
          .filter((n) => n.parentId !== null && !parentLabels.has(n.parentId))
          .map((n) => n.parentId as string),
      ),
    ]
    if (unknownParents.length === 0) return
    void Promise.all(unknownParents.map((id) => store.getNode(id))).then((resolved) => {
      setParentLabels((prev) => {
        const next = new Map(prev)
        for (const n of resolved) {
          if (n) next.set(n.id, n.name)
        }
        return next
      })
    })
  }, [searchResults, isSearching, store, parentLabels])

  const closeDialog = useCallback(() => setDialog({ type: 'none' }), [])

  const handleNavigate = useCallback((node: Node) => {
    if (node.type === 'folder') {
      setCurrentFolderId(node.id)
      setSearchQuery('')
    } else if (node.blobKey) {
      setDialog({ type: 'view-pdf', node })
    }
  }, [])

  const handleRename = useCallback(
    async (node: Node) => {
      const siblings = await store.listChildren(node.parentId)
      const siblingNames = siblings.filter((n) => n.id !== node.id).map((n) => n.name)
      setDialog({ type: 'rename', node, siblingNames })
    },
    [store],
  )

  const handleDeleteRequest = useCallback(
    async (node: Node) => {
      let descendantCount = 0
      if (node.type === 'folder') {
        try {
          descendantCount = await countDescendants(node.id, store)
        } catch {
          // best-effort; show 0 if we can't count
        }
      }
      setDialog({ type: 'delete', node, descendantCount })
    },
    [store],
  )

  const handleCreateFolder = useCallback(
    async (name: string) => {
      await store.createFolder(name, currentFolderId)
      toast.success(`Folder "${name}" created`)
      refresh()
    },
    [store, currentFolderId, refresh],
  )

  const handleRenameConfirm = useCallback(
    async (id: string, name: string) => {
      await store.rename(id, name)
      toast.success('Renamed successfully')
      refresh()
      if (isSearching) refreshSearch()
    },
    [store, refresh, isSearching, refreshSearch],
  )

  const handleDeleteConfirm = useCallback(
    async (id: string) => {
      const crumbIds = crumbs.map((c) => c.id)
      await store.remove(id)
      toast.success('Deleted')

      const affectsCurrentView = id === currentFolderId || crumbIds.includes(id)
      if (affectsCurrentView) {
        const surviving = await findSurvivingAncestor(id, crumbs, store)
        setCurrentFolderId(surviving)
      } else {
        refresh()
      }

      if (isSearching) refreshSearch()
    },
    [store, currentFolderId, crumbs, refresh, isSearching, refreshSearch],
  )

  const handleUpload = useCallback(
    (files: FileList | File[]) => {
      void upload(Array.isArray(files) ? files : Array.from(files))
    },
    [upload],
  )

  const currentSiblingNames = nodes.map((n) => n.name)

  return (
    <>
      <DataRoomLayout
        header={
          <AppHeader
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
          />
        }
        toolbar={
          <Toolbar
            crumbs={crumbs}
            uploading={uploading}
            onNavigate={setCurrentFolderId}
            onNewFolder={() => setDialog({ type: 'create-folder' })}
            onUpload={handleUpload}
          />
        }
        content={
          isSearching ? (
            <SearchResults
              query={searchQuery}
              results={searchResults}
              status={searchStatus}
              breadcrumbLabels={parentLabels}
              onNavigate={handleNavigate}
              onRename={(node) => void handleRename(node)}
              onDelete={(node) => void handleDeleteRequest(node)}
            />
          ) : (
            <FolderView
              parentId={currentFolderId}
              nodes={nodes}
              status={status}
              error={error}
              onRetry={refresh}
              onNavigate={handleNavigate}
              onRename={(node) => void handleRename(node)}
              onDelete={(node) => void handleDeleteRequest(node)}
              emptyActions={
                <EmptyFolderActions
                  onNewFolder={() => setDialog({ type: 'create-folder' })}
                  onUpload={handleUpload}
                />
              }
            />
          )
        }
      />

      <UploadDropzone onFiles={handleUpload} />

      <CreateFolderDialog
        open={dialog.type === 'create-folder'}
        siblingNames={currentSiblingNames}
        onClose={closeDialog}
        onCreate={handleCreateFolder}
      />

      <RenameDialog
        open={dialog.type === 'rename'}
        node={dialog.type === 'rename' ? dialog.node : null}
        siblingNames={dialog.type === 'rename' ? dialog.siblingNames : []}
        onClose={closeDialog}
        onRename={handleRenameConfirm}
      />

      <DeleteConfirmDialog
        open={dialog.type === 'delete'}
        node={dialog.type === 'delete' ? dialog.node : null}
        descendantCount={dialog.type === 'delete' ? dialog.descendantCount : 0}
        onClose={closeDialog}
        onDelete={handleDeleteConfirm}
      />

      <PdfViewerDialog
        node={dialog.type === 'view-pdf' ? dialog.node : null}
        onClose={closeDialog}
      />

      <Toaster />
    </>
  )
}

function EmptyFolderActions({
  onNewFolder,
  onUpload,
}: {
  onNewFolder: () => void
  onUpload: (files: FileList) => void
}) {
  return (
    <>
      <button
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-input bg-background px-2.5 text-sm font-medium transition-colors hover:bg-muted"
        onClick={onNewFolder}
      >
        New folder
      </button>
      <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg bg-primary px-2.5 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/80">
        Upload PDF
        <input
          type="file"
          accept="application/pdf,.pdf"
          multiple
          className="hidden"
          onChange={(e) => {
            if (e.target.files) onUpload(e.target.files)
            e.target.value = ''
          }}
        />
      </label>
    </>
  )
}

async function countDescendants(folderId: string, store: DataStore): Promise<number> {
  let count = 0
  const queue = [folderId]
  while (queue.length) {
    const id = queue.shift()!
    const children = await store.listChildren(id)
    count += children.length
    for (const child of children) {
      if (child.type === 'folder') queue.push(child.id)
    }
  }
  return count
}

async function findSurvivingAncestor(
  deletedId: string,
  crumbs: Node[],
  store: DataStore,
): Promise<string | null> {
  for (let i = crumbs.length - 1; i >= 0; i--) {
    if (crumbs[i].id === deletedId) continue
    const node = await store.getNode(crumbs[i].id)
    if (node) return crumbs[i].id
  }
  return null
}

export default App
