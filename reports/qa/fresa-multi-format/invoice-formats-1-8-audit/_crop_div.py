from PIL import Image
im = Image.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/now-8-1.png')
# 120 dpi, PDF top-origin y 115-195, x 270-330
s = 120 / 72
im.crop((int(270*s), int(115*s), int(340*s), int(200*s))).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/f8-divider.png')
im.crop((int(15*s), int(385*s), int(580*s), int(455*s))).save('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/f8-hdr-geom.png')
print('saved')
