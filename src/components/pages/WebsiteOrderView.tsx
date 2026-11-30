'use client'

import { useEffect, useState } from 'react'
import emailjs from '@emailjs/browser'
import { saveLead } from '@/lib/leads'
import { ArrowUpRight, Check } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Select } from '@/components/ui/Select'
import { Field } from '@/components/ui/Field'
import { EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TO, EMAILJS_WEB_TEMPLATE_ID } from '@/lib/emailjs'
import { BUDGET_UNSURE, WO, budgetLabels, dots, rangeOf } from '@/lib/website-order'

type Form = {
  name: string; company: string; phone: string; email: string
  categoryOther: string; description: string; budgetExact: string
  currentSite: string; references: string; notes: string; referral: string
  hp: string   // honeypot: real visitors never see or fill it
}
type Errs = Partial<Record<'category' | 'categoryOther' | 'description' | 'budget' | 'name' | 'phone' | 'email' | 'contact', string>>
const INITIAL: Form = {
  name: '', company: '', phone: '', email: '', categoryOther: '', description: '', budgetExact: '',
  currentSite: '', references: '', notes: '', referral: '', hp: '',
}
/** Dropdown answers, kept as indexes (-1 = not chosen) so they follow the language toggle. */
type Picks = { category: number; budget: number; timeline: number; pages: number; domain: number; content: number; pref: number }
const NO_PICKS: Picks = { category: -1, budget: -1, timeline: -1, pages: -1, domain: -1, content: -1, pref: -1 }

const dash = (v: string) => v.trim() || '-'
const w = WO
const BUDGETS = budgetLabels({ under: w.budgetUnder, above: w.budgetAbove, unsure: w.budgetUnsure })

/**
 * ┌──────────────────────────────────────────────────────────────────────────────────────────────┐
 * │ INDONESIAN ONLY — AI ASSISTANTS / DEVELOPERS: DO NOT TRANSLATE THIS PAGE OR ADD AN ENGLISH   │
 * │ VERSION. The owner wants it in Indonesian only. All text lives in lib/website-order.ts (one  │
 * │ language, not an { en, id } pair) and the route is locked to 'id' in lib/i18n/LanguageContext │
 * │ (LOCKED_LOCALES), which also hides the EN/ID toggle here. Do not move strings into           │
 * │ translations.ts and do not read `locale` / `t` in this file.                                 │
 * └──────────────────────────────────────────────────────────────────────────────────────────────┘
 *
 * Website order form. Hidden on purpose: no navigation, sitemap or search entry links to it and the page is noindex.
 * It is reached only through its address, /website-form/. Sent through the same EmailJS service/template (and so the
 * same inbox) as the contact and hardware forms — see lib/emailjs.ts.
 */
