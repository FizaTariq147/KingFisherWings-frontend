import json, re
from pathlib import Path
text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
face = next(f for f in faces if f["code"] == "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC")
for run in face["pages"][0]["texts"]:
    if 360 < run[2] < 430:
        print(round(run[2],1), round(run[1],1), run[0])
