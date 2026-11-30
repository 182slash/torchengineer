'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

type Props = {
  id: string
  name: string
  value: string
  options: string[]
  placeholder: string
  onChange: (name: string, value: string) => void
  error?: boolean
}

/** Styled, keyboard-accessible dropdown (replaces the native <select> popup). */
export function Select({ id, name, value, options, placeholder, onChange, error }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const listId = useId()

  useEffect(() => {
    if (!open) return
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open])

  useEffect(() => {
    if (open && active >= 0) (list.current?.children[active] as HTMLElement | undefined)?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  const toggle = () => {
    setActive(Math.max(0, options.indexOf(value)))
    setOpen(o => !o)
  }
  const pick = (v: string) => { onChange(name, v); setOpen(false) }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); return }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) { toggle(); return }
      setActive(i => (i + (e.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (!open) toggle()
      else if (active >= 0) pick(options[active])
    } else if (e.key === 'Tab') setOpen(false)
  }

  return (
    <div ref={root} className="relative">
      <input type="hidden" name={name} value={value} />
      <button
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={toggle}
        onKeyDown={onKey}
        className={`field flex items-center justify-between gap-3 text-left ${error ? 'err' : ''}`}
      >
        <span style={value ? undefined : { color: 'var(--faint)' }} className="truncate">{value || placeholder}</span>
        <ChevronDown size={16} className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} style={{ color: 'var(--muted)' }} />
      </button>
      <select
        className="dd-native"
        aria-label={placeholder}
        value={value}
        onChange={e => onChange(name, e.target.value)}
        tabIndex={-1}
      >
        <option value="" disabled>{placeholder}</option>
        {options.map(o => <option key={o} value={o}>{o}</option>)}
      </select>
      <ul
        ref={list}
        id={listId}
        role="listbox"
        className={`dd-menu ${open ? 'dd-open' : ''}`}
      >
        {options.map((o, i) => (
          <li
            key={o}
            role="option"
            aria-selected={o === value}
            onPointerDown={e => e.preventDefault()}
            onClick={() => pick(o)}
            onMouseEnter={() => setActive(i)}
            className={`dd-item ${i === active ? 'dd-active' : ''}`}
          >
            <span className="truncate">{o}</span>
            {o === value && <Check size={14} className="shrink-0" />}
          </li>
        ))}
      </ul>
    </div>
  )
}
