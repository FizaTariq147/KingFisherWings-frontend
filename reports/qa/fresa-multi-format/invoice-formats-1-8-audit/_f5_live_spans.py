import fitz

gen = fitz.open(
    "reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf"
)[0]
pin = fitz.open("reports/references/files/invoice-report-format-5-tax-invoice-india.pdf")[0]

needles = (
    "Ocean",
    "carriage",
    "12,000",
    "AED",
    "1.00000",
    "1",
    "TERMINAL",
    "CHARGES",
    "5,500",
    "INR",
)


def dump(label, page, y0, y1):
    print("====", label)
    seen = set()
    for b in page.get_text("dict")["blocks"]:
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            for s in l["spans"]:
                text = s["text"].strip()
                top = s["bbox"][1]
                if not (y0 <= top <= y1):
                    continue
                if not any(text.startswith(n) or text == n for n in needles):
                    if text not in {"Qty", "Amount", "Currency"}:
                        continue
                key = (round(s["bbox"][0], 2), round(top, 2), round(s["bbox"][2], 2), text, round(s["size"], 2))
                if key in seen:
                    continue
                seen.add(key)
                bb = s["bbox"]
                print(
                    f"  x0={bb[0]:7.2f} x1={bb[2]:7.2f} top={bb[1]:7.2f} bot={bb[3]:7.2f} "
                    f"sz={s['size']:5.2f} {text}"
                )


dump("PIN live band", pin, 330, 360)
dump("GEN live band", gen, 330, 365)

print("==== GEN unique charge-band text 328-365")
seen = set()
for b in gen.get_text("dict")["blocks"]:
    if b.get("type") != 0:
        continue
    for l in b["lines"]:
        for s in l["spans"]:
            text = s["text"].strip()
            top = s["bbox"][1]
            if not text or not (328 <= top <= 365):
                continue
            key = (round(s["bbox"][0], 2), round(top, 2), text, round(s["size"], 2))
            if key in seen:
                continue
            seen.add(key)
            bb = s["bbox"]
            print(
                f"  x0={bb[0]:7.2f} x1={bb[2]:7.2f} top={bb[1]:7.2f} bot={bb[3]:7.2f} "
                f"sz={s['size']:5.2f} {text}"
            )
