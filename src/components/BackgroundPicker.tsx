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

          <div className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
            <div className="space-y-1">
              <div className="text-sm">边缘去白边</div>
              <p className="text-xs text-muted">
                清理透明边缘残留的背景色，减少白边或色边。
              </p>
            </div>
            <Switch
              isSelected={bgSettings.edgeCleanup}
              onChange={(v) => setBgSettings({ edgeCleanup: v })}
            >
              <Switch.Control><Switch.Thumb /></Switch.Control>
            </Switch>
          </div>

          <p className="text-xs text-muted">
            {bgSettings.mode === 'auto'
              ? '导出时自动采样边缘像素推断背景色，只移除与边缘连通的背景区域。'
              : '导出时按选定颜色移除与边缘连通的背景区域，尽量保留主体内部同色块。'}
          </p>
        </>
      )}
    </div>
  )
}
