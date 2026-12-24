# My Reports audit (149)

Date: 2026-12-23. Local changes only: nothing committed or deployed.

## Counts

| | Entries |
|---|---|
| My Reports before | 149 |
| My Reports now | 149 |
| Codes or names added, renamed or removed | 0 |
| With an official Fresa reference | 64 |
| NO REFERENCE | 85 |
| PASS | 34 |
| REVIEW | 30 |
| FAIL | 0 |

What the statuses mean:

- **PASS**: the printed pages were compared with the Fresa reference, and the records, totals, long text, many rows and empty data were checked with test records.
- **REVIEW**: the pages passed too. The records depend on a field, or on a reading of the title, that has to be confirmed with real company data.
- **NO REFERENCE**: Fresa publishes no sample. No match is claimed. The entry prints live values in its own existing layout.

No signed-in session was available, so no entry has been compared with real company figures yet.

## How it works

- One renderer for all: `accounts/renderAccountsFace.ts` (pdf-lib, selectable text). Before, 132 of the 149 were a picture of a web page and the other 17 were forms drawn by separate code.
- Lists: `myReportLists.json` holds columns and design read from the Fresa workbook. `myReportRules.ts` says which records belong in each list. `loadMyReportList.ts` reads them.
- Forms: `forms/<CODE>.json` is measured from the Fresa PDF. `loadMyReportForm.ts` reads the records.
- Entries without a reference: `myReportPlainFace.ts` turns the entry's existing block layout into a page. `myReportPlain.ts` maps captions to values. Blocks that only ever held sample figures (totals, tax, wire details) are left out.

## Lists with a reference (47)

