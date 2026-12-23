import fitz

for label, path in [
    ("pin", "reports/references/files/fg_invoice_format6_rpm_ref_691.pdf"),
    ("gen", "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/section-now/FIX-LEFTOVER_INVOICE_FORMAT6.pdf"),
]:
    doc = fitz.open(path)
    page = doc[0]
    print("==", label, page.rect, "rot", page.rotation)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            text = "".join(span["text"] for span in line.get("spans", [])).strip()
            x0, y0, x1, y1 = line["bbox"]
            if text and y0 < 160:
                print(f"  top={y0:6.1f} pdfy={page.rect.height - y1:6.1f} x={x0:6.1f} {text[:90]}")
    print("  drawings near title:")
    for d in page.get_drawings():
        r = d.get("rect")
        if not r:
            continue
        if 80 <= r.y0 <= 160 or 680 <= (page.rect.height - r.y1) <= 760:
            fill = d.get("fill")
            print(f"  rect y0={r.y0:.1f} y1={r.y1:.1f} x0={r.x0:.1f} x1={r.x1:.1f} fill={fill}")
