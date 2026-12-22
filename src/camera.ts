import { prepareZXingModule, readBarcodes } from 'zxing-wasm/reader'
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url'

prepareZXingModule({ overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) } }) // our own copy, works offline

// Shows the back camera in the video and reports each barcode once, until it has been out of view for a moment. Returns stop.
export async function watch(video: HTMLVideoElement, onCode: (raw: string) => void, stopped: () => boolean, qr = false) {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } } })
  const stop = () => stream.getTracks().forEach((t) => t.stop())
  if (stopped()) return stop
  video.srcObject = stream
  await video.play()
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  let last = '', seen = 0
  const look = async () => {
    if (stopped()) return
    if (video.videoWidth) {
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      ctx.drawImage(video, 0, 0)
      const [hit] = await readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), { formats: qr ? ['QRCode', 'Code128'] : ['EAN13', 'EAN8', 'UPCA', 'UPCE'], maxNumberOfSymbols: 1 })
      if (hit && !stopped()) {
        const again = hit.text === last && performance.now() - seen < 1500
        last = hit.text
        seen = performance.now()
        if (!again) onCode(hit.text)
      }
    }
    setTimeout(look, 120)
  }
  look()
  return stop
}
