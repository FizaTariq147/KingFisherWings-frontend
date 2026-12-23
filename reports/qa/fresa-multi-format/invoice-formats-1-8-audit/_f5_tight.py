import fitz
from pathlib import Path

page = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
clip = fitz.Rect(200, 328, 420, 365)
page.get_pixmap(matrix=fitz.Matrix(3, 3), clip=clip, alpha=False).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-qty-tight.png"
)
print("saved")
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for line in b["lines"]:
        for span in line["spans"]:
            t = span["text"].strip()
            if t in {"1", "12,000.00", "AED", "1.00000"} or "12,000" in t or t.startswith("1 "):
                y0 = span["bbox"][1]
                if 330 < y0 < 360:
                    print(f"{t!r} x={span['bbox'][0]:.1f}-{span['bbox'][2]:.1f} y={y0:.1f}")
