import fitz
from pathlib import Path

def dump(path, y0, y1, label):
    page = fitz.open(path)[0]
    print("==", label, page.rect)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for span in line["spans"]:
                t = span["text"].strip()
                y = span["bbox"][1]
                if t and y0 < y < y1 and span["size"] >= 6.5:
                    print(f"  T {t[:48]!r} x={span['bbox'][0]:.1f}-{span['bbox'][2]:.1f} y={y:.1f}-{span['bbox'][3]:.1f} sz={span['size']:.2f}")
    seen = set()
    for d in page.get_drawings():
        for item in d["items"]:
            if item[0] != "l":
                continue
            p1, p2 = item[1], item[2]
            if abs(p1.y - p2.y) > 0.8 or abs(p1.x - p2.x) < 40:
                continue
            y = round(p1.y, 1)
            if y0 < y < y1 and y not in seen:
                seen.add(y)
                print(f"  H {y} x={min(p1.x,p2.x):.1f}-{max(p1.x,p2.x):.1f}")

base = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
dump(base / "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", 380, 500, "live-f8")
dump("reports/references/files/invoice-report-format-8-standard-invoice-arabic.pdf", 380, 500, "pin-f8")
dump(base / "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", 300, 380, "live-f5")
dump("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf", 300, 380, "pin-f5")

# tight qty crop
page = fitz.open(base / "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=fitz.Rect(200, 320, 300, 365), alpha=False).save(base / "f5-qty.png")
page = fitz.open(base / "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf")[0]
page.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 400, 585, 490), alpha=False).save(base / "f8-tight.png")
pin = fitz.open("reports/references/files/invoice-report-format-8-standard-invoice-arabic.pdf")[0]
pin.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 400, 585, 490), alpha=False).save(base / "f8-pin-tight.png")
