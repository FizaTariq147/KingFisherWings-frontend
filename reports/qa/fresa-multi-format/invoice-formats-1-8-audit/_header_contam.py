import json, re
from pathlib import Path
text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
header_re = re.compile(r"^(?:\d+\.?\s*)?(Charges?(?:\s*Name)?|Charge(?:\s*Description)?|PARTICULARS|Description\s+of\s+Charges|DESCRIPTION)$", re.I)
hits = []
for face in faces:
    code = face.get("code") or ""
    if not re.search(r"INVOICE|PROFORMA|PURCHASE|DEBIT|WAREHOUSE|LEFTOVER|SUMMARY|SIMPLE|FG_", code):
        continue
    page = (face.get("pages") or [None])[0]
    if not page:
        continue
    texts = page.get("texts") or []
    headers = [r for r in texts if header_re.match(str(r[0] or "").strip())]
    if not headers:
        continue
    headers.sort(key=lambda r: ((r[1] or 0), -(r[2] or 0)))
    header_y = headers[0][2] or 0
    mid = [r for r in texts if header_y - 28 < (r[2] or 0) < header_y - 8 and (r[1] or 0) < 180]
    if mid:
        hits.append((code, round(header_y, 1), [(round(r[2],1), round(r[1],1), str(r[0])[:28]) for r in mid[:6]]))
print("faces_with_mid_header_runs", len(hits))
for row in hits[:40]:
    print(row[0], "header", row[1])
    for item in row[2]:
        print("  ", item)
