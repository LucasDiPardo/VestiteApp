import type { Garment } from '../domain/types'
import { useObjectUrl } from '../hooks/useObjectUrl'

export function GarmentThumb({ garment, size = 96 }: { garment: Garment; size?: number }) {
  const url = useObjectUrl(garment.image)
  return (
    <div className="thumb checker" style={{ width: size, height: size }}>
      {url && <img src={url} alt={garment.name} draggable={false} />}
    </div>
  )
}
