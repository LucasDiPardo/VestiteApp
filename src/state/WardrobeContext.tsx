import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Garment, Outfit, PlacedItem } from '../domain/types'
import { garmentRepo, outfitRepo, settingsRepo, type BodyPhoto } from '../storage/db'

interface WardrobeState {
  loading: boolean
  garments: Garment[]
  outfits: Outfit[]
  bodyPhoto?: BodyPhoto
  /** Lo que está puesto ahora en el probador. */
  current: PlacedItem[]
  setCurrent: (items: PlacedItem[] | ((prev: PlacedItem[]) => PlacedItem[])) => void
  saveGarment: (g: Garment) => Promise<void>
  removeGarment: (id: string) => Promise<void>
  saveOutfit: (o: Outfit) => Promise<void>
  removeOutfit: (id: string) => Promise<void>
  setBodyPhoto: (p: BodyPhoto | undefined) => Promise<void>
}

const Ctx = createContext<WardrobeState | null>(null)

export function WardrobeProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [garments, setGarments] = useState<Garment[]>([])
  const [outfits, setOutfits] = useState<Outfit[]>([])
  const [bodyPhoto, setBody] = useState<BodyPhoto>()
  const [current, setCurrent] = useState<PlacedItem[]>([])

  useEffect(() => {
    Promise.all([garmentRepo.list(), outfitRepo.list(), settingsRepo.getBodyPhoto()])
      .then(([g, o, b]) => { setGarments(g); setOutfits(o); setBody(b) })
      .finally(() => setLoading(false))
  }, [])

  const saveGarment = useCallback(async (g: Garment) => {
    await garmentRepo.save(g)
    setGarments((prev) => [g, ...prev.filter((x) => x.id !== g.id)])
  }, [])

  const removeGarment = useCallback(async (id: string) => {
    await garmentRepo.remove(id)
    setGarments((prev) => prev.filter((x) => x.id !== id))
    setCurrent((prev) => prev.filter((p) => p.garmentId !== id))
  }, [])

  const saveOutfit = useCallback(async (o: Outfit) => {
    await outfitRepo.save(o)
    setOutfits((prev) => [o, ...prev.filter((x) => x.id !== o.id)])
  }, [])

  const removeOutfit = useCallback(async (id: string) => {
    await outfitRepo.remove(id)
    setOutfits((prev) => prev.filter((x) => x.id !== id))
  }, [])

  const setBodyPhoto = useCallback(async (p: BodyPhoto | undefined) => {
    await settingsRepo.setBodyPhoto(p)
    setBody(p)
  }, [])

  const value = useMemo(
    () => ({ loading, garments, outfits, bodyPhoto, current, setCurrent, saveGarment, removeGarment, saveOutfit, removeOutfit, setBodyPhoto }),
    [loading, garments, outfits, bodyPhoto, current, saveGarment, removeGarment, saveOutfit, removeOutfit, setBodyPhoto],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useWardrobe() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useWardrobe fuera de WardrobeProvider')
  return v
}
