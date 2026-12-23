'use client'

import { useEffect, useState } from 'react'
import { useLanguage } from '@/lib/i18n/LanguageContext'

type Mark = 'X' | 'O' | ''
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
const winLine = (b: Mark[]) => LINES.find(([a, c, d]) => b[a] && b[a] === b[c] && b[a] === b[d])
const empties = (b: Mark[]) => b.map((v, i) => (v ? -1 : i)).filter(i => i >= 0)

// minimax; the computer plays O
function score(b: Mark[], turn: Mark): number {
  const w = winLine(b)
  if (w) return b[w[0]] === 'O' ? 1 + empties(b).length : -1 - empties(b).length
  const free = empties(b)
  if (!free.length) return 0
  const s = free.map(i => { const n = [...b]; n[i] = turn; return score(n, turn === 'X' ? 'O' : 'X') })
  return turn === 'O' ? Math.max(...s) : Math.min(...s)
}
function computerMove(b: Mark[]) {
  const free = empties(b)
  // some random moves so it can be beaten
  if (Math.random() < 0.25) return free[Math.floor(Math.random() * free.length)]
  let best = free[0], top = -Infinity
  for (const i of free) { const n = [...b]; n[i] = 'O'; const s = score(n, 'X'); if (s > top) { top = s; best = i } }
  return best
}

export function TicTacToe() {
  const { locale } = useLanguage()
  const L = (en: string, id: string) => (locale === 'en' ? en : id)
  const [board, setBoard] = useState<Mark[]>(Array(9).fill(''))
  const [vsCpu, setVsCpu] = useState(true)
  const line = winLine(board)
  const full = !empties(board).length
  const turn: Mark = empties(board).length % 2 === 1 ? 'X' : 'O'
  const cpuTurn = vsCpu && turn === 'O' && !line && !full

  const play = (i: number, mark: Mark) => setBoard(b => { const n = [...b]; n[i] = mark; return n })
  useEffect(() => {
    if (!cpuTurn) return
    const id = setTimeout(() => play(computerMove(board), 'O'), 350)
    return () => clearTimeout(id)
  }, [cpuTurn, board])
  const reset = () => setBoard(Array(9).fill(''))

  return (
    <div className="mx-auto max-w-sm text-center">
      <div className="mb-5 flex justify-center gap-3">
        {[true, false].map(v => (
          <button key={String(v)} type="button" className={`btn ${vsCpu === v ? 'btn-solid' : ''}`} aria-pressed={vsCpu === v} onClick={() => { setVsCpu(v); reset() }}>
            {v ? L('Vs computer', 'Lawan komputer') : L('2 players', '2 pemain')}
          </button>
        ))}
      </div>
      <p className="mb-4" role="status">
        {line ? `${board[line[0]]} ${L('wins!', 'menang!')}` : full ? L('Draw.', 'Seri.') : `${L('Turn', 'Giliran')}: ${turn}`}
      </p>
      <div className="grid grid-cols-3 gap-2">
        {board.map((v, i) => (
          <button key={i} type="button" onClick={() => !v && !line && !cpuTurn && play(i, turn)} aria-label={`${L('Square', 'Kotak')} ${i + 1} ${v}`}
            className="aspect-square rounded-2xl border text-5xl font-light"
            style={{ borderColor: 'var(--line-strong)', background: line?.includes(i) ? 'var(--fg)' : 'transparent', color: line?.includes(i) ? 'var(--bg)' : 'var(--fg)' }}>
            {v}
          </button>
        ))}
      </div>
      <button type="button" className="btn mt-6" onClick={reset}>{L('New game', 'Main lagi')}</button>
    </div>
  )
}
