import { createFileRoute } from '@tanstack/react-router'
import MnemonicGenerator from '../components/MnemonicGenerator'

export const Route = createFileRoute('/')({
  component: Home,
})

function Home() {
  return <MnemonicGenerator />
}
