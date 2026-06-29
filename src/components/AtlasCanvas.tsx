import { useRef, useEffect, useCallback, useState } from 'react'
import { useSlicerStore } from '../stores/slicerStore'
import type { SpriteRegion } from '../types'

const RPG_4DIR_ROW_LABELS = ['down', 'left', 'right', 'up']

function normalizeActionName(actionName: string) {
  return actionName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '') || 'action'
}

function getGridLabel(
  labelPreset: string,
  actionName: string,
  row: number,
  col: number,
  index: number
) {
  if (labelPreset === 'rpg_walk_4dir_4frame' || labelPreset === 'rpg_run_4dir_4frame') {
    const action = labelPreset === 'rpg_walk_4dir_4frame' ? 'walk' : 'run'
    const direction = RPG_4DIR_ROW_LABELS[row] ?? `row${row + 1}`
    return `${action}_${direction}_${String(col + 1).padStart(2, '0')}`
  }
  if (labelPreset === 'rpg_action_4dir_4frame') {
    const direction = RPG_4DIR_ROW_LABELS[row] ?? `row${row + 1}`
    return `${normalizeActionName(actionName)}_${direction}_${String(col + 1).padStart(2, '0')}`
  }
  if (labelPreset === 'rpg_action_1dir_4frame') {
    return `${normalizeActionName(actionName)}_${String(col + 1).padStart(2, '0')}`
  }
  return `${index}`
}

