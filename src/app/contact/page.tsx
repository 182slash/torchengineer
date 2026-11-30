import { ContactView } from '@/components/pages/ContactView'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumb, pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Contact Us | Start Your IT Project',
  description: 'Start a project with Torch. Tell us what you need and our engineering team will get back to you shortly.',
  path: '/contact/',
})

export default function Page() {
  return (
    <>
      <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ContactPage', url: 'https://www.torchengineer.com/contact/', name: 'Hubungi Torch' }} />
      <JsonLd data={breadcrumb([{ name: 'Kontak', path: '/contact/' }])} />
      <ContactView />
    </>
  )
}
