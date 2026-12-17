# FG_HBL_MAGICLOGISYS — Field mapping

| Face / stamp key | Source | Pin sample cleared |
|------------------|--------|--------------------|
| `hblNo` (B/L No.) | non-JB `hblNo` | NSAJED85630124277 |
| `shipperLines` | shipper (Consignor) | DEMO-SHIPPER… |
| `consigneeLines` | consignee | DEMO STEEL… |
| `notifyLines` | notify | |
| Org issuer | companyName / address | FRESA DEMO… / MUMBAI |
| `placeOfReceipt` | placeOfReceipt / pol | INMAA-CHENNAI |
| `portOfLoading` | portOfLoading / pol | NHAVA SHEVA |
| `portOfDischarge` | portOfDischarge / pod | JEDDAH… |
| `placeOfDelivery` | placeOfDelivery / pod | |
| `flightDate` / vessel | vesselFlight / carrier | `/` |
| `containerNo` (+ type / seal) | containersFromJob / containerNo | (pin blank) |
| `pieces` / `packagesLine` | pieces | 3 PACKAGES… |
| `nature` | commodity | GENERAL CARGO |
| `grossWeight` | grossWeight | 22700 KGS |
| `measurement` | chargeableWeight / measurement | CBM |
| `prepaidMark` | incoterm | COLLECT |
| `numberOfBls` | numberOfBls | 3(THREE) |
| `executedAt` | executedAt | place of issue |

Missing → blank. Never Magiclogisys-clone Format-14 stamps.
Value wipes must not erase printed labels (Consignor / Consignee / routing headers).
