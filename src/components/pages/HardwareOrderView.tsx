'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import emailjs from '@emailjs/browser'
import { saveLead } from '@/lib/leads'
import { ArrowRight, ArrowUpRight, Check } from 'lucide-react'
import { PageShell } from '@/components/ui/PageShell'
import { Select } from '@/components/ui/Select'
import { Field } from '@/components/ui/Field'
import { HwImage } from '@/components/ui/HwImage'
import { useLanguage } from '@/lib/i18n/LanguageContext'
import { CATEGORIES, PRODUCTS, getProduct, thumbImage, type Product } from '@/lib/hardware'
import { EMAILJS_HW_TEMPLATE_ID, EMAILJS_PUBLIC_KEY, EMAILJS_SERVICE_ID, EMAILJS_TO } from '@/lib/emailjs'
import { SITE } from '@/lib/seo'

type Form = { name: string; company: string; phone: string; email: string; quantity: string; delivery: string; notes: string }
type Errs = Partial<Record<keyof Form | 'product', string>>
const INITIAL: Form = { name: '', company: '', phone: '', email: '', quantity: '1', delivery: '', notes: '' }

const dash = (v: string) => v.trim() || '-'

/** "MEG16 · Multi-Interface Data Eraser" — the text shown in the dropdown and the summary. */
const productLabel = (p: Product, locale: 'en' | 'id') => `${p.model} · ${p.name[locale]}`

/**
 * Hardware order / quotation request.
 *
 * Reached from the "Ask about this product" button on a product page as /hardware/order/?product=<slug>; that product is
 * preselected and can be swapped in the dropdown. Sent through the same EmailJS service/template (and so the same inbox)
 * as the contact form — see lib/emailjs.ts.
 */
