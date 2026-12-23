import os
import fitz

root = r"D:\KingFisherWings-frontend"
out = os.path.join(root, r"reports\qa\fresa-multi-format\invoice-formats-1-8-audit\shared-fix")
refs = {
    "INVOICE_REPORT_FORMAT_1_TAX_INVOICE_INDIA": "invoice-report-format-1-tax-invoice-india.pdf",
    "INVOICE_REPORT_FORMAT_3_SUMMARY_INVOICE": "invoice-report-format-3-summary-invoice.pdf",
    "INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA": "invoice-report-format-5-tax-invoice-india.pdf",
}
needles = [
    "Hassan Ahmed",
    "Faisalabad",
    "CUD89304",
    "FCIU828705",
    "Ocean Freight",
    "12,000.00",
    "0.66",
    "XYZ98630",
    "FEC128932",
    "Zoyan Logistics",
]

for code, ref_name in refs.items():
    gen_path = os.path.join(out, f"{code}.pdf")
    ref_path = os.path.join(root, "reports", "references", "files", ref_name)
    gen = fitz.open(gen_path)
    ref = fitz.open(ref_path)
    gp = gen[0]
    rp = ref[0]
    print("===", code)
    print("gen", round(gp.rect.width, 2), round(gp.rect.height, 2), "pages", gen.page_count)
    print("ref", round(rp.rect.width, 2), round(rp.rect.height, 2), "pages", ref.page_count, "rotate", rp.rotation)
    text = gp.get_text("text")
    for needle in needles:
        print(("HIT " if needle in text else "MISS"), needle)
    # overflow: words whose right edge passes the page or a nearby vertical rule is hard;
    # flag text drawn past the right page margin.
    overflow = []
    for block in gp.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            for span in line.get("spans", []):
                x1 = span["bbox"][2]
                if x1 > gp.rect.width - 8:
                    overflow.append((round(x1, 1), span["text"][:60]))
    print("page-edge overflow", overflow[:8], "count", len(overflow))
    pix = gp.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), alpha=False)
    pix.save(os.path.join(out, f"{code}-gen.png"))
    rpix = rp.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), alpha=False)
    rpix.save(os.path.join(out, f"{code}-ref.png"))
    # charge / cargo crops
    h = gp.rect.height
    crops = {
        "party": fitz.Rect(10, 70, gp.rect.width - 10, 250),
        "table": fitz.Rect(10, 280, gp.rect.width - 10, 520),
        "footer": fitz.Rect(10, h - 160, gp.rect.width - 10, h - 8),
    }
    for name, rect in crops.items():
        gp.get_pixmap(matrix=fitz.Matrix(2, 2), clip=rect, alpha=False).save(
            os.path.join(out, f"{code}-{name}.png")
        )
    gen.close()
    ref.close()
print("done")
