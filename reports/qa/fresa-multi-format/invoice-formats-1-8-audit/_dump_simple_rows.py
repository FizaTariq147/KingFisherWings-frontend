import json

src = open(
    "src/features/reports/templates/official/measuredFaces.generated.ts",
    encoding="utf-8",
).read()
marker = "MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = "
start = src.index(marker) + len(marker)
end = src.rindex("]")
faces = json.loads(src[start : end + 1])
by_code = {face.get("code"): face for face in faces}
for code, y0, y1 in [
    ("SIMPLE_INVOICE_RPM_REF_325", 580, 630),
    ("TAX_INVOICE_INDIA_RPM_REF_351", 520, 630),
    ("SUMMARY_INVOICE_RPM_REF_202", 520, 640),
    ("STANDARD_INVOICELAND_RPM_REF_419", 520, 620),
]:
    face = by_code[code]
    print("==", code)
    rows = [
        run
        for run in face["pages"][0]["texts"]
        if y0 <= (run[2] or 0) <= y1
    ]
    rows.sort(key=lambda run: (-(run[2] or 0), run[1] or 0))
    for run in rows:
        print(round(run[1], 1), round(run[2], 1), repr(str(run[0])[:70]))
    print()
