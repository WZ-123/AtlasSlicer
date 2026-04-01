import { useCallback, useState } from 'react'
import { Button } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'

const VALID_EXTS = ['.png', '.jpg', '.jpeg', '.webp', '.bmp', '.tiff', '.tif', '.gif']

export function ImageUploader() {
  const setImage = useSlicerStore((s) => s.setImage)
  const [isDragging, setIsDragging] = useState(false)

  const handleOpen = async () => {
    const info = await window.electronAPI.openFile()
    if (info) setImage(info)
  }

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      setIsDragging(false)
      const file = e.dataTransfer.files[0]
      if (!file) return

      const ext = file.name.substring(file.name.lastIndexOf('.')).toLowerCase()
      if (!VALID_EXTS.includes(ext)) return

      const reader = new FileReader()
      reader.onload = async () => {
        const dataUrl = reader.result as string
        const info = await window.electronAPI.saveDroppedFile(dataUrl, file.name)
        if (info) setImage(info)
      }
      reader.readAsDataURL(file)
    },
    [setImage]
  )

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback(() => {
    setIsDragging(false)
  }, [])

  return (
    <div
      className={`flex flex-col items-center justify-center h-full transition-colors ${
        isDragging
          ? 'bg-accent/10 border-accent'
          : 'bg-background border-border'
      }`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
    >
      <div
        className={`flex flex-col items-center gap-6 p-16 border-2 border-dashed rounded-xl transition-colors ${
          isDragging ? 'border-accent' : 'border-border'
        }`}
      >
        <div className="text-6xl opacity-30 select-none">🖼</div>
        <div className="text-center space-y-2">
          <p className="text-lg font-medium">拖拽 Atlas 图集到此处</p>
          <p className="text-sm text-muted">
            支持 PNG、JPEG、WebP、BMP、TIFF、GIF 格式
          </p>
        </div>
        <Button variant="primary" size="lg" onPress={handleOpen}>
          选择图片文件
        </Button>
      </div>
    </div>
  )
}
