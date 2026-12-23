from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent
im = Image.open(base / "fix-8-1.png")
im.crop((600, 200, 980, 255)).save(out / "t-8-colon2.png")
print(im.size)
