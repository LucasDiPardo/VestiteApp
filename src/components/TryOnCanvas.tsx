import type Konva from 'konva'
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import { Image as KImage, Layer, Rect, Stage, Text, Transformer } from 'react-konva'
import { itemKey } from '../domain/placement'
import useImage from 'use-image'
import type { Garment, PlacedItem } from '../domain/types'
import { useObjectUrl } from '../hooks/useObjectUrl'
import type { BodyPhoto } from '../storage/db'

export interface TryOnCanvasHandle {
  /** Captura la composición actual como imagen (sin los controles de selección). */
  snapshot: () => Promise<Blob | undefined>
}

interface Props {
  bodyPhoto?: BodyPhoto
  items: PlacedItem[]
  garments: Garment[]
  selected?: string
  onSelect: (key: string | undefined) => void
  onChange: (item: PlacedItem) => void
}

/** Proporción usada cuando todavía no hay foto de cuerpo. */
const PLACEHOLDER = { width: 600, height: 1000 }

export const TryOnCanvas = forwardRef<TryOnCanvasHandle, Props>(function TryOnCanvas(
  { bodyPhoto, items, garments, selected, onSelect, onChange },
  ref,
) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const trRef = useRef<Konva.Transformer>(null)
  const [box, setBox] = useState({ w: 400, h: 600 })
  const [loadedCount, setLoadedCount] = useState(0)

  const bodyUrl = useObjectUrl(bodyPhoto?.image)
  const [bodyImg] = useImage(bodyUrl ?? '')

  // Ajustar el lienzo al contenedor manteniendo la proporción de la foto.
  useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  const photo = bodyPhoto ?? PLACEHOLDER
  const scale = Math.min(box.w / photo.width, box.h / photo.height)
  const W = Math.max(1, Math.floor(photo.width * scale))
  const H = Math.max(1, Math.floor(photo.height * scale))

  // Enganchar el transformador a la prenda seleccionada.
  useEffect(() => {
    const tr = trRef.current
    const stage = stageRef.current
    if (!tr || !stage) return
    const node = selected ? stage.findOne(`#g-${selected}`) : undefined
    tr.nodes(node ? [node] : [])
    tr.getLayer()?.batchDraw()
  }, [selected, items, W, H, loadedCount])

  useImperativeHandle(ref, () => ({
    async snapshot() {
      const stage = stageRef.current
      if (!stage) return undefined
      const tr = trRef.current
      const prev = tr?.nodes() ?? []
      tr?.nodes([])
      const url = stage.toDataURL({ pixelRatio: Math.min(2, 360 / W), mimeType: 'image/jpeg', quality: 0.85 })
      tr?.nodes(prev)
      return (await fetch(url)).blob()
    },
  }), [W])

  const byId = new Map(garments.map((g) => [g.id, g]))

  return (
    <div className="canvas-wrap" ref={wrapRef}>
      <Stage
        width={W}
        height={H}
        ref={stageRef}
        onMouseDown={(e) => { if (e.target === e.target.getStage() || e.target.name() === 'body') onSelect(undefined) }}
        onTouchStart={(e) => { if (e.target === e.target.getStage() || e.target.name() === 'body') onSelect(undefined) }}
      >
        <Layer>
          {bodyImg && bodyPhoto ? (
            <>
              <Rect width={W} height={H} fill="#eceaf2" name="body" />
              <KImage image={bodyImg} width={W} height={H} name="body" />
            </>
          ) : (
            <>
              <Rect width={W} height={H} fill="#eceaf2" name="body" />
              <Text
                text={'Subí una foto tuya de cuerpo entero\npara probarte la ropa encima'}
                width={W}
                y={H / 2 - 20}
                align="center"
                fill="#77708a"
                fontSize={14}
                listening={false}
              />
            </>
          )}
          {items.map((it) => {
            const g = byId.get(it.garmentId)
            return g ? (
              <GarmentNode key={itemKey(it)} item={it} garment={g} W={W} H={H} onSelect={() => onSelect(itemKey(it))} onChange={onChange} onLoaded={() => setLoadedCount((n) => n + 1)} />
            ) : null
          })}
          <Transformer
            ref={trRef}
            keepRatio
            enabledAnchors={['top-left', 'top-right', 'bottom-left', 'bottom-right']}
            rotationSnaps={[0, 90, 180, 270]}
            anchorSize={12}
            borderStroke="#7c4dff"
            anchorStroke="#7c4dff"
            boundBoxFunc={(oldBox, newBox) => (Math.abs(newBox.width) < 20 ? oldBox : newBox)}
          />
        </Layer>
      </Stage>
    </div>
  )
})

function GarmentNode({ item, garment, W, H, onSelect, onChange, onLoaded }: {
  item: PlacedItem
  garment: Garment
  W: number
  H: number
  onSelect: () => void
  onChange: (item: PlacedItem) => void
  onLoaded: () => void
}) {
  const url = useObjectUrl(garment.image)
  const [img] = useImage(url ?? '')
  // Avisar cuando la imagen está lista para que el transformador pueda engancharse.
  useEffect(() => { if (img) onLoaded() }, [img]) // eslint-disable-line react-hooks/exhaustive-deps
  const w = item.width * W
  const h = w * (garment.height / garment.width)
  if (!img) return null
  return (
    <KImage
      id={`g-${itemKey(item)}`}
      image={img}
      x={item.x * W}
      y={item.y * H}
      width={w}
      height={h}
      offsetX={w / 2}
      offsetY={h / 2}
      scaleX={item.flipped ? -1 : 1}
      rotation={item.rotation}
      draggable
      onMouseDown={onSelect}
      onTap={onSelect}
      onDragStart={onSelect}
      onDragEnd={(e) => onChange({ ...item, x: e.target.x() / W, y: e.target.y() / H })}
      onTransformEnd={(e) => {
        const n = e.target
        const sx = Math.abs(n.scaleX())
        n.scaleX(item.flipped ? -1 : 1)
        n.scaleY(1)
        onChange({ ...item, x: n.x() / W, y: n.y() / H, width: (w * sx) / W, rotation: n.rotation() })
      }}
    />
  )
}
