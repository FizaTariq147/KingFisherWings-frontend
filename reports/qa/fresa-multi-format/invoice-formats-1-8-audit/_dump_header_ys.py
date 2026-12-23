import fitz
from pathlib import Path

base = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now")
for name in [
    "FIX-SIMPLE_INVOICE_RPM_REF_325.pdf",
    "FIX-LEFTOVER_TAX_INVOICE_INDIA.pdf",
    "FIX-LEFTOVER_INVOICE_FORMAT6.pdf",
    "FIX-INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE.pdf",
]:
    doc = fitz.open(base / name)
    page = doc[0]
    print("====", name, "====")
    rows = []
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            if not text:
                continue
            x0, y0, x1, y1 = line["bbox"]
            if y0 > 120:
                continue
            span = line["spans"][0]
            rows.append((y0, x0, x1, span["size"], span["color"], text))
    for row in sorted(rows):
        print(f"{row[0]:6.1f} {row[1]:6.1f}-{row[2]:6.1f} sz={row[3]:.1f} c={row[4]:06x} {row[5][:80]}")
    print("-- drawings near title --")
    for d in page.get_drawings():
        r = d.get("rect")
        if not r:
            continue
        if r.y0 < 70 or r.y1 > 130:
            continue
        if r.width < 40 and r.height < 40:
            continue
        print(
            f"  {d['type']} {r.x0:.1f},{r.y0:.1f} {r.width:.1f}x{r.height:.1f} "
            f"color={d.get('color')} fill={d.get('fill')} w={d.get('width')}"
        )
    doc.close()
