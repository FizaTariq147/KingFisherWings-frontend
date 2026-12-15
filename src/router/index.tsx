import { createBrowserRouter, Navigate } from 'react-router-dom'
import { AppShell } from '../components/layout/AppShell'
import ProtectedRoute from '../components/routing/ProtectedRoute'
import { LegacySettingsUsersRedirect } from '../components/routing/SettingsRedirect'
import LoginPage from '../features/auth/pages/LoginPage'
import ForgotPasswordPage from '../features/auth/pages/ForgotPasswordPage'
import ResetPasswordPage from '../features/auth/pages/ResetPasswordPage'
import ChangePasswordPage from '../features/auth/pages/ChangePasswordPage'
import MyProfilePage from '../features/auth/pages/MyProfilePage'
import SessionManagementPage from '../pages/settings/SessionManagementPage'
import SettingsMenuPage from '../pages/settings/SettingsMenuPage'
import LoginSecurityPage from '../pages/settings/LoginSecurityPage'
import TransportRequestsPage from '../features/transport/pages/TransportRequestsPage'
import OperationsReportsHubPage from '../features/operations/pages/OperationsReportsHubPage'
import OperationsReportPage from '../features/operations/pages/OperationsReportPage'
import PublicApiAdminPage from '../features/public-api-admin/pages/PublicApiAdminPage'
import AdminQuoteRequestsPage from '../features/admin-quote-requests/pages/AdminQuoteRequestsPage'
import AdminQuoteRequestDetailPage from '../features/admin-quote-requests/pages/AdminQuoteRequestDetailPage'
import TenantBillingPage from '../features/tenant-platform-billing/pages/TenantBillingPage'
import TenantPlatformInvoiceDetailPage from '../features/tenant-platform-billing/pages/TenantPlatformInvoiceDetailPage'
import TenantPlatformPaymentDetailPage from '../features/tenant-platform-billing/pages/TenantPlatformPaymentDetailPage'
import PublicPayPage from '../features/public-payments/pages/PublicPayPage'
import StaffToolsPage from '../features/tools/pages/StaffToolsPage'
import PortalToolsPage from '../features/tools/pages/PortalToolsPage'
import VendorToolsPage from '../features/tools/pages/VendorToolsPage'
import Forbidden from '../pages/errors/Forbidden'
import NotFound from '../pages/errors/NotFound'
import { DashboardPage } from '../features/auth/dashboard/pages/DashboardPage'
import ReportsMenuPage from '../pages/reports/ReportsMenuPage'
import ReportCatalogPage from '../features/reports/pages/ReportCatalogPage'
import ReportingDashboardPage from '../features/reports/pages/ReportingDashboardPage'
import ReportFormatPage from '../features/reports/pages/ReportFormatPage'
import SpecReviewPage from '../features/reports/pages/SpecReviewPage'

