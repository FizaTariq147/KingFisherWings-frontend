import re
from pathlib import Path
import fitz

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit")
batch = root / "batch-now"
out = root / "batch-pairs"
out.mkdir(exist_ok=True)
audit = (root / "invoice-map-audit.txt").read_text(encoding="utf-8").splitlines()
refs = Path("reports/references/files")
by_norm = {re.sub(r"[^a-z0-9]", "", p.name.lower()): p for p in refs.glob("*.pdf")}

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

rows = []
for line in audit:
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial = int(parts[0])
    pin_name = parts[4] or parts[5]
    if parts[2] == "STANDARD_INVOICE_RPM_REF_79":
        pin_name = "standard_invoice_rpm_ref_79.pdf"
    rows.append((serial, parts[2], next(batch.glob(f"{serial:03d}-*.pdf")), by_norm.get(norm(pin_name)) if pin_name else None))

# Two formats per sheet. Each format: pin on top, generated below, full page scaled to width 520.
for start in range(0, len(rows), 2):
    group = rows[start:start + 2]
    doc = fitz.open()
    page = doc.new_page(width=1100, height=780)
    for i, (serial, code, gen, pin) in enumerate(group):
        x = 10 + i * 545
        page.insert_text((x, 14), f"{serial} {code}"[:70], fontsize=8)
        if pin:
            pin_doc = fitz.open(pin)
            pix = pin_doc[0].get_pixmap(matrix=fitz.Matrix(0.72, 0.72), alpha=False)
            # fit into 520 x 360
            page.insert_image(fitz.Rect(x, 20, x + 520, 390), pixmap=pix)
            pin_doc.close()
        gen_doc = fitz.open(gen)
        pix = gen_doc[0].get_pixmap(matrix=fitz.Matrix(0.72, 0.72), alpha=False)
        page.insert_image(fitz.Rect(x, 400, x + 520, 770), pixmap=pix)
        gen_doc.close()
    pix = page.get_pixmap(matrix=fitz.Matrix(1, 1), alpha=False)
    pix.save(str(out / f"pair-{group[0][0]:03d}.jpg"), jpg_quality=62)
    doc.close()
print("pairs", len(list(out.glob("*.jpg"))))
