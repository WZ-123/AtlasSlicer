import { ipcMain } from 'electron'
import sharp from 'sharp'

interface BBox {
  id: string
  x: number
  y: number
  width: number
  height: number
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [
    parseInt(h.substring(0, 2), 16),
    parseInt(h.substring(2, 4), 16),
    parseInt(h.substring(4, 6), 16),
  ]
}

function colorDistance(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  return Math.sqrt((r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2)
}

export function setupAutoDetector() {
  ipcMain.handle(
    'image:autoDetect',
    async (
      _event,
      imagePath: string,
      bgColor: string,
      tolerance: number
    ): Promise<BBox[]> => {
      const image = sharp(imagePath).removeAlpha().raw()
      const { data, info } = await image.toBuffer({ resolveWithObject: true })

      const { width, height, channels } = info
      const pixels = new Uint8Array(data.buffer, data.byteOffset, data.byteLength)

      let bgR: number, bgG: number, bgB: number

      if (bgColor === 'auto') {
        const corners = [
          [0, 0],
          [width - 1, 0],
          [0, height - 1],
          [width - 1, height - 1],
        ]
        let rSum = 0, gSum = 0, bSum = 0
        for (const [cx, cy] of corners) {
          const idx = (cy * width + cx) * channels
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

      const visited = new Uint8Array(width * height)
      const isBg = new Uint8Array(width * height)

      for (let i = 0; i < width * height; i++) {
        const idx = i * channels
        const dist = colorDistance(
          pixels[idx], pixels[idx + 1], pixels[idx + 2],
          bgR, bgG, bgB
        )
        isBg[i] = dist <= tolerance ? 1 : 0
      }

      const bboxes: BBox[] = []
      let spriteIndex = 0

      const queue: number[] = []

      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const pos = y * width + x
          if (visited[pos] || isBg[pos]) continue

          let minX = x, maxX = x, minY = y, maxY = y
          queue.push(pos)
          visited[pos] = 1

          while (queue.length > 0) {
            const p = queue.pop()!
            const px = p % width
            const py = (p - px) / width

            if (px < minX) minX = px
            if (px > maxX) maxX = px
            if (py < minY) minY = py
            if (py > maxY) maxY = py

            const neighbors = [
              [px - 1, py],
              [px + 1, py],
              [px, py - 1],
              [px, py + 1],
            ]

            for (const [nx, ny] of neighbors) {
              if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue
              const np = ny * width + nx
              if (visited[np] || isBg[np]) continue
              visited[np] = 1
              queue.push(np)
            }
          }

          const bw = maxX - minX + 1
          const bh = maxY - minY + 1
          if (bw >= 4 && bh >= 4) {
            bboxes.push({
              id: `auto_${spriteIndex++}`,
              x: minX,
              y: minY,
              width: bw,
              height: bh,
            })
          }
        }
      }

      bboxes.sort((a, b) => {
        if (Math.abs(a.y - b.y) < 10) return a.x - b.x
        return a.y - b.y
      })

      return bboxes.map((box, i) => ({ ...box, id: `auto_${i}` }))
    }
  )
}
