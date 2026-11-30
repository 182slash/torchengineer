'use client'

import Link from 'next/link'
import { useLanguage } from '@/lib/i18n/LanguageContext'

const COPY = {
  id: {
    h2a: 'Yang bisa kami bantu',
    services: [
      ['Infrastruktur jaringan', 'desain, instalasi, dan pemantauan jaringan kabel maupun nirkabel yang aman dan skalabel.'],
      ['Keamanan siber', 'VPN, firewall, penilaian kerentanan, dan penguatan sistem.'],
      ['Pengembangan software & website', 'aplikasi web dan mobile, situs perusahaan, e-commerce, serta integrasi API.'],
      ['Solusi AI & otomasi', 'otomasi alur kerja dan asisten AI untuk proses bisnis Anda.'],
      ['Data eraser & duplikator', 'perangkat penghapus data bersertifikasi untuk organisasi dan pusat data.'],
    ],
    h2b: 'Cara kerja kami',
    steps: [
      'Anda menceritakan kebutuhan lewat formulir di atas.',
      'Tim engineer kami mempelajari konteks Anda dan mengajukan pertanyaan lanjutan.',
      'Kami menyusun usulan solusi, lingkup, dan perkiraan biaya sebelum pekerjaan dimulai.',
    ],
    h2c: 'Hubungi langsung',
    direct: 'Lebih suka mengobrol? Kirim email ke',
    or: 'atau hubungi kami melalui',
    base: 'Torch Engineer berbasis di Jakarta dan melayani klien di seluruh dunia.',
    more: 'Lihat semua layanan',
  },
  en: {
    h2a: 'What we can help with',
    services: [
      ['Network infrastructure', 'design, installation and monitoring of secure, scalable wired and wireless networks.'],
      ['Cybersecurity', 'VPN, firewalls, vulnerability assessment and system hardening.'],
      ['Software & website development', 'web and mobile apps, company sites, e-commerce and API integrations.'],
      ['AI solutions & automation', 'workflow automation and AI assistants for your business processes.'],
      ['Data erasers & duplicators', 'certified data erasure hardware for organisations and data centres.'],
    ],
    h2b: 'How we work',
    steps: [
      'You tell us what you need through the form above.',
      'Our engineers study your context and ask follow-up questions.',
      'We prepare a proposed solution, scope and cost estimate before any work starts.',
    ],
    h2c: 'Reach us directly',
    direct: 'Prefer to talk? Email',
    or: 'or reach us on',
    base: 'Torch Engineer is based in Jakarta and serves clients worldwide.',
    more: 'See all services',
  },
} as const

/** Plain, crawlable context under the contact form. */
export function ContactInfo() {
  const { locale } = useLanguage()
  const c = COPY[locale]
  const muted = { color: 'var(--muted)' }
  return (
    <section className="mt-20 border-t pt-12" style={{ borderColor: 'var(--line)' }}>
      <h2 className="t-display text-[clamp(1.3rem,4vw,1.7rem)]">{c.h2a}</h2>
      <ul className="mt-5 list-none space-y-3 p-0 text-sm leading-relaxed" style={muted}>
        {c.services.map(([n, d]) => (<li key={n}><strong style={{ color: 'var(--fg)' }}>{n}</strong>: {d}</li>))}
      </ul>
      <p className="mt-4 text-sm"><Link href="/services/" className="underline underline-offset-4">{c.more}</Link></p>

      <h2 className="t-display mt-12 text-[clamp(1.3rem,4vw,1.7rem)]">{c.h2b}</h2>
      <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm leading-relaxed" style={muted}>
        {c.steps.map(s => <li key={s}>{s}</li>)}
      </ol>

      <h2 className="t-display mt-12 text-[clamp(1.3rem,4vw,1.7rem)]">{c.h2c}</h2>
      <p className="mt-5 text-sm leading-relaxed" style={muted}>
        {c.direct} <a href="mailto:support@torchengineer.com" className="underline underline-offset-4">support@torchengineer.com</a>{' '}
        {c.or} <a href="https://wa.me/6285121661116" target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">WhatsApp</a>. {c.base}
      </p>
    </section>
  )
}
