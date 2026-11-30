'use client'

import { useEffect, useState } from 'react'
import { Check, Download, Share, SquarePlus, MoreVertical } from 'lucide-react'

type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }

/** Chrome / Edge fire `beforeinstallprompt` ONCE, shortly after load. The WatchTower install button only mounts after the admin password is entered,
 *  by which time the event is long gone, so the button never appeared on desktop. The event is therefore caught here at module load (this file is
 *  bundled with the layout through PwaRegister) and kept; useInstall() reads the kept copy. */
type Store = { prompt: PromptEvent | null; installed: boolean; subs: Set<() => void> }
const store: Store = { prompt: null, installed: false, subs: new Set() }
const notify = () => store.subs.forEach(f => f())
export function captureInstallPrompt() {
  if (typeof window === 'undefined' || (window as unknown as { __torchInstallBound?: boolean }).__torchInstallBound) return
  ;(window as unknown as { __torchInstallBound?: boolean }).__torchInstallBound = true
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); store.prompt = e as PromptEvent; notify() })
  window.addEventListener('appinstalled', () => { store.installed = true; store.prompt = null; notify() })
}
captureInstallPrompt()

/** Install state for "Add to home screen". Android / desktop Chrome give a real install prompt; iPhone / iPad have none (steps are shown instead). */
export function useInstall() {
  const [prompt, setPrompt] = useState<PromptEvent | null>(store.prompt)
  const [installed, setInstalled] = useState(false)
  const [ios, setIos] = useState(false)
  const [desktop, setDesktop] = useState(false)
  const [browser, setBrowser] = useState<'chromium' | 'safari' | 'firefox' | 'other'>('other')

  useEffect(() => {
    const standalone = window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: window-controls-overlay)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
    setInstalled(standalone || store.installed)
    const ua = navigator.userAgent
    const isIos = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    setIos(isIos)
    setDesktop(!isIos && !/Android|Mobile/i.test(ua))
    setBrowser(/Firefox\//.test(ua) ? 'firefox' : /Chrome\/|Edg\/|CriOS/.test(ua) ? 'chromium' : /Safari\//.test(ua) ? 'safari' : 'other')
    captureInstallPrompt()
    const sync = () => { setPrompt(store.prompt); if (store.installed) setInstalled(true) }
    sync()
    store.subs.add(sync)
    return () => { store.subs.delete(sync) }
  }, [])

  const install = async () => {
    if (!prompt) return
    await prompt.prompt()
    const { outcome } = await prompt.userChoice
    if (outcome === 'accepted') { store.installed = true; setInstalled(true) }
    store.prompt = null; notify()
  }
  return { installed, ios, desktop, browser, canPrompt: !!prompt, install }
}

