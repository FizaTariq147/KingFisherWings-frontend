# FG_HBL_FORMAT_1 (rpm_ref_388) — Layout specification

| Property | Value |
|----------|-------|
| Catalogue code | `FG_HBL_FORMAT_1` |
| Pin PDF | `fg_hbl_format1_rpm_ref_388.pdf` |
| MediaBox | 595 × 845 pt |
| Page count | 1 |
| Document type | **House Air Waybill** (IATA-style boxes) |

## Do not treat as

Ocean HBL grid / Multimodal Transport Document.

## Sections (top → bottom)

1. **Top AWB strip** — `MBL|INMAA|…` left; `MBL-COPY…` right (~y 828).
2. **Shipper / Consignee** — left column Name and Address boxes.
3. **Title** — HOUSE AIR WAYBILL; Issued by carrier (right).
4. **Issuing Carrier Agent** — org company text only; pin has **no logo** image.
5. **Airport of Departure** / Routing / By first Carrier / Currency / Declared values.
6. **Airport of Destination** / Requested Flight/Date / Insurance.
7. **Cargo** — Pieces, Gross Weight, Chargeable Weight, Nature of Goods, Marks.
8. **Signature** — Issuing carrier agent / shipper cert (lower band).

Chrome module: `src/features/reports/templates/official/fgHblFormat1/` (air fields only).
