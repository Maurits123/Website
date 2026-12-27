import { getParsedThesis } from '@/lib/thesis'
import ValidationBenchWorkspace from '@/components/ValidationBenchWorkspace'

export default function HomePage() {
  const thesis = getParsedThesis()
  return <ValidationBenchWorkspace thesis={thesis} />
}
