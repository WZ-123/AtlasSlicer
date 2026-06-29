import { create } from 'zustand'
import type {
  ImageInfo,
  SliceMode,
  GridSettings,
  BackgroundSettings,
  ExportSettings,
  SpriteRegion,
} from '../types'

interface SlicerState {
  image: ImageInfo | null
  mode: SliceMode
  gridSettings: GridSettings
  bgSettings: BackgroundSettings
  exportSettings: ExportSettings
  sprites: SpriteRegion[]
  zoom: number
  panX: number
  panY: number
  isProcessing: boolean
  exportProgress: number

  setImage: (image: ImageInfo | null) => void
  setMode: (mode: SliceMode) => void
  setGridSettings: (settings: Partial<GridSettings>) => void
  setBgSettings: (settings: Partial<BackgroundSettings>) => void
  setExportSettings: (settings: Partial<ExportSettings>) => void
  setSprites: (sprites: SpriteRegion[]) => void
  addSprite: (sprite: SpriteRegion) => void
  removeSprite: (id: string) => void
  updateSprite: (id: string, update: Partial<SpriteRegion>) => void
  toggleSpriteSelection: (id: string) => void
  selectAllSprites: () => void
  deselectAllSprites: () => void
  setZoom: (zoom: number) => void
  setPan: (x: number, y: number) => void
  setIsProcessing: (processing: boolean) => void
  setExportProgress: (progress: number) => void
  resetCanvas: () => void
}

export const useSlicerStore = create<SlicerState>((set) => ({
  image: null,
  mode: 'grid',
  gridSettings: {
    mode: 'rowcol',
    labelPreset: 'index',
    actionName: 'action',
    rows: 4,
    cols: 4,
    cellWidth: 64,
    cellHeight: 64,
    spacingX: 0,
    spacingY: 0,
    offsetX: 0,
    offsetY: 0,
  },
  bgSettings: {
    enabled: false,
    mode: 'auto',
    color: '#00ff00',
    tolerance: 30,
    edgeCleanup: true,
  },
  exportSettings: {
    format: 'png',
    nameMode: 'sequence',
    quality: 100,
    prefix: 'sprite',
    startIndex: 0,
    zeroPadding: 3,
    outputDir: '',
  },
  sprites: [],
  zoom: 1,
  panX: 0,
  panY: 0,
  isProcessing: false,
  exportProgress: 0,

  setImage: (image) =>
    set({
      image,
      sprites: [],
      zoom: 1,
      panX: 0,
      panY: 0,
    }),
  setMode: (mode) => set({ mode, sprites: [] }),
  setGridSettings: (settings) =>
    set((state) => ({
      gridSettings: { ...state.gridSettings, ...settings },
    })),
  setBgSettings: (settings) =>
    set((state) => ({
      bgSettings: { ...state.bgSettings, ...settings },
    })),
  setExportSettings: (settings) =>
    set((state) => ({
      exportSettings: { ...state.exportSettings, ...settings },
    })),
  setSprites: (sprites) => set({ sprites }),
  addSprite: (sprite) =>
    set((state) => ({ sprites: [...state.sprites, sprite] })),
  removeSprite: (id) =>
    set((state) => ({
      sprites: state.sprites.filter((s) => s.id !== id),
    })),
  updateSprite: (id, update) =>
    set((state) => ({
      sprites: state.sprites.map((s) =>
        s.id === id ? { ...s, ...update } : s
      ),
    })),
  toggleSpriteSelection: (id) =>
    set((state) => ({
      sprites: state.sprites.map((s) =>
        s.id === id ? { ...s, selected: !s.selected } : s
      ),
    })),
  selectAllSprites: () =>
    set((state) => ({
      sprites: state.sprites.map((s) => ({ ...s, selected: true })),
    })),
  deselectAllSprites: () =>
    set((state) => ({
      sprites: state.sprites.map((s) => ({ ...s, selected: false })),
    })),
  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(10, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  setIsProcessing: (isProcessing) => set({ isProcessing }),
  setExportProgress: (exportProgress) => set({ exportProgress }),
  resetCanvas: () => set({ zoom: 1, panX: 0, panY: 0 }),
}))
