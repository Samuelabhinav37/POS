// What the server says about a card payment. Only 'done' and 'cancelled' are the end: until then the card may still be charged.
export type CardState =
  | { state: 'wait' } // the reader is asking for the card
  | { state: 'check' } // the bank is asked; it cannot be stopped now
  | { state: 'declined' | 'stopped' | 'off' | 'busy' } // nothing charged, and it can be tried again or cancelled
  | { state: 'cancelled' }
  | { state: 'done'; amount: number; brand: string; last4: string; app?: string; aid?: string } // amount = with the tip picked on the reader
export type Reader = { id: string; name: string; till?: string; on?: boolean } // till = the letter of the one that uses it
export type CardsInfo = { account: 'none' | 'more' | 'ready'; readers: Reader[] } // more = Stripe still needs details
export type Address = { line1: string; city: string; state: string; postal_code: string }

// "12 Main St, Brooklyn, NY 11201", as people write it. Stripe wants it in parts.
export function splitAddress(text: string): Address | undefined {
  const m = /^(.+?)\s*,\s*([^,]+?)\s*,?\s+([A-Za-z]{2})\.?,?\s+(\d{5})(?:-\d{4})?(?:\s*,?\s*(?:USA?|United States))?$/.exec(text.replace(/\s*\n\s*/g, ', ').trim())
  return m ? { line1: m[1], city: m[2], state: m[3].toUpperCase(), postal_code: m[4] } : undefined
}
export const LEAST_CARD = 50 // cents; Stripe takes nothing below
