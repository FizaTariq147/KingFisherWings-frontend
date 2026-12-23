import fitz
from pathlib import Path

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
files = [
    "FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf",
    "FIX-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf",
    "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    "FIX-INVOICE_REPORT_FORMAT_6_SIMPLE_INVOICE_INDIA.pdf",
    "FIX-INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE.pdf",
    "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf",
    "FIX-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf",
    "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf",
]
need = (
    "Narration",
    "Reference",
    "IGM",
    "INR",
    "AED",
    "Total Amount",
    "Ocean",
    "FREIGHT",
    "Charges",
    "Volume",
    "TAX INVOICE",
    "Zoyan",
    "olivia",
    "971541",
    "computer",
    "CASH",
    "FCL",
    "Dirhams",
    "Tax",
    "Qty",
    "12,000",
    "100.00",
    "USD",
    "15,800",
    "Rupee",
    "Page",
    "Terms",
    "Payment",
    "office",
    "Khalifa",
)
for name in files:
    path = root / name
    print("==", name, path.exists())
    if not path.exists():
        continue
    doc = fitz.open(path)
    page = doc[0]
    print("page", page.rect, "rot", page.rotation)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line["spans"]).strip()
            if not text:
                continue
            if not any(token.lower() in text.lower() for token in need):
                continue
            x0, y0, x1, y1 = line["bbox"]
            pdfy = page.rect.height - y1
            print(f"  {x0:6.1f},{pdfy:6.1f}  {text}")
    doc.close()
