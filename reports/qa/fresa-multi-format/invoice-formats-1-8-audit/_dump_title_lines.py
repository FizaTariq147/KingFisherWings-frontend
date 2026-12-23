import fitz
from pathlib import Path

gen = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-SIMPLE_INVOICE_RPM_REF_325.pdf")
doc = fitz.open(gen)
page = doc[0]
print("generated drawings y 55-130")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.y1 < 55 or r.y0 > 130:
        continue
    print(
        f"{d['type']:2} {r.x0:6.1f},{r.y0:6.1f} {r.x1:6.1f},{r.y1:6.1f} "
        f"w={r.width:6.1f} h={r.height:5.1f} color={d.get('color')} fill={d.get('fill')} lw={d.get('width')}"
    )
doc.close()

# pin simple face title band from measured json via node is heavy; dump pin pdf if present
pins = list(Path("reports/references/files").glob("*SIMPLE*325*")) + list(
    Path("reports/references/files").glob("*simple*invoice*")
)
print("pin candidates", [p.name for p in pins[:12]])
