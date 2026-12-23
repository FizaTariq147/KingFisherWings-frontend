import fitz
from pathlib import Path

out = Path(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section")

def dump(tag, path, y0, y1, needles):
    doc = fitz.open(path)
    page = doc[0]
    print("\n==", tag, page.rect)
    rows = []
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                if s["bbox"][3] < y0 or s["bbox"][1] > y1:
                    continue
                t = s["text"].strip()
                if t and any(n.lower() in t.lower() for n in needles):
                    rows.append((round(s["bbox"][1], 1), round(s["bbox"][0], 1), round(s["bbox"][2], 1), t))
    for row in sorted(rows):
        print(row)
    doc.close()

dump("purch", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", 130, 270, ["Narration", "MBL", "JOB", "Client", "Hassan", "XYZ", "FEC", "Ocean", "12,000", "Dirham", "13,335", "Amount"])
dump("prof", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", 230, 390, ["Final", "ATFG", "DUBAI", "Airline", "LIBRA", "EMIRATES", "ETA", "01-NOV", "Ocean", "12,000", "Amount", "FCY", "182", "AIR WAY"])
dump("tax", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf", 250, 510, ["Narration", "MBL", "JOB", "Reference", "Ocean", "12,000", "Dirham", "INR", "1,500", "Terms"])
dump("f10", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", 198, 245, ["Shipper", "Consignee", "Hassan", "MAWB", "FEC", "ETD", "24-NOV", "01-NOV"])
dump("f3", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", 560, 720, ["computer", "Collection", "Zoyan", "QuickParcel", "City", "Terms", "Telex", "$50", "BL"])

jobs = [
    ("t-purch-amt", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", fitz.Rect(430, 170, 590, 270)),
    ("t-purch-meta", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/022-PURCHASE_INVOICE_REPORT_FORMAT_1.pdf", fitz.Rect(10, 130, 590, 175)),
    ("t-prof-chg", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", fitz.Rect(10, 340, 590, 490)),
    ("t-prof-meta", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf", fitz.Rect(10, 230, 590, 315)),
    ("t-tax-chg", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/098-LEFTOVER_TAX_INVOICE_INDIA.pdf", fitz.Rect(10, 360, 590, 510)),
    ("t-f10", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/010-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf", fitz.Rect(10, 198, 310, 245)),
    ("t-f3", r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/003-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf", fitz.Rect(10, 580, 590, 720)),
]
for tag, path, clip in jobs:
    doc = fitz.open(path)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=clip)
    pix.save(out / f"{tag}.png")
    doc.close()
print("crops ok")
