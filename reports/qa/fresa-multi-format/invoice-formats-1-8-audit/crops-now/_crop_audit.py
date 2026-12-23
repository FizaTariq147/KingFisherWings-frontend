from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"
out.mkdir(exist_ok=True)

def save(name, src, box):
    Image.open(root / src).crop(box).save(out / name)

# Portrait 150 dpi, page ~1238x1754. Image y grows downward.
# Format 1
save("a-1-head.png", "fix-1-1.png", (20, 40, 1220, 220))
save("a-1-party.png", "fix-1-1.png", (20, 200, 1220, 520))
save("a-1-cargo.png", "fix-1-1.png", (20, 540, 1220, 680))
save("a-1-chg.png", "fix-1-1.png", (20, 680, 1220, 980))
save("a-1-foot.png", "fix-1-1.png", (20, 960, 1220, 1400))

# Format 3
save("a-3-head.png", "fix-3-1.png", (20, 30, 1220, 200))
save("a-3-party.png", "fix-3-1.png", (20, 190, 1220, 560))
save("a-3-chg.png", "fix-3-1.png", (20, 620, 1220, 920))
save("a-3-bank.png", "fix-3-1.png", (20, 980, 1220, 1400))

# Format 4
save("a-4-head.png", "fix-4-1.png", (20, 30, 1220, 180))
save("a-4-party.png", "fix-4-1.png", (20, 170, 1220, 560))
save("a-4-chg.png", "fix-4-1.png", (20, 560, 1220, 860))
save("a-4-bank.png", "fix-4-1.png", (20, 860, 1220, 1280))

# Format 5
save("a-5-head.png", "fix-5-1.png", (20, 20, 1220, 180))
save("a-5-party.png", "fix-5-1.png", (20, 170, 1220, 560))
save("a-5-chg.png", "fix-5-1.png", (20, 560, 1220, 980))
save("a-5-foot.png", "fix-5-1.png", (20, 960, 1220, 1400))

# Format 7
save("a-7-head.png", "fix-7-1.png", (20, 20, 1220, 200))
save("a-7-party.png", "fix-7-1.png", (20, 190, 1220, 420))
save("a-7-chg.png", "fix-7-1.png", (20, 480, 1220, 860))
save("a-7-bank.png", "fix-7-1.png", (20, 860, 1220, 1300))

# Format 8
save("a-8-head.png", "fix-8-1.png", (20, 20, 1220, 180))
save("a-8-party.png", "fix-8-1.png", (20, 170, 1220, 620))
save("a-8-chg.png", "fix-8-1.png", (20, 700, 1220, 1000))
save("a-8-cargo.png", "fix-8-1.png", (20, 1040, 1220, 1220))
save("a-8-bank.png", "fix-8-1.png", (20, 1220, 1220, 1560))

# Format 2 landscape ~1755x1240
save("a-2-head.png", "fix-2-1.png", (10, 10, 1740, 180))
save("a-2-party.png", "fix-2-1.png", (10, 160, 1740, 430))
save("a-2-chg.png", "fix-2-1.png", (10, 420, 1740, 620))
save("a-2-cargo.png", "fix-2-1.png", (10, 600, 1200, 780))
save("a-2-bank.png", "fix-2-1.png", (10, 760, 1200, 1100))

# pins for comparison bands
save("p-1-party.png", "pins-now/pin-1.png", (20, 200, 1220, 520))
save("p-1-chg.png", "pins-now/pin-1.png", (20, 680, 1220, 980))
save("p-3-party.png", "pins-now/pin-3.png", (20, 190, 1220, 560))
save("p-4-party.png", "pins-now/pin-4.png", (20, 170, 1220, 560))
save("p-4-chg.png", "pins-now/pin-4.png", (20, 560, 1220, 860))
save("p-5-party.png", "pins-now/pin-5.png", (20, 170, 1220, 560))
save("p-5-chg.png", "pins-now/pin-5.png", (20, 560, 1220, 980))
save("p-7-party.png", "pins-now/pin-7.png", (20, 190, 1220, 420))
save("p-8-party.png", "pins-now/pin-8.png", (20, 170, 1220, 620))
save("p-8-chg.png", "pins-now/pin-8.png", (20, 700, 1220, 1000))
print("ok", Image.open(root / "fix-1-1.png").size, Image.open(root / "fix-2-1.png").size)
