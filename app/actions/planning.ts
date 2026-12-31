'use server'

import { and, eq } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { internationalPhone } from '@/lib/countries'
import { db } from '@/lib/db'
import { budgetItems, guests, menuItems, tasks } from '@/lib/db/schema'
import { amount, int, makeToken, str } from '@/lib/form'
import { getOwnedEvent, getUserId } from '@/lib/session'

const DAY = /^\d{4}-\d{2}-\d{2}$/

async function owner(eventId: string) {
  const userId = await getUserId()
  await getOwnedEvent(eventId, userId)
  return userId
}

async function ownedEvent(eventId: string) {
  return getOwnedEvent(eventId, await getUserId())
}

function done(eventId: string) {
  revalidatePath(`/events/${eventId}`, 'layout')
}

// Guests

export async function addGuest(eventId: string, formData: FormData) {
  const { userId, country } = await ownedEvent(eventId)
  const phone = str(formData, 'phone', 30)
  const name = str(formData, 'name', 80)
  if (!name) return
  await db.insert(guests).values({
    userId,
    eventId,
    token: makeToken(8),
    name,
    phone: (country ? internationalPhone(phone, country) : phone) || null,
    groupName: str(formData, 'groupName', 60) || null,
    expectedAdults: int(formData, 'expectedAdults', 0, 20, 2),
    expectedKids: int(formData, 'expectedKids', 0, 20, 0),
  })
  done(eventId)
}

export async function deleteGuest(eventId: string, guestId: string) {
  const userId = await getUserId()
  await db
    .delete(guests)
    .where(and(eq(guests.id, guestId), eq(guests.eventId, eventId), eq(guests.userId, userId)))
  done(eventId)
}

export async function markNudged(eventId: string, guestId: string) {
  const userId = await getUserId()
  await db
    .update(guests)
    .set({ nudgedAt: new Date() })
    .where(and(eq(guests.id, guestId), eq(guests.eventId, eventId), eq(guests.userId, userId)))
  done(eventId)
}

// Tasks

export async function addTask(eventId: string, formData: FormData) {
  const userId = await owner(eventId)
  const title = str(formData, 'title', 160)
  if (!title) return
  const due = str(formData, 'dueDate')
  await db.insert(tasks).values({
    userId,
    eventId,
    title,
    owner: str(formData, 'owner', 60) || null,
    dueDate: DAY.test(due) ? due : null,
  })
  done(eventId)
}

export async function toggleTask(eventId: string, taskId: string, value: boolean) {
  const userId = await getUserId()
  await db
    .update(tasks)
    .set({ done: value })
    .where(and(eq(tasks.id, taskId), eq(tasks.eventId, eventId), eq(tasks.userId, userId)))
  done(eventId)
}

export async function deleteTask(eventId: string, taskId: string) {
  const userId = await getUserId()
  await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.eventId, eventId), eq(tasks.userId, userId)))
  done(eventId)
}

// Budget

export async function addBudgetItem(eventId: string, formData: FormData) {
  const { userId, currency } = await ownedEvent(eventId)
  const label = str(formData, 'label', 120)
  if (!label) return
  await db.insert(budgetItems).values({
    userId,
    eventId,
    label,
    category: str(formData, 'category', 40) || 'Other',
    plannedCents: amount(formData, 'planned', currency),
    actualCents: amount(formData, 'actual', currency),
  })
  done(eventId)
}

export async function updateBudgetItem(eventId: string, itemId: string, formData: FormData) {
  const { userId, currency } = await ownedEvent(eventId)
  await db
    .update(budgetItems)
    .set({
      plannedCents: amount(formData, 'planned', currency),
      actualCents: amount(formData, 'actual', currency),
      paid: formData.get('paid') === 'on',
    })
    .where(
      and(eq(budgetItems.id, itemId), eq(budgetItems.eventId, eventId), eq(budgetItems.userId, userId)),
    )
  done(eventId)
}

export async function deleteBudgetItem(eventId: string, itemId: string) {
  const userId = await getUserId()
  await db
    .delete(budgetItems)
    .where(
      and(eq(budgetItems.id, itemId), eq(budgetItems.eventId, eventId), eq(budgetItems.userId, userId)),
    )
  done(eventId)
}

// Food

export async function addMenuItem(eventId: string, formData: FormData) {
  const userId = await owner(eventId)
  const name = str(formData, 'name', 120)
  if (!name) return
  const per = (key: string, fallback: number) => {
    const n = Number(str(formData, key, 10))
    return Number.isFinite(n) && n >= 0 ? Math.min(n, 50) : fallback
  }
  await db.insert(menuItems).values({
    userId,
    eventId,
    name,
    unit: str(formData, 'unit', 30) || 'servings',
    perAdult: per('perAdult', 1),
    perKid: per('perKid', 0.5),
    source: str(formData, 'source', 80) || null,
  })
  done(eventId)
}

export async function deleteMenuItem(eventId: string, itemId: string) {
  const userId = await getUserId()
  await db
    .delete(menuItems)
    .where(and(eq(menuItems.id, itemId), eq(menuItems.eventId, eventId), eq(menuItems.userId, userId)))
  done(eventId)
}
