// Builds a random crossword from a word list: longest first, each new word must cross one already placed.
import type { Word } from './crossword-words'

export type Entry = Word & { n: number; dir: 'across' | 'down'; row: number; col: number }
export type Puzzle = { entries: Entry[]; rows: number; cols: number }
type Placed = Word & { dir: Entry['dir']; row: number; col: number }

const SIZE = 13   // max width / height, so cells stay tappable on phones

const shuffle = <T,>(a: T[]) => {
  const b = [...a]
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] }
  return b
}

function attempt(words: Word[], target: number): Placed[] {
  const grid = new Map<string, { ch: string; dirs: string }>()
  const at = (r: number, c: number) => grid.get(`${r},${c}`)
  const placed: Placed[] = []
  let box = { r0: 0, r1: 0, c0: 0, c1: 0 }

  const fits = (w: string, row: number, col: number, dir: Entry['dir']) => {
    const dr = dir === 'down' ? 1 : 0, dc = 1 - dr
    const r1 = row + dr * (w.length - 1), c1 = col + dc * (w.length - 1)
    if (Math.max(box.r1, r1) - Math.min(box.r0, row) >= SIZE || Math.max(box.c1, c1) - Math.min(box.c0, col) >= SIZE) return 0
    if (at(row - dr, col - dc) || at(r1 + dr, c1 + dc)) return 0   // must not touch another word end to end
    let crosses = 0
    for (let i = 0; i < w.length; i++) {
      const r = row + dr * i, c = col + dc * i, cell = at(r, c)
      if (cell) {
        if (cell.ch !== w[i] || cell.dirs.includes(dir)) return 0
        crosses++
      } else if (at(r + dc, c + dr) || at(r - dc, c - dr)) return 0   // no side-by-side letters
    }
    return crosses
  }
  const put = (w: Word, row: number, col: number, dir: Entry['dir']) => {
    ;[...w.answer].forEach((ch, i) => {
      const r = row + (dir === 'down' ? i : 0), c = col + (dir === 'across' ? i : 0)
      grid.set(`${r},${c}`, { ch, dirs: (at(r, c)?.dirs ?? '') + dir })
      box = { r0: Math.min(box.r0, r), r1: Math.max(box.r1, r), c0: Math.min(box.c0, c), c1: Math.max(box.c1, c) }
    })
    placed.push({ ...w, row, col, dir })
  }

  const [first, ...rest] = words
  put(first, 0, 0, 'across')
  for (const w of rest) {
    if (placed.length >= target) break
    let best: { row: number; col: number; dir: Entry['dir']; score: number } | null = null
    for (const p of placed) {
      const dir = p.dir === 'across' ? 'down' : 'across'
      for (let i = 0; i < p.answer.length; i++) for (let j = 0; j < w.answer.length; j++) {
        if (p.answer[i] !== w.answer[j]) continue
        const row = dir === 'down' ? p.row - j : p.row + i
        const col = dir === 'down' ? p.col + i : p.col - j
        const score = fits(w.answer, row, col, dir)
        if (score && (!best || score + Math.random() > best.score)) best = { row, col, dir, score: score + Math.random() }
      }
    }
    if (best) put(w, best.row, best.col, best.dir)
  }
  return placed
}

export function generate(bank: Word[], target = 14, avoid: string[] = []): Puzzle {
  // prefer words that were not in the previous puzzle
  const fresh = bank.filter(w => !avoid.includes(w.answer))
  let best: Placed[] = []
  for (let t = 0; t < 30 && best.length < target; t++) {
    const pick = shuffle(fresh).slice(0, 45).sort((a, b) => b.answer.length - a.answer.length + (Math.random() - 0.5) * 6)
    const got = attempt(pick, target)
    if (got.length > best.length) best = got
  }
  const r0 = Math.min(...best.map(p => p.row)), c0 = Math.min(...best.map(p => p.col))
  const moved = best.map(p => ({ ...p, row: p.row - r0, col: p.col - c0 })).sort((a, b) => a.row - b.row || a.col - b.col)
  let n = 0, last = ''
  const entries = moved.map(p => { const k = `${p.row},${p.col}`; if (k !== last) { n++; last = k } return { ...p, n } })
  return {
    entries,
    rows: Math.max(...entries.map(e => e.row + (e.dir === 'down' ? e.answer.length : 1))),
    cols: Math.max(...entries.map(e => e.col + (e.dir === 'across' ? e.answer.length : 1))),
  }
}
