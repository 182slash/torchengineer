'use client'

import { Mail, Phone } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { useLanguage } from '@/lib/i18n/LanguageContext'

function Label({ children }: { children: React.ReactNode }) {
  return <h2 className="t-eyebrow mb-8 border-b pb-4" style={{ borderColor: 'var(--line-strong)', color: 'var(--fg)' }}>{children}</h2>
}

export function PartnershipView() {
  const { t } = useLanguage()
  const p = t.partnership
  return (
    <PageShell
      eyebrow={p.eyebrowHero}
      title={<>{p.headingLine1}<br /><span style={{ color: 'var(--faint)' }}>{p.headingLine2}</span></>}
    >
      <div className="space-y-24">
        <section className="grid items-end gap-10 lg:grid-cols-2">
          <div>
            <p className="t-display text-[clamp(5rem,18vw,11rem)]">45%</p>
            <p className="t-eyebrow mt-2">{p.commissionLabel}</p>
          </div>
          <div>
            <p className="text-xl font-light" >{p.subtitle}</p>
            <p className="mt-5 text-[1.02rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{p.overviewBody}</p>
            <p className="t-eyebrow mt-6">{p.statusLine}</p>
          </div>
        </section>

        <section>
          <Label>{p.whyLabel}</Label>
          <ul className="m-0 grid list-none gap-x-14 p-0 md:grid-cols-2">
            {p.why.map((w, i) => (
              <li key={i} className="flex gap-5 border-b py-6" style={{ borderColor: 'var(--line)' }}>
                <span className="t-eyebrow pt-1">0{i + 1}</span>
                <div>
                  <h3 className="text-lg font-light">{w.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--muted)' }}>{w.body}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <Label>{p.pitchLabel}</Label>
          <ol className="m-0 list-none space-y-px p-0">
            {p.pitchSteps.map((s, i) => (
              <li key={i} className="grid gap-3 border-b py-7 md:grid-cols-[120px_1fr]" style={{ borderColor: 'var(--line)' }}>
                <span className="t-eyebrow">Step 0{i + 1}</span>
                <div>
                  <h3 className="text-lg font-light">{s.title}</h3>
                  <p className="mt-2 text-[0.98rem] italic leading-relaxed" style={{ color: 'var(--body-text-soft)' }}>“{s.quote}”</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <Label>{p.matrixLabel}</Label>
          <div className="grid gap-px overflow-hidden rounded-3xl border md:grid-cols-2" style={{ borderColor: 'var(--line-strong)', background: 'var(--line-strong)' }}>
            {[{ h: p.clientReceivesLabel, l: p.clientReceives }, { h: p.youReceiveLabel, l: p.youReceive }].map((col, ci) => (
              <div key={ci} className="bg-black p-7 sm:p-9">
                <p className="t-eyebrow mb-6" style={{ color: 'var(--fg)' }}>{col.h.replace(/[\[\]]/g, '').trim()}</p>
                <ul className="m-0 list-none space-y-3.5 p-0">
                  {col.l.map(x => (
                    <li key={x} className="flex gap-3 text-[0.98rem]"><span style={{ color: 'var(--faint)' }}>·</span>{x}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="text-center">
          <h2 className="t-display text-[clamp(2rem,5vw,3.4rem)]">{p.readyTitle}</h2>
          <p className="t-eyebrow mt-4">{p.readySubtitle}</p>
          <div className="mx-auto mt-10 flex max-w-md flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
            <a className="btn btn-solid" href="mailto:support@torchengineer.com"><Mail size={15} /> support@torchengineer.com</a>
            <a className="btn" href="https://wa.me/6285121661116" target="_blank" rel="noopener noreferrer"><Phone size={15} /> 0851-2166-1116</a>
          </div>
        </section>
      </div>
    </PageShell>
  )
}
