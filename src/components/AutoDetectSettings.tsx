import { Button, Label, Slider } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'
import type { SpriteRegion } from '../types'

export function AutoDetectSettings() {
  const image = useSlicerStore((s) => s.image)
  const bgSettings = useSlicerStore((s) => s.bgSettings)
  const setBgSettings = useSlicerStore((s) => s.setBgSettings)
  const setSprites = useSlicerStore((s) => s.setSprites)
  const isProcessing = useSlicerStore((s) => s.isProcessing)
  const setIsProcessing = useSlicerStore((s) => s.setIsProcessing)

  const handleDetect = async () => {
    if (!image) return
    setIsProcessing(true)
    try {
      const bgColor = bgSettings.mode === 'auto' ? 'auto' : bgSettings.color
      const bboxes = await window.electronAPI.autoDetectSprites(
        image.path,
        bgColor,
        bgSettings.tolerance
      )
      const regions: SpriteRegion[] = bboxes.map((b, i) => ({
        ...b,
        selected: true,
        label: `${i}`,
      }))
      setSprites(regions)
    } catch (err) {
      console.error('Auto-detect failed:', err)
    } finally {
      setIsProcessing(false)
    }
  }

  return (
    <div className="space-y-3">
      <span className="text-sm font-semibold">自动检测设置</span>

      <Slider
        value={bgSettings.tolerance}
        onChange={(v) => setBgSettings({ tolerance: v as number })}
        minValue={1}
        maxValue={200}
        step={1}
      >
        <Label>色彩容差</Label>
        <Slider.Output />
        <Slider.Track>
          <Slider.Fill />
          <Slider.Thumb />
        </Slider.Track>
      </Slider>

      <Button
        variant="primary"
        className="w-full"
        isDisabled={isProcessing}
        onPress={handleDetect}
      >
        {isProcessing ? '检测中...' : '开始检测'}
      </Button>

      <p className="text-xs text-muted">
        自动扫描图集中的非背景连通区域，识别每个 Sprite 的边界。容差越大，背景色匹配越宽松。
      </p>
    </div>
  )
}
