'use client'

import { useEffect, useRef, useState } from 'react'
import { Shuffle } from 'lucide-react'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { WORDS } from './crossword-words'
import { generate, type Entry, type Puzzle } from './crossword-generator'

const key = (r: number, c: number) => `${r},${c}`
const cellsOf = (e: Entry) => [...e.answer].map((_, i) => key(e.row + (e.dir === 'down' ? i : 0), e.col + (e.dir === 'across' ? i : 0)))
const STORE = 'torch_tts_v2_'   // + language: the current puzzle and typed letters

type Saved = { puzzle: Puzzle; values: Record<string, string> }

export function Crossword() {
  const { locale, isReady } = useLanguage()
  const [game, setGame] = useState<(Saved & { locale: string; id: number }) | null>(null)

  // built in the browser only: it is random, so it cannot be part of the static HTML
  useEffect(() => {
    if (!isReady) return
    let saved: Saved | null = null
    try { saved = JSON.parse(localStorage.getItem(STORE + locale) || 'null') } catch {}
    setGame({ ...(saved?.puzzle?.entries?.length ? saved : { puzzle: generate(WORDS[locale]), values: {} }), locale, id: Date.now() })
  }, [locale, isReady])

  if (!game || game.locale !== locale) return null
  const shuffleNew = () => {
    const next = { puzzle: generate(WORDS[locale], 14, game.puzzle.entries.map(e => e.answer)), values: {} }
    try { localStorage.setItem(STORE + locale, JSON.stringify(next)) } catch {}
    setGame({ ...next, locale, id: Date.now() })
  }
  return <Board key={game.id} puzzle={game.puzzle} initial={game.values} onShuffle={shuffleNew} />
}

