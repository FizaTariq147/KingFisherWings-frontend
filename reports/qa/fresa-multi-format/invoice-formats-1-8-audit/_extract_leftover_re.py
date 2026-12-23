import re

src = open(
    "src/features/reports/templates/official/generateOfficialMeasuredPdf.ts",
    encoding="utf-8",
).read()
m = re.search(r"const invoiceDemoLeftover =\n\s+/(.+)/i;", src)
print("found", bool(m), "len", len(m.group(1)) if m else 0)
if m:
    pat = m.group(1)
    print("GST18 bare", "^GST18$" in pat)
    print("9879878", "^9879878$" in pat)
    print("MUMBAI", "MUMBAI," in pat)
    rx = re.compile(pat, re.I)
    for text in [
        "GST18",
        "MUMBAI,",
        ": MUMBAI.",
        "SECTOR 21,, MUMBAI, Pincode : 400001",
        "406, 4TH FLOOR, D-21 CORPORATE PARK, SECTOR 21,, MUMBAI,",
        "MUMBAI",
    ]:
        print(repr(text), bool(rx.search(text)))
