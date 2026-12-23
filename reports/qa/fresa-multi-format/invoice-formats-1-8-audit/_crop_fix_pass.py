import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\fixpass")
out.mkdir(parents=True, exist_ok=True)

crops = {
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA": [("full", None), ("mid", (0, 180, 595, 520))],
    "INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA": [("full", None), ("terms", (280, 470, 820, 820))],
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE": [("full", None), ("meta", (10, 110, 590, 340))],
    "INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE": [("full", None), ("mid", (0, 180, 595, 520))],
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA": [("full", None), ("mid", (0, 180, 595, 520))],
    "INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE": [("full", None), ("tax", (280, 400, 595, 620)), ("foot", (0, 760, 595, 842))],
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC": [("full", None)],
    "INVOICE_REPORT_FORMAT_9_STANDARD_INVOICE_USA": [("full", None), ("mid", (0, 180, 595, 560))],
    "INVOICE_REPORT_FORMAT_10_STANDARD_INVOICE": [("full", None), ("narr", (280, 270, 595, 360))],
    "INVOICE_REPORT_FORMAT_11_STANDARD_INVOICE_LAND": [("full", None), ("mid", (0, 180, 595, 520))],
    "INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED": [("full", None), ("meta", (10, 150, 300, 260)), ("foot", (0, 690, 615, 793))],
    "INVOICE_REPORT_FORMAT_13_STANDARD_INVOICE_USA": [("full", None), ("terms", (0, 560, 595, 780))],
    "INVOICE_REPORT_FORMAT_14_INVOICE": [("full", None), ("cargo", (10, 260, 590, 470))],
    "INVOICE_REPORT_FORMAT_15_INVOICE_FCY": [("full", None), ("cargo", (10, 260, 590, 470))],
    "INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED": [("full", None), ("chg", (10, 280, 590, 380))],
    "INVOICE_REPORT_FORMAT_17_INVOICE_JASPER": [("full", None), ("cargo", (10, 250, 590, 470))],
    "INVOICE_REPORT_FORMAT_18_LAND_FREIGHT_TRANSPORTATION_INVOICE": [("full", None), ("mid", (0, 150, 595, 520))],
    "INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM": [("full", None), ("mid", (0, 140, 595, 480))],
    "INVOICE_REPORT_FORMAT_20_TAX_INVOICE_INDIA": [("full", None), ("mid", (0, 190, 594, 500))],
    "INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE": [("full", None), ("mid", (0, 150, 595, 500))],
}

for code, parts in crops.items():
    path = src / f"FIX-{code}.pdf"
    if not path.exists():
        print("missing", code)
        continue
    doc = fitz.open(path)
    page = doc[0]
    print(code, f"{page.rect.width:.1f}x{page.rect.height:.1f}", "rot", page.rotation)
    for name, clip in parts:
        rect = page.rect if clip is None else fitz.Rect(*clip)
        if page.rotation:
            # render visual page; clips are visual after derotation via get_pixmap clip in unrotated? 
            pix = page.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), clip=None if clip is None else rect, alpha=False)
        else:
            pix = page.get_pixmap(matrix=fitz.Matrix(1.7, 1.7), clip=rect, alpha=False)
        pix.save(out / f"{code[-28:]}-{name}.png")
print("wrote", out)
