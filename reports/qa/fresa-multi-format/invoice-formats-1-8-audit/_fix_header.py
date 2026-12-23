import fitz

for name in [
    "FIX-SIMPLE_INVOICE_RPM_REF_325.pdf",
    "FIX-LEFTOVER_TAX_INVOICE_INDIA.pdf",
    "FIX-SUMMARY_INVOICE_RPM_REF_202.pdf",
    "FIX-LEFTOVER_STANDARD_INVOICE_LAND.pdf",
    "FIX-LEFTOVER_INVOICE_FORMAT6.pdf",
    "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf",
    "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    "FIX-LEFTOVER_SIMPLE_INVOICE_JASPER.pdf",
]:
    doc = fitz.open(
        "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/" + name
    )
    page = doc[0]
    h = page.rect.height
    print("==", name, "pages", doc.page_count)
    titles = []
    company = []
    ocean = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                t = s["text"].strip()
                y = h - s["origin"][1]
                if not t:
                    continue
                if y > 760:
                    company.append((round(y, 1), round(s["origin"][0], 1), t[:40]))
                if "INVOICE" in t.upper() or t.upper().startswith("TAX"):
                    titles.append((round(y, 1), round(s["origin"][0], 1), t[:50]))
                if "Ocean" in t or "12,000" in t or "12000" in t:
                    ocean.append((round(y, 1), round(s["origin"][0], 1), t[:40]))
    print(" company", company[:8])
    print(" titles", titles[:6])
    print(" ocean", ocean[:4])
