'use client'

import { useMemo, useState } from 'react'
import { CopyBtn, Label, ToolShell, useTx } from './ui'

/* IPv4 maths on unsigned 32-bit numbers */
const u = (n: number) => n >>> 0
const toIp = (n: number) => [24, 16, 8, 0].map(s => (u(n) >>> s) & 255).join('.')
const maskOf = (p: number) => (p === 0 ? 0 : u(0xffffffff << (32 - p)))
const bin = (n: number) => [24, 16, 8, 0].map(s => ((u(n) >>> s) & 255).toString(2).padStart(8, '0')).join('.')
const hex = (n: number) => '0x' + u(n).toString(16).padStart(8, '0').toUpperCase()

function parseIp(s: string): number | null {
  const m = s.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return null
  const o = m.slice(1).map(Number)
  return o.some(x => x > 255) ? null : u((o[0] << 24) | (o[1] << 16) | (o[2] << 8) | o[3])
}
/** "24", "/24", or a dotted mask like 255.255.255.0 → prefix length */
function parsePrefix(s: string): number | null {
  const t = s.trim().replace(/^\//, '')
  if (/^\d{1,2}$/.test(t)) { const p = +t; return p <= 32 ? p : null }
  const m = parseIp(t)
  if (m === null) return null
  const ones = bin(m).replace(/\./g, '').indexOf('0')
  const p = ones === -1 ? 32 : ones
  return maskOf(p) === m ? p : null
}

function describe(ip: number): string[] {
  const o = u(ip) >>> 24, o2 = (u(ip) >>> 16) & 255
  const out: string[] = []
  if (o === 10 || (o === 172 && o2 >= 16 && o2 <= 31) || (o === 192 && o2 === 168)) out.push('Private (RFC 1918)')
  else if (o === 127) out.push('Loopback')
  else if (o === 169 && o2 === 254) out.push('Link-local (APIPA)')
  else if (o === 100 && o2 >= 64 && o2 <= 127) out.push('Shared / CGNAT')
  else if (o >= 224 && o <= 239) out.push('Multicast')
  else if (o >= 240) out.push('Reserved')
  else if (o === 0) out.push('"This" network')
  else out.push('Public')
  return out
}
const ipClass = (ip: number) => { const o = u(ip) >>> 24; return o < 128 ? 'A' : o < 192 ? 'B' : o < 224 ? 'C' : o < 240 ? 'D (multicast)' : 'E (reserved)' }

function calc(ip: number, p: number) {
  const mask = maskOf(p), net = u(ip & mask), bc = u(net | ~mask)
  const total = 2 ** (32 - p)
  const usable = p === 32 ? 1 : p === 31 ? 2 : total - 2
  const first = p >= 31 ? net : net + 1, last = p >= 31 ? bc : bc - 1
  return { mask, wild: u(~mask), net, bc, total, usable, first, last }
}

const MAX_ROWS = 256

export function SubnetTool() {
  const tx = useTx()
  const [ipS, setIpS] = useState('192.168.1.10')
  const [pS, setPS] = useState('24')
  const [splitTo, setSplitTo] = useState<number | null>(null)

  const parsed = useMemo(() => {
    // allow "ip/cidr" pasted into the address box
    let a = ipS, b = pS
    if (a.includes('/')) { [a, b] = a.split('/') }
    const ip = parseIp(a), p = parsePrefix(b)
    return ip !== null && p !== null ? { ip, p } : null
  }, [ipS, pS])

  const r = parsed ? calc(parsed.ip, parsed.p) : null
  const splitP = parsed ? Math.min(32, Math.max(parsed.p, splitTo ?? Math.min(32, parsed.p + 1))) : 0
  const rows = useMemo(() => {
    if (!parsed || !r || splitP <= parsed.p) return []
    const count = 2 ** (splitP - parsed.p), size = 2 ** (32 - splitP)
    return Array.from({ length: Math.min(count, MAX_ROWS) }, (_, i) => calc(r.net + i * size, splitP))
  }, [parsed, r, splitP])

  const items: [string, string][] = r && parsed ? [
    [tx('Network address', 'Alamat network'), toIp(r.net)],
    [tx('Broadcast address', 'Alamat broadcast'), parsed.p >= 31 ? tx('n/a', 'n/a') : toIp(r.bc)],
    [tx('Subnet mask', 'Subnet mask'), toIp(r.mask)],
    [tx('Wildcard mask', 'Wildcard mask'), toIp(r.wild)],
    [tx('First host', 'Host pertama'), toIp(r.first)],
    [tx('Last host', 'Host terakhir'), toIp(r.last)],
    [tx('Total addresses', 'Total alamat'), r.total.toLocaleString()],
    [tx('Usable hosts', 'Host dapat dipakai'), r.usable.toLocaleString()],
    ['CIDR', `${toIp(r.net)}/${parsed.p}`],
    [tx('IP class', 'Kelas IP'), ipClass(parsed.ip)],
    [tx('Type', 'Jenis'), describe(parsed.ip).join(', ')],
    [tx('IP (hex)', 'IP (hex)'), hex(parsed.ip)],
  ] : []

  return (
    <ToolShell current="subnet">
      <div className="tool-box">
        <div className="grid gap-5 sm:grid-cols-[1.4fr_1fr_auto] sm:items-end">
          <div><Label htmlFor="s-ip">{tx('IPv4 address', 'Alamat IPv4')}</Label><input id="s-ip" className="field tool-mono" inputMode="decimal" value={ipS} onChange={e => setIpS(e.target.value)} placeholder="192.168.1.10" spellCheck={false} /></div>
          <div><Label htmlFor="s-p">{tx('Prefix or mask', 'Prefix atau mask')}</Label><input id="s-p" className="field tool-mono" value={pS} onChange={e => { setPS(e.target.value); setSplitTo(null) }} placeholder="24  or  255.255.255.0" spellCheck={false} /></div>
          <div className="flex flex-wrap gap-2">{[8, 16, 24, 30].map(n => <button key={n} type="button" className="btn tool-sm" onClick={() => { setPS(String(n)); setSplitTo(null) }}>/{n}</button>)}</div>
        </div>
        {!parsed && <p role="alert" className="mt-4 text-sm">↳ {tx('Enter a valid IPv4 address (like 192.168.1.10) and a prefix 0–32 or a mask like 255.255.255.0.', 'Masukkan alamat IPv4 yang valid (misalnya 192.168.1.10) dan prefix 0–32 atau mask seperti 255.255.255.0.')}</p>}
      </div>

      {r && parsed && <>
        <div className="tool-box mt-5">
          <div className="mb-4 flex items-center justify-between"><p className="t-eyebrow">{tx('Result', 'Hasil')}</p><CopyBtn text={items.map(([k, v]) => `${k}: ${v}`).join('\n')} label={tx('Copy all', 'Salin semua')} /></div>
          <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
            {items.map(([k, v]) => (
              <div key={k} className="border-b pb-3" style={{ borderColor: 'var(--line)' }}>
                <dt className="tool-k">{k}</dt>
                <dd className="tool-mono mt-1 text-[1rem]">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 space-y-2 overflow-x-auto">
            <p className="tool-k">{tx('Binary', 'Biner')}</p>
            <p className="tool-mono" style={{ whiteSpace: 'nowrap' }}><span style={{ color: 'var(--faint)' }}>IP&nbsp;&nbsp;&nbsp;</span> {bin(parsed.ip)}</p>
            <p className="tool-mono" style={{ whiteSpace: 'nowrap' }}><span style={{ color: 'var(--faint)' }}>MASK&nbsp;</span> {bin(r.mask)}</p>
            <p className="tool-mono" style={{ whiteSpace: 'nowrap' }}><span style={{ color: 'var(--faint)' }}>NET&nbsp;&nbsp;</span> {bin(r.net)}</p>
          </div>
        </div>

        <div className="tool-box mt-5">
          <p className="t-eyebrow">{tx('Split into smaller subnets', 'Bagi menjadi subnet lebih kecil')}</p>
          {parsed.p >= 32 ? <p className="mt-3 text-sm" style={{ color: 'var(--faint)' }}>{tx('A /32 is a single address and cannot be split.', '/32 adalah satu alamat dan tidak bisa dibagi.')}</p> : <>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <label htmlFor="s-sp" className="tool-k">{tx('New prefix', 'Prefix baru')}</label>
              <input id="s-sp" type="range" min={parsed.p + 1} max={32} value={Math.max(splitP, parsed.p + 1)} onChange={e => setSplitTo(+e.target.value)} className="tool-range" style={{ maxWidth: 280 }} />
              <span className="tool-mono">/{Math.max(splitP, parsed.p + 1)}</span>
              <span className="tool-k">→ {(2 ** (Math.max(splitP, parsed.p + 1) - parsed.p)).toLocaleString()} {tx('subnets', 'subnet')} × {(2 ** (32 - Math.max(splitP, parsed.p + 1))).toLocaleString()} {tx('addresses', 'alamat')}</span>
            </div>
            <div className="mt-5 max-h-[420px] overflow-auto rounded-xl border" style={{ borderColor: 'var(--line)' }}>
              <table className="tool-table">
                <thead><tr><th>#</th><th>Network</th><th>{tx('Host range', 'Rentang host')}</th><th>Broadcast</th><th>{tx('Hosts', 'Host')}</th></tr></thead>
                <tbody>{rows.map((s, i) => (
                  <tr key={s.net}><td style={{ color: 'var(--faint)' }}>{i + 1}</td><td>{toIp(s.net)}/{splitP}</td><td>{toIp(s.first)} – {toIp(s.last)}</td><td>{splitP >= 31 ? '–' : toIp(s.bc)}</td><td>{s.usable.toLocaleString()}</td></tr>
                ))}</tbody>
              </table>
            </div>
            {2 ** (splitP - parsed.p) > MAX_ROWS && <p className="mt-3 text-sm" style={{ color: 'var(--faint)' }}>{tx(`Showing the first ${MAX_ROWS} subnets.`, `Menampilkan ${MAX_ROWS} subnet pertama.`)}</p>}
          </>}
        </div>
      </>}
    </ToolShell>
  )
}
