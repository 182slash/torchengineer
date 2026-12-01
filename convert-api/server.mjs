// DOCX -> PDF with LibreOffice (headless). Used by /tools/docx-to-pdf/ for a result that matches the Word layout.
// No dependencies. POST /convert  (body = the raw .docx bytes)  ->  application/pdf.   GET /health -> ok
//   PORT=8080  ALLOW_ORIGIN=https://www.torchengineer.com,https://torchengineer.com  MAX_MB=25  CONCURRENCY=2  TIMEOUT_MS=90000
import http from 'node:http'
import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const PORT = +process.env.PORT || 8080
const ORIGINS = (process.env.ALLOW_ORIGIN || '*').split(',').map(s => s.trim()).filter(Boolean)
const MAX = (+process.env.MAX_MB || 25) * 1048576
const CONC = +process.env.CONCURRENCY || 2
const TIMEOUT = +process.env.TIMEOUT_MS || 90000
const SOFFICE = process.env.SOFFICE || 'soffice'

let running = 0
const waiting = []
const acquire = () => (running < CONC ? (running++, Promise.resolve()) : new Promise(r => waiting.push(r)))
const release = () => { const n = waiting.shift(); if (n) n(); else running-- }

function cors(req, res) {
  const o = req.headers.origin
  if (ORIGINS.includes('*')) res.setHeader('Access-Control-Allow-Origin', '*')
  else if (o && ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin') }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
}
const fail = (res, code, msg) => { if (!res.headersSent) res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ error: msg })) }

function body(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let n = 0
    req.on('data', c => { n += c.length; if (n > MAX) { reject(Object.assign(new Error('too large'), { code: 413 })); req.destroy() } else chunks.push(c) })
    req.on('end', () => resolve(Buffer.concat(chunks))); req.on('error', reject)
  })
}

function soffice(dir) {
  return new Promise((resolve, reject) => {
    const p = spawn(SOFFICE, ['--headless', '--norestore', '--nolockcheck', '--nodefault', '--nofirststartwizard',
      `-env:UserInstallation=file://${dir}/profile`, '--convert-to', 'pdf:writer_pdf_Export', '--outdir', dir, join(dir, 'in.docx')], { stdio: 'ignore' })
    const t = setTimeout(() => { p.kill('SIGKILL'); reject(new Error('timeout')) }, TIMEOUT)
    p.on('exit', code => { clearTimeout(t); code === 0 ? resolve() : reject(new Error('exit ' + code)) })
    p.on('error', e => { clearTimeout(t); reject(e) })
  })
}

http.createServer(async (req, res) => {
  cors(req, res)
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end() }
  if (req.url === '/health') { res.writeHead(200); return res.end('ok') }
  if (req.method !== 'POST' || !req.url.startsWith('/convert')) return fail(res, 404, 'not found')
  let dir
  try {
    const buf = await body(req)
    // a .docx is a ZIP file: it must start with "PK"
    if (buf.length < 4 || buf[0] !== 0x50 || buf[1] !== 0x4b) return fail(res, 415, 'not a docx')
    await acquire()
    try {
      dir = await mkdtemp(join(tmpdir(), 'cv-'))
      await writeFile(join(dir, 'in.docx'), buf)
      await soffice(dir)
      const pdf = await readFile(join(dir, 'in.pdf'))
      res.writeHead(200, { 'Content-Type': 'application/pdf', 'Content-Length': pdf.length, 'Cache-Control': 'no-store' }); res.end(pdf)
    } finally { release() }
  } catch (e) { fail(res, e.code === 413 ? 413 : 500, e.code === 413 ? 'file too large' : 'conversion failed') }
  finally { if (dir) rm(dir, { recursive: true, force: true }).catch(() => {}) }   // the uploaded file is never kept
}).listen(PORT, () => console.log('convert-api on :' + PORT))
