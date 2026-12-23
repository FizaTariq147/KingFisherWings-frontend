import fitz
from pathlib import Path

src = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\section-now")
out = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\crops-now\after")
out.mkdir(parents=True, exist_ok=True)
for path in sorted(src.glob("FIX-INVOICE_REPORT_FORMAT_*.pdf")):
    tag = path.stem.replace("FIX-INVOICE_REPORT_FORMAT_", "").split("_")[0]
    page = fitz.open(path)[0]
    page.get_pixmap(matrix=fitz.Matrix(1.25, 1.25), alpha=False).save(out / f"f{tag}.png")
print("ok", len(list(out.glob("*.png"))))
