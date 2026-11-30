import type { ToolItem } from '@/lib/tools-source'

/** A tool's icon: the lucide component when we have it, otherwise the SVG markup served by torch-content (/tools/index.json). */
export function ToolGlyph({ tool, size = 16, strokeWidth = 1.6 }: { tool: ToolItem; size?: number; strokeWidth?: number }) {
  const { Icon, svg } = tool
  if (Icon) return <Icon size={size} strokeWidth={strokeWidth} aria-hidden="true" />
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg ?? '' }} />
  )
}
