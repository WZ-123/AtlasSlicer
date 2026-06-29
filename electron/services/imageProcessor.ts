import { ipcMain, BrowserWindow } from 'electron'
import path from 'node:path'
import sharp from 'sharp'

interface ExportRegion {
  id: string
  label?: string
  x: number
  y: number
  width: number
  height: number
}

interface ExportParams {
  imagePath: string
  regions: ExportRegion[]
  format: 'png' | 'jpeg' | 'webp' | 'bmp'
  nameMode: 'sequence' | 'label'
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

function createTransparentCanvas(width: number, height: number) {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ]
}

function getAutoBackgroundColor(
  pixels: Uint8Array,
  width: number,
  height: number,
  channels: number
): [number, number, number] {
  let rSum = 0
  let gSum = 0
  let bSum = 0
  let count = 0

  const sample = (x: number, y: number) => {
    const idx = (y * width + x) * channels
    const alpha = channels >= 4 ? pixels[idx + 3] : 255
    if (alpha === 0) return
    rSum += pixels[idx]
    gSum += pixels[idx + 1]
    bSum += pixels[idx + 2]
    count++
  }

  const samplePositions = [
    [0, 0],
    [width - 1, 0],
    [0, height - 1],
    [width - 1, height - 1],
  ]

  for (const [x, y] of samplePositions) {
    sample(x, y)
  }

  if (count === 0) {
    for (let x = 0; x < width; x++) {
      sample(x, 0)
      if (height > 1) sample(x, height - 1)
    }
    for (let y = 1; y < height - 1; y++) {
      sample(0, y)
      if (width > 1) sample(width - 1, y)
    }
  }

  if (count === 0) {
    return [0, 0, 0]
  }

  return [
    Math.round(rSum / count),
    Math.round(gSum / count),
    Math.round(bSum / count),
  ]
}

async function removeBackground(
  buffer: Buffer,
  bgColor: string,
  tolerance: number,
  edgeCleanup: boolean
): Promise<Buffer> {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })

  const pixels = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)
  const channels = info.channels

  let bgR: number, bgG: number, bgB: number
  if (bgColor === 'auto') {
    ;[bgR, bgG, bgB] = getAutoBackgroundColor(
      pixels,
      info.width,
      info.height,
      channels
    )
  } else {
    ;[bgR, bgG, bgB] = hexToRgb(bgColor)
  }

  const toleranceSq = tolerance * tolerance
  const width = info.width
  const height = info.height
  const visited = new Uint8Array(width * height)
  const queue: number[] = []

  const isBackgroundCandidate = (pos: number) => {
    const idx = pos * channels
    const alpha = channels >= 4 ? pixels[idx + 3] : 255
    if (alpha === 0) return true
    const dr = pixels[idx] - bgR
    const dg = pixels[idx + 1] - bgG
    const db = pixels[idx + 2] - bgB
    return dr * dr + dg * dg + db * db <= toleranceSq
  }

  const enqueueIfBackground = (x: number, y: number) => {
    const pos = y * width + x
    if (visited[pos] || !isBackgroundCandidate(pos)) return
    visited[pos] = 1
    queue.push(pos)
  }

  for (let x = 0; x < width; x++) {
    enqueueIfBackground(x, 0)
    if (height > 1) enqueueIfBackground(x, height - 1)
  }
  for (let y = 1; y < height - 1; y++) {
    enqueueIfBackground(0, y)
    if (width > 1) enqueueIfBackground(width - 1, y)
  }

  // Only clear pixels that are background-colored and reachable from an edge.
  for (let head = 0; head < queue.length; head++) {
    const pos = queue[head]
    const idx = pos * channels
    const x = pos % width
    const y = (pos - x) / width

    if (channels >= 4) {
      pixels[idx + 3] = 0
    }

    if (x > 0) enqueueIfBackground(x - 1, y)
    if (x + 1 < width) enqueueIfBackground(x + 1, y)
    if (y > 0) enqueueIfBackground(x, y - 1)
    if (y + 1 < height) enqueueIfBackground(x, y + 1)
  }

  if (edgeCleanup) {
    // Push nearby visible colors into transparent pixels to reduce white/color fringes.
    const source = new Uint8Array(pixels)
    const neighborOffsets = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]

    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const pos = y * width + x
        const idx = pos * channels
        if (source[idx + 3] !== 0) continue

        let rSum = 0
        let gSum = 0
        let bSum = 0
        let count = 0

        for (const [dx, dy] of neighborOffsets) {
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
          const nIdx = (ny * width + nx) * channels
          if (source[nIdx + 3] === 0) continue
          rSum += source[nIdx]
          gSum += source[nIdx + 1]
          bSum += source[nIdx + 2]
          count++
        }

        if (count > 0) {
          pixels[idx] = Math.round(rSum / count)
          pixels[idx + 1] = Math.round(gSum / count)
          pixels[idx + 2] = Math.round(bSum / count)
        }
      }
    }
  }

  return sharp(Buffer.from(pixels.buffer), {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer()
}

async function extractRegionWithTransparentOverflow(
  imagePath: string,
  region: ExportRegion,
  imageWidth: number,
  imageHeight: number
): Promise<Buffer> {
  const left = Math.round(region.x)
  const top = Math.round(region.y)
  const width = Math.round(region.width)
  const height = Math.round(region.height)

  if (width <= 0 || height <= 0) {
    throw new Error('Invalid region size')
  }

  const cropLeft = Math.max(0, left)
  const cropTop = Math.max(0, top)
  const cropRight = Math.min(imageWidth, left + width)
  const cropBottom = Math.min(imageHeight, top + height)

  if (cropRight <= cropLeft || cropBottom <= cropTop) {
    return createTransparentCanvas(width, height).png().toBuffer()
  }

  const extracted = await sharp(imagePath)
    .extract({
      left: cropLeft,
      top: cropTop,
      width: cropRight - cropLeft,
      height: cropBottom - cropTop,
    })
    .ensureAlpha()
    .png()
    .toBuffer()

  return createTransparentCanvas(width, height)
    .composite([
      {
        input: extracted,
        left: cropLeft - left,
        top: cropTop - top,
      },
    ])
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
        nameMode,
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
      const metadata = await sharp(imagePath).metadata()
      const imageWidth = metadata.width || 0
      const imageHeight = metadata.height || 0

      if (imageWidth <= 0 || imageHeight <= 0) {
        throw new Error('Unable to read source image dimensions')
      }

      for (let i = 0; i < regions.length; i++) {
        const region = regions[i]
        const idx = startIndex + i
        const paddedIdx = String(idx).padStart(zeroPadding, '0')
        const baseName =
          nameMode === 'label' && region.label
            ? [prefix, sanitizeFileName(region.label)].filter(Boolean).join('_')
            : `${prefix}_${paddedIdx}`
        const fileName = `${baseName}.${format === 'jpeg' ? 'jpg' : format}`
        const outputPath = path.join(outputDir, fileName)

        try {
          let buffer = await extractRegionWithTransparentOverflow(
            imagePath,
            region,
            imageWidth,
            imageHeight
          )

          if (bgRemoval.enabled) {
            buffer = await removeBackground(
              buffer,
              bgRemoval.color,
              bgRemoval.tolerance,
              bgRemoval.edgeCleanup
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

function sanitizeFileName(name: string) {
  return name
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]/g, '_')
    .replace(/\s+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
}
