import re
from pathlib import Path
import fitz

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit")
batch = root / "batch-now"
out = root / "batch-bands"
out.mkdir(exist_ok=True)
audit = (root / "invoice-map-audit.txt").read_text(encoding="utf-8").splitlines()
refs = Path("reports/references/files")
by_norm = {re.sub(r"[^a-z0-9]", "", p.name.lower()): p for p in refs.glob("*.pdf")}

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

def charge_band(page):
    hits = []
    for w in page.get_text("words"):
        if re.search(r"^(Charges?|Description|Particulars|SAC)$", w[4], re.I):
            hits.append(w[1])
    if hits:
        y = min(hits)
        return fitz.Rect(0, max(0, y - 18), page.rect.width, min(page.rect.height, y + 92))
    h = page.rect.height
    return fitz.Rect(0, h * 0.38, page.rect.width, h * 0.62)

rows = []
for line in audit:
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial = int(parts[0])
    pin_name = parts[4] or parts[5]
    if parts[2] == "STANDARD_INVOICE_RPM_REF_79":
        pin_name = "standard_invoice_rpm_ref_79.pdf"
    rows.append((serial, next(batch.glob(f"{serial:03d}-*.pdf")), by_norm.get(norm(pin_name)) if pin_name else None))

for start in range(0, len(rows), 4):
    group = rows[start:start + 4]
    doc = fitz.open()
    page = doc.new_page(width=1200, height=900)
    for i, (serial, gen, pin) in enumerate(group):
        y = 8 + i * 222
        page.insert_text((8, y + 10), str(serial), fontsize=9)
        gen_doc = fitz.open(gen)
        gp = gen_doc[0]
        gclip = charge_band(gp)
        # rotated landscape pages: crop the visual charge area by using the displayed pixmap later
        if gclip.height < 8 or gclip.width < 8:
            gclip = fitz.Rect(0, gp.rect.height * 0.35, gp.rect.width, gp.rect.height * 0.65)
        gpix = gp.get_pixmap(matrix=fitz.Matrix(1.15, 1.15), clip=gclip, alpha=False)
        if gpix.width < 2 or gpix.height < 2:
            gpix = gp.get_pixmap(matrix=fitz.Matrix(0.7, 0.7), alpha=False)
        page.insert_image(fitz.Rect(28, y + 14, 610, y + 214), pixmap=gpix)
        gen_doc.close()
        if pin:
            pin_doc = fitz.open(pin)
            pp = pin_doc[0]
            pclip = charge_band(pp)
            if pclip.height < 8 or pclip.width < 8:
                pclip = fitz.Rect(0, pp.rect.height * 0.35, pp.rect.width, pp.rect.height * 0.65)
            ppix = pp.get_pixmap(matrix=fitz.Matrix(1.15, 1.15), clip=pclip, alpha=False)
            if ppix.width < 2 or ppix.height < 2:
                ppix = pp.get_pixmap(matrix=fitz.Matrix(0.7, 0.7), alpha=False)
            page.insert_image(fitz.Rect(620, y + 14, 1190, y + 214), pixmap=ppix)
            pin_doc.close()
        else:
            page.insert_text((640, y + 40), "NO PIN", fontsize=12)
    page.get_pixmap(alpha=False).save(str(out / f"band-{group[0][0]:03d}.jpg"), jpg_quality=60)
    doc.close()
print("bands", len(list(out.glob('*.jpg'))))
