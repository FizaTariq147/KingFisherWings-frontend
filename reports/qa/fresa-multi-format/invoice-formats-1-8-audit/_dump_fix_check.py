import fitz
from pathlib import Path

base = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
needles = (
    "GST",
    "Reference",
    "Narration",
    "Due Date",
    "INCO",
    "FEC128932",
    "XYZ98630",
    "JOB/FE",
    "Ocean Freight",
    "TAX INVOICE",
    "INVOICE",
    "REIMBURSEMENT",
    "MUMBAI",
    "Volume",
    "0.660",
    "Zoyan",
    "QuickParcel",
    "olivia",
)
for name in [
    "FIX-SIMPLE_INVOICE_RPM_REF_325.pdf",
    "FIX-LEFTOVER_TAX_INVOICE_INDIA.pdf",
    "FIX-SUMMARY_INVOICE_RPM_REF_202.pdf",
    "FIX-LEFTOVER_STANDARD_INVOICE_LAND.pdf",
    "FIX-LEFTOVER_INVOICE_FORMAT6.pdf",
    "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf",
    "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
]:
    doc = fitz.open(base / name)
    page = doc[0]
    print("====", name, "rot", page.rotation, "====")
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            if not text:
                continue
            if not any(n.lower() in text.lower() for n in needles):
                continue
            x0, y0, x1, y1 = line["bbox"]
            span = line["spans"][0]
            print(f"{y0:6.1f} {x0:6.1f}-{x1:6.1f} sz={span['size']:.1f} c={span['color']:06x} {text[:90]}")
    drawings = page.get_drawings()
    rails = [
        d
        for d in drawings
        if d.get("rect")
        and (d["rect"].width < 4 or d["rect"].height < 2)
        and d["rect"].height > 200
    ]
    print("tall rails", len(rails), [tuple(round(v, 1) for v in d["rect"]) for d in rails[:6]])
    doc.close()
