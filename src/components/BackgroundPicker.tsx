import { Button, Label, Slider, Switch } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'

export function BackgroundPicker() {
  const bgSettings = useSlicerStore((s) => s.bgSettings)
  const setBgSettings = useSlicerStore((s) => s.setBgSettings)

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">背景剔除</span>
        <Switch
          isSelected={bgSettings.enabled}
          onChange={(v) => setBgSettings({ enabled: v })}
        >
          <Switch.Control><Switch.Thumb /></Switch.Control>
        </Switch>
      </div>

      {bgSettings.enabled && (
        <>
          <div className="flex gap-2">
            <Button
              className="flex-1"
              variant={bgSettings.mode === 'auto' ? 'solid' : 'ghost'}
              color={bgSettings.mode === 'auto' ? 'primary' : 'default'}
              onPress={() => setBgSettings({ mode: 'auto' })}
            >
              自动识别
            </Button>
            <Button
              className="flex-1"
              variant={bgSettings.mode === 'manual' ? 'solid' : 'ghost'}
              color={bgSettings.mode === 'manual' ? 'primary' : 'default'}
              onPress={() => setBgSettings({ mode: 'manual' })}
            >
              手动选色
            </Button>
          </div>

          {bgSettings.mode === 'manual' && (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted">背景色</span>
              <input
                type="color"
                value={bgSettings.color}
                onChange={(e) => setBgSettings({ color: e.target.value })}
                className="w-8 h-8 rounded cursor-pointer border border-border"
              />
              <span className="text-xs text-muted font-mono">
                {bgSettings.color}
              </span>
            </div>
          )}

          <Slider
            value={bgSettings.tolerance}
            onChange={(v) => setBgSettings({ tolerance: v as number })}
            minValue={0}
            maxValue={200}
            step={1}
          >
            <Label>容差</Label>
            <Slider.Output />
            <Slider.Track>
              <Slider.Fill />
              <Slider.Thumb />
            </Slider.Track>
          </Slider>

          <p className="text-xs text-muted">
            {bgSettings.mode === 'auto'
              ? '导出时自动采样四角像素推断背景色，将其替换为透明。'
              : '导出时将选定颜色及其容差范围内的像素替换为透明。'}
          </p>
        </>
      )}
    </div>
  )
}
