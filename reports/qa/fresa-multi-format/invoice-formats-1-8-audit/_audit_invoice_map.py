import json
import os
import re

root = r"D:\KingFisherWings-frontend"
section_path = os.path.join(root, r"src\features\reports\constants\fresaInvoiceSection.ts")
alias_path = os.path.join(root, r"src\features\reports\templates\official\invoiceFormatMeasuredAliases.ts")
faces_path = os.path.join(root, r"src\features\reports\templates\official\measuredFaces.generated.ts")
refs = os.path.join(root, r"reports\references\files")
code_map = os.path.join(root, r"reports\references\code-map.csv")

section = open(section_path, encoding="utf-8").read()
rows = re.findall(r'"serial":\s*(\d+),\s*"code":\s*"([^"]+)",\s*"name":\s*"([^"]+)"', section)
aliases = dict(re.findall(r"^\s+([A-Z0-9_]+):\s*'([^']+)'", open(alias_path, encoding="utf-8").read(), re.M))

# measured face code -> referenceFile, only invoice-like codes to keep parse cheap
faces_src = open(faces_path, encoding="utf-8").read()
face_refs = dict(re.findall(r'"code":"([^"]+)".*?"referenceFile":"([^"]+)"', faces_src))

# own pin from code-map if present
own_pin = {}
if os.path.exists(code_map):
    import csv
    with open(code_map, encoding="utf-8") as fh:
        reader = csv.DictReader(fh)
        for row in reader:
            code = (row.get("code") or "").strip()
            path = (row.get("reference_file") or "").strip()
            if code:
                own_pin[code] = path

print("section", len(rows))
print("aliases", len(aliases))
print("faces", len(face_refs))
print("code-map cols sample", list(own_pin)[:3], "count", len(own_pin))

by_face = {}
missing_face = []
own_face = []
aliased = []
wrong = []
for serial, code, name in rows:
    target = aliases.get(code, code)
    face = face_refs.get(target)
    by_face.setdefault(target, []).append(code)
    if not face and code != "LEFTOVER_VIETNAM_INVOICE" and code != "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA":
        # Format-1 is reference-accurate; still may have a measured face
        missing_face.append((serial, code, target))
    if target == code:
        own_face.append(code)
    else:
        aliased.append((code, target, face or ""))

print("own measured or direct", len(own_face))
print("aliased", len(aliased))
print("missing face", missing_face)

print("\nDUPLICATE FACES")
for face, codes in sorted(by_face.items(), key=lambda kv: (-len(kv[1]), kv[0])):
    if len(codes) > 1:
        print(face, "<-", ", ".join(codes))

print("\nOWN PIN VS DRAWN FACE")
for serial, code, name in rows:
    target = aliases.get(code, code)
    drawn = face_refs.get(target, "")
    own = os.path.basename(own_pin.get(code, ""))
    if code == "LEFTOVER_VIETNAM_INVOICE":
        print(f"{serial}\t{code}\tNO_PIN\tdrawn={target}")
        continue
    if not own:
        print(f"{serial}\t{code}\tNO_CODEMAP\tdrawn={drawn or target}")
        continue
    if drawn and own.lower() != drawn.lower() and os.path.basename(drawn).lower() != own.lower():
        print(f"{serial}\t{code}\tOWN={own}\tDRAWN={drawn}\tvia={target}")
    elif not drawn:
        print(f"{serial}\t{code}\tOWN={own}\tNO_FACE\tvia={target}")
