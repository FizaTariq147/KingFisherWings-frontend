import fitz

for code, y0, y1 in (
    ("INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC", 430, 520),
    ("LEFTOVER_INVOICE_FORMAT14_JASPER", 250, 430),
    ("INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA", 300, 420),
):
    page = fitz.open(
        f"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/{code}.pdf"
    )[0]
    print("====", code)
    seen = set()
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                text = s["text"].strip()
                if not text or not (y0 <= s["bbox"][1] <= y1):
                    continue
                key = (round(s["bbox"][0], 1), round(s["bbox"][1], 1), text)
                if key in seen:
                    continue
                seen.add(key)
                bb = s["bbox"]
                print(
                    f"  x0={bb[0]:7.2f} x1={bb[2]:7.2f} top={bb[1]:7.2f} bot={bb[3]:7.2f} sz={s['size']:4.1f} {text}"
                )
    page.get_pixmap(matrix=fitz.Matrix(2.2, 2.2), clip=fitz.Rect(12, y0, 582, y1)).save(
        f"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/{code}-band.png"
    )
