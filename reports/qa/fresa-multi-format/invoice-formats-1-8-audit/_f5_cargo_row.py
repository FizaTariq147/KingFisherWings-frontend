import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
page = fitz.open(out / "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=fitz.Rect(10, 460, 590, 540)).save(out / "F5-cargo-row.png")
pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]
pin.get_pixmap(matrix=fitz.Matrix(2.0, 2.0), clip=fitz.Rect(10, 430, 590, 540)).save(out / "F5-pin-cargo.png")
print("pin page", pin.rect)
print("--- gen cargo spans ---")
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b.get("lines", []):
        for s in line.get("spans", []):
            y = s["bbox"][1]
            if 490 <= y <= 530 and s["text"].strip():
                print(f"{s['bbox'][0]:7.1f} {y:6.1f} {s['size']:4.1f} {s['text']}")