export function AtlasCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement | null>(null)
  const animFrameRef = useRef<number>(0)

  const image = useSlicerStore((s) => s.image)
  const mode = useSlicerStore((s) => s.mode)
  const gridSettings = useSlicerStore((s) => s.gridSettings)
  const sprites = useSlicerStore((s) => s.sprites)
  const zoom = useSlicerStore((s) => s.zoom)
  const panX = useSlicerStore((s) => s.panX)
  const panY = useSlicerStore((s) => s.panY)
  const setZoom = useSlicerStore((s) => s.setZoom)
  const setPan = useSlicerStore((s) => s.setPan)
  const addSprite = useSlicerStore((s) => s.addSprite)
  const setSprites = useSlicerStore((s) => s.setSprites)
  const updateSprite = useSlicerStore((s) => s.updateSprite)

  const [isPanning, setIsPanning] = useState(false)
  const [isDrawing, setIsDrawing] = useState(false)
  const [drawStart, setDrawStart] = useState({ x: 0, y: 0 })
  const [drawCurrent, setDrawCurrent] = useState({ x: 0, y: 0 })
  const [dragSpriteId, setDragSpriteId] = useState<string | null>(null)
  const [resizeHandle, setResizeHandle] = useState<string | null>(null)
  const lastMouseRef = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (!image) return
    const img = new Image()
    img.onload = () => {
      imageRef.current = img
      render()
    }
    img.src = image.dataUrl
  }, [image?.dataUrl])

  const screenToImage = useCallback(
    (sx: number, sy: number) => {
      const canvas = canvasRef.current
      if (!canvas) return { x: 0, y: 0 }
      const rect = canvas.getBoundingClientRect()
      const cx = sx - rect.left
      const cy = sy - rect.top
      return {
        x: (cx - panX) / zoom,
        y: (cy - panY) / zoom,
      }
    },
    [zoom, panX, panY]
  )

  const render = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    const img = imageRef.current
    if (!canvas || !ctx || !img) return

    const container = containerRef.current
    if (container) {
      canvas.width = container.clientWidth
      canvas.height = container.clientHeight
    }

    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate(panX, panY)
    ctx.scale(zoom, zoom)

    ctx.imageSmoothingEnabled = zoom < 2
    ctx.drawImage(img, 0, 0)

    if (mode === 'grid' && image) {
      drawGrid(ctx, image.width, image.height)
    }

    drawSprites(ctx)

    if (isDrawing && mode === 'manual') {
      const x = Math.min(drawStart.x, drawCurrent.x)
      const y = Math.min(drawStart.y, drawCurrent.y)
      const w = Math.abs(drawCurrent.x - drawStart.x)
      const h = Math.abs(drawCurrent.y - drawStart.y)
      ctx.strokeStyle = '#22d3ee'
      ctx.lineWidth = 2 / zoom
      ctx.setLineDash([6 / zoom, 4 / zoom])
      ctx.strokeRect(x, y, w, h)
      ctx.setLineDash([])
      ctx.fillStyle = 'rgba(34, 211, 238, 0.1)'
      ctx.fillRect(x, y, w, h)
    }

    ctx.restore()
  }, [zoom, panX, panY, mode, gridSettings, sprites, image, isDrawing, drawStart, drawCurrent])

  const drawGrid = useCallback(
    (ctx: CanvasRenderingContext2D, imgW: number, imgH: number) => {
      const gs = gridSettings
      let cellW: number, cellH: number
      if (gs.mode === 'rowcol') {
        cellW = (imgW - gs.offsetX - gs.spacingX * (gs.cols - 1)) / gs.cols
        cellH = (imgH - gs.offsetY - gs.spacingY * (gs.rows - 1)) / gs.rows
      } else {
        cellW = gs.cellWidth
        cellH = gs.cellHeight
      }

      ctx.strokeStyle = 'rgba(255, 100, 100, 0.8)'
      ctx.lineWidth = 1 / zoom

      for (let row = 0; row < (gs.mode === 'rowcol' ? gs.rows : Math.ceil((imgH - gs.offsetY) / (cellH + gs.spacingY))); row++) {
        for (let col = 0; col < (gs.mode === 'rowcol' ? gs.cols : Math.ceil((imgW - gs.offsetX) / (cellW + gs.spacingX))); col++) {
          const x = gs.offsetX + col * (cellW + gs.spacingX)
          const y = gs.offsetY + row * (cellH + gs.spacingY)
          if (x + cellW > imgW || y + cellH > imgH) continue
          ctx.strokeRect(x, y, cellW, cellH)
        }
      }

      ctx.fillStyle = 'rgba(255, 100, 100, 0.05)'
      for (let row = 0; row < (gs.mode === 'rowcol' ? gs.rows : Math.ceil((imgH - gs.offsetY) / (cellH + gs.spacingY))); row++) {
        for (let col = 0; col < (gs.mode === 'rowcol' ? gs.cols : Math.ceil((imgW - gs.offsetX) / (cellW + gs.spacingX))); col++) {
          const x = gs.offsetX + col * (cellW + gs.spacingX)
          const y = gs.offsetY + row * (cellH + gs.spacingY)
          if (x + cellW > imgW || y + cellH > imgH) continue
          ctx.fillRect(x, y, cellW, cellH)
        }
      }
    },
    [gridSettings, zoom]
  )

  const drawSprites = useCallback(
    (ctx: CanvasRenderingContext2D) => {
      for (const sprite of sprites) {
        ctx.strokeStyle = sprite.selected ? '#22c55e' : '#3b82f6'
        ctx.lineWidth = 2 / zoom
        ctx.strokeRect(sprite.x, sprite.y, sprite.width, sprite.height)
        ctx.fillStyle = sprite.selected
          ? 'rgba(34, 197, 94, 0.1)'
          : 'rgba(59, 130, 246, 0.08)'
        ctx.fillRect(sprite.x, sprite.y, sprite.width, sprite.height)

        ctx.fillStyle = sprite.selected ? '#22c55e' : '#3b82f6'
        const fontSize = Math.max(10, 12 / zoom)
        ctx.font = `${fontSize}px sans-serif`
        ctx.fillText(sprite.label, sprite.x + 3 / zoom, sprite.y + fontSize + 2 / zoom)

        if (mode === 'manual') {
          const hs = 6 / zoom
          const handles = [
            { x: sprite.x - hs / 2, y: sprite.y - hs / 2 },
            { x: sprite.x + sprite.width - hs / 2, y: sprite.y - hs / 2 },
            { x: sprite.x - hs / 2, y: sprite.y + sprite.height - hs / 2 },
            { x: sprite.x + sprite.width - hs / 2, y: sprite.y + sprite.height - hs / 2 },
          ]
          ctx.fillStyle = '#ffffff'
          ctx.strokeStyle = '#3b82f6'
          ctx.lineWidth = 1 / zoom
          for (const h of handles) {
            ctx.fillRect(h.x, h.y, hs, hs)
            ctx.strokeRect(h.x, h.y, hs, hs)
          }
        }
      }
    },
    [sprites, zoom, mode]
  )

  useEffect(() => {
    animFrameRef.current = requestAnimationFrame(render)
    return () => cancelAnimationFrame(animFrameRef.current)
  }, [render])

  useEffect(() => {
    if (mode !== 'grid' || !image) return
    const gs = gridSettings
    let cellW: number, cellH: number
    let rows: number, cols: number

    if (gs.mode === 'rowcol') {
      cellW = (image.width - gs.offsetX - gs.spacingX * (gs.cols - 1)) / gs.cols
      cellH = (image.height - gs.offsetY - gs.spacingY * (gs.rows - 1)) / gs.rows
      rows = gs.rows
      cols = gs.cols
    } else {
      cellW = gs.cellWidth
      cellH = gs.cellHeight
      cols = Math.floor((image.width - gs.offsetX + gs.spacingX) / (cellW + gs.spacingX))
      rows = Math.floor((image.height - gs.offsetY + gs.spacingY) / (cellH + gs.spacingY))
    }

    if (cellW <= 0 || cellH <= 0 || rows <= 0 || cols <= 0) {
      setSprites([])
      return
    }

    const newSprites: SpriteRegion[] = []
    let idx = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = gs.offsetX + c * (cellW + gs.spacingX)
        const y = gs.offsetY + r * (cellH + gs.spacingY)
        if (x + cellW > image.width || y + cellH > image.height) continue
        newSprites.push({
          id: `grid_${idx}`,
          x: Math.round(x),
          y: Math.round(y),
          width: Math.round(cellW),
          height: Math.round(cellH),
          selected: true,
          label: getGridLabel(gs.labelPreset, gs.actionName, r, c, idx),
        })
        idx++
      }
    }
    setSprites(newSprites)
  }, [mode, gridSettings, image])

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault()
      const delta = e.deltaY > 0 ? 0.9 : 1.1
      const canvas = canvasRef.current
      if (!canvas) return
      const rect = canvas.getBoundingClientRect()
      const mx = e.clientX - rect.left
      const my = e.clientY - rect.top

      const newZoom = Math.max(0.1, Math.min(10, zoom * delta))
      const scale = newZoom / zoom
      const newPanX = mx - (mx - panX) * scale
      const newPanY = my - (my - panY) * scale

      setZoom(newZoom)
      setPan(newPanX, newPanY)
    },
    [zoom, panX, panY, setZoom, setPan]
  )

  const hitTestSprite = useCallback(
    (imgX: number, imgY: number): { spriteId: string | null; handle: string | null } => {
      const hs = 8 / zoom
      for (let i = sprites.length - 1; i >= 0; i--) {
        const s = sprites[i]
        const handles: Record<string, { x: number; y: number }> = {
          tl: { x: s.x, y: s.y },
          tr: { x: s.x + s.width, y: s.y },
          bl: { x: s.x, y: s.y + s.height },
          br: { x: s.x + s.width, y: s.y + s.height },
        }
        for (const [key, h] of Object.entries(handles)) {
          if (Math.abs(imgX - h.x) < hs && Math.abs(imgY - h.y) < hs) {
            return { spriteId: s.id, handle: key }
          }
        }
        if (imgX >= s.x && imgX <= s.x + s.width && imgY >= s.y && imgY <= s.y + s.height) {
          return { spriteId: s.id, handle: null }
        }
      }
      return { spriteId: null, handle: null }
    },
    [sprites, zoom]
  )

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      const { x: imgX, y: imgY } = screenToImage(e.clientX, e.clientY)
      lastMouseRef.current = { x: e.clientX, y: e.clientY }

      if (e.button === 1 || (e.button === 0 && e.altKey)) {
        setIsPanning(true)
        return
      }

      if (mode === 'manual' && e.button === 0) {
        const hit = hitTestSprite(imgX, imgY)
        if (hit.handle) {
          setDragSpriteId(hit.spriteId)
          setResizeHandle(hit.handle)
          return
        }
        if (hit.spriteId) {
          setDragSpriteId(hit.spriteId)
          setResizeHandle(null)
          return
        }
        setIsDrawing(true)
        setDrawStart({ x: imgX, y: imgY })
        setDrawCurrent({ x: imgX, y: imgY })
      }
    },
    [mode, screenToImage, hitTestSprite]
  )

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning) {
        const dx = e.clientX - lastMouseRef.current.x
        const dy = e.clientY - lastMouseRef.current.y
        lastMouseRef.current = { x: e.clientX, y: e.clientY }
        setPan(panX + dx, panY + dy)
        return
      }

      const { x: imgX, y: imgY } = screenToImage(e.clientX, e.clientY)

      if (isDrawing) {
        setDrawCurrent({ x: imgX, y: imgY })
        return
      }

      if (dragSpriteId) {
        const sprite = sprites.find((s) => s.id === dragSpriteId)
        if (!sprite) return

        const dx = (e.clientX - lastMouseRef.current.x) / zoom
        const dy = (e.clientY - lastMouseRef.current.y) / zoom
        lastMouseRef.current = { x: e.clientX, y: e.clientY }

        if (resizeHandle) {
          let { x, y, width, height } = sprite
          if (resizeHandle.includes('r')) {
            width += dx
          }
          if (resizeHandle.includes('l')) {
            x += dx
            width -= dx
          }
          if (resizeHandle.includes('b')) {
            height += dy
          }
          if (resizeHandle.includes('t')) {
            y += dy
            height -= dy
          }
          if (width > 2 && height > 2) {
            updateSprite(dragSpriteId, { x, y, width, height })
          }
        } else {
          updateSprite(dragSpriteId, {
            x: sprite.x + dx,
            y: sprite.y + dy,
          })
        }
        return
      }
    },
    [isPanning, isDrawing, panX, panY, zoom, dragSpriteId, resizeHandle, sprites, screenToImage, setPan, updateSprite]
  )

  const handleMouseUp = useCallback(
    (e: React.MouseEvent) => {
      if (isPanning) {
        setIsPanning(false)
        return
      }

      if (isDrawing) {
        setIsDrawing(false)
        const { x: imgX, y: imgY } = screenToImage(e.clientX, e.clientY)
        const x = Math.min(drawStart.x, imgX)
        const y = Math.min(drawStart.y, imgY)
        const w = Math.abs(imgX - drawStart.x)
        const h = Math.abs(imgY - drawStart.y)
        if (w > 2 && h > 2) {
          addSprite({
            id: `manual_${Date.now()}`,
            x: Math.round(x),
            y: Math.round(y),
            width: Math.round(w),
            height: Math.round(h),
            selected: true,
            label: `${sprites.length}`,
          })
        }
        return
      }

      if (dragSpriteId) {
        setDragSpriteId(null)
        setResizeHandle(null)
      }
    },
    [isPanning, isDrawing, dragSpriteId, drawStart, screenToImage, addSprite, sprites.length]
  )

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const observer = new ResizeObserver(() => render())
    observer.observe(container)
    return () => observer.disconnect()
  }, [render])

  const cursorStyle =
    mode === 'manual'
      ? isPanning
        ? 'grabbing'
        : 'crosshair'
      : isPanning
        ? 'grabbing'
        : 'grab'

  return (
    <div ref={containerRef} className="w-full h-full overflow-hidden checkerboard">
      <canvas
        ref={canvasRef}
        className="w-full h-full"
        style={{ cursor: cursorStyle }}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          setIsPanning(false)
          setDragSpriteId(null)
        }}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  )
}
