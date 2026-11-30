# Project Archive Expansion

This update adds five bilingual archive concepts, each with its own animated, interactive SVG mechanism explainer:

- SignalDesk — AI incident response
- FlowPilot — workflow automation
- FleetPulse — fleet and route intelligence
- CarePath — clinic administration and coordination
- GridSense — building energy intelligence

The archive contains 12 projects in total. Each new explainer has five selectable stages, automatic playback, responsive horizontal diagram scrolling, and reduced-motion support. The illustrations use simulated activity data.

## Build and deploy

Run `npm ci` and `npm run build` from the project root. The static export is generated in `out/`. Upload the contents of `out/` to static hosting, or deploy the source through the connected Vercel project so Vercel rebuilds the site.

The previous `out/` folder is intentionally omitted from this source bundle because it was built before these routes were added; deploying that old export would not include the new projects.

## Latest update

- **AI-Powered Investigation** added as project #13 (`src/content/projects/ai-investigation-system.json`, presented as a concept; no client or brand name) with a graph-view animated illustration (`src/components/ui/mechanism/IntelGraphScene.tsx`).
- **Site search** (desktop only, `src/components/ui/SearchBar.tsx`): searches every page, article, project and product in EN + ID via `/search-index.json` (built from the same content at export time). Enter or click opens the page and highlights the keyword. Shortcut: `/` or Ctrl/⌘+K.
- **Clock** now sits top-right on every desktop page; the millisecond counter sweeps 000 → 666 each second.
- **Real-Time Data Integration Dashboard** added as a project (`src/content/projects/real-time-data-integration-dashboard.json`) with its own animated illustration (`DataFlowScene.tsx`).
