import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
pins = root / "reports/references/files"
gen = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_ink_labels.txt"

pairs = [
    ("12", "INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", "invoice-report-format-12-standard-invoice-preprinted.pdf",
     ["Invoice No.", "Credit Term", "MBL No.", "Container No", "Charge", "Terms and conditions", "ACCOUNT", "ACH/DOMESTIC", "Printed By", "Page 1 of 1", "CASH", "28-Jan-19"]),
    ("14", "INVOICE_REPORT_FORMAT_14_INVOICE", "invoice-report-format-14-invoice.pdf",
     ["INVOICE DATE", "JOB NUMBER", "CUSTOMS BROKER", "GROSS WEIGHT", "CHARGEABLE", "PACKAGES", "VOLUME", "Charge Details", "Total Amt", "CASH", "(INR)", "(AED)"]),
    ("15", "INVOICE_REPORT_FORMAT_15_INVOICE_FCY", "invoice-report-format-15-invoice-fcy.pdf",
     ["CUSTOMS BROKER", "GROSS WEIGHT", "CHARGEABLE", "PACKAGES", "VOLUME", "VESSEL / VOYAGE", "OCEAN BILL OF LADING", "ORIGIN", "CONTAINERS", "Charge Details", "Rate/Unit", "Qty", "Total Amt (USD)", "CASH", "18,000", "125 PACKAGES"]),
    ("16", "INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED", "invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
     ["TAX INVOICE", "Client", "Remarks", "Narration", "Charge", "ACCOUNT", "CASH", "LCL IMPORT"]),
    ("17", "INVOICE_REPORT_FORMAT_17_INVOICE_JASPER", "invoice-report-format-17-invoice-jasper.pdf",
     ["GROSS WEIGHT", "PACKAGES", "VOLUME", "VESSEL / VOYAGE", "ORIGIN", "CONTAINERS", "Charge Details", "Cur.", "Rate/Unit", "Total Amt (INR)", "TERMS OF SHIPMENT"]),
    ("18", "INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE", "invoice-report-format-18-land-freight-transportation-invoice.pdf",
     ["BILL TO", "Invoice Number", "DETAILS OF CHARGES", "Load", "Delivery", "Origin", "Destination", "Truck", "Unit Type", "VAT", "TAX", "Total", "Ocean Freight", "Ocean Fr"]),
    ("20", "INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", "invoice-report-format-20-tax-invoice-india.pdf",
     ["Bill To", "Vessel / Voyage", "Place of Delivery", "ETD", "Narration", "Container No.", "Charges", "Tax", "Dirhams", "Twelve"]),
    ("3", "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", "invoice-report-format-3-summary-invoice.pdf",
     ["Bill To", "Consignee", "Shipper", "Charges", "Currency", "Amount", "Container No.", "Description", "Volume Weight", "ACCOUNT", "ACH/DOMESTIC"]),
    ("1", "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA", "invoice-report-format-1-tax-invoice-india.pdf",
     ["Bill To", "Container No.", "Charges", "Tax"]),
    ("5", "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", "invoice-report-format-5-tax-invoice-india.pdf",
     ["Bill To", "Vessel / Voyage", "Port of Loading", "Place of Delivery", "Charges", "Tax"]),
    ("8", "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC", "invoice-report-format-8-standard-invoice-arabic.pdf",
     ["Customer", "Consignee", "Charge Description", "ACCOUNT", "ACH/DOMESTIC"]),
    ("21", "INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE", "invoice-report-format-21-warehouse-invoice.pdf",
     ["Client", "Container No.", "Charges", "ACCOUNT"]),
]

def dark_ratio(page, rect, zoom=2.0):
    clip = fitz.Rect(rect)
    clip.x0 = max(0, clip.x0)
    clip.y0 = max(0, clip.y0)
    clip.x1 = min(page.rect.width, clip.x1)
    clip.y1 = min(page.rect.height, clip.y1)
    if clip.is_empty or clip.width < 1 or clip.height < 1:
        return 0.0
    pix = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), clip=clip, alpha=False)
    samples = pix.samples
    dark = 0
    total = pix.width * pix.height
    for i in range(0, len(samples), 3):
        if samples[i] < 80 and samples[i + 1] < 80 and samples[i + 2] < 80:
            dark += 1
    return dark / total if total else 0.0

def find_spans(page, needle):
    hits = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = s.get("text") or ""
                if needle.lower() in t.lower():
                    hits.append((t.strip(), s["bbox"]))
    return hits

lines = []
for tag, code, pin_name, needles in pairs:
    pin_page = fitz.open(pins / pin_name)[0]
    gen_path = gen / f"FIX-{code}.pdf"
    if not gen_path.exists():
        lines.append(f"{tag} GEN MISSING")
        continue
    gen_page = fitz.open(gen_path)[0]
    lines.append("=" * 70)
    lines.append(f"FORMAT {tag}")
    for needle in needles:
        pin_hits = find_spans(pin_page, needle)
        gen_hits = find_spans(gen_page, needle)
        if pin_hits:
            bbox = pin_hits[0][1]
            pin_ink = dark_ratio(pin_page, bbox)
            gen_ink = dark_ratio(gen_page, bbox)
            lines.append(
                f"  {needle!r} pin_ink={pin_ink:.3f} gen_at_pin={gen_ink:.3f} gen_hits={len(gen_hits)} first={gen_hits[0][0] if gen_hits else '-'}"
            )
        else:
            lines.append(
                f"  {needle!r} pin_missing gen_hits={len(gen_hits)} first={gen_hits[0][0] if gen_hits else '-'}"
            )

out.write_text("\n".join(lines), encoding="utf-8")
print(out.read_text(encoding="utf-8"))
