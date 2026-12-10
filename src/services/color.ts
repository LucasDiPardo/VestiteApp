import { loadBitmap, toCanvas } from './image'

export interface HSL { h: number; s: number; l: number }

/** Color dominante de una imagen con transparencia (ignora los píxeles transparentes). */
export async function dominantColor(blob: Blob): Promise<string> {
  const bmp = await loadBitmap(blob)
  const scale = Math.min(1, 64 / Math.max(bmp.width, bmp.height))
  const c = toCanvas(bmp, Math.max(1, Math.round(bmp.width * scale)), Math.max(1, Math.round(bmp.height * scale)))
  bmp.close()
  const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
  // Histograma cuantizado a 4 bits por canal.
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue
    const key = ((data[i] >> 4) << 8) | ((data[i + 1] >> 4) << 4) | (data[i + 2] >> 4)
    const e = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
    e.n++; e.r += data[i]; e.g += data[i + 1]; e.b += data[i + 2]
    buckets.set(key, e)
  }
  let best = { n: 0, r: 128, g: 128, b: 128 }
  for (const e of buckets.values()) if (e.n > best.n) best = e
  const n = best.n || 1
  return rgbToHex(best.r / n, best.g / n, best.b / n)
}

export function rgbToHex(r: number, g: number, b: number) {
  return '#' + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')
}

export function hexToHsl(hex: string): HSL {
  const v = parseInt(hex.slice(1), 16)
  const r = ((v >> 16) & 255) / 255, g = ((v >> 8) & 255) / 255, b = (v & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  let h = 0, s = 0
  if (max !== min) {
    const d = max - min
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0)
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  return { h, s, l }
}

/** Neutros: negro, blanco, grises, beige/arena, azul marino y denim apagado. Combinan con todo. */
export function isNeutral(hex: string): boolean {
  const { h, s, l } = hexToHsl(hex)
  if (l < 0.16 || l > 0.88) return true
  if (s < 0.18) return true
  if (h >= 25 && h <= 50 && s < 0.45 && l > 0.55) return true // beige / arena
  if (h >= 200 && h <= 240 && l < 0.35) return true // azul marino
  if (h >= 195 && h <= 235 && s < 0.55 && l < 0.6) return true // denim / jean
  return false
}

export function colorName(hex: string): string {
  const { h, s, l } = hexToHsl(hex)
  if (l < 0.14) return 'negro'
  if (l > 0.9) return 'blanco'
  if (s < 0.15) return l < 0.45 ? 'gris oscuro' : 'gris'
  if (h >= 25 && h <= 50 && s < 0.45 && l > 0.55) return 'beige'
  if (h >= 200 && h <= 240 && l < 0.35) return 'azul marino'
  if (h >= 195 && h <= 235 && s < 0.55 && l < 0.6) return 'azul jean'
  if (h < 15 || h >= 345) return l < 0.35 ? 'bordó' : 'rojo'
  if (h < 40) return l < 0.4 ? 'marrón' : 'naranja'
  if (h < 65) return 'amarillo'
  if (h < 160) return l < 0.35 ? 'verde oscuro' : 'verde'
  if (h < 200) return 'celeste'
  if (h < 260) return 'azul'
  if (h < 300) return 'violeta'
  return 'rosa'
}

/** Puntaje de combinación entre dos colores (0..1) y un motivo legible. */
export function colorPairScore(a: string, b: string): { score: number; reason: string } {
  const na = isNeutral(a), nb = isNeutral(b)
  if (na && nb) {
    const dl = Math.abs(hexToHsl(a).l - hexToHsl(b).l)
    return dl > 0.25
      ? { score: 0.9, reason: 'neutros con buen contraste' }
      : { score: 0.65, reason: 'neutros tono sobre tono' }
  }
  if (na || nb) return { score: 0.85, reason: 'un neutro equilibra el color' }
  const ha = hexToHsl(a).h, hb = hexToHsl(b).h
  const diff = Math.min(Math.abs(ha - hb), 360 - Math.abs(ha - hb))
  if (diff < 30) return { score: 0.75, reason: 'colores análogos' }
  if (diff > 150) return { score: 0.7, reason: 'colores complementarios' }
  if (diff > 105 && diff < 135) return { score: 0.55, reason: 'tríada de colores' }
  return { score: 0.25, reason: 'colores que chocan' }
}
