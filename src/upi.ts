export const validUpi = (id: string) => /^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z][a-zA-Z0-9.\-]{1,64}$/.test(id.trim())

// Static UPI intent with the amount filled in. No tr or mc: those mark a merchant QR and some apps
// decline them for personal or small-shop UPI IDs. The cashier confirms by soundbox or the customer's screen.
export const upiLink = (o: { upi: string; name: string; amount: number; note: string }) =>
  'upi://pay?' + new URLSearchParams({ pa: o.upi.trim(), pn: o.name.slice(0, 50), am: (o.amount / 100).toFixed(2), cu: 'INR', tn: o.note.slice(0, 50) }).toString().replace(/\+/g, '%20')
