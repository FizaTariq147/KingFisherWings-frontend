import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
for name, y0, y1 in [
    ("FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", 260, 290),
    ("FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", 160, 190),
]:
    doc = fitz.open(root / name)
    page = doc[0]
    print("==", name)
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["bbox"][3] < y0 or s["bbox"][1] > y1:
                    continue
                t = s["text"].strip()
                if t:
                    print(f"{s['bbox'][1]:.1f} {s['bbox'][0]:.1f} {t}")
    if "21" in name:
        print("-- drawings --")
        for d in page.get_drawings():
            r = d["rect"]
            if 300 <= r.y0 <= 360 or 300 <= r.y1 <= 360:
                print(f"{r.x0:.1f},{r.y0:.1f}-{r.x1:.1f},{r.y1:.1f}")
    doc.close()
