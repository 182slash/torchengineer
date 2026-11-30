'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Dices, RotateCcw, Shuffle, Trophy } from 'lucide-react'
import { CopyBtn, Label, Seg, ToolShell, randInt, useTx } from './ui'

type Tab = 'dice' | 'picker'

export function DiceTool() {
  const tx = useTx()
  const [tab, setTab] = useState<Tab>('dice')
  return (
    <ToolShell current="dice">
      <Seg<Tab> value={tab} onChange={setTab} options={[{ v: 'dice', label: tx('Toss the dice', 'Lempar dadu') }, { v: 'picker', label: tx('Name picker (lottery)', 'Pengundi nama (lotre)') }]} />
      <div className="mt-5">{tab === 'dice' ? <Dice /> : <Picker />}</div>
      <style>{CSS}</style>
    </ToolShell>
  )
}

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/* ── 3D dice ────────────────────────────────────────────────── */
// Face layout (opposite faces add up to 7): front 1, back 6, right 3, left 4, top 2, bottom 5.
// Rotation that brings each value to the front:
const POSE: Record<number, [number, number]> = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] }
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] }
const FACES: [string, number][] = [['front', 1], ['back', 6], ['right', 3], ['left', 4], ['top', 2], ['bottom', 5]]

type Die = { value: number; x: number; y: number; n: number }

