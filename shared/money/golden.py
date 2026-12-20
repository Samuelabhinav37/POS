# Independent reference for shared/money/price.ts, written separately with exact fractions.
# Writes shared/money/golden.json: India carts (tax inside the price, rounded per line, CGST/SGST,
# total rounded to the rupee) and US carts (tax on top, rounded once per rate on the whole bill).
# Run from the repo root: python -I shared/money/golden.py
import json, random, os
from fractions import Fraction as F
from math import floor

def half_up(x: F) -> int:
    return floor(x + F(1, 2))

def largest_remainder(total, weights):
    s = sum(weights)
    exact = [F(total * w, s) for w in weights]
    share = [floor(e) for e in exact]
    left = total - sum(share)
    for i in sorted(range(len(weights)), key=lambda i: (-(exact[i] - share[i]), i))[:left]:
        share[i] += 1
    return share

def price(cart):
    pol = cart["policy"]
    inclusive, per_line, parts, step = pol["inclusive"], pol["perLine"], pol.get("parts", []), pol.get("cashStep", 0)
    tax_off = cart.get("taxOff", False)
    gross = [half_up(F(l["price"] * l["qty"], 1000)) for l in cart["lines"]]
    net = [g - l.get("discount", 0) for g, l in zip(gross, cart["lines"])]
    bill_d = cart.get("billDiscount", 0)
    if bill_d:
        net = [n - s for n, s in zip(net, largest_remainder(bill_d, net))]
    rate = [F(str(l["rate"])) for l in cart["lines"]]
    taxed = [not tax_off and r != 0 for r in rate]

    def split(r, n):  # (taxable, tax) of n minor units at r percent
        if inclusive:
            t = half_up(n * 100 / (100 + r)); return t, n - t
        return n, half_up(n * r / 100)

    tax = [0] * len(net)
    if per_line:
        for i, n in enumerate(net):
            if taxed[i]: tax[i] = split(rate[i], n)[1]
    else:
        for r in sorted({rate[i] for i in range(len(net)) if taxed[i]}):
            idx = [i for i in range(len(net)) if taxed[i] and rate[i] == r]
            group = sum(net[i] for i in idx)
            t = split(r, group)[1]
            if group:
                for i, s in zip(idx, largest_remainder(t, [net[i] for i in idx])): tax[i] = s

    lines = [dict(gross=g, net=n, taxable=n - t if inclusive else n, tax=t) for g, n, t in zip(gross, net, tax)]
    rates = {}
    for i, l in enumerate(cart["lines"]):
        if not taxed[i]: continue
        e = rates.setdefault(rate[i], dict(rate=l["rate"], taxable=0, tax=0, parts=[0] * len(parts)))
        e["taxable"] += lines[i]["taxable"]; e["tax"] += lines[i]["tax"]
        if parts:  # each line's tax in equal parts, odd units to the first parts
            base, extra = divmod(lines[i]["tax"], len(parts))
            e["parts"] = [v + base + (1 if j < extra else 0) for j, v in enumerate(e["parts"])]
    out_rates = [rates[k] for k in sorted(rates)]
    taxable = sum(l["taxable"] for l in lines)
    tax_total = sum(l["tax"] for l in lines)
    exact = taxable + tax_total
    total = half_up(F(exact, step)) * step if step else exact
    return dict(lines=lines, rates=out_rates, taxable=taxable, tax=tax_total, rounding=total - exact, total=total)

IN = {"inclusive": True, "perLine": True, "parts": ["CGST", "SGST"], "cashStep": 100}
US = {"inclusive": False, "perLine": False}

rnd = random.Random(20261220)
carts = [
    # hand-checked anchors, see price.test.ts
    {"name": "in: round 6 order", "policy": IN, "lines": [{"price": 2000, "qty": 2000, "rate": 5}, {"price": 2500, "qty": 2000, "rate": 5}, {"price": 11000, "qty": 1000, "rate": 5}]},
    {"name": "in: one chai not registered", "policy": IN, "taxOff": True, "lines": [{"price": 2000, "qty": 1000, "rate": 5}]},
    {"name": "in: exclusive 18", "policy": {**IN, "inclusive": False}, "lines": [{"price": 10000, "qty": 1000, "rate": 18}]},
    {"name": "in: half kg", "policy": IN, "lines": [{"price": 6050, "qty": 500, "rate": 0}]},
    {"name": "us: corner cafe order 8%", "policy": US, "lines": [{"price": 450, "qty": 2000, "rate": 8}, {"price": 420, "qty": 1000, "rate": 8}, {"price": 500, "qty": 1000, "rate": 8}, {"price": 380, "qty": 1000, "rate": 8}, {"price": 400, "qty": 1000, "rate": 8}]},
    {"name": "us: nyc 8.875", "policy": US, "lines": [{"price": 2600, "qty": 1000, "rate": 8.875}]},
    {"name": "us: two dimes at 7% round once", "policy": US, "lines": [{"price": 10, "qty": 1000, "rate": 7}, {"price": 10, "qty": 1000, "rate": 7}]},
]

def random_cart(name, policy, menu, rates):
    lines = []
    for _ in range(rnd.randint(1, 6)):
        p = rnd.choice(menu)
        q = rnd.choice([1000, 1000, 2000, 3000, 250, 1500, 750, 12000])
        l = {"price": p, "qty": q, "rate": rnd.choice(rates)}
        g = half_up(F(p * q, 1000))
        if rnd.random() < 0.25 and g > 0:
            l["discount"] = rnd.randint(0, g)
        lines.append(l)
    c = {"name": name, "policy": dict(policy), "lines": lines}
    if rnd.random() < 0.3: c["policy"]["inclusive"] = not policy["inclusive"]
    if rnd.random() < 0.15: c["taxOff"] = True
    nets = sum(half_up(F(l["price"] * l["qty"], 1000)) - l.get("discount", 0) for l in lines)
    if rnd.random() < 0.3 and nets > 0:
        c["billDiscount"] = rnd.randint(1, nets)
    return c

IN_MENU = [2000, 1200, 4000, 11000, 2500, 3000, 3500, 14000, 999, 4950, 17700, 33]  # paise
IN_RATES = [5, 5, 5, 18, 0, 40, 12, 0.25, 3]
US_MENU = [450, 420, 500, 350, 380, 950, 390, 320, 1, 7, 890, 1999, 12500]  # cents
US_RATES = [8, 8.875, 10.25, 6.625, 7.25, 0, 9.5, 4.7120, 6]
while len(carts) < 50:
    carts.append(random_cart(f"in: random {len(carts)}", IN, IN_MENU, IN_RATES))
while len(carts) < 100:
    carts.append(random_cart(f"us: random {len(carts)}", US, US_MENU, US_RATES))

for c in carts:
    c["expect"] = price(c)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), "golden.json")
json.dump(carts, open(out, "w"), indent=1)
print(len(carts), "carts")