/** "Install on your phone" card for the Site tools page. */
export function InstallApp() {
  const { installed, ios, desktop, browser, canPrompt, install } = useInstall()
  const step = 'flex items-start gap-3 text-sm'
  const num = 'mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full border font-mono text-[11px]'
  return (
    <section id="install">
      <h2 className="t-eyebrow" style={{ color: 'var(--fg)' }}>Install WatchTower</h2>
      <p className="mt-2 text-sm" style={{ color: 'var(--faint)' }}>Install WatchTower on a phone (home screen) or on a computer (its own desktop window with a title bar and navigation pane).</p>
      <div className="mt-4 rounded-2xl border p-5 sm:p-6" style={{ borderColor: 'var(--line-strong)' }}>
        {installed ? (
          <div className="space-y-3">
            <p className="inline-flex items-center gap-2 text-sm"><Check size={16} /> WatchTower is installed on this device.</p>
            {desktop && <p className="text-sm" style={{ color: 'var(--muted)' }}>Desktop icon missing? The browser decides that, not the site. In Chrome open <b style={{ color: 'var(--fg)' }}>chrome://apps</b>, right-click WatchTower and choose <b style={{ color: 'var(--fg)' }}>Create shortcut</b> (Edge: <b style={{ color: 'var(--fg)' }}>edge://apps</b> → <b style={{ color: 'var(--fg)' }}>...</b> → <b style={{ color: 'var(--fg)' }}>Pin to desktop</b>).</p>}
          </div>
        ) : canPrompt ? (
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={install} className="btn btn-solid"><Download size={14} /> Install WatchTower</button>
            <span className="text-sm" style={{ color: 'var(--muted)' }}>Chrome, Edge and Android: one click.</span>
          </div>
        ) : desktop ? (
          browser === 'safari' ? (
            <ol className="space-y-3" style={{ color: 'var(--muted)' }}>
              <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>1</span><span>Open <b style={{ color: 'var(--fg)' }}>/watchtower/</b> in Safari on the Mac (macOS Sonoma or newer).</span></li>
              <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>2</span><span>Choose <b style={{ color: 'var(--fg)' }}>File</b> → <b style={{ color: 'var(--fg)' }}>Add to Dock…</b>, then <b style={{ color: 'var(--fg)' }}>Add</b>.</span></li>
            </ol>
          ) : browser === 'firefox' ? (
            <p className="text-sm" style={{ color: 'var(--muted)' }}>Firefox on a computer cannot install web apps. Open <b style={{ color: 'var(--fg)' }}>/watchtower/</b> in <b style={{ color: 'var(--fg)' }}>Chrome</b> or <b style={{ color: 'var(--fg)' }}>Edge</b> and install it from there.</p>
          ) : (
            <ol className="space-y-3" style={{ color: 'var(--muted)' }}>
              <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>1</span><span>Open <b style={{ color: 'var(--fg)' }}>/watchtower/</b> in <b style={{ color: 'var(--fg)' }}>Chrome</b> or <b style={{ color: 'var(--fg)' }}>Edge</b> on the computer, and let the page finish loading.</span></li>
              <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>2</span><span>Click the install icon at the right end of the address bar, or open the menu <MoreVertical size={14} className="inline align-[-2px]" aria-hidden="true" /> → <b style={{ color: 'var(--fg)' }}>Cast, save and share</b> → <b style={{ color: 'var(--fg)' }}>Install page as app</b> (Edge: <b style={{ color: 'var(--fg)' }}>Apps</b> → <b style={{ color: 'var(--fg)' }}>Install this site as an app</b>).</span></li>
              <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>3</span><span>In the dialog, tick <b style={{ color: 'var(--fg)' }}>Create desktop shortcut</b> (Edge: <b style={{ color: 'var(--fg)' }}>Pin to desktop</b>), then confirm <b style={{ color: 'var(--fg)' }}>Install</b>. WatchTower opens in its own window and appears in the Start menu / Applications.</span></li>
            </ol>
          )
        ) : ios ? (
          <ol className="space-y-3" style={{ color: 'var(--muted)' }}>
            <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>1</span><span>Open this page in <b style={{ color: 'var(--fg)' }}>Safari</b> (Chrome on iPhone works too).</span></li>
            <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>2</span><span>Tap the <b style={{ color: 'var(--fg)' }}>Share</b> button <Share size={14} className="inline align-[-2px]" aria-hidden="true" />.</span></li>
            <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>3</span><span>Scroll and tap <b style={{ color: 'var(--fg)' }}>Add to Home Screen</b> <SquarePlus size={14} className="inline align-[-2px]" aria-hidden="true" />, then <b style={{ color: 'var(--fg)' }}>Add</b>.</span></li>
          </ol>
        ) : (
          <ol className="space-y-3" style={{ color: 'var(--muted)' }}>
            <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>1</span><span>Open this page in <b style={{ color: 'var(--fg)' }}>Chrome</b> on the phone.</span></li>
            <li className={step}><span className={num} style={{ borderColor: 'var(--line-strong)' }}>2</span><span>Tap the menu <MoreVertical size={14} className="inline align-[-2px]" aria-hidden="true" /> and choose <b style={{ color: 'var(--fg)' }}>Install app</b> (or <b style={{ color: 'var(--fg)' }}>Add to Home screen</b>).</span></li>
          </ol>
        )}
      </div>
    </section>
  )
}
