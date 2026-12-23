import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
pdf = out / "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
doc = fitz.open(pdf)
page = doc[0]
print("page", page.rect)
words = page.get_text("words")
print("--- words y 300-380 ---")
for w in words:
    x0, y0, x1, y1, text, *_ = w
    if 300 <= y0 <= 390:
        print(f"{x0:7.1f} {y0:6.1f} {x1:7.1f} {y1:6.1f} {text}")

print("--- drawings h-lines y 300-380 ---")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.height < 1.6 and 290 <= r.y0 <= 380 and r.width > 40:
        print(f"h y={r.y0:.2f} x={r.x0:.1f}-{r.x1:.1f} w={r.width:.1f}")

crop = fitz.Rect(10, 300, 590, 380)
pix = page.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=crop)
pix.save(out / "F5-charge-wrap.png")
cargo = fitz.Rect(10, 360, 590, 470)
page.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), clip=cargo).save(out / "F5-cargo-wrap.png")
page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3)).save(out / "F5-page-wrap.png")
print("saved crops")

pin = Path("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")
if pin.exists():
    p = fitz.open(pin)[0]
    p.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 290, 590, 380)).save(out / "F5-pin-charge.png")
    print("pin saved")
