import csv
import re
from collections import defaultdict
from pathlib import Path

root = Path(".")
audit = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/invoice-map-audit.txt")
files = {p.name.lower(): p.name for p in Path("reports/references/files").glob("*")}

def norm(name: str) -> str:
    return re.sub(r"[^a-z0-9]", "", name.lower())

file_norm = {}
for name in files.values():
    file_norm.setdefault(norm(name), name)

rows = []
for line in audit.read_text(encoding="utf-8").splitlines():
    parts = line.split("\t")
    if len(parts) < 7:
        continue
    serial, kind, code, drawn, codemap, face_ref, name = parts[:7]
    rows.append({
        "serial": int(serial),
        "kind": kind,
        "code": code,
        "drawn": drawn,
        "codemap": codemap,
        "face_ref": face_ref,
        "name": name,
    })

print("rows", len(rows))
drawn = defaultdict(list)
for r in rows:
    drawn[r["drawn"]].append(r["serial"])
print("DUPLICATE DRAWN FACES")
for face, serials in drawn.items():
    if len(serials) > 1:
        print(face, serials)

print("GEOMETRY MISMATCH own pin vs drawn face ref")
for r in rows:
    pin = r["codemap"] or ""
    face = r["face_ref"] or ""
    if not pin or not face:
        print(f"MISSING {r['serial']} {r['code']} codemap={pin or '-'} face={face or '-'}")
        continue
    if norm(pin) != norm(face):
        print(f"MISMATCH {r['serial']} {r['code']} pin={pin} face={face} drawn={r['drawn']}")

print("PIN FILE EXISTS")
for r in rows:
    pin = r["codemap"] or r["face_ref"]
    if not pin:
        print("NO PIN", r["serial"], r["code"])
        continue
    found = files.get(pin.lower()) or file_norm.get(norm(pin))
    if not found:
        print("PIN ABSENT", r["serial"], r["code"], pin)
