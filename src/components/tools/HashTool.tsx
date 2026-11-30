'use client'

import { useEffect, useMemo, useState } from 'react'
import { Lock, Unlock } from 'lucide-react'
import { CopyBtn, Label, Seg, ToolShell, useTx } from './ui'

const enc = new TextEncoder()
const dec = new TextDecoder()

const toHex = (b: ArrayBuffer | Uint8Array) => Array.from(new Uint8Array(b as ArrayBuffer), x => x.toString(16).padStart(2, '0')).join('')
function toB64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
function fromB64(b64: string): Uint8Array {
  const clean = b64.replace(/\s+/g, '').replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(clean + '='.repeat((4 - (clean.length % 4)) % 4))
  return Uint8Array.from(bin, c => c.charCodeAt(0))
}
const urlSafe = (s: string) => s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const noCrypto = () => typeof crypto === 'undefined' || !crypto.subtle

type Mode = 'hash' | 'base64' | 'aes'

export function HashTool() {
  const tx = useTx()
  const [mode, setMode] = useState<Mode>('hash')
  return (
    <ToolShell current="hash">
      <Seg<Mode> value={mode} onChange={setMode} label={tx('Mode', 'Mode')} options={[
        { v: 'hash', label: tx('Hash (SHA)', 'Hash (SHA)') }, { v: 'base64', label: 'Base64' }, { v: 'aes', label: 'AES-256' },
      ]} />
      <div className="tool-box mt-5">
        {mode === 'hash' && <HashPanel />}
        {mode === 'base64' && <Base64Panel />}
        {mode === 'aes' && <AesPanel />}
      </div>
    </ToolShell>
  )
}

/* ── SHA ───────────────────────────────────────────────────── */
const ALGOS = ['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1'] as const

function HashPanel() {
  const tx = useTx()
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [algo, setAlgo] = useState<(typeof ALGOS)[number]>('SHA-256')
  const [out, setOut] = useState<'hex' | 'base64'>('hex')
  const [upper, setUpper] = useState(false)
  const [digest, setDigest] = useState<Uint8Array | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    let live = true
    ;(async () => {
      if (noCrypto()) { setErr(tx('Hashing needs a secure (https) connection.', 'Hash memerlukan koneksi aman (https).')); return }
      try {
        const data = file ? await file.arrayBuffer() : enc.encode(text)
        const h = new Uint8Array(await crypto.subtle.digest(algo, data))
        if (live) { setDigest(h); setErr('') }
      } catch { if (live) setErr(tx('Could not hash this input.', 'Input ini tidak bisa di-hash.')) }
    })()
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, file, algo])

  let value = digest ? (out === 'hex' ? toHex(digest) : toB64(digest)) : ''
  if (out === 'hex' && upper) value = value.toUpperCase()

  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="h-in">{tx('Text', 'Teks')}</Label>
        <textarea id="h-in" className="tool-area" rows={5} value={text} disabled={!!file} onChange={e => setText(e.target.value)} placeholder={tx('Type or paste text to hash…', 'Ketik atau tempel teks untuk di-hash…')} />
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <label className="btn tool-sm cursor-pointer">
            {tx('Hash a file instead', 'Hash file')}
            <input type="file" className="sr-only" onChange={e => setFile(e.target.files?.[0] ?? null)} />
          </label>
          {file && <>
            <span className="tool-mono" style={{ color: 'var(--muted)' }}>{file.name} · {(file.size / 1024).toFixed(1)} KB</span>
            <button type="button" className="btn tool-sm" onClick={() => setFile(null)}>{tx('Remove', 'Hapus')}</button>
          </>}
        </div>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><Label>{tx('Algorithm', 'Algoritma')}</Label><Seg value={algo} onChange={setAlgo} options={ALGOS.map(a => ({ v: a, label: a }))} /></div>
        <div>
          <Label>{tx('Output', 'Keluaran')}</Label>
          <div className="flex flex-wrap items-center gap-3">
            <Seg value={out} onChange={setOut} options={[{ v: 'hex', label: 'Hex' }, { v: 'base64', label: 'Base64' }]} />
            {out === 'hex' && <label className="tool-k flex cursor-pointer items-center gap-2"><input type="checkbox" checked={upper} onChange={e => setUpper(e.target.checked)} style={{ accentColor: 'var(--fg)' }} /> {tx('Uppercase', 'Huruf besar')}</label>}
          </div>
        </div>
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between"><span className="t-eyebrow">{algo}</span><CopyBtn text={value} /></div>
        <p className="tool-mono tool-area" style={{ minHeight: 64 }} aria-live="polite">{err || value}</p>
        <p className="mt-3 text-sm" style={{ color: 'var(--faint)' }}>{tx('SHA hashes are one-way: they cannot be turned back into the text. Do not use plain SHA to store passwords.', 'Hash SHA bersifat satu arah: tidak bisa dikembalikan menjadi teks. Jangan gunakan SHA polos untuk menyimpan password.')}</p>
      </div>
    </div>
  )
}

