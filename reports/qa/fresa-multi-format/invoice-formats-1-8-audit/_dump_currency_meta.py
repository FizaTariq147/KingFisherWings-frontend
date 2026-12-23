import fitz
from pathlib import Path

base = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
for name in [
    "FIX-SIMPLE_INVOICE_RPM_REF_325.pdf",
    "FIX-LEFTOVER_TAX_INVOICE_INDIA.pdf",
    "FIX-LEFTOVER_INVOICE_FORMAT6.pdf",
]:
    doc = fitz.open(base / name)
    page = doc[0]
    print("====", name)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            if not text:
                continue
            if not any(
                key in text
                for key in (
                    "Currency",
                    "AED",
                    "INR",
                    "Place of",
                    "Port of",
                    "Job Description",
                    "machines",
                    "Amount",
                    "Trnx",
                    "GST NO",
                    "REIMBURSEMENT",
                )
            ):
                continue
            x0, y0, x1, y1 = line["bbox"]
            print(f"{y0:6.1f} {x0:6.1f} {text[:100]}")
    doc.close()
