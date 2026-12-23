from PIL import Image
im = Image.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/now-leftover-tax-1.png')
im.crop((0, 140, im.size[0], 420)).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/tax-mid.png')
im2 = Image.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/now-leftover-simple-1.png')
im2.crop((0, 140, im2.size[0], 360)).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/simple-mid.png')
print(im.size, im2.size)
