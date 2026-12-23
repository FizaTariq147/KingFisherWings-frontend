import fitz
from pathlib import Path

ROOT = Path(r"D:\KingFisherWings-frontend")
GEN = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now"
PIN = ROOT / "reports/references/files"
OUT = ROOT / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/cmp/closer-now.txt"

jobs = [
    ("g12", GEN / "FIX-INVOICE_REPORT_FORMAT_12_STANDARD_INVOICE_PREPRINTED.pdf", 590, 793),
    ("p12", PIN / "invoice-report-format-12-standard-invoice-preprinted.pdf", 590, 793),
    ("g16", GEN / "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", 200, 280),
    ("g16b", GEN / "FIX-INVOICE_REPORT_FORMAT_16_STANDARD_TAX_INVOICE_PREPRINTED.pdf", 490, 560),
    ("p16", PIN / "invoice-report-format-16-standard-tax-invoice-preprinted.pdf", 200, 280),
    ("g21", GEN / "FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", 155, 200),
    ("g21h", GEN / "FIX-INVOICE_REPORT_FORMAT_21_WAREHOUSE_INVOICE.pdf", 300, 340),
    ("p21h", PIN / "invoice-report-format-21-warehouse-invoice.pdf", 300, 340),
    ("g8", GEN / "FIX-INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC.pdf", 190, 310),
    ("p8", PIN / "invoice-report-format-8-standard-invoice-arabic.pdf", 190, 310),
    ("g1", GEN / "FIX-INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA.pdf", 150, 280),
    ("g5", GEN / "FIX-INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf", 780, 842),
    ("p5", PIN / "invoice-report-format-5-tax-invoice-india.pdf", 780, 842),
    ("g19", GEN / "FIX-INVOICE_REPORT_FORMAT_19_DEBIT_NOTE_VIETNAM.pdf", 95, 250),
    ("g4", GEN / "FIX-INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE.pdf", 180, 280),
    ("p4", PIN / "invoice-report-format-4-standard-tax-invoice.pdf", 180, 280),
]

lines = []
for tag, path, y0, y1 in jobs:
    if not path.exists():
        lines.append(f"MISSING {tag} {path}")
        continue
    doc = fitz.open(path)
    page = doc[0]
    lines.append(f"\n===== {tag} size={page.rect.width:.1f}x{page.rect.height:.1f} =====")
    for b in page.get_text("dict")["blocks"]:
        for l in b.get("lines", []):
            for s in l.get("spans", []):
                x0, sy0, x1, sy1 = s["bbox"]
                if sy1 < y0 or sy0 > y1:
                    continue
                text = s["text"].replace("\n", " ")
                if not text.strip():
                    continue
                lines.append(f"{sy0:6.1f}-{sy1:6.1f} x={x0:6.1f}-{x1:6.1f} {s['size']:4.1f} {text}")
    doc.close()

OUT.write_text("\n".join(lines), encoding="utf-8")
print(OUT, "lines", len(lines))
