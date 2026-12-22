import { writable } from 'svelte/store'

export interface AmbientRgb {
  r: number
  g: number
  b: number
}

/**
 * Global ambient background tint (RGB) derived from current page's album cover.
 * When `null`, CustomLayout falls back to a subtle tint of `--alp-accent`.
 */
export const ambientRgb = writable<AmbientRgb | null>(null)

const colorCache = new Map<string, AmbientRgb | null>()
let activeToken = 0

function extractDominantColor(url: string): Promise<AmbientRgb | null> {
  if (colorCache.has(url)) {
    return Promise.resolve(colorCache.get(url) ?? null)
  }

  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'

    const finish = (rgb: AmbientRgb | null) => {
      colorCache.set(url, rgb)
      resolve(rgb)
    }

    img.onload = () => {
      try {
        const size = 24
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d', { willReadFrequently: true })
        if (!ctx) return finish(null)

        ctx.drawImage(img, 0, 0, size, size)
        const data = ctx.getImageData(0, 0, size, size).data

        let rSum = 0
        let gSum = 0
        let bSum = 0
        let weightSum = 0

        for (let i = 0; i < data.length; i += 4) {
          const a = data[i + 3]
          if (a < 180) continue
          const r = data[i]
          const g = data[i + 1]
          const b = data[i + 2]

          const max = Math.max(r, g, b)
          const min = Math.min(r, g, b)
          const lum = (max + min) / 510
          // Skip pure black/white pixels so the ambient wash feels rich and chromatic
          if (lum < 0.08 || lum > 0.94) continue

          const sat = max === 0 ? 0 : (max - min) / max
          const weight = 0.25 + sat * sat * 2.5
          rSum += r * weight
          gSum += g * weight
          bSum += b * weight
          weightSum += weight
        }

        if (weightSum < 0.5) return finish(null)
        finish({
          r: Math.round(rSum / weightSum),
          g: Math.round(gSum / weightSum),
          b: Math.round(bSum / weightSum),
        })
      } catch {
        // Cross-origin tainted canvas: fall back cleanly to theme accent
        finish(null)
      }
    }

    img.onerror = () => finish(null)
    img.src = url
  })
}

export const setAmbientCover = (url?: string | null) => {
  const token = ++activeToken
  if (!url) {
    ambientRgb.set(null)
    return
  }
  void extractDominantColor(url).then((rgb) => {
    if (token !== activeToken) return
    ambientRgb.set(rgb)
  })
}

export const clearAmbientCover = () => {
  activeToken++
  ambientRgb.set(null)
}
