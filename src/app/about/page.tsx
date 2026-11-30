import { AboutView } from '@/components/pages/AboutView'
import { JsonLd } from '@/components/seo/JsonLd'
import { breadcrumb, pageMeta } from '@/lib/seo'
import { listProjects } from '@/lib/archive'
import { listServices } from '@/lib/services'

export const metadata = pageMeta({
  title: 'About Torch | IT Engineering Team in Jakarta',
  description: 'Torch is an engineering team in Jakarta: network, security, software, web, data and AI under one roof. Our mission, how we work, and the projects behind us.',
  path: '/about/',
})

export default function Page() {
  const projects = listProjects().map(p => ({ slug: p.slug, name: p.name, en: p.en.category, id: p.id.category }))
  const services = listServices().map(s => ({ slug: s.slug, en: s.en.name, id: s.id.name }))
  return (<><JsonLd data={breadcrumb([{ name: 'Tentang', path: '/about/' }])} /><AboutView projects={projects} services={services} /></>)
}
