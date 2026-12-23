'use client'

import { useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const R = 6, C = 7, BLOCKS = 3
type Cell = 0 | 1 | 2 | 'B'   // B = blocker: fills a slot, belongs to nobody

function findWin(b: Cell[]): number[] | null {
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const p = b[r * C + c]
    if (p !== 1 && p !== 2) continue
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const run = [0, 1, 2, 3].map(i => [r + dr * i, c + dc * i])
      if (run.every(([y, x]) => y < R && x >= 0 && x < C && b[y * C + x] === p)) return run.map(([y, x]) => y * C + x)
    }
  }
  return null
}

const start = () => ({ board: Array<Cell>(R * C).fill(0), turn: 1 as 1 | 2, left: [BLOCKS, BLOCKS] })

const Disc = ({ p }: { p: Cell }) => {
  if (p === 1) return <span className="block h-full w-full rounded-full" style={{ background: 'var(--fg)' }} />
  if (p === 2) return <span className="block h-full w-full rounded-full" style={{ border: '5px double var(--fg)' }} />
  if (p === 'B') return <span className="block h-full w-full rounded-md" style={{ background: 'repeating-linear-gradient(45deg, var(--muted) 0 3px, transparent 3px 7px)' }} />
  return <span className="block h-full w-full rounded-full border" style={{ borderColor: 'var(--line)' }} />
}

export function ConnectFour() {
  const { locale } = useLanguage()
  const L = (en: string, id: string) => (locale === 'en' ? en : id)
  const [game, setGame] = useState(start)
  const [blockMode, setBlockMode] = useState(false)
  const { board, turn, left } = game
  const win = findWin(board)
  const over = !!win || board.every(v => v !== 0)
  const name = (p: number) => `${L('Player', 'Pemain')} ${p}`

  const drop = (col: number) => {
    if (over) return
    let row = R - 1
    while (row >= 0 && board[row * C + col] !== 0) row--
    if (row < 0) return
    const next = [...board]
    next[row * C + col] = blockMode ? 'B' : turn
    const l = [...left]
    if (blockMode) l[turn - 1]--
    setGame({ board: next, turn: turn === 1 ? 2 : 1, left: l })
    setBlockMode(false)
  }
  const reset = () => { setGame(start()); setBlockMode(false) }

  return (
    <div className="mx-auto max-w-md text-center">
      <p className="mb-4" style={{ color: 'var(--muted)' }}>
        {L(`Line up 4 to win. Each player also has ${BLOCKS} blockers: use your turn to drop one and cut off your partner.`,
           `Susun 4 untuk menang. Tiap pemain punya ${BLOCKS} penghalang: pakai giliranmu untuk memotong jalur lawan.`)}
      </p>
      <div className="mb-4 flex justify-center gap-6">
        {[1, 2].map(p => (
          <div key={p} className="flex items-center gap-2" style={{ opacity: turn === p && !over ? 1 : 0.45 }}>
            <span className="h-5 w-5"><Disc p={p as 1 | 2} /></span> {name(p)} · ▨ {left[p - 1]}
          </div>
        ))}
      </div>
      <p className="mb-4" role="status">
        {win ? `${name(board[win[0]] as number)} ${L('wins!', 'menang!')}` : over ? L('Draw.', 'Seri.') : `${name(turn)}: ${blockMode ? L('place a blocker', 'taruh penghalang') : L('drop a disc', 'jatuhkan keping')}`}
      </p>
      <div className="grid grid-cols-7 gap-1.5 rounded-2xl border p-2" style={{ borderColor: 'var(--line-strong)' }}>
        {board.map((v, i) => (
          <button key={i} type="button" onClick={() => drop(i % C)} aria-label={`${L('Column', 'Kolom')} ${(i % C) + 1}`}
            className="aspect-square rounded-full" style={{ opacity: win && !win.includes(i) ? 0.3 : 1 }}>
            <Disc p={v} />
          </button>
        ))}
      </div>
      <div className="mt-6 flex justify-center gap-3">
        <button type="button" className={`btn ${blockMode ? 'btn-solid' : ''}`} aria-pressed={blockMode} disabled={over || left[turn - 1] === 0}
          style={{ opacity: over || left[turn - 1] === 0 ? 0.4 : 1 }} onClick={() => setBlockMode(m => !m)}>
          {L('Use blocker', 'Pakai penghalang')}
        </button>
        <button type="button" className="btn" onClick={reset}>{L('New game', 'Main lagi')}</button>
      </div>
    </div>
  )
}