import CustomerServiceMenuPage from '../pages/customers/CustomerServiceMenuPage'
import VendorServiceMenuPage from '../pages/vendors/VendorServiceMenuPage'
import AllShipmentsPage from '../pages/customers/AllShipments'
import EnquirySheetPage from '../pages/customers/EnquirySheetPage'
import PricingDashboardPage from '../pages/customers/PricingDashboardPage'
import SailingSchedulePage from '../pages/customers/SailingSchedulePage'
import AgentEdiPage from '../pages/customers/AgentEdiPage'
import CostingSearchPage from '../pages/customers/CostingSearchPage'
import ShipmentTrackingPage from '../pages/customers/ShipmentTrackingPage'
import  QuotationsMenuPage  from '../pages/quotations/QuotationsMenuPage'
import QuotationListPage from '../features/quotations/pages/QuotationListPage'
import QuotationCreatePage from '../features/quotations/pages/QuotationCreatePage'
import QuotationDetailPage from '../features/quotations/pages/QuotationDetailPage'
import QuotationEditPage from '../features/quotations/pages/QuotationEditPage'
import QuotationReportsPage from '../features/quotations/pages/QuotationReportsPage'
import ServiceCatalogPage from '../features/quotations/pages/ServiceCatalogPage'
import QuotationOnlineQuotePage from '../features/quotations/pages/QuotationOnlineQuotePage'
import FinanceMenuPage from '../pages/finance/FinanceMenuPage'
import AccountsMenuPage from '../pages/accounts/AccountsMenuPage'
import InvoiceListPage from '../features/invoices/pages/InvoiceListPage'
import InvoiceCreatePage from '../features/invoices/pages/InvoiceCreatePage'
import InvoiceDetailPage from '../features/invoices/pages/InvoiceDetailPage'
import InvoiceEditPage from '../features/invoices/pages/InvoiceEditPage'
import InvoiceOverduePage from '../features/invoices/pages/InvoiceOverduePage'
import CreditNoteListPage from '../features/creditNotes/pages/CreditNoteListPage'
import CreditNoteCreatePage from '../features/creditNotes/pages/CreditNoteCreatePage'
import CreditNoteDetailPage from '../features/creditNotes/pages/CreditNoteDetailPage'
import DebitNoteListPage from '../features/debitNotes/pages/DebitNoteListPage'
import DebitNoteCreatePage from '../features/debitNotes/pages/DebitNoteCreatePage'
import DebitNoteDetailPage from '../features/debitNotes/pages/DebitNoteDetailPage'
import ShipmentListPage from '../features/shipments/pages/ShipmentListPage'
import ShipmentCreatePage from '../features/shipments/pages/ShipmentCreatePage'
import ShipmentDetailPage from '../features/shipments/pages/ShipmentDetailPage'
import PurchaseInvoiceListPage from '../features/purchaseInvoices/pages/PurchaseInvoiceListPage'
import PurchaseInvoiceCreatePage from '../features/purchaseInvoices/pages/PurchaseInvoiceCreatePage'
import PurchaseInvoiceEditPage from '../features/purchaseInvoices/pages/PurchaseInvoiceEditPage'
import PurchaseInvoiceDetailPage from '../features/purchaseInvoices/pages/PurchaseInvoiceDetailPage'
import PaymentRequestListPage from '../features/paymentRequests/pages/PaymentRequestListPage'
import PaymentRequestCreatePage from '../features/paymentRequests/pages/PaymentRequestCreatePage'
import PaymentRequestDetailPage from '../features/paymentRequests/pages/PaymentRequestDetailPage'
import PaymentRequestEditPage from '../features/paymentRequests/pages/PaymentRequestEditPage'
import ChartOfAccountListPage from '../features/chartOfAccounts/pages/ChartOfAccountListPage'
import ChartOfAccountCreatePage from '../features/chartOfAccounts/pages/ChartOfAccountCreatePage'
import ChartOfAccountDetailPage from '../features/chartOfAccounts/pages/ChartOfAccountDetailPage'
import ChartOfAccountEditPage from '../features/chartOfAccounts/pages/ChartOfAccountEditPage'
import ChartOfAccountTreePage from '../features/chartOfAccounts/pages/ChartOfAccountTreePage'
import TrialBalancePage from '../features/chartOfAccounts/pages/TrialBalancePage'
import VoucherListPage from '../features/vouchers/pages/VoucherListPage'
import VoucherCreatePage from '../features/vouchers/pages/VoucherCreatePage'
import VoucherDetailPage from '../features/vouchers/pages/VoucherDetailPage'
import VoucherEditPage from '../features/vouchers/pages/VoucherEditPage'
import GlPaymentListPage from '../features/glPayments/pages/GlPaymentListPage'
import GlPaymentCreatePage from '../features/glPayments/pages/GlPaymentCreatePage'
import GlPaymentDetailPage from '../features/glPayments/pages/GlPaymentDetailPage'
import GlPaymentEditPage from '../features/glPayments/pages/GlPaymentEditPage'
import ChequeListPage from '../features/glCheques/pages/ChequeListPage'
import ChequeCreatePage from '../features/glCheques/pages/ChequeCreatePage'
import ChequeDetailPage from '../features/glCheques/pages/ChequeDetailPage'
import ChequeEditPage from '../features/glCheques/pages/ChequeEditPage'
import PdcDueReportPage from '../features/glCheques/pages/PdcDueReportPage'
import BankReconciliationListPage from '../features/glBankReconciliation/pages/BankReconciliationListPage'
import BankReconciliationCreatePage from '../features/glBankReconciliation/pages/BankReconciliationCreatePage'
import BankReconciliationDetailPage from '../features/glBankReconciliation/pages/BankReconciliationDetailPage'
import BankTransferCreatePage from '../features/glBankReconciliation/pages/BankTransferCreatePage'
import FinancialReportsPage from '../features/glFinancialReports/pages/FinancialReportsPage'
import GlMisDashboardPage from '../features/glMisDashboard/pages/GlMisDashboardPage'
import SavedReportListPage from '../features/glSavedReports/pages/SavedReportListPage'
import SavedReportCreatePage from '../features/glSavedReports/pages/SavedReportCreatePage'
import SavedReportDetailPage from '../features/glSavedReports/pages/SavedReportDetailPage'
import SavedReportEditPage from '../features/glSavedReports/pages/SavedReportEditPage'
import ArAgingPage from '../features/arApAging/pages/ArAgingPage'
import ApAgingPage from '../features/arApAging/pages/ApAgingPage'
import ArOpenItemsPage from '../features/arApAging/pages/ArOpenItemsPage'
import ApOpenItemsPage from '../features/arApAging/pages/ApOpenItemsPage'
import ArStatementPage from '../features/arApAging/pages/ArStatementPage'
import ApStatementPage from '../features/arApAging/pages/ApStatementPage'
import {
  OnlineTariffCreatePage,
  OnlineTariffDetailPage,
  OnlineTariffEditPage,
  OnlineTariffListPage,
} from '../pages/quotations/OnlineTariffMasterPage'
import RedirectMastersTariffsToQuotations from '../pages/quotations/RedirectMastersTariffsToQuotations'
import RedirectMastersZipDistancesToQuotations from '../pages/quotations/RedirectMastersZipDistancesToQuotations'
import {
  ZipDistanceCreatePage,
  ZipDistanceDetailPage,
  ZipDistanceEditPage,
  ZipDistanceListPage,
} from '../pages/quotations/ZipDistanceMasterPage'
import JobListPage from '../features/jobs/pages/JobListPage'
import JobCreatePage from '../features/jobs/pages/JobCreatePage'
import JobDetailPage from '../features/jobs/pages/JobDetailPage'
import JobDeepLinkPage from '../features/jobs/pages/JobDeepLinkPage'
import JobEditPage from '../features/jobs/pages/JobEditPage'
import JobBarcodeScanPage from '../features/jobs/pages/JobBarcodeScanPage'
import JobsOnHoldPage from '../features/jobs/pages/JobsOnHoldPage'
import JobsClosedPage from '../features/jobs/pages/JobsClosedPage'
import JobsCancelledPage from '../features/jobs/pages/JobsCancelledPage'
import JobReopenRequestsPage from '../features/jobs/pages/JobReopenRequestsPage'
import AccountsJobsPage from '../features/jobs/pages/AccountsJobsPage'
import StaffAllJobsPage from '../features/jobs/pages/StaffAllJobsPage'
import DepartmentHubPage from '../features/jobs/pages/DepartmentHubPage'
import CustomsClearanceHubPage from '../features/customs-clearance/pages/CustomsClearanceHubPage'
import HsValidatePage from '../features/customs-clearance/pages/HsValidatePage'
import PortalCcJobsPage from '../features/portal-cc/pages/PortalCcJobsPage'
import PortalCcJobDetailPage from '../features/portal-cc/pages/PortalCcJobDetailPage'
import AwbStockListPage from '../features/awbStock/pages/AwbStockListPage'
import AwbStockCreatePage from '../features/awbStock/pages/AwbStockCreatePage'
import AwbStockDetailPage from '../features/awbStock/pages/AwbStockDetailPage'
import AwbStockEditPage from '../features/awbStock/pages/AwbStockEditPage'
import SalesMenuPage from '../pages/sales/SalesMenuPage'
import SalesReportsPage from '../pages/sales/SalesReportsPage'
import ClientRequestListPage from '../pages/sales/ClientRequestListPage'
import RateChargesPage from '../pages/sales/RateChargesPage'
import ShipmentsListSalesPage from '../pages/sales/ShipmentsListSalesPage'
import VisitingCardListPage from '../pages/sales/VisitingCardListPage'
import CrmLeadsPage from '../features/crm/pages/CrmLeadsPage'
import CrmLeadCreatePage from '../features/crm/pages/CrmLeadCreatePage'
import CrmLeadDetailPage from '../features/crm/pages/CrmLeadDetailPage'
import CrmCallLogsPage from '../features/crm/pages/CrmCallLogsPage'
import CrmFollowUpsPage from '../features/crm/pages/CrmFollowUpsPage'
import CrmEnquiriesPage from '../features/crm/pages/CrmEnquiriesPage'
import CrmEnquiryCreatePage from '../features/crm/pages/CrmEnquiryCreatePage'
import CrmEnquiryDetailPage from '../features/crm/pages/CrmEnquiryDetailPage'
import CrmDashboardPage from '../features/crm/pages/CrmDashboardPage'
import CrmBudgetsPage from '../features/crm/pages/CrmBudgetsPage'
import CrmEmailMarketingPage from '../features/crm/pages/CrmEmailMarketingPage'
import HrMenuPage from '../pages/hr/HrMenuPage'
import EmployeesListPage from '../pages/hr/EmployeesListPage'
import EmployeeProfile from '../pages/hr/EmployeeProfile'
import EmployeeFormPage from '../features/hr/pages/EmployeeFormPage'
import LeaveRequestPage from '../pages/hr/LeaveRequestPage'
import LeaveCalendar from '../pages/hr/LeaveCalendar'
import PayRollPage from '../pages/hr/PayRollPage'
import SalaryLedgerPage from '../pages/hr/SalaryLedgerPage'
import HrReportsPage from '../pages/hr/HrReportsPage'
import LoansPage from '../pages/hr/LoansPage'
import TimesheetsPage from '../pages/hr/TimesheetsPage'
import EvaluationsPage from '../pages/hr/EvaluationsPage'
import LettersPage from '../pages/hr/LettersPage'
import LeavePoliciesPage from '../pages/hr/LeavePoliciesPage'
import NvoccMenuPage from '../pages/nvocc/NvoccMenuPage'
import NvoccReportsPage from '../pages/nvocc/NvoccReportsPage'
import AllJobsPage from '../pages/nvocc/AllJobsPage'
import BookingListPage from '../pages/nvocc/BookingListPage'
import EnquiryListPage from '../pages/nvocc/EnquiryListPage'
import LoadListPage from '../pages/nvocc/LoadListPage'
import VesselVoyageMasterPage from '../pages/nvocc/VesselVoyageMasterPage'
import TariffListPage from '../pages/nvocc/TariffListPage'
import NvoccTariffDetailPage from '@/features/nvocc/pages/NvoccTariffDetailPage'
import NvoccTariffCreatePage from '@/features/nvocc/pages/NvoccTariffCreatePage'
import NvoccVoyageDetailPage from '@/features/nvocc/pages/NvoccVoyageDetailPage'
import NvoccVoyageCreatePage from '@/features/nvocc/pages/NvoccVoyageCreatePage'
import NvoccEnquiryDetailPage from '@/features/nvocc/pages/NvoccEnquiryDetailPage'
import NvoccEnquiryCreatePage from '@/features/nvocc/pages/NvoccEnquiryCreatePage'
import NvoccBookingDetailPage from '@/features/nvocc/pages/NvoccBookingDetailPage'
import NvoccBookingCreatePage from '@/features/nvocc/pages/NvoccBookingCreatePage'
import ManagementMenuPage from '../pages/management/ManagementMenuPage'
import AllJobMisPage from '../pages/management/AllJobsMisPage'
import ComplaintsPage from '../pages/management/ComplaintsPage'
import DataBackupExportPage from '../pages/management/DataBackupExportPage'
import ManagementDashboardPage from '../pages/management/ManagementDashboardPage'
import ManagementDashboardReportsPage from '../pages/management/ManagementDashboardReportsPage'
import UserAccessPage from '../pages/management/UserAccessPage'
import UserWisePerformancePage from '../pages/management/UserWisePerformancePage'
import ManagementReportsMisPage from '../pages/management/ManagementReportsMisPage'
import DocumentationMenuPage from '../pages/documentation/DocumentationMenuPage'
import DocumentationReportsPage from '../pages/documentation/DocumentationReportsPage'
import BoeDashboardPage from '../pages/documentation/BoeDashboardPage'
import BayanEdiJobListPage from '../pages/documentation/BayanEdiJobListPage'
import BayanEdiShipmentHouseListPage from '../pages/documentation/BayanEdiShipmentHouseListPage'
import BulkCostEntryPage from '../pages/documentation/BulkCostEntryPage'
import CcnFwbFhlEdiJobListPage from '../pages/documentation/CcnFwbFhlEdiJobListPage'
import CgmEdiVesselListPage from '../pages/documentation/CgmEdiVesselListPage'
import AirCargoTrackingPage from '../pages/documentation/AirCargoTrackingPage'
import ChargeTemplateListPage from '../pages/documentation/ChargeTemplateListPage'
import ContainerNoUploadPage from '../pages/documentation/ContainerNoUploadPage'
import ContainerTransportUploadPage from '../pages/documentation/ContainerTransportUploadPage'
import DpworldTrackingUploadPage from '../pages/documentation/DpworldTrackingUploadPage'
import DubaiEqoEdiPage from '../pages/documentation/DubaiEqoEdiPage'
import IalEdiJobListPage from '../pages/documentation/IalEdiJobListPage'
import JobDownloadPage from '../pages/documentation/JobDownloadPage'
import OmanEqoEdiPage from '../pages/documentation/OmanEqoEdiPage'
import TruckPositionUploadPage from '../pages/documentation/TruckPositionUploadPage'
import UpdateDoClosedJobPage from '../pages/documentation/UpdateDoClosedJobPage'
import UpdateShipmentBlClosedJobPage from '../pages/documentation/UpdateShipmentBlClosedJobPage'
import UaeMpciMonitorPage from '../pages/documentation/UaeMpciMonitorPage'
import MastersMenuPage from '../pages/masters/MastersMenuPage'
import MasterResourceListPage from '../features/masters/pages/MasterResourceListPage'
import MasterResourceFormPage from '../features/masters/pages/MasterResourceFormPage'
import MasterResourceDetailPage from '../features/masters/pages/MasterResourceDetailPage'
import WarehouseMenuPage from '../pages/warehouse/WarehouseMenuPage'
import WmsSettingsPage from '../features/wms/pages/WmsSettingsPage'
import WmsItemsListPage from '../features/wms/pages/WmsItemsListPage'
import WmsItemFormPage from '../features/wms/pages/WmsItemFormPage'
import WmsItemDetailPage from '../features/wms/pages/WmsItemDetailPage'
import WmsAsnListPage from '../features/wms/pages/WmsAsnListPage'
import WmsAsnCreatePage from '../features/wms/pages/WmsAsnCreatePage'
import WmsAsnDetailPage from '../features/wms/pages/WmsAsnDetailPage'
import WmsOpsBoardPage from '../features/wms/pages/WmsOpsBoardPage'
import WmsGrnListPage from '../features/wms/pages/WmsGrnListPage'
import WmsGrnCreatePage from '../features/wms/pages/WmsGrnCreatePage'
import WmsGrnDetailPage from '../features/wms/pages/WmsGrnDetailPage'
import WmsGdoListPage from '../features/wms/pages/WmsGdoListPage'
import WmsGdoCreatePage from '../features/wms/pages/WmsGdoCreatePage'
import WmsGdoDetailPage from '../features/wms/pages/WmsGdoDetailPage'
import WmsStockPage from '../features/wms/pages/WmsStockPage'
import WmsStoragePage from '../features/wms/pages/WmsStoragePage'

