import { Button, Label, Input, TextField, Separator, Switch } from '@heroui/react'
import { useSlicerStore } from '../stores/slicerStore'
import type { GridLabelPreset } from '../types'

const PRESETS: { key: GridLabelPreset; label: string }[] = [
  { key: 'rpg_walk_4dir_4frame', label: '四向行走 4 帧' },
  { key: 'rpg_run_4dir_4frame', label: '四向奔跑 4 帧' },
  { key: 'rpg_action_4dir_4frame', label: '通用四向动作' },
  { key: 'rpg_action_1dir_4frame', label: '通用单行动作' },
]

export function GridSettings() {
  const gs = useSlicerStore((s) => s.gridSettings)
  const setGridSettings = useSlicerStore((s) => s.setGridSettings)
  const setExportSettings = useSlicerStore((s) => s.setExportSettings)

  const isRowCol = gs.mode === 'rowcol'

  const handleNumericChange = (key: string, value: string) => {
    const num = parseInt(value, 10)
    if (!isNaN(num) && num >= 0) {
      setGridSettings({ [key]: num })
    }
  }

  const applyPreset = (labelPreset: GridLabelPreset) => {
    const isSingleDirectionAction = labelPreset === 'rpg_action_1dir_4frame'
    setGridSettings({
      mode: 'rowcol',
      labelPreset,
      rows: isSingleDirectionAction ? 1 : 4,
      cols: 4,
      spacingX: 0,
      spacingY: 0,
      offsetX: 0,
      offsetY: 0,
    })
    setExportSettings({
      nameMode: 'label',
      prefix: '',
    })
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

      <div className="grid grid-cols-2 gap-2">
        {PRESETS.map((preset) => (
          <Button
            key={preset.key}
            variant={gs.labelPreset === preset.key ? 'primary' : 'ghost'}
            size="sm"
            onPress={() => applyPreset(preset.key)}
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {(gs.labelPreset === 'rpg_action_4dir_4frame' ||
        gs.labelPreset === 'rpg_action_1dir_4frame') && (
        <TextField
          value={gs.actionName}
          onChange={(v) => setGridSettings({ actionName: v })}
        >
          <Label>动作名</Label>
          <Input placeholder="harvest / farm / knockdown" />
        </TextField>
      )}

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
