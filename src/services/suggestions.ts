import { CATEGORY_BY_ID } from '../domain/categories'
import type { Garment, StyleId } from '../domain/types'
import { colorName, colorPairScore, isNeutral } from './color'

export interface Suggestion {
  garments: Garment[]
  score: number
  reasons: string[]
}

interface Options {
  style?: StyleId
  /** Incluir campera si hay. */
  withOuter?: boolean
  limit?: number
}

/**
 * Sugerencias de outfits por reglas simples de color y estilo.
 * Arma combinaciones de parte de arriba + parte de abajo + calzado (+ abrigo opcional)
 * y las ordena por puntaje.
 */
export function suggestOutfits(wardrobe: Garment[], opts: Options = {}): Suggestion[] {
  const { style, withOuter = false, limit = 12 } = opts
  const fits = (g: Garment) => !style || g.styles.length === 0 || g.styles.includes(style)
  const byZone = (...zones: string[]) =>
    wardrobe.filter((g) => zones.includes(CATEGORY_BY_ID[g.category].zone) && fits(g))

  const tops = byZone('torso')
  const bottoms = byZone('piernas')
  const shoes = byZone('pies')
  const outers = withOuter ? byZone('abrigo') : []

  if (!tops.length || !bottoms.length) return []

  const results: Suggestion[] = []
  for (const top of tops) {
    for (const bottom of bottoms) {
      for (const shoe of shoes.length ? shoes : [undefined]) {
        for (const outer of outers.length ? outers : [undefined]) {
          const items = [top, bottom, shoe, outer].filter(Boolean) as Garment[]
          results.push(scoreOutfit(items, style))
        }
      }
    }
  }

  // Ordenar y dar variedad: no repetir la misma parte de arriba demasiadas veces.
  results.sort((a, b) => b.score - a.score)
  const usedTop = new Map<string, number>()
  const out: Suggestion[] = []
  for (const r of results) {
    const t = r.garments[0].id
    if ((usedTop.get(t) ?? 0) >= 2) continue
    usedTop.set(t, (usedTop.get(t) ?? 0) + 1)
    out.push(r)
    if (out.length >= limit) break
  }
  return out
}

function scoreOutfit(items: Garment[], style?: StyleId): Suggestion {
  const reasons = new Set<string>()
  let total = 0, pairs = 0
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const { score, reason } = colorPairScore(items[i].color, items[j].color)
      total += score
      pairs++
      if (i === 0 && j === 1) reasons.add(`${colorName(items[0].color)} + ${colorName(items[1].color)}: ${reason}`)
      else if (score < 0.4) reasons.add(`ojo: ${colorName(items[i].color)} con ${colorName(items[j].color)}`)
    }
  }
  let score = pairs ? total / pairs : 0

  // Más de 2 colores fuertes suele ser demasiado.
  const strong = items.filter((g) => !isNeutral(g.color)).length
  if (strong > 2) { score -= 0.15; reasons.add('muchos colores fuertes') }
  if (strong === 1) { score += 0.05; reasons.add('un solo color protagonista') }

  // Coherencia de estilo.
  const shared = intersectStyles(items)
  if (shared.length) { score += 0.1; reasons.add(`estilo ${shared.join('/')}`) }
  if (style && items.every((g) => g.styles.includes(style))) score += 0.05

  return { garments: items, score: Math.max(0, Math.min(1, score)), reasons: [...reasons] }
}

function intersectStyles(items: Garment[]): StyleId[] {
  const tagged = items.filter((g) => g.styles.length)
  if (tagged.length < 2) return []
  return tagged.reduce<StyleId[]>((acc, g) => acc.filter((s) => g.styles.includes(s)), tagged[0].styles)
}
