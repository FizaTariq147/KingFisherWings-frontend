import json
import fitz

src = open(
    "src/features/reports/templates/official/measuredFaces.generated.ts",
    encoding="utf-8",
).read()
marker = "MEASURED_OFFICIAL_FACES: OfficialMeasuredFace[] = "
faces = json.loads(src[src.index(marker) + len(marker) : src.rindex("]") + 1])
face = next(f for f in faces if f["code"] == "STANDARD_INVOICELAND_RPM_REF_419")
print("face GST/MUMBAI")
for run in face["pages"][0]["texts"]:
    t = str(run[0])
    if any(k in t for k in ("GST", "MUMBAI", "SECTOR", "Office")):
        print(run[1], run[2], repr(t))

doc = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-LEFTOVER_STANDARD_INVOICE_LAND.pdf"
)
page = doc[0]
h = page.rect.height
print("pdf GST")
for b in page.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            t = s["text"].strip()
            if "GST" in t or "QuickParcel" in t or "Office" in t:
                print(round(h - s["origin"][1], 1), round(s["origin"][0], 1), repr(t[:70]))
