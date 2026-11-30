# FG_HBL_FORMAT_1 — Field mapping (live data)

| Face / stamp key | Source | Notes |
|------------------|--------|-------|
| `hawbNo` / top strip | `hawbNo` else non-JB `hblNo` | Never job number |
| `shipperLines` | job shipper | Wipe pin 4G LOGISTICS |
| `consigneeLines` | job consignee | Wipe AL NASER |
| `departure` | `pol` / placeOfReceipt | Airport of Departure |
| `destination` | `pod` / placeOfDelivery | Airport of Destination |
| `byCarrier` / `carrier` | carrier / vesselFlight | By first Carrier |
| `flightDate` | vesselFlight | Requested Flight/Date |
| `pieces` | pieces | No. of Pieces |
| `grossWeight` | grossWeight | |
| `chargeableWeight` | measurement | Chargeable Weight |
| `nature` | commodity | Nature of Goods |
| `packagesLine` | derived from pieces | TOTAL : (n) PACKAGES ONLY |
| `prepaidMark` | incoterm | Freight prepaid/collect |
| `currency` | currencyCode | |
| `declaredCarriage` / `declaredCustoms` / `insurance` | optional job fields | blank if missing |
| Org chrome | companyName, logoUrl | Issuing Carrier Agent box |

Missing → blank (MASTER_PROMPT). Never invent Fresa demo.
