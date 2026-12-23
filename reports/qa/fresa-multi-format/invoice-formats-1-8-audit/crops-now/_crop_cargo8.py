from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"
im = Image.open(root / "fix-8-1.png")
im.crop((20, 1080, 1220, 1280)).save(out / "b-8-cargo-floor.png")
im.crop((20, 700, 1220, 860)).save(out / "b-8-chghead.png")

# Format 2 cargo full width
Image.open(root / "fix-2-1.png").crop((10, 560, 1740, 760)).save(out / "b-2-cargo.png")

# Format 1 shipper / consignee band
Image.open(root / "fix-1-1.png").crop((20, 280, 1220, 520)).save(out / "b-1-ship.png")
Image.open(root / "fix-1-1.png").crop((20, 620, 1220, 760)).save(out / "b-1-chg.png")

# Format 4 shipper band
Image.open(root / "fix-4-1.png").crop((20, 360, 1220, 560)).save(out / "b-4-ship.png")

# Format 3 shipper / consignee
Image.open(root / "fix-3-1.png").crop((20, 300, 1220, 500)).save(out / "b-3-ship.png")

# Format 5 letterhead right edge
Image.open(root / "fix-5-1.png").crop((400, 20, 1230, 160)).save(out / "b-5-letter.png")

print(im.size)
