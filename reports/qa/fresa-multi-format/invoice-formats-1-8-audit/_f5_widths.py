import fitz

# Approximate Arimo/Helvetica widths via a generated page is unnecessary;
# use the PDF font already embedded by measuring nothing. Print column gaps.
cols = [15.2, 129.4, 180.8, 211.9, 249.2, 287.1, 327.2, 366.2, 402.4, 440.3, 476.5, 501.9, 538.1, 578.8]
for a, b in zip(cols, cols[1:]):
    print(f"{a:.1f}-{b:.1f} width {b-a:.1f}")

gen = fitz.open("reports/qa/fresa-multi-format/invoice-formats-1-8-audit/shared-fix/INVOICE_REPORT_FORMAT_5_TAX_INVOICE_INDIA.pdf")[0]
print("cargo words")
for w in gen.get_text("words"):
    if w[4] in {"2.000", "200.000", "0.660", "0.66", "CUD89304", "FCIU828705"} or "Volume" in w[4]:
        print(f"  {w[0]:7.2f} {w[1]:7.2f} {w[4]}")
print("page", gen.rect)
