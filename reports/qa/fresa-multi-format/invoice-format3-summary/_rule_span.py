from PIL import Image
im=Image.open("D:\\KingFisherWings-frontend\\reports\\qa\\fresa-multi-format\\invoice-format3-summary\\gen.png")
px=im.load()
best=0
for py in range(160,172):
    d=sum(1 for x in range(40, im.width-40) if sum(px[x,py][:3])<180)
    best=max(best,d)
print(best)
