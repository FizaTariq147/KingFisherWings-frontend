import json
import re
from pathlib import Path

text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
for code in ["INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC", "FG_INVOICE_FORMAT14_RPM_REF_1325", "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA"]:
    face = next(f for f in faces if f["code"] == code)
    page = face["pages"][0]
    print("====", code, "h", face["heightPt"])
    ys = sorted({round(line[1], 1) for line in page["lines"] if abs(line[1] - line[3]) <= 0.8 and abs(line[0] - line[2]) > 40 and 360 < line[1] < 540}, reverse=True)
    print(ys)
