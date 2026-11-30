/** Home-screen app (PWA) settings shared by the public site and the admin pages.
 *  Two installable apps, told apart by their icon and name:  "Torch" (public site, black icon)  and  "WatchTower" (admin hub, white icon).
 *  A page decides which one it is through its <link rel="manifest">, so installing from /watchtower/ gives WatchTower. */
import type { Metadata } from 'next'

// iPhone / iPad launch screens (portrait). Without them iOS shows a white flash before a dark app opens.
const SPLASH_SIZES: [number, number, number][] = [
  [440, 956, 3], [430, 932, 3], [402, 874, 3], [393, 852, 3], [390, 844, 3], [428, 926, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [414, 736, 3], [375, 667, 2], [320, 568, 2],
  [768, 1024, 2], [744, 1133, 2], [834, 1112, 2], [834, 1194, 2], [820, 1180, 2], [1024, 1366, 2],
]
const startupImage = SPLASH_SIZES.map(([w, h, r]) => ({
  url: `/splash/${w * r}x${h * r}.png`,
  media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
}))

// ?v=2 busts browser / Google favicon caches after the logo change
export const SITE_ICONS: NonNullable<Metadata['icons']> = {
  icon: [
    { url: '/favicon.ico?v=2', sizes: '48x48' },
    { url: '/favicon-16.png?v=2', sizes: '16x16', type: 'image/png' },
    { url: '/favicon-32.png?v=2', sizes: '32x32', type: 'image/png' },
    { url: '/favicon-48.png?v=2', sizes: '48x48', type: 'image/png' },
    { url: '/favicon-96.png?v=2', sizes: '96x96', type: 'image/png' },
    { url: '/icon-192.png?v=2', sizes: '192x192', type: 'image/png' },
  ],
  shortcut: '/favicon.ico?v=2',
  apple: [{ url: '/apple-touch-icon.png?v=2', sizes: '180x180', type: 'image/png' }],
}

/** Public site: "Torch". Status bar is solid black (the site is dark); the layout already respects the safe areas. */
export const SITE_PWA: Pick<Metadata, 'manifest' | 'applicationName' | 'appleWebApp'> = {
  manifest: '/manifest.webmanifest',
  applicationName: 'Torch Engineer',
  appleWebApp: { capable: true, title: 'Torch', statusBarStyle: 'black', startupImage },
}

/** Admin pages (/watchtower/, /leads/, /monitor/ ...): installs as "WatchTower", opens straight into the hub. */
export const ADMIN_PWA: Pick<Metadata, 'manifest' | 'applicationName' | 'appleWebApp' | 'icons'> = {
  manifest: '/manifest-admin.webmanifest',
  applicationName: 'WatchTower',
  appleWebApp: { capable: true, title: 'WatchTower', statusBarStyle: 'black', startupImage },
  icons: { ...SITE_ICONS, apple: [{ url: '/apple-touch-icon-admin.png?v=1', sizes: '180x180', type: 'image/png' }] },
}
