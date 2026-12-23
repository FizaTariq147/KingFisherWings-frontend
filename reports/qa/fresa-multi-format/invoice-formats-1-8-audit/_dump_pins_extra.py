import fitz
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\references\files")

def dump_text(name, y0, y1):
    doc = fitz.open(root / name)
    page = doc[0]
    print(f"\n## {name} text {y0}-{y1} {page.rect}")
    words = [w for w in page.get_text("words") if y0 <= w[1] <= y1]
    words.sort(key=lambda w: (round(w[1], 1), w[0]))
    line = []
    last = None
    for w in words:
        key = round(w[1], 0)
        if last is None or abs(key - last) <= 2:
            line.append(w)
            last = key if last is None else last
        else:
            print(f"{line[0][1]:6.1f} " + " ".join(t[4] for t in line))
            line = [w]
            last = key
    if line:
        print(f"{line[0][1]:6.1f} " + " ".join(t[4] for t in line))
    doc.close()

dump_text("invoice-report-format-13-standard-invoice-usa.pdf", 320, 420)
dump_text("invoice-report-format-19-debit-note-vietnam.pdf", 100, 215)
dump_text("invoice-report-format-16-standard-tax-invoice-preprinted.pdf", 320, 445)
dump_text("invoice-report-format-12-standard-invoice-preprinted.pdf", 600, 640)
dump_text("invoice-report-format-21-warehouse-invoice.pdf", 160, 330)

doc = fitz.open(root / "invoice-report-format-16-standard-tax-invoice-preprinted.pdf")
page = doc[0]
print("\n## PIN-16 drawings y 320-450")
for d in page.get_drawings():
    r = d.get("rect")
    if not r:
        continue
    if r.y1 < 320 or r.y0 > 450:
        continue
    if r.width < 1 and r.height > 8:
        print(f"V x={r.x0:.1f} y={r.y0:.1f}-{r.y1:.1f}")
    elif r.height < 1.5 and r.width > 20:
        print(f"H y={r.y0:.1f} x={r.x0:.1f}-{r.x1:.1f}")
doc.close()

doc = fitz.open(root / "invoice-report-format-19-debit-note-vietnam.pdf")
page = doc[0]
print("\n## PIN-19 header words")
for w in page.get_text("words"):
    if 195 <= w[1] <= 212:
        print(f"{w[1]:6.1f} x{w[0]:6.1f}-{w[2]:6.1f} {w[4]}")
print("## PIN-19 labels")
for w in page.get_text("words"):
    if 105 <= w[1] <= 132 and w[0] < 160:
        print(f"{w[1]:6.1f} x{w[0]:6.1f} {w[4]}")
doc.close()
