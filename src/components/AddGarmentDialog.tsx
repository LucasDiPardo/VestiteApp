import { useEffect, useState } from 'react'
import { CATEGORIES, STYLES } from '../domain/categories'
import { newId } from '../domain/id'
import type { CategoryId, StyleId } from '../domain/types'
import { useObjectUrl } from '../hooks/useObjectUrl'
import { REMOVERS } from '../services/backgroundRemoval'
import { colorName, dominantColor } from '../services/color'
import { downscale, rotate90, trimTransparent } from '../services/image'
import { useWardrobe } from '../state/WardrobeContext'

interface Props {
  file: File
  initialCategory?: CategoryId
  onClose: () => void
}

/** Alta de una prenda: elegir categoría, quitar fondo, revisar y guardar. */
export function AddGarmentDialog({ file, initialCategory, onClose }: Props) {
  const { saveGarment } = useWardrobe()
  const [category, setCategory] = useState<CategoryId>(initialCategory ?? 'remeras')
  const [name, setName] = useState('')
  const [styles, setStyles] = useState<StyleId[]>([])
  const [removerId, setRemoverId] = useState(REMOVERS[0].id)
  const [source, setSource] = useState<Blob>()
  const [result, setResult] = useState<{ blob: Blob; width: number; height: number; color: string }>()
  const [progress, setProgress] = useState<{ f: number; step: string }>()
  const [error, setError] = useState<string>()

  const sourceUrl = useObjectUrl(source)
  const resultUrl = useObjectUrl(result?.blob)

  useEffect(() => {
    downscale(file, 1600).then((r) => setSource(r.blob)).catch(() => setError('No se pudo leer la imagen.'))
  }, [file])

  async function process(skip = false) {
    if (!source) return
    setError(undefined)
    setResult(undefined)
    setProgress({ f: 0, step: 'Empezando…' })
    try {
      const remover = REMOVERS.find((r) => r.id === removerId)!
      const cut = skip ? source : await remover.remove(source, (f, step) => setProgress({ f, step }))
      const trimmed = skip ? await downscale(source, 1600, 'image/png') : await trimTransparent(cut)
      const color = await dominantColor(trimmed.blob)
      setResult({ ...trimmed, color })
    } catch (e) {
      console.error(e)
      setError(
        removerId === 'ia'
          ? 'Falló el quitado de fondo con IA (¿sin conexión para bajar el modelo?). Probá con el modo Simple.'
          : 'No se pudo procesar la imagen.',
      )
    } finally {
      setProgress(undefined)
    }
  }

  async function save() {
    if (!result) return
    const label = CATEGORIES.find((c) => c.id === category)!.singular
    await saveGarment({
      id: newId(),
      name: name.trim() || `${label} (${colorName(result.color)})`,
      category,
      styles,
      image: result.blob,
      width: result.width,
      height: result.height,
      color: result.color,
      createdAt: Date.now(),
    })
    onClose()
  }

  /** Rotates the original and, if already processed, the cut-out too, so no reprocessing is needed. */
  async function rotate(dir: 1 | -1) {
    if (!source) return
    try {
      const [src, res] = await Promise.all([rotate90(source, dir), result && rotate90(result.blob, dir)])
      setSource(src.blob)
      if (result && res) setResult({ ...res, color: result.color })
    } catch {
      setError('No se pudo girar la imagen.')
    }
  }

  const toggleStyle = (s: StyleId) =>
    setStyles((prev) => (prev.includes(s) ? prev.filter((x) => x !== s) : [...prev, s]))

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <header className="modal-head">
          <h2>Agregar prenda</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Cerrar">✕</button>
        </header>

        <div className="add-grid">
          <div className="preview-pair">
            <figure>
              <figcaption>Original</figcaption>
              <div className="preview">{sourceUrl && <img src={sourceUrl} alt="original" />}</div>
              <div className="row rotate-row">
                <button className="btn small" disabled={!source || !!progress} onClick={() => rotate(-1)} title="Girar a la izquierda">↺ Girar</button>
                <button className="btn small" disabled={!source || !!progress} onClick={() => rotate(1)} title="Girar a la derecha">Girar ↻</button>
              </div>
            </figure>
            <figure>
              <figcaption>Sin fondo</figcaption>
              <div className="preview checker">
                {resultUrl && <img src={resultUrl} alt="recortada" />}
                {progress && (
                  <div className="progress">
                    <div className="bar"><div style={{ width: `${Math.round(progress.f * 100)}%` }} /></div>
                    <small>{progress.step}</small>
                  </div>
                )}
              </div>
            </figure>
          </div>

          <div className="form">
            <label>
              Categoría
              <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.emoji} {c.label}</option>
                ))}
              </select>
            </label>
            <label>
              Nombre (opcional)
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej: Remera negra Nike" />
            </label>
            <div className="field">
              Estilo
              <div className="chips">
                {STYLES.map((s) => (
                  <button key={s.id} type="button" className={`chip ${styles.includes(s.id) ? 'on' : ''}`} onClick={() => toggleStyle(s.id)}>
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <label>
              Quitado de fondo
              <select value={removerId} onChange={(e) => setRemoverId(e.target.value)}>
                {REMOVERS.map((r) => <option key={r.id} value={r.id}>{r.label}</option>)}
              </select>
            </label>
            <div className="row">
              <button className="btn" disabled={!source || !!progress} onClick={() => process()}>
                {result ? 'Reprocesar' : 'Quitar fondo'}
              </button>
              <button className="btn ghost" disabled={!source || !!progress} onClick={() => process(true)}>
                Usar sin quitar fondo
              </button>
            </div>
            {result && (
              <p className="muted">
                Color detectado: <span className="swatch" style={{ background: result.color }} /> {colorName(result.color)}
              </p>
            )}
            {error && <p className="error">{error}</p>}
            <p className="muted small">
              Tip: sacá la foto desde arriba, con la prenda bien estirada sobre la cama y buena luz. Cuanto más liso el fondo, mejor el recorte.
            </p>
            <button className="btn primary" disabled={!result} onClick={save}>Guardar en el armario</button>
          </div>
        </div>
      </div>
    </div>
  )
}
