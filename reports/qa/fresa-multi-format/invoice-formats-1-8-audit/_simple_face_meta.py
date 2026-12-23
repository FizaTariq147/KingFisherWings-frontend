import json
import fitz

src = open(
    "src/features/reports/templates/official/measuredFaces.generated.ts",
    encoding="utf-8",
).read()
marker = "MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = "
faces = json.loads(src[src.index(marker) + len(marker) : src.rindex("]") + 1])
face = next(f for f in faces if f["code"] == "SIMPLE_INVOICE_RPM_REF_325")
print("FACE")
rows = [run for run in face["pages"][0]["texts"] if 540 <= (run[2] or 0) <= 720]
rows.sort(key=lambda run: (-(run[2] or 0), run[1] or 0))
for run in rows:
    print(round(run[1], 1), round(run[2], 1), repr(str(run[0])[:70]))

doc = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-SIMPLE_INVOICE_RPM_REF_325.pdf"
)
page = doc[0]
h = page.rect.height
print("PDF")
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            t = s["text"].strip()
            y = h - s["origin"][1]
            if t and 540 <= y <= 720:
                print(round(y, 1), round(s["origin"][0], 1), repr(t[:70]))
