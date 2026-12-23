import os
import fitz

out = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix"
for code in [
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
]:
    doc = fitz.open(os.path.join(out, f"{code}.pdf"))
    page = doc[0]
    print("====", code)
    text = page.get_text("text")
    for needle in [
        "international carriage",
        "handling",
        "Peoples colony",
        "12,000.00",
        "AED",
    ]:
        print(("HIT" if needle.lower() in text.lower() else "MISS"), needle)
    # print charge/cargo band words with x
    words = page.get_text("words")
    for w in words:
        x0, y0, x1, y1, token = w[:5]
        if 280 < y0 < 520 and token.strip():
            print(f"  {y0:6.1f} {x0:6.1f}-{x1:6.1f} {token}")
    doc.close()
