import { createFileRoute } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { api } from '../../../convex/_generated/api'

export const Route = createFileRoute('/publish/$slug')({
  component: PublishPage,
})

function PublishPage() {
  const { slug } = Route.useParams()
  const { data: doc } = useSuspenseQuery(
    convexQuery(api.docs.getDocBySlug, { slug })
  )

  if (!doc) {
    return (
      <main className="p-6 max-w-3xl mx-auto">
        <div className="text-sm">This page is not published or does not exist.</div>
      </main>
    )
  }

  return (
    <main className="p-6 max-w-3xl mx-auto flex flex-col gap-4">
      <h1 className="text-3xl font-semibold">{doc.title}</h1>
      <article className="prose dark:prose-invert" dangerouslySetInnerHTML={{ __html: doc.content.replace(/\n/g, '<br/>') }} />
    </main>
  )
}
