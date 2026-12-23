import re
from pathlib import Path
import fitz

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit")
batch = root / "batch-now"
out = root / "batch-sheets"
out.mkdir(exist_ok=True)
audit = (root / "invoice-map-audit.txt").read_text(encoding="utf-8").splitlines()
refs = Path("reports/references/files")
files = list(refs.glob("*.pdf"))

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

by_norm = {}
for p in files:
    by_norm.setdefault(norm(p.name), p)

rows = []
for line in audit:
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial = int(parts[0])
    pin_name = parts[4] or parts[5]
    gen = next(batch.glob(f"{serial:03d}-*.pdf"))
    pin = by_norm.get(norm(pin_name)) if pin_name else None
    # Official Standard Invoice sample is the scanned pin, not the FG face file.
    if parts[2] == "STANDARD_INVOICE_RPM_REF_79":
        pin = by_norm.get(norm("standard_invoice_rpm_ref_79.pdf"))
    rows.append((serial, parts[2], gen, pin))

# 4 formats per sheet: each row is pin | generated, scaled to width 280
sheet_w, sheet_h = 900, 1200
for start in range(0, len(rows), 4):
    group = rows[start:start + 4]
    sheet = fitz.open()
    page = sheet.new_page(width=sheet_w, height=sheet_h)
    page.insert_text((12, 16), f"batch {group[0][0]}-{group[-1][0]}  pin left / generated right", fontsize=9)
    for i, (serial, code, gen, pin) in enumerate(group):
        y = 28 + i * 290
        page.insert_text((12, y + 10), f"{serial} {code}"[:90], fontsize=7)
        gen_doc = fitz.open(gen)
        gen_pix = gen_doc[0].get_pixmap(matrix=fitz.Matrix(0.42, 0.42), alpha=False)
        if pin:
            pin_doc = fitz.open(pin)
            pin_pix = pin_doc[0].get_pixmap(matrix=fitz.Matrix(0.42, 0.42), alpha=False)
            page.insert_image(fitz.Rect(12, y + 14, 430, y + 280), pixmap=pin_pix)
            pin_doc.close()
        else:
            page.insert_text((20, y + 40), "NO PIN", fontsize=10)
        page.insert_image(fitz.Rect(450, y + 14, 888, y + 280), pixmap=gen_pix)
        gen_doc.close()
    sheet.save(out / f"sheet-{group[0][0]:03d}-{group[-1][0]:03d}.png")
    sheet.close()
    print("wrote", group[0][0], group[-1][0])
