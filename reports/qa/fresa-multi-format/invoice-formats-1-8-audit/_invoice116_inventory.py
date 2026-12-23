import json
import re
from pathlib import Path

root = Path(".")
section = (root / "src/features/reports/constants/fresaInvoiceSection.ts").read_text(encoding="utf-8")
rows = re.findall(
    r'"serial":\s*(\d+),\s*"code":\s*"([^"]+)",\s*"name":\s*"([^"]+)"',
    section,
)
alias_src = (root / "src/features/reports/templates/official/invoiceFormatMeasuredAliases.ts").read_text(
    encoding="utf-8"
)
aliases = dict(re.findall(r"^\s+([A-Z0-9_]+):\s*'([^']+)'", alias_src, re.M))
faces = set(
    re.findall(
        r'"code":"([^"]+)"',
        (root / "src/features/reports/templates/official/measuredFaces.generated.ts").read_text(
            encoding="utf-8"
        ),
    )
)
ref_dir = root / "reports/references/files"
refs = {p.name.lower(): p.name for p in ref_dir.glob("*.pdf")}

inventory = []
for serial, code, name in rows:
    alias = aliases.get(code, code)
    if code == "LEFTOVER_VIETNAM_INVOICE":
        path = "dedicated-vietnam"
    elif code == "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA":
        path = "dedicated-format-1"
    elif alias != code:
        path = "measured-alias"
    elif code in faces:
        path = "measured-own"
    else:
        path = "unresolved"
    pin = ""
    slug = name.lower()
    slug = re.sub(r"[^a-z0-9]+", "-", slug).strip("-")
    for candidate in (
        f"{slug}.pdf",
        f"{alias.lower()}.pdf",
        f"{code.lower()}.pdf",
    ):
        if candidate in refs:
            pin = refs[candidate]
            break
    inventory.append(
        {
            "serial": int(serial),
            "code": code,
            "name": name,
            "path": path,
            "face": alias if alias in faces or path.startswith("measured") else code,
            "facePresent": alias in faces or code in faces,
            "pin": pin,
        }
    )

out = root / "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/invoice116-inventory.json"
out.write_text(json.dumps(inventory, indent=2), encoding="utf-8")
from collections import Counter

print("count", len(inventory))
print(Counter(row["path"] for row in inventory))
print("missing face", [row["code"] for row in inventory if not row["facePresent"] and row["path"] != "dedicated-vietnam"])
print("missing pin", [f"{row['serial']} {row['code']}" for row in inventory if not row["pin"]])
