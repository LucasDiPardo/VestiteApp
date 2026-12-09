import { CATEGORY_BY_ID } from './categories'
import type { Garment, PlacedItem } from './types'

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
