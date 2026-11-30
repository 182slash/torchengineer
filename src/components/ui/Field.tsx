/** Label + control + inline error, shared by the contact and hardware-order forms. */
export function Field({ name, label, optional, optionalText, error, children }: { name: string; label: string; optional?: boolean; optionalText: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={name} className="t-eyebrow">
        {label}{optional && <span style={{ color: 'var(--faint)' }}> ({optionalText})</span>}
      </label>
      {children}
      {error && <p className="mt-2 text-sm" role="alert">↳ {error}</p>}
    </div>
  )
}
