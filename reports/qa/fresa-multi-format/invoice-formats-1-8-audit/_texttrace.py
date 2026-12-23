import fitz
import os

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
codes = [
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE",
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC",
]

needles = (
    "FEC128932",
    "XYZ98630",
    "PACKAGES",
    "0.66",
    "0.660",
    "MBL",
    "Volume",
    "CBM",
    "Tax",
    "12,000",
    "olivia",
    "971541266616",
    "Remarks",
    "Terms",
    "Client",
    "Bill To",
    "Amount",
)

for code in codes:
    path = os.path.join(root, f"LIVE-{code}.pdf")
    doc = fitz.open(path)
    page = doc[0]
    print("=" * 80)
    print(code, "rot", page.rotation, "rect", tuple(round(v, 1) for v in page.rect), "mtime", os.path.getmtime(path))
    rows = []
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block["lines"]:
            text = "".join(span["text"] for span in line["spans"]).strip()
            if not text:
                continue
            x0, y0, x1, y1 = line["bbox"]
            rows.append((round(y0, 1), round(x0, 1), round(x1, 1), round(y1, 1), text))
    rows.sort()
    for y0, x0, x1, y1, text in rows:
        if any(n.lower() in text.lower() for n in needles) or y0 < 80:
            print(f"  {y0:7.1f}-{y1:6.1f} x {x0:6.1f}-{x1:6.1f}  {text[:140]}")
    # overlap heuristic: same y band, x overlap, different text
    hits = 0
    for i, a in enumerate(rows):
        for b in rows[i + 1 : i + 8]:
            if abs(a[0] - b[0]) > 2.2:
                continue
            if a[2] <= b[1] + 1 or b[2] <= a[1] + 1:
                continue
            if a[4] == b[4]:
                continue
            hits += 1
            if hits <= 12:
                print(f"  OVERLAP y~{a[0]} '{a[4][:40]}' x{a[1]}-{a[2]}  vs  '{b[4][:40]}' x{b[1]}-{b[2]}")
    print("  overlap pairs", hits)
