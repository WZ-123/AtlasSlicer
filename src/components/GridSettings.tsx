import { Label, Input, TextField, Separator, Switch } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'

export function GridSettings() {
  const gs = useSlicerStore((s) => s.gridSettings)
  const setGridSettings = useSlicerStore((s) => s.setGridSettings)

  const isRowCol = gs.mode === 'rowcol'

  const handleNumericChange = (key: string, value: string) => {
    const num = parseInt(value, 10)
    if (!isNaN(num) && num >= 0) {
      setGridSettings({ [key]: num })
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">网格切割设置</span>
        <Switch
          isSelected={isRowCol}
          onChange={(v) => setGridSettings({ mode: v ? 'rowcol' : 'cellsize' })}
        >
          <Switch.Control><Switch.Thumb /></Switch.Control>
          <Switch.Content>
            <span className="text-xs">{isRowCol ? '行列' : '像素'}</span>
          </Switch.Content>
        </Switch>
      </div>

      {isRowCol ? (
        <div className="grid grid-cols-2 gap-2">
          <TextField value={String(gs.rows)} onChange={(v) => handleNumericChange('rows', v)}>
            <Label>行数</Label>
            <Input type="number" min={1} />
          </TextField>
          <TextField value={String(gs.cols)} onChange={(v) => handleNumericChange('cols', v)}>
            <Label>列数</Label>
            <Input type="number" min={1} />
          </TextField>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <TextField value={String(gs.cellWidth)} onChange={(v) => handleNumericChange('cellWidth', v)}>
            <Label>单元宽度 (px)</Label>
            <Input type="number" min={1} />
          </TextField>
          <TextField value={String(gs.cellHeight)} onChange={(v) => handleNumericChange('cellHeight', v)}>
            <Label>单元高度 (px)</Label>
            <Input type="number" min={1} />
          </TextField>
        </div>
      )}

      <Separator />

      <div className="grid grid-cols-2 gap-2">
        <TextField value={String(gs.spacingX)} onChange={(v) => handleNumericChange('spacingX', v)}>
          <Label>水平间距 (px)</Label>
          <Input type="number" min={0} />
        </TextField>
        <TextField value={String(gs.spacingY)} onChange={(v) => handleNumericChange('spacingY', v)}>
          <Label>垂直间距 (px)</Label>
          <Input type="number" min={0} />
        </TextField>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <TextField value={String(gs.offsetX)} onChange={(v) => handleNumericChange('offsetX', v)}>
          <Label>X 偏移 (px)</Label>
          <Input type="number" min={0} />
        </TextField>
        <TextField value={String(gs.offsetY)} onChange={(v) => handleNumericChange('offsetY', v)}>
          <Label>Y 偏移 (px)</Label>
          <Input type="number" min={0} />
        </TextField>
      </div>
    </div>
  )
}
