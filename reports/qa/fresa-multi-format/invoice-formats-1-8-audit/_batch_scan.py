import re
from pathlib import Path
import fitz

root = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit")
batch = root / "batch-now"
audit = (root / "invoice-map-audit.txt").read_text(encoding="utf-8").splitlines()
refs = Path("reports/references/files")
ref_files = {p.name.lower(): p for p in refs.glob("*.pdf")}

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

ref_norm = {}
for p in refs.glob("*.pdf"):
    ref_norm.setdefault(norm(p.name), p)

demo = re.compile(
    r"FRESA|4G LOGISTICS|HDFC|YOUR COMPANY|XXXX|SAMPLE|Powered by",
    re.I,
)
rows = []
for line in audit:
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial = int(parts[0])
    code = parts[2]
    pin_name = parts[4] or parts[5]
    pdf = next(batch.glob(f"{serial:03d}-*.pdf"), None)
    if pdf is None:
        rows.append((serial, code, "NO_PDF", "", "", "", ""))
        continue
    doc = fitz.open(pdf)
    page = doc[0]
    text = page.get_text("text")
    has_job = "JOB/FE/11/26/00029" in text or "00029" in text
    has_amt = "12,000.00" in text or "12000" in text.replace(",", "")
    has_org = "Zoyan" in text
    demo_hit = bool(demo.search(text))
    # overflow: words whose box crosses page edge
    overflow = 0
    for w in page.get_text("words"):
        if w[0] < -1 or w[2] > page.rect.width + 1 or w[1] < -1 or w[3] > page.rect.height + 1:
            overflow += 1
    pin_path = None
    if pin_name:
        pin_path = ref_files.get(pin_name.lower()) or ref_norm.get(norm(pin_name))
    pin_size = ""
    size_match = ""
    if pin_path:
        pin = fitz.open(pin_path)
        pr = pin[0].rect
        pin_size = f"{pr.width:.1f}x{pr.height:.1f}p{pin.page_count}"
        size_match = "same" if abs(pr.width - page.rect.width) < 1 and abs(pr.height - page.rect.height) < 1 else "DIFF"
        pin.close()
    rows.append((
        serial,
        code,
        f"{page.rect.width:.1f}x{page.rect.height:.1f}p{doc.page_count}",
        pin_size or "no-pin",
        size_match or "-",
        "job" if has_job else "NOJOB",
        "amt" if has_amt else "NOAMT",
        "org" if has_org else "NOORG",
        "DEMO" if demo_hit else "clean",
        f"ovf{overflow}" if overflow else "inpage",
    ))
    doc.close()

out = root / "batch-now" / "_scan.txt"
out.write_text("\n".join("\t".join(map(str, r)) for r in rows), encoding="utf-8")
print("wrote", out, "rows", len(rows))
print("NOJOB", sum(1 for r in rows if r[5] == "NOJOB"))
print("NOAMT", sum(1 for r in rows if r[6] == "NOAMT"))
print("NOORG", sum(1 for r in rows if r[7] == "NOORG"))
print("DEMO", sum(1 for r in rows if r[8] == "DEMO"))
print("DIFF", sum(1 for r in rows if r[4] == "DIFF"))
print("OVF", sum(1 for r in rows if str(r[9]).startswith("ovf")))
for r in rows:
    if r[5] == "NOJOB" or r[6] == "NOAMT" or r[7] == "NOORG" or r[8] == "DEMO" or r[4] == "DIFF" or str(r[9]).startswith("ovf"):
        print("\t".join(map(str, r)))
