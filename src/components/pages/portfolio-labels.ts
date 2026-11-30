// Category names shown on the portfolio. The portfolio has ONE category on purpose: Website.
// Every project's "category" in its JSON must be `web` (an unknown key is shown as typed).
export const CATEGORIES: Record<string, { en: string; id: string }> = {
  web: { en: 'Website', id: 'Website' },
}
export const categoryLabel = (k: string, locale: 'en' | 'id') => CATEGORIES[k]?.[locale] ?? k
