import fitz

gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]

def rules(page, y0, y1):
    hs = set()
    for d in page.get_drawings():
        for item in d.get("items", []):
            if item[0] == "l":
                p1, p2 = item[1], item[2]
                if abs(p1.y - p2.y) < 0.6 and y0 <= p1.y <= y1 and abs(p2.x - p1.x) > 40:
                    hs.add((round(p1.y, 2), round(min(p1.x, p2.x), 1), round(max(p1.x, p2.x), 1)))
            elif item[0] == "re":
                r = item[1]
                if r.height < 2.2 and r.width > 40 and y0 <= r.y0 <= y1:
                    hs.add((round(r.y0, 2), round(r.x0, 1), round(r.x1, 1)))
    return sorted(hs)

print("PIN rules")
for row in rules(pin, 300, 430):
    print(row)
print("GEN rules")
for row in rules(gen, 320, 460):
    print(row)

print("GEN words y 350-460")
for w in gen.get_text("words"):
    if 350 <= w[1] <= 460 and w[4].strip():
        print(f"  {w[0]:7.2f} {w[1]:7.2f} {w[4]}")

gen.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), clip=fitz.Rect(10, 320, 585, 460)).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-gen-charge-below.png"
)
pin.get_pixmap(matrix=fitz.Matrix(1.6, 1.6), clip=fitz.Rect(10, 300, 585, 450)).save(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/F5-pin-charge-below.png"
)
