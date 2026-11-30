import { DiceTool } from '@/components/tools/DiceTool'
import { pageMeta } from '@/lib/seo'

export const metadata = pageMeta({
  title: 'Toss the Dice & Random Name Picker | Free Lottery Draw',
  description: '3D dice with a truly random result, plus a random name picker for giveaways and lotteries: paste names, roll, and a winner is drawn. Free.',
  path: '/tools/dice/',
})

export default function Page() {
  return <DiceTool />
}
