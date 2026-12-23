import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
files = [
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf",
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf",
    "LEFTOVER_INVOICE_FORMAT14_JASPER.pdf",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
]
needles = (
    "Ocean",
    "handling",
    "carriage",
    "12,000",
    "22,700",
    "Chargeable",
    "Gross",
    "676876",
    "Terms",
    "1.00000",
)
for name in files:
    doc = fitz.open(out / name)
    page = doc[0]
    print("====", name, "h", round(page.rect.height, 1))
    spans = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for span in line["spans"]:
                t = span["text"].strip()
                if t and any(n.lower() in t.lower() for n in needles):
                    spans.append(span)
    for span in spans:
        x0, y0, x1, y1 = span["bbox"]
        print(
            f"  {span['text']!r} size={span['size']:.2f} "
            f"x={x0:.1f}-{x1:.1f} y={y0:.1f}-{y1:.1f}"
        )
    print("  H lines near charge:")
    for d in page.get_drawings():
        for item in d["items"]:
            if item[0] != "l":
                continue
            p1, p2 = item[1], item[2]
            if abs(p1.y - p2.y) > 0.8:
                continue
            if abs(p1.x - p2.x) < 40:
                continue
            y = p1.y
            if 250 < y < 560:
                print(f"    y={y:.1f} x={min(p1.x, p2.x):.1f}-{max(p1.x, p2.x):.1f}")
