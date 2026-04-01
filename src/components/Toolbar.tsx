import { useState, useEffect, useCallback } from 'react'
import { Button, ButtonGroup, Chip } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'
import type { SliceMode } from '../types'

const MODES: { key: SliceMode; label: string; shortcut: string }[] = [
  { key: 'grid', label: '网格切割', shortcut: '1' },
  { key: 'auto', label: '自动检测', shortcut: '2' },
  { key: 'manual', label: '手动框选', shortcut: '3' },
]

export function Toolbar() {
  const image = useSlicerStore((s) => s.image)
  const mode = useSlicerStore((s) => s.mode)
  const setMode = useSlicerStore((s) => s.setMode)
  const setImage = useSlicerStore((s) => s.setImage)
  const sprites = useSlicerStore((s) => s.sprites)
  const zoom = useSlicerStore((s) => s.zoom)
  const resetCanvas = useSlicerStore((s) => s.resetCanvas)

  const [isDark, setIsDark] = useState(false)

  useEffect(() => {
    document.body.classList.toggle('dark', isDark)
    document.body.classList.toggle('light', !isDark)
  }, [isDark])

  const handleOpen = useCallback(async () => {
    const info = await window.electronAPI.openFile()
    if (info) setImage(info)
  }, [setImage])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return

      if ((e.ctrlKey || e.metaKey) && e.key === 'o') {
        e.preventDefault()
        handleOpen()
      }
      if (image) {
        if (e.key === '1') setMode('grid')
        if (e.key === '2') setMode('auto')
        if (e.key === '3') setMode('manual')
        if (e.key === '0') resetCanvas()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [image, handleOpen, setMode, resetCanvas])

  return (
    <div className="h-12 flex items-center gap-3 px-4 border-b border-border bg-surface shrink-0">
      <span className="font-bold text-lg mr-2 select-none">Atlas Slicer</span>

      <Button variant="outline" onPress={handleOpen}>
        {image ? '更换图片' : '打开图片'}
      </Button>

      {image && (
        <>
          <div className="w-px h-6 bg-border" />
          <ButtonGroup>
            {MODES.map((m) => (
              <Button
                key={m.key}
                variant={mode === m.key ? 'primary' : 'outline'}
                onPress={() => setMode(m.key)}
              >
                {m.label}
              </Button>
            ))}
          </ButtonGroup>

          <div className="w-px h-6 bg-border" />

          <Button variant="outline" onPress={resetCanvas}>
            重置视图
          </Button>

          <span className="text-xs text-muted select-none">
            {Math.round(zoom * 100)}%
          </span>

          {sprites.length > 0 && (
            <Chip>
              <Chip.Label>{sprites.length} 个切片</Chip.Label>
            </Chip>
          )}

          <div className="flex-1" />

          <span className="text-xs text-muted select-none">
            {image.width} x {image.height} | {image.format.toUpperCase()} |{' '}
            {(image.size / 1024).toFixed(1)} KB
          </span>
        </>
      )}

      <Button
        isIconOnly
        variant="ghost"
        onPress={() => setIsDark((v) => !v)}
        aria-label="切换主题"
      >
        {isDark ? '☀' : '🌙'}
      </Button>
    </div>
  )
}
