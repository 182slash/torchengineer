/** "Installed on a desktop computer" detection, used by the native-app look of the installed WatchTower (see "Desktop app" in globals.css).
 *
 *  Everything desktop-app related is keyed on two attributes of <html>:
 *    data-app="desktop"   the page runs as an INSTALLED app (display-mode standalone / window-controls-overlay) on a desktop OS AND is either an admin
 *                         page or inside a window whose title bar is the page's own (Window Controls Overlay: only the admin manifest asks for it).
 *                         So a normal browser tab, a phone, a tablet, the iPhone home-screen app and the public "Torch" app's public pages never get it
 *                         and are untouched.
 *    data-wco             the title bar is the page's own (Window Controls Overlay). Informational: the bar is drawn either way.
 *  The attributes are set before first paint by DESKTOP_APP_BOOT (inline script in app/layout.tsx), so there is no flash of the web layout, and kept
 *  current by syncDesktopApp() (called from useDesktopApp in components/ui/DesktopAppChrome.tsx, also on every in-app navigation). */

/** First path segment of every admin page (same list as TARGETS in components/ui/BackToCommand.tsx, plus the hub itself). */
export const ADMIN_PATHS = ['watchtower', 'command-center', 'billing', 'partnership', 'website-form', 'chat', 'clients', 'notes', 'outreach', 'quick-reply', 'live-stats', 'recurring', 'finance', 'connection', 'leads', 'monitor', 'site-tools']

const MOBILE_UA = /Android|iPhone|iPad|iPod|Mobile/i

/** Is the title bar the page's own (Window Controls Overlay)? */
export function hasOverlay(): boolean {
  const w = (navigator as Navigator & { windowControlsOverlay?: { visible: boolean } }).windowControlsOverlay
  return !!w?.visible
}

/** Same test as DESKTOP_APP_BOOT, in readable form. */
export function isDesktopApp(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  const m = window.matchMedia.bind(window)
  const installed = m('(display-mode: standalone)').matches || m('(display-mode: window-controls-overlay)').matches
  if (!installed) return false
  const ua = navigator.userAgent
  const nav = navigator as Navigator & { userAgentData?: { mobile?: boolean } }
  const mobile = nav.userAgentData?.mobile === true || MOBILE_UA.test(ua)   // any mobile signal wins (phones, Android tablets)
  const ipadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1   // iPad asking for the desktop site
  if (mobile || ipadOs) return false
  return hasOverlay() || ADMIN_PATHS.includes(location.pathname.split('/')[1] ?? '')
}

/** Writes / removes the two attributes on <html> and returns whether this is the installed desktop app. */
export function syncDesktopApp(): boolean {
  const root = document.documentElement
  const on = isDesktopApp()
  if (on) root.setAttribute('data-app', 'desktop'); else { root.removeAttribute('data-app'); root.removeAttribute('data-nav') }
  if (on && hasOverlay()) root.setAttribute('data-wco', ''); else root.removeAttribute('data-wco')
  return on
}

/** Inline pre-paint script (app/layout.tsx <head>). Plain ES5 on purpose: it runs before anything else and must never throw. */
export const DESKTOP_APP_BOOT =
  "try{var m=window.matchMedia,d=document.documentElement,n=navigator,u=n.userAgent,o=!!(n.windowControlsOverlay&&n.windowControlsOverlay.visible);" +
  "if((m('(display-mode: standalone)').matches||m('(display-mode: window-controls-overlay)').matches)" +
  "&&!((n.userAgentData&&n.userAgentData.mobile===true)||/Android|iPhone|iPad|iPod|Mobile/i.test(u))" +
  "&&!(/Macintosh/.test(u)&&n.maxTouchPoints>1)" +
  `&&(o||/^(${ADMIN_PATHS.join('|')})$/.test(location.pathname.split('/')[1]||''))){` +
  "d.setAttribute('data-app','desktop');if(o)d.setAttribute('data-wco','');" +
  // reserve the room of the navigation pane before first paint (no jump on a full page load); WatchtowerAppFrame removes it again if the tab turns out to be locked
  "if(sessionStorage.getItem('torch_admin_token')||sessionStorage.getItem('torch_billing_ok')){d.setAttribute('data-nav',(localStorage.getItem('torch_wt_nav')==='rail'||innerWidth<1180)?'rail':'open')}}}catch(e){}"
