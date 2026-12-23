import re
from pathlib import Path
import fitz

audit = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/invoice-map-audit.txt").read_text(encoding="utf-8").splitlines()
refs = Path("reports/references/files")
files = list(refs.glob("*.pdf"))

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

by_norm = {}
for p in files:
    by_norm.setdefault(norm(p.name), []).append(p.name)

missing = []
for line in audit:
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial, code, face_ref, codemap = parts[0], parts[2], parts[5], parts[4]
    pin = codemap or face_ref
    if not pin:
        print("NO_PIN", serial, code)
        continue
    hits = by_norm.get(norm(pin))
    if not hits:
        missing.append((serial, code, pin))
        print("ABSENT", serial, code, pin)
    elif len(hits) > 1:
        print("MULTI", serial, pin, hits)

print("absent", len(missing))
# Standard invoice official sample vs FG 217
for name in ["standard_invoice_rpm_ref_79.pdf", "FG_STANDARD_INVOICE_RPM_REF_217.pdf", "fg_standard_invoice_rpm_ref_217.pdf"]:
    p = refs / name
    if not p.exists():
        # case insensitive
        hit = next((f for f in files if f.name.lower() == name.lower()), None)
        p = hit
    if not p:
        print("missing file", name)
        continue
    doc = fitz.open(p)
    print(p.name, "pages", doc.page_count, "size", doc[0].rect, "textlen", len(doc[0].get_text("text")))
