import { useState } from 'react'
import { CATEGORIES } from '../domain/categories'
import type { CategoryId, Garment } from '../domain/types'
import { GarmentThumb } from './GarmentThumb'

/** Lista compacta del armario para elegir qué ponerse en el probador. */
export function WardrobePicker({ garments, wornIds, onPick }: { garments: Garment[]; wornIds: Set<string>; onPick: (g: Garment) => void }) {
  const firstWithItems = CATEGORIES.find((c) => garments.some((g) => g.category === c.id))?.id ?? 'remeras'
  const [cat, setCat] = useState<CategoryId>(firstWithItems)
  const items = garments.filter((g) => g.category === cat)
  return (
    <aside className="picker">
      <div className="picker-tabs">
        {CATEGORIES.map((c) => {
          const n = garments.filter((g) => g.category === c.id).length
          return (
            <button key={c.id} className={`picker-tab ${cat === c.id ? 'on' : ''}`} onClick={() => setCat(c.id)} title={c.label} disabled={!n}>
              <span>{c.emoji}</span>
              <small>{c.label}</small>
            </button>
          )
        })}
      </div>
      <div className="picker-items">
        {items.length === 0 && <p className="muted small">No hay prendas en esta categoría. Agregalas desde “Armario”.</p>}
        {items.map((g) => (
          <button key={g.id} className={`picker-item ${wornIds.has(g.id) ? 'on' : ''}`} onClick={() => onPick(g)} title={wornIds.has(g.id) ? 'Sacar' : 'Probar'}>
            <GarmentThumb garment={g} size={84} />
            <small>{g.name}</small>
          </button>
        ))}
      </div>
    </aside>
  )
}