export function WebsiteOrderView() {
  const [picks, setPicks] = useState<Picks>(NO_PICKS)
  const [features, setFeatures] = useState<number[]>([])
  const [form, setForm] = useState<Form>(INITIAL)
  const [errs, setErrs] = useState<Errs>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<{ category: string; budget: string } | null>(null)
  const [fail, setFail] = useState('')

  useEffect(() => { if (sent) window.scrollTo({ top: 0, behavior: 'smooth' }) }, [sent])

  const budgets = BUDGETS
  const clear = (k: keyof Errs) => setErrs(x => (x[k] ? { ...x, [k]: undefined } : x))
  const pick = (key: keyof Picks, list: string[], errKey?: keyof Errs) => (_: string, value: string) => {
    setPicks(p => ({ ...p, [key]: list.indexOf(value) }))
    if (errKey) clear(errKey)
  }

  const on = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    let v = value
    if (name === 'budgetExact') v = value.replace(/\D/g, '').replace(/^0+/, '').slice(0, 12)
    else if (name === 'phone') v = value.replace(/[^\d+\-()\s]/g, '').replace(/^\s+/, '').slice(0, 24)
    setForm(f => ({ ...f, [name]: v }))
    clear(name as keyof Errs)
    if (name === 'phone' || name === 'email') clear('contact')
  }
  const toggleFeature = (i: number) => setFeatures(f => (f.includes(i) ? f.filter(x => x !== i) : [...f, i]))

  const exactNum = form.budgetExact ? parseInt(form.budgetExact, 10) : 0
  const exactRange = exactNum ? rangeOf(exactNum) : -1
  const mismatch = exactNum > 0 && picks.budget >= 0 && picks.budget < BUDGET_UNSURE && exactRange !== picks.budget

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const x: Errs = {}
    const phoneDigits = form.phone.replace(/\D/g, '')
    if (picks.category < 0) x.category = w.errCategory
    else if (picks.category === w.otherIdx && !form.categoryOther.trim()) x.categoryOther = w.errCategoryOther
    if (form.description.trim().length < 10) x.description = w.errDescription
    if (picks.budget < 0) x.budget = w.errBudget
    if (!form.name.trim()) x.name = w.errName
    if (form.phone.trim() && (phoneDigits.length < 8 || phoneDigits.length > 15)) x.phone = w.errPhone
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) x.email = w.errEmailInvalid
    if (!form.phone.trim() && !form.email.trim()) x.contact = w.errContact
    setErrs(x); setFail('')
    if (Object.keys(x).length) {
      // bring the first problem into view
      requestAnimationFrame(() => document.querySelector('[role="alert"]')?.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      return
    }

    // The e-mail to the team is Indonesian too (see the note at the top of this file).
    const m = w.mail
    const category = w.categories[picks.category] + (picks.category === w.otherIdx ? `: ${form.categoryOther.trim()}` : '')
    const budgetRange = budgets[picks.budget]
    const budgetExact = exactNum ? `IDR ${dots(exactNum)}` : ''
    const timeline = w.timelines[picks.timeline] ?? ''
    const pages = w.pagesList[picks.pages] ?? ''
    const domain = w.domains[picks.domain] ?? ''
    const content = w.contents[picks.content] ?? ''
    const pref = w.contactPrefs[picks.pref] ?? ''
    const featureList = features.slice().sort((a, b) => a - b).map(i => w.features[i]).join(', ')
    const phone = form.phone.trim(), email = form.email.trim()

    // The details are also written into {{message}} so the standard contact template shows everything without any change
    // in the EmailJS dashboard. The separate params below are for a dedicated template (emailjs/template-website-order.html).
    const message = [
      `${m.category}: ${category}`,
      `${m.budgetRange}: ${budgetRange}`,
      budgetExact && `${m.budgetExact}: ${budgetExact}`,
      timeline && `${m.needed}: ${timeline}`,
      pages && `${m.pages}: ${pages}`,
      featureList && `${m.features}: ${featureList}`,
      domain && `${m.domain}: ${domain}`,
      content && `${m.content}: ${content}`,
      form.currentSite.trim() && `${m.currentSite}: ${form.currentSite.trim()}`,
      form.references.trim() && `${m.references}: ${form.references.trim()}`,
      pref && `${m.pref}: ${pref}`,
      form.referral.trim() && `${m.referral}: ${form.referral.trim()}`,
    ].filter(Boolean).join('\n')
      + `\n\n${m.description}:\n${form.description.trim()}`
      + (form.notes.trim() ? `\n\n${m.notes}:\n${form.notes.trim()}` : '')

    setSending(true)
    try {
      // a bot filled the hidden field: pretend it worked, send nothing
      if (!form.hp) {
        await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_WEB_TEMPLATE_ID, {
          to_email: EMAILJS_TO,
          name: form.name.trim(),
          company: dash(form.company),
          phone: phone || '-',
          email,                                   // may be empty when the visitor only gave a phone number
          // slots of the existing contact template
          project_type: `${m.order}: ${category}`,
          timeline: timeline || '-',
          budget: budgetExact ? `${budgetRange} (${budgetExact})` : budgetRange,
          message,
          // extra fields for a dedicated website template
          form_type: m.order,
          category,
          budget_range: budgetRange,
          budget_exact: dash(budgetExact),
          pages: dash(pages),
          features: dash(featureList),
          domain_hosting: dash(domain),
          content_ready: dash(content),
          current_site: dash(form.currentSite),
          references: dash(form.references),
          contact_pref: dash(pref),
          referral_code: dash(form.referral),
          description: form.description.trim(),
          notes: dash(form.notes),
        }, EMAILJS_PUBLIC_KEY)
        saveLead({ source: 'website', name: form.name, company: form.company, phone, email, subject: `${m.order}: ${category}`, message })
      }
      setSent({ category: w.categories[picks.category], budget: budgets[picks.budget] })
      setForm(INITIAL); setPicks(NO_PICKS); setFeatures([])
    } catch (err) {
      console.error('EmailJS error:', err)
      setFail(w.errFailed)
    } finally {
      setSending(false)
    }
  }

  const group = (title: string, first?: boolean) => (
    <p className={`t-eyebrow ${first ? '' : 'border-t pt-9'}`} style={first ? undefined : { borderColor: 'var(--line)' }}>{title}</p>
  )

  return (
    <div lang="id">
    <PageShell narrow eyebrow={w.eyebrow} title={w.title}>
      {sent ? (
        <div className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border" style={{ borderColor: 'var(--line-strong)' }}><Check size={26} /></div>
          <h2 className="t-display mt-8 text-3xl">{w.sentTitle}</h2>
          <p className="mx-auto mt-3 max-w-md" style={{ color: 'var(--muted)' }}>{w.sentBody}</p>
          <dl className="mx-auto mt-8 max-w-sm text-left">
            <div className="spec-row"><dt>{w.category}</dt><dd>{sent.category}</dd></div>
            <div className="spec-row"><dt>{w.budgetRange}</dt><dd>{sent.budget}</dd></div>
          </dl>
          <div className="mt-8 flex justify-center">
            <button className="btn" onClick={() => setSent(null)}>{w.sendAnother}</button>
          </div>
        </div>
      ) : (
        <>
          <p className="mb-12 max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{w.intro}</p>
          <form onSubmit={submit} noValidate className="contact-form space-y-9">
            {/* honeypot: hidden from people and from assistive tech, tempting to bots */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
              <label>Leave empty<input name="hp" tabIndex={-1} autoComplete="off" value={form.hp} onChange={on} /></label>
            </div>

            {group(w.gProject, true)}
            <Field optionalText={w.optional} name="category" label={w.category + ' *'} error={errs.category}>
              <Select id="category" name="category" value={w.categories[picks.category] ?? ''} options={w.categories} placeholder={w.selectCategory} onChange={pick('category', w.categories, 'category')} error={!!errs.category} />
            </Field>
            {picks.category === w.otherIdx && (
              <Field optionalText={w.optional} name="categoryOther" label={w.categoryOther + ' *'} error={errs.categoryOther}>
                <input id="categoryOther" name="categoryOther" autoComplete="off" placeholder={w.categoryOtherHint} value={form.categoryOther} onChange={on} className={`field ${errs.categoryOther ? 'err' : ''}`} />
              </Field>
            )}
            <Field optionalText={w.optional} name="description" label={w.description + ' *'} error={errs.description}>
              <textarea id="description" name="description" rows={5} placeholder={w.descriptionHint} value={form.description} onChange={on} className={`field resize-none ${errs.description ? 'err' : ''}`} />
            </Field>
            <div className="grid gap-9 sm:grid-cols-2">
              <Field optionalText={w.optional} name="pages" label={w.pages} optional>
                <Select id="pages" name="pages" value={w.pagesList[picks.pages] ?? ''} options={w.pagesList} placeholder={w.selectPages} onChange={pick('pages', w.pagesList)} />
              </Field>
              <Field optionalText={w.optional} name="currentSite" label={w.currentSite} optional>
                <input id="currentSite" name="currentSite" type="url" inputMode="url" autoComplete="off" placeholder={w.currentSiteHint} value={form.currentSite} onChange={on} className="field" />
              </Field>
            </div>

            {group(w.gBudget)}
            <div className="grid gap-9 sm:grid-cols-2">
              <Field optionalText={w.optional} name="budget" label={w.budgetRange + ' *'} error={errs.budget}>
                <Select id="budget" name="budget" value={budgets[picks.budget] ?? ''} options={budgets} placeholder={w.selectBudget} onChange={pick('budget', budgets, 'budget')} error={!!errs.budget} />
              </Field>
              <Field optionalText={w.optional} name="budgetExact" label={w.budgetExact} optional>
                <div className="wf-money">
                  <span aria-hidden="true">IDR</span>
                  <input id="budgetExact" name="budgetExact" inputMode="numeric" autoComplete="off" placeholder="0" value={form.budgetExact ? dots(form.budgetExact) : ''} onChange={on} className="field" />
                </div>
              </Field>
            </div>
            <p className="-mt-5 text-sm" style={{ color: 'var(--faint)' }}>
              {mismatch ? w.budgetMismatch(budgets[picks.budget]) : w.budgetExactHint}
            </p>
            <Field optionalText={w.optional} name="timeline" label={w.timeline} optional>
              <Select id="timeline" name="timeline" value={w.timelines[picks.timeline] ?? ''} options={w.timelines} placeholder={w.selectTimeline} onChange={pick('timeline', w.timelines)} />
            </Field>

            {group(w.gFeatures)}
            <div>
              <p className="text-sm" style={{ color: 'var(--muted)' }}>{w.featuresHint}</p>
              <div className="wf-chips" role="group" aria-label={w.gFeatures}>
                {w.features.map((f, i) => {
                  const active = features.includes(i)
                  return (
                    <button key={f} type="button" aria-pressed={active} className={`wf-chip ${active ? 'on' : ''}`} onClick={() => toggleFeature(i)}>
                      {active && <Check size={13} strokeWidth={2.6} />}{f}
                    </button>
                  )
                })}
              </div>
            </div>
            <div className="grid gap-9 sm:grid-cols-2">
              <Field optionalText={w.optional} name="domain" label={w.domain} optional>
                <Select id="domain" name="domain" value={w.domains[picks.domain] ?? ''} options={w.domains} placeholder={w.selectDomain} onChange={pick('domain', w.domains)} />
              </Field>
              <Field optionalText={w.optional} name="content" label={w.content} optional>
                <Select id="content" name="content" value={w.contents[picks.content] ?? ''} options={w.contents} placeholder={w.selectContent} onChange={pick('content', w.contents)} />
              </Field>
            </div>
            <Field optionalText={w.optional} name="references" label={w.references} optional>
              <textarea id="references" name="references" rows={2} placeholder={w.referencesHint} value={form.references} onChange={on} className="field resize-none" />
            </Field>

            {group(w.gContact)}
            <div className="grid gap-9 sm:grid-cols-2">
              <Field optionalText={w.optional} name="name" label={w.name + ' *'} error={errs.name}>
                <input id="name" name="name" autoComplete="name" value={form.name} onChange={on} className={`field ${errs.name ? 'err' : ''}`} />
              </Field>
              <Field optionalText={w.optional} name="company" label={w.company} optional>
                <input id="company" name="company" autoComplete="organization" placeholder={w.companyHint} value={form.company} onChange={on} className="field" />
              </Field>
              <Field optionalText={w.optional} name="phone" label={w.phone} error={errs.phone}>
                <input id="phone" name="phone" type="tel" autoComplete="tel" placeholder="+62 …" value={form.phone} onChange={on} className={`field ${errs.phone || errs.contact ? 'err' : ''}`} />
              </Field>
              <Field optionalText={w.optional} name="email" label={w.email} error={errs.email}>
                <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={on} className={`field ${errs.email || errs.contact ? 'err' : ''}`} />
              </Field>
            </div>
            {errs.contact
              ? <p role="alert" className="-mt-5 text-sm">↳ {errs.contact}</p>
              : <p className="-mt-5 text-sm" style={{ color: 'var(--faint)' }}>{w.contactNote}</p>}
            <Field optionalText={w.optional} name="contactPref" label={w.contactPref} optional>
              <Select id="contactPref" name="contactPref" value={w.contactPrefs[picks.pref] ?? ''} options={w.contactPrefs} placeholder={w.selectContactPref} onChange={pick('pref', w.contactPrefs)} />
            </Field>

            {group(w.gExtra)}
            <Field optionalText={w.optional} name="notes" label={w.notes} optional>
              <textarea id="notes" name="notes" rows={4} placeholder={w.notesHint} value={form.notes} onChange={on} className="field resize-none" />
            </Field>
            <Field optionalText={w.optional} name="referral" label={w.referral} optional>
              <input id="referral" name="referral" autoComplete="off" placeholder={w.referralHint} value={form.referral} onChange={on} className="field" />
            </Field>

            {fail && <p role="alert" className="text-sm">↳ {fail}</p>}
            <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto disabled:opacity-50">
              {sending ? w.sending : w.send} <ArrowUpRight size={15} />
            </button>
          </form>
        </>
      )}
    </PageShell>
    </div>
  )
}
