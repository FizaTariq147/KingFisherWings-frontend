import json, re
from pathlib import Path
text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
faces = json.loads(re.search(r"export const MEASURED_OFFICIAL_FACES: OfficialMeasuredFace\[\] = (\[.*\]);?\s*$", text, re.S).group(1).rstrip(";"))
by = {f["code"]: f for f in faces}
for code, hy in [
    ("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", None),
    ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", 542.7),
    ("FG_INVOICE_FORMAT3_RPM_REF_478", 443.2),
]:
    page = by[code]["pages"][0]
    if hy is None:
        hs = [r for r in page["texts"] if re.match(r"^Charges?$", str(r[0] or "").strip(), re.I)]
        print(code, "Charges headers", [(round(r[2],1), round(r[1],1), r[0]) for r in hs])
        hy = hs[0][2] if hs else 0
    print("==", code, "hy", hy)
    rules = []
    for line in page.get("lines") or []:
        x1,y1,x2,y2 = line[:4]
        if abs(y1-y2) <= 0.8 and abs(x1-x2) > 40 and hy - 80 < min(y1,y2) < hy + 2:
            rules.append((round(min(y1,y2),1), round(abs(x1-x2),1)))
    print(" rules", sorted(set(rules), reverse=True)[:10])
    for r in page["texts"]:
        y = r[2] or 0
        if hy - 40 < y <= hy + 1 and (r[1] or 0) < 180:
            print(" ", round(y,1), round(r[1],1), str(r[0])[:40])
