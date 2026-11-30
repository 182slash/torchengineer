import { HardwareOrderView } from '@/components/pages/HardwareOrderView'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumb, pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Order Hardware | Request a Quote',
  description: 'Request a quotation for Torch data eraser and duplicator hardware: choose a model, quantity and delivery location.',
  path: '/hardware/order/',
})

export default function Page() {
  return (
    <>
      <JsonLd data={breadcrumb([{ name: 'Perangkat Keras', path: '/hardware/' }, { name: 'Pesan Perangkat', path: '/hardware/order/' }])} />
      <HardwareOrderView />
    </>
  )
}
