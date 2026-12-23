import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
pins = root / "reports/references/files"
gen = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
jobs = {
    "13": ("invoice-report-format-13-standard-invoice-usa.pdf", 140, 250),
    "12": ("invoice-report-format-12-standard-invoice-preprinted.pdf", 590, 640),
    "20": ("invoice-report-format-20-tax-invoice-india.pdf", 145, 250),
    "11": ("invoice-report-format-11-standard-invoice-land.pdf", 160, 330),
    "8": ("invoice-report-format-8-standard-invoice-arabic.pdf", 520, 570),
    "21": ("invoice-report-format-21-warehouse-invoice.pdf", 150, 230),
    "3": ("invoice-report-format-3-summary-invoice.pdf", 500, 560),
    "6": ("invoice-report-format-6-simple-invoice-(india).pdf", 90, 200),
}
for tag, (pin_name, y0, y1) in jobs.items():
    for label, path in (("PIN", pins / pin_name), ("GEN", next(gen.glob(f"FIX-INVOICE_REPORT_FORMAT_{tag}_*.pdf")))):
        page = fitz.open(path)[0]
        print(f"\n===== {label} {tag} =====")
        words = [w for w in page.get_text("words") if y0 <= w[1] <= y1]
        words.sort(key=lambda w: (round(w[1], 1), w[0]))
        line = []
        last = None
        for w in words:
            key = round(w[1], 0)
            if last is None:
                last = key
            if key != last:
                print(f"{last:6.0f} " + " ".join(line))
                line = []
                last = key
            line.append(f"{w[4]}@{w[0]:.0f}")
        if line:
            print(f"{last:6.0f} " + " ".join(line))
