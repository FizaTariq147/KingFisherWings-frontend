from PIL import Image
from pathlib import Path
root = Path(r"D:\KingFisherWings-frontend\reports\qa\fresa-multi-format\invoice-formats-1-8-audit")
out = root / "crops-now"
Image.open(root / "fix-1-1.png").crop((20, 1080, 1220, 1320)).save(out / "w-1-terms.png")
Image.open(root / "fix-4-1.png").crop((20, 900, 1220, 1280)).save(out / "w-4-bankfull.png")
Image.open(root / "fix-2-1.png").crop((20, 430, 900, 560)).save(out / "w-2-chargehead.png")
Image.open(root / "fix-5-1.png").crop((20, 1180, 1220, 1480)).save(out / "w-5-bank.png")
print("ok")