function Board({ puzzle, initial, onShuffle }: { puzzle: Puzzle; initial: Record<string, string>; onShuffle: () => void }) {
  const { locale } = useLanguage()
  const L = (en: string, id: string) => (locale === 'en' ? en : id)
  const { entries: ENTRIES, rows: ROWS, cols: COLS } = puzzle
  const SOLUTION: Record<string, string> = {}
  const NUMBERS: Record<string, number> = {}
  for (const e of ENTRIES) {
    NUMBERS[key(e.row, e.col)] = e.n
    cellsOf(e).forEach((k, i) => { SOLUTION[k] = e.answer[i] })
  }
  const [values, setValues] = useState<Record<string, string>>(initial)
  const [active, setActive] = useState<Entry>(ENTRIES[0])
  const [cursor, setCursor] = useState(0)
  const [checked, setChecked] = useState(false)
  const [hint, setHint] = useState(false)
  const inputs = useRef<Record<string, HTMLInputElement | null>>({})

  const save = (next: Record<string, string>) => { setValues(next); try { localStorage.setItem(STORE + locale, JSON.stringify({ puzzle, values: next })) } catch {} }

  const cells = cellsOf(active)
  const focus = (e: Entry, i: number) => {
    const at = Math.max(0, Math.min(e.answer.length - 1, i))
    if (e !== active) setHint(false)
    setActive(e); setCursor(at)
    inputs.current[cellsOf(e)[at]]?.focus()
  }
  const tap = (k: string) => {
    const owners = ENTRIES.filter(e => cellsOf(e).includes(k))
    // tapping the current cell again switches between across and down
    const same = owners.includes(active)
    const again = document.activeElement === inputs.current[k]
    const next = same && again ? owners.find(e => e !== active) ?? active : same ? active : owners[0]
    focus(next, cellsOf(next).indexOf(k))
  }
  const type = (k: string, raw: string) => {
    const ch = raw.toUpperCase().replace(/[^A-Z]/g, '').slice(-1)
    if (!ch) return
    save({ ...values, [k]: ch }); setChecked(false); focus(active, cells.indexOf(k) + 1)
  }
  const onKey = (k: string, ev: React.KeyboardEvent) => {
    const i = cells.indexOf(k)
    if (ev.key === 'Backspace') {
      ev.preventDefault()
      const at = values[k] ? i : Math.max(0, i - 1)
      const next = { ...values }; delete next[cells[at]]
      save(next); setChecked(false); focus(active, at)
    } else if (ev.key === 'ArrowLeft' || ev.key === 'ArrowUp') { ev.preventDefault(); focus(active, i - 1) }
    else if (ev.key === 'ArrowRight' || ev.key === 'ArrowDown') { ev.preventDefault(); focus(active, i + 1) }
  }
  const fill = (ks: string[]) => save({ ...values, ...Object.fromEntries(ks.map(k => [k, SOLUTION[k]])) })
  const revealLetter = () => { const k = cells.find(c => values[c] !== SOLUTION[c]); if (k) fill([k]) }
  const solved = Object.keys(SOLUTION).every(k => values[k] === SOLUTION[k])

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p style={{ color: 'var(--muted)' }}>{L('General knowledge crossword.', 'Teka teki silang pengetahuan umum.')}</p>
        <button type="button" className="btn btn-solid" onClick={onShuffle}><Shuffle size={14} /> {L('New puzzle', 'Acak soal')}</button>
      </div>
      <div className="mb-4 rounded-2xl border p-4" style={{ borderColor: 'var(--line)' }}>
        <p className="t-eyebrow">{active.n} {active.dir === 'across' ? L('Across', 'Mendatar') : L('Down', 'Menurun')} · {active.answer.length} {L('letters', 'huruf')}</p>
        <p className="mt-2">{active.clue}</p>
        {hint && <p className="mt-1" style={{ color: 'var(--muted)' }}>💡 {active.category} · {L('starts with', 'diawali')} “{active.answer[0]}”, {L('ends with', 'diakhiri')} “{active.answer[active.answer.length - 1]}”</p>}
      </div>

      <div className="mx-auto grid gap-px" style={{ gridTemplateColumns: `repeat(${COLS}, minmax(0, 1fr))`, maxWidth: COLS * 42 }}>
        {Array.from({ length: ROWS * COLS }, (_, i) => {
          const r = Math.floor(i / COLS), c = i % COLS, k = key(r, c)
          if (!SOLUTION[k]) return <div key={k} className="aspect-square" />
          const wrong = checked && values[k] && values[k] !== SOLUTION[k]
          const inWord = cells.includes(k), isCursor = cells[cursor] === k
          return (
            <div key={k} className="relative aspect-square border" style={{ borderColor: 'var(--line-strong)', background: isCursor ? 'rgba(var(--ink), .3)' : inWord ? 'rgba(var(--ink), .13)' : 'transparent' }}>
              {NUMBERS[k] && <span className="pointer-events-none absolute left-px top-0 text-[8px] leading-none sm:text-[10px]" style={{ color: 'var(--muted)' }}>{NUMBERS[k]}</span>}
              <input
                ref={el => { inputs.current[k] = el }}
                value={values[k] || ''}
                onChange={ev => type(k, ev.target.value)}
                onKeyDown={ev => onKey(k, ev)}
                onMouseDown={ev => { ev.preventDefault(); tap(k) }}
                aria-label={`${L('Row', 'Baris')} ${r + 1}, ${L('column', 'kolom')} ${c + 1}`}
                autoComplete="off" autoCorrect="off" spellCheck={false}
                className="h-full w-full bg-transparent p-0 text-center font-mono uppercase outline-none"
                style={{ color: wrong ? 'var(--danger)' : 'var(--fg)', fontSize: 16, caretColor: 'transparent', textDecoration: wrong ? 'line-through' : 'none' }}
              />
            </div>
          )
        })}
      </div>

      {solved && <p className="mt-5 text-center" role="status">🎉 {L('Puzzle solved!', 'Semua jawaban benar!')}</p>}
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" className="btn" onClick={() => setHint(h => !h)}>{L('Hint', 'Petunjuk')}</button>
        <button type="button" className="btn" onClick={revealLetter}>{L('Reveal letter', 'Buka huruf')}</button>
        <button type="button" className="btn" onClick={() => fill(cells)}>{L('Show answer', 'Lihat jawaban')}</button>
        <button type="button" className="btn" onClick={() => setChecked(true)}>{L('Check', 'Periksa')}</button>
        <button type="button" className="btn" onClick={() => fill(Object.keys(SOLUTION))}>{L('Show all', 'Semua jawaban')}</button>
        <button type="button" className="btn" onClick={() => { save({}); setChecked(false); setHint(false) }}>{L('Reset', 'Ulangi')}</button>
      </div>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {(['across', 'down'] as const).map(dir => (
          <div key={dir}>
            <p className="t-eyebrow mb-3">{dir === 'across' ? L('Across', 'Mendatar') : L('Down', 'Menurun')}</p>
            <ul className="m-0 list-none p-0">
              {ENTRIES.filter(e => e.dir === dir).map(e => (
                <li key={e.n}>
                  <button type="button" onClick={() => focus(e, 0)} className="flex w-full gap-3 rounded-lg px-2 py-1.5 text-left"
                    style={{ background: e === active ? 'rgba(var(--ink), .1)' : 'transparent', opacity: cellsOf(e).every(k => values[k] === SOLUTION[k]) ? 0.45 : 1 }}>
                    <span className="w-6 shrink-0 font-mono">{e.n}</span><span>{e.clue}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