function Dice() {
  const tx = useTx()
  const [count, setCount] = useState(2)
  const [dice, setDice] = useState<Die[]>([])
  const [rolling, setRolling] = useState(false)
  const [history, setHistory] = useState<number[][]>([])
  const timer = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => () => clearTimeout(timer.current), [])

  const shown: Die[] = useMemo(() => Array.from({ length: count }, (_, i) => dice[i] ?? { value: 1, x: 0, y: 0, n: 0 }), [dice, count])

  const toss = () => {
    if (rolling) return
    const results = Array.from({ length: count }, () => randInt(6) + 1)   // the outcome is drawn first, from the crypto generator
    setDice(prev => results.map((v, i) => {
      const p = prev[i] ?? { value: 1, x: 0, y: 0, n: 0 }
      const [ax, ay] = POSE[v]
      // keep turning forward: add whole turns to the previous angle, then land on the angle that shows the result
      const nx = Math.ceil((p.x - ax) / 360) * 360 + ax + 360 * (2 + randInt(3))
      const ny = Math.ceil((p.y - ay) / 360) * 360 + ay + 360 * (2 + randInt(3))
      return { value: v, x: nx, y: ny, n: p.n + 1 }
    }))
    const fast = reduced()
    setRolling(!fast)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => { setRolling(false); setHistory(h => [results, ...h].slice(0, 12)) }, fast ? 0 : 1700)
  }
  const total = dice.length ? dice.slice(0, count).reduce((a, d) => a + d.value, 0) : 0

  return (
    <div className="tool-box space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <Label>{tx('Number of dice', 'Jumlah dadu')}</Label>
        <Seg value={String(count)} onChange={v => { setCount(+v); setDice([]); setHistory([]) }} options={[1, 2, 3, 4, 5, 6].map(n => ({ v: String(n), label: String(n) }))} />
      </div>

      <div className="dice-stage" aria-hidden="true">
        {shown.map((d, i) => (
          <div key={i} className={`dice-wrap${rolling ? ' hop' : ''}`} style={{ animationDelay: `${i * 70}ms` }}>
            <div className="dice" style={{ transform: `rotateX(${d.x}deg) rotateY(${d.y}deg)`, transitionDuration: reduced() ? '0s' : '1.6s', transitionDelay: `${i * 70}ms` }}>
              {FACES.map(([f, v]) => (
                <div key={f} className={`face ${f}`}>
                  {Array.from({ length: 9 }, (_, k) => <i key={k} className={PIPS[v].includes(k) ? 'pip' : ''} />)}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <button type="button" className="btn btn-solid" onClick={toss} disabled={rolling}><Dices size={16} /> {rolling ? tx('Rolling…', 'Melempar…') : dice.length ? tx('Toss again', 'Lempar lagi') : tx('Toss the dice', 'Lempar dadu')}</button>
        <p role="status" aria-live="polite" className="text-[1.05rem]">
          {!rolling && dice.length > 0 && <>{dice.slice(0, count).map(d => d.value).join(' + ')}{count > 1 && <> = <strong>{total}</strong></>}</>}
        </p>
      </div>

      {history.length > 0 && (
        <div>
          <p className="tool-k mb-2">{tx('Recent tosses', 'Lemparan terakhir')}</p>
          <ul className="m-0 flex list-none flex-wrap gap-2 p-0">{history.map((h, i) => <li key={i} className="tool-mono rounded-full border px-3 py-1" style={{ borderColor: 'var(--line)', opacity: 1 - i * 0.06 }}>{h.join(' · ')}{h.length > 1 ? ` = ${h.reduce((a, b) => a + b, 0)}` : ''}</li>)}</ul>
        </div>
      )}
      <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('Every toss is decided by your browser’s secure random generator, with no bias between the six faces. The animation only shows the result.', 'Setiap lemparan ditentukan oleh generator acak aman di browser Anda, tanpa bias antar enam sisi. Animasi hanya menampilkan hasilnya.')}</p>
    </div>
  )
}

/* ── name picker ────────────────────────────────────────────── */
const STORE = 'torch_tools_names_v1'
const parseNames = (s: string, dedupe: boolean): string[] => {
  const all = s.split(/[\n,;]+/).map(x => x.trim()).filter(Boolean)
  if (!dedupe) return all
  const seen = new Set<string>(); const out: string[] = []
  for (const n of all) { const k = n.toLowerCase(); if (!seen.has(k)) { seen.add(k); out.push(n) } }
  return out
}

function Picker() {
  const tx = useTx()
  const [text, setText] = useState('')
  const [dedupe, setDedupe] = useState(true)
  const [winnersN, setWinnersN] = useState(1)
  const [exclude, setExclude] = useState(true)
  const [won, setWon] = useState<string[]>([])           // everyone who has already won (this session)
  const [state, setState] = useState<'idle' | 'rolling' | 'done'>('idle')
  const [big, setBig] = useState('')                    // the name flashing in the middle
  const [wall, setWall] = useState<{ n: string; hot: boolean }[]>([])
  const [round, setRound] = useState<string[]>([])      // winners revealed in the current roll
  const [drawing, setDrawing] = useState(0)            // which winner of the round is being drawn (1-based)
  const [confetti, setConfetti] = useState(0)
  const stop = useRef(false)
  const skip = useRef(false)

  useEffect(() => { try { setText(localStorage.getItem(STORE) ?? '') } catch { /* no storage */ } }, [])
  useEffect(() => { try { localStorage.setItem(STORE, text) } catch { /* ignore */ } }, [text])
  useEffect(() => () => { stop.current = true }, [])

  const names = useMemo(() => parseNames(text, dedupe), [text, dedupe])
  const wonSet = useMemo(() => new Set(won.map(w => w.toLowerCase())), [won])
  const pool = useMemo(() => (exclude ? names.filter(n => !wonSet.has(n.toLowerCase())) : names), [names, wonSet, exclude])
  const maxWinners = Math.max(1, Math.min(50, pool.length))
  const n = Math.min(winnersN, maxWinners)

  const sleep = (ms: number) => new Promise<void>(r => setTimeout(r, ms))

  const roll = async () => {
    if (state === 'rolling' || pool.length < 1) return
    stop.current = false; skip.current = false
    setState('rolling'); setRound([]); setConfetti(0)
    // decide every winner first (partial Fisher-Yates with the crypto generator), then play the animation
    const idx = pool.map((_, i) => i)
    for (let i = 0; i < n; i++) { const j = i + randInt(idx.length - i); [idx[i], idx[j]] = [idx[j], idx[i]] }
    const picked = idx.slice(0, n).map(i => pool[i])
    const revealed: string[] = []
    for (let w = 0; w < picked.length; w++) {
      setDrawing(w + 1)
      const total = reduced() ? 0 : w === 0 ? 4200 : 2600
      const t0 = performance.now()
      let delay = 45
      while (!stop.current && !skip.current) {
        const el = performance.now() - t0
        if (el >= total) break
        setBig(pool[randInt(pool.length)])
        // a wall of up to 60 names that scrambles, with one lit at random
        const sample = Array.from({ length: Math.min(60, pool.length) }, () => pool[randInt(pool.length)])
        const hot = randInt(sample.length)
        setWall(sample.map((nm, i) => ({ n: nm, hot: i === hot })))
        delay = 45 + (el / total) ** 2 * 360        // slows down towards the end
        await sleep(delay)
      }
      if (stop.current) return
      skip.current = false
      setBig(picked[w]); setWall([])
      revealed.push(picked[w]); setRound([...revealed]); setConfetti(c => c + 1)
      if (w < picked.length - 1) await sleep(reduced() ? 0 : 1100)
    }
    setWon(p => [...p, ...picked]); setState('done')
  }

  const reset = () => { stop.current = true; setState('idle'); setRound([]); setBig(''); setWall([]); setWon([]); setDrawing(0) }
  const rolling = state === 'rolling'
  const finalNames = round.join('\n')

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1.1fr]">
      <div className="tool-box space-y-5">
        <div>
          <div className="mb-2 flex items-center justify-between"><label htmlFor="pk-names" className="t-eyebrow">{tx('Names', 'Nama')}</label><span className="tool-k">{names.length.toLocaleString()} {tx('names', 'nama')}</span></div>
          <textarea id="pk-names" className="tool-area" rows={12} value={text} onChange={e => setText(e.target.value)} disabled={rolling} placeholder={tx('One name per line.\nYou can paste hundreds, or separate with commas.', 'Satu nama per baris.\nBisa tempel ratusan nama, atau pisahkan dengan koma.')} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label htmlFor="pk-n">{tx('Winners to draw', 'Jumlah pemenang')}</Label><input id="pk-n" className="field" type="number" min={1} max={maxWinners} value={winnersN} onChange={e => setWinnersN(Math.max(1, Math.floor(+e.target.value || 1)))} disabled={rolling} /></div>
          <div className="space-y-2 pt-1">
            <label className="tool-k flex cursor-pointer items-center gap-2"><input type="checkbox" checked={dedupe} onChange={e => setDedupe(e.target.checked)} disabled={rolling} style={{ accentColor: 'var(--fg)' }} /> {tx('Ignore duplicate names', 'Abaikan nama ganda')}</label>
            <label className="tool-k flex cursor-pointer items-center gap-2"><input type="checkbox" checked={exclude} onChange={e => setExclude(e.target.checked)} disabled={rolling} style={{ accentColor: 'var(--fg)' }} /> {tx('Skip people who already won', 'Lewati yang sudah menang')}</label>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button type="button" className="btn btn-solid" onClick={roll} disabled={rolling || pool.length < 1}><Shuffle size={15} /> {rolling ? tx('Rolling…', 'Mengocok…') : tx('Roll', 'Kocok')}</button>
          {rolling && <button type="button" className="btn tool-sm" onClick={() => { skip.current = true }}>{tx('Skip animation', 'Lewati animasi')}</button>}
          {(won.length > 0 || text) && !rolling && <button type="button" className="btn tool-sm" onClick={reset}><RotateCcw size={14} /> {tx('Reset winners', 'Reset pemenang')}</button>}
        </div>
        {names.length === 0 && <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('Add at least one name to start.', 'Tambahkan minimal satu nama untuk mulai.')}</p>}
        {exclude && won.length > 0 && <p className="text-sm" style={{ color: 'var(--faint)' }}>{pool.length.toLocaleString()} {tx('names left in the draw.', 'nama tersisa di undian.')}</p>}
        <p className="text-sm" style={{ color: 'var(--faint)' }}>{tx('Winners are chosen with your browser’s secure random generator, so every name has exactly the same chance. Names stay on your device (they are remembered in this browser until you clear them).', 'Pemenang dipilih dengan generator acak aman di browser Anda, jadi setiap nama punya peluang yang sama persis. Nama tetap di perangkat Anda (diingat di browser ini sampai Anda menghapusnya).')}</p>
      </div>

      <div className="tool-box relative flex min-h-[420px] flex-col items-center justify-center overflow-hidden text-center">
        {state === 'idle' && <div className="space-y-3" style={{ color: 'var(--faint)' }}><Trophy size={34} strokeWidth={1.2} className="mx-auto" /><p className="text-sm">{tx('Press Roll to draw.', 'Tekan Kocok untuk mengundi.')}</p></div>}
        {rolling && (
          <>
            <div className="pk-wall" aria-hidden="true">{wall.map((w, i) => <span key={i} className={w.hot ? 'hot' : ''}>{w.n}</span>)}</div>
            <p className="tool-k relative z-10 mb-3">{n > 1 ? `${tx('Drawing winner', 'Mengundi pemenang')} ${drawing} / ${n}` : tx('Drawing…', 'Mengundi…')}</p>
            <p className="pk-big relative z-10" aria-hidden="true">{big}</p>
          </>
        )}
        {state === 'done' && (
          <div className="relative z-10 w-full space-y-5" key={confetti}>
            <Trophy size={34} strokeWidth={1.3} className="mx-auto" />
            <p className="tool-k">{round.length > 1 ? tx('Winners', 'Pemenang') : tx('Winner', 'Pemenang')}</p>
            <ol className="m-0 list-none space-y-2 p-0" aria-live="polite">{round.map((w, i) => <li key={i} className={round.length === 1 ? 'pk-win' : 'pk-win sm'}>{round.length > 1 && <span className="tool-k mr-3">{i + 1}</span>}{w}</li>)}</ol>
            <div className="flex justify-center gap-2"><CopyBtn text={finalNames} /><button type="button" className="btn tool-sm" onClick={roll} disabled={pool.length < 1}><Dices size={14} /> {tx('Draw again', 'Undi lagi')}</button></div>
            <div className="pk-confetti" aria-hidden="true">{Array.from({ length: 36 }, (_, i) => <i key={i} style={{ left: `${(i * 97) % 100}%`, animationDelay: `${(i % 9) * 60}ms`, background: i % 3 ? 'var(--fg)' : 'transparent', borderColor: 'var(--fg)' }} />)}</div>
          </div>
        )}
        {state === 'rolling' && round.length > 0 && <p className="tool-k relative z-10 mt-4">{tx('So far', 'Sejauh ini')}: {round.join(', ')}</p>}
      </div>
      {won.length > 0 && (
        <div className="tool-box lg:col-span-2">
          <div className="mb-3 flex items-center justify-between"><p className="t-eyebrow">{tx('All winners this session', 'Semua pemenang sesi ini')} · {won.length}</p><CopyBtn text={won.join('\n')} label={tx('Copy list', 'Salin daftar')} /></div>
          <ol className="m-0 flex list-none flex-wrap gap-2 p-0">{won.map((w, i) => <li key={i} className="tool-mono rounded-full border px-3 py-1" style={{ borderColor: 'var(--line)' }}>{i + 1}. {w}</li>)}</ol>
        </div>
      )}
      <span className="sr-only" role="status" aria-live="assertive">{state === 'done' ? `${tx('Winner', 'Pemenang')}: ${round.join(', ')}` : ''}</span>
    </div>
  )
}

const CSS = `
.dice-stage{display:flex;flex-wrap:wrap;justify-content:center;gap:2.2rem;padding:2.5rem 1rem;perspective:900px;min-height:230px}
.dice-wrap{width:84px;height:84px}
.dice-wrap.hop{animation:dice-hop 1.6s cubic-bezier(.3,.1,.3,1)}
@keyframes dice-hop{0%{transform:translateY(0)}18%{transform:translateY(-70px)}36%{transform:translateY(0)}52%{transform:translateY(-22px)}68%{transform:translateY(0)}82%{transform:translateY(-6px)}100%{transform:translateY(0)}}
.dice{position:relative;width:84px;height:84px;transform-style:preserve-3d;transition-property:transform;transition-timing-function:cubic-bezier(.2,.7,.2,1)}
.face{position:absolute;inset:0;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);padding:11px;border-radius:14px;background:var(--fg);border:2px solid var(--bg);backface-visibility:hidden;box-shadow:inset 0 0 14px rgba(128,128,128,.35)}
.face i{display:block;place-self:center;width:14px;height:14px;border-radius:50%}
.face i.pip{background:var(--bg)}
.face.front{transform:translateZ(42px)}.face.back{transform:rotateY(180deg) translateZ(42px)}
.face.right{transform:rotateY(90deg) translateZ(42px)}.face.left{transform:rotateY(-90deg) translateZ(42px)}
.face.top{transform:rotateX(90deg) translateZ(42px)}.face.bottom{transform:rotateX(-90deg) translateZ(42px)}
.pk-wall{position:absolute;inset:0;display:flex;flex-wrap:wrap;gap:.4rem .7rem;align-content:center;justify-content:center;padding:1rem;opacity:.5;overflow:hidden;font-family:var(--font-mono);font-size:.7rem;letter-spacing:.06em;color:var(--faint)}
.pk-wall span{transition:color .05s}.pk-wall span.hot{color:var(--fg);font-weight:600}
.pk-big{font-size:clamp(1.6rem,4.4vw,2.8rem);font-weight:300;letter-spacing:-.02em;line-height:1.15;max-width:100%;overflow-wrap:anywhere;padding:.4rem 1.2rem;background:var(--bg);border:1px solid var(--line-strong);border-radius:16px;min-height:3.4rem}
.pk-win{font-size:clamp(2rem,6vw,3.6rem);font-weight:300;letter-spacing:-.03em;line-height:1.1;overflow-wrap:anywhere;animation:pk-pop .6s cubic-bezier(.2,1.4,.4,1)}
.pk-win.sm{font-size:clamp(1.2rem,3vw,1.7rem)}
@keyframes pk-pop{0%{transform:scale(.6);opacity:0}100%{transform:scale(1);opacity:1}}
.pk-confetti{position:absolute;inset:0;pointer-events:none;overflow:hidden}
.pk-confetti i{position:absolute;top:-12px;width:8px;height:14px;border:1px solid;animation:pk-fall 1.9s ease-in forwards}
@keyframes pk-fall{to{transform:translateY(480px) rotate(540deg);opacity:0}}
@media (prefers-reduced-motion:reduce){.dice-wrap.hop,.pk-win,.pk-confetti i{animation:none}.dice{transition:none!important}}
`
