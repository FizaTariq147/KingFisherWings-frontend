import json, re
from pathlib import Path
text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
face = next(f for f in faces if f["code"] == "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC")
page = face["pages"][0]
print("size", face.get("widthPt"), face.get("heightPt"))
print("--- texts 400-470 ---")
for run in page["texts"]:
    if 400 < (run[2] or 0) < 470:
        print(round(run[2],1), round(run[1],1), run[0][:60] if isinstance(run[0], str) else run[0])
print("--- H lines 360-470 ---")
for line in page.get("lines") or []:
    x1,y1,x2,y2 = line[:4]
    if abs(y1-y2) <= 0.8 and abs(x1-x2) > 40 and 360 < min(y1,y2) < 470:
        print(round(min(y1,y2),1), round(min(x1,x2),1), round(max(x1,x2),1))
