# FG_HBL_HKG — Field mapping

| Face cell | OfficialFaceData / InvoiceFormatPdfData | Notes |
|-----------|----------------------------------------|-------|
| Shipper | `shipperLines` | Party block |
| Consignee | `consigneeLines` | |
| Notify | `notifyLines` | |
| Bill of Lading No. | `hblNo` | Never JB/job number |
| F/Agent / logo / Tel / Prepared By | org branding slots | KingFisher only |
| Place of Receipt / POL | `placeOfReceipt` / `portOfLoading` / `pol` | |
| Job ref | `jobNumber` | `Job ref: {id}` |
| Pre-carriage | `preCarriage` | Blank if missing |
| Vessel/Voyage | `flightDate` ← `vesselFlight` | |
| POD / Place of Delivery | `portOfDischarge` / `placeOfDelivery` / `pod` | |
| No. of BLs | `numberOfBls` | Blank if missing |
| Container / seal / type | `containerNo`, `containerType`, `containerRows` | |
| Packages / nature / marks | `pieces`, `nature`, `marks` | |
| Weight / CBM | `grossWeight`, `chargeableWeight` ← measurement | |
| Freight | `prepaidMark` ← incoterm | Blank if missing |
| Onboard / place+date | `executedOn`, `executedAt` | |
| Carrier under AS AGENT | `carrier` | |
| DRAFT | static stamp | |

Empty live values stay blank (MASTER_PROMPT). Never stamp Fresa demo.
