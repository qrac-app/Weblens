import { createFileRoute, Link } from '@tanstack/react-router'
import { useSuspenseQuery } from '@tanstack/react-query'
import { convexQuery } from '@convex-dev/react-query'
import { useMutation, useAction } from 'convex/react'
import { api } from '../../../convex/_generated/api'
import * as React from 'react'

export const Route = createFileRoute('/d/$docId')({
  component: DocPage,
})

function DocPage() {
  const { docId } = Route.useParams()
  const { data: doc } = useSuspenseQuery(convexQuery(api.docs.getDoc, { docId: docId as any }))
  const { data: pages } = useSuspenseQuery(
    convexQuery(api.pages.listPages, { docId: docId as any })
  )
  const { data: presence } = useSuspenseQuery(
    convexQuery(api.presence.list, { docId: docId as any })
  )
  const { data: comments } = useSuspenseQuery(
    convexQuery(api.comments.list, { docId: docId as any })
  )
  const { data: jobs } = useSuspenseQuery(
    convexQuery(api.jobs.listJobs, { docId: docId as any })
  )

  const updateDoc = useMutation(api.docs.updateDocContent)
  const scrape = useAction(api.ingest.scrapeUrl)
  const ping = useMutation(api.presence.ping)
  const addComment = useMutation(api.comments.add)

  const [content, setContent] = React.useState(doc?.content ?? '')
  const [title, setTitle] = React.useState(doc?.title ?? '')
  const [url, setUrl] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [slug, setSlug] = React.useState('')
  const publish = useMutation(api.docs.publishDoc)

  React.useEffect(() => {
    setContent(doc?.content ?? '')
    setTitle(doc?.title ?? '')
  }, [doc?._id])

  React.useEffect(() => {
    void ping({ docId })
    const id = setInterval(() => void ping({ docId }), 10_000)
    return () => clearInterval(id)
  }, [docId])

  const onSave = async () => {
    await updateDoc({ docId, content, title })
    alert('Saved')
  }

  const onPublish = async () => {
    const s = (slug || prompt('Publish slug (public URL)') || '').trim()
    if (!s) return
    await publish({ docId, slug: s })
    alert('Published!')
  }

  const onScrape = async () => {
    if (!url) return
    setBusy(true)
    try {
      await scrape({ docId, url })
      setUrl('')
      alert('Scrape started and stored')
    } catch (e: any) {
      alert(e?.message ?? 'Failed to scrape')
    } finally {
      setBusy(false)
    }
  }

  if (!doc) {
    return (
      <main className="p-6 max-w-3xl mx-auto">
        <div className="text-sm">Doc not found or access denied.</div>
      </main>
    )
  }

  return (
    <main className="p-6 max-w-4xl mx-auto flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to={`/w/${doc.workspaceId}`} className="underline text-sm">
            Back to workspace
          </Link>
          <span className="opacity-40">/</span>
          <span className="font-medium">{doc.title || 'Untitled'}</span>
        </div>
        <button className="text-sm px-3 py-1.5 rounded-md border" onClick={() => void onSave()}>
          Save
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-2 flex flex-col gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title"
            className="border rounded px-3 py-2"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write your brief..."
            className="border rounded px-3 py-2 h-[420px]"
          />
        </div>
        <div className="md:col-span-1 flex flex-col gap-3">
          <div className="border rounded p-3 flex flex-col gap-2">
            <div className="text-xs opacity-70">Online: {presence.length}</div>
          </div>
          <div className="border rounded p-3 flex flex-col gap-2">
            <div className="font-medium text-sm">Add source URL</div>
            <input
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/page"
              className="border rounded px-2 py-1"
            />
            <button
              disabled={busy}
              className="text-sm px-3 py-1.5 rounded-md border disabled:opacity-50"
              onClick={() => void onScrape()}
            >
              {busy ? 'Working...' : 'Scrape & store'}
            </button>
          </div>
          <div className="border rounded p-3 flex flex-col gap-2">
            <div className="font-medium text-sm">Publish</div>
            <input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="your-slug"
              className="border rounded px-2 py-1"
            />
            <button className="text-sm px-3 py-1.5 rounded-md border" onClick={() => void onPublish()}>
              Publish to /publish/slug
            </button>
            {doc.publishedSlug ? (
              <a className="underline text-xs" href={`/publish/${doc.publishedSlug}`} target="_blank">
                View published page
              </a>
            ) : null}
          </div>
          <div className="border rounded p-3">
            <div className="font-medium text-sm mb-2">Sources</div>
            {pages.length === 0 ? (
              <div className="text-xs opacity-70">No sources yet.</div>
            ) : (
              <ul className="flex flex-col gap-2 text-xs">
                {pages.map((p: any) => (
                  <li key={p._id}>
                    <a href={p.url} target="_blank" className="underline">
                      {p.url}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="border rounded p-3 flex flex-col gap-2">
            <div className="font-medium text-sm">Comments</div>
            {comments.length === 0 ? (
              <div className="text-xs opacity-70">No comments yet.</div>
            ) : (
              <ul className="flex flex-col gap-2 text-xs">
                {comments.map((c: any) => (
                  <li key={c._id}>{c.text}</li>
                ))}
              </ul>
            )}
            <CommentInput onSubmit={async (text) => await addComment({ docId, text })} />
          </div>
        </div>
      </div>
    </main>
  )
}

function CommentInput({ onSubmit }: { onSubmit: (text: string) => Promise<void> }) {
  const [value, setValue] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  return (
    <div className="flex gap-2">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Add a comment"
        className="border rounded px-2 py-1 text-sm flex-1"
      />
      <button
        disabled={busy || !value.trim()}
        className="text-sm px-3 py-1.5 rounded-md border disabled:opacity-50"
        onClick={async () => {
          setBusy(true)
          try {
            await onSubmit(value.trim())
            setValue('')
          } finally {
            setBusy(false)
          }
        }}
      >
        Add
      </button>
    </div>
  )
}
