import fitz
from pathlib import Path
src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
jobs = [
    ("14", "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf", 280, 450),
    ("15", "FIX-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf", 290, 450),
    ("17", "FIX-INVOICE_REPORT_FORMAT_17_INVOICE_JASPER.pdf", 270, 440),
    ("8", "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", 520, 842),
    ("12", "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", 620, 793),
]
for tag, name, ylo, yhi in jobs:
    path = src / name
    if not path.exists():
        print("missing", name)
        continue
    page = fitz.open(path)[0]
    print("==== GEN", tag, page.rect)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                if ylo <= y0 <= yhi:
                    print(f"  y={y0:.1f} x={x0:.1f}-{x1:.1f} sz={s['size']:.1f} {t}")
