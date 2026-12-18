import { ButtonLink } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'

export function NotFoundPage() {
  return <EmptyState title="Seite nicht gefunden" text="Diese Adresse gibt es in der App nicht." action={<ButtonLink to="/">Zur Übersicht</ButtonLink>} />
}
