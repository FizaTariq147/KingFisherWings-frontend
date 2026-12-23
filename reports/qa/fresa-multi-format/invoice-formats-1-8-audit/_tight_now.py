from PIL import Image
import os
import fitz

root = r"reports/qa/fresa-multi-format/invoice-formats-1-8-audit"
out = os.path.join(root, "crops-now")

im2 = Image.open(os.path.join(root, "fix-2.png"))
im2.crop((1180, 430, 1755, 760)).save(os.path.join(out, "t-f2-totals.png"))
im2.crop((0, 400, 1755, 520)).save(os.path.join(out, "t-f2-chhead.png"))
im2.crop((1400, 680, 1755, 900)).save(os.path.join(out, "t-f2-cargo-right.png"))

im4 = Image.open(os.path.join(root, "fix-4.png"))
im4.crop((40, 430, 700, 560)).save(os.path.join(out, "t-f4-mbl.png"))
im4.crop((700, 860, 1238, 1120)).save(os.path.join(out, "t-f4-totals.png"))

im3 = Image.open(os.path.join(root, "fix-3.png"))
im3.crop((680, 360, 1238, 470)).save(os.path.join(out, "t-f3-shipper.png"))
im3.crop((0, 780, 1238, 1020)).save(os.path.join(out, "t-f3-tax.png"))
im3.crop((0, 980, 1238, 1180)).save(os.path.join(out, "t-f3-cargo.png"))

im5 = Image.open(os.path.join(root, "fix-5.png"))
im5.crop((880, 980, 1238, 1160)).save(os.path.join(out, "t-f5-tax.png"))
pin5 = Image.open(os.path.join(root, "pin-invoice-report-format-5-tax-invoice-india-1.png"))
pin5.crop((700, 760, 990, 920)).save(os.path.join(out, "t-pin5-tax.png"))

im7 = Image.open(os.path.join(root, "fix-7.png"))
im7.crop((0, 740, 1238, 900)).save(os.path.join(out, "t-f7-charge.png"))

im1 = Image.open(os.path.join(root, "fix-1.png"))
im1.crop((0, 900, 1238, 1040)).save(os.path.join(out, "t-f1-chhead.png"))

# pin label positions
for name in [
    "reports/references/files/invoice-report-format-4-standard-tax-invoice.pdf",
    "reports/references/files/invoice-report-format-3-summary-invoice.pdf",
    "reports/references/files/invoice-report-format-2-tax-invoice-india.pdf",
]:
    doc = fitz.open(name)
    page = doc[0]
    print("PIN", os.path.basename(name), "rot", page.rotation, page.rect)
    for block in page.get_text("dict")["blocks"]:
        if block.get("type") != 0:
            continue
        for line in block["lines"]:
            text = "".join(s["text"] for s in line["spans"]).strip()
            if not text:
                continue
            if any(k in text for k in ("MBL", "Tax", "Total", "Remarks", "Container", "Charges", "Sub Total", "ACCOUNT")):
                x0, y0, x1, y1 = line["bbox"]
                print(f"  {y0:6.1f} x {x0:6.1f}-{x1:6.1f} {text[:90]}")