| Code | Name | Fresa reference | Records | Layout file | Status | Note |
|---|---|---|---|---|---|---|
| `ACTIVITY_COMPLETED_JOBS_LIST_REPORT_FORMAT` | Activity Completed Jobs List Report Format | activity-completed-jobs-list-report-format.xlsx | Jobs | `myReportLists.json` | PASS |  |
| `AGENT_NOMINATION_SHIPMENTS_LIST_REPORT_FORMAT` | Agent Nomination Shipments List Report Format | agent-nomination-shipments-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | The API has no nomination field: shipments that name a delivery agent. |
| `BILL_OF_LADING_IS_NOT_ISSUED_LIST_REPORT_FORMAT` | Bill Of Lading Is Not Issued List Report Format | bill-of-lading-is-not-issued-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | Depends on: BL status. The list says so when the API does not send it. |
| `CANCELLED_JOB_LIST_REPORT_FORMAT` | Cancelled Job List Report Format | cancelled-job-list-report-format.xlsx | Jobs | `myReportLists.json` | PASS |  |
| `CARGO_ARRIVAL_NOTICE_SENT_SHIPMENTS_LIST_REPORT_FORMAT` | Cargo Arrival Notice Sent Shipments List Report Format | cargo-arrival-notice-sent-shipments-list-report-format.xlsx | Shipments + milestones, documents | `myReportLists.json` | REVIEW | Can Date is the day the arrival notice was sent, else the day it was generated. Depends on: documents, arrival notices of the job. The list says so when the API does not send it. |
| `CASH_COLLECTION_REPORT_LIST_REPORT_FORMAT` | Cash Collection Report List Report Format | cash-collection-report-list-report-format.xlsx | GL receipts | `myReportLists.json` | PASS |  |
| `CHEQUE_COLLECTION_REPORT_LIST_REPORT_FORMAT` | Cheque Collection Report List Report Format | cheque-collection-report-list-report-format.xlsx | GL receipts | `myReportLists.json` | PASS |  |
| `CLIENT_LOST_REPORT_FOR_LAST_N_DAYS_LIST_REPORT_FORMAT` | Client Lost Report For Last N Days List Report Format | client-lost-report-for-last-N-days-list-report-format.xlsx | Clients and their last shipment | `myReportLists.json` | REVIEW | Clients with no shipment since From Date; without a From Date, for 90 days. The line shows their last shipment. |
| `CLOSED_JOB_LIST_REPORT_FORMAT` | Closed Job List Report Format | closed-job-list-report-format.xlsx | Jobs | `myReportLists.json` | PASS |  |
| `COLLECT_SHIPMENT_WITH_NO_COLLECT_CHARGES_LIST_REPORT_FORMAT` | Collect Shipment With No Collect Charges List Report Format | collect-shipment-with-no-collect-charges-list-report-format.xlsx | Shipments + charges | `myReportLists.json` | REVIEW | Charges are not marked prepaid or collect: collect shipments with no sale charge. Depends on: freight payment type. The list says so when the API does not send it. |
| `CONTAINER_LIST_BASED_ON_CARGO_UNPACK_DATE_LIST_REPORT_FORMAT` | Container List Based On Cargo Unpack Date List Report Format | container-list-based-on-cargo-unpack-date-list-report-format.xlsx | Job containers + milestones | `myReportLists.json` | REVIEW | Depends on: cargo unpack date. The list says so when the API does not send it. |
| `CONTAINER_SUMMARY_BASED_ON_CARRIER_LIST_REPORT_FORMAT` | Container Summary Based On Carrier List Report Format | container-summary-based-on-carrier-list-report-format.xlsx | Job containers | `myReportLists.json` | PASS |  |
| `CREATED_INVOICE_LIST_REPORT_FORMAT` | Created Invoice List Report Format | created-invoice-list-report-format.xlsx | Invoices | `myReportLists.json` | PASS |  |
| `CREATED_QUOTATIONS_LIST_REPORT_FORMAT` | Created Quotations List Report Format | created-quotations-list-list-report-format.xlsx | Quotations | `myReportLists.json` | PASS |  |
| `DAILY_STATUS_REPORT_FORMAT_1_DSR_LIST_REPORT_FORMAT` | Daily Status Report Format 1 (DSR) List Report Format | daily-status-report-format-1-(DSR)-list-report-format.xlsx | Shipments + milestones, documents, containers, invoices | `myReportLists.json` | PASS |  |
| `DO_ISSUED_SHIPMENT_LIST_REPORT_FORMAT` | Do Issued Shipment List Report Format | do-issued-shipment-list-report-format.xlsx | Shipments + delivery order | `myReportLists.json` | REVIEW | Depends on: delivery order status. The list says so when the API does not send it. |
| `EXPORT_CARGO_READY_BUT_NOT_STUFFED_LIST_REPORT_FORMAT` | Export Cargo Ready But Not Stuffed List Report Format | export-cargo-ready-but-not-stuffed-list-report-format.xlsx | Shipments + milestones | `myReportLists.json` | REVIEW | Ready cargo is a booking with its weight entered and no departure. Depends on: stuffing date. The list says so when the API does not send it. |
| `EXPORT_SHIPMENTS_DEPARTED_BUT_NOT_CONFIRMED_ON_BOARD_LIST_REPORT_FORMAT` | Export Shipments Departed But Not Confirmed On Board List Report Format | export-shipments-departed-but-not-confirmed-on-board-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | Depends on: on board date. The list says so when the API does not send it. |
| `JOB_ATA_IS_UPDATED_AND_CARGO_UNPACK_DATE_IS_NOT_ENTERED_LIST_REPORT_FORMAT` | Job ATA Is Updated And Cargo Unpack Date Is Not Entered List Report Format | job-ata-is-updated-and-cargo-unpack-date-is-not-entered-list-report-format.xlsx | Jobs + milestones | `myReportLists.json` | REVIEW | Depends on: ATA. The list says so when the API does not send it. |
| `JOB_ATA_NOT_UPDATED_LIST_REPORT_FORMAT` | Job Ata Not Updated List Report Format | job-ata-not-updated-list-report-format.xlsx | Jobs | `myReportLists.json` | REVIEW | Depends on: ATA. The list says so when the API does not send it. |
| `JOB_ATA_UPDATED_ARRIVAL_NOTICE_NOT_SENT_LIST_REPORT_FORMAT` | Job ATA Updated Arrival Notice Not Sent List Report Format | job-ata-updated-arrival-notice-not-sent-list-report-format.xlsx | Shipments + milestones, documents | `myReportLists.json` | REVIEW | Depends on: documents, ATA. The list says so when the API does not send it. |
| `JOB_LIST_SUMMARY_REPORT_FORMAT` | Job List Summary Report Format | job-list-summary-report-format.xlsx | Jobs, counted by type | `myReportLists.json` | PASS |  |
| `JOB_NOT_CLOSED_LIST_REPORT_FORMAT` | Job Not Closed list Report Format | job-not-closed-list-report-format.xlsx | Jobs | `myReportLists.json` | PASS |  |
| `MANIFEST_NOT_SENT_TO_AGENT_REPORT_FORMAT` | Manifest Not Sent To Agent Report Format | manifest-not-sent-to-agent--report-format.xlsx | Jobs + milestones, documents | `myReportLists.json` | REVIEW | A manifest counts as sent once it was generated or its pre-alert was sent. Depends on: documents, manifests of the job. The list says so when the API does not send it. |
| `MRN_NUMBER_NOT_ENTERED_JOB_LIST_DUBAI_REPORT_FORMAT` | MRN Number Not Entered Job List Dubai Report Format | mrn-number-not-entered-job-list-dubai-report-format.xlsx | Jobs | `myReportLists.json` | REVIEW | The MRN is the customs entry number of the job. Depends on: customs entry number. The list says so when the API does not send it. |
| `PAYMENT_REQUEST_LIST_REPORT_FORMAT` | Payment Request List Report Format | payment-request-list-report-format.xlsx | Payment requests | `myReportLists.json` | PASS |  |
| `PENDING_JOBS_ATD_UPDATED_BUT_CONTAINER_LOADING_DATE_NOT_UPDATED_LIST_REPORT_FORM` | Pending Jobs Atd Updated But Container Loading Date Not Updated List Report Format | pending-jobs-atd-updated-but-container-loading-date-not-updated-list-report-format.xlsx | Job containers + milestones | `myReportLists.json` | REVIEW | Depends on: ATD. The list says so when the API does not send it. |
| `PENDING_SHIPMENTS_FOR_CARGO_ARRIVAL_NOTICE_LIST_REPORT_FORMAT` | Pending Shipments For Cargo Arrival Notice List Report Format | pending-shipments-for-cargo-arrival-notice-list-report-format.xlsx | Shipments + milestones, documents | `myReportLists.json` | REVIEW | Depends on: documents, arrival notices of the job. The list says so when the API does not send it. |
| `PENDING_SHIPMENTS_FOR_CARGO_DELIVERY_LIST_REPORT_FORMAT` | pending Shipments For Cargo Delivery List Report Format | pending-shipments-for-cargo-delivery-list-report-format.xlsx | Shipments + delivery order, containers | `myReportLists.json` | REVIEW | Depends on: containers. The list says so when the API does not send it. |
| `PENDING_SHIPMENTS_FOR_DELIVERY_ORDER_LIST_REPORT_FORMAT` | Pending Shipments For Delivery Order List Report Format | pending-shipments-for-delivery-order-list-report-format.xlsx | Shipments + delivery order, containers | `myReportLists.json` | REVIEW | Depends on: containers. The list says so when the API does not send it. |
| `PENDING_SHIPMENTS_FOR_DRAFT_BL_LIST_REPORT_FORMAT` | Pending Shipments For Draft BL List Report Format | pending-shipments(bl-status-is-created)-for-draft-bl-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | Depends on: BL status. The list says so when the API does not send it. |
| `PENDING_SHIPMENT_FOR_CARGO_DELIVERY_DO_ISSUED_LIST_REPORT_FORMAT` | Pending Shipment For Cargo Delivery Do Issued List Report Format | pending-shipment-for-cargo-delivery-do-issued-list-report-format.xlsx | Shipments + delivery order | `myReportLists.json` | REVIEW | Depends on: delivery order status. The list says so when the API does not send it. |
| `PREPAID_SHIPMENT_WITH_NO_PREPAID_CHARGES_LIST_REPORT_FORMAT` | Prepaid Shipment With No Prepaid Charges List Report Format | prepaid-shipment-with-no-prepaid-charges-list-report-format.xlsx | Shipments + charges | `myReportLists.json` | REVIEW | Charges are not marked prepaid or collect: prepaid shipments with no sale charge. Depends on: freight payment type. The list says so when the API does not send it. |
| `SALESPERSON_NOMINATION_REPORT_LIST_REPORT_FORMAT` | Salesperson Nomination Report List Report Format | salesperson-nomination-report-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | The API has no nomination field: shipments that name a salesperson. |
| `SHIPMENTS_LIST_IMCO_LIST_REPORT_FORMAT` | Shipments List IMCO List Report Format | shipments-list-IMCO-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | Depends on: dangerous goods flag. The list says so when the API does not send it. |
| `SHIPMENTS_WITH_NO_COST_CHARGES_LIST_REPORT_FORMAT` | Shipments With No cost Charges List Report Format | shipments-with-no-cost-charges-list-report-format.xlsx | Shipments + charges | `myReportLists.json` | PASS |  |
| `SHIPMENTS_WITH_NO_HBL_NUMBER_ENTERED_LIST_REPORT_FORMAT` | Shipments With No HBL Number Entered List Report Format | shipments-with-no-HBL-number-entered-list-report-format.xlsx | Shipments | `myReportLists.json` | REVIEW | Depends on: HBL number. The list says so when the API does not send it. |
| `SHIPMENTS_WITH_NO_INVOICES_LIST` | Shipments With No Invoices List | shipments-with-no-invoices-list.xlsx | Shipments + invoices | `myReportLists.json` | REVIEW | Depends on: invoice flag of the job. The list says so when the API does not send it. |
| `SHIPMENTS_WITH_NO_INVOICES_LIST_REPORT_FORMAT` | Shipments With No Invoices list Report Format | shipments-with-no-invoices-list-report-format.xlsx | Shipments + invoices | `myReportLists.json` | REVIEW | Depends on: invoice flag of the job. The list says so when the API does not send it. |
| `SHIPMENTS_WITH_NO_JOB_NUMBER_MAPPED_LIST_REPORT_FORMAT` | Shipments With No Job Number Mapped List Report Format | shipments-with-no-job-number-mapped-list-report-format.xlsx | Shipments | `myReportLists.json` | PASS |  |
| `SHIPMENTS_WITH_NO_PURCHASE_INVOICES_LIST` | Shipments With No Purchase Invoices List | shipments-with-no-purchase-invoices-list.xlsx | Shipments + purchase invoices, charges | `myReportLists.json` | REVIEW | Amounts are the cost charges of the shipment. Shipments without a cost charge have nothing to be invoiced and are left out. Depends on: charges, purchase invoice flag of the job. The list says so when the API does not send it. |
| `SHIPMENTS_WITH_NO_PURCHASE_INVOICES_LIST_REPORT_FORMAT` | Shipments With No Purchase Invoices List Report Format | shipments-with-no-purchase-invoices-list-report-format.xlsx | Shipments + purchase invoices, charges | `myReportLists.json` | REVIEW | Amounts are the cost charges of the shipment. Shipments without a cost charge have nothing to be invoiced and are left out. Depends on: charges, purchase invoice flag of the job. The list says so when the API does not send it. |
| `SHIPMENTS_WITH_NO_SALESPERSON_ENTERED_LIST_REPORT_FORMAT` | Shipments With No Salesperson Entered List Report Format | shipments-with-no-Salesperson-entered-list-report-format.xlsx | Shipments | `myReportLists.json` | PASS |  |
| `SHIPMENT_IS_NOT_LINKED_WITH_JOB_LIST_REPORT_FORMAT` | Shipment Is Not Linked With Job List Report Format | shipment-is-not-linked-with-job-list-report-format.xlsx | Shipments + charges | `myReportLists.json` | PASS |  |
| `SHIPMENT_STATUS_REPORT_LIST_REPORT_FORMAT` | Shipment Status Report List Report Format | shipment-status-report-list-report-format.xlsx | Shipments + containers | `myReportLists.json` | PASS |  |
| `SHIPMENT_WITH_NO_JOB_CS_LIST_REPORT_FORMAT` | Shipment With No Job CS List Report Format | shipment-with-no-job-cs-list-report-format.xlsx | Shipments | `myReportLists.json` | PASS |  |
| `UNCOLLECTED_CARGO_FOR_AGENT_ROUTED_LIST_REPORT_FORMAT` | Uncollected Cargo For Agent Routed List Report Format | uncollected-cargo-for-agent-routed-list-report-format.xlsx | Shipments + delivery order | `myReportLists.json` | REVIEW | Agent routed is a shipment that names a delivery agent. Depends on: delivery order status. The list says so when the API does not send it. |

