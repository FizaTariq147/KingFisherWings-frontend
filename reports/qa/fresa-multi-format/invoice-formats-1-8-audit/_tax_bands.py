import fitz
doc = fitz.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/NOW-TAX-UNBOUND.pdf')
page = doc[0]
print('page', page.rect)
whites = []
for d in page.get_drawings():
    fill = d.get('fill')
    rect = d.get('rect')
    if not rect:
        continue
    if fill and fill[0] > 0.95 and fill[1] > 0.95 and fill[2] > 0.95:
        if rect.width < 40 and rect.height > 30:
            whites.append((round(rect.x0,1), round(rect.y0,1), round(rect.width,1), round(rect.height,1)))
print('tall white', len(whites))
for row in whites[:40]:
    print(row)
# any rect covering mid page
print('--- wide fills ---')
for d in page.get_drawings():
    fill = d.get('fill')
    rect = d.get('rect')
    if fill and rect and rect.width > 20 and 120 < rect.y0 < 400 and fill[0] > 0.9:
        print(round(rect.x0,1), round(rect.y0,1), round(rect.width,1), round(rect.height,1), fill)
