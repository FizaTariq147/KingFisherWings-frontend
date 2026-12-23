from PIL import Image
from pathlib import Path

qa = Path(__file__).resolve().parent
for n in [1, 2, 3, 4, 5, 7, 8]:
    im = Image.open(qa / f"fix-f{n}-1.png")
    w, h = im.size
    im.crop((0, 0, w, int(h * 0.32))).save(qa / f"fix-f{n}-head.png")
    im.crop((0, int(h * 0.26), w, int(h * 0.54))).save(qa / f"fix-f{n}-meta.png")
    im.crop((0, int(h * 0.46), w, int(h * 0.76))).save(qa / f"fix-f{n}-mid.png")
    im.crop((0, int(h * 0.68), w, h)).save(qa / f"fix-f{n}-low.png")
print("ok")
