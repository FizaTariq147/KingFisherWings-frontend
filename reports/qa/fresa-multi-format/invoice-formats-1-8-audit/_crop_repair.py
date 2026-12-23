import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\repair")
out.mkdir(parents=True, exist_ok=True)

jobs = {
    "f5": ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", None),
    "f5meta": ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", (10, 140, 590, 300)),
    "f12": ("INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", None),
    "f12bank": ("INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED", (10, 620, 610, 793)),
    "f14": ("INVOICE_REPORT_FORMAT_14_INVOICE", None),
    "f14cargo": ("INVOICE_REPORT_FORMAT_14_INVOICE", (10, 250, 595, 460)),
    "f14job": ("INVOICE_REPORT_FORMAT_14_INVOICE", (280, 150, 595, 240)),
    "f15": ("INVOICE_REPORT_FORMAT_15_INVOICE_FCY", None),
    "f16": ("INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED", None),
    "f16meta": ("INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED", (10, 130, 595, 340)),
    "f17": ("INVOICE_REPORT_FORMAT_17_INVOICE_JASPER", None),
    "f19": ("INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM", None),
    "f19meta": ("INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM", (10, 90, 594, 220)),
    "f20": ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", None),
    "f20tax": ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", (280, 400, 594, 560)),
    "f20meta": ("INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA", (10, 130, 594, 290)),
    "f3": ("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", None),
    "f8": ("INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC", None),
    "f18": ("INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE", None),
    "f21": ("INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE", None),
}
for name, (code, clip) in jobs.items():
    page = fitz.open(src / f"FIX-{code}.pdf")[0]
    rect = page.rect if clip is None else fitz.Rect(*clip)
    scale = 1.35 if clip is None else 1.9
    page.get_pixmap(matrix=fitz.Matrix(scale, scale), clip=rect, alpha=False).save(out / f"{name}.png")
print("ok", out)
