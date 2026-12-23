import json
import re
from pathlib import Path

text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
face = next(f for f in faces if f["code"] == "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC")
page = face["pages"][0]
print("header texts")
for run in page["texts"]:
    if re.search(r"Charge Description|^Charges$", str(run[0]), re.I):
        print(run[0], run[1], run[2])
print("H rules 300-460")
for line in page["lines"]:
    x1, y1, x2, y2 = line[:4]
    if abs(y1 - y2) <= 0.8 and abs(x1 - x2) > 40 and 300 < y1 < 460:
        print(round(y1, 1), round(min(x1, x2), 1), round(max(x1, x2), 1))
