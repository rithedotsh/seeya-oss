'use client'

import { useEffect, useRef, type ComponentProps } from 'react'

/**
 * A select whose value lives in React state. React resets the form after a form action, which
 * puts a plain select back on its first option while the state still says otherwise. This one
 * goes back to the state's value.
 */
export function SteadySelect({ value, ...props }: Omit<ComponentProps<'select'>, 'defaultValue'> & { value: string }) {
  const ref = useRef<HTMLSelectElement>(null)
  const current = useRef(value)
  useEffect(() => {
    current.current = value
  }, [value])
  useEffect(() => {
    const form = ref.current?.form
    // The event fires just before the browser clears the fields.
    const restore = () => setTimeout(() => ref.current && (ref.current.value = current.current))
    form?.addEventListener('reset', restore)
    return () => form?.removeEventListener('reset', restore)
  }, [])
  return <select ref={ref} value={value} {...props} />
}
