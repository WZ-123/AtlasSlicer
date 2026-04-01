import { useSlicerStore } from './stores/slicerStore'
import { Toolbar } from './components/Toolbar'
import { ImageUploader } from './components/ImageUploader'
import { AtlasCanvas } from './components/AtlasCanvas'
import { SpritePreview } from './components/SpritePreview'
import { ExportPanel } from './components/ExportPanel'
import { BackgroundPicker } from './components/BackgroundPicker'
import { GridSettings } from './components/GridSettings'
import { AutoDetectSettings } from './components/AutoDetectSettings'

export default function App() {
  const image = useSlicerStore((s) => s.image)
  const mode = useSlicerStore((s) => s.mode)

  return (
    <div className="flex flex-col h-screen bg-background text-foreground">
      <Toolbar />
      <div className="flex flex-1 min-h-0">
        <div className="flex-1 min-w-0 relative">
          {image ? <AtlasCanvas /> : <ImageUploader />}
        </div>

        {image && (
          <div className="w-80 border-l border-border flex flex-col overflow-hidden bg-surface">
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {mode === 'grid' && <GridSettings />}
              {mode === 'auto' && <AutoDetectSettings />}
              <BackgroundPicker />
              <SpritePreview />
            </div>
            <div className="border-t border-border">
              <ExportPanel />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
