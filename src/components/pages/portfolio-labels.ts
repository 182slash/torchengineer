// Category names shown on the portfolio. The "category" in a project's JSON must be one of these keys
// (an unknown key is shown as typed). Add a line here to add a category.
export const CATEGORIES: Record<string, { en: string; id: string }> = {
  web: { en: 'Website', id: 'Website' },
  ecommerce: { en: 'E-commerce', id: 'E-commerce' },
  app: { en: 'Software', id: 'Perangkat lunak' },
  network: { en: 'Network', id: 'Jaringan' },
  security: { en: 'Cybersecurity', id: 'Keamanan siber' },
  data: { en: 'Data & BI', id: 'Data & BI' },
  ai: { en: 'AI & automation', id: 'AI & otomasi' },
}
export const categoryLabel = (k: string, locale: 'en' | 'id') => CATEGORIES[k]?.[locale] ?? k
