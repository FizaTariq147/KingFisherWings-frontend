from PIL import Image
im = Image.open(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/fix-7-1.png")
im.crop((20, 860, 1220, 1120)).save(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/v-7-banktop.png")
im = Image.open(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/fix-3-1.png")
im.crop((20, 1080, 1220, 1280)).save(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/v-3-banktop.png")
im = Image.open(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/fix-5-1.png")
im.crop((20, 520, 1230, 640)).save(r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit/crops-now/v-5-po.png")
print("ok", im.size)
