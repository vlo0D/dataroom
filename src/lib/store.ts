import { IndexedDbStore } from '@/lib/indexeddb-store'
import type { DataStore } from '@/lib/storage'

/** App-wide singleton. Swap this line to change the backing implementation. */
export const store: DataStore = new IndexedDbStore()
