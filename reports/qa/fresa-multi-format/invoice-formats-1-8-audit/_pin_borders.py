import fitz

for name in [
    "invoice-report-format-12-standard-invoice-preprinted.pdf",
    "invoice-report-format-16-standard-tax-invoice-preprinted.pdf",
    "invoice-report-format-10-standard-invoice.pdf",
    "invoice-report-format-13-standard-invoice-usa.pdf",
    "invoice-report-format-4-standard-tax-invoice.pdf",
]:
    page = fitz.open(rf"reports/references/files/{name}")[0]
    print("====", name, page.rect)
    for drawing in page.get_drawings():
        rect = drawing.get("rect")
        if not rect:
            continue
        if rect.width > page.rect.width * 0.7 and rect.height > page.rect.height * 0.6:
            print("  pagebox", tuple(round(v, 1) for v in rect), drawing.get("color"), drawing.get("fill"))
        elif rect.width > page.rect.width * 0.85 and rect.height < 3:
            print("  hline", tuple(round(v, 1) for v in rect))
