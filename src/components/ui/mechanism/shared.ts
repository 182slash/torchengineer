export type Locale = 'en' | 'id'
export type SceneProps = { stage: number; locale: Locale; reduce: boolean }

/** Theme-aware ink colour at a given alpha (the site is monochrome; --ink is an "r,g,b" triple). */
export const ink = (a: number) => `rgba(var(--ink),${a})`

/** Pick the English or Indonesian string. */
export const tx = (l: Locale, en: string, id: string) => (l === 'id' ? id : en)

/** Catmull-Rom spline through points, as a cubic-bezier SVG path. */
export function smooth(pts: [number, number][]) {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] || p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x.toFixed(1)} ${c1y.toFixed(1)} ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return d
}
