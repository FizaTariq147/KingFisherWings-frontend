from PIL import Image
from pathlib import Path

root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"
Image.open(root / "fix-8-1.png").crop((20, 860, 1220, 1000)).save(out / "c-8-chg.png")
Image.open(root / "fix-2-1.png").crop((10, 560, 1740, 720)).save(out / "c-2-cargo.png")
Image.open(root / "fix-4-1.png").crop((20, 640, 1220, 760)).save(out / "c-4-row.png")
Image.open(root / "fix-5-1.png").crop((20, 250, 700, 420)).save(out / "c-5-gstin.png")
Image.open(root / "pins-now/pin-5.png").crop((700, 20, 1230, 160)).save(out / "c-pin-5-letter.png")
Image.open(root / "pins-now/pin-1.png").crop((700, 20, 1230, 180)).save(out / "c-pin-1-letter.png")
print("ok")