/* ── Base64 ────────────────────────────────────────────────── */
function Base64Panel() {
  const tx = useTx()
  const [dir, setDir] = useState<'enc' | 'dec'>('enc')
  const [text, setText] = useState('')
  const [safe, setSafe] = useState(false)
  const { out, err } = useMemo(() => {
    if (!text) return { out: '', err: '' }
    try {
      if (dir === 'enc') { const b = toB64(enc.encode(text)); return { out: safe ? urlSafe(b) : b, err: '' } }
      return { out: dec.decode(fromB64(text)), err: '' }
    } catch { return { out: '', err: tx('This is not valid Base64.', 'Ini bukan Base64 yang valid.') } }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, dir, safe])
  return (
    <div className="space-y-6">
      <Seg value={dir} onChange={setDir} options={[{ v: 'enc', label: tx('Encode', 'Encode') }, { v: 'dec', label: tx('Decode', 'Decode') }]} />
      <div>
        <Label htmlFor="b-in">{dir === 'enc' ? tx('Text', 'Teks') : 'Base64'}</Label>
        <textarea id="b-in" className="tool-area" rows={5} value={text} onChange={e => setText(e.target.value)} placeholder={dir === 'enc' ? tx('Text to encode…', 'Teks untuk di-encode…') : tx('Base64 to decode…', 'Base64 untuk di-decode…')} />
      </div>
      {dir === 'enc' && <label className="tool-k flex cursor-pointer items-center gap-2"><input type="checkbox" checked={safe} onChange={e => setSafe(e.target.checked)} style={{ accentColor: 'var(--fg)' }} /> {tx('URL-safe (- and _ , no padding)', 'URL-safe (- dan _ , tanpa padding)')}</label>}
      <div>
        <div className="mb-2 flex items-center justify-between"><span className="t-eyebrow">{tx('Result', 'Hasil')}</span><div className="flex gap-2">
          <button type="button" className="btn tool-sm" disabled={!out} onClick={() => { setText(out); setDir(dir === 'enc' ? 'dec' : 'enc') }}>{tx('Swap', 'Tukar')}</button>
          <CopyBtn text={out} /></div></div>
        <p className="tool-mono tool-area" style={{ minHeight: 64, whiteSpace: 'pre-wrap' }} aria-live="polite">{err || out}</p>
        <p className="mt-3 text-sm" style={{ color: 'var(--faint)' }}>{tx('Base64 is an encoding, not encryption: anyone can decode it.', 'Base64 adalah encoding, bukan enkripsi: siapa pun bisa men-decode-nya.')}</p>
      </div>
    </div>
  )
}

/* ── AES-256-GCM ───────────────────────────────────────────── */
const ITER = 210_000
async function aesKey(pass: string, salt: Uint8Array, usage: KeyUsage) {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt as BufferSource, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, [usage])
}

