import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
jobs = [
    ("INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf", "f1", (0, 280, 595, 520)),
    ("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", "f3", (0, 250, 595, 430)),
    ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", "f5", (0, 280, 595, 430)),
    ("INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", "f8", (0, 360, 595, 520)),
    ("LEFTOVER_INVOICE_FORMAT14_JASPER.pdf", "f14", (0, 280, 595, 430)),
]
for name, tag, clip in jobs:
    doc = fitz.open(out / name)
    page = doc[0]
    print("==", tag, "pages", doc.page_count, "size", page.rect)
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(*clip), alpha=False)
    pix.save(out / f"{tag}-charge.png")
    full = page.get_pixmap(matrix=fitz.Matrix(1.15, 1.15), alpha=False)
    full.save(out / f"{tag}-page.png")
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for span in line["spans"]:
                t = span["text"].strip()
                if not t:
                    continue
                y = span["bbox"][1]
                if clip[1] - 20 < y < clip[3] + 10 and (
                    t.startswith("Ocean")
                    or t in {"handling", "1", "12,000.00", "AED", "2", "200"}
                    or "Charge" in t
                    or "Charges" in t
                    or t.startswith("FREIGHT")
                    or t.startswith("THC")
                ):
                    print(f"  {t!r} x={span['bbox'][0]:.1f} y={y:.1f}-{span['bbox'][3]:.1f} sz={span['size']:.2f}")
print("crops written")
