import { CATEGORY_BY_ID } from './categories'
import type { Garment, PlacedItem } from './types'

/** Stable identity of a placed item on the canvas. */
export const itemKey = (p: PlacedItem) => p.uid ?? p.garmentId

/** Adds a mirrored copy of an item next to it (e.g. the other shoe of a pair), right after it in the layer order. */
export function duplicate(items: PlacedItem[], key: string, uid: string): PlacedItem[] {
  const i = items.findIndex((p) => itemKey(p) === key)
  if (i < 0) return items
  const src = items[i]
  const copy: PlacedItem = { ...src, uid, flipped: !src.flipped, rotation: -src.rotation, x: src.x + src.width * 0.6 }
  return [...items.slice(0, i + 1), copy, ...items.slice(i + 1)]
}

/** Posición inicial de una prenda según su categoría. */
export function defaultPlacement(g: Garment): PlacedItem {
  const d = CATEGORY_BY_ID[g.category].defaultPlacement
  return { garmentId: g.id, x: d.x, y: d.y, width: d.width, rotation: 0, flipped: false }
}

/**
 * Ponerse una prenda: reemplaza otra de la misma categoría (no tiene sentido tener
 * dos pantalones) y la ubica en su capa (pantalón atrás, campera adelante).
 */
export function wear(items: PlacedItem[], g: Garment, garments: Garment[]): PlacedItem[] {
  const byId = new Map(garments.map((x) => [x.id, x]))
  const kept = items.filter((p) => byId.get(p.garmentId)?.category !== g.category)
  const next = [...kept, defaultPlacement(g)]
  const layer = (p: PlacedItem) => CATEGORY_BY_ID[byId.get(p.garmentId)?.category ?? g.category].layer
  return next.sort((a, b) => layer(a) - layer(b))
}
