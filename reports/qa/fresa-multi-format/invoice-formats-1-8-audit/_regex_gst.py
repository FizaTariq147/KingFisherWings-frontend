import re

pat = re.compile(
    r"GST18-(?:CGST|SGST)9%|^9879878$|^GST18$|MUMBAI,|SECTOR 21",
    re.I,
)
for text in [
    "GST18",
    "GST 15%",
    "MUMBAI,",
    "SECTOR 21,, MUMBAI, Pincode : 400001",
    ": MUMBAI.",
    "9879878",
    "406, 4TH FLOOR, D-21 CORPORATE PARK, SECTOR 21,, MUMBAI,",
]:
    print(text, bool(pat.search(text)))
