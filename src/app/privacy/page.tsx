import { PrivacyView } from '@/components/pages/LegalViews'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Privacy Policy',
  description: 'How Torch collects, uses and protects information on this site.',
  path: '/privacy/',
})
export default function Page() { return <PrivacyView /> }