## Forms with a reference (17)

| Code | Name | Fresa reference | Records | Layout file | Status | Note |
|---|---|---|---|---|---|---|
| `BOOKING_CONFIRMATION_REPORT_FORMAT_1` | Booking Confirmation Report Format-1 | booking-confirmation-report-format-1-booking-confirmation.pdf | Shipment, parties, ports, containers | `forms/BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION.json` | PASS | Same Fresa document as `BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION`. Both entries existed before. |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION` | BOOKING CONFIRMATION REPORT FORMAT 1 BOOKING CONFIRMATION | booking-confirmation-report-format-1-booking-confirmation.pdf | Shipment, parties, ports, containers | `forms/BOOKING_CONFIRMATION_REPORT_FORMAT_1_BOOKING_CONFIRMATION.json` | PASS |  |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_2` | Booking Confirmation Report Format-2 | booking-confirmation-report-format-2-booking-confirmation.pdf | Shipment, parties, ports, containers | `forms/BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION.json` | PASS | Same Fresa document as `BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION`. Both entries existed before. |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION` | BOOKING CONFIRMATION REPORT FORMAT 2 BOOKING CONFIRMATION | booking-confirmation-report-format-2-booking-confirmation.pdf | Shipment, parties, ports, containers | `forms/BOOKING_CONFIRMATION_REPORT_FORMAT_2_BOOKING_CONFIRMATION.json` | PASS |  |
| `CONTAINER_LOAD_PLAN_REPORT_20FORMAT` | CONTAINER LOAD PLAN REPORT 20FORMAT | container-load-plan-report format.pdf | Job, its shipments and containers | `forms/CONTAINER_LOAD_PLAN_REPORT_20FORMAT.json` | PASS |  |
| `CONTAINER_LOAD_PLAN_REPORT_FORMAT` | Container Load Plan Report Format | container-load-plan-report format.pdf | Job, its shipments and containers | `forms/CONTAINER_LOAD_PLAN_REPORT_FORMAT.json` | PASS |  |
| `CONTAINER_OUTTURN_REPORT_FORMAT` | Container Outturn Report Format | container-outturn-report-format.pdf | Job, its shipments and containers | `forms/CONTAINER_OUTTURN_REPORT_FORMAT.json` | REVIEW | Received quantities and clerk stay blank: the API has no such fields. |
| `CONTAINER_UNLOAD_PLAN_REPORT_FORMAT` | Container Unload Plan Report Format | container-unload-plan-report-format.pdf | Job, its shipments and containers | `forms/CONTAINER_UNLOAD_PLAN_REPORT_FORMAT.json` | PASS |  |
| `DAILY_STATUS_REPORT_FORMAT_1` | Daily Status Report Format-1 | daily-status-report-format-1.pdf | One client's shipments, milestones, documents | `forms/DAILY_STATUS_REPORT_FORMAT_1.json` | PASS |  |
| `DAILY_STATUS_REPORT_FORMAT_2` | Daily Status Report Format-2 | daily-status-report-format-2.pdf | One client's shipments, milestones, documents | `forms/DAILY_STATUS_REPORT_FORMAT_2.json` | PASS |  |
| `FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT` | FREIGHT MANIFEST FOR GROUPAGE IMPORTS LCL REPORT 20FORMAT | freight-manifest-for-groupage-imports-lcl-report format.pdf | Job, its shipments and charges | `forms/FREIGHT_MANIFEST_FOR_GROUPAGE_IMPORTS_LCL_REPORT_20FORMAT.json` | PASS |  |
| `JOB_CARD_REPORT_FORMAT` | Job Card Report Format | job-card-report-format.pdf | Job, containers, sale and cost charges | `forms/JOB_CARD_REPORT_FORMAT.json` | PASS |  |
| `LOADING_CONFIRMATION_REPORT_FORMAT` | Loading Confirmation Report Format | loading-confirmation-report-format.pdf | Shipment and its routing legs | `forms/LOADING_CONFIRMATION_REPORT_FORMAT.json` | PASS |  |
| `PRE_ALERT_AIR_REPORT_FORMAT` | Pre Alert Air Report Format | pre-alert-air-report-format.pdf | Shipment or job, parties, containers | `forms/PRE_ALERT_AIR_REPORT_FORMAT.json` | PASS |  |
| `PRE_ALERT_TO_CLIENT_REPORT_FORMAT` | Pre Alert To Client Report Format | pre-alert-to-client-report-format.pdf | Shipment or job, parties, containers | `forms/PRE_ALERT_TO_CLIENT_REPORT_FORMAT.json` | PASS |  |
| `TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_REF` | TERMINAL DEPARTURE REPORT TDR REPORT FORMAT REF | terminal-departure-report-(tdr)-report-format.pdf | Job, its containers | `forms/TERMINAL_DEPARTURE_REPORT_TDR_REPORT_FORMAT_REF.json` | PASS |  |
| `TRANSSHIPMENT_LIST_REPORT_FORMAT` | Transshipment List Report Format | transshipment-list-report-format.pdf | Job, its shipments and ports | `forms/TRANSSHIPMENT_LIST_REPORT_FORMAT.json` | PASS |  |

## No reference (85)

Fixed for all of them: Fresa sample companies, numbers, dates, terms and "INR" are gone; text is selectable; rows are never cut; headings repeat; page numbers are right; captions are no longer struck through by lines.

| Code | Name | Records | Output |
|---|---|---|---|
| `BOOKING_CONFIRMATION_REPORT_FORMAT_10` | Booking Confirmation Report Format-10 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_3` | Booking Confirmation Report Format-3 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_4` | Booking Confirmation Report Format-4 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_5` | Booking Confirmation Report Format-5 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_6` | Booking Confirmation Report Format-6 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_7` | Booking Confirmation Report Format-7 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_8` | Booking Confirmation Report Format-8 | Shipment, parties, ports, containers | One document per shipment |
| `BOOKING_CONFIRMATION_REPORT_FORMAT_9` | Booking Confirmation Report Format-9 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_10` | Daily Status Report Format-10 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_11` | Daily Status Report Format-11 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_12` | Daily Status Report Format-12 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_13` | Daily Status Report Format-13 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_14` | Daily Status Report Format-14 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_15` | Daily Status Report Format-15 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_16` | Daily Status Report Format-16 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_17` | Daily Status Report Format-17 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_18` | Daily Status Report Format-18 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_19` | Daily Status Report Format-19 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_20` | Daily Status Report Format-20 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_21` | Daily Status Report Format-21 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_22` | Daily Status Report Format-22 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_3` | Daily Status Report Format-3 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_4` | Daily Status Report Format-4 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_5` | Daily Status Report Format-5 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_6` | Daily Status Report Format-6 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_7` | Daily Status Report Format-7 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_8` | Daily Status Report Format-8 | Shipment, parties, ports, containers | One document per shipment |
| `DAILY_STATUS_REPORT_FORMAT_9` | Daily Status Report Format-9 | Shipment, parties, ports, containers | One document per shipment |
| `JOB_STATUS_LIST_REPORT_FORMAT_1` | Job Status List Report Format-1 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_10` | Job Status List Report Format-10 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_11` | Job Status List Report Format-11 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_12` | Job Status List Report Format-12 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_13` | Job Status List Report Format-13 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_14` | Job Status List Report Format-14 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_15` | Job Status List Report Format-15 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_16` | Job Status List Report Format-16 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_17` | Job Status List Report Format-17 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_18` | Job Status List Report Format-18 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_19` | Job Status List Report Format-19 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_2` | Job Status List Report Format-2 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_20` | Job Status List Report Format-20 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_3` | Job Status List Report Format-3 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_4` | Job Status List Report Format-4 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_5` | Job Status List Report Format-5 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_6` | Job Status List Report Format-6 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_7` | Job Status List Report Format-7 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_8` | Job Status List Report Format-8 | Jobs | List |
| `JOB_STATUS_LIST_REPORT_FORMAT_9` | Job Status List Report Format-9 | Jobs | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_1` | Pending Shipments List Report Format-1 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_10` | Pending Shipments List Report Format-10 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_11` | Pending Shipments List Report Format-11 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_12` | Pending Shipments List Report Format-12 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_13` | Pending Shipments List Report Format-13 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_14` | Pending Shipments List Report Format-14 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_15` | Pending Shipments List Report Format-15 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_16` | Pending Shipments List Report Format-16 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_17` | Pending Shipments List Report Format-17 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_18` | Pending Shipments List Report Format-18 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_19` | Pending Shipments List Report Format-19 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_2` | Pending Shipments List Report Format-2 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_20` | Pending Shipments List Report Format-20 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_21` | Pending Shipments List Report Format-21 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_22` | Pending Shipments List Report Format-22 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_23` | Pending Shipments List Report Format-23 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_24` | Pending Shipments List Report Format-24 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_25` | Pending Shipments List Report Format-25 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_3` | Pending Shipments List Report Format-3 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_4` | Pending Shipments List Report Format-4 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_5` | Pending Shipments List Report Format-5 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_6` | Pending Shipments List Report Format-6 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_7` | Pending Shipments List Report Format-7 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_8` | Pending Shipments List Report Format-8 | Shipments + delivery order | List |
| `PENDING_SHIPMENTS_LIST_REPORT_FORMAT_9` | Pending Shipments List Report Format-9 | Shipments + delivery order | List |
| `PRE_ALERT_REPORT_FORMAT_1` | Pre Alert Report Format-1 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_10` | Pre Alert Report Format-10 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_11` | Pre Alert Report Format-11 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_12` | Pre Alert Report Format-12 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_2` | Pre Alert Report Format-2 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_3` | Pre Alert Report Format-3 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_4` | Pre Alert Report Format-4 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_5` | Pre Alert Report Format-5 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_6` | Pre Alert Report Format-6 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_7` | Pre Alert Report Format-7 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_8` | Pre Alert Report Format-8 | Shipment, parties, ports, containers | One document per shipment |
| `PRE_ALERT_REPORT_FORMAT_9` | Pre Alert Report Format-9 | Shipment, parties, ports, containers | One document per shipment |

## Known differences from the references

- Later pages repeat the letterhead, the column headings and the footer.
- Charges on the freight manifest print in one weight; the reference mixes bold and regular inside a cell.
- Job Card prints income and expense as one table with a narrow gap.
- Rounded corners are square.
- The KingFisher logo and address replace those of Fresa.

## Evidence

Test records, not real customers: [forms](my-reports-evidence/forms.png), [lists](my-reports-evidence/lists.png), [no reference](my-reports-evidence/no-reference.png).
