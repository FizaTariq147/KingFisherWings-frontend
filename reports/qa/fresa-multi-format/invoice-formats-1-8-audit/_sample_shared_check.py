import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
codes = [
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC",
    "LEFTOVER_INVOICE_FORMAT14_JASPER",
]
for code in codes:
    path = out / f"{code}.pdf"
    doc = fitz.open(path)
    page = doc[0]
    text = page.get_text("text")
    print("====", code, "pages", doc.page_count, "size", tuple(round(v, 1) for v in page.rect[2:]))
    for needle in (
        "Ocean Freight international",
        "carriage and handling",
        "12,000.00",
        "Hassan Ahmed",
        "CUD89304",
        "FRESA",
        "2.000",
        "0.660",
    ):
        print(f"  {needle}: {text.count(needle)}")
    # spans below 6 pt in the body
    tiny = []
    outside = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for span in line["spans"]:
                raw = span["text"].strip()
                if not raw:
                    continue
                if span["size"] < 6 and span["bbox"][1] > 80:
                    tiny.append((round(span["size"], 2), raw[:40]))
                x0, y0, x1, y1 = span["bbox"]
                if x0 < -1 or y0 < -1 or x1 > page.rect.width + 1 or y1 > page.rect.height + 1:
                    outside.append(raw[:40])
    print("  tiny", tiny[:8], "count", len(tiny))
    print("  outside", outside[:6])
    page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3), alpha=False).save(str(out / f"{code}-shared.png"))
