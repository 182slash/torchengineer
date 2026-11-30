# SHARED-CODE.md

torch-main and torch-content are two Next.js apps that must look identical (header, clock, search, theme, language).
So the "shell" is **duplicated**. If you change one of these files in one repo, make the same change in the other.

## A. Files that differ on purpose (edit BOTH, keep the differences)

| File | Why it differs |
|---|---|
| `src/lib/zones.ts` | only the line `THIS_ZONE` (`'main'` vs `'content'`). Also `CONTENT_PREFIXES` must match `contentPrefixes` in torch-main `zones.config.json`. |
| `src/lib/tools-source.ts` | main: static fallback list + live `/tools/index.json`. content: the static `TOOLS` list. Same exported API (`useToolList`, `ToolItem`). |
| `src/lib/search-index.ts` | main: core pages + services. content: archive / hardware / articles / tools. |
| `src/lib/i18n/translations.ts` | main has no `archive`, `hardware`, `articles`. content has only the keys it uses (`nav`, `hub`, `legal`, `contactPage`, `search`, `status`, `languageToggle`, `archive`, `hardware`, `articles`). Shared keys (`nav`, `hub`, `legal`, `search`, ...) must stay equal. Do not change texts. |

## B. Files that must stay byte-identical (copy from one repo to the other)

Run `diff -r` on these after any change:

```
postcss.config.js
public/favicon.ico
public/favicon.svg
public/og-image.png
public/torch-logo.png
src/app/error.tsx
src/app/global-error.tsx
src/app/globals.css
src/app/layout.tsx
src/app/loading.tsx
src/app/not-found.tsx
src/components/pages/StatusViews.tsx
src/components/seo/JsonLd.tsx
src/components/ui/AdsTracker.tsx
src/components/ui/BackToCommand.tsx
src/components/ui/Clock.tsx
src/components/ui/DesktopAppChrome.tsx
src/components/ui/Field.tsx
src/components/ui/InstallApp.tsx
src/components/ui/LanguageToggle.tsx
src/components/ui/MobileChrome.tsx
src/components/ui/PageShell.tsx
src/components/ui/PageSideNav.tsx
src/components/ui/PixelRobot.tsx
src/components/ui/PwaRegister.tsx
src/components/ui/ReadTracker.tsx
src/components/ui/ReadsCounter.tsx
src/components/ui/SearchBar.tsx
src/components/ui/SearchHighlight.tsx
src/components/ui/Select.tsx
src/components/ui/ThemeToggle.tsx
src/components/ui/ToolGlyph.tsx
src/components/ui/ToolIcons.tsx
src/components/ui/VisitsCounter.tsx
src/components/ui/WatchtowerAppFrame.tsx
src/components/ui/WhatsAppButton.tsx
src/components/ui/ZoneLink.tsx
src/components/ui/mechanism/shared.ts
src/lib/admin-auth.ts
src/lib/admin-data.ts
src/lib/ads.ts
src/lib/billing-config.ts
src/lib/billing.ts
src/lib/desktop-app.ts
src/lib/emailjs.ts
src/lib/i18n/LanguageContext.tsx
src/lib/leads.ts
src/lib/orb-bridge.ts
src/lib/pwa.ts
src/lib/reads-seed.ts
src/lib/reads.ts
src/lib/seo.ts
src/lib/theme-halftone.ts
src/lib/watchtower-modules.ts
tailwind.config.ts
tsconfig.json
```

Highlights: `layout.tsx`, `globals.css`, `LanguageContext.tsx` (`LOCKED_LOCALES`), `PageShell`, `PageSideNav`, `SearchBar`, `Clock`, `ThemeToggle`, `ZoneLink`, `MobileChrome`, `lib/reads*.ts`, `lib/seo.ts`, `lib/emailjs.ts`, `lib/leads.ts`, `lib/constants.ts`, `lib/pwa.ts`, `tailwind.config.ts`, `postcss.config.js`.

## C. Type-only copies

`torch-main/src/lib/content-types.ts` (ArticleMeta, ProjectMeta, ContentMeta, ContentNames) mirrors `ArticleMeta` / `ProjectMeta` in torch-content `src/lib/articles.ts` / `archive.ts`, and the JSON shapes of the three feeds in `src/app/zone-content/*` and `src/app/tools/index.json`. If you change those shapes, update the type + `lib/content-live.ts` / `lib/tools-source.ts` in torch-main.

## D. Standalone-only copies in torch-content/public

`torch-logo.png`, `favicon.*`, `og-image.png`. In production these URLs are served by torch-main; the copies only make `npm run dev` of torch-content look right.

## E. Portfolio link (added with /portfolio/)
The "Portfolio" nav link touches shared files, so it is in BOTH repos: `src/lib/i18n/translations.ts` (`nav.portfolio`), `src/components/ui/MobileChrome.tsx`, `src/components/pages/StatusViews.tsx`. The portfolio pages themselves exist only in torch-main (`ControlCenter.tsx` and `LegalViews.tsx` are main-only).
