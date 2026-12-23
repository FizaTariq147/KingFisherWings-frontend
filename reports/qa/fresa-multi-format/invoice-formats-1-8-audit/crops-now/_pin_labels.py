import re

text = open(
    r"src/features/reports/templates/official/measuredFaces.generated.ts",
    encoding="utf-8",
).read()
parts = re.split(r'\{"code":', text)
want = {
    "INVOICE_REPORT_FORMAT_2_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE",
    "INVOICE_REPORT_FORMAT_4_STANDARD_TAX_INVOICE",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA",
    "INVOICE_REPORT_FORMAT_7_SIMPLE_INVOICE",
    "INVOICE_REPORT_FORMAT_8_STANDARD_INVOICE_ARABIC",
}
pat = re.compile(
    r'\["([^"]*(?:Phone|GSTIN|Credit Term|TRN No|Line / Subline|PO No|Bill To|Client|Customer)[^"]*)",([0-9.]+),([0-9.]+),([0-9.]+)'
)
for part in parts:
    code = part.split('"', 1)[0]
    if code not in want:
        continue
    print("====", code)
    for m in pat.finditer(part):
        print(m.group(1), m.group(2), m.group(3), m.group(4))
