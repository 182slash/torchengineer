export type RobotVariant = 'lost' | 'broken' | 'loading'

type PProps = { x: number; y: number; w?: number; h?: number; c?: 'pb-f' | 'pb-b' | 'pb-m' }
const P = ({ x, y, w = 1, h = 1, c = 'pb-f' }: PProps) => <rect x={x} y={y} width={w} height={h} className={c} />

/**
 * Pixel-art robot drawn on a 1-unit grid (crisp edges, stepped animation).
 * Monochrome via theme variables, so it follows dark / light mode.
 *  - lost    → 404: looks around, shrugs, floating "?"
 *  - broken  → error: jitters, X-eyes, sparks and smoke
 *  - loading → walks on a scrolling ground line
 */
export function PixelRobot({ variant, className = '' }: { variant: RobotVariant; className?: string }) {
  return (
    <svg
      viewBox="0 0 28 29"
      className={`pbot pbot-${variant} ${className}`}
      shapeRendering="crispEdges"
      aria-hidden="true"
      focusable="false"
    >
      {/* ground / shadow (world space) */}
      {variant === 'loading' ? (
        <g className="pb-ground">{Array.from({ length: 9 }, (_, k) => <P key={k} x={-4 + k * 4} y={28} w={2} c="pb-m" />)}</g>
      ) : (
        <g><P x={8} y={28} w={12} c="pb-m" /></g>
      )}

      <g transform="translate(2 3)">
        <g className="pb-all">
          {/* antenna */}
          <g className="pb-ant">
            <P x={11} y={2} w={2} h={3} />
            <g className="pb-ball"><P x={10} y={0} w={4} h={2} /></g>
          </g>

          {/* head */}
          <P x={5} y={5} w={14} h={9} />
          <P x={6} y={6} w={12} h={7} c="pb-b" />
          <P x={5} y={5} c="pb-b" /><P x={18} y={5} c="pb-b" /><P x={5} y={13} c="pb-b" /><P x={18} y={13} c="pb-b" />
          <P x={3} y={8} w={2} h={3} /><P x={19} y={8} w={2} h={3} />

          {/* eyes + mouth */}
          {variant === 'broken' ? (
            <>
              <g className="pb-eyen"><P x={8} y={8} w={2} h={3} /><P x={14} y={8} w={2} h={3} /></g>
              <g className="pb-eyex">
                {[[7, 8], [9, 8], [8, 9], [7, 10], [9, 10], [14, 8], [16, 8], [15, 9], [14, 10], [16, 10]].map(([x, y]) => <P key={`${x}-${y}`} x={x} y={y} />)}
              </g>
              {[[9, 12], [10, 11], [11, 12], [12, 11], [13, 12], [14, 11]].map(([x, y]) => <P key={`z${x}`} x={x} y={y} />)}
            </>
          ) : (
            <>
              <g className="pb-eyes"><g className="pb-blink"><P x={8} y={8} w={2} h={3} /><P x={14} y={8} w={2} h={3} /></g></g>
              {variant === 'lost' ? <P x={11} y={11} w={2} h={2} /> : <P x={9} y={11} w={6} />}
            </>
          )}

          {/* neck + body */}
          <P x={10} y={14} w={4} />
          <P x={6} y={15} w={12} h={6} />
          <P x={7} y={16} w={10} h={4} c="pb-b" />
          <g className="pb-core"><P x={10} y={17} w={4} h={2} /></g>

          {/* arms */}
          <g className="pb-armL"><P x={3} y={15} w={2} h={6} /></g>
          <g className="pb-armR"><P x={19} y={15} w={2} h={6} /></g>

          {/* legs */}
          <g className="pb-legL"><P x={8} y={21} w={3} h={2} /><P x={7} y={23} w={4} /></g>
          <g className="pb-legR"><P x={13} y={21} w={3} h={2} /><P x={13} y={23} w={4} /></g>

          {/* variant extras */}
          {variant === 'lost' && (
            <g className="pb-q">
              {[[20, -3], [21, -3], [22, -3], [19, -2], [23, -2], [23, -1], [22, 0], [21, 1], [21, 3]].map(([x, y]) => <P key={`${x}-${y}`} x={x} y={y} />)}
            </g>
          )}
          {variant === 'broken' && (
            <>
              <g className="pb-spark pb-spark1"><P x={8} y={-1} h={3} /><P x={7} y={0} w={3} /></g>
              <g className="pb-spark pb-spark2"><P x={16} y={0} h={3} /><P x={15} y={1} w={3} /></g>
              <g className="pb-smoke pb-smoke1"><P x={5} y={3} w={2} h={2} c="pb-m" /></g>
              <g className="pb-smoke pb-smoke2"><P x={8} y={3} w={2} h={2} c="pb-m" /></g>
              <g className="pb-smoke pb-smoke3"><P x={16} y={3} w={2} h={2} c="pb-m" /></g>
            </>
          )}
        </g>
      </g>
    </svg>
  )
}
