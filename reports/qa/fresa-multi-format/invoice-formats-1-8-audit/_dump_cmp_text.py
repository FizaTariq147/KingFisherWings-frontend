import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
gen_dir = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
pins = root / "reports/references/files"
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/cmp/text.txt"

pin_map = {
    "3": "invoice-report-format-3-summary-invoice.pdf",
    "4": "invoice-report-format-4-standard-tax-invoice.pdf",
    "6": "invoice-report-format-6-simple-invoice-(india).pdf",
    "8": "invoice-report-format-8-standard-invoice-arabic.pdf",
    "9": "invoice-report-format-9-standard-invoice-usa.pdf",
    "10": "invoice-report-format-10-standard-invoice.pdf",
    "11": "invoice-report-format-11-standard-invoice-land.pdf",
    "12": "invoice-report-format-12-standard-invoice-preprinted.pdf",
    "13": "invoice-report-format-13-standard-invoice-usa.pdf",
    "14": "invoice-report-format-14-invoice.pdf",
    "16": "invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
    "18": "invoice-report-format-18-land-freight-transportation-invoice.pdf",
    "19": "invoice-report-format-19-debit-note-vietnam.pdf",
    "20": "invoice-report-format-20-tax-invoice-india.pdf",
    "21": "invoice-report-format-21-warehouse-invoice.pdf",
}

lines = []
for tag, pin_name in pin_map.items():
    gens = list(gen_dir.glob(f"FIX-INVOICE_REPORT_FORMAT_{tag}_*.pdf"))
    if not gens:
        continue
    for label, path in (("PIN", pins / pin_name), ("GEN", gens[0])):
        page = fitz.open(path)[0]
        lines.append(f"\n===== {label} {tag} {page.rect.width:.1f}x{page.rect.height:.1f} =====")
        words = page.get_text("words")
        words.sort(key=lambda w: (round(w[1], 1), w[0]))
        for w in words:
            x0, y0, x1, y1, text = w[:5]
            if y0 < 120 or y0 > page.rect.height - 90 or 240 < y0 < 780:
                lines.append(f"{y0:6.1f}-{y1:6.1f} x{x0:6.1f}-{x1:6.1f} {text}")

out.write_text("\n".join(lines), encoding="utf-8")
print("wrote", out, "lines", len(lines))
