from PIL import Image
im=Image.open("D:\\KingFisherWings-frontend\\reports\\qa\\fresa-multi-format\\invoice-format4-standard\\gen.png")
px=im.load(); H=842; rows=[]
for y in range(28,45):
    d=sum(1 for x in range(20, im.width-20) if sum(px[x,y][:3])<160)
    if d>800: rows.append((y, round(H-y*72/120,1), d))
print(len(rows))
print(rows[0][1] if rows else 0)
