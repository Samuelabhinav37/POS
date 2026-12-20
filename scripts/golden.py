# Independent reference for src/money/price.ts, written separately with exact fractions.
# Writes src/money/golden.json: 50 carts with expected results. Run: python scripts/golden.py
import json, random
from fractions import Fraction as F
from math import floor, ceil

def half_up(x: F) -> int:
    return floor(x + F(1, 2))

def price(cart):
    inclusive = cart.get("inclusive", True)
    gst = cart.get("gst", True)
    round_off = cart.get("roundOff", True)
    bill_d = cart.get("billDiscount", 0)
    gross = [half_up(F(l["price"] * l["qty"], 1000)) for l in cart["lines"]]
    net = [g - l.get("discount", 0) for g, l in zip(gross, cart["lines"])]
    total_net = sum(net)
    if bill_d:
        exact = [F(bill_d * n, total_net) for n in net]
        share = [floor(e) for e in exact]
        left = bill_d - sum(share)
        order = sorted(range(len(net)), key=lambda i: (-(exact[i] - share[i]), i))
        for i in order[:left]:
            share[i] += 1
        net = [n - s for n, s in zip(net, share)]
    lines, rates = [], {}
    for g, n, l in zip(gross, net, cart["lines"]):
        r = F(str(l["rate"]))
        if not gst or r == 0:
            lines.append(dict(gross=g, net=n, taxable=n, cgst=0, sgst=0))
            continue
        if inclusive:
            taxable = half_up(n * 100 / (100 + r)); tax = n - taxable
        else:
            taxable = n; tax = half_up(n * r / 100)
        c, s = ceil(F(tax, 2)), floor(F(tax, 2))
        lines.append(dict(gross=g, net=n, taxable=taxable, cgst=c, sgst=s))
        t = rates.setdefault(l["rate"], dict(rate=l["rate"], taxable=0, cgst=0, sgst=0))
        t["taxable"] += taxable; t["cgst"] += c; t["sgst"] += s
    taxable = sum(x["taxable"] for x in lines)
    tax = sum(x["cgst"] + x["sgst"] for x in lines)
    exact = taxable + tax
    total = half_up(F(exact, 100)) * 100 if round_off else exact
    return dict(lines=lines, rates=sorted(rates.values(), key=lambda t: t["rate"]),
                taxable=taxable, tax=tax, roundOff=total - exact, total=total)

MENU = [2000, 1200, 4000, 11000, 2500, 3000, 3500, 14000, 999, 4950, 17700, 33]  # paise
RATES = [5, 5, 5, 18, 0, 40, 12, 0.25, 3]
rnd = random.Random(20261220)
carts = [
    # hand-checked anchors, see price.test.ts
    {"name": "round 6 order", "lines": [{"price": 2000, "qty": 2000, "rate": 5}, {"price": 2500, "qty": 2000, "rate": 5}, {"price": 11000, "qty": 1000, "rate": 5}]},
    {"name": "one chai no gst", "gst": False, "lines": [{"price": 2000, "qty": 1000, "rate": 5}]},
    {"name": "exclusive 18", "inclusive": False, "lines": [{"price": 10000, "qty": 1000, "rate": 18}]},
    {"name": "half kg", "lines": [{"price": 6050, "qty": 500, "rate": 0}]},
    {"name": "round off up", "inclusive": False, "lines": [{"price": 1000, "qty": 3000, "rate": 5}, {"price": 49, "qty": 1000, "rate": 0}]},
]
while len(carts) < 50:
    n = rnd.randint(1, 6)
    lines = []
    for _ in range(n):
        p = rnd.choice(MENU)
        q = rnd.choice([1000, 1000, 2000, 3000, 250, 1500, 750, 12000])
        l = {"price": p, "qty": q, "rate": rnd.choice(RATES)}
        g = half_up(F(p * q, 1000))
        if rnd.random() < 0.25 and g > 0:
            l["discount"] = rnd.randint(0, g)
        lines.append(l)
    c = {"name": f"random {len(carts)}", "lines": lines}
    if rnd.random() < 0.3: c["inclusive"] = False
    if rnd.random() < 0.15: c["gst"] = False
    if rnd.random() < 0.15: c["roundOff"] = False
    nets = sum(half_up(F(l["price"] * l["qty"], 1000)) - l.get("discount", 0) for l in lines)
    if rnd.random() < 0.3 and nets > 0:
        c["billDiscount"] = rnd.randint(1, nets)
    carts.append(c)

for c in carts:
    c["expect"] = price(c)
json.dump(carts, open("src/money/golden.json", "w"), indent=1)
print(len(carts), "carts")
