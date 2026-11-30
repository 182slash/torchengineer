'use client'

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'

export type DropdownOption = { value: string; label: string }

type Props = {
  value: string
  options: DropdownOption[]
  onChange: (value: string) => void
  /** Accessible name (required: these controls usually have no visible label). */
  label: string
  /** Text shown when `value` matches no option (e.g. "+ Link client"). */
  placeholder?: string
  id?: string
  disabled?: boolean
  /** Compact = small pill-like trigger for table cells and toolbars. */
  compact?: boolean
  /** Trigger width utility, e.g. "w-28". Defaults to full width (or auto when compact). */
  className?: string
  /** Menu min width in px (defaults to the trigger width). */
  menuMinWidth?: number
}

/**
 * Themed dropdown that matches the global `.field` / `.dd-*` styling.
 * The menu is rendered in a portal with fixed positioning, so it is never clipped by
 * `overflow-x-auto` table wrappers and it flips upward near the bottom of the viewport.
 */
export function Dropdown({ value, options, onChange, label, placeholder, id, disabled, compact, className = '', menuMinWidth }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number; width: number; maxH: number } | null>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const listId = useId()

  const current = options.find(o => o.value === value)

  const place = useCallback(() => {
    const el = btn.current
    if (!el) return
    const r = el.getBoundingClientRect()
    const gap = 8, margin = 12
    const below = window.innerHeight - r.bottom - margin
    const above = r.top - margin
    const flip = below < 200 && above > below
    const width = Math.max(r.width, menuMinWidth ?? 0)
    const left = Math.min(Math.max(margin, r.left), Math.max(margin, window.innerWidth - width - margin))
    setPos(flip
      ? { left, bottom: window.innerHeight - r.top + gap, width, maxH: Math.min(272, above - gap) }
      : { left, top: r.bottom + gap, width, maxH: Math.min(272, below - gap) })
  }, [menuMinWidth])

  useLayoutEffect(() => { if (open) place() }, [open, place])

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => {
      const t = e.target as Node
      if (btn.current?.contains(t) || list.current?.contains(t)) return
      setOpen(false)
    }
    const close = (e: Event) => { if (!list.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    window.addEventListener('scroll', close, true)
    window.addEventListener('resize', place)
    return () => {
      document.removeEventListener('pointerdown', away)
      window.removeEventListener('scroll', close, true)
      window.removeEventListener('resize', place)
    }
  }, [open, place])

  useEffect(() => {
    if (open && active >= 0) (list.current?.children[active] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' })
  }, [open, active, pos])

  const toggle = () => {
    if (disabled) return
    setActive(Math.max(0, options.findIndex(o => o.value === value)))
    setOpen(o => !o)
  }
  const pick = (v: string) => { setOpen(false); btn.current?.focus(); if (v !== value) onChange(v) }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) { toggle(); return }
      setActive(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!open) toggle()
      else if (active >= 0) pick(options[active].value)
    } else if (e.key === 'Tab') setOpen(false)
  }

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        disabled={disabled}
        onClick={toggle}
        onKeyDown={onKey}
        className={`field dd-trigger flex items-center justify-between gap-2 text-left disabled:cursor-not-allowed disabled:opacity-50 ${compact ? 'dd-trigger-sm' : ''} ${className}`}
      >
        <span className="truncate" style={current ? undefined : { color: 'var(--faint)' }}>{current?.label ?? placeholder ?? ''}</span>
        <ChevronDown size={compact ? 14 : 16} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} style={{ color: 'var(--muted)' }} />
      </button>
      {open && pos && typeof document !== 'undefined' && createPortal(
        <ul
          ref={list}
          id={listId}
          role="listbox"
          aria-label={label}
          className="dd-pop"
          style={{ left: pos.left, top: pos.top, bottom: pos.bottom, minWidth: pos.width, maxHeight: Math.max(120, pos.maxH) }}
        >
          {options.map((o, i) => (
            <li
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onPointerDown={e => e.preventDefault()}
              onClick={() => pick(o.value)}
              onMouseEnter={() => setActive(i)}
              className={`dd-item ${i === active ? 'dd-active' : ''}`}
            >
              <span className="truncate">{o.label}</span>
              {o.value === value && <Check size={14} className="shrink-0" />}
            </li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  )
}
