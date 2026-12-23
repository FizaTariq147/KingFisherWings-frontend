import json, re
from pathlib import Path
text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
codes = [
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC",
    "FG_INVOICE_FORMAT3_RPM_REF_478",
    "FG_INVOICE_FORMAT14_RPM_REF_1325",
    "FG_STANDARD_INVOICE_RPM_REF_217",
    "FG_STANDARD_INVOICE_ARABIC_RPM_REF_464",
    "INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE",
    "INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE",
]
by = {f["code"]: f for f in faces}
for code in codes:
    face = by.get(code)
    if not face:
        print("MISSING", code)
        continue
    page = face["pages"][0]
    texts = page["texts"]
    headers = [r for r in texts if re.search(r"Charge|Charges|PARTICULARS|Description", str(r[0] or ""), re.I) and (r[1] or 0) < 160]
    headers.sort(key=lambda r: -(r[2] or 0))
    print("\n==", code, "header candidates")
    for r in headers[:6]:
        print(" ", round(r[2],1), round(r[1],1), str(r[0])[:40])
    if not headers:
        continue
    hy = headers[0][2]
    print(" rules below header")
    rules = []
    for line in page.get("lines") or []:
        x1,y1,x2,y2 = line[:4]
        if abs(y1-y2) <= 0.8 and abs(x1-x2) > 40 and hy - 70 < y1 < hy - 2:
            rules.append(round(y1,1))
    print(" ", sorted(set(rules), reverse=True)[:8])
    print(" left texts")
    for r in texts:
        y = r[2] or 0
        if hy - 50 < y < hy - 4 and (r[1] or 0) < 140:
            print(" ", round(y,1), round(r[1],1), str(r[0])[:42])
