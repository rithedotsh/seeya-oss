'use client'

import { useState } from 'react'
import { ExternalLink, KeyRound, Loader2, RotateCcw, Settings, Sparkles } from 'lucide-react'
import { ThemeDetails, type PlanContext } from '@/components/theme-board'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import {
  CLAUDE_MODEL,
  DEFAULT_IMAGE_MODEL,
  friendlyError,
  loadKeys,
  loadPlan,
  moodBoardImage,
  planWithClaude,
  saveKeys,
  savePlan,
  type AiKeys,
  type AiPlan,
} from '@/lib/ai-planner'
import { checkboxClass } from '@/lib/ui'

function KeySettings({ keys, onSave, onCancel }: { keys: AiKeys; onSave: (k: AiKeys) => void; onCancel?: () => void }) {
  const [draft, setDraft] = useState(keys)
  return (
    <form
      className="flex flex-col gap-3 rounded-xl bg-muted/50 p-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSave({ ...draft, anthropic: draft.anthropic.trim(), openai: draft.openai.trim(), imageModel: draft.imageModel.trim() || DEFAULT_IMAGE_MODEL })
      }}
    >
      <div className="flex items-center gap-2 font-semibold">
        <KeyRound className="size-4" aria-hidden="true" /> Use your own AI key
      </div>
      <p className="text-sm text-muted-foreground">
        Seeya is free, so the AI planner runs on your own account. Your key is saved only in this browser and goes
        straight to the AI company, never to Seeya. A plan usually costs a few cents. Web research and pictures cost a bit
        more.
      </p>
      <label className="flex flex-col gap-1 text-sm font-medium">
        Claude API key
        <Input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={draft.anthropic}
          onChange={(e) => setDraft({ ...draft, anthropic: e.target.value })}
          placeholder="sk-ant-…"
        />
        <a href="https://platform.claude.com/" target="_blank" rel="noreferrer" className="text-xs font-normal text-muted-foreground underline underline-offset-4">
          Get one at platform.claude.com
        </a>
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium">
        OpenAI API key (optional, for mood board pictures)
        <Input
          type="password"
          autoComplete="off"
          spellCheck={false}
          value={draft.openai}
          onChange={(e) => setDraft({ ...draft, openai: e.target.value })}
          placeholder="sk-…"
        />
        <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer" className="text-xs font-normal text-muted-foreground underline underline-offset-4">
          Get one at platform.openai.com
        </a>
      </label>
      <details className="text-sm">
        <summary className="cursor-pointer text-muted-foreground">Advanced</summary>
        <label className="mt-2 flex flex-col gap-1 font-medium">
          OpenAI image model
          <Input value={draft.imageModel} onChange={(e) => setDraft({ ...draft, imageModel: e.target.value })} />
        </label>
        <p className="mt-1 text-xs text-muted-foreground">Plans use {CLAUDE_MODEL}.</p>
      </details>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={!draft.anthropic.trim()}>
          Save keys
        </Button>
        {onCancel && (
          <Button type="button" variant="ghost" size="sm" onClick={onCancel}>
            Cancel
          </Button>
        )}
        {(keys.anthropic || keys.openai) && (
          <Button type="button" variant="ghost" size="sm" onClick={() => onSave({ anthropic: '', openai: '', imageModel: DEFAULT_IMAGE_MODEL })}>
            Remove keys
          </Button>
        )}
      </div>
    </form>
  )
}

