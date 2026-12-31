'use client'

import { useActionState, useEffect, useRef, useTransition } from 'react'
import { MessageCircle, Trash2 } from 'lucide-react'
import { deleteComment, postComment, type CommentState } from '@/app/actions/comments'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { timeAgo } from '@/lib/messages'

export type CommentItem = { id: string; name: string; body: string; byHost: boolean; mine: boolean; createdAt: string }

export function Comments({
  slug,
  items,
  defaultName,
  canDeleteAll,
  maxLength,
}: {
  slug: string
  items: CommentItem[]
  defaultName: string
  canDeleteAll: boolean
  maxLength: number
}) {
  const [state, action, pending] = useActionState<CommentState, FormData>(
    (prev, formData) => postComment(slug, prev, formData),
    null,
  )
  const body = useRef<HTMLTextAreaElement>(null)
  const [removing, startRemove] = useTransition()
  useEffect(() => {
    if (state?.ok && body.current) body.current.value = ''
  }, [state])

  return (
    <section aria-label="Comments" className="flex flex-col gap-3 rounded-2xl bg-card p-4 sticker">
      <h2 className="flex items-center gap-2 font-display text-xl font-extrabold">
        <MessageCircle className="size-5 text-event" aria-hidden="true" />
        Comments
        {items.length > 0 && (
          <span className="ml-auto font-sans text-sm font-semibold text-muted-foreground">{items.length}</span>
        )}
      </h2>

      {items.length > 0 ? (
        <ul className="flex flex-col gap-3">
          {items.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 rounded-xl bg-event-soft p-3">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-bold">{c.name}</span>
                {c.byHost && (
                  <span className="rounded-full bg-event px-2 py-0.5 text-xs font-bold text-primary-foreground">Host</span>
                )}
                <span className="text-muted-foreground">· {timeAgo(new Date(c.createdAt))}</span>
                {(c.mine || canDeleteAll) && (
                  <button
                    type="button"
                    disabled={removing}
                    onClick={() => startRemove(() => deleteComment(slug, c.id))}
                    className="ml-auto rounded-full p-1 text-muted-foreground hover:text-foreground"
                    aria-label={`Delete comment from ${c.name}`}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
              <p className="leading-relaxed break-words whitespace-pre-line">{c.body}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Be the first to say something nice.</p>
      )}

      <form action={action} className="flex flex-col gap-2">
        <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
        <label htmlFor="comment-name" className="sr-only">
          Your name
        </label>
        <Input
          id="comment-name"
          name="name"
          required
          maxLength={60}
          defaultValue={defaultName}
          placeholder="Your name"
          autoComplete="name"
          className="h-11 text-base"
        />
        <label htmlFor="comment-body" className="sr-only">
          Comment
        </label>
        <Textarea
          id="comment-body"
          ref={body}
          name="body"
          required
          maxLength={maxLength}
          rows={2}
          placeholder="Can't wait! Bringing my famous dip."
          className="text-base"
        />
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="press rounded-full bg-event px-5 py-2.5 text-sm font-bold text-primary-foreground sticker-sm disabled:opacity-60"
          >
            {pending ? 'Posting...' : 'Post'}
          </button>
          {state && (
            <p role="status" className={state.ok ? 'text-sm text-muted-foreground' : 'text-sm text-red-600'}>
              {state.message}
            </p>
          )}
        </div>
      </form>
    </section>
  )
}