export function HardwareOrderView() {
  const { t, locale } = useLanguage()
  const h = t.hardware
  const o = h.order
  const c = t.contactPage

  const [slug, setSlug] = useState('')
  const [requestIdx, setRequestIdx] = useState(0)   // choices are kept as indexes so they follow the language toggle
  const [useIdx, setUseIdx] = useState(-1)
  const [needIdx, setNeedIdx] = useState(-1)
  const [form, setForm] = useState<Form>(INITIAL)
  const [errs, setErrs] = useState<Errs>({})
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [fail, setFail] = useState('')

  // preselect the product from ?product=<slug> (read on the client: the site is a static export)
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('product')?.trim().toLowerCase()
    const hit = q ? PRODUCTS.find(p => p.slug === q || p.model.toLowerCase() === q) : undefined
    if (hit) setSlug(hit.slug)
  }, [])

  const product = slug ? getProduct(slug) : undefined
  const productOptions = useMemo(() => PRODUCTS.map(p => productLabel(p, locale)), [locale])
  const clear = (k: keyof Errs) => { if (errs[k]) setErrs(x => ({ ...x, [k]: undefined })) }

  const on = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setForm(f => ({ ...f, [name]: name === 'quantity' ? value.replace(/\D/g, '').slice(0, 4) : value }))
    clear(name as keyof Errs)
  }
  const pickProduct = (_: string, value: string) => {
    const p = PRODUCTS[productOptions.indexOf(value)]
    if (p) { setSlug(p.slug); clear('product') }
  }
  const pickFrom = (list: string[], set: (i: number) => void) => (_: string, value: string) => set(list.indexOf(value))

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const qty = parseInt(form.quantity, 10)
    const x: Errs = {}
    if (!product) x.product = o.errProduct
    if (!qty || qty < 1) x.quantity = o.errQuantity
    if (!form.name.trim()) x.name = c.errName
    if (!form.email.trim()) x.email = c.errEmail
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) x.email = c.errEmailInvalid
    setErrs(x); setFail('')
    if (Object.keys(x).length || !product) return

    const request = o.requests[requestIdx] ?? ''
    const use = o.uses[useIdx] ?? ''
    const need = o.needByOptions[needIdx] ?? ''
    const productText = `${product.model} · ${product.name.en}`
    const productUrl = `${SITE}/hardware/${product.slug}/`

    // The details are also written into {{message}} so the standard contact template shows everything without any change
    // in the EmailJS dashboard. The separate params below are for a dedicated template (emailjs/template-hardware-order.html).
    const message = [
      `Product: ${productText}`,
      `Product page: ${productUrl}`,
      `Quantity: ${qty} ${qty === 1 ? 'unit' : 'units'}`,
      `Request type: ${request}`,
      use && `Intended use: ${use}`,
      form.delivery.trim() && `Delivery: ${form.delivery.trim()}`,
      need && `Needed by: ${need}`,
    ].filter(Boolean).join('\n') + (form.notes.trim() ? `\n\nAdditional requirements:\n${form.notes.trim()}` : '')

    setSending(true)
    try {
      await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_HW_TEMPLATE_ID, {
        to_email: EMAILJS_TO,
        name: form.name.trim(),
        company: dash(form.company),
        phone: dash(form.phone),
        email: form.email.trim(),
        // slots of the existing contact template
        project_type: `Hardware order: ${product.model}`,
        timeline: need || '-',
        budget: need,   // same legacy compatibility field the contact form sends
        message,
        // extra fields for a dedicated hardware template
        form_type: 'Hardware order',
        product: productText,
        product_model: product.model,
        product_url: productUrl,
        quantity: String(qty),
        request_type: request,
        intended_use: dash(use),
        delivery_location: dash(form.delivery),
        need_by: dash(need),
        notes: dash(form.notes),
      }, EMAILJS_PUBLIC_KEY)
      saveLead({ source: 'hardware', name: form.name, company: form.company, phone: form.phone, email: form.email, subject: `Hardware order: ${product.model}`, message })
      setSent(true)
      setForm(INITIAL); setRequestIdx(0); setUseIdx(-1); setNeedIdx(-1)   // the product stays selected for "Send another"
    } catch (err) {
      console.error('EmailJS error:', err)
      setFail(c.errFailed)
    } finally {
      setSending(false)
    }
  }

  return (
    <PageShell narrow eyebrow={o.eyebrow} title={o.title} footerLink={{ href: '/hardware/', label: h.back }}>
      {sent ? (
        <div className="text-center">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-full border" style={{ borderColor: 'var(--line-strong)' }}><Check size={26} /></div>
          <h2 className="t-display mt-8 text-3xl">{o.sentTitle}</h2>
          <p className="mt-3" style={{ color: 'var(--muted)' }}>{o.sentBody}</p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <button className="btn" onClick={() => setSent(false)}>{o.sendAnother}</button>
            {product && <Link href={`/hardware/${product.slug}/`} className="btn">{o.backToProduct} <ArrowRight size={14} /></Link>}
          </div>
        </div>
      ) : (
        <>
          <p className="mb-12 max-w-xl text-[1.05rem] leading-[1.8]" style={{ color: 'var(--body-text)' }}>{o.intro}</p>
          <form onSubmit={submit} noValidate className="contact-form space-y-9">
            <div>
              <Field optionalText={c.optional} name="product" label={o.product + ' *'} error={errs.product}>
                <Select id="product" name="product" value={product ? productLabel(product, locale) : ''} options={productOptions} placeholder={o.selectProduct} onChange={pickProduct} error={!!errs.product} />
              </Field>
              {product && (
                <div className="ord-product">
                  <HwImage src={thumbImage(product.slug)?.src} alt={`${product.model}, ${product.name[locale]}`} label={h.noPhoto} />
                  <div className="ord-product-body">
                    <p className="t-eyebrow">{CATEGORIES[product.category][locale]}</p>
                    <p className="hw-model sm">{product.model}</p>
                    <p className="mt-1 text-sm" style={{ color: 'var(--muted)' }}>{product.name[locale]}</p>
                    <Link href={`/hardware/${product.slug}/`} className="t-eyebrow ord-link">{o.specs} <ArrowUpRight size={13} /></Link>
                  </div>
                </div>
              )}
            </div>

            <div className="grid gap-9 sm:grid-cols-2">
              <Field optionalText={c.optional} name="quantity" label={o.quantity + ' *'} error={errs.quantity}>
                <input id="quantity" name="quantity" inputMode="numeric" autoComplete="off" value={form.quantity} onChange={on} className={`field ${errs.quantity ? 'err' : ''}`} />
              </Field>
              <Field optionalText={c.optional} name="request_type" label={o.requestType}>
                <Select id="request_type" name="request_type" value={o.requests[requestIdx] ?? ''} options={o.requests} placeholder={o.selectRequest} onChange={pickFrom(o.requests, setRequestIdx)} />
              </Field>
              <Field optionalText={c.optional} name="intended_use" label={o.use} optional>
                <Select id="intended_use" name="intended_use" value={o.uses[useIdx] ?? ''} options={o.uses} placeholder={o.selectUse} onChange={pickFrom(o.uses, setUseIdx)} />
              </Field>
              <Field optionalText={c.optional} name="need_by" label={o.needBy} optional>
                <Select id="need_by" name="need_by" value={o.needByOptions[needIdx] ?? ''} options={o.needByOptions} placeholder={o.selectNeedBy} onChange={pickFrom(o.needByOptions, setNeedIdx)} />
              </Field>
            </div>
            <Field optionalText={c.optional} name="delivery" label={o.delivery} optional>
              <input id="delivery" name="delivery" autoComplete="off" placeholder={o.deliveryHint} value={form.delivery} onChange={on} className="field" />
            </Field>

            <div className="grid gap-9 border-t pt-9 sm:grid-cols-2" style={{ borderColor: 'var(--line)' }}>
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
            </div>

            <Field optionalText={c.optional} name="notes" label={o.notes} optional>
              <textarea id="notes" name="notes" rows={4} placeholder={o.notesHint} value={form.notes} onChange={on} className="field resize-none" />
            </Field>

            {fail && <p role="alert" className="text-sm">↳ {fail}</p>}
            <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto disabled:opacity-50">
              {sending ? c.sending : o.send} <ArrowUpRight size={15} />
            </button>
          </form>
        </>
      )}
    </PageShell>
  )
}
