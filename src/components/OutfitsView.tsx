import type { Garment, Outfit } from '../domain/types'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { useWardrobe } from '../state/WardrobeContext'
import { GarmentThumb } from './GarmentThumb'

export function OutfitsView({ onTry }: { onTry: () => void }) {
  const { outfits, garments, removeOutfit, setCurrent } = useWardrobe()
  if (!outfits.length)
    return (
      <div className="page empty">
        <p>Todavía no guardaste outfits.</p>
        <p className="muted">Armá una combinación en el Probador y tocá “Guardar outfit”.</p>
      </div>
    )
  return (
    <div className="page">
      <div className="outfit-grid">
        {outfits.map((o) => (
          <OutfitCard
            key={o.id}
            outfit={o}
            garmentsIn={o.items.map((i) => garments.find((g) => g.id === i.garmentId)).filter((g) => !!g)}
            onTry={() => {
              setCurrent(o.items.filter((i) => garments.some((g) => g.id === i.garmentId)))
              onTry()
            }}
            onDelete={() => { if (confirm(`¿Borrar "${o.name}"?`)) void removeOutfit(o.id) }}
          />
        ))}
      </div>
    </div>
  )
}

function OutfitCard({ outfit, garmentsIn, onTry, onDelete }: {
  outfit: Outfit
  garmentsIn: Garment[]
  onTry: () => void
  onDelete: () => void
}) {
  const thumb = useObjectUrl(outfit.thumbnail)
  return (
    <div className="outfit-card">
      <div className="outfit-thumb">{thumb ? <img src={thumb} alt={outfit.name} /> : <span className="muted">Sin vista previa</span>}</div>
      <strong>{outfit.name}</strong>
      <div className="mini-row">
        {garmentsIn.map((g) => <GarmentThumb key={g.id} garment={g} size={40} />)}
      </div>
      <div className="row">
        <button className="btn small primary" onClick={onTry}>Probar</button>
        <button className="btn small danger" onClick={onDelete}>Borrar</button>
      </div>
    </div>
  )
}
