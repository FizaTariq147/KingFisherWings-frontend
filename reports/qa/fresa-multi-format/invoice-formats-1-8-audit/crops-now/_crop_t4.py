from PIL import Image
from pathlib import Path

base = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent
im = Image.open(base / "fix-8-1.png")
for name, box in [
    ("t-8-cargo-vals", (20, 1120, 1230, 1280)),
    ("t-8-colon", (540, 200, 760, 250)),
]:
    im.crop(box).save(out / f"{name}.png")
    print(name, im.size)
