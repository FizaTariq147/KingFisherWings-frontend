import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend")
gen = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
pins = root / "reports/references/files"
out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/cmp"
out.mkdir(parents=True, exist_ok=True)

pin_map = {
    "1": "invoice-report-format-1-tax-invoice-india.pdf",
    "2": "invoice-report-format-2-tax-invoice-india.pdf",
    "3": "invoice-report-format-3-summary-invoice.pdf",
    "4": "invoice-report-format-4-standard-tax-invoice.pdf",
    "5": "invoice-report-format-5-tax-invoice-india.pdf",
    "6": "invoice-report-format-6-simple-invoice-(india).pdf",
    "7": "invoice-report-format-7-simple-invoice.pdf",
    "8": "invoice-report-format-8-standard-invoice-arabic.pdf",
    "9": "invoice-report-format-9-standard-invoice-usa.pdf",
    "10": "invoice-report-format-10-standard-invoice.pdf",
    "11": "invoice-report-format-11-standard-invoice-land.pdf",
    "12": "invoice-report-format-12-standard-invoice-preprinted.pdf",
    "13": "invoice-report-format-13-standard-invoice-usa.pdf",
    "14": "invoice-report-format-14-invoice.pdf",
    "15": "invoice-report-format-15-invoice-fcy.pdf",
    "16": "invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
    "17": "invoice-report-format-17-invoice-jasper.pdf",
    "18": "invoice-report-format-18-land-freight-transportation-invoice.pdf",
    "19": "invoice-report-format-19-debit-note-vietnam.pdf",
    "20": "invoice-report-format-20-tax-invoice-india.pdf",
    "21": "invoice-report-format-21-warehouse-invoice.pdf",
}

for tag, pin_name in pin_map.items():
    pin_path = pins / pin_name
    if not pin_path.exists():
        print("missing pin", pin_name)
        continue
    gens = list(gen.glob(f"FIX-INVOICE_REPORT_FORMAT_{tag}_*.pdf"))
    if not gens:
        print("missing gen", tag)
        continue
    pin_page = fitz.open(pin_path)[0]
    gen_page = fitz.open(gens[0])[0]
    pin_page.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False).save(out / f"pin-{tag}.png")
    gen_page.get_pixmap(matrix=fitz.Matrix(1.35, 1.35), alpha=False).save(out / f"gen-{tag}.png")
    h = gen_page.rect.height
    bands = {
        "head": fitz.Rect(0, 0, gen_page.rect.width, min(180, h)),
        "mid": fitz.Rect(0, 160, gen_page.rect.width, min(430, h)),
        "bank": fitz.Rect(0, max(0, h - 340), gen_page.rect.width, max(0, h - 70)),
        "foot": fitz.Rect(0, max(0, h - 80), gen_page.rect.width, h),
    }
    for name, rect in bands.items():
        # Scale pin crop to same relative band using pin page size.
        pr = fitz.Rect(
            0,
            rect.y0 * pin_page.rect.height / gen_page.rect.height,
            pin_page.rect.width,
            rect.y1 * pin_page.rect.height / gen_page.rect.height,
        )
        pin_page.get_pixmap(matrix=fitz.Matrix(1.8, 1.8), clip=pr, alpha=False).save(out / f"pin-{tag}-{name}.png")
        gen_page.get_pixmap(matrix=fitz.Matrix(1.8, 1.8), clip=rect, alpha=False).save(out / f"gen-{tag}-{name}.png")
    print(tag, "gen", round(gen_page.rect.width, 1), round(gen_page.rect.height, 1), "pin", round(pin_page.rect.width, 1), round(pin_page.rect.height, 1))
