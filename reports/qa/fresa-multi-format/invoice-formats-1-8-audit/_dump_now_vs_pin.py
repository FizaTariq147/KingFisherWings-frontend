import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
pins = root / "reports/references/files"
gen = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/_dump_now_vs_pin.txt"

pairs = [
    ("INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", "invoice-report-format-12-standard-invoice-preprinted.pdf"),
    ("INVOICE_REPORT_FORMAT_14_INVOICE", "invoice-report-format-14-invoice.pdf"),
    ("INVOICE_REPORT_FORMAT_15_INVOICE_FCY", "invoice-report-format-15-invoice-fcy.pdf"),
    ("INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED", "invoice-report-format-16-standard-tax-invoice-preprinted.pdf"),
    ("INVOICE_REPORT_FORMAT_17_INVOICE_JASPER", "invoice-report-format-17-invoice-jasper.pdf"),
    ("INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE", "invoice-report-format-18-land-freight-transportation-invoice.pdf"),
    ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", "invoice-report-format-20-tax-invoice-india.pdf"),
    ("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", "invoice-report-format-3-summary-invoice.pdf"),
    ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", "invoice-report-format-5-tax-invoice-india.pdf"),
    ("INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC", "invoice-report-format-8-standard-invoice-arabic.pdf"),
]

def spans(page):
    rows = []
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b["lines"]:
            for s in line["spans"]:
                t = (s.get("text") or "").strip()
                if not t:
                    continue
                x0, y0, x1, y1 = s["bbox"]
                rows.append((round(y0, 1), round(x0, 1), round(x1, 1), t))
    rows.sort()
    return rows

lines = []
for code, pin_name in pairs:
    pin_path = pins / pin_name
    gen_path = gen / f"FIX-{code}.pdf"
    lines.append("=" * 80)
    lines.append(code)
    if pin_path.exists():
        p = fitz.open(pin_path)[0]
        lines.append(f"PIN page {p.rect.width:.1f}x{p.rect.height:.1f}")
        for y, x0, x1, t in spans(p):
            if y < 250 or y > 620:
                lines.append(f"  P y={y:6.1f} x={x0:6.1f}-{x1:6.1f} {t}")
    else:
        lines.append(f"PIN MISSING {pin_name}")
    if gen_path.exists():
        g = fitz.open(gen_path)[0]
        lines.append(f"GEN page {g.rect.width:.1f}x{g.rect.height:.1f}")
        for y, x0, x1, t in spans(g):
            lines.append(f"  G y={y:6.1f} x={x0:6.1f}-{x1:6.1f} {t}")
    else:
        lines.append("GEN MISSING")

out.write_text("\n".join(lines), encoding="utf-8")
print("wrote", out, "chars", out.stat().st_size)
