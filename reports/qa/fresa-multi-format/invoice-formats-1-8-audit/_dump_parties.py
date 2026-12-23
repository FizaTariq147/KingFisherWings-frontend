import fitz
from pathlib import Path
src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
refs = Path(r"D:\KingFisherWings-frontend\reports\references\files")
needles = ("Hassan", "Shipper", "Consignee", "Client", "Bill To", "Terms", "ELECTRONIC", "GRN", "Client Ref", "AWB", "JOB NO", "Kính", "Người")
for tag in ["4", "10", "13", "14", "16", "18", "19", "20", "21", "3", "1"]:
    matches = list(src.glob(f"FIX-INVOICE_REPORT_FORMAT_{tag}_*.pdf"))
    if not matches:
        continue
    page = fitz.open(matches[0])[0]
    print("==== GEN", tag)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                if any(n.lower() in t.lower() for n in needles) or t.startswith("house") or "colony" in t:
                    x0, y0, x1, y1 = s["bbox"]
                    print(f"  y={y0:.1f} x={x0:.1f}-{x1:.1f} {t[:90]}")
