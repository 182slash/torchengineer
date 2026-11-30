import type { Metadata } from 'next'
import { PartnershipView } from '@/components/pages/PartnershipView'

export const metadata: Metadata = {
  title: 'Partnership Program | Torch IT Engineering',
  description: 'Join the Torch Engineer partnership program. Commission per deal, no quotas, full tech support.',
  alternates: { canonical: '/partnership/' },
}

export default function Page() {
  return <PartnershipView />
}
