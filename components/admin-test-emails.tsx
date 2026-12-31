'use client'

import { useState, useTransition } from 'react'
import { Mail } from 'lucide-react'
import { sendTestEmails } from '@/app/admin/actions'
import { Menu, MenuItem } from '@/components/ui/menu'

// Admin tools that are used once in a while, behind one menu.
export function AdminTools() {
  const [pending, start] = useTransition()
  const [note, setNote] = useState<string | null>(null)
  return (
    <div className="flex flex-wrap items-center justify-end gap-3">
      {(pending || note) && (
        <p className="text-sm text-muted-foreground" role="status">
          {pending ? 'Sending test emails…' : note}
        </p>
      )}
      <Menu label="Tools" trigger="text">
        <MenuItem onClick={() => start(async () => setNote(await sendTestEmails()))}>
          <Mail aria-hidden="true" />
          Send test emails
        </MenuItem>
      </Menu>
    </div>
  )
}
