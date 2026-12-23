import json

src = open(
    "src/features/reports/templates/official/measuredFaces.generated.ts",
    encoding="utf-8",
).read()
marker = "MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = "
faces = json.loads(src[src.index(marker) + len(marker) : src.rindex("]") + 1])
for code, header_y in [
    ("SIMPLE_INVOICE_RPM_REF_325", 559.6),
    ("TAX_INVOICE_INDIA_RPM_REF_351", 462.4),
    ("STANDARD_INVOICELAND_RPM_REF_419", 454.4),
]:
    face = next(f for f in faces if f["code"] == code)
    print("==", code)
    for rect in face["pages"][0]["rects"]:
        y = rect[1]
        h = rect[3]
        w = rect[2]
        if header_y >= y - 2 and header_y <= y + h + 4:
            print(rect)
