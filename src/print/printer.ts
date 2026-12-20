import ReceiptPrinterEncoder from '@point-of-sale/receipt-printer-encoder'
import { renderRows } from './render'
import type { Row } from './receipts'

// Common GATT services on cheap BLE thermal printers (Goojprt, MTP, Xprinter and clones)
const SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000fee7-0000-1000-8000-00805f9b34fb',
]

let device: BluetoothDevice | undefined
let out: BluetoothRemoteGATTCharacteristic | undefined

export const printerName = () => device?.name ?? ''
export const isConnected = () => !!out && !!device?.gatt?.connected

async function attach(d: BluetoothDevice) {
  const server = await d.gatt!.connect()
  for (const s of await server.getPrimaryServices()) {
    for (const c of await s.getCharacteristics()) {
      if (c.properties.write || c.properties.writeWithoutResponse) { device = d; out = c; return }
    }
  }
  throw new Error('no writable characteristic')
}

// Must run from a tap: Chrome shows its device chooser
export async function connectPrinter() {
  const d = await navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: SERVICES })
  await attach(d)
  return d.name ?? 'Printer'
}

async function ensure() {
  if (isConnected()) return
  if (device) return attach(device) // reconnect without the chooser
  // shortcut: Chrome only lists past devices behind a flag on some versions; otherwise a tap on Connect is needed once per session
  const known = (await navigator.bluetooth.getDevices?.()) ?? []
  if (known[0]) return attach(known[0])
  throw new Error('printer not found')
}

export function encodeRows(rows: Row[], paper: 58 | 80) {
  const width = paper === 80 ? 576 : 384
  return new ReceiptPrinterEncoder({ language: 'esc-pos', columns: paper === 80 ? 48 : 32, imageMode: 'raster' })
    .initialize()
    .image(renderRows(rows, width), { width })
    .cut()
    .encode()
}

export async function printBluetooth(rows: Row[], paper: 58 | 80) {
  await ensure()
  const bytes = encodeRows(rows, paper)
  for (let i = 0; i < bytes.length; i += 180) {
    const chunk = bytes.slice(i, i + 180)
    if (out!.properties.writeWithoutResponse) await out!.writeValueWithoutResponse(chunk)
    else await out!.writeValue(chunk)
  }
}

// Phone print dialog: works with Android print services (e.g. RawBT) and any printer the phone knows
export function printSystem(rows: Row[], paper: 58 | 80) {
  const img = new Image()
  img.src = renderRows(rows, paper === 80 ? 576 : 384).toDataURL()
  img.className = 'print-only'
  img.style.width = `${paper === 80 ? 72 : 48}mm`
  document.body.append(img)
  img.decode().finally(() => { window.print(); img.remove() })
}
