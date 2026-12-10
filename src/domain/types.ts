/** Modelo de dominio. Independiente de la UI y del almacenamiento. */

export type CategoryId =
  | 'remeras'
  | 'camisas'
  | 'buzos'
  | 'camperas'
  | 'pantalones'
  | 'shorts'
  | 'zapatillas'
  | 'accesorios'

export type StyleId = 'casual' | 'urbano' | 'deportivo' | 'formal'

export interface Garment {
  id: string
  name: string
  category: CategoryId
  styles: StyleId[]
  /** Imagen recortada (PNG con transparencia), ya sin fondo y sin márgenes. */
  image: Blob
  width: number
  height: number
  /** Color dominante en hex (#rrggbb). */
  color: string
  createdAt: number
}

/** Una prenda colocada sobre la foto. Coordenadas normalizadas (0..1) respecto de la foto de cuerpo. */
export interface PlacedItem {
  garmentId: string
  /** Distinguishes copies of the same garment (e.g. left and right shoe). Older items lack it. */
  uid?: string
  /** Centro de la prenda, en fracción del ancho/alto de la foto. */
  x: number
  y: number
  /** Ancho de la prenda en fracción del ancho de la foto. */
  width: number
  rotation: number
  flipped: boolean
}

export interface Outfit {
  id: string
  name: string
  /** Ordenadas de atrás hacia adelante. */
  items: PlacedItem[]
  thumbnail?: Blob
  createdAt: number
}
