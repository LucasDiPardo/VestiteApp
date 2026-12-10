import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Garment, Outfit } from '../domain/types'

/**
 * Almacenamiento local en el dispositivo (IndexedDB).
 * Toda la app accede a los datos a través de los repositorios de este módulo,
 * así a futuro se puede reemplazar por un backend sin tocar la UI.
 */
interface VestiteDB extends DBSchema {
  garments: { key: string; value: Garment; indexes: { 'by-category': string } }
  outfits: { key: string; value: Outfit }
  settings: { key: string; value: unknown }
}

let dbPromise: Promise<IDBPDatabase<VestiteDB>> | null = null

function db() {
  dbPromise ??= openDB<VestiteDB>('vestite', 1, {
    upgrade(d) {
      const g = d.createObjectStore('garments', { keyPath: 'id' })
      g.createIndex('by-category', 'category')
      d.createObjectStore('outfits', { keyPath: 'id' })
      d.createObjectStore('settings')
    },
  })
  return dbPromise
}

export const garmentRepo = {
  async list(): Promise<Garment[]> {
    const all = await (await db()).getAll('garments')
    return all.sort((a, b) => b.createdAt - a.createdAt)
  },
  async save(g: Garment) {
    await (await db()).put('garments', g)
  },
  async remove(id: string) {
    await (await db()).delete('garments', id)
  },
}

export const outfitRepo = {
  async list(): Promise<Outfit[]> {
    const all = await (await db()).getAll('outfits')
    return all.sort((a, b) => b.createdAt - a.createdAt)
  },
  async save(o: Outfit) {
    await (await db()).put('outfits', o)
  },
  async remove(id: string) {
    await (await db()).delete('outfits', id)
  },
}

export interface BodyPhoto {
  image: Blob
  /** Photo before background removal, kept so it can be restored. */
  original?: Blob
  width: number
  height: number
}

export const settingsRepo = {
  async getBodyPhoto(): Promise<BodyPhoto | undefined> {
    return (await (await db()).get('settings', 'bodyPhoto')) as BodyPhoto | undefined
  },
  async setBodyPhoto(p: BodyPhoto | undefined) {
    const d = await db()
    if (p) await d.put('settings', p, 'bodyPhoto')
    else await d.delete('settings', 'bodyPhoto')
  },
}