import { SuperAdminProtectedRoute } from '../features/superadmin/components/SuperAdminProtectedRoute/SuperAdminProtectedRoute'
import SuperAdminLoginPage from '../features/superadmin/pages/SuperAdminLoginPage'
import SuperAdminDashboardPage from '../features/superadmin/pages/SuperAdminDashboardPage'
import PlatformBillingHubPage from '../features/platform-billing/pages/PlatformBillingHubPage'
import PlatformBillingPlansPage from '../features/platform-billing/pages/PlatformBillingPlansPage'
import PlatformBillingInvoicesPage from '../features/platform-billing/pages/PlatformBillingInvoicesPage'
import PlatformBillingInvoiceDetailPage from '../features/platform-billing/pages/PlatformBillingInvoiceDetailPage'
import PlatformBillingPaymentsPage from '../features/platform-billing/pages/PlatformBillingPaymentsPage'
import PlatformBillingPaymentDetailPage from '../features/platform-billing/pages/PlatformBillingPaymentDetailPage'
import PlatformBillingWebhooksPage from '../features/platform-billing/pages/PlatformBillingWebhooksPage'
import TechLogsPage from '../features/tech-logs/pages/TechLogsPage'
import TechIssueDetailPage from '../features/tech-logs/pages/TechIssueDetailPage'
import StripeSettingsPage from '../features/online-payments/pages/StripeSettingsPage'
import OnlinePaymentsPage from '../features/online-payments/pages/OnlinePaymentsPage'
import OnlinePaymentDetailPage from '../features/online-payments/pages/OnlinePaymentDetailPage'
import OnlinePaymentsHistoryPage from '../features/online-payments/pages/OnlinePaymentsHistoryPage'
import { PortalShell } from '../features/portal-auth/layout/PortalShell'
import { PortalProtectedRoute } from '../features/portal-auth/components/PortalProtectedRoute'
import PortalLoginPage from '../features/portal-auth/pages/PortalLoginPage'
import PortalChangePasswordPage from '../features/portal-auth/pages/PortalChangePasswordPage'
import PortalHomePage from '../features/portal-auth/pages/PortalHomePage'
import PortalAlertsPage from '../features/portal-auth/pages/PortalAlertsPage'
import PortalAccountPage from '../features/portal-auth/pages/PortalAccountPage'
import PortalBookPage from '../features/portal-quotations/pages/PortalBookPage'
import PortalVerificationPage from '../features/party-verification/pages/PortalVerificationPage'
import VendorVerificationPage from '../features/party-verification/pages/VendorVerificationPage'
import PortalQuotesPage from '../features/portal-quotations/pages/PortalQuotesPage'
import PortalQuoteDetailPage from '../features/portal-quotations/pages/PortalQuoteDetailPage'
import PortalTrackPage from '../features/portal-shipments/pages/PortalTrackPage'
import PortalShipmentsPage from '../features/portal-shipments/pages/PortalShipmentsPage'
import PortalShipmentDetailPage from '../features/portal-shipments/pages/PortalShipmentDetailPage'
import PortalDocumentsPage from '../features/portal-documents/pages/PortalDocumentsPage'
import PortalInvoicesPage from '../features/portal-invoices/pages/PortalInvoicesPage'
import PortalInvoiceDetailPage from '../features/portal-invoices/pages/PortalInvoiceDetailPage'
import PortalCreditNotesPage from '../features/portal-credit-notes/pages/PortalCreditNotesPage'
import PortalCreditNoteDetailPage from '../features/portal-credit-notes/pages/PortalCreditNoteDetailPage'
import PortalPaymentsPage from '../features/portal-payments/pages/PortalPaymentsPage'
import PortalCreditPage from '../features/portal-credit/pages/PortalCreditPage'
import PortalCreditRequestsPage from '../features/portal-credit-requests/pages/PortalCreditRequestsPage'
import PortalMessagesPage from '../features/portal-messages/pages/PortalMessagesPage'
import PortalDisputesPage from '../features/portal-disputes/pages/PortalDisputesPage'
import PortalAdminInboxPage from '../features/portal-admin-inbox/pages/PortalAdminInboxPage'
import PortalUsersAdminPage from '../features/portal-admin/pages/PortalUsersAdminPage'
import VendorAdminDisputesPage from '../features/vendor-admin-disputes/pages/VendorAdminDisputesPage'
import VendorUsersAdminPage from '../features/vendor-users-admin/pages/VendorUsersAdminPage'
import { VendorShell } from '../features/vendor-auth/layout/VendorShell'
import { VendorProtectedRoute } from '../features/vendor-auth/components/VendorProtectedRoute'
import VendorLoginPage from '../features/vendor-auth/pages/VendorLoginPage'
import VendorChangePasswordPage from '../features/vendor-auth/pages/VendorChangePasswordPage'
import VendorHomePage from '../features/vendor-auth/pages/VendorHomePage'
import VendorAccountPage from '../features/vendor-auth/pages/VendorAccountPage'
import VendorInvoicesPage from '../features/vendor-invoices/pages/VendorInvoicesPage'
import VendorInvoiceDetailPage from '../features/vendor-invoices/pages/VendorInvoiceDetailPage'
import VendorJobsPage from '../features/vendor-job-offers/pages/VendorJobsPage'
import VendorJobDetailPage from '../features/vendor-job-offers/pages/VendorJobDetailPage'
import VendorPaymentsPage from '../features/vendor-payments/pages/VendorPaymentsPage'
import VendorAdvancesPage from '../features/vendor-payments/pages/VendorAdvancesPage'
import VendorCreditNotesPage from '../features/vendor-credit-notes/pages/VendorCreditNotesPage'
import VendorCreditPage from '../features/vendor-credit/pages/VendorCreditPage'
import VendorSchedulePage from '../features/vendor-schedule/pages/VendorSchedulePage'
import VendorPaymentRequestsPage from '../features/vendor-payment-requests/pages/VendorPaymentRequestsPage'
import VendorPaymentRequestDetailPage from '../features/vendor-payment-requests/pages/VendorPaymentRequestDetailPage'
import VendorDisputesPage from '../features/vendor-disputes/pages/VendorDisputesPage'
import VendorAlertsPage from '../features/vendor-notifications/pages/VendorAlertsPage'
import VendorTdsPage from '../features/vendor-tds/pages/VendorTdsPage'
import PublicTrackPage from '../features/public-track/pages/PublicTrackPage'
import PublicTrackWidgetPage from '../features/public-track/pages/PublicTrackWidgetPage'
import NotificationsPage from '../features/notifications/pages/NotificationsPage'
import TenantListPage from '../features/tenants/pages/TenantListPage'
import TenantCreatePage from '../features/tenants/pages/TenantCreatePage'
import TenantEditPage from '../features/tenants/pages/TenantEditPage'
import TenantDetailPage from '../features/tenants/pages/TenantDetailPage'
import CompanyListPage from '../features/companies/pages/CompanyListPage'
import CompanyCreatePage from '../features/companies/pages/CompanyCreatePage'
import CompanyEditPage from '../features/companies/pages/CompanyEditPage'
import CompanyDetailPage from '../features/companies/pages/CompanyDetailPage'
import UserListPage from '../features/users/pages/UserListPage'
import UserCreatePage from '../features/users/pages/UserCreatePage'
import UserDetailPage from '../features/users/pages/UserDetailPage'
import UserEditPage from '../features/users/pages/UserEditPage'
import PartyListPage from '../features/parties/pages/PartyListPage'
import PartyCreatePage from '../features/parties/pages/PartyCreatePage'
import PartyDetailPage from '../features/parties/pages/PartyDetailPage'
import PartyEditPage from '../features/parties/pages/PartyEditPage'
import PartyTransactionSummaryPage from '../features/parties/pages/PartyTransactionSummaryPage'
import OrganizationShell from '../features/organization/pages/OrganizationShell'
import OrganizationProfilePage from '../features/organization/pages/OrganizationProfilePage'
import BankAccountsPage from '../features/organization/pages/BankAccountsPage'
import NumberFormatsPage from '../features/organization/pages/NumberFormatsPage'
import JobDateSettingsPage from '../features/organization/pages/JobDateSettingsPage'
import CostingSettingsPage from '../features/organization/pages/CostingSettingsPage'
import { TENANT_USER_MANAGER_ROLE_SLUGS } from '../features/users/constants/userPermissions'
function Placeholder({ title }: { title: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-64 gap-2">
      <p className="text-base font-semibold text-[var(--color-neutral-700)]">{title}</p>
      <p className="text-sm text-[var(--color-neutral-400)]">Coming soon</p>
    </div>
  )
}

