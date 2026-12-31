import { requestSiteUrl } from '@/lib/request-site-url'

/** Structured data for search engines. "<" is escaped so no text can close the script tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }} />
}

export async function BreadcrumbLd({ parent, name, path }: { parent: { href: string; name: string }; name: string; path: string }) {
  const base = await requestSiteUrl()
  return (
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Seeya', item: base },
          { '@type': 'ListItem', position: 2, name: parent.name, item: `${base}${parent.href}` },
          { '@type': 'ListItem', position: 3, name, item: `${base}${path}` },
        ],
      }}
    />
  )
}
