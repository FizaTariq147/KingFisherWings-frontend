import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")
for name in [
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf",
    "LEFTOVER_INVOICE_FORMAT14_JASPER.pdf",
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf",
]:
    page = fitz.open(out / name)[0]
    print("====", name)
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for span in line["spans"]:
                t = span["text"].strip()
                if not t:
                    continue
                y0 = span["bbox"][1]
                if name.startswith("INVOICE_REPORT_FORMAT_5") and 320 < y0 < 380:
                    print(f"  {y0:6.1f}-{span['bbox'][3]:6.1f} x={span['bbox'][0]:6.1f}-{span['bbox'][2]:6.1f} {t!r}")
                elif name.startswith("INVOICE_REPORT_FORMAT_8") and 420 < y0 < 480:
                    print(f"  {y0:6.1f}-{span['bbox'][3]:6.1f} x={span['bbox'][0]:6.1f}-{span['bbox'][2]:6.1f} {t!r}")
                elif "FORMAT14" in name and (250 < y0 < 380 or "Pieces" in t or "PACKAGES" in t or "22,700" in t):
                    print(f"  {y0:6.1f}-{span['bbox'][3]:6.1f} x={span['bbox'][0]:6.1f}-{span['bbox'][2]:6.1f} {t!r}")
                elif name.startswith("INVOICE_REPORT_FORMAT_1") and 330 < y0 < 420:
                    print(f"  {y0:6.1f}-{span['bbox'][3]:6.1f} x={span['bbox'][0]:6.1f}-{span['bbox'][2]:6.1f} {t!r}")
    print("  H:")
    seen = set()
    for d in page.get_drawings():
        for item in d["items"]:
            if item[0] != "l":
                continue
            p1, p2 = item[1], item[2]
            if abs(p1.y - p2.y) > 0.8 or abs(p1.x - p2.x) < 80:
                continue
            y = round(p1.y, 1)
            if y in seen:
                continue
            if name.startswith("INVOICE_REPORT_FORMAT_5") and 320 < y < 390:
                seen.add(y)
                print(f"    y={y}")
            elif name.startswith("INVOICE_REPORT_FORMAT_8") and 420 < y < 480:
                seen.add(y)
                print(f"    y={y}")
            elif "FORMAT14" in name and 310 < y < 390:
                seen.add(y)
                print(f"    y={y}")
            elif name.startswith("INVOICE_REPORT_FORMAT_1") and 330 < y < 430:
                seen.add(y)
                print(f"    y={y}")
