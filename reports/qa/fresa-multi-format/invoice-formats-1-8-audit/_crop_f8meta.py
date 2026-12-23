from PIL import Image
im = Image.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/now-8-1.png')
im.crop((10, 250, 980, 560)).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/f8-meta.png')
im.crop((10, 500, 980, 680)).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/f8-header2.png')
print(im.size)
