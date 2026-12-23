import fitz
from pathlib import Path

ROOT = Path(r"D:\KingFisherWings-frontend")
PIN = ROOT / "reports/references/files"
GEN = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
OUT = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/cmp/bands.txt"

pairs = [
    ("12", PIN / "invoice-report-format-12-standard-invoice-preprinted.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf"),
    ("13", PIN / "invoice-report-format-13-standard-invoice-usa.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA.pdf"),
    ("16", PIN / "invoice-report-format-16-standard-tax-invoice-preprinted.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf"),
    ("19", PIN / "invoice-report-format-19-debit-note-vietnam.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM.pdf"),
    ("21", PIN / "invoice-report-format-21-warehouse-invoice.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf"),
    ("11", PIN / "invoice-report-format-11-standard-invoice-land.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND.pdf"),
    ("8", PIN / "invoice-report-format-8-standard-invoice-(arabic).pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf"),
    ("4", PIN / "invoice-report-format-4-standard-tax-invoice.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf"),
    ("9", PIN / "invoice-report-format-9-standard-invoice-usa.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA.pdf"),
    ("14", PIN / "invoice-report-format-14-invoice.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_14_INVOICE.pdf"),
    ("20", PIN / "invoice-report-format-20-tax-invoice-india.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA.pdf"),
    ("3", PIN / "invoice-report-format-3-summary-invoice.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf"),
    ("10", PIN / "invoice-report-format-10-standard-invoice.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE.pdf"),
    ("18", PIN / "invoice-report-format-18-land-freight-transportation-invoice.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE.pdf"),
    ("5", PIN / "invoice-report-format-5-tax-invoice-india.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"),
    ("1", PIN / "invoice-report-format-1-tax-invoice-india.pdf", GEN / "FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf"),
]

keys = (
    "ELECTRONIC", "ACCOUNT", "SWIFT", "WIRE", "ACH", "Terms", "Total", "Dirham",
    "AWB", "CUSTOMS", "TOMS", "JOB", "HBL", "Vsl", "Voyage", "Consignee", "Shipper",
    "Amount", "Sub", "VAT", "Kính", "Người", "NO", "PRICE", "Printed", "Page",
    "Master", "House", "MBL", "BL", "Narration", "Shipment", "Charge", "1/1",
)


def words(page):
    return page.get_text("words")


lines_out = []
for tag, pin_path, gen_path in pairs:
    for kind, path in (("PIN", pin_path), ("GEN", gen_path)):
        if not path.exists():
            lines_out.append(f"MISSING {kind}-{tag} {path.name}")
            continue
        doc = fitz.open(path)
        page = doc[0]
        lines_out.append(
            f"\n===== {kind}-{tag} {path.name} page={page.rect.width:.1f}x{page.rect.height:.1f} rot={page.rotation} ====="
        )
        rows = []
        for w in words(page):
            x0, y0, x1, y1, text = w[:5]
            if any(k.lower() in text.lower() for k in keys) or y0 > page.rect.height - 50 or y0 < 40:
                rows.append(f"{y0:6.1f}-{y1:6.1f} x{x0:6.1f}-{x1:6.1f} {text}")
        # also dump mid bank/meta bands fully
        for w in words(page):
            x0, y0, x1, y1, text = w[:5]
            if 150 <= y0 <= 340 or 430 <= y0 <= 560 or 580 <= y0 <= 760:
                rows.append(f"{y0:6.1f}-{y1:6.1f} x{x0:6.1f}-{x1:6.1f} {text}")
        # unique preserve order
        seen = set()
        for row in rows:
            if row in seen:
                continue
            seen.add(row)
            lines_out.append(row)
        doc.close()

OUT.write_text("\n".join(lines_out), encoding="utf-8")
print(f"wrote {OUT} lines={len(lines_out)}")
