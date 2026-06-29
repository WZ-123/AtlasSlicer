import { useEffect } from 'react'
import { Button, Input, Label, ListBox, Select, Slider, TextField, ProgressBar } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'
import type { ExportFormat, ExportParams } from '../types'

const FORMAT_OPTIONS: { key: ExportFormat; label: string }[] = [
  { key: 'png', label: 'PNG (透明)' },
  { key: 'jpeg', label: 'JPEG' },
  { key: 'webp', label: 'WebP' },
]

export function ExportPanel() {
  const image = useSlicerStore((s) => s.image)
  const sprites = useSlicerStore((s) => s.sprites)
  const bgSettings = useSlicerStore((s) => s.bgSettings)
  const exportSettings = useSlicerStore((s) => s.exportSettings)
  const setExportSettings = useSlicerStore((s) => s.setExportSettings)
  const exportProgress = useSlicerStore((s) => s.exportProgress)
  const setExportProgress = useSlicerStore((s) => s.setExportProgress)
  const isProcessing = useSlicerStore((s) => s.isProcessing)
  const setIsProcessing = useSlicerStore((s) => s.setIsProcessing)

  const selectedSprites = sprites.filter((s) => s.selected)

  useEffect(() => {
    const unsub = window.electronAPI.onExportProgress((progress) => {
      setExportProgress(progress)
    })
    return unsub
  }, [setExportProgress])

  const handleSelectDir = async () => {
    const dir = await window.electronAPI.selectDirectory()
    if (dir) setExportSettings({ outputDir: dir })
  }

  const handleExport = async () => {
    if (!image || selectedSprites.length === 0 || !exportSettings.outputDir) return

    setIsProcessing(true)
    setExportProgress(0)

    try {
      const params: ExportParams = {
        imagePath: image.path,
        regions: selectedSprites.map(({ id, x, y, width, height, label }) => ({
          id, x, y, width, height, label,
        })),
        format: exportSettings.format,
        nameMode: exportSettings.nameMode,
        quality: exportSettings.quality,
        prefix: exportSettings.prefix,
        startIndex: exportSettings.startIndex,
        zeroPadding: exportSettings.zeroPadding,
        outputDir: exportSettings.outputDir,
        bgRemoval: {
          enabled: bgSettings.enabled,
          color: bgSettings.mode === 'auto' ? 'auto' : bgSettings.color,
          tolerance: bgSettings.tolerance,
          edgeCleanup: bgSettings.edgeCleanup,
        },
      }

      const result = await window.electronAPI.exportSprites(params)
      if (result.success) {
        alert(`导出成功！共 ${result.count} 个文件`)
      } else {
        alert(
          `导出完成，${result.count} 个成功，${result.errors.length} 个失败\n\n失败详情：\n${result.errors.join('\n')}`
        )
      }
    } catch (err) {
      alert(`导出失败: ${err instanceof Error ? err.message : String(err)}`)
    } finally {
      setIsProcessing(false)
      setExportProgress(0)
    }
  }

  const showQuality = exportSettings.format === 'jpeg' || exportSettings.format === 'webp'

  return (
    <div className="p-3 space-y-3">
      <span className="text-sm font-semibold">导出设置</span>

      <div className="grid grid-cols-2 gap-2">
        <Select
          selectedKey={exportSettings.format}
          onSelectionChange={(key) => {
            if (key) setExportSettings({ format: key as ExportFormat })
          }}
        >
          <Label>格式</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              {FORMAT_OPTIONS.map((opt) => (
                <ListBox.Item key={opt.key} id={opt.key} textValue={opt.label}>
                  {opt.label}
                </ListBox.Item>
              ))}
            </ListBox>
          </Select.Popover>
        </Select>

        <Select
          selectedKey={exportSettings.nameMode}
          onSelectionChange={(key) => {
            if (key) setExportSettings({ nameMode: key as 'sequence' | 'label' })
          }}
        >
          <Label>命名</Label>
          <Select.Trigger>
            <Select.Value />
            <Select.Indicator />
          </Select.Trigger>
          <Select.Popover>
            <ListBox>
              <ListBox.Item key="sequence" id="sequence" textValue="序号">
                序号
              </ListBox.Item>
              <ListBox.Item key="label" id="label" textValue="切片标签">
                切片标签
              </ListBox.Item>
            </ListBox>
          </Select.Popover>
        </Select>
      </div>

      <div className="grid grid-cols-2 gap-2">

        <TextField
          value={String(exportSettings.zeroPadding)}
          onChange={(v) => {
            const n = parseInt(v, 10)
            if (!isNaN(n) && n >= 1 && n <= 6) setExportSettings({ zeroPadding: n })
          }}
        >
          <Label>补零位数</Label>
          <Input type="number" min={1} max={6} />
        </TextField>
        <TextField
          value={exportSettings.prefix}
          onChange={(v) => setExportSettings({ prefix: v })}
        >
          <Label>文件名前缀</Label>
          <Input />
        </TextField>

        <TextField
          value={String(exportSettings.startIndex)}
          onChange={(v) => {
            const n = parseInt(v, 10)
            if (!isNaN(n) && n >= 0) setExportSettings({ startIndex: n })
          }}
        >
          <Label>起始序号</Label>
          <Input type="number" min={0} />
        </TextField>
      </div>

      {showQuality && (
        <Slider
          value={exportSettings.quality}
          onChange={(v) => setExportSettings({ quality: v as number })}
          minValue={1}
          maxValue={100}
          step={1}
        >
          <Label>质量</Label>
          <Slider.Output />
          <Slider.Track>
            <Slider.Fill />
            <Slider.Thumb />
          </Slider.Track>
        </Slider>
      )}

      <div className="flex gap-2 items-end">
        <TextField
          value={exportSettings.outputDir}
          isReadOnly
          className="flex-1"
        >
          <Label>保存路径</Label>
          <Input placeholder="请选择保存目录..." />
        </TextField>
        <Button variant="ghost" onPress={handleSelectDir}>
          浏览
        </Button>
      </div>

      {isProcessing && exportProgress > 0 && (
        <ProgressBar value={exportProgress} minValue={0} maxValue={100}>
          <ProgressBar.Track>
            <ProgressBar.Fill />
          </ProgressBar.Track>
        </ProgressBar>
      )}

      <Button
        variant="primary"
        className="w-full"
        isDisabled={isProcessing || selectedSprites.length === 0 || !exportSettings.outputDir}
        onPress={handleExport}
      >
        {isProcessing ? '导出中...' : `导出 ${selectedSprites.length} 个切片`}
      </Button>
    </div>
  )
}
