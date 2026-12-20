import type { Shop } from '../db'
import type { Row } from './receipts'

// Throws when the Bluetooth printer cannot be reached; the caller shows "Printer not found"
// The encoder is large; load it only when something prints
const printer = () => import('./printer')
export const connectPrinter = async () => (await printer()).connectPrinter()
export const hasBluetooth = () => typeof navigator !== 'undefined' && 'bluetooth' in navigator
export const printerName = async () => { const p = await printer(); return p.isConnected() ? p.printerName() : '' }

export async function printRows(rows: Row[], shop: Pick<Shop, 'printer' | 'paper'>) {
  if (shop.printer === 'bluetooth') await (await printer()).printBluetooth(rows, shop.paper)
  else if (shop.printer === 'system') (await printer()).printSystem(rows, shop.paper)
}
