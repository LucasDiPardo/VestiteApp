import { useEffect, useRef, useState } from 'react'
import { CATEGORY_BY_ID } from '../domain/categories'
import { newId } from '../domain/id'
import { duplicate, itemKey, wear } from '../domain/placement'
import type { Garment, PlacedItem } from '../domain/types'
import { aiRemover } from '../services/backgroundRemoval'
import { downscale, rotate90 } from '../services/image'
import { useWardrobe } from '../state/WardrobeContext'
import { TryOnCanvas, type TryOnCanvasHandle } from './TryOnCanvas'
import { WardrobePicker } from './WardrobePicker'

/** Probador: foto de cuerpo + prendas que se arrastran, escalan y rotan. */
export function FittingRoom() {
  const { garments, bodyPhoto, setBodyPhoto, current, setCurrent, saveOutfit } = useWardrobe()
  const [selected, setSelected] = useState<string>()
  const [message, setMessage] = useState<string>()
  const [bodyProgress, setBodyProgress] = useState<{ f: number; step: string }>()
  const canvasRef = useRef<TryOnCanvasHandle>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  const wornIds = new Set(current.map((p) => p.garmentId))
  const selectedItem = current.find((p) => itemKey(p) === selected)
  const selectedGarment = garments.find((g) => g.id === selectedItem?.garmentId)

  function toggle(g: Garment) {
    if (wornIds.has(g.id)) {
      setCurrent((prev) => prev.filter((p) => p.garmentId !== g.id))
      if (selectedItem?.garmentId === g.id) setSelected(undefined)
    } else {
      setCurrent((prev) => wear(prev, g, garments))
      setSelected(g.id)
    }
  }

  const update = (it: PlacedItem) => setCurrent((prev) => prev.map((p) => (itemKey(p) === itemKey(it) ? it : p)))
  const patchSelected = (fn: (p: PlacedItem) => PlacedItem) =>
    setCurrent((prev) => prev.map((p) => (itemKey(p) === selected ? fn(p) : p)))

  function move(dir: 1 | -1) {
    setCurrent((prev) => {
      const i = prev.findIndex((p) => itemKey(p) === selected)
      const j = i + dir
      if (i < 0 || j < 0 || j >= prev.length) return prev
      const next = [...prev]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
  }

  // Atajos de teclado para la prenda seleccionada.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected || (e.target as HTMLElement).closest('input, textarea, select')) return
      if (e.key === 'Delete' || e.key === 'Backspace') {
        setCurrent((prev) => prev.filter((p) => itemKey(p) !== selected))
        setSelected(undefined)
      }
      const step = e.shiftKey ? 0.02 : 0.005
      const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
      const m = moves[e.key]
      if (m) {
        e.preventDefault()
        setCurrent((prev) => prev.map((p) => (itemKey(p) === selected ? { ...p, x: p.x + m[0], y: p.y + m[1] } : p)))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected, setCurrent])

  async function onBodyPhoto(file: File) {
    const r = await downscale(file, 1600)
    await setBodyPhoto({ image: r.blob, width: r.width, height: r.height })
  }

  async function rotateBodyPhoto(dir: 1 | -1) {
    if (!bodyPhoto) return
    const [r, o] = await Promise.all([rotate90(bodyPhoto.image, dir), bodyPhoto.original && rotate90(bodyPhoto.original, dir)])
    await setBodyPhoto({ image: r.blob, width: r.width, height: r.height, original: o?.blob })
  }

  async function removeBodyBackground() {
    if (!bodyPhoto) return
    setMessage(undefined)
    setBodyProgress({ f: 0, step: 'Empezando…' })
    try {
      const source = bodyPhoto.original ?? bodyPhoto.image
      const cut = await aiRemover.remove(source, (f, step) => setBodyProgress({ f, step }))
      await setBodyPhoto({ ...bodyPhoto, image: cut, original: source })
    } catch (e) {
      console.error(e)
      setMessage('No se pudo quitar el fondo de tu foto (¿sin conexión para bajar el modelo?).')
    } finally {
      setBodyProgress(undefined)
    }
  }

  function duplicateSelected() {
    if (!selected) return
    const uid = newId()
    setCurrent((prev) => duplicate(prev, selected, uid))
    setSelected(uid)
  }

  async function save() {
    if (!current.length) return
    const name = prompt('Nombre del outfit', suggestName(current, garments))
    if (name === null) return
    setSelected(undefined)
    await new Promise((r) => setTimeout(r, 50))
    const thumbnail = await canvasRef.current?.snapshot()
    await saveOutfit({ id: newId(), name: name || 'Outfit', items: current, thumbnail, createdAt: Date.now() })
    setMessage('Outfit guardado ✔')
    setTimeout(() => setMessage(undefined), 2500)
  }

  return (
    <div className="fitting">
      <WardrobePicker garments={garments} wornIds={wornIds} onPick={toggle} />

      <TryOnCanvas
        ref={canvasRef}
        bodyPhoto={bodyPhoto}
        items={current}
        garments={garments}
        selected={selected}
        onSelect={setSelected}
        onChange={update}
      />

      <aside className="controls">
        <section>
          <h4>Tu foto</h4>
          <button className="btn" onClick={() => photoInput.current?.click()}>
            {bodyPhoto ? 'Cambiar foto' : 'Subir foto de cuerpo entero'}
          </button>
          <input
            ref={photoInput}
            type="file"
            accept="image/*,.heic,.heif"
            hidden
            onChange={(e) => { const f = e.target.files?.[0]; if (f) void onBodyPhoto(f); e.target.value = '' }}
          />
          {bodyPhoto && (
            <>
              <div className="row rotate-row">
                <button className="btn small" disabled={!!bodyProgress} onClick={() => void rotateBodyPhoto(-1)} title="Girar a la izquierda">↺ Girar</button>
                <button className="btn small" disabled={!!bodyProgress} onClick={() => void rotateBodyPhoto(1)} title="Girar a la derecha">Girar ↻</button>
              </div>
              <div className="row rotate-row">
                {bodyPhoto.original ? (
                  <button className="btn small" disabled={!!bodyProgress} onClick={() => void setBodyPhoto({ ...bodyPhoto, image: bodyPhoto.original!, original: undefined })}>
                    Volver a la foto original
                  </button>
                ) : (
                  <button className="btn small" disabled={!!bodyProgress} onClick={() => void removeBodyBackground()}>Quitar fondo</button>
                )}
              </div>
              {bodyProgress && (
                <div className="progress inline">
                  <div className="bar"><div style={{ width: `${Math.round(bodyProgress.f * 100)}%` }} /></div>
                  <small>{bodyProgress.step}</small>
                </div>
              )}
            </>
          )}
          <p className="muted small">De frente, parado, brazos un poco separados del cuerpo y fondo liso.</p>
        </section>

        <section>
          <h4>Prenda seleccionada</h4>
          {selectedGarment ? (
            <>
              <p className="small"><strong>{selectedGarment.name}</strong></p>
              <div className="btn-grid">
                <button className="btn small" onClick={() => move(1)}>Traer adelante</button>
                <button className="btn small" onClick={() => move(-1)}>Mandar atrás</button>
                <button className="btn small" onClick={() => patchSelected((p) => ({ ...p, flipped: !p.flipped }))}>Espejar</button>
                <button className="btn small" onClick={() => patchSelected((p) => ({ ...p, rotation: p.rotation - 15 }))}>↺ Girar 15°</button>
                <button className="btn small" onClick={() => patchSelected((p) => ({ ...p, rotation: p.rotation + 15 }))}>Girar 15° ↻</button>
                <button className="btn small" onClick={() => patchSelected((p) => ({ ...p, rotation: 0 }))}>Enderezar</button>
                <button className="btn small" onClick={duplicateSelected} title="Agrega una copia espejada, por ejemplo la otra zapatilla">Duplicar</button>
                <button className="btn small" onClick={() => {
                  const g = selectedGarment
                  setCurrent((prev) => prev.map((p) => (itemKey(p) === selected ? { ...p, ...CATEGORY_BY_ID[g.category].defaultPlacement, rotation: 0 } : p)))
                }}>Reubicar</button>
                <button className="btn small danger" onClick={() => { setCurrent((prev) => prev.filter((p) => itemKey(p) !== selected)); setSelected(undefined) }}>Sacar</button>
              </div>
              <p className="muted small">Arrastrá para mover, usá las esquinas para agrandar y el punto de arriba para rotar. Flechas del teclado para ajustes finos.</p>
            </>
          ) : (
            <p className="muted small">Tocá una prenda en la foto para moverla o ajustarla.</p>
          )}
        </section>

        <section>
          <h4>Outfit</h4>
          <div className="btn-grid">
            <button className="btn primary" disabled={!current.length} onClick={save}>Guardar outfit</button>
            <button className="btn ghost" disabled={!current.length} onClick={() => { setCurrent([]); setSelected(undefined) }}>Sacar todo</button>
          </div>
          {message && <p className="ok small">{message}</p>}
        </section>
      </aside>
    </div>
  )
}

function suggestName(items: PlacedItem[], garments: Garment[]) {
  const names = items
    .map((p) => garments.find((g) => g.id === p.garmentId)?.name)
    .filter(Boolean)
    .slice(0, 2)
  return names.join(' + ') || 'Outfit'
}