function AesPanel() {
  const tx = useTx()
  const [dir, setDir] = useState<'enc' | 'dec'>('enc')
  const [text, setText] = useState('')
  const [pass, setPass] = useState('')
  const [show, setShow] = useState(false)
  const [out, setOut] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const run = async () => {
    setErr(''); setOut('')
    if (noCrypto()) return setErr(tx('Encryption needs a secure (https) connection.', 'Enkripsi memerlukan koneksi aman (https).'))
    if (!text) return setErr(tx('Enter some text first.', 'Masukkan teks terlebih dahulu.'))
    if (!pass) return setErr(tx('Enter a password.', 'Masukkan password.'))
    setBusy(true)
    try {
      if (dir === 'enc') {
        const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12))
        const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(pass, salt, 'encrypt'), enc.encode(text)))
        const all = new Uint8Array(28 + ct.length); all.set(salt); all.set(iv, 16); all.set(ct, 28)
        setOut(toB64(all))
      } else {
        const all = fromB64(text)
        if (all.length < 45) throw new Error('short')
        const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: all.slice(16, 28) }, await aesKey(pass, all.slice(0, 16), 'decrypt'), all.slice(28))
        setOut(dec.decode(pt))
      }
    } catch {
      setErr(dir === 'dec' ? tx('Could not decrypt. Wrong password, or the text was changed.', 'Gagal dekripsi. Password salah, atau teks sudah berubah.') : tx('Could not encrypt this text.', 'Teks ini tidak bisa dienkripsi.'))
    } finally { setBusy(false) }
  }
  return (
    <div className="space-y-6">
      <Seg value={dir} onChange={v => { setDir(v); setOut(''); setErr('') }} options={[{ v: 'enc', label: tx('Encrypt', 'Enkripsi') }, { v: 'dec', label: tx('Decrypt', 'Dekripsi') }]} />
      <div>
        <Label htmlFor="a-in">{dir === 'enc' ? tx('Text to encrypt', 'Teks untuk dienkripsi') : tx('Encrypted text (Base64)', 'Teks terenkripsi (Base64)')}</Label>
        <textarea id="a-in" className="tool-area" rows={5} value={text} onChange={e => setText(e.target.value)} />
      </div>
      <div>
        <Label htmlFor="a-pw">Password</Label>
        <div className="flex items-center gap-3">
          <input id="a-pw" className="field" type={show ? 'text' : 'password'} value={pass} onChange={e => setPass(e.target.value)} autoComplete="off" />
          <button type="button" className="btn tool-sm" onClick={() => setShow(s => !s)}>{show ? tx('Hide', 'Sembunyi') : tx('Show', 'Tampil')}</button>
        </div>
      </div>
      <button type="button" className="btn btn-solid" onClick={run} disabled={busy}>
        {dir === 'enc' ? <Lock size={14} /> : <Unlock size={14} />} {busy ? '…' : dir === 'enc' ? tx('Encrypt', 'Enkripsi') : tx('Decrypt', 'Dekripsi')}
      </button>
      {err && <p role="alert" className="text-sm">↳ {err}</p>}
      {out && (
        <div>
          <div className="mb-2 flex items-center justify-between"><span className="t-eyebrow">{tx('Result', 'Hasil')}</span><CopyBtn text={out} /></div>
          <p className="tool-mono tool-area" style={{ whiteSpace: 'pre-wrap' }} aria-live="polite">{out}</p>
        </div>
      )}
      <p className="text-sm" style={{ color: 'var(--faint)' }}>
        {tx(`AES-256-GCM with a key derived from your password (PBKDF2-SHA-256, ${ITER.toLocaleString()} rounds). A random salt and IV are packed into the result, so the same text encrypts differently each time. Lose the password and the text cannot be recovered.`,
            `AES-256-GCM dengan kunci dari password Anda (PBKDF2-SHA-256, ${ITER.toLocaleString()} putaran). Salt dan IV acak ikut disertakan dalam hasil, jadi teks yang sama menghasilkan keluaran berbeda setiap kali. Jika password hilang, teks tidak dapat dipulihkan.`)}
      </p>
    </div>
  )
}
