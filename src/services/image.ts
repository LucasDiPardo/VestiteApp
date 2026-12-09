/** Utilidades de imagen basadas en canvas (todo corre en el navegador). */

export async function loadBitmap(blob: Blob): Promise<ImageBitmap> {
  return createImageBitmap(blob, { imageOrientation: 'from-image' })
}

export function toCanvas(src: CanvasImageSource, w: number, h: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  c.getContext('2d')!.drawImage(src, 0, 0, w, h)
  return c
}

export function canvasToBlob(c: HTMLCanvasElement, type = 'image/png', quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(b) : reject(new Error('No se pudo generar la imagen'))), type, quality),
  )
}

/** Achica la imagen para que el lado mayor no supere maxSide (las fotos de celular pesan mucho). */
export async function downscale(blob: Blob, maxSide = 1600, type = 'image/jpeg'): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await loadBitmap(blob)
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height))
  const w = Math.round(bmp.width * scale)
  const h = Math.round(bmp.height * scale)
  const c = toCanvas(bmp, w, h)
  bmp.close()
  return { blob: await canvasToBlob(c, type, 0.9), width: w, height: h }
}

/** Recorta los márgenes transparentes de un PNG. */
export async function trimTransparent(blob: Blob, alphaThreshold = 12): Promise<{ blob: Blob; width: number; height: number }> {
  const bmp = await loadBitmap(blob)
  const c = toCanvas(bmp, bmp.width, bmp.height)
  bmp.close()
  const ctx = c.getContext('2d')!
  const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height)
  let minX = width, minY = height, maxX = -1, maxY = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] > alphaThreshold) {
        if (x < minX) minX = x
        if (x > maxX) maxX = x
        if (y < minY) minY = y
        if (y > maxY) maxY = y
      }
    }
  }
  if (maxX < 0) return { blob, width, height }
  const w = maxX - minX + 1
  const h = maxY - minY + 1
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  out.getContext('2d')!.drawImage(c, minX, minY, w, h, 0, 0, w, h)
  return { blob: await canvasToBlob(out), width: w, height: h }
}
