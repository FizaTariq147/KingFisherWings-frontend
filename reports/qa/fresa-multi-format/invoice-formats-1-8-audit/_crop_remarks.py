from PIL import Image
im = Image.open('reports/qa/fresa-multi-format/invoice-formats-1-8-audit/now-8-1.png')
s = 120 / 72.0
# remarks sit just above charge header; header crop started too low
im.crop((int(15*s), int(360*s), int(580*s), int(430*s))).save(
    'reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/f8-remarks.png'
)
print('ok')
