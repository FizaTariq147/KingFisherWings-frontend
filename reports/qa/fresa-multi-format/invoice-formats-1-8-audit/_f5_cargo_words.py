import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
doc = fitz.open(out / "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")
page = doc[0]
print("--- cargo words y 400-520 ---")
for w in page.get_text("words"):
    x0, y0, x1, y1, text, *_ = w
    if 400 <= y0 <= 530:
        print(f"{x0:7.1f} {y0:6.1f} {x1:7.1f} {y1:6.1f} {text}")
page.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 400, 590, 500)).save(out / "F5-cargo-tight.png")
page.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(10, 500, 590, 620)).save(out / "F5-bank-tight.png")

for code, name in [
    ("F1", "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf"),
    ("F3", "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf"),
]:
    p = fitz.open(out / name)[0]
    p.get_pixmap(matrix=fitz.Matrix(1.3, 1.3)).save(out / f"{code}-regress.png")
    print(code, "page", p.rect, "words", len(p.get_text("words")))
