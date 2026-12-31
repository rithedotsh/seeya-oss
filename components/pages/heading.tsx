export function Heading({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h2 id={id} className="font-display text-3xl font-extrabold tracking-tight md:text-4xl">
        {title}
      </h2>
      {children && <p className="max-w-2xl text-lg leading-relaxed">{children}</p>}
    </div>
  )
}
