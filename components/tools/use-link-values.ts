import { useEffect } from 'react'

/** Runs once with the values in the page's address, so a link can open a tool already filled in. */
export function useLinkValues(read: (values: Record<string, string>) => void) {
  useEffect(() => {
    const values = Object.fromEntries(new URLSearchParams(location.search))
    if (Object.keys(values).length) read(values)
    // Only the address the page was opened with matters.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}
