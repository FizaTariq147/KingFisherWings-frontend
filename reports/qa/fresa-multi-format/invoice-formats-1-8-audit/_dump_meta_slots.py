import json
import re

src = open(
    "src/features/reports/templates/official/measuredFaces.generated.ts",
    encoding="utf-8",
).read()
marker = "MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = "
start = src.index(marker) + len(marker)
end = src.rindex("]")
faces = json.loads(src[start : end + 1])
want = [
    "SIMPLE_INVOICE_RPM_REF_325",
    "TAX_INVOICE_INDIA_RPM_REF_351",
    "SUMMARY_INVOICE_RPM_REF_202",
    "STANDARD_INVOICELAND_RPM_REF_419",
    "FG_INVOICE_FORMAT6_RPM_REF_691",
    "FG_SIMPLE_INVOICE_RPM_REF_861",
]
needles = re.compile(
    r"Due Date|INCO|Reference|Office|Collection|Volume|Fax|GST|MBL|HBL|Bank|Bill To|Date",
    re.I,
)
by_code = {face.get("code"): face for face in faces}
for code in want:
    face = by_code.get(code)
    print("==", code, "FOUND" if face else "MISSING")
    if not face:
        continue
    print("slots", json.dumps(face.get("fieldSlots")))
    for run in face["pages"][0]["texts"]:
        t = str(run[0]).strip()
        if needles.search(t):
            print(round(run[1], 1), round(run[2], 1), repr(t[:90]))
    print()
