import { useMemo, useState } from 'react'
import { STYLES } from '../domain/categories'
import { wear } from '../domain/placement'
import type { StyleId } from '../domain/types'
import { suggestOutfits } from '../services/suggestions'
import { useWardrobe } from '../state/WardrobeContext'
import { GarmentThumb } from './GarmentThumb'

export function SuggestionsView({ onTry }: { onTry: () => void }) {
  const { garments, setCurrent } = useWardrobe()
  const [style, setStyle] = useState<StyleId>()
  const [withOuter, setWithOuter] = useState(false)
  const [seed, setSeed] = useState(0)

  const list = useMemo(() => {
    const all = suggestOutfits(garments, { style, withOuter, limit: 30 })
    // "Otra tanda": rotar la lista para ver otras combinaciones.
    const k = all.length ? (seed * 6) % all.length : 0
    return [...all.slice(k), ...all.slice(0, k)].slice(0, 6)
  }, [garments, style, withOuter, seed])

  return (
    <div className="page">
      <div className="toolbar">
        <div className="chips">
          <button className={`chip ${!style ? 'on' : ''}`} onClick={() => setStyle(undefined)}>Cualquier estilo</button>
          {STYLES.map((s) => (
            <button key={s.id} className={`chip ${style === s.id ? 'on' : ''}`} onClick={() => setStyle(s.id)}>{s.label}</button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={withOuter} onChange={(e) => setWithOuter(e.target.checked)} /> Con campera
        </label>
        <button className="btn ghost" onClick={() => setSeed((s) => s + 1)}>Otra tanda ↻</button>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <p>Necesito al menos una parte de arriba (remera, camisa o buzo) y una de abajo (pantalón o short) para sugerirte combinaciones.</p>
        </div>
      ) : (
        <div className="suggestion-grid">
          {list.map((s) => (
            <div className="suggestion" key={s.garments.map((g) => g.id).join('-')}>
              <div className="mini-row">
                {s.garments.map((g) => (
                  <div key={g.id} className="sugg-item">
                    <GarmentThumb garment={g} size={88} />
                    <small>{g.name}</small>
                  </div>
                ))}
              </div>
              <div className="score"><div style={{ width: `${Math.round(s.score * 100)}%` }} /></div>
              <ul className="reasons">{s.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
              <button
                className="btn small primary"
                onClick={() => {
                  setCurrent(s.garments.reduce((acc, g) => wear(acc, g, garments), [] as ReturnType<typeof wear>))
                  onTry()
                }}
              >
                Probármelo
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
