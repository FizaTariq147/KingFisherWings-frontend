from PIL import Image
from pathlib import Path

root = Path(__file__).resolve().parent.parent
out = Path(__file__).resolve().parent

bands = {
    "1": [
        ("head", (0, 0, 1238, 280)),
        ("party", (20, 250, 1220, 620)),
        ("cargo", (20, 560, 1220, 720)),
        ("chg", (20, 680, 1220, 980)),
        ("tax", (20, 1100, 1220, 1320)),
        ("bank", (20, 1280, 1220, 1580)),
        ("foot", (0, 1580, 1238, 1754)),
    ],
    "2": [
        ("head", (0, 0, 1755, 220)),
        ("party", (20, 180, 1740, 480)),
        ("chg", (10, 430, 1745, 700)),
        ("cargo", (10, 680, 1745, 860)),
        ("bank", (10, 820, 1200, 1120)),
        ("foot", (0, 1120, 1755, 1240)),
    ],
    "3": [
        ("head", (0, 0, 1238, 260)),
        ("party", (20, 230, 1220, 620)),
        ("chg", (20, 580, 1220, 900)),
        ("bank", (20, 900, 1220, 1280)),
        ("foot", (0, 1500, 1238, 1754)),
    ],
    "4": [
        ("head", (0, 0, 1238, 240)),
        ("party", (20, 200, 1220, 620)),
        ("chg", (20, 580, 1220, 900)),
        ("bank", (20, 860, 1220, 1220)),
        ("foot", (0, 1580, 1238, 1754)),
    ],
    "5": [
        ("head", (0, 0, 1238, 240)),
        ("party", (20, 200, 1220, 620)),
        ("chg", (20, 560, 1220, 980)),
        ("cargo", (20, 1080, 1220, 1280)),
        ("bank", (20, 1240, 1220, 1560)),
        ("foot", (0, 1560, 1238, 1754)),
    ],
    "7": [
        ("head", (0, 0, 1238, 260)),
        ("party", (20, 220, 1220, 520)),
        ("chg", (20, 480, 1220, 900)),
        ("bank", (20, 880, 1220, 1300)),
        ("foot", (0, 1560, 1238, 1754)),
    ],
    "8": [
        ("head", (0, 0, 1238, 260)),
        ("party", (20, 220, 1220, 520)),
        ("meta", (20, 480, 1220, 760)),
        ("chg", (20, 720, 1220, 960)),
        ("cargo", (20, 1040, 1220, 1260)),
        ("bank", (20, 1220, 1220, 1560)),
        ("foot", (0, 1580, 1238, 1754)),
    ],
}

for key, specs in bands.items():
    live = Image.open(root / f"fix-{key}-1.png")
    pin = Image.open(root / "pins-now" / f"pin-{key}.png")
    print(key, "live", live.size, "pin", pin.size)
    for name, box in specs:
        live.crop(box).save(out / f"g-{key}-{name}.png")
        # Pin pages can differ slightly in size; scale box by width ratio.
        sx = pin.size[0] / live.size[0]
        sy = pin.size[1] / live.size[1]
        pbox = (
            int(box[0] * sx),
            int(box[1] * sy),
            int(box[2] * sx),
            int(box[3] * sy),
        )
        pin.crop(pbox).save(out / f"p-{key}-{name}.png")
print("done")
