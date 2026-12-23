import json
import re
from pathlib import Path

text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
# measuredFaces is a TS export of JSON array
m = re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S)
if not m:
    raise SystemExit("no faces")
faces = json.loads(m.group(1).rstrip(";"))
face = next(f for f in faces if f["code"] == "FG_INVOICE_FORMAT14_RPM_REF_1325")
page = face["pages"][0]
print("size", face["widthPt"], face["heightPt"], "texts", len(page["texts"]))
for run in page["texts"]:
    raw, x, y = run[0], run[1], run[2]
    if y > 620 or y < 280:
        continue
    if re.search(r"Gross|Chargeable|22,?700|676876|Terms|Charge|Ocean|weight|Pieces|PACKAGES|Narration|Remarks", str(raw), re.I) or (isinstance(raw, str) and re.fullmatch(r"[\d,\.]+", raw.strip())):
        print(f"{y:7.1f} {x:7.1f} {raw!r}")
print("--- charge H lines y 280-560 ---")
for line in page.get("lines") or []:
    x1, y1, x2, y2 = line[0], line[1], line[2], line[3]
    if abs(y1 - y2) <= 0.8 and abs(x1 - x2) > 40 and 280 < y1 < 560:
        print(f"  y={y1:.1f} x={min(x1,x2):.1f}-{max(x1,x2):.1f}")
