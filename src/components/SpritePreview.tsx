import { useEffect, useRef } from 'react'
import { Button, Checkbox } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'
import type { SpriteRegion } from '../types'

function SpriteThumbnail({ sprite }: { sprite: SpriteRegion }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const image = useSlicerStore((s) => s.image)
  const toggleSpriteSelection = useSlicerStore((s) => s.toggleSpriteSelection)
  const removeSprite = useSlicerStore((s) => s.removeSprite)
  const mode = useSlicerStore((s) => s.mode)

  useEffect(() => {
    if (!image || !canvasRef.current) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const img = new Image()
    img.onload = () => {
      const size = 56
      canvas.width = size
      canvas.height = size

      const scale = Math.min(size / sprite.width, size / sprite.height)
      const dw = sprite.width * scale
      const dh = sprite.height * scale
      const dx = (size - dw) / 2
      const dy = (size - dh) / 2

      ctx.clearRect(0, 0, size, size)
      ctx.drawImage(
        img,
        sprite.x, sprite.y, sprite.width, sprite.height,
        dx, dy, dw, dh
      )
    }
    img.src = image.dataUrl
  }, [image, sprite])

  return (
    <div
      className={`flex items-center gap-2 p-1.5 rounded-lg cursor-pointer transition-colors ${
        sprite.selected ? 'bg-accent/10' : 'hover:bg-surface-secondary'
      }`}
      onClick={() => toggleSpriteSelection(sprite.id)}
    >
      <Checkbox
        isSelected={sprite.selected}
        onChange={() => toggleSpriteSelection(sprite.id)}
      >
        <Checkbox.Control><Checkbox.Indicator /></Checkbox.Control>
      </Checkbox>
      <canvas
        ref={canvasRef}
        className="w-14 h-14 rounded border border-border checkerboard shrink-0"
      />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-medium truncate">#{sprite.label}</p>
        <p className="text-xs text-muted">
          {sprite.width} x {sprite.height}
        </p>
        <p className="text-xs text-muted/70">
          ({sprite.x}, {sprite.y})
        </p>
      </div>
      {mode === 'manual' && (
        <Button
          size="sm"
          isIconOnly
          variant="ghost"
          className="text-danger"
          onPress={() => removeSprite(sprite.id)}
        >
          ✕
        </Button>
      )}
    </div>
  )
}

export function SpritePreview() {
  const sprites = useSlicerStore((s) => s.sprites)
  const selectAllSprites = useSlicerStore((s) => s.selectAllSprites)
  const deselectAllSprites = useSlicerStore((s) => s.deselectAllSprites)

  const selectedCount = sprites.filter((s) => s.selected).length

  if (sprites.length === 0) {
    return (
      <div className="text-center py-6 text-sm text-muted">
        暂无切片
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">
          切片列表 ({selectedCount}/{sprites.length})
        </span>
        <div className="flex gap-1">
          <Button size="sm" variant="ghost" onPress={selectAllSprites}>
            全选
          </Button>
          <Button size="sm" variant="ghost" onPress={deselectAllSprites}>
            取消
          </Button>
        </div>
      </div>
      <div className="space-y-1 max-h-60 overflow-y-auto">
        {sprites.map((sprite) => (
          <SpriteThumbnail key={sprite.id} sprite={sprite} />
        ))}
      </div>
    </div>
  )
}
