import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  openFile: () => ipcRenderer.invoke('dialog:openFile'),

  saveDroppedFile: (dataUrl: string, fileName: string) =>
    ipcRenderer.invoke('file:saveDropped', dataUrl, fileName),

  selectDirectory: () => ipcRenderer.invoke('dialog:selectDirectory'),

  autoDetectSprites: (imagePath: string, bgColor: string, tolerance: number) =>
    ipcRenderer.invoke('image:autoDetect', imagePath, bgColor, tolerance),

  exportSprites: (params: unknown) =>
    ipcRenderer.invoke('image:export', params),

  onExportProgress: (callback: (progress: number) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: number) =>
      callback(progress)
    ipcRenderer.on('export:progress', handler)
    return () => ipcRenderer.removeListener('export:progress', handler)
  },
})
