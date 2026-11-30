import { SubnetTool } from '@/components/tools/SubnetTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'IPv4 Subnet Calculator | CIDR, Mask, Host Range',
  description: 'Free IPv4 subnet calculator: network, broadcast, wildcard, usable hosts and a splitter that divides a network into smaller subnets.',
  path: '/tools/subnet/',
})

export default function Page() {
  return <SubnetTool />
}
