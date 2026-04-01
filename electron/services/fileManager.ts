import { ipcMain, dialog, BrowserWindow, app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const IMAGE_FILTERS = [
  {
    name: 'Images',
    extensions: ['png', 'jpg', 'jpeg', 'webp', 'bmp', 'tiff', 'tif', 'gif'],
  },
]

async function readImageInfo(filePath: string) {
  const buffer = fs.readFileSync(filePath)
  const metadata = await sharp(buffer).metadata()
  const base64 = buffer.toString('base64')
  const mimeMap: Record<string, string> = {
    png: 'image/png',
    jpeg: 'image/jpeg',
    jpg: 'image/jpeg',
    webp: 'image/webp',
    bmp: 'image/bmp',
    tiff: 'image/tiff',
    tif: 'image/tiff',
    gif: 'image/gif',
  }
  const ext = path.extname(filePath).slice(1).toLowerCase()
  const mime = mimeMap[ext] || 'image/png'
  const dataUrl = `data:${mime};base64,${base64}`

  return {
    path: filePath,
    dataUrl,
    width: metadata.width || 0,
    height: metadata.height || 0,
    format: metadata.format || ext,
    size: buffer.byteLength,
  }
}

export function setupFileManager() {
  ipcMain.handle('dialog:openFile', async () => {
    const win = BrowserWindow.getFocusedWindow()
    if (!win) return null

    const result = await dialog.showOpenDialog(win, {
      title: '选择 Atlas 图集',
      filters: IMAGE_FILTERS,
      properties: ['openFile'],
    })

    if (result.canceled || result.filePaths.length === 0) return null

    const filePath = result.filePaths[0]
    try {
      return await readImageInfo(filePath)
    } catch {
      return null
    }
  })

  ipcMain.handle('file:saveDropped', async (_event, dataUrl: string, fileName: string) => {
    try {
      const match = dataUrl.match(/^data:[^;]+;base64,(.+)$/)
      if (!match) return null
      const buffer = Buffer.from(match[1], 'base64')
      const tempDir = path.join(app.getPath('temp'), 'atlas-slicer')
      if (!fs.existsSync(tempDir)) {
        fs.mkdirSync(tempDir, { recursive: true })
      }
      const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_')
      const tempPath = path.join(tempDir, `${Date.now()}_${safeName}`)
      fs.writeFileSync(tempPath, buffer)
      return await readImageInfo(tempPath)
    } catch {
      return null
    }
  })

  ipcMain.handle('dialog:selectDirectory', async () => {
    const win = BrowserWindow.getFocusedWindow()
    if (!win) return null

    const result = await dialog.showOpenDialog(win, {
      title: '选择保存目录',
      properties: ['openDirectory', 'createDirectory'],
    })

    if (result.canceled || result.filePaths.length === 0) return null
    return result.filePaths[0]
  })
}
