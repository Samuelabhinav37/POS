import { encode } from 'uqr'
import type { Row } from './receipts'

// Draw rows as a black-on-white image, so any language prints on any ESC/POS printer without code pages.
// Width in dots: 384 for 58 mm paper, 576 for 80 mm.
export function renderRows(rows: Row[], width: number): HTMLCanvasElement {
  const base = width >= 576 ? 26 : 22
  const pad = 8
  const font = (r: Extract<Row, { text: string }>) => `${r.bold ? 700 : 400} ${base * (r.size === 3 ? 3 : r.size === 2 ? 1.4 : 1)}px system-ui, sans-serif`
  const c = document.createElement('canvas')
  const g = c.getContext('2d')!

  // wrap the left text so it never runs into the right column
  type Laid = { row: Row; lines: string[]; h: number; indent: number }
  const laid: Laid[] = rows.map((row) => {
    if ('rule' in row) return { row, lines: [], h: base, indent: 0 }
    if ('qr' in row) return { row, lines: [], h: width * 0.5 + base, indent: 0 }
    g.font = font(row)
    // leading spaces = indent (add-ons under an item); a count stands in the same space, so names line up
    const indent = row.qty === undefined ? (row.text.length - row.text.trimStart().length) * base * 0.5 : Math.max(base * 1.5, g.measureText(`${row.qty} `).width)
    const room = width - 2 * pad - indent - (row.right ? g.measureText(row.right).width + base : 0)
    const lines: string[] = []
    let cur = ''
    for (const word of row.text.trim().split(' ')) {
      const next = cur ? `${cur} ${word}` : word
      if (g.measureText(next).width > room && cur) { lines.push(cur); cur = word } else cur = next
    }
    lines.push(cur)
    const size = base * (row.size === 3 ? 3 : row.size === 2 ? 1.4 : 1)
    return { row, lines, h: lines.length * size * 1.3, indent }
  })

  c.width = width
  c.height = Math.ceil(laid.reduce((s, l) => s + l.h, 0) + 2 * pad + base * 2) // feed space before the cut
  g.fillStyle = '#fff'
  g.fillRect(0, 0, c.width, c.height)
  g.fillStyle = '#000'
  g.textBaseline = 'top'
  let y = pad
  for (const { row, lines, h, indent } of laid) {
    if ('rule' in row) {
      g.fillRect(pad, y + h / 2, width - 2 * pad, 2)
    } else if ('qr' in row) {
      const { data, size } = encode(row.qr, { border: 0 }), dot = Math.floor((width * 0.5) / size), x = Math.round((width - dot * size) / 2) // whole dots, or the printer blurs it
      data.forEach((line, r) => line.forEach((on, c) => { if (on) g.fillRect(x + c * dot, y + base / 2 + r * dot, dot, dot) }))
    } else {
      g.font = font(row)
      const lh = h / lines.length
      lines.forEach((text, i) => {
        g.textAlign = row.center ? 'center' : 'left'
        g.fillText(text, row.center ? width / 2 : pad + indent, y + i * lh + lh * 0.12)
      })
      if (row.qty !== undefined) g.fillText(String(row.qty), pad, y + lh * 0.12)
      if (row.right) { g.textAlign = 'right'; g.fillText(row.right, width - pad, y + lh * 0.12) }
    }
    y += h
  }
  return c
}
