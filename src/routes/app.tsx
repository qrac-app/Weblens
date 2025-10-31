import { createFileRoute, Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'

export const Route = createFileRoute('/app')({
  component: AppDashboard,
})

function AppDashboard() {
  const { data: workspaces } = useSuspenseQuery(
    convexQuery(api.workspaces.myWorkspaces, {})
  )
  const createWorkspace = useMutation(api.workspaces.createWorkspace)

  const onCreate = async () => {
    const name = prompt('Workspace name')?.trim()
    if (!name) return
    const id = await createWorkspace({ name })
    window.location.href = `/w/${id}`
  }

  return (
    <main className="p-6 max-w-3xl mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your Workspaces</h1>
        <button
          className="text-sm px-3 py-1.5 rounded-md border"
          onClick={() => void onCreate()}
        >
          New workspace
        </button>
      </div>
      {workspaces.length === 0 ? (
        <div className="p-6 border rounded-md text-sm">
          No workspaces yet. Create one to get started.
        </div>
      ) : (
        <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {workspaces.map((w: any) => (
            <li key={w._id} className="border rounded-md p-4">
              <div className="font-medium">{w.name}</div>
              <div className="text-xs opacity-70">{new Date(w.createdAt).toLocaleString()}</div>
              <div className="mt-3">
                <Link to="/w/$workspaceId" params={{ workspaceId: w._id }} className="underline text-sm">
                  Open
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
