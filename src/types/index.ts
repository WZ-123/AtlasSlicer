export interface ImageInfo {
  path: string
  dataUrl: string
  width: number
  height: number
  format: string
  size: number
}

export interface BoundingBox {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export interface SpriteRegion extends BoundingBox {
  selected: boolean
  label: string
}

export type SliceMode = 'grid' | 'auto' | 'manual'

export type ExportFormat = 'png' | 'jpeg' | 'webp'

export type GridLabelPreset =
  | 'index'
  | 'rpg_walk_4dir_4frame'
  | 'rpg_run_4dir_4frame'
  | 'rpg_action_4dir_4frame'
  | 'rpg_action_1dir_4frame'

export type ExportNameMode = 'sequence' | 'label'

export interface GridSettings {
  mode: 'rowcol' | 'cellsize'
  labelPreset: GridLabelPreset
  actionName: string
  rows: number
  cols: number
  cellWidth: number
  cellHeight: number
  spacingX: number
  spacingY: number
  offsetX: number
  offsetY: number
}

export interface BackgroundSettings {
  enabled: boolean
  mode: 'auto' | 'manual'
  color: string
  tolerance: number
  edgeCleanup: boolean
}

export interface ExportSettings {
  format: ExportFormat
  nameMode: ExportNameMode
  quality: number
  prefix: string
  startIndex: number
  zeroPadding: number
  outputDir: string
}

export interface ExportParams {
  imagePath: string
  regions: BoundingBox[]
  format: ExportFormat
  nameMode: ExportNameMode
  quality: number
  prefix: string
  startIndex: number
  zeroPadding: number
  outputDir: string
  bgRemoval: {
    enabled: boolean
    color: string
    tolerance: number
    edgeCleanup: boolean
  }
}

export interface ExportResult {
  success: boolean
  count: number
  errors: string[]
}

export interface ElectronAPI {
  openFile: () => Promise<ImageInfo | null>
  saveDroppedFile: (dataUrl: string, fileName: string) => Promise<ImageInfo | null>
  selectDirectory: () => Promise<string | null>
  autoDetectSprites: (
    imagePath: string,
    bgColor: string,
    tolerance: number
  ) => Promise<BoundingBox[]>
  exportSprites: (params: ExportParams) => Promise<ExportResult>
  onExportProgress: (callback: (progress: number) => void) => () => void
}

declare global {
  interface Window {
    electronAPI: ElectronAPI
  }
}
