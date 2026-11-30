'use client'

import './globals.css'
import { GlobalErrorView } from '@/components/pages/StatusViews'

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <head>
        <title>Torch</title>
        {/* same pre-paint theme as the root layout */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem('torch_theme');document.documentElement.dataset.theme=t==='light'?'light':'dark'}catch(e){}` }} />
      </head>
      <body>
        <GlobalErrorView error={error} reset={reset} />
      </body>
    </html>
  )
}
