import re
from pathlib import Path

text = Path("src/features/reports/templates/official/measuredFaces.generated.ts").read_text(encoding="utf-8")
codes = set(re.findall(r'"code":"([^"]+)"', text))
needles = [
    "FG_INVOICE_FORMAT14_RPM_REF_1325",
    "FG_INVOICE_FORMAT15_RPM_REF_1384",
    "PROFORMA_INVOICE_FORMAT_1_RPM_REF_815",
    "INVOICE_REPORT_FORMAT_14_INVOICE",
    "INVOICE_REPORT_FORMAT_15_INVOICE_FCY",
    "PROFORMA_INVOICE_REPORT_FORMAT_1_PROFORMA_INVOICE_ALL_CHARGES",
    "FG_STANDARD_INVOICE_RPM_REF_217",
    "STANDARD_INVOICE_RPM_REF_79",
]
for needle in needles:
    print(needle, needle in codes)
print("face count", len(codes))
