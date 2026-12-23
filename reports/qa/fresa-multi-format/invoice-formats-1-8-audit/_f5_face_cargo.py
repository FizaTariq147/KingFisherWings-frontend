import json
from pathlib import Path

text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
start = text.find("[{")
decoder = json.JSONDecoder()
faces, _ = decoder.raw_decode(text[start:])
face = next(f for f in faces if f["code"] == "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA")
page = face["pages"][0]
print("page", face["widthPt"], face["heightPt"], "texts", len(page["texts"]), "lines", len(page.get("lines") or []))
print("--- texts y 300-380 ---")
for run in page["texts"]:
    y = run[2]
    if 300 <= y <= 380:
        print(f"{run[1]:7.1f} {y:7.1f} {run[3]:4.1f} {run[0]}")
print("--- vertical lines spanning cargo y ---")
# discover line tuple shape
lines = page.get("lines") or []
if lines:
    print("sample", lines[0])
for line in lines:
    x1, y1, x2, y2 = line[0], line[1], line[2], line[3]
    if abs(x1 - x2) > 0.8:
        continue
    min_y, max_y = min(y1, y2), max(y1, y2)
    if max_y < 300 or min_y > 370:
        continue
    if max_y - min_y < 6:
        continue
    print(f"v x={x1:.1f} y={min_y:.1f}-{max_y:.1f}")
