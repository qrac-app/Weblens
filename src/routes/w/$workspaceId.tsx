import { createFileRoute, Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { useMutation } from 'convex/react'
import { api } from '../../../convex/_generated/api'

export const Route = createFileRoute('/w/$workspaceId')({
  component: WorkspacePage,
})

function WorkspacePage() {
  const { workspaceId } = Route.useParams()

  const { data: ws } = useSuspenseQuery(
    convexQuery(api.workspaces.workspaceById, { workspaceId })
  )
  const { data: docs } = useSuspenseQuery(
    convexQuery(api.docs.listDocsInWorkspace, { workspaceId })
  )

  const createDoc = useMutation(api.docs.createDoc)

  const onCreateDoc = async () => {
    const title = prompt('Doc title')?.trim()
    if (!title) return
    const id = await createDoc({ workspaceId, title })
    window.location.href = `/d/${id}`
  }

  if (!ws) {
    return (
      <main className="p-6 max-w-3xl mx-auto">
        <div className="text-sm">Workspace not found or access denied.</div>
      </main>
    )
  }

  return (
    <main className="p-6 max-w-3xl mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{ws.name}</h1>
        <button className="text-sm px-3 py-1.5 rounded-md border" onClick={() => void onCreateDoc()}>
          New doc
        </button>
      </div>
      {docs.length === 0 ? (
        <div className="p-6 border rounded-md text-sm">No docs yet.</div>
      ) : (
        <ul className="flex flex-col gap-2">
          {docs.map((d: any) => (
            <li key={d._id} className="border rounded-md p-3 flex items-center justify-between">
              <div>
                <div className="font-medium">{d.title || 'Untitled'}</div>
                <div className="text-xs opacity-70">{new Date(d.updatedAt).toLocaleString()}</div>
              </div>
              <Link to={`/d/${d._id}`} className="underline text-sm">
                Open
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
