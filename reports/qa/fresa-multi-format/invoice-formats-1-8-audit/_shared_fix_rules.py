import os
import fitz

out = r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix"

def rules(page):
    hs, vs = [], []
    for d in page.get_drawings():
        for item in d.get("items", []):
            if item[0] != "l":
                continue
            p1, p2 = item[1], item[2]
            if abs(p1.y - p2.y) < 0.8 and abs(p1.x - p2.x) > 20:
                hs.append((round(p1.y, 1), round(min(p1.x, p2.x), 1), round(max(p1.x, p2.x), 1)))
            elif abs(p1.x - p2.x) < 0.8 and abs(p1.y - p2.y) > 6:
                vs.append((round(p1.x, 1), round(min(p1.y, p2.y), 1), round(max(p1.y, p2.y), 1)))
    return hs, vs

for code, band in [
    ("INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE", (300, 460)),
    ("INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA", (300, 540)),
]:
    doc = fitz.open(os.path.join(out, f"{code}.pdf"))
    page = doc[0]
    hs, vs = rules(page)
    print("====", code)
    print("H", sorted(set(h for h in hs if band[0] < h[0] < band[1]))[:40])
    print("V", sorted(set(v[0] for v in vs if v[1] < band[1] and v[2] > band[0]))[:30])
    # charge description spans
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for line in b.get("lines", []):
            for s in line.get("spans", []):
                t = s["text"].strip()
                if not t:
                    continue
                y = s["bbox"][1]
                if band[0] < y < band[1] and s["bbox"][0] < 220:
                    print(f"  text y {s['bbox'][1]:.1f}-{s['bbox'][3]:.1f} x {s['bbox'][0]:.1f}-{s['bbox'][2]:.1f} {t}")
    # tight crops in PDF y (top origin)
    page.get_pixmap(matrix=fitz.Matrix(2.4, 2.4), clip=fitz.Rect(12, band[0], 582, band[1]), alpha=False).save(
        os.path.join(out, f"{code}-tight.png")
    )
    doc.close()
print("done")
