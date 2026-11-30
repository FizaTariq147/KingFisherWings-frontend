# FG_HBL_FORMAT_14 — Field mapping

| Face / stamp key | Source | Pin sample cleared |
|------------------|--------|--------------------|
| `hblNo` → MTD Number | non-JB `hblNo` | NSAJED85630124277 |
| `referenceNo` / jobNumber → Shipment Reference | referenceNo else jobNumber | BOM/EXP/23/05/B/0709 |
| `shipperLines` | Consignor | DEMO-SHIPPER… |
| `consigneeLines` | Consignee | DEMO STEEL… |
| `preCarriage` | preCarriage | |
| `placeOfReceipt` | placeOfReceipt / pol | INMAA-CHENNAI |
| `flightDate` / carrier → Ocean Vessel | vesselFlight / carrier | CAP SAN JUAN |
| `portOfLoading` | portOfLoading / pol | NHAVA SHEVA |
| `portOfDischarge` / `placeOfDelivery` | pod fields | JEDDAH… |
| `containerNo` | container + type | TTNU0712894 - 40' FLAT |
| `pieces` | pieces | 3 PACKAGES |
| `nature` | commodity | GENERAL CARGO |
| `grossWeight` | grossWeight | 22700 KGS |
| `prepaidMark` | incoterm | FREIGHT COLLECT |
| `numberOfBls` | numberOfBls | 3 (THREE) |
| Org | companyName | FOR FRESA DEMO… |

Missing → blank. Never alias Magiclogisys module.
