import fitz
from pathlib import Path
src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
for path in sorted(src.glob("FIX-INVOICE_REPORT_FORMAT_*.pdf")):
    page = fitz.open(path)[0]
    h = page.rect.height
    print("====", path.name, page.rect)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                if y0 > h - 70 or "Printed" in t or "Print Date" in t or t.startswith("ELECTRONIC") or t in ("ACCOUNT", "SWIFT ID", "SWIFT"):
                    print(f"  y={y0:.1f} x={x0:.1f}-{x1:.1f} {t}")
