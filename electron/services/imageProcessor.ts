import { ipcMain, BrowserWindow } from 'electron'
import path from 'node:path'
import sharp from 'sharp'

interface ExportRegion {
  id: string
  x: number
  y: number
  width: number
  height: number
}

interface ExportParams {
  imagePath: string
  regions: ExportRegion[]
  format: 'png' | 'jpeg' | 'webp' | 'bmp'
  quality: number
  prefix: string
  startIndex: number
  zeroPadding: number
  outputDir: string
  bgRemoval: {
    enabled: boolean
    color: string
    tolerance: number
  }
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ]
}

async function removeBackground(
  buffer: Buffer,
  bgColor: string,
  tolerance: number
): Promise<Buffer> {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const pixels = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  const channels = info.channels

  let bgR: number, bgG: number, bgB: number
  if (bgColor === 'auto') {
    const corners = [
      0,
      (info.width - 1) * channels,
      (info.height - 1) * info.width * channels,
      ((info.height - 1) * info.width + (info.width - 1)) * channels,
    ]
    let rSum = 0, gSum = 0, bSum = 0
    for (const idx of corners) {
      rSum += pixels[idx]
      gSum += pixels[idx + 1]
      bSum += pixels[idx + 2]
    }
    bgR = Math.round(rSum / 4)
    bgG = Math.round(gSum / 4)
    bgB = Math.round(bSum / 4)
  } else {
    ;[bgR, bgG, bgB] = hexToRgb(bgColor)
  }

  for (let i = 0; i < pixels.length; i += channels) {
    const r = pixels[i]
    const g = pixels[i + 1]
    const b = pixels[i + 2]
    const dist = Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2)
    if (dist <= tolerance) {
      pixels[i + 3] = 0
    }
  }

  return sharp(Buffer.from(pixels.buffer), {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer()
}

export function setupImageProcessor() {
  ipcMain.handle(
    'image:export',
    async (_event, params: ExportParams) => {
      const {
        imagePath,
        regions,
        format,
        quality,
        prefix,
        startIndex,
        zeroPadding,
        outputDir,
        bgRemoval,
      } = params

      const errors: string[] = []
      let exported = 0
      const total = regions.length
      const win = BrowserWindow.getFocusedWindow()

      for (let i = 0; i < regions.length; i++) {
        const region = regions[i]
        const idx = startIndex + i
        const paddedIdx = String(idx).padStart(zeroPadding, '0')
        const fileName = `${prefix}_${paddedIdx}.${format === 'jpeg' ? 'jpg' : format}`
        const outputPath = path.join(outputDir, fileName)

        try {
          let cropped = sharp(imagePath).extract({
            left: Math.round(region.x),
            top: Math.round(region.y),
            width: Math.round(region.width),
            height: Math.round(region.height),
          })

          let buffer = await cropped.toBuffer()

          if (bgRemoval.enabled) {
            buffer = await removeBackground(
              buffer,
              bgRemoval.color,
              bgRemoval.tolerance
            )
          }

          let pipeline = sharp(
            bgRemoval.enabled ? buffer : buffer
          )

          switch (format) {
            case 'png':
              pipeline = pipeline.png()
              break
            case 'jpeg':
              pipeline = pipeline.jpeg({ quality })
              break
            case 'webp':
              pipeline = pipeline.webp({ quality })
              break
          }

          await pipeline.toFile(outputPath)
          exported++
        } catch (err) {
          errors.push(`${fileName}: ${err instanceof Error ? err.message : String(err)}`)
        }

        if (win) {
          win.webContents.send('export:progress', Math.round(((i + 1) / total) * 100))
        }
      }

      return { success: errors.length === 0, count: exported, errors }
    }
  )
}
