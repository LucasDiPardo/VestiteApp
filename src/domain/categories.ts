import type { CategoryId, StyleId } from './types'

export type Zone = 'cabeza' | 'torso' | 'abrigo' | 'piernas' | 'pies'

export interface CategoryInfo {
  id: CategoryId
  label: string
  singular: string
  emoji: string
  zone: Zone
  /** Capa por defecto: mayor = más adelante. */
  layer: number
  /** Posición y tamaño por defecto (fracciones de la foto de cuerpo). */
  defaultPlacement: { x: number; y: number; width: number }
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'remeras', label: 'Remeras', singular: 'Remera', emoji: '👕', zone: 'torso', layer: 3, defaultPlacement: { x: 0.5, y: 0.33, width: 0.62 } },
  { id: 'camisas', label: 'Camisas', singular: 'Camisa', emoji: '👔', zone: 'torso', layer: 3, defaultPlacement: { x: 0.5, y: 0.34, width: 0.62 } },
  { id: 'buzos', label: 'Buzos', singular: 'Buzo', emoji: '🧥', zone: 'torso', layer: 4, defaultPlacement: { x: 0.5, y: 0.34, width: 0.68 } },
  { id: 'camperas', label: 'Camperas', singular: 'Campera', emoji: '🧥', zone: 'abrigo', layer: 5, defaultPlacement: { x: 0.5, y: 0.35, width: 0.72 } },
  { id: 'pantalones', label: 'Pantalones', singular: 'Pantalón', emoji: '👖', zone: 'piernas', layer: 1, defaultPlacement: { x: 0.5, y: 0.66, width: 0.42 } },
  { id: 'shorts', label: 'Shorts', singular: 'Short', emoji: '🩳', zone: 'piernas', layer: 1, defaultPlacement: { x: 0.5, y: 0.55, width: 0.44 } },
  { id: 'zapatillas', label: 'Zapatillas', singular: 'Zapatillas', emoji: '👟', zone: 'pies', layer: 2, defaultPlacement: { x: 0.5, y: 0.93, width: 0.4 } },
  { id: 'accesorios', label: 'Accesorios', singular: 'Accesorio', emoji: '🧢', zone: 'cabeza', layer: 6, defaultPlacement: { x: 0.5, y: 0.07, width: 0.25 } },
]

export const CATEGORY_BY_ID: Record<CategoryId, CategoryInfo> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryInfo>

export const STYLES: { id: StyleId; label: string }[] = [
  { id: 'casual', label: 'Casual' },
  { id: 'urbano', label: 'Urbano' },
  { id: 'deportivo', label: 'Deportivo' },
  { id: 'formal', label: 'Formal' },
]
