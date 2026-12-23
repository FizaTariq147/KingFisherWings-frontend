import fitz
from pathlib import Path
src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\footers")
out.mkdir(parents=True, exist_ok=True)
for tag in ["4", "6", "7", "9", "10", "11", "13", "19"]:
    matches = list(src.glob(f"FIX-INVOICE_REPORT_FORMAT_{tag}_*.pdf"))
    if not matches:
        print("missing", tag)
        continue
    page = fitz.open(matches[0])[0]
    h = page.rect.height
    page.get_pixmap(matrix=fitz.Matrix(2, 2), clip=fitz.Rect(0, h - 70, page.rect.width, h), alpha=False).save(out / f"f{tag}.png")
print("ok")
