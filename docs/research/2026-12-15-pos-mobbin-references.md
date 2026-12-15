# POS: Mobbin UI references

Mobbin has no real POS apps. These are consumer and business apps with the same parts. All are iOS (Mobbin has no Android). Patterns only, not styles to copy.

## Summary

- The calmest references (Honest Greens, Cash App, PayPal, Venmo) already look close to Gentle Monster: white space, black ink, one black pill button
- The worst ones (Shopee, Setel, Gojek) fill the money moment with banners, ratings and promos. That is exactly what Indian budget POS apps do mid-sale
- Squarespace "Add Product" is the best model for module fields: a short base form, then switch rows that open extra fields
- Done screens everywhere put the amount huge and status small. We keep that, drop everything below it but Print and WhatsApp
- PIN screens are solved: 4 boxes + big number pad. Use it as is

## Parts

| Part | Pattern on Mobbin | Best example | Bad example | How we do better |
|---|---|---|---|---|
| Shop type at setup | One question per screen, big rows, black Done | [Cash App category](https://mobbin.com/flows/2c3dbca7-488f-4169-8790-3762258feca9?tab=screens&utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [N26 account type](https://mobbin.com/flows/6b593b95-de58-4c28-a343-0022182ffa87?tab=screens&utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) | [Revolut Business](https://mobbin.com/flows/13c20a32-43c8-41a6-bb5f-63f8371b1683?tab=screens&utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): 37 screens | 6 questions max, shop type as a grid of words, no ID or address before the first sale |
| Sell grid | Item grid, total bottom, one black pill with the price | [Honest Greens](https://mobbin.com/screens/c65a30c2-00df-4de9-bcd4-d498692dea2c?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) | [Shopee basket](https://mobbin.com/screens/327649de-8c87-4c80-b465-f1685e466a4a?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): discount badges, voucher upsell | Text tiles by default (photos optional), price in the Charge button, no badges |
| Payment sheet | Bottom sheet, one row per method | [Wolt](https://mobbin.com/screens/eb8e6d40-c591-41f1-88cc-4729b1663900?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [Snoonu](https://mobbin.com/screens/fa01e6ef-de1c-4fdf-b20f-407a649483d5?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) | [Careem](https://mobbin.com/screens/4d525d6e-1aef-4c37-963c-0c8b6cc72816?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): toggles, radios and Confirm | Three stacked full-width buttons (UPI, Cash, Split). One tap starts the payment, no radio + Confirm |
| Done / receipt | Amount huge, status small, Share below | [Google Pay](https://mobbin.com/screens/a720d25a-23d3-4dd1-bff0-fe6ef6fe7dca?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [Vipps](https://mobbin.com/screens/5728a722-78c7-44eb-897b-bb3d3342f45e?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) | [Shopee](https://mobbin.com/screens/7a292d79-f006-45f4-a213-e9184f5f2aa6?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) promo banner, [Setel](https://mobbin.com/screens/04020309-c2eb-4e19-ad07-2bd1458f2883?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) rating slider | Amount + "Paid", then Print, WhatsApp, New sale. Auto return to Sell after a few seconds |
| Add item | Short form, extras behind rows | [Squarespace](https://mobbin.com/screens/ab9e325f-5d53-4509-b22b-f8191f5ff311?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (Track stock switch, Add variants row), [PayPal](https://mobbin.com/screens/d73c642f-36ac-4a73-857b-e07587a8079b?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (name, price, tax, Save) | [Universe](https://mobbin.com/screens/4ef5c850-bd4f-4656-9cad-782f4f7c79e6?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): many switch groups up front | Name, price, tax only. Each switched-on module adds one +/- row (Sizes, Weight, Expiry, IMEI) |
| Day summary | One big number, small rows below | [BitePal](https://mobbin.com/screens/a293713d-ead0-4d61-8ef9-fb19cabe2c54?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) (big number + rows), [N26 insights](https://mobbin.com/screens/67ed8b2a-7472-4f01-a53a-f1afba6cdf94?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) | [Bevel](https://mobbin.com/screens/9bd15c0a-b45b-48f4-98a0-f86762959c81?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp): rings, promos, cards | Today total huge, then Cash and UPI rows, then Close day. No charts in v1 |
| PIN lock | 4 boxes + big number pad | [Venmo](https://mobbin.com/screens/02e071b2-f1a8-4336-bce3-82863da55b2e?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp), [N26](https://mobbin.com/screens/fa8e8f64-bfaa-498d-94d6-a9ab91acf358?utm_source=claude-code&utm_medium=ai-assistant&utm_source_platform=mcp) | none | Our own big pad (not the system keyboard), staff names above the boxes |

## Rules taken from this

| Rule | Source |
|---|---|
| The money moment has nothing else on screen | Bad: Shopee, Setel, Vyapar upsell |
| One tap per payment method, no select-then-confirm | Bad: Careem |
| Forms start short and grow by switch rows | Good: Squarespace |
| Price lives inside the main button | Good: Honest Greens |
| Setup stays under 7 screens | Bad: Revolut Business |
