import { useRef, useState } from 'react'
import { CATEGORIES, CATEGORY_BY_ID, STYLES } from '../domain/categories'
import type { CategoryId, Garment } from '../domain/types'
import { colorName } from '../services/color'
import { useWardrobe } from '../state/WardrobeContext'
import { AddGarmentDialog } from './AddGarmentDialog'
import { GarmentThumb } from './GarmentThumb'

/** El armario completo, agrupado por categoría. */
export function WardrobeView() {
  const { garments, removeGarment, saveGarment } = useWardrobe()
  const [filter, setFilter] = useState<CategoryId | 'todas'>('todas')
  const [queue, setQueue] = useState<File[]>([])
  const [editing, setEditing] = useState<Garment>()
  const inputRef = useRef<HTMLInputElement>(null)

  const visible = CATEGORIES.filter((c) => filter === 'todas' || c.id === filter)

  return (
    <div className="page">
      <div className="toolbar">
        <div className="chips">
          <button className={`chip ${filter === 'todas' ? 'on' : ''}`} onClick={() => setFilter('todas')}>Todas ({garments.length})</button>
          {CATEGORIES.map((c) => {
            const n = garments.filter((g) => g.category === c.id).length
            return (
              <button key={c.id} className={`chip ${filter === c.id ? 'on' : ''}`} onClick={() => setFilter(c.id)}>
                {c.emoji} {c.label} {n > 0 && `(${n})`}
              </button>
            )
          })}
        </div>
        <button className="btn primary" onClick={() => inputRef.current?.click()}>+ Agregar prendas</button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,.heic,.heif"
          multiple
          hidden
          onChange={(e) => {
            setQueue(Array.from(e.target.files ?? []))
            e.target.value = ''
          }}
        />
      </div>

      {garments.length === 0 && (
        <div className="empty">
          <p>Tu armario está vacío.</p>
          <p className="muted">Sacale una foto a cada prenda sobre la cama y subila. Podés elegir varias fotos a la vez.</p>
          <button className="btn primary" onClick={() => inputRef.current?.click()}>Subir fotos de ropa</button>
        </div>
      )}

      {visible.map((c) => {
        const items = garments.filter((g) => g.category === c.id)
        if (!items.length) return null
        return (
          <section key={c.id} className="category">
            <h3>{c.emoji} {c.label}</h3>
            <div className="garment-grid">
              {items.map((g) => (
                <div key={g.id} className="garment-card">
                  <GarmentThumb garment={g} size={140} />
                  <div className="garment-meta">
                    <strong title={g.name}>{g.name}</strong>
                    <small className="muted">
                      <span className="swatch" style={{ background: g.color }} /> {colorName(g.color)}
                      {g.styles.length > 0 && ` · ${g.styles.join(', ')}`}
                    </small>
                  </div>
                  <div className="row">
                    <button className="btn small ghost" onClick={() => setEditing(g)}>Editar</button>
                    <button
                      className="btn small danger"
                      onClick={() => { if (confirm(`¿Borrar "${g.name}"?`)) void removeGarment(g.id) }}
                    >
                      Borrar
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )
      })}

      {queue.length > 0 && (
        <AddGarmentDialog
          key={`${queue.length}-${queue[0].name}`}
          file={queue[0]}
          initialCategory={filter === 'todas' ? undefined : filter}
          onClose={() => setQueue((q) => q.slice(1))}
        />
      )}

      {editing && (
        <EditGarmentDialog
          garment={editing}
          onClose={() => setEditing(undefined)}
          onSave={async (g) => { await saveGarment(g); setEditing(undefined) }}
        />
      )}
    </div>
  )
}

function EditGarmentDialog({ garment, onClose, onSave }: { garment: Garment; onClose: () => void; onSave: (g: Garment) => void }) {
  const [g, setG] = useState(garment)
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal narrow" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>Editar prenda</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        </header>
        <div className="form">
          <GarmentThumb garment={g} size={160} />
          <label>
            Nombre
            <input value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} />
          </label>
          <label>
            Categoría
            <select value={g.category} onChange={(e) => setG({ ...g, category: e.target.value as CategoryId })}>
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>)}
            </select>
          </label>
          <label>
            Color principal
            <input type="color" value={g.color} onChange={(e) => setG({ ...g, color: e.target.value })} />
          </label>
          <div className="field">
            Estilo
            <div className="chips">
              {STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip ${g.styles.includes(s.id) ? 'on' : ''}`}
                  onClick={() => setG({ ...g, styles: g.styles.includes(s.id) ? g.styles.filter((x) => x !== s.id) : [...g.styles, s.id] })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <button className="btn primary" onClick={() => onSave(g)}>Guardar</button>
          <small className="muted">{CATEGORY_BY_ID[g.category].label}</small>
        </div>
      </div>
    </div>
  )
}
