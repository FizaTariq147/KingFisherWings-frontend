import fitz
from pathlib import Path

pins = [
    ("purch", r"reports/references/files/purchase-invoice-report-format-1.pdf", 140, 420),
    ("prof", r"reports/references/files/proforma-invoice-all-charges-report-format.pdf", 140, 520),
    ("tax", r"reports/references/files/tax_invoice_india_rpm_ref_351.pdf", 140, 520),
    ("f10", r"reports/references/files/invoice-report-format-10-standard-invoice.pdf", 140, 280),
]
for tag, path, y0, y1 in pins:
    doc = fitz.open(path)
    page = doc[0]
    print("\n==", tag, page.rect)
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["bbox"][3] < y0 or s["bbox"][1] > y1:
                    continue
                t = s["text"].strip()
                if t:
                    print(f"{s['bbox'][1]:.1f}-{s['bbox'][3]:.1f} x={s['bbox'][0]:.1f} {t}")
    doc.close()
