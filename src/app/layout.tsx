import type { Metadata, Viewport } from 'next'
import Script from 'next/script'
import './globals.css'
import { LanguageProvider } from '@/lib/i18n/LanguageContext'
import { MobileChrome } from '@/components/ui/MobileChrome'
import { SearchHighlight } from '@/components/ui/SearchHighlight'
import { ReadTracker } from '@/components/ui/ReadTracker'
import { BackToCommand } from '@/components/ui/BackToCommand'
import { WhatsAppButton } from '@/components/ui/WhatsAppButton'
import { SITE_ICONS, SITE_PWA } from '@/lib/pwa'
import { PwaRegister } from '@/components/ui/PwaRegister'
import { WatchtowerAppFrame } from '@/components/ui/WatchtowerAppFrame'
import { AdsTracker } from '@/components/ui/AdsTracker'
import { GADS_TAG_ID, GADS_TAG_READY } from '@/lib/ads'
import { DesktopAppChrome } from '@/components/ui/DesktopAppChrome'
import { DESKTOP_APP_BOOT } from '@/lib/desktop-app'

const SITE = 'https://www.torchengineer.com'
const TITLE = 'Torch – Where Technology Meets Fire'
const DESC =
  'Torch is an IT engineering company in Jakarta: network infrastructure, cybersecurity, software and web development, and AI solutions for your business.'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: TITLE, template: '%s | Torch' },
  description: DESC,
  keywords: ['jasa IT Jakarta', 'instalasi jaringan', 'keamanan siber', 'pembuatan website', 'pengembangan software', 'solusi AI', 'IT engineering Indonesia', 'networking', 'cybersecurity'],
  authors: [{ name: 'Torch Engineer', url: SITE }],
  creator: 'Torch Engineer',
  publisher: 'Torch Engineer',
  category: 'technology',
  formatDetection: { telephone: false, email: false, address: false },
  verification: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION ? { google: process.env.NEXT_PUBLIC_GOOGLE_VERIFICATION } : undefined,
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  openGraph: { type: 'website', url: SITE, locale: 'en_US', alternateLocale: ['id_ID'], title: TITLE, description: DESC, images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'Torch | IT Engineering Solutions' }], siteName: 'Torch Engineer' },
  twitter: { card: 'summary_large_image', title: TITLE, description: DESC, images: [{ url: '/og-image.png', alt: 'Torch | IT Engineering Solutions' }] },
  ...SITE_PWA,
  icons: SITE_ICONS,
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#000000',
}

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': ['Organization', 'ProfessionalService'],
      '@id': `${SITE}/#organization`,
      name: 'Torch Engineer',
      alternateName: ['Torch', 'torchengineer'],
      url: SITE,
      logo: { '@type': 'ImageObject', url: `${SITE}/icon-512.png`, width: 512, height: 512 },
      image: `${SITE}/og-image.png`,
      description: DESC,
      email: 'support@torchengineer.com',
      telephone: '+6285121661116',
      slogan: 'Engineering Solutions. Empowering Business.',
      address: { '@type': 'PostalAddress', addressLocality: 'Jakarta', addressCountry: 'ID' },
      areaServed: { '@type': 'Country', name: 'Indonesia' },
      knowsLanguage: ['id', 'en'],
      knowsAbout: ['Network infrastructure', 'Cybersecurity', 'Software development', 'Web development', 'AI automation', 'Data erasure hardware'],
      contactPoint: [{ '@type': 'ContactPoint', contactType: 'customer support', email: 'support@torchengineer.com', telephone: '+6285121661116', availableLanguage: ['id', 'en'] }],
      sameAs: ['https://www.linkedin.com/company/107182268', 'https://www.instagram.com/torch.engineer'],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: 'Torch Engineer',
      inLanguage: ['id', 'en'],
      publisher: { '@id': `${SITE}/#organization` },
    },
  ],
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="dark" suppressHydrationWarning>
      <head>
        {/* set theme before first paint (dark by default) to avoid a flash */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('torch_theme');document.documentElement.dataset.theme=t==='light'?'light':'dark';if(t==='light'){var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content','#ffffff')}}catch(e){}` }} />
        {/* language guard: pre-paint, hide the page until the language is applied (avoids a flash of English for visitors who chose Indonesian).
            Failsafe: revealed after 1.5s; without JS the attribute is never set, so the page stays visible. Detection logic itself lives in LanguageContext.tsx */}
        <script dangerouslySetInnerHTML={{ __html: `try{var d=document.documentElement;d.setAttribute('data-lang-pending','');setTimeout(function(){d.removeAttribute('data-lang-pending')},1500)}catch(e){}` }} />
        {/* installed desktop app only (display-mode standalone on a desktop OS): marks <html data-app="desktop"> before first paint so the native-app layout
            has no flash. Does nothing in a browser tab, on a phone or a tablet. Details: lib/desktop-app.ts, globals.css "Desktop app (installed PWA)" */}
        <script dangerouslySetInnerHTML={{ __html: DESKTOP_APP_BOOT }} />
      </head>
      <body>
        {/* Google tag from Google Ads (Goals > Conversions > Google tag). Loaded once, on every page. Set in src/lib/ads.ts */}
        {GADS_TAG_READY && (
          <>
            <Script
              src={GADS_TAG_ID.startsWith('GTM-') ? `https://www.googletagmanager.com/gtm.js?id=${GADS_TAG_ID}` : `https://www.googletagmanager.com/gtag/js?id=${GADS_TAG_ID}`}
              strategy="afterInteractive"
            />
            <Script id="google-tag" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());${GADS_TAG_ID.startsWith('GTM-') ? '' : `gtag('config','${GADS_TAG_ID}');`}`}
            </Script>
          </>
        )}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {/* Meta Pixel */}
        <Script id="meta-pixel" strategy="lazyOnload">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','856634880747293');fbq('track','PageView');`}
        </Script>
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img height="1" width="1" style={{ display: 'none' }} alt="" src="https://www.facebook.com/tr?id=856634880747293&ev=PageView&noscript=1" />
        </noscript>
        <LanguageProvider>{children}<MobileChrome /><SearchHighlight /><ReadTracker /><BackToCommand /><WhatsAppButton /><AdsTracker /><PwaRegister /><DesktopAppChrome /><WatchtowerAppFrame /></LanguageProvider>
      </body>
    </html>
  )
}