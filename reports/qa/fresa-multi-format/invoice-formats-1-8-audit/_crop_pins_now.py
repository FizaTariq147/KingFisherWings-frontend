import fitz
from pathlib import Path

out = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now")
pins = {
    "pin-simple325": "reports/references/files/simple_invoice_rpm_ref_325.pdf",
    "pin-tax351": "reports/references/files/tax_invoice_india_rpm_ref_351.pdf",
    "pin-fmt6": "reports/references/files/fg_invoice_format6_rpm_ref_691.pdf",
    "pin-fmt3": "reports/references/files/invoice_report_format_3_summary_invoice.pdf",
    "pin-fmt5": "reports/references/files/invoice_report_format_5_tax_invoice_india.pdf",
}
clips = {
    "header": fitz.Rect(0, 0, 595, 140),
    "meta": fitz.Rect(0, 130, 595, 340),
    "table": fitz.Rect(0, 300, 595, 560),
    "footer": fitz.Rect(0, 520, 595, 842),
}
for key, path in pins.items():
    p = Path(path)
    if not p.exists():
        print("missing", path)
        continue
    doc = fitz.open(p)
    page = doc[0]
    pix = page.get_pixmap(matrix=fitz.Matrix(1.5, 1.5), alpha=False)
    pix.save(out / f"{key}-full.png")
    for name, clip in clips.items():
        pix = page.get_pixmap(matrix=fitz.Matrix(1.8, 1.8), clip=clip, alpha=False)
        pix.save(out / f"{key}-{name}.png")
    print("wrote", key, "rot", page.rotation)
    doc.close()
