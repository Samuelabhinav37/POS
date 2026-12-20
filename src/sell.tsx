import { useState } from 'preact/hooks'
import { groups, rupees, starterMenu } from './menu'
import { priceCart } from './money/price'

export function Sell() {
  const [group, setGroup] = useState<string | null>(null)
  const [cart, setCart] = useState<Record<string, number>>({})
  const items = starterMenu.filter((i) => !group || i.group === group)
  const count = Object.values(cart).reduce((s, n) => s + n, 0)
  const { total } = priceCart({
    lines: starterMenu.filter((i) => cart[i.id]).map((i) => ({ price: i.price, qty: cart[i.id] * 1000, rate: i.rate })),
  })

  return (
    <>
      <header class="top"><h1 class="title">Sell</h1><span class="token">Token 1</span></header>
      <main class="body">
        <div class="pills">
          {[null, ...groups].map((g) => (
            <button class="pill" aria-pressed={group === g} onClick={() => setGroup(g)}>{g ?? 'All'}</button>
          ))}
        </div>
        <div class="grid">
          {items.map((i) => (
            <button class={cart[i.id] ? 'tile on' : 'tile'} onClick={() => setCart({ ...cart, [i.id]: (cart[i.id] ?? 0) + 1 })}>
              <b>{i.name}</b><span>{rupees(i.price)}</span>
              {cart[i.id] ? <i class="qty">{cart[i.id]}</i> : null}
            </button>
          ))}
        </div>
      </main>
      <div class="cartbar">
        <span class="quiet">{count === 1 ? '1 item' : `${count} items`}</span>
        {/* shortcut: Charge clears the cart until the pay flow lands in step 3 */}
        <button class="btn" disabled={!count} onClick={() => setCart({})}>Charge {rupees(total)}</button>
      </div>
    </>
  )
}
