'use client'

import { useEffect, useRef, useState } from 'react'
import emailjs from '@emailjs/browser'
import { saveLead } from '@/lib/leads'
import { ArrowUpRight, Check } from 'lucide-react'
import { Select } from '@/components/ui/Select'
import { Field } from '@/components/ui/Field'
import { PageShell } from '@/components/ui/PageShell'
import { ContactInfo } from '@/components/seo/ContactInfo'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { GROUPS, META } from '@/components/pages/ServicesView'
import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID } from '@/lib/emailjs'

// Every discipline listed on the Services page (same order), plus "Other".
const SERVICE_KEYS = GROUPS.flatMap(g => g.items)
const PROJECT_TYPES = {
  en: [...SERVICE_KEYS.map(k => META[k].name.en), 'Other'],
  id: [...SERVICE_KEYS.map(k => META[k].name.id), 'Lainnya'],
}
const TIMELINES = {
  en: ['ASAP (within 2 weeks)', '1 month', '1–3 months', '3+ months', 'Just exploring'],
  id: ['Segera (dalam 2 minggu)', '1 bulan', '1–3 bulan', '3+ bulan', 'Baru menjajaki'],
}

type Form = { name: string; company: string; phone: string; email: string; project_type: string; timeline: string; message: string }
const INITIAL: Form = { name: '', company: '', phone: '', email: '', project_type: '', timeline: '', message: '' }

export function ContactView() {
  const { t, locale } = useLanguage()
  const c = t.contactPage
  const ref = useRef<HTMLFormElement>(null)
  const [form, setForm] = useState<Form>(INITIAL)
  const [errs, setErrs] = useState<Partial<Record<keyof Form, string>>>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [fail, setFail] = useState('')

  const on = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: value }))
    if (errs[name as keyof Form]) setErrs(x => ({ ...x, [name]: undefined }))
  }

  // keep the chosen timeline when the language switches
  useEffect(() => {
    setForm(f => {
      if (!f.timeline) return f
      const i = TIMELINES.id.indexOf(f.timeline) >= 0 ? TIMELINES.id.indexOf(f.timeline) : TIMELINES.en.indexOf(f.timeline)
      return i >= 0 && TIMELINES[locale][i] !== f.timeline ? { ...f, timeline: TIMELINES[locale][i] } : f
    })
    setForm(f => {
      if (!f.project_type) return f
      const i = PROJECT_TYPES.id.indexOf(f.project_type) >= 0 ? PROJECT_TYPES.id.indexOf(f.project_type) : PROJECT_TYPES.en.indexOf(f.project_type)
      return i >= 0 && PROJECT_TYPES[locale][i] !== f.project_type ? { ...f, project_type: PROJECT_TYPES[locale][i] } : f
    })
  }, [locale])

  const pick = (name: string, value: string) => {
    setForm(f => ({ ...f, [name]: value }))
    if (errs[name as keyof Form]) setErrs(x => ({ ...x, [name]: undefined }))
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const x: Partial<Record<keyof Form, string>> = {}
    if (!form.name.trim()) x.name = c.errName
    if (!form.email.trim()) x.email = c.errEmail
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) x.email = c.errEmailInvalid
    if (!form.project_type) x.project_type = c.errType
    if (!form.message.trim()) x.message = c.errMessage
    setErrs(x); setFail('')
    if (Object.keys(x).length || !ref.current) return
    setSending(true)
    try {
      await emailjs.sendForm(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, ref.current, EMAILJS_PUBLIC_KEY)
      saveLead({ source: 'contact', name: form.name, company: form.company, phone: form.phone, email: form.email, subject: form.project_type, message: form.message })
      setSent(true); setForm(INITIAL)
    } catch (err) {
      console.error('EmailJS error:', err)
      setFail(c.errFailed)
    } finally {
      setSending(false)
    }
  }

  return (
    <PageShell narrow eyebrow={c.eyebrow} title={c.title}>
      {sent ? (
        <div className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border" style={{ borderColor: 'var(--line-strong)' }}><Check size={26} /></div>
          <h2 className="t-display mt-8 text-3xl">{c.sentTitle}</h2>
          <p className="mt-3" style={{ color: 'var(--muted)' }}>{c.sentBody}</p>
          <button className="btn mt-8" onClick={() => setSent(false)}>{c.sendAnother}</button>
        </div>
      ) : (
        <form ref={ref} onSubmit={submit} noValidate className="contact-form space-y-9">
          <input type="hidden" name="to_email" value="support@torchengineer.com" />
          {/* Compatibility: older EmailJS templates still read {{budget}}. Remove once the dashboard template uses {{timeline}}. */}
          <input type="hidden" name="budget" value={form.timeline} />
          <div className="grid gap-9 sm:grid-cols-2">
            <Field optionalText={c.optional} name="name" label={c.name + ' *'} error={errs.name}>
              <input id="name" name="name" autoComplete="name" value={form.name} onChange={on} className={`field ${errs.name ? 'err' : ''}`} />
            </Field>
            <Field optionalText={c.optional} name="company" label={c.company} optional>
              <input id="company" name="company" autoComplete="organization" value={form.company} onChange={on} className="field" />
            </Field>
            <Field optionalText={c.optional} name="phone" label={c.phone} optional>
              <input id="phone" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={on} className="field" />
            </Field>
            <Field optionalText={c.optional} name="email" label={c.email + ' *'} error={errs.email}>
              <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={on} className={`field ${errs.email ? 'err' : ''}`} />
            </Field>
            <Field optionalText={c.optional} name="project_type" label={c.projectType + ' *'} error={errs.project_type}>
              <Select id="project_type" name="project_type" value={form.project_type} options={PROJECT_TYPES[locale]} placeholder={c.selectType} onChange={pick} error={!!errs.project_type} />
            </Field>
            <Field optionalText={c.optional} name="timeline" label={c.timeline} optional>
              <Select id="timeline" name="timeline" value={form.timeline} options={TIMELINES[locale]} placeholder={c.selectTimeline} onChange={pick} />
            </Field>
          </div>
          <Field optionalText={c.optional} name="message" label={c.message + ' *'} error={errs.message}>
            <textarea id="message" name="message" rows={5} value={form.message} onChange={on} className={`field resize-none ${errs.message ? 'err' : ''}`} />
          </Field>
          {fail && <p role="alert" className="text-sm">↳ {fail}</p>}
          <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto disabled:opacity-50">
            {sending ? c.sending : c.send} <ArrowUpRight size={15} />
          </button>
        </form>
      )}
      <ContactInfo />
    </PageShell>
  )
}
