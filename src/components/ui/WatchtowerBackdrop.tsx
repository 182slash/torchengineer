'use client'

import { useEffect, useState } from 'react'

/** Static blueprint canvas for the WatchTower page background: very soft square grid lines (fine every 24 px, stronger every 120 px),
 *  small crosshairs on the major intersections and coordinate numbers along the top and left edges. Nothing moves.
 *  Colours come from currentColor (the theme's foreground), so it works in dark and light mode. */

const MINOR = 24
const MAJOR = MINOR * 5

export function WatchtowerBackdrop() {
  const [size, setSize] = useState({ w: 1920, h: 1080 })
  useEffect(() => {
    const read = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    read()
    window.addEventListener('resize', read)
    return () => window.removeEventListener('resize', read)
  }, [])
  const cols = Math.ceil(size.w / MAJOR), rows = Math.ceil(size.h / MAJOR)
  const num = (n: number) => String(n * MAJOR).padStart(4, '0')

  return (
    <div className="wt-bg" aria-hidden="true">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="wt-minor" width={MINOR} height={MINOR} patternUnits="userSpaceOnUse"><path d={`M${MINOR} 0V${MINOR}M0 ${MINOR}H${MINOR}`} fill="none" stroke="currentColor" strokeWidth="1" /></pattern>
          <pattern id="wt-major" width={MAJOR} height={MAJOR} patternUnits="userSpaceOnUse"><path d={`M${MAJOR} 0V${MAJOR}M0 ${MAJOR}H${MAJOR}`} fill="none" stroke="currentColor" strokeWidth="1" /></pattern>
          <pattern id="wt-cross" width={MAJOR} height={MAJOR} patternUnits="userSpaceOnUse"><path d={`M${MAJOR - 5} ${MAJOR}H${MAJOR + 5}M${MAJOR} ${MAJOR - 5}V${MAJOR + 5}`} fill="none" stroke="currentColor" strokeWidth="1" /></pattern>
          {/* polka-dot tile (staggered): not part of the background, only used inside the shortcut cards (#wt-dots-card) */}
          <pattern id="wt-dots-card" width="16" height="16" patternUnits="userSpaceOnUse">
            <circle cx="4" cy="4" r="1.3" fill="currentColor" /><circle cx="12" cy="12" r="1.3" fill="currentColor" />
          </pattern>
          <radialGradient id="wt-vig" cx="50%" cy="45%" r="80%"><stop offset="0" stopColor="#fff" /><stop offset=".6" stopColor="#fff" stopOpacity=".75" /><stop offset="1" stopColor="#fff" stopOpacity=".3" /></radialGradient>
          <mask id="wt-fade"><rect width="100%" height="100%" fill="url(#wt-vig)" /></mask>
        </defs>
        <g mask="url(#wt-fade)">
          <rect width="100%" height="100%" fill="url(#wt-minor)" opacity=".05" />
          <rect width="100%" height="100%" fill="url(#wt-major)" opacity=".1" />
          <rect width="100%" height="100%" fill="url(#wt-cross)" opacity=".28" />
        </g>
        {/* coordinates */}
        <g fill="currentColor" fontFamily="ui-monospace, 'SF Mono', Menlo, Consolas, monospace" fontSize="9" letterSpacing="1.2" opacity=".34">
          {Array.from({ length: cols }, (_, i) => i + 1).map(i => <text key={`x${i}`} x={i * MAJOR + 4} y={12}>X{num(i)}</text>)}
          {Array.from({ length: rows }, (_, i) => i + 1).map(i => <text key={`y${i}`} x={6} y={i * MAJOR - 5}>Y{num(i)}</text>)}
        </g>
      </svg>
      <span className="wt-crop tl" /><span className="wt-crop tr" /><span className="wt-crop bl" /><span className="wt-crop br" />
      <div className="wt-titleblock">
        <span>TORCH ENGINEER</span><span>WATCHTOWER · SHEET 01</span><span>GRID 24 / 120</span>
      </div>
    </div>
  )
}
