import { canvasToBlob, loadBitmap, toCanvas } from './image'

/**
 * Quitado de fondo. Se expone como una interfaz para poder cambiar de motor
 * (otro modelo, una API paga, un servidor propio) sin tocar el resto de la app.
 */
export interface BackgroundRemover {
  id: string
  label: string
  remove(image: Blob, onProgress?: (fraction: number, step: string) => void): Promise<Blob>
}

/** Motor con IA que corre en el navegador (@imgly/background-removal, modelo ONNX). */
export const aiRemover: BackgroundRemover = {
  id: 'ia',
  label: 'IA (más preciso)',
  async remove(image, onProgress) {
    // Import dinámico: la librería y el modelo solo se descargan cuando hacen falta.
    const { removeBackground } = await import('@imgly/background-removal')
    return removeBackground(image, {
      model: 'isnet_fp16',
      output: { format: 'image/png' },
      progress: (key, current, total) => {
        if (!onProgress || !total) return
        const step = key.startsWith('fetch') ? 'Descargando modelo (solo la primera vez)…' : 'Procesando…'
        onProgress(current / total, step)
      },
    })
  },
}

/**
 * Motor simple, sin descargas: toma el color de los bordes (la cama) y borra
 * todo lo conectado que se le parezca. Sirve para fondos lisos.
 */
export const simpleRemover: BackgroundRemover = {
  id: 'simple',
  label: 'Simple (fondo liso)',
  async remove(image, onProgress) {
    onProgress?.(0.1, 'Analizando fondo…')
    const bmp = await loadBitmap(image)
    const c = toCanvas(bmp, bmp.width, bmp.height)
    bmp.close()
    const ctx = c.getContext('2d')!
    const img = ctx.getImageData(0, 0, c.width, c.height)
    floodRemoveBorder(img, 38)
    ctx.putImageData(img, 0, 0)
    onProgress?.(1, 'Listo')
    return canvasToBlob(c)
  },
}

export const REMOVERS = [aiRemover, simpleRemover]

function floodRemoveBorder(img: ImageData, tolerance: number) {
  const { data, width: w, height: h } = img
  // Color de fondo = promedio de los píxeles del borde.
  let r = 0, g = 0, b = 0, n = 0
  const sample = (x: number, y: number) => {
    const i = (y * w + x) * 4
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++
  }
  for (let x = 0; x < w; x += 2) { sample(x, 0); sample(x, h - 1) }
  for (let y = 0; y < h; y += 2) { sample(0, y); sample(w - 1, y) }
  r /= n; g /= n; b /= n

  const tol2 = tolerance * tolerance
  const visited = new Uint8Array(w * h)
  const stack: number[] = []
  const push = (p: number) => { if (!visited[p]) { visited[p] = 1; stack.push(p) } }
  for (let x = 0; x < w; x++) { push(x); push((h - 1) * w + x) }
  for (let y = 0; y < h; y++) { push(y * w); push(y * w + w - 1) }

  while (stack.length) {
    const p = stack.pop()!
    const i = p * 4
    const dr = data[i] - r, dg = data[i + 1] - g, db = data[i + 2] - b
    if (dr * dr + dg * dg + db * db > tol2) continue
    data[i + 3] = 0
    const x = p % w
    if (x > 0) push(p - 1)
    if (x < w - 1) push(p + 1)
    if (p >= w) push(p - w)
    if (p < w * (h - 1)) push(p + w)
  }
}
