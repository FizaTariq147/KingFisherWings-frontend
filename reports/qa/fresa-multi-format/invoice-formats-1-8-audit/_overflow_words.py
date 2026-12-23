from pathlib import Path
import fitz

batch = Path("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/batch-now")
for serial in [2, 24, 39, 55, 56, 93, 100, 101, 115]:
    pdf = next(batch.glob(f"{serial:03d}-*.pdf"))
    doc = fitz.open(pdf)
    page = doc[0]
    print("===", serial, pdf.name, page.rect, "pages", doc.page_count)
    text = page.get_text("text")
    for needle in ["12,000", "12000", "AED", "FRESA", "HDFC", "4G", "Ocean", "Zoyan"]:
        if needle.lower() in text.lower():
            print("  has", needle)
    shown = 0
    for w in page.get_text("words"):
        if w[0] < -1 or w[2] > page.rect.width + 1 or w[1] < -1 or w[3] > page.rect.height + 1:
            if shown < 8:
                print(f"  overflow {w[0]:.1f},{w[1]:.1f}-{w[2]:.1f},{w[3]:.1f} {w[4]}")
                shown += 1
    if doc.page_count > 1:
        print("  page2 words", len(doc[1].get_text("words")))
    doc.close()
