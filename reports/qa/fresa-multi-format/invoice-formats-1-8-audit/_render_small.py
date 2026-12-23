import re
from pathlib import Path
import fitz

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit")
batch = root / "batch-now"
out = root / "batch-small"
out.mkdir(exist_ok=True)
audit = (root / "invoice-map-audit.txt").read_text(encoding="utf-8").splitlines()
refs = Path("reports/references/files")
files = list(refs.glob("*.pdf"))

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

by_norm = {norm(p.name): p for p in files}

for line in audit:
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial = int(parts[0])
    pin_name = parts[4] or parts[5]
    if parts[2] == "STANDARD_INVOICE_RPM_REF_79":
        pin_name = "standard_invoice_rpm_ref_79.pdf"
    gen = next(batch.glob(f"{serial:03d}-*.pdf"))
    gen_doc = fitz.open(gen)
    gen_doc[0].get_pixmap(matrix=fitz.Matrix(0.55, 0.55), alpha=False).save(
        str(out / f"{serial:03d}-gen.jpg"), jpg_quality=55
    )
    gen_doc.close()
    if pin_name and norm(pin_name) in by_norm:
        pin_doc = fitz.open(by_norm[norm(pin_name)])
        pin_doc[0].get_pixmap(matrix=fitz.Matrix(0.55, 0.55), alpha=False).save(
            str(out / f"{serial:03d}-pin.jpg"), jpg_quality=55
        )
        pin_doc.close()
print("done", len(list(out.glob("*.jpg"))))
