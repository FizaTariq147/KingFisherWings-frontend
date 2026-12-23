from pathlib import Path
import fitz

batch = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-now")
out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-spots")
out.mkdir(exist_ok=True)
shared = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix")

for code, name in [
    ("F1", "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf"),
    ("F3", "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf"),
    ("F5", "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"),
]:
    page = fitz.open(shared / name)[0]
    page.get_pixmap(matrix=fitz.Matrix(0.85, 0.85), alpha=False).save(str(out / f"{code}-page.jpg"), jpg_quality=60)

for serial in [9, 14, 22, 23, 27, 56, 87, 89, 93, 113, 115]:
    pdf = next(batch.glob(f"{serial:03d}-*.pdf"))
    doc = fitz.open(pdf)
    page = doc[0]
    page.get_pixmap(matrix=fitz.Matrix(0.9, 0.9), alpha=False).save(str(out / f"{serial:03d}-gen.jpg"), jpg_quality=58)
    # charge words
    print("===", serial)
    for w in page.get_text("words"):
        if any(k in w[4] for k in ["Ocean", "12,000", "FREIGHT", "HDFC", "handling", "Charges", "Charge"]):
            print(f"  {w[1]:6.1f} {w[4]}")
    doc.close()

pin = fitz.open("reports/references/files/standard_invoice_rpm_ref_79.pdf")
print("pin79 pages", pin.page_count, "text", len(pin[0].get_text("text")))
pix = pin[0].get_pixmap(matrix=fitz.Matrix(1.1, 1.1), alpha=False)
pix.save(str(out / "056-pin.jpg"), jpg_quality=60)
print("pin pix", pix.width, pix.height)
# sample a few pixels
samples = [pix.pixel(40, 40), pix.pixel(200, 200), pix.pixel(400, 500)]
print("pixels", samples)
