import type { Metadata } from 'next'
import { BreadcrumbLd } from '@/components/pages/json-ld'
import { Breadcrumbs, SiteFooter, SiteHeader } from '@/components/pages/site-shell'
import { toolOf, type ToolSlug } from '@/lib/tools'

const PARENT = { href: '/tools', name: 'Free party tools' }

export function toolMetadata(slug: ToolSlug): Metadata {
  const tool = toolOf(slug)
  return { title: tool.title, description: tool.description, alternates: { canonical: `/tools/${slug}` } }
}

/** Header, title and footer around one of the free tools. */
export function ToolShell({ slug, intro, children }: { slug: ToolSlug; intro: string; children: React.ReactNode }) {
  const tool = toolOf(slug)
  return (
    <main className="min-h-dvh overflow-x-clip">
      <BreadcrumbLd parent={PARENT} name={tool.name} path={`/tools/${slug}`} />
      <div className="mx-auto flex max-w-5xl flex-col gap-14 px-5 pt-safe-6 pb-20 md:pt-safe-8">
        <div className="flex flex-col gap-6 print:hidden">
          <SiteHeader />
          <Breadcrumbs parent={PARENT} name={tool.name} />
          <div className="flex flex-col gap-3">
            <h1 className="font-display text-5xl leading-[0.95] font-extrabold tracking-tight text-balance md:text-6xl">{tool.name}</h1>
            <p className="max-w-2xl text-lg leading-relaxed">{intro}</p>
          </div>
        </div>
        {children}
      </div>
      <div className="print:hidden">
        <SiteFooter />
      </div>
    </main>
  )
}
