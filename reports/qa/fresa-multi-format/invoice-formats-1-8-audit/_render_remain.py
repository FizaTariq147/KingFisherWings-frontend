import fitz
from pathlib import Path

src = Path(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
out = Path(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/section")
out.mkdir(parents=True, exist_ok=True)
print((src / "_failures.txt").read_text(encoding="utf8"))
names = [
    "001-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf",
    "002-INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA.pdf",
    "004-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf",
    "005-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf",
    "008-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf",
    "009-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf",
    "011-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf",
    "013-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf",
    "015-INVOICE_REPORT_FORMAT_15_INVOICE_FCY.pdf",
    "017-INVOICE_REPORT_FORMAT_17_INVOICE_JASPER.pdf",
    "018-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf",
    "020-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf",
    "021-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf",
    "024-OUTSTANDING",
    "113-LEFTOVER_VIETNAM_INVOICE.pdf",
    "116-PROFORMA_INVOICE_ALL_CHARGES_REPORT_FORMAT.pdf",
]
files = list(src.glob("*.pdf"))
for name in names:
    match = next((p for p in files if p.name.startswith(name[:3]) and (name.endswith(".pdf") is False or p.name == name or name[:3] in p.name)), None)
    if name.startswith("024"):
        match = next((p for p in files if p.name.startswith("024-")), None)
    elif name.endswith(".pdf"):
        match = src / name
    if not match or not match.exists():
        print("missing", name)
        continue
    doc = fitz.open(match)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.3, 1.3))
    pix.save(out / f"remain-{match.stem[:3]}.png")
    print(match.name, page.rect, "pages", doc.page_count)
    doc.close()
