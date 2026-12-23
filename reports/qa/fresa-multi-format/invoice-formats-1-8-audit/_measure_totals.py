import fitz

doc = fitz.open(
    r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/LIVE-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf"
)
page = doc[0]
h = page.rect.height
for item in page.get_texttrace():
    chars = item.get("chars") or []
    text = "".join(chr(ch[0]) if isinstance(ch[0], int) else str(ch[0]) for ch in chars)
    if text.strip() in {"Tax", "Amount (AED)", "Dirhams Twelve Thousand Only", "12,000.00", "Remarks :", "Terms and conditions", "Container No."} or text.startswith("Amount"):
        c0 = chars[0]
        origin = c0[2]
        print(repr(text), "pdf", round(origin[1], 1), "x", round(origin[0], 1), "size", round(item.get("size", 0), 1))
