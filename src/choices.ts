import type { Choice, Item, Option } from './db'

export const SIDES = ['Left', 'Right'] as const
export const onSide = (side: string, name: string) => `${side}: ${name}`

// Toppings that go on halves count as three choices each: whole, left and right
export const choicesOf = (o: Option): Choice[] =>
  o.halves ? [...o.choices, ...SIDES.flatMap((s) => o.choices.map((c) => ({ name: onSide(s, c.name), price: Math.round(c.price / 2) })))] : o.choices

// The usual choice stands when nothing else is picked, and is never written on the order
export const isOn = (o: Option, picks: string[], name: string) =>
  picks.includes(name) || (o.usual === name && !o.choices.some((c) => picks.includes(c.name)))

// What to ask now: a choice like Stuffed crust opens one more question
export function openOptions(item: Pick<Item, 'options'>, picks: string[]): Option[] {
  const opts = item.options ?? []
  const open = (o: Option, seen: Option[] = []): boolean =>
    !o.when || (!seen.includes(o) && opts.some((p) => p !== o && p.choices.some((c) => c.name === o.when) && isOn(p, picks, o.when!) && open(p, [...seen, o])))
  return opts.filter((o) => open(o))
}

// In the order the item is made; a pick whose question is no longer asked falls away
export const chosenOf = (item: Pick<Item, 'options'>, picks: string[]) => openOptions(item, picks).flatMap(choicesOf).filter((c) => picks.includes(c.name))
