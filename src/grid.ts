// Whole rows only: how many tiles fit, how tall they are, and how many pages that makes
export const PAGER = 64
export function fitGrid(w: number, h: number, count: number, gap: number) {
  const cols = Math.max(2, Math.floor((w + gap) / (160 + gap)))
  const rowsIn = (room: number) => Math.max(1, Math.floor((room + gap) / (104 + gap)))
  const paged = count > cols * rowsIn(h)
  const room = paged ? h - PAGER : h
  const rows = rowsIn(room)
  return { cols, per: cols * rows, pages: Math.max(1, Math.ceil(count / (cols * rows))), tile: Math.max(72, Math.min(140, (room - gap * (rows - 1)) / rows)) }
}
