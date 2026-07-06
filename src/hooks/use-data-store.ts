import { store } from '@/lib/store'
import type { DataStore } from '@/lib/storage'

/** Access the app-wide {@link DataStore} instance. */
export function useDataStore(): DataStore {
  return store
}