function List({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  if (!items.length) return null
  const Tag = ordered ? 'ol' : 'ul'
  return (
    <div className="flex flex-col gap-2">
      <h3 className="font-semibold">{title}</h3>
      <Tag className="flex flex-col divide-y divide-border overflow-hidden rounded-xl bg-card text-sm sticker-sm">
        {items.map((item) => (
          <li key={item} className="px-3 py-2">
            {item}
          </li>
        ))}
      </Tag>
    </div>
  )
}

// Plans a party from the host's own description with Claude, optionally researching the web
// first and drawing a mood board picture with OpenAI. The plan is kept in this browser.
export function AiPlanner({ brief: defaultBrief, ctx }: { brief: string; ctx: PlanContext }) {
  // Only ever rendered after the host taps the AI chip, so localStorage is there on first render.
  const [keys, setKeys] = useState<AiKeys>(loadKeys)
  const [editing, setEditing] = useState(false)
  const [brief, setBrief] = useState(defaultBrief)
  const [research, setResearch] = useState(false)
  const [picture, setPicture] = useState(true)
  const [plan, setPlan] = useState<AiPlan | null>(() => loadPlan(ctx.eventId))
  const [stage, setStage] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [error, setError] = useState('')

  if (!keys.anthropic || editing) {
    return (
      <KeySettings
        keys={keys}
        onCancel={keys.anthropic ? () => setEditing(false) : undefined}
        onSave={(k) => {
          saveKeys(k)
          setKeys(k)
          setEditing(false)
        }}
      />
    )
  }

  async function run() {
    setError('')
    setStage(research ? 'Researching and planning… this can take a minute or two.' : 'Planning your party… about 30 seconds.')
    try {
      let next = await planWithClaude(keys.anthropic, brief, research)
      setPlan(next)
      setFormOpen(false)
      savePlan(ctx.eventId, next)
      if (picture && keys.openai) {
        setStage('Drawing the mood board…')
        try {
          next = { ...next, image: await moodBoardImage(keys.openai, next, keys.imageModel) }
          setPlan(next)
          savePlan(ctx.eventId, next)
        } catch (e) {
          setError(`The plan is ready, but the picture failed: ${friendlyError(e)}`)
        }
      }
    } catch (e) {
      console.error('AI plan failed:', e)
      setError(friendlyError(e))
    } finally {
      setStage(null)
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {!plan || stage || formOpen ? (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Tell the planner about your party
            <Textarea rows={4} maxLength={1500} value={brief} onChange={(e) => setBrief(e.target.value)} disabled={!!stage} />
          </label>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className={checkboxClass} checked={research} onChange={(e) => setResearch(e.target.checked)} disabled={!!stage} />
              Research the web for ideas (slower)
            </label>
            <label className="flex items-center gap-2" title={keys.openai ? undefined : 'Add an OpenAI key in AI settings first'}>
              <input
                type="checkbox"
                className={checkboxClass}
                checked={picture && !!keys.openai}
                onChange={(e) => setPicture(e.target.checked)}
                disabled={!keys.openai || !!stage}
              />
              Draw a mood board picture{!keys.openai && ' (needs an OpenAI key)'}
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" onClick={run} disabled={!!stage || brief.trim().length < 10} data-track="ai_plan">
              {stage ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
              {stage ? 'Planning…' : 'Plan my party'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)} disabled={!!stage}>
              <Settings aria-hidden="true" /> AI settings
            </Button>
            {plan && !stage && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setFormOpen(false)}>
                Back to my plan
              </Button>
            )}
          </div>
          {stage && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {stage}
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" size="sm" onClick={() => setFormOpen(true)}>
            <RotateCcw aria-hidden="true" /> Plan again
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(true)}>
            <Settings aria-hidden="true" /> AI settings
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              savePlan(ctx.eventId, null)
              setPlan(null)
            }}
          >
            Clear plan
          </Button>
        </div>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {plan && !stage && !formOpen && (
        <>
          {plan.image && (
            <img src={plan.image} alt={`AI mood board for ${plan.name}`} className="max-h-96 w-full rounded-xl object-cover sticker-sm" />
          )}
          <ThemeDetails theme={plan} ctx={ctx} />
          <div className="grid gap-4 md:grid-cols-2">
            <List title="Shopping list" items={plan.shopping} />
            <List title="Timeline" items={plan.timeline} ordered />
          </div>
          {plan.sources.length > 0 && (
            <div className="flex flex-col gap-1 text-sm">
              <h3 className="font-semibold">Where the ideas came from</h3>
              <ul className="flex flex-col gap-1">
                {plan.sources.map((s) => (
                  <li key={s.url}>
                    <a href={s.url} target="_blank" rel="noreferrer nofollow" className="inline-flex items-center gap-1 underline underline-offset-4">
                      {s.title} <ExternalLink className="size-3" aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <p className="text-xs text-muted-foreground">Made by AI from your description. Double-check amounts and allergies.</p>
        </>
      )}
    </div>
  )
}
