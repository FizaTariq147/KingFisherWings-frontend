from PIL import Image
im = Image.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/now-1-1.png')
im.crop((15, 330, 620, 430)).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/f1-consignee2.png')
print(im.size)
