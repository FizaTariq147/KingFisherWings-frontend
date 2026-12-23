import json
import re
from pathlib import Path

text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
m = re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S)
faces = json.loads(m.group(1).rstrip(";"))
face = next(f for f in faces if f["code"] == "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA")
page = face["pages"][0]
print("charge-ish texts")
for run in page["texts"]:
    y = run[2]
    if 330 < y < 520:
        print(f"{y:7.1f} {run[1]:7.1f} {run[0]!r}")
print("H lines 330-520")
ys = set()
for line in page.get("lines") or []:
    x1, y1, x2, y2 = line[:4]
    if abs(y1 - y2) <= 0.8 and abs(x1 - x2) > 30 and 330 < y1 < 520:
        ys.add(round(y1, 1))
print(sorted(ys, reverse=True))
print("V lines")
xs = set()
for line in page.get("lines") or []:
    x1, y1, x2, y2 = line[:4]
    if abs(x1 - x2) <= 0.8 and abs(y1 - y2) > 20 and min(y1, y2) < 500 and max(y1, y2) > 360:
        xs.add(round(min(x1, x2), 1))
print(sorted(xs))
