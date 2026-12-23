import csv
import os
import re

root = r"D:\KingFisherWings-frontend"
section = open(os.path.join(root, r"src\features\reports\constants\fresaInvoiceSection.ts"), encoding="utf-8").read()
rows = re.findall(r'"serial":\s*(\d+),\s*"code":\s*"([^"]+)",\s*"name":\s*"([^"]+)"', section)
aliases = dict(re.findall(r"^\s+([A-Z0-9_]+):\s*'([^']+)'", open(os.path.join(root, r"src\features\reports\templates\official\invoiceFormatMeasuredAliases.ts"), encoding="utf-8").read(), re.M))
faces_src = open(os.path.join(root, r"src\features\reports\templates\official\measuredFaces.generated.ts"), encoding="utf-8").read()
face_refs = dict(re.findall(r'"code":"([^"]+)".*?"referenceFile":"([^"]+)"', faces_src))
own = {}
with open(os.path.join(root, r"reports\references\code-map.csv"), encoding="utf-8") as fh:
    for row in csv.DictReader(fh):
        own[row["code"]] = row["reference_file"]

out = os.path.join(root, r"reports\qa\fresa-multi-format\invoice-formats-1-8-audit\invoice-map-audit.txt")
lines = []
for serial, code, name in rows:
    target = aliases.get(code, code)
    drawn = face_refs.get(target, "")
    pin = own.get(code, "")
    kind = "alias" if target != code else "own"
    lines.append(f"{serial}\t{kind}\t{code}\t{target}\t{os.path.basename(pin)}\t{drawn}\t{name}")
open(out, "w", encoding="utf-8").write("\n".join(lines))
print("wrote", out, "rows", len(lines))

# official sample filenames that exist for leftover codes but are not the drawn face
print("--- pin exists and differs ---")
for serial, code, name in rows:
    target = aliases.get(code, code)
    drawn = os.path.basename(face_refs.get(target, "")).lower()
    pin = os.path.basename(own.get(code, "")).lower()
    if pin and drawn and pin != drawn:
        print(serial, code, "pin", pin, "drawn", drawn)