export const router = createBrowserRouter([

  { path: '/', element: <Navigate to="/login" replace /> },
  { path: '/login', element: <LoginPage /> },
  /** Staff / User sign-in (Company Admin stays on /login). */
  { path: '/staff/login', element: <LoginPage /> },
  { path: '/login/staff', element: <Navigate to="/staff/login" replace /> },
  { path: '/accept-invite', element: <LoginPage /> },
  /** Staff invite emails may use /login/accept-invite?token=… */
  { path: '/login/accept-invite', element: <LoginPage /> },
  { path: '/forgot-password', element: <ForgotPasswordPage /> },
  { path: '/reset-password', element: <ResetPasswordPage /> },
  { path: '/403', element: <Forbidden /> },

  { path: '/superadmin/login', element: <SuperAdminLoginPage /> },
  {
    path: '/superadmin',
    element: <SuperAdminProtectedRoute />,
    children: [
      {
        element: <AppShell title="KingFisher Tech Gold — Platform Admin" />,
        children: [
          { index: true, element: <Navigate to="/superadmin/dashboard" replace /> },
          { path: 'dashboard', element: <SuperAdminDashboardPage /> },
          { path: 'tenants', element: <TenantListPage /> },
          { path: 'tenants/new', element: <TenantCreatePage /> },
          { path: 'tenants/:id', element: <TenantDetailPage /> },
          { path: 'tenants/:id/edit', element: <TenantEditPage /> },
          { path: 'companies', element: <CompanyListPage /> },
          { path: 'companies/new', element: <CompanyCreatePage /> },
          { path: 'companies/:id', element: <CompanyDetailPage /> },
          { path: 'companies/:id/edit', element: <CompanyEditPage /> },
          { path: 'billing', element: <PlatformBillingHubPage /> },
          { path: 'billing/plans', element: <PlatformBillingPlansPage /> },
          { path: 'billing/invoices', element: <PlatformBillingInvoicesPage /> },
          { path: 'billing/invoices/:id', element: <PlatformBillingInvoiceDetailPage /> },
          { path: 'billing/payments', element: <PlatformBillingPaymentsPage /> },
          { path: 'billing/payments/:id', element: <PlatformBillingPaymentDetailPage /> },
          { path: 'billing/webhooks', element: <PlatformBillingWebhooksPage /> },
          { path: 'tech-logs', element: <TechLogsPage /> },
          { path: 'tech-logs/issues/:id', element: <TechIssueDetailPage /> },
          // Super Admin cannot access tenant user management — Tenant Admin owns that in ERP.
        ],
      },
    ],
  },

  { path: '/portal/login', element: <PortalLoginPage /> },
  { path: '/portal/accept-invite', element: <PortalLoginPage /> },
  /**
   * Customer portal invitation emails use:
   *   /login/portal/accept-invite?token=<INVITATION_TOKEN>
   */
  { path: '/login/portal/accept-invite', element: <PortalLoginPage /> },
  { path: '/login/portal', element: <Navigate to="/portal/login" replace /> },
  { path: '/track', element: <PublicTrackPage /> },
  { path: '/track/widget', element: <PublicTrackWidgetPage /> },
  { path: '/pay/:token', element: <PublicPayPage /> },
  {
    path: '/portal',
    element: <PortalProtectedRoute />,
    children: [
      { path: 'change-password', element: <PortalChangePasswordPage /> },
      {
        element: <PortalShell />,
        children: [
          { index: true, element: <PortalHomePage /> },
          { path: 'verification', element: <PortalVerificationPage /> },
          { path: 'book', element: <PortalBookPage /> },
          { path: 'track', element: <PortalTrackPage /> },
          { path: 'shipments', element: <PortalShipmentsPage /> },
          { path: 'shipments/:id', element: <PortalShipmentDetailPage /> },
          { path: 'cc-jobs', element: <PortalCcJobsPage /> },
          { path: 'cc-jobs/:id', element: <PortalCcJobDetailPage /> },
          {
            path: 'quotes',
            children: [
              { index: true, element: <PortalQuotesPage /> },
              { path: ':id/edit', element: <PortalBookPage /> },
              { path: ':id', element: <PortalQuoteDetailPage /> },
            ],
          },
          /* BE notification link_path may use /portal/quotations/:id */
          {
            path: 'quotations',
            children: [
              { index: true, element: <Navigate to="/portal/quotes" replace /> },
              { path: ':id/edit', element: <PortalBookPage /> },
              { path: ':id', element: <PortalQuoteDetailPage /> },
            ],
          },
          { path: 'invoices', element: <PortalInvoicesPage /> },
          { path: 'invoices/:id', element: <PortalInvoiceDetailPage /> },
          { path: 'credit-notes', element: <PortalCreditNotesPage /> },
          { path: 'credit-notes/:id', element: <PortalCreditNoteDetailPage /> },
          { path: 'debit-notes', element: <PortalCreditNotesPage /> },
          { path: 'debit-notes/:id', element: <PortalCreditNoteDetailPage /> },
          { path: 'payments', element: <PortalPaymentsPage /> },
          { path: 'credit', element: <PortalCreditPage /> },
          { path: 'credit-requests', element: <PortalCreditRequestsPage /> },
          { path: 'documents', element: <PortalDocumentsPage /> },
          { path: 'messages', element: <PortalMessagesPage /> },
          { path: 'disputes', element: <PortalDisputesPage /> },
          { path: 'alerts', element: <PortalAlertsPage /> },
          { path: 'account', element: <PortalAccountPage /> },
          { path: 'tools', element: <PortalToolsPage /> },
        ],
      },
    ],
  },

  { path: '/vendor/login', element: <VendorLoginPage /> },
  { path: '/vendor/accept-invite', element: <VendorLoginPage /> },
  /** Vendor invite emails may use /login/vendor/accept-invite?token=… */
  { path: '/login/vendor/accept-invite', element: <VendorLoginPage /> },
  { path: '/login/vendor', element: <Navigate to="/vendor/login" replace /> },
  {
    path: '/vendor',
    element: <VendorProtectedRoute />,
    children: [
      { path: 'change-password', element: <VendorChangePasswordPage /> },
      {
        element: <VendorShell />,
        children: [
          { index: true, element: <VendorHomePage /> },
          { path: 'verification', element: <VendorVerificationPage /> },
          { path: 'jobs', element: <VendorJobsPage /> },
          { path: 'jobs/:id', element: <VendorJobDetailPage /> },
          /* BE notification link_path may use /vendor/job-offers/:id */
          { path: 'job-offers', element: <Navigate to="/vendor/jobs" replace /> },
          { path: 'job-offers/:id', element: <VendorJobDetailPage /> },
          { path: 'invoices', element: <VendorInvoicesPage /> },
          { path: 'invoices/:id', element: <VendorInvoiceDetailPage /> },
          { path: 'payments', element: <VendorPaymentsPage /> },
          { path: 'advances', element: <VendorAdvancesPage /> },
          { path: 'credit-notes', element: <VendorCreditNotesPage /> },
          { path: 'schedule', element: <VendorSchedulePage /> },
          { path: 'credit', element: <VendorCreditPage /> },
          { path: 'payment-requests', element: <VendorPaymentRequestsPage /> },
          { path: 'payment-requests/:id', element: <VendorPaymentRequestDetailPage /> },
          { path: 'disputes', element: <VendorDisputesPage /> },
          { path: 'alerts', element: <VendorAlertsPage /> },
          { path: 'tds', element: <VendorTdsPage /> },
          { path: 'account', element: <VendorAccountPage /> },
          { path: 'tools', element: <VendorToolsPage /> },
        ],
      },
    ],
  },

  // Outside ProtectedRoute must-change redirect so a successful Set password can
  // navigate to /dashboard without bouncing back when /auth/me is still stale.
  { path: '/change-password', element: <ChangePasswordPage /> },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <AppShell title="KingFisher Tech Gold" />,
        children: [
          { path: '/dashboard', element: <DashboardPage /> },
          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_customers']}
                requireEnabledModule="support"
              />
            ),
            children: [
              { path: '/customers', element: <CustomerServiceMenuPage /> },
              { path: '/customers/:id', element: <Placeholder title="Customer Profile" /> },
              { path: '/customer-service/shipments', element: <AllShipmentsPage /> },
              { path: '/customer-service/shipments/new', element: <ShipmentCreatePage /> },
              { path: '/customer-service/shipments/:id', element: <ShipmentDetailPage /> },
              { path: '/customer-service/enquiry-sheet', element: <EnquirySheetPage /> },
              { path: '/customer-service/pricing-dashboard', element: <PricingDashboardPage /> },
              { path: '/customer-service/sailing-schedule', element: <SailingSchedulePage /> },
              { path: '/customer-service/agent-edi', element: <AgentEdiPage /> },
              { path: '/customer-service/costing-search', element: <CostingSearchPage /> },
              { path: '/customer-service/tracking', element: <ShipmentTrackingPage /> },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requireAnyPermission={['menu_vendors', 'menu_finance']}
                requireEnabledModuleAny={['vendor', 'masters']}
              />
            ),
            children: [{ path: '/vendors', element: <VendorServiceMenuPage /> }],
          },
          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_customers']}
                requireEnabledModuleAny={['parties', 'support']}
              />
            ),
            children: [
              { path: '/parties', element: <PartyListPage /> },
              { path: '/parties/new', element: <PartyCreatePage /> },
              { path: '/parties/:id', element: <PartyDetailPage /> },
              { path: '/parties/:id/edit', element: <PartyEditPage /> },
              { path: '/parties/:id/transaction-summary', element: <PartyTransactionSummaryPage /> },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requireAnyRole={[...TENANT_USER_MANAGER_ROLE_SLUGS]}
              />
            ),
            children: [
              {
                path: '/organization',
                element: <OrganizationShell />,
                children: [
                  { index: true, element: <OrganizationProfilePage /> },
                  { path: 'bank-accounts', element: <BankAccountsPage /> },
                  { path: 'number-formats', element: <NumberFormatsPage /> },
                  { path: 'job-date', element: <JobDateSettingsPage /> },
                  { path: 'costing', element: <CostingSettingsPage /> },
                ],
              },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requireAnyPermission={[
                  'menu_jobs_air_export',
                  'menu_jobs_sea_export',
                  'menu_jobs_sea_import',
                  // Transport handoff assignees open linked air/sea/road jobs without ops menu grants.
                  'jobs.transport.handoff',
                  'transport.handoff',
                ]}
                requireEnabledModuleAny={['operations', 'transport']}
              />
            ),
            children: [
              { path: '/departments/:deptKey', element: <DepartmentHubPage /> },
              { path: '/jobs/new', element: <JobCreatePage /> },
              { path: '/jobs/all', element: <StaffAllJobsPage /> },
              { path: '/jobs/on-hold', element: <JobsOnHoldPage /> },
              { path: '/jobs/closed', element: <JobsClosedPage /> },
              { path: '/jobs/cancelled', element: <JobsCancelledPage /> },
              {
                element: (
                  <ProtectedRoute requireAnyRole={[...TENANT_USER_MANAGER_ROLE_SLUGS]} />
                ),
                children: [
                  { path: '/jobs/reopen-requests', element: <JobReopenRequestsPage /> },
                ],
              },
              { path: '/jobs/barcode-scan', element: <JobBarcodeScanPage /> },
              { path: '/jobs/air-export', element: <JobListPage /> },
              { path: '/jobs/air-export/new', element: <JobCreatePage /> },
              { path: '/jobs/air-export/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/air-export/:id', element: <JobDetailPage /> },
              { path: '/jobs/air-import', element: <JobListPage /> },
              { path: '/jobs/air-import/new', element: <JobCreatePage /> },
              { path: '/jobs/air-import/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/air-import/:id', element: <JobDetailPage /> },
              { path: '/jobs/sea-export', element: <JobListPage /> },
              { path: '/jobs/sea-export/new', element: <JobCreatePage /> },
              { path: '/jobs/sea-export/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/sea-export/:id', element: <JobDetailPage /> },
              { path: '/jobs/sea-import', element: <JobListPage /> },
              { path: '/jobs/sea-import/new', element: <JobCreatePage /> },
              { path: '/jobs/sea-import/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/sea-import/:id', element: <JobDetailPage /> },
              { path: '/jobs/consolidation', element: <JobListPage /> },
              { path: '/jobs/consolidation/new', element: <JobCreatePage /> },
              { path: '/jobs/consolidation/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/consolidation/:id', element: <JobDetailPage /> },
              { path: '/jobs/customs-clearance', element: <JobListPage /> },
              { path: '/jobs/customs-clearance/new', element: <JobCreatePage /> },
              { path: '/jobs/customs-clearance/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/customs-clearance/:id', element: <JobDetailPage /> },
              { path: '/jobs/road-freight', element: <JobListPage /> },
              { path: '/jobs/road-freight/new', element: <JobCreatePage /> },
              { path: '/jobs/road-freight/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/road-freight/:id', element: <JobDetailPage /> },
              { path: '/jobs/courier', element: <JobListPage /> },
              { path: '/jobs/courier/new', element: <JobCreatePage /> },
              { path: '/jobs/courier/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/courier/:id', element: <JobDetailPage /> },
              { path: '/jobs/door-to-door-air', element: <JobListPage /> },
              { path: '/jobs/door-to-door-air/new', element: <JobCreatePage /> },
              { path: '/jobs/door-to-door-air/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/door-to-door-air/:id', element: <JobDetailPage /> },
              { path: '/jobs/door-to-door-sea', element: <JobListPage /> },
              { path: '/jobs/door-to-door-sea/new', element: <JobCreatePage /> },
              { path: '/jobs/door-to-door-sea/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/door-to-door-sea/:id', element: <JobDetailPage /> },
              { path: '/jobs/service-job', element: <JobListPage /> },
              { path: '/jobs/service-job/new', element: <JobCreatePage /> },
              { path: '/jobs/service-job/:id/edit', element: <JobEditPage /> },
              { path: '/jobs/service-job/:id', element: <JobDetailPage /> },
              /* BE / notifications often use bare /jobs/:id — resolve segment then redirect */
              { path: '/jobs/:id', element: <JobDeepLinkPage /> },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requireAnyPermission={[
                  'menu_jobs_air_export',
                  'menu_jobs_sea_export',
                  'menu_jobs_sea_import',
                  'menu_documentation',
                ]}
              />
            ),
            children: [
              { path: '/customs-clearance', element: <CustomsClearanceHubPage /> },
              { path: '/customs-clearance/hs-validate', element: <HsValidatePage /> },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_documentation']}
                requireEnabledModule="documentation"
              />
            ),
            children: [
              { path: '/documentation', element: <DocumentationMenuPage /> },
              { path: '/documentation/boe-dashboard', element: <BoeDashboardPage /> },
              { path: '/documentation/bayan-edi-job-list', element: <BayanEdiJobListPage /> },
              { path: '/documentation/bayan-edi-shipment-house-list', element: <BayanEdiShipmentHouseListPage /> },
              { path: '/documentation/bulk-cost-entry', element: <BulkCostEntryPage /> },
              { path: '/documentation/ccn-fwb-fhl-edi-job-list', element: <CcnFwbFhlEdiJobListPage /> },
              { path: '/documentation/cgm-edi-vessel-list', element: <CgmEdiVesselListPage /> },
              { path: '/documentation/cargo-tracking-air', element: <AirCargoTrackingPage /> },
              { path: '/documentation/charge-template-list', element: <ChargeTemplateListPage /> },
              { path: '/documentation/container-no-upload', element: <ContainerNoUploadPage /> },
              { path: '/documentation/container-transport-upload', element: <ContainerTransportUploadPage /> },
              { path: '/documentation/dpword-tracking-file-upload', element: <DpworldTrackingUploadPage /> },
              { path: '/documentation/dubai-eqo-edi', element: <DubaiEqoEdiPage /> },
              { path: '/documentation/ial-edi-job-list', element: <IalEdiJobListPage /> },
              { path: '/documentation/job-download', element: <JobDownloadPage /> },
              { path: '/documentation/oman-eqo-edi', element: <OmanEqoEdiPage /> },
              { path: '/documentation/truck-position-upload', element: <TruckPositionUploadPage /> },
              { path: '/documentation/uae-mpci-monitor', element: <UaeMpciMonitorPage /> },
              { path: '/documentation/update-do-closed-job', element: <UpdateDoClosedJobPage /> },
              { path: '/documentation/update-shipment-bl-closed-job', element: <UpdateShipmentBlClosedJobPage /> },
              { path: '/documentation/reports', element: <DocumentationReportsPage /> },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_quotations']}
                requireEnabledModule="sales"
              />
            ),
            children: [
              { path: '/quotations', element: <QuotationsMenuPage /> },
              { path: '/quotations/all', element: <QuotationListPage /> },
              { path: '/quotations/new', element: <QuotationCreatePage /> },
              { path: '/quotations/online-quote', element: <QuotationOnlineQuotePage /> },
              { path: '/quotations/reports', element: <QuotationReportsPage /> },
              { path: '/quotations/service-catalog', element: <ServiceCatalogPage /> },
              { path: '/quotations/tariff-master', element: <OnlineTariffListPage /> },
              { path: '/quotations/tariff-master/new', element: <OnlineTariffCreatePage /> },
              { path: '/quotations/tariff-master/:id/edit', element: <OnlineTariffEditPage /> },
              { path: '/quotations/tariff-master/:id', element: <OnlineTariffDetailPage /> },
              { path: '/quotations/zip-distance-master', element: <ZipDistanceListPage /> },
              { path: '/quotations/zip-distance-master/new', element: <ZipDistanceCreatePage /> },
              { path: '/quotations/zip-distance-master/:id/edit', element: <ZipDistanceEditPage /> },
              { path: '/quotations/zip-distance-master/:id', element: <ZipDistanceDetailPage /> },
              { path: '/quotations/:id/edit', element: <QuotationEditPage /> },
              { path: '/quotations/:id', element: <QuotationDetailPage /> },
            ],
          },

          {
            element: (
              <ProtectedRoute
                requireAnyRole={[...TENANT_USER_MANAGER_ROLE_SLUGS]}
              />
            ),
            children: [
              { path: '/masters', element: <MastersMenuPage /> },
              { path: '/masters/awb-stock-master', element: <AwbStockListPage /> },
              { path: '/masters/awb-stock-master/new', element: <AwbStockCreatePage /> },
              { path: '/masters/awb-stock-master/:id/edit', element: <AwbStockEditPage /> },
              { path: '/masters/awb-stock-master/:id', element: <AwbStockDetailPage /> },
              { path: '/masters/tariffs/new', element: <RedirectMastersTariffsToQuotations /> },
              { path: '/masters/tariffs/:id/edit', element: <RedirectMastersTariffsToQuotations /> },
              { path: '/masters/tariffs/:id', element: <RedirectMastersTariffsToQuotations /> },
              { path: '/masters/tariffs', element: <RedirectMastersTariffsToQuotations /> },
              { path: '/masters/zip-distances/new', element: <RedirectMastersZipDistancesToQuotations /> },
              { path: '/masters/zip-distances/:id/edit', element: <RedirectMastersZipDistancesToQuotations /> },
              { path: '/masters/zip-distances/:id', element: <RedirectMastersZipDistancesToQuotations /> },
              { path: '/masters/zip-distances', element: <RedirectMastersZipDistancesToQuotations /> },
              { path: '/masters/:resourceKey', element: <MasterResourceListPage /> },
              { path: '/masters/:resourceKey/new', element: <MasterResourceFormPage /> },
              { path: '/masters/:resourceKey/:id', element: <MasterResourceDetailPage /> },
              { path: '/masters/:resourceKey/:id/edit', element: <MasterResourceFormPage /> },
            ],
          },

          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_management']}
                requireEnabledModule="admin"
              />
            ),
            children: [
              { path: '/management', element: <ManagementMenuPage /> },
              {path: '/management/all-jobs-mis', element: <AllJobMisPage />},
              {path: '/management/complaints', element: <ComplaintsPage />},
              {path: '/management/data-backup-export', element: <DataBackupExportPage />},
              {path: '/management/management-dashboard', element: <ManagementDashboardPage />},
              {path: '/management/management-dashboard/reports', element: <ManagementDashboardReportsPage />},
              {path: '/management/user-access', element: <UserAccessPage />},
              {path: '/management/user-wise-performance', element: <UserWisePerformancePage />},
              {path: '/management/reports', element: <ManagementReportsMisPage />},
            ],
          },
          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_nvocc']}
                requireEnabledModule="nvocc"
              />
            ),
            children: [
              { path: '/nvocc', element: <NvoccMenuPage /> },
              { path: '/nvocc/all-jobs', element: <AllJobsPage /> },
              { path: '/nvocc/tariffs', element: <TariffListPage /> },
              { path: '/nvocc/tariffs/new', element: <NvoccTariffCreatePage /> },
              { path: '/nvocc/tariffs/:id', element: <NvoccTariffDetailPage /> },
              { path: '/nvocc/booking-list', element: <BookingListPage /> },
              { path: '/nvocc/bookings/new', element: <NvoccBookingCreatePage /> },
              { path: '/nvocc/bookings/:id', element: <NvoccBookingDetailPage /> },
              { path: '/nvocc/enquiry-list', element: <EnquiryListPage /> },
              { path: '/nvocc/enquiries/new', element: <NvoccEnquiryCreatePage /> },
              { path: '/nvocc/enquiries/:id', element: <NvoccEnquiryDetailPage /> },
              { path: '/nvocc/load-list', element: <LoadListPage /> },
              {path: '/nvocc/vessel-voyage-master', element: <VesselVoyageMasterPage />},
              { path: '/nvocc/voyages/new', element: <NvoccVoyageCreatePage /> },
              { path: '/nvocc/voyages/:id', element: <NvoccVoyageDetailPage /> },
              { path: '/nvocc/reports', element: <NvoccReportsPage /> },
            ],
          },
          {
            element: <ProtectedRoute requireMatrixModule="hr" />,
            children: [
              { path: '/hr', element: <HrMenuPage /> },
              { path: '/hr/employee-master', element: <EmployeesListPage /> },
              { path: '/hr/employee-master/new', element: <EmployeeFormPage /> },
              { path: '/hr/employee-master/:id', element: <EmployeeProfile /> },
              { path: '/hr/employee-master/:id/edit', element: <EmployeeFormPage /> },
              { path: '/hr/leave-request', element: <LeaveRequestPage /> },
              { path: '/hr/leave', element: <LeaveCalendar /> },
              { path: '/hr/leave-policies', element: <LeavePoliciesPage /> },
              { path: '/hr/timesheets', element: <TimesheetsPage /> },
              { path: '/hr/pay-roll', element: <PayRollPage /> },
              { path: '/hr/salary-upload', element: <SalaryLedgerPage /> },
              { path: '/hr/loans', element: <LoansPage /> },
              { path: '/hr/evaluations', element: <EvaluationsPage /> },
              { path: '/hr/letters', element: <LettersPage /> },
              { path: '/hr/reports', element: <HrReportsPage /> },
            ],
          },
          {
            element: <ProtectedRoute requireMatrixModule="wms" />,
            children: [
              { path: '/warehouse', element: <WarehouseMenuPage /> },
              { path: '/warehouse/ops-board', element: <WmsOpsBoardPage /> },
              { path: '/warehouse/settings', element: <WmsSettingsPage /> },
              { path: '/warehouse/items', element: <WmsItemsListPage /> },
              { path: '/warehouse/items/new', element: <WmsItemFormPage /> },
              { path: '/warehouse/items/:id/edit', element: <WmsItemFormPage /> },
              { path: '/warehouse/items/:id', element: <WmsItemDetailPage /> },
              { path: '/warehouse/asns', element: <WmsAsnListPage /> },
              { path: '/warehouse/asns/new', element: <WmsAsnCreatePage /> },
              { path: '/warehouse/asns/:id', element: <WmsAsnDetailPage /> },
              { path: '/warehouse/grns', element: <WmsGrnListPage /> },
              { path: '/warehouse/grns/new', element: <WmsGrnCreatePage /> },
              { path: '/warehouse/grns/:id', element: <WmsGrnDetailPage /> },
              { path: '/warehouse/gdos', element: <WmsGdoListPage /> },
              { path: '/warehouse/gdos/new', element: <WmsGdoCreatePage /> },
              { path: '/warehouse/gdos/:id', element: <WmsGdoDetailPage /> },
              { path: '/warehouse/stock', element: <WmsStockPage /> },
              { path: '/warehouse/storage', element: <WmsStoragePage /> },
            ],
          },
          {
            element: <ProtectedRoute requirePermissions={['menu_reports']} />,
            children: [
              { path: '/reports', element: <ReportsMenuPage /> },
              { path: '/reports/dashboard', element: <ReportingDashboardPage /> },
              { path: '/reports/formats/:code', element: <ReportFormatPage /> },
              { path: '/reports/catalog', element: <ReportCatalogPage /> },
              ...(import.meta.env.DEV
                ? [{ path: '/reports/spec-review', element: <SpecReviewPage /> }]
                : []),
            ],
          },
          { path: '/settings', element: <SettingsMenuPage /> },
          { path: '/settings/sessions', element: <SessionManagementPage /> },
          { path: '/settings/login-security', element: <LoginSecurityPage /> },
          {
            element: (
              <ProtectedRoute requireAnyRole={[...TENANT_USER_MANAGER_ROLE_SLUGS]} />
            ),
            children: [
              { path: '/settings/public-api', element: <PublicApiAdminPage /> },
              { path: '/settings/online-payments', element: <StripeSettingsPage /> },
            ],
          },
          { path: '/settings/billing', element: <TenantBillingPage /> },
          { path: '/settings/billing/invoices/:id', element: <TenantPlatformInvoiceDetailPage /> },
          { path: '/settings/billing/payments/:id', element: <TenantPlatformPaymentDetailPage /> },
          { path: '/settings/tools', element: <StaffToolsPage /> },
          {
            element: <ProtectedRoute requireMatrixModule="transport" />,
            children: [
              { path: '/operations/transport-requests', element: <TransportRequestsPage /> },
            ],
          },
          { path: '/operations/reports', element: <OperationsReportsHubPage /> },
          { path: '/operations/reports/:reportKey', element: <OperationsReportPage /> },
          { path: '/operations/shipments', element: <ShipmentListPage /> },
          { path: '/operations/shipments/new', element: <ShipmentCreatePage /> },
          { path: '/operations/shipments/:id', element: <ShipmentDetailPage /> },
          {
            element: (
              <ProtectedRoute
                requireAnyRole={[...TENANT_USER_MANAGER_ROLE_SLUGS]}
              />
            ),
            children: [
              { path: '/admin/users', element: <UserListPage /> },
              { path: '/admin/users/new', element: <UserCreatePage /> },
              { path: '/admin/users/:id', element: <UserDetailPage /> },
              { path: '/admin/users/:id/edit', element: <UserEditPage /> },
            ],
          },
          {
            path: '/admin/integrations/quote-requests',
            element: <AdminQuoteRequestsPage />,
          },
          {
            path: '/admin/integrations/quote-requests/:id',
            element: <AdminQuoteRequestDetailPage />,
          },
          // Legacy: Users used to live under Settings — send to Admin Users
          {
            path: '/settings/users/*',
            element: <LegacySettingsUsersRedirect />,
          },
          { path: '/profile', element: <MyProfilePage /> },
          { path: '/notifications', element: <NotificationsPage /> },
          { path: '/portal-admin/inbox', element: <PortalAdminInboxPage /> },
          { path: '/portal-users', element: <PortalUsersAdminPage /> },
          { path: '/vendor-users', element: <VendorUsersAdminPage /> },
          {
            element: (
              <ProtectedRoute requireAnyPermission={['menu_finance', 'menu_customers']} />
            ),
            children: [{ path: '/vendor-admin/disputes', element: <VendorAdminDisputesPage /> }],
          },
          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_sales']}
                requireEnabledModule="sales"
              />
            ),
            children: [
              { path: '/sales', element: <SalesMenuPage /> },
              {path: '/sales/call-sheet', element: <CrmCallLogsPage />},
              {path: '/sales/client-request-list', element: <ClientRequestListPage />},
              {path: '/sales/lead', element: <CrmLeadsPage />},
              {path: '/sales/lead/new', element: <CrmLeadCreatePage />},
              {path: '/sales/lead/:id', element: <CrmLeadDetailPage />},
              {path: '/sales/follow-ups', element: <CrmFollowUpsPage />},
              {path: '/sales/enquiries', element: <CrmEnquiriesPage />},
              {path: '/sales/enquiries/new', element: <CrmEnquiryCreatePage />},
              {path: '/sales/enquiries/:id', element: <CrmEnquiryDetailPage />},
              {path: '/sales/rate-charges', element: <RateChargesPage />},
              {path: '/sales/sales-budget', element: <CrmBudgetsPage />},
              {path: '/sales/sales-dashboard', element: <CrmDashboardPage />},
              {path: '/sales/reports', element: <SalesReportsPage />},
              {path: '/sales/email-marketing', element: <CrmEmailMarketingPage />},
              {path: '/sales/shipments-list', element: <ShipmentsListSalesPage />},
              {path: '/sales/visiting-card-list', element: <VisitingCardListPage />},
            ],
          },



          {
            element: (
              <ProtectedRoute
                requirePermissions={['menu_finance']}
                requireEnabledModule="finance"
              />
            ),
            children: [
              { path: '/finance', element: <FinanceMenuPage /> },
              { path: '/invoices', element: <InvoiceListPage /> },
              { path: '/invoices/new', element: <InvoiceCreatePage /> },
              { path: '/invoices/overdue', element: <InvoiceOverduePage /> },
              { path: '/invoices/:id/edit', element: <InvoiceEditPage /> },
              { path: '/invoices/:id', element: <InvoiceDetailPage /> },
              { path: '/purchase-invoices', element: <PurchaseInvoiceListPage /> },
              { path: '/purchase-invoices/new', element: <PurchaseInvoiceCreatePage /> },
              { path: '/purchase-invoices/:id/edit', element: <PurchaseInvoiceEditPage /> },
              { path: '/purchase-invoices/:id', element: <PurchaseInvoiceDetailPage /> },
              { path: '/credit-notes', element: <CreditNoteListPage /> },
              { path: '/credit-notes/new', element: <CreditNoteCreatePage /> },
              { path: '/credit-notes/:id', element: <CreditNoteDetailPage /> },
              { path: '/debit-notes', element: <DebitNoteListPage /> },
              { path: '/debit-notes/new', element: <DebitNoteCreatePage /> },
              { path: '/debit-notes/:id', element: <DebitNoteDetailPage /> },
              { path: '/payment-requests', element: <PaymentRequestListPage /> },
              { path: '/payment-requests/new', element: <PaymentRequestCreatePage /> },
              { path: '/payment-requests/:id/edit', element: <PaymentRequestEditPage /> },
              { path: '/payment-requests/:id', element: <PaymentRequestDetailPage /> },
              { path: '/finance/online-payments/history', element: <OnlinePaymentsHistoryPage /> },
              { path: '/finance/online-payments/:id', element: <OnlinePaymentDetailPage /> },
              { path: '/finance/online-payments', element: <OnlinePaymentsPage /> },
            ],
          },
          {
            element: (
              <ProtectedRoute
                requireAnyPermission={[
                  'menu_accounts',
                  'jobs.accounts.view',
                  'finance.accounts.view',
                ]}
                requireEnabledModule="finance"
              />
            ),
            children: [
              { path: '/accounts', element: <AccountsMenuPage /> },
              { path: '/accounts/jobs', element: <AccountsJobsPage /> },
              { path: '/gl/accounts', element: <ChartOfAccountListPage /> },
              { path: '/gl/accounts/new', element: <ChartOfAccountCreatePage /> },
              { path: '/gl/accounts/tree', element: <ChartOfAccountTreePage /> },
              { path: '/gl/accounts/trial-balance', element: <TrialBalancePage /> },
              { path: '/gl/accounts/:id/edit', element: <ChartOfAccountEditPage /> },
              { path: '/gl/accounts/:id', element: <ChartOfAccountDetailPage /> },
              { path: '/gl/vouchers', element: <VoucherListPage /> },
              { path: '/gl/vouchers/new', element: <VoucherCreatePage /> },
              { path: '/gl/vouchers/:id/edit', element: <VoucherEditPage /> },
              { path: '/gl/vouchers/:id', element: <VoucherDetailPage /> },
              { path: '/gl/payments', element: <GlPaymentListPage /> },
              { path: '/gl/payments/new', element: <GlPaymentCreatePage /> },
              { path: '/gl/payments/:id/edit', element: <GlPaymentEditPage /> },
              { path: '/gl/payments/:id', element: <GlPaymentDetailPage /> },
              { path: '/gl/cheques', element: <ChequeListPage /> },
              { path: '/gl/cheques/new', element: <ChequeCreatePage /> },
              { path: '/gl/cheques/reports/pdc-due', element: <PdcDueReportPage /> },
              { path: '/gl/cheques/:id/edit', element: <ChequeEditPage /> },
              { path: '/gl/cheques/:id', element: <ChequeDetailPage /> },
              { path: '/gl/bank-reconciliations', element: <BankReconciliationListPage /> },
              { path: '/gl/bank-reconciliations/new', element: <BankReconciliationCreatePage /> },
              { path: '/gl/bank-reconciliations/:id', element: <BankReconciliationDetailPage /> },
              { path: '/gl/bank-transfers/new', element: <BankTransferCreatePage /> },
              { path: '/gl/reports', element: <FinancialReportsPage /> },
              { path: '/gl/mis/dashboard', element: <GlMisDashboardPage /> },
              { path: '/gl/saved-reports', element: <SavedReportListPage /> },
              { path: '/gl/saved-reports/new', element: <SavedReportCreatePage /> },
              { path: '/gl/saved-reports/:id/edit', element: <SavedReportEditPage /> },
              { path: '/gl/saved-reports/:id', element: <SavedReportDetailPage /> },
              { path: '/gl/ar/aging', element: <ArAgingPage /> },
              { path: '/gl/ap/aging', element: <ApAgingPage /> },
              { path: '/gl/ar/open-items', element: <ArOpenItemsPage /> },
              { path: '/gl/ap/open-items', element: <ApOpenItemsPage /> },
              { path: '/gl/ar/statement/:partyId', element: <ArStatementPage /> },
              { path: '/gl/ap/statement/:partyId', element: <ApStatementPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFound /> },
])