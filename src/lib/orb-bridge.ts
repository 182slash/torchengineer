/**
 * Bridge between the logo orb (components/orb/Orb.tsx) and the theme switch transition (lib/theme-halftone.ts).
 *
 * Why it exists: the View Transitions API paints the OLD page as a frozen screenshot while it crumbles away, so the orb
 * inside that screenshot would stand still until the dust settles. While a transition runs, the orb therefore draws a
 * second, LIVE copy of itself (in the old theme's colours) into an overlay canvas that the transition erodes with the
 * very same filter as the old page. The orb underneath keeps drawing in the new theme's colours, so the mark never
 * stops moving: it is simply re-coloured along the dissolve front.
 */
export type OrbOverlay = {
  /** Start drawing a live copy into `canvas` using the OLD theme's colours. Returns false if it cannot. */
  begin: (canvas: HTMLCanvasElement, oldThemeIsLight: boolean) => boolean
  /** Stop drawing the live copy. */
  end: () => void
}

/** Set by the mounted <Orb/>; null when the current page has no orb. */
export const orbBridge: { overlay: OrbOverlay | null } = { overlay: null }
