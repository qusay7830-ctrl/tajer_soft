import React, { createContext, useContext, useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Currency,
  CurrencyCode,
  ProductItem,
  Invoice,
  Voucher,
  AccountParty,
  Warehouse,
  StockTransfer,
  JournalEntry,
  AppNotification,
  StoreSettings,
  CommercialQuote,
  QuoteStatus,
  InstallmentRecord,
  PromoCoupon,
  ProductBatchInfo,
  CashDrawer,
  DailyClosureRecord,
  UserPermissionRole,
  SecuritySettings,
  StaffRoleKey,
  AuditActionType,
  AuditSeverity,
  AuditLogEntry,
  SupplierQuote,
  InvoiceDraftRecord,
  SystemErrorLogEntry,
  EmployeeCustodyRecord,
  CustomSubAccount,
  StockReservation,
  DeletedInvoiceRecord,
  PurchaseOrder,
  SupplierEvaluation,
  SupplierContract,
  ConsignmentRecord,
  ProductSerialRecord,
  ChequeRecord,
  MonthlyBudgetItem,
  FixedOperatingExpense,
  FailedPinAttempt,
  WarehouseAlertItem,
  WarehouseVarianceAlertRecord,
  OperationsToolId,
  OperatingExpenseRecord,
  EmployeeProfile,
  ProductBundle,
  FxConversionRecord,
  FixedAssetRecord,
  ServiceTicketRecord,
  CommercialTaskRecord,
  TradeFeatureTabId,
  SeasonalPromotion,
  WholesaleDistributionOrder,
  GiftCardRecord,
  RecurringInvoiceContract,
  SupplierPriceEntry,
  SystemUserAccount,
  DeviceUser,
  SystemUserWorkPermissions,
  DeviceSyncRole,
  NetworkDevicePermissions,
  NetworkDeviceRecord,
  LanNetworkConfig,
  LanHostInfo,
  SubscriptionPlanType,
  SubscriptionStatus,
  MerchantSubscriptionRecord,
  CloudBackupRecordInfo,
  PostingStatus,
  CashAccountTransferRecord,
  OpeningBalanceCategory,
  OpeningBalanceRecord,
  StockAdjustmentMode,
  StockAdjustmentVoucher,
  StockAdjustmentVoucherLine,
  DebitCreditNoteRecord,
  CostCenterCategory,
  CostCenterRecord,
  LinkedGoogleAccount,
  BranchRecord,
  CompanyProfile,
  AiChatMessage,
  AiGeneratedMedia,
} from '../types';
import {
  xorCipherEncrypt,
  xorCipherDecrypt,
  sendBackupViaTelegram,
} from '../utils/settingsTools';
import {
  formatPermissionOrFileError,
  triggerSafeFileDownload,
} from '../utils/mediaPermissions';
import { generateSupportAssistantReply } from '../utils/tajerGuideAndSupport';
import {
  initialCurrencies,
  initialWarehouses,
  initialProducts,
  initialAccounts,
  initialInvoices,
  initialVouchers,
  initialJournalEntries,
  initialNotifications,
  initialQuotes,
  initialInstallments,
  initialCoupons,
  initialBatches,
  initialCashDrawers,
  initialDailyClosures,
  initialRolePermissions,
  defaultSecuritySettings,
  defaultDeviceUsers,
  initialAuditLogs,
  initialSupplierQuotes,
  demoWarehouses,
  demoProducts,
  demoAccounts,
  demoInvoices,
  demoVouchers,
  demoJournalEntries,
  demoNotifications,
  demoQuotes,
  demoInstallments,
  demoCoupons,
  demoBatches,
  demoCashDrawers,
  demoDailyClosures,
  demoAuditLogs,
  demoSupplierQuotes,
} from '../data/initialData';
import {
  auth,
  ensureFirestoreNetwork,
  testFirestoreConnection,
  signInWithGooglePopup,
  signInWithFacebookPopup,
  signOutFirebase,
  resolveAuthProviderId,
  isCloudAuthTrusted,
  syncMerchantProfileToCloud,
  saveInvoiceToCloud,
  saveItemToCloud,
  saveTransactionToCloud,
  syncAllWorkspaceToCloud,
  fetchWorkspaceCountsFromCloud,
  upsertDeviceInCloud,
  deleteDeviceFromCloud,
  subscribeToDevicesFromCloud,
  saveSubscriptionToCloud,
  fetchSubscriptionFromCloud,
  subscribeToSubscriptionFromCloud,
  subscribeToRemoteWorkspaceChanges,
  pushWorkspaceSnapshotToCloud,
  fetchWorkspaceSnapshotFromCloud,
  subscribeToWorkspaceSnapshotFromCloud,
  upsertStaffInCloud,
  deleteStaffFromCloud,
  subscribeToStaffFromCloud,
  updateFirebaseAccountProfile,
  formatFriendlySyncError,
  isFirestoreInternalAssertion,
  saveManualCloudBackup,
  fetchManualCloudBackup,
} from '../firebase';
import {
  DatabaseStorageStats,
  ForeignKeyIntegrityReport,
  RelationalWorkspaceSnapshot,
  clearAndResetLocalIndexedDB,
  getDatabaseStorageStats,
  listLocalAutoSnapshots,
  loadWorkspaceFromIndexedDB,
  saveLocalAutoSnapshot,
  syncTablesToIndexedDB,
  verifyForeignKeyIntegrity,
} from '../utils/localDatabase';
import {
  AppAccountProfile,
  getActiveAccountId,
  getActiveAccountProfile,
  getAccountsRegistry,
  getScopedStorageKey,
  migrateLegacyDataToDefaultAccountIfNeeded,
  registerOrUpdateAccount,
  createNewAccount,
  deleteAccountDataAndRegistry,
  executeCleanAccountSwitch,
} from '../utils/accountRegistry';
import {
  BrowserNotificationPermission,
  VoucherBackgroundNotificationPayload,
  broadcastVoucherEventAcrossTabs,
  ensureServiceWorkerReady,
  getNotificationPermissionState,
  requestVoucherNotificationPermission,
  showSystemNotificationWithAppIcon,
  subscribeToCrossTabVoucherEvents,
} from '../utils/voucherNotifications';
import { hashPasswordSync, verifyPasswordSync } from '../utils/cryptoAuth';

export type ActiveTab =
  | 'home'
  | 'sales'
  | 'purchases'
  | 'invoices'
  | 'returns'
  | 'vouchers'
  | 'warehouse'
  | 'accounts'
  | 'reports'
  | 'commercial'
  | 'cash_closure'
  | 'profit_summary'
  | 'audit_log'
  | 'settings'
  | 'ai_assistant'
  | 'store_identity'
  | 'operations_hub'
  | 'trade_hub'
  | 'opening_balances'
  | 'cost_centers';

export type ReportsSubViewId =
  | 'hub'
  | 'trial_balance'
  | 'item_movement'
  | 'stock_valuation'
  | 'income_statement'
  | 'party_statement'
  | 'employee_custodies'
  | 'tax_declaration'
  | 'user_device_activity'
  | 'cash_currency_movement'
  | 'receivables_payables'
  | 'branches_summary';

export interface WorkspaceTabSubConfig {
  salesSubView?: 'new' | 'return' | 'list';
  purchaseSubView?: 'list' | 'new' | 'quotes' | 'return';
  warehouseSubTab?: 'inventory' | 'transfers' | 'alerts' | 'audit' | 'price_lists' | 'adjustments';
  settingsSection?: string;
  vouchersSubView?: 'archive' | 'new' | 'expenses' | 'journal' | 'transfer' | 'debit_credit_note';
  vouchersType?: 'receipt' | 'payment';
  accountsMode?: 'simple' | 'advanced';
  accountsPartyTab?: 'all' | 'customer' | 'supplier';
  reportsView?: ReportsSubViewId;
  reportsPartyType?: 'all' | 'customer' | 'supplier';
  reportsBranchFilter?: string;
  cashClosureFocus?: 'drawers' | 'closure';
  openingBalanceTab?: 'inventory' | 'parties' | 'treasury_accounts' | 'history';
  debitCreditPartyType?: 'customer' | 'supplier';
  debitCreditNoteType?: 'debit_note' | 'credit_note';
  stockAdjustmentMode?: StockAdjustmentMode;
  costCenterTab?: 'tree' | 'pnl' | 'ledger';
  costCenterSelectedId?: string;
  returnsInvoiceId?: string | null;
}

export interface WorkspaceTabEntry {
  id: string;
  label: string;
  tab: ActiveTab;
  treeNodeId?: string;
  subConfig?: WorkspaceTabSubConfig;
}

const DEFAULT_TAB_LABELS: Record<ActiveTab, string> = {
  home: 'الرئيسية',
  sales: 'فواتير المبيعات',
  purchases: 'فواتير المشتريات',
  invoices: 'سجل الفواتير',
  returns: 'المرتجعات',
  vouchers: 'السندات والحسابات',
  warehouse: 'المخازن والأصناف',
  accounts: 'العملاء والموردون',
  reports: 'التقارير والكشوفات',
  commercial: 'نقاط البيع POS',
  cash_closure: 'الصناديق وإغلاق اليومية',
  profit_summary: 'أرباح الورديات',
  audit_log: 'سجل العمليات والرقابة',
  settings: 'تهيئة النظام والإعدادات',
  ai_assistant: 'الذكاء الاصطناعي ومساعد للتطبيق',
  store_identity: 'بيانات النشاط',
  operations_hub: 'الأدوات التشغيلية',
  trade_hub: 'مركز التجارة',
  opening_balances: 'الأرصدة الافتتاحية',
  cost_centers: 'مراكز التكلفة',
};

export type CommercialSection = 'pos' | 'quotes' | 'installments' | 'batches' | 'coupons';

export const defaultStoreSettings: StoreSettings = {
  // 1. الهوية والظهور العام للمتجر
  storeName: 'تاجر سوفت',
  merchantName: '',
  logoUrl: '',
  phone: '',
  secondaryPhone: '',
  address: '',
  vatNumber: '',
  crNumber: '',
  signatureUrl: '',
  englishName: '',
  englishAddress: '',
  accountVerificationTemplate: '',
  invoiceFooterNote: 'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!',
  uiLanguage: 'ar',
  uiFont: 'cairo',
  accentColor: 'teal',
  iconStyle: 'duotone',
  showWelcomeBanner: true,
  hiddenHomeSections: [],
  homeSectionOrder: ['warehouse', 'accounting', 'products', 'currencies', 'reports'],

  // 2. فواتير المبيعات والمشتريات
  allowNegativeStock: false,
  invoiceNumberingMode: 'auto',
  requireCustomerName: true,
  warnBelowCostSale: true,
  discountInputMode: 'amount',
  enableExternalRefField: false,
  enableSalesRepField: false,
  defaultWarehouseId: '',
  enableVatTax: false,
  vatRatePercent: 15,
  allowInlinePriceEdit: true,
  showCustomerPrevBalance: true,
  enableInvoiceDrafts: true,
  enableBarcodeScanning: true,
  autoRoundTotals: false,
  confirmBeforeInvoiceSave: false,

  // 3. الطباعة وتصدير الصور وخيارات أونكس
  defaultPrintSize: 'A4',
  autoSaveInvoicePng: false,
  printBarcodeOnInvoice: false,
  networkPrinterEnabled: false,
  networkPrinterIp: '192.168.1.200',
  networkPrinterPort: 9100,
  oneClickWhatsappShare: true,
  printFontScale: 'medium',
  printMarginMm: 10,
  showQrOnInvoice: true,
  autoPrintSecondCopy: false,
  alwaysPreviewBeforePrint: true,

  // إعدادات خيارات الطباعة المعتمدة (Onyx Print Options)
  printShowPersonalData: true,
  printElectronicInvoice: false,
  printHeaderLinesCount: 1,
  printSortAscending: true,
  printShowDate: true,
  printAllCurrencies: true,
  printDebitLabel: 'مدين',
  printCreditLabel: 'دائن',
  printStatementFooterNote: '',
  printInvoiceFooterNote: '',
  printShowBalanceBelowVoucher: true,
  printNumberToWords: true,
  printHideDocColumnInStatement: true,
  printTotalOperationsBelowAccount: true,
  printEachInvoiceOnPage: true,
  printSignatureOnInvoices: false,

  // 4. إدارة المخازن والأصناف
  enableLowStockAlerts: true,
  enableExpiryTracking: true,
  barcodePrefix: '628',
  enableMultiUnits: true,
  customUnitsList: [
    { name: 'حبة', factor: 1 },
    { name: 'نصف كرتون', factor: 12 },
    { name: 'كرتون', factor: 24 },
    { name: 'درزن', factor: 12 },
    { name: 'باكت', factor: 10 },
    { name: 'شدة', factor: 6 },
    { name: 'كيلو جرام', factor: 1 },
    { name: 'لتر', factor: 1 },
  ],
  enableSubCategories: true,
  enableMobileQuickCount: true,
  preventDuplicateProduct: true,
  useWeightedAvgCost: true,
  hideInactiveProducts: true,
  enableProductThumbnails: true,
  enableCustomerPriceTiers: true,
  archiveDeletedProducts: true,
  enableSerialNumbers: false,
  mainWarehouseId: '',

  // 5. الحسابات والعملات
  defaultCurrency: 'YER',
  enableMultiCurrency: true,
  autoPostJournalEntries: true,
  enableCreditLimitAlerts: true,
  autoCalculateFxGains: true,
  showLiveItemProfitOnSale: true,
  autoFractionAdjustment: false,
  restrictCashVoucherRoles: false,
  enableTriCurrencyDrawerReports: true,
  minCashDrawerAlert: 0,
  archiveInactiveAccounts: true,

  // 6. الأمان والصلاحيات والنسخ الاحتياطي
  autoBackupDaily: true,
  lastBackupDate: '',
  idleAutoLockMinutes: 0,
  cloudBackupProvider: 'google_drive',
  telegramBotToken: '',
  telegramChatId: '',
  enableAuditTrail: true,
  encryptLocalBackup: false,
  autoLogoutOnExit: false,
  preventScreenshotsMode: false,
  alertOnFailedPin: true,
  maintenanceMode: false,

  // 7. الإشعارات والرسائل الذكية
  whatsappVoucherAutoSend: false,
  scheduledStatementFreq: 'off',
  enableOverdueDebtAlerts: true,
  overdueDebtAlertDays: 30,
  notifyOnPurchaseArrival: true,
  newCustomerWelcomeMsg: 'مرحباً بك عميلنا العزيز في متجرنا، يسعدنا تواصلك معنا في أي وقت.',
  enableBarcodeSound: true,
  alertSoundTone: 'chime',
  morningLowCashAlert: false,
  dailySalesEmailDigest: '',
  enableDailyEmailReport: false,
  enableToastPopups: true,
  enableBackgroundVoucherNotifications: true,

  // 8. الأدوات المتقدمة الإضافية
  enableFastPullHome: true,
  autoUpdateCostOnPurchase: true,
  expiryAlertDays: 30,
  pettyCashDailyLimit: 50000,
  customPrintPaperWidth: 'A4',
  backupEncryptionPassphrase: '',

  // 9. أدوات الذكاء الميداني والأمن السيبراني الـ 50 الجديدة
  autoBackupEvery24h: true,
  lastAutoBackupAt: '',
  workingHoursLockEnabled: false,
  workingHoursStart: '07:00',
  workingHoursEnd: '23:00',
  weeklyVacuumEnabled: true,
  lastWeeklyVacuumAt: '',
  wifiRestrictionEnabled: false,
  allowedWifiIpPrefix: '',
  privacyMaskMode: false,
  lastCloudBackupAt: '',
  lastCloudBackupDevice: '',
  activeFiscalYear: '2026',
  defaultBranchName: '01 - المركز الرئيسي',
  aiAssistantEnabled: true,
  aiAssistantPreferredDialect: 'auto',
  aiAssistantIncludeStoreContext: true,
  aiAssistantShareMode: 'summary_links',
  aiAssistantVoiceTone: 'calm_arabic',
  aiAssistantInterruptOnSpeech: true,
  aiAssistantShowExplanations: true,
  aiAssistantQuickMicMode: 'tap_to_talk',
  aiAssistantScreenContextEnabled: true,
  aiAssistantCustomerDataUsage: 'full_context',
  aiAssistantSubscriptionTier: 'active_trial',
  aiAssistantLockScreenAccess: false,
  aiAssistantAccountingMode: 'detailed_steps',

  // 10. شاشة خيارات أخرى المعتمدة (Other Options Defaults - 11 عناصر بالترتيب)
  allowEditVoucherDate: true,
  defaultCashDrawerId: '',
  useWhatsAppBusiness: false,
  barcodeScannerType: 'camera',
  autoFillSalePriceOnSelect: true,
  autoSetDefaultQtyOne: false,
  autoUpdateSalePriceOnInvoice: true,
  hideTaxInPurchases: true,
  hideTaxInSales: true,
  showTimeInAccountStatement: true,
};

interface AppContextType {
  // Theme
  isDark: boolean;
  toggleTheme: () => void;

  // Reading & Official Tax Print Mode
  isReadingMode: boolean;
  setIsReadingMode: (active: boolean) => void;
  toggleReadingMode: () => void;

  // Widescreen Desktop Mode on Mobile & Zoom Controls
  viewportMode: 'mobile' | 'desktop';
  isDesktopViewportMode: boolean;
  setViewportMode: (mode: 'mobile' | 'desktop', options?: { isAutoWide?: boolean }) => void;
  toggleViewportMode: () => void;
  desktopZoom: number;
  setDesktopZoom: (zoom: number) => void;
  fitDesktopViewport: () => void;
  desktopScrollTick: number;
  requestRtlScrollReset: () => void;
  triggerWideScreenFit: (sourceTab?: ActiveTab) => void;

  // Store Settings & Branding
  storeSettings: StoreSettings;
  updateStoreSettings: (settings: Partial<StoreSettings>) => void;

  // Navigation
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  returnsInitialInvoiceId: string | null;
  setReturnsInitialInvoiceId: (id: string | null) => void;
  openReturnsForInvoice: (invoiceId: string) => void;
  salesSubView: 'new' | 'return' | 'list';
  setSalesSubView: (view: 'new' | 'return' | 'list') => void;
  purchaseSubView: 'list' | 'new' | 'quotes' | 'return';
  setPurchaseSubView: (view: 'list' | 'new' | 'quotes' | 'return') => void;
  commercialSection: CommercialSection;
  setCommercialSection: (sec: CommercialSection) => void;
  openCommercialSection: (sec: CommercialSection) => void;
  selectedWarehouseId: string | null;
  setSelectedWarehouseId: (id: string | null) => void;
  warehouseInitialSubTab: 'inventory' | 'transfers' | 'alerts' | 'audit' | 'price_lists' | 'adjustments' | null;
  setWarehouseInitialSubTab: (sub: 'inventory' | 'transfers' | 'alerts' | 'audit' | 'price_lists' | 'adjustments' | null) => void;
  settingsInitialSection: string | null;
  setSettingsInitialSection: (sec: string | null) => void;
  operationsInitialTool: OperationsToolId | null;
  setOperationsInitialTool: (tool: OperationsToolId | null) => void;
  tradeInitialTool: TradeFeatureTabId | null;
  setTradeInitialTool: (tool: TradeFeatureTabId | null) => void;
  openTabsHistory: ActiveTab[];
  closeDesktopTab: (tab: ActiveTab) => void;
  workspaceTabs: WorkspaceTabEntry[];
  activeWorkspaceTabId: string;
  activeTreeNodeId: string | null;
  setActiveTreeNodeId: (nodeId: string | null) => void;
  openWorkspaceNode: (entry: WorkspaceTabEntry) => void;
  closeWorkspaceTab: (tabId: string) => void;
  isDesktopTreeOpen: boolean;
  setIsDesktopTreeOpen: (open: boolean) => void;
  toggleDesktopTree: () => void;
  shouldFocusMobileTree: boolean;
  setShouldFocusMobileTree: (val: boolean) => void;
  returnToTreeHub: () => void;
  vouchersInitialState: { subView: 'archive' | 'new' | 'expenses' | 'journal' | 'transfer' | 'debit_credit_note'; type?: 'receipt' | 'payment' } | null;
  setVouchersInitialState: (
    val: { subView: 'archive' | 'new' | 'expenses' | 'journal' | 'transfer' | 'debit_credit_note'; type?: 'receipt' | 'payment' } | null
  ) => void;
  openingBalanceInitialTab: 'inventory' | 'parties' | 'treasury_accounts' | 'history' | null;
  setOpeningBalanceInitialTab: (tab: 'inventory' | 'parties' | 'treasury_accounts' | 'history' | null) => void;
  debitCreditInitialConfig: { partyType?: 'customer' | 'supplier'; noteType?: 'debit_note' | 'credit_note' } | null;
  setDebitCreditInitialConfig: (val: { partyType?: 'customer' | 'supplier'; noteType?: 'debit_note' | 'credit_note' } | null) => void;
  stockAdjustmentInitialMode: StockAdjustmentMode | null;
  setStockAdjustmentInitialMode: (mode: StockAdjustmentMode | null) => void;
  accountsInitialPartyFilter: { mode: 'simple' | 'advanced'; partyTab: 'all' | 'customer' | 'supplier' } | null;
  setAccountsInitialPartyFilter: (
    val: { mode: 'simple' | 'advanced'; partyTab: 'all' | 'customer' | 'supplier' } | null
  ) => void;
  reportsInitialView: ReportsSubViewId | null;
  setReportsInitialView: (view: ReportsSubViewId | null) => void;
  reportsInitialPartyType: 'all' | 'customer' | 'supplier' | null;
  setReportsInitialPartyType: (val: 'all' | 'customer' | 'supplier' | null) => void;
  reportsInitialBranchFilter: string | null;
  setReportsInitialBranchFilter: (branchFilter: string | null) => void;
  branches: BranchRecord[];
  activeBranchId: string;
  activeBranch: BranchRecord;
  canCurrentUserSwitchBranch: boolean;
  canCurrentUserViewAllBranches: boolean;
  switchActiveBranch: (branchId: string, adminPin?: string) => { ok: boolean; message: string };
  addBranch: (
    branch: Omit<BranchRecord, 'id' | 'createdAt' | 'updatedAt'> & { createDefaultResources?: boolean }
  ) => { ok: boolean; branch?: BranchRecord; message: string };
  updateBranch: (branch: BranchRecord) => { ok: boolean; message: string };
  deleteBranch: (branchId: string) => { ok: boolean; message: string };
  getBranchDefaultWarehouseId: (branchId?: string) => string;
  getBranchDefaultDrawerId: (branchId?: string) => string;
  cashClosureInitialFocus: 'drawers' | 'closure' | null;
  setCashClosureInitialFocus: (focus: 'drawers' | 'closure' | null) => void;
  costCenterInitialTab: 'tree' | 'pnl' | 'ledger' | null;
  setCostCenterInitialTab: (tab: 'tree' | 'pnl' | 'ledger' | null) => void;
  costCenterInitialSelectedId: string | null;
  setCostCenterInitialSelectedId: (id: string | null) => void;

  // Currency (Unified YER Base)
  currencies: Currency[];
  selectedCurrency: CurrencyCode;
  setSelectedCurrency: (code: CurrencyCode) => void;
  getCurrencyRateInYER: (code: CurrencyCode) => number;
  convertToBaseYER: (amount: number, fromCode: CurrencyCode, customRate?: number) => number;
  convertFromBaseYER: (amountInYER: number, toCode?: CurrencyCode) => number;
  formatCurrency: (amountInBaseYER: number) => string;
  convertFromSAR: (amountInBaseYER: number) => number;
  updateCurrencyRate: (code: CurrencyCode, rate: number) => void;
  updateCurrencyRatesBatch: (
    updates: Array<{
      code: CurrencyCode;
      rateAgainstBase: number;
      buyRate?: number;
      sellRate?: number;
    }>
  ) => void;
  restoreDefaultCurrencies: () => { ok: boolean; message: string };
  addCurrency: (currency: Currency) => { ok: boolean; message: string };
  updateCurrency: (currency: Currency) => { ok: boolean; message: string };
  deleteCurrency: (code: CurrencyCode) => { ok: boolean; message: string };

  // Multi-Company Profiles & Data Isolation
  companies: CompanyProfile[];
  activeCompanyId: string;
  activeCompany: CompanyProfile;
  createCompanyProfile: (
    data: Omit<CompanyProfile, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
      switchImmediately?: boolean;
    }
  ) => Promise<{ ok: boolean; company?: CompanyProfile; message: string }>;
  updateCompanyProfile: (company: CompanyProfile) => void;
  switchCompanyProfile: (companyId: string) => Promise<{ ok: boolean; message: string }>;
  deleteCompanyProfile: (companyId: string) => { ok: boolean; message: string };
  getBackupFileName: (ext?: string) => string;
  globalSearchInitialQuery: string;
  setGlobalSearchInitialQuery: (q: string) => void;

  // Data
  products: ProductItem[];
  warehouses: Warehouse[];
  addWarehouse: (wh: Omit<Warehouse, 'id'> & { id?: string }) => Warehouse;
  updateWarehouse: (wh: Warehouse) => void;
  deleteWarehouse: (id: string) => { ok: boolean; message: string };
  invoices: Invoice[];
  vouchers: Voucher[];
  accounts: AccountParty[];
  addAccount: (account: Omit<AccountParty, 'id'> & { id?: string }) => AccountParty;
  updateAccount: (account: AccountParty) => void;
  deleteAccount: (id: string) => void;
  transfers: StockTransfer[];
  journalEntries: JournalEntry[];
  notifications: AppNotification[];
  quotes: CommercialQuote[];
  supplierQuotes: SupplierQuote[];
  addSupplierQuote: (quote: Omit<SupplierQuote, 'id' | 'quoteNumber'>) => SupplierQuote;
  updateSupplierQuoteStatus: (id: string, status: SupplierQuote['status']) => void;
  draftPurchaseFromQuote: SupplierQuote | null;
  setDraftPurchaseFromQuote: (q: SupplierQuote | null) => void;
  approveSupplierQuoteToPurchase: (quoteId: string) => void;
  installments: InstallmentRecord[];
  coupons: PromoCoupon[];
  batches: ProductBatchInfo[];
  cashDrawers: CashDrawer[];
  cashAccountTransfers: CashAccountTransferRecord[];
  openingBalances: OpeningBalanceRecord[];
  recordOpeningBalanceBatch: (params: {
    category: OpeningBalanceCategory;
    date: string;
    mode: 'set' | 'adjust';
    currencyCode: CurrencyCode;
    exchangeRate?: number;
    notes?: string;
    branchId?: string;
    branchName?: string;
    fiscalYear?: string;
    lines: Array<{
      targetId: string;
      targetName: string;
      unit?: string;
      quantity?: number;
      unitCost?: number;
      amount: number;
      nature: 'debit' | 'credit';
      warehouseId?: string;
      warehouseName?: string;
    }>;
  }) => { ok: boolean; message: string; record?: OpeningBalanceRecord };
  stockAdjustmentVouchers: StockAdjustmentVoucher[];
  saveStockAdjustmentVoucher: (params: {
    mode: StockAdjustmentMode;
    date: string;
    warehouseId: string;
    referenceNumber?: string;
    currencyCode?: CurrencyCode;
    exchangeRate?: number;
    notes?: string;
    postingStatus: PostingStatus;
    branchId?: string;
    branchName?: string;
    fiscalYear?: string;
    lines: StockAdjustmentVoucherLine[];
  }) => { ok: boolean; message: string; voucher?: StockAdjustmentVoucher };
  postOrApproveStockAdjustment: (id: string, targetStatus: 'posted' | 'approved') => { ok: boolean; message: string };
  deleteStockAdjustmentVoucher: (id: string) => { ok: boolean; message: string };
  debitCreditNotes: DebitCreditNoteRecord[];
  saveDebitCreditNote: (params: {
    noteType: 'debit_note' | 'credit_note';
    partyType: 'customer' | 'supplier';
    partyId: string;
    partyName: string;
    partyPhone?: string;
    relatedInvoiceNumber?: string;
    counterAccountId: string;
    counterAccountName: string;
    date: string;
    amount: number;
    currencyCode: CurrencyCode;
    exchangeRate?: number;
    referenceNumber?: string;
    reason: string;
    notes?: string;
    postingStatus: PostingStatus;
    branchId?: string;
    branchName?: string;
    fiscalYear?: string;
  }) => { ok: boolean; message: string; note?: DebitCreditNoteRecord };
  postOrApproveDebitCreditNote: (id: string, targetStatus: 'posted' | 'approved') => { ok: boolean; message: string };
  deleteDebitCreditNote: (id: string) => { ok: boolean; message: string };
  costCenters: CostCenterRecord[];
  addCostCenter: (params: {
    code?: string;
    name: string;
    parentId?: string;
    centerType: 'main' | 'sub';
    category: CostCenterCategory;
    managerName?: string;
    budgetYER?: number;
    notes?: string;
    isActive?: boolean;
    branchId?: string;
    branchName?: string;
    fiscalYear?: string;
  }) => { ok: boolean; message: string; record?: CostCenterRecord };
  updateCostCenter: (record: CostCenterRecord) => { ok: boolean; message: string };
  toggleCostCenterActive: (id: string) => void;
  deleteCostCenter: (id: string) => { ok: boolean; message: string };
  seedStandardCostCenters: () => { ok: boolean; message: string };
  dailyClosures: DailyClosureRecord[];
  auditLogs: AuditLogEntry[];
  addAuditLog: (params: {
    actionType: AuditActionType;
    entityType: AuditLogEntry['entityType'];
    entityRef: string;
    description: string;
    beforeSummary?: string;
    afterSummary?: string;
    severity?: AuditSeverity;
    amount?: number;
  }) => void;

  // Security, PIN & RBAC
  securitySettings: SecuritySettings;
  updateSecuritySettings: (updates: Partial<SecuritySettings>) => void;
  rolePermissions: UserPermissionRole[];
  updateRolePermission: (
    roleId: string,
    field: keyof Omit<UserPermissionRole, 'id' | 'name' | 'role'>,
    value: boolean
  ) => void;
  systemUsers: SystemUserAccount[];
  activeSystemUser: SystemUserAccount | null;
  addSystemUser: (
    data: Omit<SystemUserAccount, 'id' | 'createdAt' | 'updatedAt'>
  ) => SystemUserAccount;
  updateSystemUser: (user: SystemUserAccount) => void;
  deleteSystemUser: (userId: string) => void;
  toggleSystemUserStatus: (userId: string) => void;
  switchActiveSystemUser: (userId: string, pin?: string) => { ok: boolean; message: string };
  currentRolePermissions: UserPermissionRole & {
    isAdmin: boolean;
    workPermissions: SystemUserWorkPermissions;
  };
  isAppLocked: boolean;
  lockApp: () => void;
  unlockWithPin: (pin: string, roleOrUserId?: StaffRoleKey | string) => boolean;
  unlockWithBiometric: () => Promise<{ ok: boolean; message: string }>;
  switchActiveRole: (role: StaffRoleKey, pin?: string) => boolean;
  verifyAdminPin: (pin: string) => boolean;
  deviceUsers: DeviceUser[];
  addDeviceUser: (user: Omit<DeviceUser, 'id' | 'createdAt'>) => DeviceUser;
  updateDeviceUser: (id: string, updates: Partial<DeviceUser>) => void;
  deleteDeviceUser: (id: string) => boolean;
  loginDeviceUser: (userNumberOrName: string | number, passwordInput: string) => { success: boolean; message: string; user?: DeviceUser };
  logoutDeviceUser: () => void;

  // Relational Local DB & Snapshots
  fkReport: ForeignKeyIntegrityReport;
  runIntegrityCheck: () => ForeignKeyIntegrityReport;
  autoSnapshots: Array<{
    id: string;
    savedAt: string;
    invoicesCount: number;
    productsCount: number;
    vouchersCount: number;
    payload: RelationalWorkspaceSnapshot;
  }>;
  createLocalSnapshot: () => Promise<boolean>;
  restoreLocalSnapshot: (snapshot: RelationalWorkspaceSnapshot) => void;
  dbStats: DatabaseStorageStats | null;
  refreshDbStats: () => Promise<DatabaseStorageStats>;
  restoreWorkspaceFromIndexedDB: () => Promise<{ ok: boolean; message: string }>;
  testCloudDatabaseConnection: () => Promise<{ ok: boolean; latencyMs: number; message: string }>;
  isDbModalOpen: boolean;
  setIsDbModalOpen: (open: boolean) => void;

  // AI Assistant (Gemini 2.5 Flash)
  isAiAssistantOpen: boolean;
  setIsAiAssistantOpen: (open: boolean) => void;
  aiChatHistory: AiChatMessage[];
  sendAiMessage: (
    message: string,
    options?: {
      image?: { data: string; mimeType: string; name?: string; size?: number };
      audio?: { data: string; mimeType: string; duration?: number };
    }
  ) => Promise<{ ok: boolean; reply?: string; error?: string }>;
  clearAiChatHistory: () => void;
  exportAiChatHistory: () => void;
  mediaGallery: AiGeneratedMedia[];
  saveMediaToGallery: (media: AiGeneratedMedia) => void;
  deleteMediaFromGallery: (id: string) => void;

  // Multi-Cash Drawers & Daily Closure
  addCashDrawer: (drawer: Omit<CashDrawer, 'id' | 'status'>) => CashDrawer;
  updateCashDrawer: (drawer: CashDrawer) => void;
  deleteCashDrawer: (id: string) => void;
  transferBetweenDrawers: (params: {
    fromDrawerId: string;
    toDrawerId: string;
    amount: number;
    notes?: string;
    exchangeRate?: number;
    referenceNumber?: string;
  }) => { ok: boolean; message: string };
  executeCashOrAccountTransfer: (params: {
    fromType: 'drawer' | 'account';
    fromId: string;
    toType: 'drawer' | 'account';
    toId: string;
    amount: number;
    currencyCode: CurrencyCode;
    exchangeRate?: number;
    referenceNumber?: string;
    notes?: string;
    date?: string;
  }) => { ok: boolean; message: string; record?: CashAccountTransferRecord };
  submitDailyClosure: (params: {
    drawerId: string;
    openingBalance: number;
    cashSalesTotal: number;
    cashReceiptsTotal: number;
    cashPaymentsTotal: number;
    actualCountedBalance: number;
    notes?: string;
  }) => DailyClosureRecord | null;

  // Negative Stock Monitor Warning
  negativeStockWarning: string | null;
  setNegativeStockWarning: (warning: string | null) => void;

  // Active Editing Records (Full CRUD Control)
  editingInvoice: Invoice | null;
  setEditingInvoice: (inv: Invoice | null) => void;
  editingVoucher: Voucher | null;
  setEditingVoucher: (v: Voucher | null) => void;

  // Actions
  addInvoice: (invoice: Omit<Invoice, 'id' | 'invoiceNumber'> & { invoiceNumber?: string }) => Invoice;
  updateInvoice: (updated: Invoice) => boolean;
  deleteInvoice: (id: string) => boolean;
  postOrApproveInvoice: (invoiceId: string, targetStatus: 'posted' | 'approved') => { ok: boolean; message: string };
  createInvoiceAdjustment: (
    invoice: Invoice,
    reason: string,
    adjustmentAmount: number,
    adjType: 'credit_note' | 'debit_note'
  ) => JournalEntry;
  addVoucher: (voucher: Omit<Voucher, 'id' | 'voucherNumber'> & { voucherNumber?: string }) => Voucher;
  updateVoucher: (updated: Voucher) => boolean;
  deleteVoucher: (id: string) => boolean;
  postOrApproveVoucher: (voucherId: string, targetStatus: 'posted' | 'approved') => { ok: boolean; message: string };
  addProduct: (product: Omit<ProductItem, 'id'>) => ProductItem;
  updateProduct: (product: ProductItem) => void;
  deleteProduct: (id: string) => void;
  toggleProductActive: (productId: string) => void;
  addWarehouseTransfer: (transfer: Omit<StockTransfer, 'id' | 'date'> & { requireApproval?: boolean }) => void;
  addJournalEntry: (entry: Omit<JournalEntry, 'id' | 'entryNumber'> & { entryNumber?: string }) => JournalEntry;
  updateJournalEntry: (updated: JournalEntry) => boolean;
  deleteJournalEntry: (id: string) => boolean;
  postOrApproveJournalEntry: (entryId: string, targetStatus: 'posted' | 'approved') => { ok: boolean; message: string };
  reconcileAccountBalance: (params: {
    accountId: string;
    targetBalanceYER: number;
    reason: string;
    adjustmentCategory: 'fx_rounding' | 'settlement_discount' | 'balance_audit';
  }) => { ok: boolean; message: string };
  addQuote: (quote: Omit<CommercialQuote, 'id' | 'quoteNumber'>) => CommercialQuote;
  updateQuoteStatus: (id: string, status: QuoteStatus) => void;
  convertQuoteToInvoice: (quoteId: string) => Invoice | null;
  addInstallment: (inst: Omit<InstallmentRecord, 'id' | 'referenceNumber'>) => InstallmentRecord;
  payInstallment: (instId: string) => void;
  addCoupon: (coupon: Omit<PromoCoupon, 'id' | 'usageCount'>) => PromoCoupon;
  toggleCouponStatus: (id: string) => void;
  incrementCouponUsage: (code: string) => void;
  addProductBatch: (batch: Omit<ProductBatchInfo, 'id'>) => ProductBatchInfo;
  removeProductBatch: (id: string) => void;
  markNotificationAsRead: (id: string) => void;
  clearAllNotifications: () => void;
  notificationPermission: BrowserNotificationPermission;
  enableVoucherBackgroundNotifications: () => Promise<{
    ok: boolean;
    permission: BrowserNotificationPermission;
    message: string;
  }>;
  sendTestVoucherNotification: () => Promise<boolean>;

  // Warehouse Stock Alerts Management
  warehouseAlerts: WarehouseAlertItem[];
  lastWarehouseScanAt: string | null;
  markWarehouseAlertRead: (alertKey: string) => void;
  toggleWarehouseAlertRead: (alertKey: string) => void;
  dismissWarehouseAlert: (alertKey: string) => void;
  clearHandledWarehouseAlerts: () => number;
  clearAllWarehouseAlerts: () => number;
  rescanWarehouseAlerts: () => { totalFound: number; criticalCount: number; scannedAt: string };
  applyStockAuditAdjustments: (
    entries: Array<{ productId: string; actualQty: number }>,
    reason?: string
  ) => { modifiedCount: number; message: string };

  // Firebase Auth & Cloud Sync
  firebaseUser: User | null;
  authReady: boolean;
  activeAuthProvider: 'google' | 'facebook' | null;
  effectiveAvatarUrl: string | null;
  effectiveDisplayName: string;
  linkedGoogleAccounts: LinkedGoogleAccount[];
  addGoogleAccount: () => Promise<{
    ok: boolean;
    account?: LinkedGoogleAccount;
    message: string;
  }>;
  switchToGoogleAccount: (uid: string) => Promise<{ ok: boolean; message: string }>;
  removeLinkedGoogleAccount: (uid: string) => Promise<{ ok: boolean; message: string }>;
  backupToGoogleAccount: (
    uid: string
  ) => Promise<{ ok: boolean; message: string; backupAt?: string }>;
  signInWithGoogle: () => Promise<void>;
  signInWithFacebook: () => Promise<void>;
  switchAuthAccount: (provider: 'google' | 'facebook') => Promise<void>;
  signOutGoogle: () => Promise<void>;
  updatePersonalAccount: (params: {
    displayName?: string;
    avatarFile?: File | null;
  }) => Promise<{ ok: boolean; message: string }>;
  revokeDeviceSession: (deviceId: string) => Promise<{ ok: boolean; message: string }>;
  settingsUnlocked: boolean;
  unlockSettingsWithPin: (pin: string) => boolean;
  lockSettingsPanel: () => void;
  isSyncing: boolean;
  lastSynced: string;
  cloudError: string | null;
  cloudCounts: {
    invoicesCount: number;
    itemsCount: number;
    transactionsCount: number;
    chartAccountsCount: number;
  } | null;
  triggerSync: () => Promise<void>;
  isOnline: boolean;
  pendingCloudSync: boolean;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'offline' | 'error';
  subscriptionCheckMessage: string | null;
  lastCloudRevision: number;
  refreshCloudWorkspaceNow: () => Promise<{ ok: boolean; message: string }>;
  cloudBackupInfo: CloudBackupRecordInfo | null;
  saveCloudBackupNow: () => Promise<{ ok: boolean; message: string; backupAt?: string }>;
  fetchCloudBackupPreview: () => Promise<{
    ok: boolean;
    data: CloudBackupRecordInfo | null;
    message?: string;
  }>;
  restoreFromCloudBackup: () => Promise<{ ok: boolean; message: string }>;

  // Modals visibility
  modalState: {
    newSale: boolean;
    newPurchase: boolean;
    newVoucher: boolean;
    voucherDefaultType?: 'receipt' | 'payment';
    newProduct: boolean;
    editingProduct: ProductItem | null;
    stockTransfer: boolean;
    newJournal: boolean;
    shareData: boolean;
    cloudSync: boolean;
    generalSettings: boolean;
    bluetoothPrinter: boolean;
    globalSearch: boolean;
    invoicePreview: Invoice | null;
    voucherPreview: Voucher | null;
    barcodeLabel: ProductItem | null;
    customerStatement: AccountParty | null;
    quickExchangeRate: boolean;
    accountReconciliation: boolean;
    personalAccount: boolean;
    accountSwitcher: boolean;
    transactionJournal: {
      sourceRef: string;
      title?: string;
      txDate?: string;
      partyName?: string;
      amount?: number;
      currencySymbol?: string;
    } | null;
  };
  openModal: (modal: keyof AppContextType['modalState'], extra?: any) => void;
  closeModal: (modal: keyof AppContextType['modalState']) => void;

  // Drawer
  isDrawerOpen: boolean;
  setIsDrawerOpen: (open: boolean) => void;

  // Backup / Reset & Advanced 100 Tools Support
  archivedProducts: ProductItem[];
  restoreArchivedProduct: (id: string) => void;
  archivedAccounts: AccountParty[];
  restoreArchivedAccount: (id: string) => void;
  invoiceDrafts: InvoiceDraftRecord[];
  saveInvoiceDraft: (draft: Omit<InvoiceDraftRecord, 'id' | 'savedAt'>) => InvoiceDraftRecord;
  deleteInvoiceDraft: (id: string) => void;
  errorLogs: SystemErrorLogEntry[];
  clearErrorLogs: () => void;
  recordErrorLog: (source: string, message: string, stack?: string) => void;
  bulkAdjustProductPrices: (
    percent: number,
    target: 'salePrice' | 'wholesalePrice' | 'costPrice' | 'all'
  ) => number;
  bulkImportProducts: (items: Array<Omit<ProductItem, 'id'>>) => number;
  bulkImportAccounts: (items: Array<Omit<AccountParty, 'id'>>) => number;
  recalculateAllBalances: () => {
    updatedAccounts: number;
    updatedWarehouses: number;
    message: string;
  };
  repairDatabaseIntegrity: () => { fixedLinks: number; message: string };
  compressDatabaseSnapshots: () => Promise<{
    removedCount: number;
    freedKb: string;
    message: string;
  }>;
  exportDatabaseJson: () => string;
  importDatabaseJson: (json: string) => boolean;
  quickBackupToPhone: () => Promise<{ ok: boolean; message: string }>;
  resetToDefaults: () => void;
  factoryResetAll: () => void;
  loadDemoData: () => void;

  // 50 New Advanced Tools State & Actions
  toggleCurrencyRateLock: (code: CurrencyCode) => void;
  mergeProducts: (sourceId: string, targetId: string) => { ok: boolean; message: string };
  urgentStockAdjustment: (productId: string, newQty: number, reason: string) => { ok: boolean; message: string };
  custodyRecords: EmployeeCustodyRecord[];
  issueEmployeeCustody: (rec: Omit<EmployeeCustodyRecord, 'id' | 'referenceNumber' | 'settledAmountYER' | 'status'>) => EmployeeCustodyRecord;
  settleEmployeeCustody: (id: string, amountYER: number, notes?: string) => { ok: boolean; message: string };
  deleteEmployeeCustody: (id: string) => void;
  customSubAccounts: CustomSubAccount[];
  addCustomSubAccount: (acc: Omit<CustomSubAccount, 'id' | 'createdAt'>) => { ok: boolean; message: string; account?: CustomSubAccount };
  deleteCustomSubAccount: (id: string) => void;
  archivedJournalEntries: JournalEntry[];
  archiveOldJournalEntries: (cutoffDate: string) => { archivedCount: number; message: string };
  restoreArchivedJournals: () => number;
  findDraftByHoldBarcode: (code: string) => InvoiceDraftRecord | null;
  resumingDraft: InvoiceDraftRecord | null;
  setResumingDraft: (d: InvoiceDraftRecord | null) => void;
  runFullDatabaseMaintenance: () => Promise<{ ok: boolean; message: string }>;
  sendBackupToTelegram: () => Promise<{ ok: boolean; message: string }>;

  // === الأدوات الـ 50 الجديدة المربوطة بجذور النظام ===
  // 1-10: المبيعات والحجوزات وسلة المحذوفات والدمج
  stockReservations: StockReservation[];
  addStockReservation: (res: Omit<StockReservation, 'id' | 'reservationNumber' | 'createdAt' | 'expiresAt' | 'status'>) => StockReservation;
  cancelStockReservation: (id: string) => void;
  resumingReservation: StockReservation | null;
  setResumingReservation: (res: StockReservation | null) => void;
  convertReservationToSale: (reservationId: string) => void;
  getReservedQtyForProduct: (productId: string) => number;
  updateInvoiceDeliveryStatus: (invoiceId: string, status: NonNullable<import('../types').Invoice['deliveryStatus']>) => void;
  deletedInvoices: DeletedInvoiceRecord[];
  restoreDeletedInvoice: (deletedRecordId: string) => { ok: boolean; message: string };
  permanentlyDeleteInvoice: (deletedRecordId: string) => void;
  mergeCustomerInvoices: (invoiceIds: string[]) => { ok: boolean; message: string; mergedInvoice?: Invoice };

  // 11-20: المشتريات وسلسلة الإمداد
  purchaseOrders: PurchaseOrder[];
  addPurchaseOrder: (po: Omit<PurchaseOrder, 'id' | 'poNumber'>) => PurchaseOrder;
  updatePurchaseOrderStatus: (id: string, status: PurchaseOrder['status']) => void;
  draftPurchaseFromPO: PurchaseOrder | null;
  setDraftPurchaseFromPO: (po: PurchaseOrder | null) => void;
  convertPOToPurchaseInvoice: (poId: string) => void;
  supplierEvaluations: SupplierEvaluation[];
  addSupplierEvaluation: (ev: Omit<SupplierEvaluation, 'id' | 'evaluatedAt' | 'overallScore'>) => SupplierEvaluation;
  deleteSupplierEvaluation: (id: string) => void;
  supplierContracts: SupplierContract[];
  addSupplierContract: (c: Omit<SupplierContract, 'id' | 'contractNumber' | 'status'>) => SupplierContract;
  renewSupplierContract: (id: string) => void;
  deleteSupplierContract: (id: string) => void;
  consignmentRecords: ConsignmentRecord[];
  addConsignmentRecord: (c: Omit<ConsignmentRecord, 'id' | 'consignmentNumber' | 'qtySold' | 'settledAmount' | 'status'>) => ConsignmentRecord;
  settleConsignmentAmount: (id: string, amountYER: number) => { ok: boolean; message: string };
  deleteConsignmentRecord: (id: string) => void;

  // 21-30: هندسة المخزون والتوالف والسيريال واعتماد التحويلات
  serialRecords: ProductSerialRecord[];
  addProductSerials: (productId: string, serials: string[]) => { added: number; message: string };
  updateSerialStatus: (serialId: string, status: ProductSerialRecord['status'], invoiceNumber?: string) => void;
  deleteProductSerial: (serialId: string) => void;
  writeOffDamagedStock: (params: { productId: string; quantity: number; reason: string }) => { ok: boolean; message: string };
  approveWarehouseTransfer: (transferId: string) => { ok: boolean; message: string };
  rejectWarehouseTransfer: (transferId: string) => void;

  // 31-40: الصناديق والشيكات والموازنات والقبض الجماعي
  cheques: ChequeRecord[];
  addCheque: (chq: Omit<ChequeRecord, 'id' | 'status'>) => ChequeRecord;
  updateChequeStatus: (id: string, status: ChequeRecord['status']) => { ok: boolean; message: string };
  deleteCheque: (id: string) => void;
  monthlyBudgets: MonthlyBudgetItem[];
  upsertMonthlyBudget: (category: string, categoryLabel: string, budgetLimitYER: number) => void;
  deleteMonthlyBudget: (id: string) => void;
  fixedExpenses: FixedOperatingExpense[];
  addFixedExpense: (exp: Omit<FixedOperatingExpense, 'id'>) => FixedOperatingExpense;
  toggleFixedExpense: (id: string) => void;
  deleteFixedExpense: (id: string) => void;
  transferExcessDrawerToVault: (drawerId: string, targetVaultId?: string) => { ok: boolean; message: string };
  submitBatchReceiptVoucher: (params: {
    entries: Array<{ partyName: string; amount: number; notes?: string }>;
    sourceAccount: string;
    currencyCode: CurrencyCode;
    currencySymbol: string;
    date: string;
  }) => { ok: boolean; count: number; message: string };

  // 41-50: الأمن السيبراني والخصوصية وإعادة التهيئة الموجهة
  failedPinAttempts: FailedPinAttempt[];
  dismissFailedPinAlerts: () => void;
  togglePrivacyMask: () => void;
  selectiveFactoryReset: (options: { keepProducts: boolean; zeroProductQuantities: boolean; keepAccounts: boolean }) => void;

  // === منظومة الـ 10 ميزات المتكاملة الجديدة ===
  operatingExpenses: OperatingExpenseRecord[];
  addOperatingExpense: (
    exp: Omit<OperatingExpenseRecord, 'id' | 'createdAt' | 'voucherId' | 'voucherNumber'> & {
      createVoucher?: boolean;
    }
  ) => OperatingExpenseRecord;
  deleteOperatingExpense: (id: string) => void;

  employees: EmployeeProfile[];
  addEmployee: (emp: Omit<EmployeeProfile, 'id'>) => EmployeeProfile;
  updateEmployee: (emp: EmployeeProfile) => void;
  deleteEmployee: (id: string) => void;
  payEmployeeSalary: (params: {
    employeeId: string;
    commissionsYER: number;
    bonusYER: number;
    deductionsYER: number;
    drawerName: string;
    notes?: string;
  }) => { ok: boolean; voucherNumber?: string; message: string };

  productBundles: ProductBundle[];
  addProductBundle: (bundle: Omit<ProductBundle, 'id' | 'createdAt'>) => ProductBundle;
  updateProductBundle: (bundle: ProductBundle) => void;
  deleteProductBundle: (id: string) => void;
  sellProductBundle: (params: {
    bundleId: string;
    customerName: string;
    paymentMethod: 'cash' | 'credit';
    currencyCode: CurrencyCode;
    warehouseId?: string;
  }) => { ok: boolean; invoice?: Invoice; message: string };

  fxConversions: FxConversionRecord[];
  recordFxConversion: (params: {
    fromDrawerId?: string;
    toDrawerId?: string;
    fromCurrencyCode: CurrencyCode;
    toCurrencyCode: CurrencyCode;
    fromAmount: number;
    exchangeRate: number;
    notes?: string;
  }) => { ok: boolean; record?: FxConversionRecord; message: string };
  deleteFxConversion: (id: string) => void;

  fixedAssets: FixedAssetRecord[];
  addFixedAsset: (asset: Omit<FixedAssetRecord, 'id' | 'assetCode'>) => FixedAssetRecord;
  updateFixedAsset: (asset: FixedAssetRecord) => void;
  deleteFixedAsset: (id: string) => void;

  serviceTickets: ServiceTicketRecord[];
  addServiceTicket: (
    ticket: Omit<ServiceTicketRecord, 'id' | 'ticketNumber' | 'createdAt'>
  ) => ServiceTicketRecord;
  updateServiceTicket: (ticket: ServiceTicketRecord) => void;
  deleteServiceTicket: (id: string) => void;
  settleServiceTicketPayment: (
    ticketId: string,
    drawerName: string
  ) => { ok: boolean; voucherNumber?: string; message: string };

  commercialTasks: CommercialTaskRecord[];
  addCommercialTask: (
    task: Omit<CommercialTaskRecord, 'id' | 'createdAt' | 'status'>
  ) => CommercialTaskRecord;
  toggleCommercialTaskStatus: (id: string) => void;
  deleteCommercialTask: (id: string) => void;

  // === 5 ميزات تجارية متقدمة جديدة ===
  seasonalPromotions: SeasonalPromotion[];
  addSeasonalPromotion: (
    promo: Omit<SeasonalPromotion, 'id' | 'usageCount'>
  ) => SeasonalPromotion;
  toggleSeasonalPromotion: (id: string) => void;
  deleteSeasonalPromotion: (id: string) => void;
  applyPromotionQuickSale: (params: {
    promoId: string;
    productId?: string;
    quantity: number;
    customerName: string;
    currencyCode: CurrencyCode;
    paymentMethod: 'cash' | 'credit';
  }) => { ok: boolean; invoice?: Invoice; message: string };

  wholesaleOrders: WholesaleDistributionOrder[];
  addWholesaleOrder: (
    order: Omit<WholesaleDistributionOrder, 'id' | 'orderNumber'>
  ) => WholesaleDistributionOrder;
  updateWholesaleOrderStatus: (
    id: string,
    status: WholesaleDistributionOrder['status']
  ) => void;
  deleteWholesaleOrder: (id: string) => void;
  convertWholesaleOrderToInvoice: (
    orderId: string
  ) => { ok: boolean; invoice?: Invoice; message: string };

  giftCards: GiftCardRecord[];
  issueGiftCard: (params: {
    holderName: string;
    holderPhone?: string;
    initialAmountYER: number;
    currencyCode: CurrencyCode;
    expiryDate: string;
    createReceiptVoucher?: boolean;
    drawerName?: string;
  }) => { ok: boolean; card?: GiftCardRecord; message: string };
  redeemGiftCard: (params: {
    cardId: string;
    amountYER: number;
    note?: string;
  }) => { ok: boolean; message: string };
  toggleGiftCardFreeze: (id: string) => void;
  deleteGiftCard: (id: string) => void;

  recurringContracts: RecurringInvoiceContract[];
  addRecurringContract: (
    contract: Omit<RecurringInvoiceContract, 'id' | 'contractNumber' | 'generatedCount'>
  ) => RecurringInvoiceContract;
  toggleRecurringContractStatus: (id: string) => void;
  deleteRecurringContract: (id: string) => void;
  executeRecurringContractNow: (
    contractId: string
  ) => { ok: boolean; invoice?: Invoice; message: string };

  supplierPriceEntries: SupplierPriceEntry[];
  addSupplierPriceEntry: (
    entry: Omit<SupplierPriceEntry, 'id'>
  ) => SupplierPriceEntry;
  deleteSupplierPriceEntry: (id: string) => void;
  quickPurchaseFromSupplier: (params: {
    entryId: string;
    quantity: number;
    paymentMethod: 'cash' | 'credit';
  }) => { ok: boolean; invoice?: Invoice; message: string };

  // شبكة الواي فاي والأجهزة + الاشتراك والوصول عن بُعد
  lanConfig: LanNetworkConfig;
  networkDevices: NetworkDeviceRecord[];
  lanHostInfo: LanHostInfo | null;
  lanConnectionStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  lanConnectionMessage: string;
  updateLanConfig: (updates: Partial<LanNetworkConfig>) => void;
  refreshLanHostInfo: () => Promise<void>;
  addOrPairNetworkDevice: (params: {
    deviceName: string;
    roleMode: DeviceSyncRole;
    pairingCode: string;
    localAddress?: string;
    permissions?: Partial<NetworkDevicePermissions>;
  }) => Promise<{ ok: boolean; device?: NetworkDeviceRecord; message: string }>;
  updateNetworkDevicePermissions: (
    deviceId: string,
    permissions: NetworkDevicePermissions
  ) => Promise<void>;
  removeNetworkDevice: (deviceId: string) => Promise<void>;
  triggerLanSyncNow: (direction?: 'push' | 'pull') => Promise<{ ok: boolean; message: string }>;

  subscription: MerchantSubscriptionRecord;
  subscriptionDaysRemaining: number;
  remoteLiveStatus: {
    connected: boolean;
    invoicesCount: number;
    itemsCount: number;
    lastEventAt?: string;
  };
  activateOrRenewSubscription: (params: {
    planType: SubscriptionPlanType;
    currencyCode: 'YER' | 'SAR' | 'USD';
    activationCode?: string;
    maxDevices?: number;
  }) => Promise<{ ok: boolean; message: string }>;
  updateSubscriptionCurrency: (currencyCode: 'YER' | 'SAR' | 'USD') => Promise<void>;
  toggleRemoteCloudAccess: (enabled: boolean) => Promise<{ ok: boolean; message: string }>;
  toggleAutoCloudSync: (enabled: boolean) => Promise<{ ok: boolean; message: string }>;

  // Multi-Account Isolation & Switching
  activeAccountId: string;
  activeAccountProfile: AppAccountProfile;
  accountsRegistry: AppAccountProfile[];
  switchAppAccountCleanly: (accountId: string, options?: { preSwitchBackup?: boolean }) => Promise<void>;
  createAppAccount: (params: { name: string; provider?: 'local' | 'google' | 'facebook'; email?: string; photoURL?: string }) => AppAccountProfile;
  deleteAppAccount: (accountId: string) => { ok: boolean; message: string };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Migrate legacy un-scoped data to default account once on startup if needed
migrateLegacyDataToDefaultAccountIfNeeded();

// Determine current isolated storage prefix for the active account
const CURRENT_ACCOUNT_ID = getActiveAccountId();
const STORAGE_KEY = getScopedStorageKey(CURRENT_ACCOUNT_ID);

let cleanSlateMigratedInSession = false;
function ensureCleanSlateMigration() {
  if (cleanSlateMigratedInSession || typeof window === 'undefined') return;
  cleanSlateMigratedInSession = true;
  // حماية البيانات: منع أي عملية تنظيف تلقائي للأصناف أو المخازن أو الحسابات
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem('tajer_clean_slate_v2', '1');
  }
}

// قراءة بيانات الأصناف المحفوظة بأمان مع تعدد طبقات الحماية لمنع أي فقدان
function readPersistedProducts(storagePrefix: string, _activeAccId: string): ProductItem[] {
  if (typeof window === 'undefined') return initialProducts;
  try {
    // 1. المفتاح المعزول للحساب النشط
    const primary = localStorage.getItem(`${storagePrefix}_products`);
    if (primary) {
      const parsed = JSON.parse(primary);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // 2. مفتاح الحساب الرئيسي كاحتياط
    const defaultPrefix = getScopedStorageKey('default');
    if (storagePrefix !== defaultPrefix) {
      const defaultSaved = localStorage.getItem(`${defaultPrefix}_products`);
      if (defaultSaved) {
        const parsed = JSON.parse(defaultSaved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
    // 3. مفتاح النظام الكلاسيكي
    const legacy = localStorage.getItem('tajer_soft_db_v1_products');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // 4. النسخة الاحتياطية الشاملة
    const globalBackup = localStorage.getItem('tajer_products_master_backup');
    if (globalBackup) {
      const parsed = JSON.parse(globalBackup);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed reading persisted products:', err);
  }
  return initialProducts;
}

// قراءة بيانات المخازن المحفوظة بأمان مع تعدد طبقات الحماية
function readPersistedWarehouses(storagePrefix: string): Warehouse[] {
  if (typeof window === 'undefined') return initialWarehouses;
  try {
    // 1. المفتاح المعزول للحساب النشط
    const primary = localStorage.getItem(`${storagePrefix}_warehouses`);
    if (primary) {
      const parsed = JSON.parse(primary);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // 2. مفتاح الحساب الرئيسي كاحتياط
    const defaultPrefix = getScopedStorageKey('default');
    if (storagePrefix !== defaultPrefix) {
      const defaultSaved = localStorage.getItem(`${defaultPrefix}_warehouses`);
      if (defaultSaved) {
        const parsed = JSON.parse(defaultSaved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    }
    // 3. مفتاح النظام الكلاسيكي
    const legacy = localStorage.getItem('tajer_soft_db_v1_warehouses');
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // 4. النسخة الاحتياطية الشاملة للمخازن
    const globalBackup = localStorage.getItem('tajer_warehouses_master_backup');
    if (globalBackup) {
      const parsed = JSON.parse(globalBackup);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed reading persisted warehouses:', err);
  }
  return initialWarehouses;
}

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  ensureCleanSlateMigration();
  // Theme state
  const [isDark, setIsDark] = useState<boolean>(() => {
    return localStorage.getItem('tajer_theme') === 'dark';
  });

  const [activeTab, setActiveTabState] = useState<ActiveTab>('home');
  const [openTabsHistory, setOpenTabsHistory] = useState<ActiveTab[]>(['home']);
  const [workspaceTabs, setWorkspaceTabs] = useState<WorkspaceTabEntry[]>([
    { id: 'home', label: DEFAULT_TAB_LABELS.home, tab: 'home', treeNodeId: 'home' },
  ]);
  const [activeWorkspaceTabId, setActiveWorkspaceTabId] = useState<string>('home');
  const [activeTreeNodeId, setActiveTreeNodeId] = useState<string | null>('home');

  const [salesSubView, setSalesSubView] = useState<'new' | 'return' | 'list'>('new');
  const [purchaseSubView, setPurchaseSubView] = useState<'list' | 'new' | 'quotes' | 'return'>('list');
  const [commercialSection, setCommercialSection] = useState<CommercialSection>('pos');
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(null);
  const [warehouseInitialSubTab, setWarehouseInitialSubTab] = useState<
    'inventory' | 'transfers' | 'alerts' | 'audit' | 'price_lists' | 'adjustments' | null
  >(null);
  const [settingsInitialSection, setSettingsInitialSection] = useState<string | null>(null);
  const [operationsInitialTool, setOperationsInitialTool] = useState<OperationsToolId | null>(null);
  const [tradeInitialTool, setTradeInitialTool] = useState<TradeFeatureTabId | null>(null);
  const [vouchersInitialState, setVouchersInitialState] = useState<{
    subView: 'archive' | 'new' | 'expenses' | 'journal' | 'transfer' | 'debit_credit_note';
    type?: 'receipt' | 'payment';
  } | null>(null);
  const [openingBalanceInitialTab, setOpeningBalanceInitialTab] = useState<
    'inventory' | 'parties' | 'treasury_accounts' | 'history' | null
  >(null);
  const [debitCreditInitialConfig, setDebitCreditInitialConfig] = useState<{
    partyType?: 'customer' | 'supplier';
    noteType?: 'debit_note' | 'credit_note';
  } | null>(null);
  const [stockAdjustmentInitialMode, setStockAdjustmentInitialMode] = useState<StockAdjustmentMode | null>(null);
  const [accountsInitialPartyFilter, setAccountsInitialPartyFilter] = useState<{
    mode: 'simple' | 'advanced';
    partyTab: 'all' | 'customer' | 'supplier';
  } | null>(null);
  const [reportsInitialView, setReportsInitialView] = useState<ReportsSubViewId | null>(null);
  const [reportsInitialPartyType, setReportsInitialPartyType] = useState<'all' | 'customer' | 'supplier' | null>(null);
  const [reportsInitialBranchFilter, setReportsInitialBranchFilter] = useState<string | null>(null);
  const [cashClosureInitialFocus, setCashClosureInitialFocus] = useState<'drawers' | 'closure' | null>(null);
  const [costCenterInitialTab, setCostCenterInitialTab] = useState<'tree' | 'pnl' | 'ledger' | null>(null);
  const [costCenterInitialSelectedId, setCostCenterInitialSelectedId] = useState<string | null>(null);
  const [returnsInitialInvoiceId, setReturnsInitialInvoiceId] = useState<string | null>(null);

  const openReturnsForInvoice = (invoiceId: string) => {
    setReturnsInitialInvoiceId(invoiceId);
    setActiveTabState('returns');
    setOpenTabsHistory((prev) => (prev.includes('returns') ? prev : [...prev, 'returns']));
  };

  const applySubConfig = (cfg?: WorkspaceTabSubConfig) => {
    if (!cfg) return;
    if (cfg.returnsInvoiceId !== undefined) setReturnsInitialInvoiceId(cfg.returnsInvoiceId);
    if (cfg.salesSubView) setSalesSubView(cfg.salesSubView);
    if (cfg.purchaseSubView) setPurchaseSubView(cfg.purchaseSubView);
    if (cfg.warehouseSubTab) setWarehouseInitialSubTab(cfg.warehouseSubTab);
    if (cfg.settingsSection) setSettingsInitialSection(cfg.settingsSection);
    if (cfg.vouchersSubView) {
      setVouchersInitialState({ subView: cfg.vouchersSubView, type: cfg.vouchersType });
    }
    if (cfg.openingBalanceTab) setOpeningBalanceInitialTab(cfg.openingBalanceTab);
    if (cfg.debitCreditPartyType || cfg.debitCreditNoteType) {
      setDebitCreditInitialConfig({
        partyType: cfg.debitCreditPartyType,
        noteType: cfg.debitCreditNoteType,
      });
    }
    if (cfg.stockAdjustmentMode) setStockAdjustmentInitialMode(cfg.stockAdjustmentMode);
    if (cfg.costCenterTab) setCostCenterInitialTab(cfg.costCenterTab);
    if (cfg.costCenterSelectedId) setCostCenterInitialSelectedId(cfg.costCenterSelectedId);
    if (cfg.accountsMode || cfg.accountsPartyTab) {
      setAccountsInitialPartyFilter({
        mode: cfg.accountsMode || 'simple',
        partyTab: cfg.accountsPartyTab || 'all',
      });
    }
    if (cfg.reportsView) setReportsInitialView(cfg.reportsView);
    if (cfg.reportsPartyType) setReportsInitialPartyType(cfg.reportsPartyType);
    if (cfg.reportsBranchFilter) setReportsInitialBranchFilter(cfg.reportsBranchFilter);
    if (cfg.cashClosureFocus) setCashClosureInitialFocus(cfg.cashClosureFocus);
  };

  const [isDesktopTreeOpen, setIsDesktopTreeOpen] = useState<boolean>(true);
  const [shouldFocusMobileTree, setShouldFocusMobileTree] = useState<boolean>(false);

  const toggleDesktopTree = () => {
    setIsDesktopTreeOpen((prev) => !prev);
  };

  const openWorkspaceNode = (entry: WorkspaceTabEntry) => {
    applySubConfig(entry.subConfig);
    setActiveTabState(entry.tab);
    setActiveWorkspaceTabId(entry.id);
    setActiveTreeNodeId(entry.treeNodeId || entry.id);
    setOpenTabsHistory((prev) => (prev.includes(entry.tab) ? prev : [...prev, entry.tab]));
    setWorkspaceTabs((prev) => (prev.some((t) => t.id === entry.id) ? prev : [...prev, entry]));
    if (entry.tab === 'home') {
      setIsDesktopTreeOpen(true);
    } else {
      // Auto-collapse tree sidebar and mobile drawer when entering any screen (Onyx behavior)
      setIsDesktopTreeOpen(false);
      setIsDrawerOpen(false);
      setShouldFocusMobileTree(false);
    }
    const isOpeningWideVoucher =
      entry.tab === 'vouchers' &&
      (entry.subConfig?.vouchersSubView === 'new' || entry.subConfig?.vouchersSubView === 'journal');
    if (isOpeningWideVoucher && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      if (viewportModeRef.current === 'mobile') {
        autoWideSourceTabRef.current = 'vouchers';
        setViewportModeRef.current('desktop', { isAutoWide: true });
      } else {
        setDesktopScrollTick((n) => n + 1);
      }
    } else if (
      autoWideSourceTabRef.current &&
      entry.tab !== autoWideSourceTabRef.current
    ) {
      autoWideSourceTabRef.current = null;
      setViewportModeRef.current('mobile');
    } else if (viewportModeRef.current === 'desktop' && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setDesktopScrollTick((n) => n + 1);
    }
  };

  const closeWorkspaceTab = (tabId: string) => {
    if (tabId === 'home') return;
    setWorkspaceTabs((prev) => {
      const next = prev.filter((t) => t.id !== tabId);
      const safeNext: WorkspaceTabEntry[] =
        next.length > 0
          ? next
          : [{ id: 'home', label: DEFAULT_TAB_LABELS.home, tab: 'home', treeNodeId: 'home' }];
      if (activeWorkspaceTabId === tabId) {
        const fallback = safeNext[safeNext.length - 1];
        applySubConfig(fallback.subConfig);
        setActiveTabState(fallback.tab);
        setActiveWorkspaceTabId(fallback.id);
        setActiveTreeNodeId(fallback.treeNodeId || fallback.id);
        if (fallback.tab === 'home') {
          setIsDesktopTreeOpen(true);
          setShouldFocusMobileTree(true);
        }
        if (autoWideSourceTabRef.current && fallback.tab !== autoWideSourceTabRef.current) {
          autoWideSourceTabRef.current = null;
          setViewportModeRef.current('mobile');
        }
      }
      const remainingTabs = Array.from(new Set(safeNext.map((t) => t.tab)));
      setOpenTabsHistory(remainingTabs.length > 0 ? remainingTabs : ['home']);
      return safeNext;
    });
  };

  const returnToTreeHub = () => {
    setActiveTabState('home');
    setActiveWorkspaceTabId('home');
    setActiveTreeNodeId('home');
    setIsDesktopTreeOpen(true);
    setShouldFocusMobileTree(true);
    if (autoWideSourceTabRef.current) {
      autoWideSourceTabRef.current = null;
      setViewportModeRef.current('mobile');
    } else if (viewportModeRef.current === 'desktop') {
      setDesktopScrollTick((n) => n + 1);
    }
  };

  const setActiveTab = (tab: ActiveTab) => {
    setActiveTabState(tab);
    setOpenTabsHistory((prev) => (prev.includes(tab) ? prev : [...prev, tab]));
    setWorkspaceTabs((prev) => {
      const existing = prev.find((t) => t.tab === tab);
      if (existing) {
        setActiveWorkspaceTabId(existing.id);
        setActiveTreeNodeId(existing.treeNodeId || existing.id);
        return prev;
      }
      const created: WorkspaceTabEntry = {
        id: tab,
        label: DEFAULT_TAB_LABELS[tab] || tab,
        tab,
        treeNodeId: tab,
      };
      setActiveWorkspaceTabId(created.id);
      setActiveTreeNodeId(created.treeNodeId || created.id);
      return [...prev, created];
    });
    if (tab === 'home') {
      setIsDesktopTreeOpen(true);
    } else {
      setIsDesktopTreeOpen(false);
      setIsDrawerOpen(false);
      setShouldFocusMobileTree(false);
    }
    if (autoWideSourceTabRef.current && tab !== autoWideSourceTabRef.current) {
      autoWideSourceTabRef.current = null;
      setViewportModeRef.current('mobile');
    } else if (viewportModeRef.current === 'desktop') {
      setDesktopScrollTick((n) => n + 1);
    }
  };

  const closeDesktopTab = (tab: ActiveTab) => {
    if (tab === 'home') return;
    setWorkspaceTabs((prev) => {
      const next = prev.filter((t) => t.tab !== tab);
      return next.length > 0
        ? next
        : [{ id: 'home', label: DEFAULT_TAB_LABELS.home, tab: 'home', treeNodeId: 'home' }];
    });
    setOpenTabsHistory((prev) => {
      const next = prev.filter((t) => t !== tab);
      if (activeTab === tab) {
        const nextTab = next[next.length - 1] || 'home';
        setActiveTabState(nextTab);
        setActiveWorkspaceTabId(nextTab);
        setActiveTreeNodeId(nextTab);
        if (nextTab === 'home') {
          setIsDesktopTreeOpen(true);
          setShouldFocusMobileTree(true);
        }
        if (autoWideSourceTabRef.current && nextTab !== autoWideSourceTabRef.current) {
          autoWideSourceTabRef.current = null;
          setViewportModeRef.current('mobile');
        }
      }
      return next.length > 0 ? next : ['home'];
    });
  };

  const openCommercialSection = (sec: CommercialSection) => {
    setCommercialSection(sec);
    setActiveTab('commercial');
  };
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isReadingMode, setIsReadingMode] = useState(false);
  const toggleReadingMode = () => setIsReadingMode((prev) => !prev);

  const computeAutoDesktopZoom = (): number => {
    if (typeof window === 'undefined') return 1;
    const viewportWidth =
      window.innerWidth || document.documentElement.clientWidth || 1320;
    if (viewportWidth >= 1320) return 1;
    const exact = Math.floor((viewportWidth / 1320) * 1000) / 1000;
    return Math.max(0.24, Math.min(1, exact));
  };

  const [viewportMode, setViewportModeState] = useState<'mobile' | 'desktop'>(() => {
    try {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        localStorage.removeItem('tajer_viewport_mode');
        return 'mobile';
      }
      return localStorage.getItem('tajer_viewport_mode') === 'desktop' ? 'desktop' : 'mobile';
    } catch {
      return 'mobile';
    }
  });
  const [desktopZoom, setDesktopZoomState] = useState<number>(() => {
    try {
      const saved = parseFloat(localStorage.getItem('tajer_desktop_zoom') || '');
      if (Number.isFinite(saved) && saved >= 0.24 && saved <= 1.5) return saved;
    } catch {
      // ignore
    }
    return computeAutoDesktopZoom();
  });
  const [isAutoFitZoom, setIsAutoFitZoom] = useState<boolean>(true);
  const [desktopScrollTick, setDesktopScrollTick] = useState<number>(0);

  const viewportModeRef = useRef<'mobile' | 'desktop'>(viewportMode);
  viewportModeRef.current = viewportMode;
  const autoWideSourceTabRef = useRef<ActiveTab | null>(null);

  const requestRtlScrollReset = useCallback(() => {
    setDesktopScrollTick((n) => n + 1);
  }, []);

  const setViewportMode = useCallback(
    (mode: 'mobile' | 'desktop', options?: { isAutoWide?: boolean }) => {
      // Prevent forcing desktop mode on mobile screens (< 1024px)
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        mode = 'mobile';
      }
      viewportModeRef.current = mode;
      setViewportModeState(mode);
      try {
        if (mode === 'desktop') {
          localStorage.setItem('tajer_viewport_mode', mode);
        } else {
          localStorage.removeItem('tajer_viewport_mode');
        }
      } catch {
        // ignore
      }
      if (mode === 'desktop') {
        if (!options?.isAutoWide) {
          autoWideSourceTabRef.current = null;
        }
        setIsDrawerOpen(false);
        const fit = computeAutoDesktopZoom();
        setDesktopZoomState(fit);
        setIsAutoFitZoom(true);
        try {
          localStorage.setItem('tajer_desktop_zoom', String(fit));
        } catch {
          // ignore
        }
        setDesktopScrollTick((n) => n + 1);
      } else {
        autoWideSourceTabRef.current = null;
      }
    },
    []
  );

  const setViewportModeRef = useRef(setViewportMode);
  setViewportModeRef.current = setViewportMode;

  const triggerWideScreenFit = useCallback(
    (sourceTab?: ActiveTab) => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        return;
      }
      if (viewportModeRef.current === 'mobile') {
        if (sourceTab) {
          autoWideSourceTabRef.current = sourceTab;
        }
        setViewportMode('desktop', { isAutoWide: Boolean(sourceTab) });
      } else {
        const fit = computeAutoDesktopZoom();
        setDesktopZoomState(fit);
        setIsAutoFitZoom(true);
        setDesktopScrollTick((n) => n + 1);
      }
    },
    [setViewportMode]
  );

  const toggleViewportMode = useCallback(() => {
    setViewportMode(viewportMode === 'desktop' ? 'mobile' : 'desktop');
  }, [viewportMode, setViewportMode]);

  const setDesktopZoom = useCallback((nextZoom: number) => {
    const clamped = Math.max(0.24, Math.min(1.5, Math.round(nextZoom * 1000) / 1000));
    setDesktopZoomState(clamped);
    setIsAutoFitZoom(false);
    try {
      localStorage.setItem('tajer_desktop_zoom', String(clamped));
    } catch {
      // ignore
    }
  }, []);

  const fitDesktopViewport = useCallback(() => {
    const fit = computeAutoDesktopZoom();
    setDesktopZoomState(fit);
    setIsAutoFitZoom(true);
    try {
      localStorage.setItem('tajer_desktop_zoom', String(fit));
    } catch {
      // ignore
    }
    setDesktopScrollTick((n) => n + 1);
  }, []);

  const isDesktopViewportMode =
    viewportMode === 'desktop' && typeof window !== 'undefined' && window.innerWidth >= 1024;

  useEffect(() => {
    const handleCheckMobile = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        if (viewportModeRef.current !== 'mobile') {
          setViewportModeRef.current('mobile');
        }
        try {
          localStorage.removeItem('tajer_viewport_mode');
        } catch {}
      }
    };
    handleCheckMobile();
    window.addEventListener('resize', handleCheckMobile);
    window.addEventListener('orientationchange', handleCheckMobile);
    return () => {
      window.removeEventListener('resize', handleCheckMobile);
      window.removeEventListener('orientationchange', handleCheckMobile);
    };
  }, []);

  useEffect(() => {
    if (!isDesktopViewportMode || !isAutoFitZoom) return;
    const onResize = () => {
      const fit = computeAutoDesktopZoom();
      setDesktopZoomState(fit);
      setDesktopScrollTick((n) => n + 1);
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, [isDesktopViewportMode, isAutoFitZoom]);

  useEffect(() => {
    setIsReadingMode(false);
  }, [activeTab, salesSubView, purchaseSubView]);

  // Currencies (Unified Base: YER)
  const [currencies, setCurrencies] = useState<Currency[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_currencies`);
    const migrated = localStorage.getItem('tajer_yer_base_migrated_v1');
    if (saved) {
      try {
        const parsed: Currency[] = JSON.parse(saved);
        if (!migrated || !parsed.find((c) => c.code === 'YER' && c.isBase)) {
          localStorage.setItem('tajer_yer_base_migrated_v1', '1');
          return initialCurrencies;
        }
        return parsed;
      } catch {
        return initialCurrencies;
      }
    }
    localStorage.setItem('tajer_yer_base_migrated_v1', '1');
    return initialCurrencies;
  });
  const [selectedCurrency, setSelectedCurrency] = useState<CurrencyCode>('YER');

  // مؤشر اكتمال قراءة التخزين المحلي لمنع أي تجاوز أثناء التهيئة (Hydration Protection)
  const [isStorageLoaded, setIsStorageLoaded] = useState<boolean>(false);

  useEffect(() => {
    setIsStorageLoaded(true);
  }, []);

  const [products, setProducts] = useState<ProductItem[]>(() => {
    return readPersistedProducts(STORAGE_KEY, CURRENT_ACCOUNT_ID);
  });

  const [warehouses, setWarehouses] = useState<Warehouse[]>(() => {
    return readPersistedWarehouses(STORAGE_KEY);
  });

  const defaultBranchesSeed = (): BranchRecord[] => {
    const nowIso = new Date().toISOString();
    return [
      {
        id: 'branch-1',
        code: '01',
        name: 'الفرع 1 - المركز الرئيسي',
        location: '',
        phone: '',
        managerName: '',
        defaultWarehouseId: '',
        defaultCashDrawerId: '',
        isMain: true,
        isActive: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'branch-2',
        code: '02',
        name: 'الفرع 2',
        location: '',
        phone: '',
        managerName: '',
        defaultWarehouseId: '',
        defaultCashDrawerId: '',
        isMain: false,
        isActive: true,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
  };

  const [branches, setBranches] = useState<BranchRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_branches`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback to default two branches
    }
    return defaultBranchesSeed();
  });

  const [activeBranchId, setActiveBranchId] = useState<string>(() => {
    try {
      return localStorage.getItem(`${STORAGE_KEY}_active_branch_id`) || 'branch-1';
    } catch {
      return 'branch-1';
    }
  });

  const [invoices, setInvoices] = useState<Invoice[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_invoices`);
    if (!saved) return initialInvoices;
    try {
      return JSON.parse(saved);
    } catch {
      return initialInvoices;
    }
  });

  const [vouchers, setVouchers] = useState<Voucher[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_vouchers`);
    if (!saved) return initialVouchers;
    try {
      return JSON.parse(saved);
    } catch {
      return initialVouchers;
    }
  });

  const [accounts, setAccounts] = useState<AccountParty[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_accounts`);
    if (!saved) return initialAccounts;
    try {
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : initialAccounts;
    } catch {
      return initialAccounts;
    }
  });

  const [transfers, setTransfers] = useState<StockTransfer[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_transfers`);
    return saved ? JSON.parse(saved) : [];
  });

  const [journalEntries, setJournalEntries] = useState<JournalEntry[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_journals`);
    return saved ? JSON.parse(saved) : initialJournalEntries;
  });

  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_notifications`);
    return saved ? JSON.parse(saved) : initialNotifications;
  });

  const [quotes, setQuotes] = useState<CommercialQuote[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_quotes`);
    return saved ? JSON.parse(saved) : initialQuotes;
  });

  const [supplierQuotes, setSupplierQuotes] = useState<SupplierQuote[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_supplier_quotes`);
    return saved ? JSON.parse(saved) : initialSupplierQuotes;
  });
  const [draftPurchaseFromQuote, setDraftPurchaseFromQuote] = useState<SupplierQuote | null>(null);

  const [installments, setInstallments] = useState<InstallmentRecord[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_installments`);
    return saved ? JSON.parse(saved) : initialInstallments;
  });

  const [coupons, setCoupons] = useState<PromoCoupon[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_coupons`);
    return saved ? JSON.parse(saved) : initialCoupons;
  });

  const [batches, setBatches] = useState<ProductBatchInfo[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_batches`);
    return saved ? JSON.parse(saved) : initialBatches;
  });

  const [cashDrawers, setCashDrawers] = useState<CashDrawer[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_cash_drawers`);
    return saved ? JSON.parse(saved) : initialCashDrawers;
  });

  const [cashAccountTransfers, setCashAccountTransfers] = useState<CashAccountTransferRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_cash_account_transfers`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [openingBalances, setOpeningBalances] = useState<OpeningBalanceRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_opening_balances`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [stockAdjustmentVouchers, setStockAdjustmentVouchers] = useState<StockAdjustmentVoucher[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_stock_adjustment_vouchers`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [debitCreditNotes, setDebitCreditNotes] = useState<DebitCreditNoteRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_debit_credit_notes`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [costCenters, setCostCenters] = useState<CostCenterRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_cost_centers`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [dailyClosures, setDailyClosures] = useState<DailyClosureRecord[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_daily_closures`);
    return saved ? JSON.parse(saved) : initialDailyClosures;
  });

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_audit_logs`);
    return saved ? JSON.parse(saved) : initialAuditLogs;
  });

  const [rolePermissions, setRolePermissions] = useState<UserPermissionRole[]>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_role_permissions`);
    return saved ? JSON.parse(saved) : initialRolePermissions;
  });

  const [systemUsers, setSystemUsers] = useState<SystemUserAccount[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_system_users`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [securitySettings, setSecuritySettings] = useState<SecuritySettings>(() => {
    const saved = localStorage.getItem(`${STORAGE_KEY}_security_settings`);
    if (!saved) return defaultSecuritySettings;
    try {
      return { ...defaultSecuritySettings, ...JSON.parse(saved) };
    } catch {
      return defaultSecuritySettings;
    }
  });

  const [deviceUsers, setDeviceUsers] = useState<DeviceUser[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_device_users`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
      if (
        securitySettings.deviceUsers &&
        Array.isArray(securitySettings.deviceUsers) &&
        securitySettings.deviceUsers.length > 0
      ) {
        return securitySettings.deviceUsers;
      }
    } catch (e) {
      console.warn('Failed reading device users', e);
    }
    return defaultDeviceUsers;
  });

  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    if (
      typeof window !== 'undefined' &&
      (window.location.search.includes('lock=1') || window.location.hash === '#lock')
    ) {
      return true;
    }
    try {
      const savedStore = localStorage.getItem(`${STORAGE_KEY}_store_settings`);
      if (savedStore) {
        const parsed = JSON.parse(savedStore);
        if (parsed.requirePasswordOnLogin) return true;
      }
    } catch {
      // ignore
    }
    return Boolean(
      (securitySettings.pinEnabled && securitySettings.autoLockOnStart) ||
      securitySettings.requirePasswordOnLogin
    );
  });

  // Store Settings & Branding
  const [storeSettings, setStoreSettings] = useState<StoreSettings>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_store_settings`);
      if (saved) {
        return { ...defaultStoreSettings, ...JSON.parse(saved) };
      }
      const backup = localStorage.getItem('tajer_store_settings_master_backup');
      if (backup) {
        return { ...defaultStoreSettings, ...JSON.parse(backup) };
      }
    } catch (e) {
      console.warn('Failed reading store settings', e);
    }
    return defaultStoreSettings;
  });

  // Multi-Company Profiles & Isolation
  const [companies, setCompanies] = useState<CompanyProfile[]>(() => {
    try {
      const saved = localStorage.getItem('tajer_companies_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    const nowIso = new Date().toISOString();
    return [
      {
        id: 'company-default',
        name: defaultStoreSettings.storeName || 'تاجر سوفت',
        activityType: 'تجارة عامة وتوريدات',
        defaultCurrency: defaultStoreSettings.defaultCurrency || 'YER',
        vatNumber: defaultStoreSettings.vatNumber || '',
        commercialRegister: defaultStoreSettings.crNumber || '',
        phone: defaultStoreSettings.phone || '',
        address: defaultStoreSettings.address || '',
        logoUrl: defaultStoreSettings.logoUrl || '',
        userId: 'local',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];
  });

  const [activeCompanyId, setActiveCompanyId] = useState<string>(() => {
    try {
      return localStorage.getItem('tajer_active_company_id_v1') || 'company-default';
    } catch {
      return 'company-default';
    }
  });

  const activeCompany: CompanyProfile = useMemo(() => {
    return (
      companies.find((c) => c.id === activeCompanyId) ||
      companies[0] || {
        id: 'company-default',
        name: storeSettings.storeName || 'تاجر سوفت',
        activityType: 'تجارة عامة',
        defaultCurrency: storeSettings.defaultCurrency || 'YER',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    );
  }, [companies, activeCompanyId, storeSettings.storeName, storeSettings.defaultCurrency]);

  useEffect(() => {
    try {
      localStorage.setItem('tajer_companies_v1', JSON.stringify(companies));
    } catch {
      // ignore
    }
  }, [companies]);

  useEffect(() => {
    try {
      localStorage.setItem('tajer_active_company_id_v1', activeCompanyId);
    } catch {
      // ignore
    }
  }, [activeCompanyId]);

  // Archives, Drafts & Error Logs (Tools #22, #47, #65, #99)
  const [archivedProducts, setArchivedProducts] = useState<ProductItem[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_archived_products`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [archivedAccounts, setArchivedAccounts] = useState<AccountParty[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_archived_accounts`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [invoiceDrafts, setInvoiceDrafts] = useState<InvoiceDraftRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_invoice_drafts`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [errorLogs, setErrorLogs] = useState<SystemErrorLogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_error_logs`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [custodyRecords, setCustodyRecords] = useState<EmployeeCustodyRecord[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_custody_records`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [customSubAccounts, setCustomSubAccounts] = useState<CustomSubAccount[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_custom_sub_accounts`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [archivedJournalEntries, setArchivedJournalEntries] = useState<JournalEntry[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_archived_journals`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [resumingDraft, setResumingDraft] = useState<InvoiceDraftRecord | null>(null);

  // === حالات الأدوات الـ 50 الجديدة ===
  const [stockReservations, setStockReservations] = useState<StockReservation[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_stock_reservations`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [resumingReservation, setResumingReservation] = useState<StockReservation | null>(null);

  const [deletedInvoices, setDeletedInvoices] = useState<DeletedInvoiceRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_deleted_invoices`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_purchase_orders`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [draftPurchaseFromPO, setDraftPurchaseFromPO] = useState<PurchaseOrder | null>(null);

  const [supplierEvaluations, setSupplierEvaluations] = useState<SupplierEvaluation[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_supplier_evaluations`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [supplierContracts, setSupplierContracts] = useState<SupplierContract[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_supplier_contracts`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [consignmentRecords, setConsignmentRecords] = useState<ConsignmentRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_consignments`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [serialRecords, setSerialRecords] = useState<ProductSerialRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_product_serials`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [cheques, setCheques] = useState<ChequeRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_cheques`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [monthlyBudgets, setMonthlyBudgets] = useState<MonthlyBudgetItem[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_monthly_budgets`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [fixedExpenses, setFixedExpenses] = useState<FixedOperatingExpense[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_fixed_expenses`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [failedPinAttempts, setFailedPinAttempts] = useState<FailedPinAttempt[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_failed_pins`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [warehouseVarianceAlerts, setWarehouseVarianceAlerts] = useState<WarehouseVarianceAlertRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_wh_variance_alerts`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [warehouseAlertsReadKeys, setWarehouseAlertsReadKeys] = useState<string[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_wh_alerts_read`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [warehouseAlertsDismissedKeys, setWarehouseAlertsDismissedKeys] = useState<string[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_wh_alerts_dismissed`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  const [lastWarehouseScanAt, setLastWarehouseScanAt] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`${STORAGE_KEY}_wh_alerts_scan_at`);
    } catch { return null; }
  });

  // 10 New Integrated ERP Modules State (Clean Slate [])
  const [operatingExpenses, setOperatingExpenses] = useState<OperatingExpenseRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_operating_expenses`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [employees, setEmployees] = useState<EmployeeProfile[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_employees`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [productBundles, setProductBundles] = useState<ProductBundle[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_product_bundles`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [fxConversions, setFxConversions] = useState<FxConversionRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_fx_conversions`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [fixedAssets, setFixedAssets] = useState<FixedAssetRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_fixed_assets`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [serviceTickets, setServiceTickets] = useState<ServiceTicketRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_service_tickets`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [commercialTasks, setCommercialTasks] = useState<CommercialTaskRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_commercial_tasks`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  // 5 New Commerce / Trade Features State (Clean Slate [])
  const [seasonalPromotions, setSeasonalPromotions] = useState<SeasonalPromotion[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_seasonal_promotions`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [wholesaleOrders, setWholesaleOrders] = useState<WholesaleDistributionOrder[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_wholesale_orders`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [giftCards, setGiftCards] = useState<GiftCardRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_gift_cards`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [recurringContracts, setRecurringContracts] = useState<RecurringInvoiceContract[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_recurring_contracts`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });
  const [supplierPriceEntries, setSupplierPriceEntries] = useState<SupplierPriceEntry[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_supplier_price_entries`);
      return s ? JSON.parse(s) : [];
    } catch { return []; }
  });

  // شبكة الواي فاي والأجهزة + الاشتراك والوصول عن بُعد
  const [lanConfig, setLanConfig] = useState<LanNetworkConfig>(() => {
    const fallbackId = `dev-${Math.random().toString(36).slice(2, 9)}`;
    const defaultCfg: LanNetworkConfig = {
      enabled: false,
      roleMode: 'primary',
      deviceId: fallbackId,
      deviceName: 'الجهاز الرئيسي - الكاشير',
      pairingCode: String(Math.floor(100000 + Math.random() * 899999)),
      hostAddress: typeof window !== 'undefined' ? window.location.origin : 'http://192.168.1.10:3000',
      autoSyncIntervalSec: 15,
    };
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_lan_config`);
      if (!s) return defaultCfg;
      return { ...defaultCfg, ...JSON.parse(s) };
    } catch {
      return defaultCfg;
    }
  });

  const [networkDevices, setNetworkDevices] = useState<NetworkDeviceRecord[]>(() => {
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_network_devices`);
      return s ? JSON.parse(s) : [];
    } catch {
      return [];
    }
  });

  const [lanHostInfo, setLanHostInfo] = useState<LanHostInfo | null>(null);
  const [lanConnectionStatus, setLanConnectionStatus] = useState<
    'disconnected' | 'connecting' | 'connected' | 'error'
  >('disconnected');
  const [lanConnectionMessage, setLanConnectionMessage] = useState<string>(
    'مزامنة الشبكة المحلية متوقفة حالياً — فعّل الربط لاكتشاف عنوان المحل المحلي'
  );

  const [subscription, setSubscription] = useState<MerchantSubscriptionRecord>(() => {
    const today = new Date();
    const expiry = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
    const defaultSub: MerchantSubscriptionRecord = {
      id: 'current',
      merchantTenantId: `tenant-${Math.random().toString(36).slice(2, 10)}`,
      merchantCode: `TJ-${Math.floor(100000 + Math.random() * 899999)}`,
      planType: 'trial',
      status: 'trial',
      currencyCode: 'YER',
      priceAmount: 0,
      maxDevices: 5,
      remoteAccessEnabled: false,
      autoCloudSync: false,
      startedAt: today.toISOString().split('T')[0],
      expiresAt: expiry.toISOString().split('T')[0],
      updatedAt: today.toISOString(),
    };
    try {
      const s = localStorage.getItem(`${STORAGE_KEY}_subscription`);
      if (!s) return defaultSub;
      const parsed = JSON.parse(s) as MerchantSubscriptionRecord;
      const expTs = Date.parse(parsed.expiresAt);
      const computedStatus: SubscriptionStatus =
        !Number.isNaN(expTs) && expTs < Date.now() ? 'expired' : parsed.status || 'trial';
      return { ...defaultSub, ...parsed, status: computedStatus };
    } catch {
      return defaultSub;
    }
  });

  const [remoteLiveStatus, setRemoteLiveStatus] = useState<{
    connected: boolean;
    invoicesCount: number;
    itemsCount: number;
    lastEventAt?: string;
  }>({
    connected: false,
    invoicesCount: 0,
    itemsCount: 0,
  });

  const isApplyingRemoteSyncRef = useRef(false);
  const lanBroadcastRef = useRef<BroadcastChannel | null>(null);
  const notifiedVoucherIdsRef = useRef<Set<string>>(new Set());
  const [notificationPermission, setNotificationPermission] =
    useState<BrowserNotificationPermission>(() => getNotificationPermissionState());

  const [autoSnapshots, setAutoSnapshots] = useState<
    Array<{
      id: string;
      savedAt: string;
      invoicesCount: number;
      productsCount: number;
      vouchersCount: number;
      payload: RelationalWorkspaceSnapshot;
    }>
  >([]);

  const [fkReport, setFkReport] = useState<ForeignKeyIntegrityReport>(() =>
    verifyForeignKeyIntegrity({
      products: initialProducts,
      warehouses: initialWarehouses,
      invoices: initialInvoices,
      vouchers: initialVouchers,
      accounts: initialAccounts,
      transfers: [],
      journalEntries: initialJournalEntries,
      batches: initialBatches,
      cashDrawers: initialCashDrawers,
      dailyClosures: initialDailyClosures,
    })
  );

  const [dbStats, setDbStats] = useState<DatabaseStorageStats | null>(null);
  const [isDbModalOpen, setIsDbModalOpen] = useState(false);

  // AI Assistant State (Isolated per account)
  const [isAiAssistantOpen, setIsAiAssistantOpen] = useState(false);
  const [aiChatHistory, setAiChatHistory] = useState<AiChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_ai_chat_history_v1`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // fallback
    }
    return [];
  });

  // AI Media Gallery State (Isolated per account)
  const [mediaGallery, setMediaGallery] = useState<AiGeneratedMedia[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_ai_media_gallery_v1`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // quota or parse safeguard
    }
    return [];
  });

  const saveMediaToGallery = useCallback((media: AiGeneratedMedia) => {
    setMediaGallery((prev) => {
      const exists = prev.some((m) => m.id === media.id);
      const updated = exists ? prev : [media, ...prev];
      try {
        localStorage.setItem(`${STORAGE_KEY}_ai_media_gallery_v1`, JSON.stringify(updated.slice(0, 40)));
      } catch {}
      return updated;
    });
  }, []);

  const deleteMediaFromGallery = useCallback((id: string) => {
    setMediaGallery((prev) => {
      const updated = prev.filter((m) => m.id !== id);
      try {
        localStorage.setItem(`${STORAGE_KEY}_ai_media_gallery_v1`, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  }, []);

  // Multi-Account Registry & Isolation State
  const [accountsRegistry, setAccountsRegistry] = useState<AppAccountProfile[]>(() => {
    return getAccountsRegistry();
  });
  const activeAccountId = CURRENT_ACCOUNT_ID;
  const activeAccountProfile = useMemo(() => {
    return accountsRegistry.find((a) => a.id === activeAccountId) || getActiveAccountProfile();
  }, [accountsRegistry, activeAccountId]);

  // Firebase Auth & Sync state
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileRevision, setProfileRevision] = useState(0);
  const [settingsUnlocked, setSettingsUnlocked] = useState(false);
  const authSyncLockRef = useRef<boolean>(false);
  const activeFirestoreUnsubsRef = useRef<Array<() => void>>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSynced, setLastSynced] = useState<string>('غير مزامن سحابياً بعد');
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [cloudCounts, setCloudCounts] = useState<{
    invoicesCount: number;
    itemsCount: number;
    transactionsCount: number;
    chartAccountsCount: number;
  } | null>(null);
  const [cloudBackupInfo, setCloudBackupInfo] = useState<CloudBackupRecordInfo | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine !== false : true
  );
  const [pendingCloudSync, setPendingCloudSync] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`${STORAGE_KEY}_pending_cloud_sync`) === '1';
    } catch {
      return false;
    }
  });
  const [cloudSyncStatus, setCloudSyncStatus] = useState<
    'idle' | 'syncing' | 'synced' | 'offline' | 'error'
  >(() =>
    typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'idle'
  );
  const [subscriptionCheckMessage, setSubscriptionCheckMessage] = useState<string | null>(null);
  const [lastCloudRevision, setLastCloudRevision] = useState<number>(() => {
    try {
      return Number(localStorage.getItem(`${STORAGE_KEY}_cloud_rev`)) || 0;
    } catch {
      return 0;
    }
  });
  const [linkedGoogleAccounts, setLinkedGoogleAccounts] = useState<LinkedGoogleAccount[]>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_linked_google_accounts`);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(
        `${STORAGE_KEY}_linked_google_accounts`,
        JSON.stringify(linkedGoogleAccounts)
      );
    } catch {
      // ignore storage quota errors
    }
  }, [linkedGoogleAccounts]);

  const readCloudRevisionMap = (): Record<string, number> => {
    try {
      const raw = localStorage.getItem(`${STORAGE_KEY}_cloud_rev_by_uid`);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  };

  const getCompanyRevisionKey = (uid: string, compId?: string) => {
    const cleanComp = (compId || '').trim();
    if (!cleanComp || cleanComp === 'company-default') return uid;
    return `${uid}__${cleanComp}`;
  };

  const writeCloudRevisionForUid = (uid: string, rev: number, compId?: string) => {
    try {
      const map = readCloudRevisionMap();
      map[getCompanyRevisionKey(uid, compId)] = rev;
      localStorage.setItem(`${STORAGE_KEY}_cloud_rev_by_uid`, JSON.stringify(map));
    } catch {
      // ignore
    }
  };

  const activeSystemUser: SystemUserAccount | null = useMemo(() => {
    if (!securitySettings.activeUserId) return null;
    return systemUsers.find((u) => u.id === securitySettings.activeUserId) || null;
  }, [systemUsers, securitySettings.activeUserId]);

  const activeBranch: BranchRecord = useMemo(() => {
    const assigned = activeSystemUser?.assignedBranchId;
    if (assigned && assigned !== 'all' && !activeSystemUser?.canSwitchBranch) {
      const assignedMatch = branches.find((b) => b.id === assigned && b.isActive !== false);
      if (assignedMatch) return assignedMatch;
    }
    return (
      branches.find((b) => b.id === activeBranchId && b.isActive !== false) ||
      branches.find((b) => b.isMain && b.isActive !== false) ||
      branches.find((b) => b.isActive !== false) ||
      branches[0] || {
        id: 'branch-1',
        code: '01',
        name: storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي',
        defaultWarehouseId: warehouses[0]?.id,
        defaultCashDrawerId: cashDrawers[0]?.id,
        isMain: true,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }
    );
  }, [activeSystemUser, branches, activeBranchId, storeSettings.defaultBranchName, warehouses, cashDrawers]);

  const canCurrentUserSwitchBranch: boolean = useMemo(() => {
    if (!activeSystemUser) {
      return securitySettings.activeRole === 'admin';
    }
    if (activeSystemUser.baseRole === 'admin') {
      return activeSystemUser.canSwitchBranch !== false;
    }
    return Boolean(activeSystemUser.canSwitchBranch);
  }, [activeSystemUser, securitySettings.activeRole]);

  const canCurrentUserViewAllBranches: boolean = useMemo(() => {
    if (!activeSystemUser) {
      return securitySettings.activeRole === 'admin';
    }
    if (activeSystemUser.baseRole === 'admin') {
      return activeSystemUser.canViewAllBranchesReports !== false;
    }
    return Boolean(activeSystemUser.canViewAllBranchesReports);
  }, [activeSystemUser, securitySettings.activeRole]);

  const getBranchDefaultWarehouseId = useCallback(
    (branchId?: string): string => {
      const targetBranch =
        (branchId ? branches.find((b) => b.id === branchId) : undefined) || activeBranch;
      if (targetBranch?.defaultWarehouseId && warehouses.some((w) => w.id === targetBranch.defaultWarehouseId)) {
        return targetBranch.defaultWarehouseId;
      }
      const linked = warehouses.find((w) => w.branchId === targetBranch?.id);
      if (linked) return linked.id;
      return warehouses[0]?.id || 'wh-main';
    },
    [branches, activeBranch, warehouses]
  );

  const getBranchDefaultDrawerId = useCallback(
    (branchId?: string): string => {
      if (storeSettings.defaultCashDrawerId && cashDrawers.some((d) => d.id === storeSettings.defaultCashDrawerId)) {
        return storeSettings.defaultCashDrawerId;
      }
      const targetBranch =
        (branchId ? branches.find((b) => b.id === branchId) : undefined) || activeBranch;
      if (targetBranch?.defaultCashDrawerId && cashDrawers.some((d) => d.id === targetBranch.defaultCashDrawerId)) {
        return targetBranch.defaultCashDrawerId;
      }
      const linked = cashDrawers.find((d) => d.branchId === targetBranch?.id);
      if (linked) return linked.id;
      return cashDrawers.find((d) => d.id === 'drw-main')?.id || cashDrawers[0]?.id || 'drw-main';
    },
    [branches, activeBranch, cashDrawers, storeSettings.defaultCashDrawerId]
  );

  const upsertLinkedGoogleAccount = useCallback(
    (
      user: User | null | undefined,
      extra?: { lastSyncedAt?: string; lastBackupAt?: string; lastBackupDevice?: string }
    ): LinkedGoogleAccount | null => {
      if (!user || resolveAuthProviderId(user) !== 'google') return null;
      const nowIso = new Date().toISOString();
      const email = (user.email || '').trim();
      const displayName =
        (user.displayName || '').trim() ||
        (email ? email.split('@')[0] : '') ||
        'حساب Google';
      let resultingRecord: LinkedGoogleAccount = {
        uid: user.uid,
        email: email || `${user.uid.slice(0, 8)}@google.user`,
        displayName,
        photoURL: user.photoURL || undefined,
        addedAt: nowIso,
        lastActiveAt: nowIso,
        ...(extra?.lastSyncedAt ? { lastSyncedAt: extra.lastSyncedAt } : {}),
        ...(extra?.lastBackupAt ? { lastBackupAt: extra.lastBackupAt } : {}),
        ...(extra?.lastBackupDevice ? { lastBackupDevice: extra.lastBackupDevice } : {}),
      };

      setLinkedGoogleAccounts((prev) => {
        const normalizedEmail = email.toLowerCase();
        const idx = prev.findIndex(
          (acc) =>
            acc.uid === user.uid ||
            (normalizedEmail && acc.email.toLowerCase() === normalizedEmail)
        );
        if (idx >= 0) {
          const existing = prev[idx];
          resultingRecord = {
            ...existing,
            uid: user.uid,
            email: email || existing.email,
            displayName: displayName || existing.displayName,
            photoURL: user.photoURL || existing.photoURL,
            lastActiveAt: nowIso,
            lastSyncedAt: extra?.lastSyncedAt || existing.lastSyncedAt,
            lastBackupAt: extra?.lastBackupAt || existing.lastBackupAt,
            lastBackupDevice: extra?.lastBackupDevice || existing.lastBackupDevice,
          };
          const next = [...prev];
          next[idx] = resultingRecord;
          return next;
        }
        return [resultingRecord, ...prev];
      });
      return resultingRecord;
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_pending_cloud_sync`, pendingCloudSync ? '1' : '0');
    } catch {
      // ignore storage quota errors
    }
  }, [pendingCloudSync]);

  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_cloud_rev`, String(lastCloudRevision));
      if (firebaseUser?.uid) {
        writeCloudRevisionForUid(firebaseUser.uid, lastCloudRevision, activeCompanyId);
      }
    } catch {
      // ignore
    }
  }, [lastCloudRevision, firebaseUser?.uid, activeCompanyId]);

  const mergeById = <T extends { id: string }>(localArr: T[], remoteArr: T[]): T[] => {
    const map = new Map<string, T>();
    for (const r of remoteArr) {
      map.set(r.id, r);
    }
    for (const l of localArr) {
      if (!map.has(l.id)) {
        map.set(l.id, l);
      }
    }
    return Array.from(map.values());
  };

  const latestSyncRef = useRef({
    activeCompanyId,
    products,
    warehouses,
    branches,
    transfers,
    invoices,
    vouchers,
    accounts,
    currencies,
    systemUsers,
    storeSettings,
    securitySettings,
    activeBranchId,
    cashDrawers,
    quotes,
    installments,
    journalEntries,
    cashAccountTransfers,
    openingBalances,
    stockAdjustmentVouchers,
    debitCreditNotes,
    costCenters,
    subscription,
    lanConfig,
    lastCloudRevision,
    pendingCloudSync,
    isOnline,
    firebaseUser,
  });

  latestSyncRef.current = {
    activeCompanyId,
    products,
    warehouses,
    branches,
    transfers,
    invoices,
    vouchers,
    accounts,
    currencies,
    systemUsers,
    storeSettings,
    securitySettings,
    activeBranchId,
    cashDrawers,
    quotes,
    installments,
    journalEntries,
    cashAccountTransfers,
    openingBalances,
    stockAdjustmentVouchers,
    debitCreditNotes,
    costCenters,
    subscription,
    lanConfig,
    lastCloudRevision,
    pendingCloudSync,
    isOnline,
    firebaseUser,
  };

  const buildCompactWorkspaceSnapshot = useCallback((): Record<string, unknown> => {
    const s = latestSyncRef.current;
    const { defaultBranchName: _ignoredBranchName, ...sharedSettings } = s.storeSettings;
    const full: Record<string, unknown> = {
      products: s.products,
      warehouses: s.warehouses,
      branches: s.branches,
      transfers: s.transfers,
      invoices: s.invoices,
      vouchers: s.vouchers,
      accounts: s.accounts,
      currencies: s.currencies,
      systemUsers: s.systemUsers,
      storeSettings: sharedSettings,
      cashDrawers: s.cashDrawers,
      quotes: s.quotes,
      installments: s.installments,
      journalEntries: s.journalEntries,
      cashAccountTransfers: s.cashAccountTransfers,
      openingBalances: s.openingBalances,
      stockAdjustmentVouchers: s.stockAdjustmentVouchers,
      debitCreditNotes: s.debitCreditNotes,
      costCenters: s.costCenters,
    };
    try {
      if (JSON.stringify(full).length <= 780000) return full;
    } catch {
      // fall through to core subset
    }
    return {
      products: s.products,
      warehouses: s.warehouses,
      branches: s.branches,
      transfers: s.transfers.slice(0, 200),
      invoices: s.invoices.slice(0, 300),
      vouchers: s.vouchers.slice(0, 300),
      accounts: s.accounts,
      currencies: s.currencies,
      systemUsers: s.systemUsers,
      storeSettings: sharedSettings,
      cashDrawers: s.cashDrawers,
      journalEntries: s.journalEntries.slice(0, 250),
    };
  }, []);

  const verifyAndSyncMerchantSubscription = useCallback(
    async (userId: string): Promise<MerchantSubscriptionRecord> => {
      const currentSub = latestSyncRef.current.subscription;
      const fbTenant = `fb-${userId}`;
      try {
        const cloudSub = await fetchSubscriptionFromCloud(userId);
        if (!cloudSub) {
          const today = new Date();
          const trialExp = new Date(today.getTime() + 14 * 24 * 60 * 60 * 1000);
          const seededSub: MerchantSubscriptionRecord = {
            ...currentSub,
            id: 'current',
            merchantTenantId: fbTenant,
            merchantCode: currentSub.merchantCode || userId.slice(0, 8).toUpperCase(),
            planType: currentSub.planType || 'trial',
            status: 'trial',
            currencyCode: currentSub.currencyCode || 'YER',
            maxDevices: Math.max(5, currentSub.maxDevices || 5),
            remoteAccessEnabled: true,
            autoCloudSync: true,
            startedAt: currentSub.startedAt || today.toISOString().split('T')[0],
            expiresAt:
              currentSub.expiresAt && Date.parse(currentSub.expiresAt) > today.getTime()
                ? currentSub.expiresAt
                : trialExp.toISOString().split('T')[0],
            updatedAt: today.toISOString(),
          };
          setSubscription(seededSub);
          setSubscriptionCheckMessage(
            `حسابك مفعل على الفترة التجريبية حتى ${seededSub.expiresAt}`
          );
          saveSubscriptionToCloud(userId, seededSub).catch(() => {});
          return seededSub;
        }

        const expTs = cloudSub.expiresAt ? Date.parse(cloudSub.expiresAt) : NaN;
        const isExpired = !Number.isNaN(expTs) && expTs < Date.now();
        const resolvedStatus: SubscriptionStatus = isExpired
          ? 'expired'
          : cloudSub.status || 'trial';
        const merged: MerchantSubscriptionRecord = {
          ...currentSub,
          ...cloudSub,
          id: 'current',
          merchantTenantId: fbTenant,
          status: resolvedStatus,
          remoteAccessEnabled:
            resolvedStatus === 'expired' || resolvedStatus === 'pending'
              ? false
              : cloudSub.remoteAccessEnabled !== false,
          autoCloudSync:
            resolvedStatus === 'expired' || resolvedStatus === 'pending'
              ? false
              : typeof cloudSub.autoCloudSync === 'boolean'
              ? cloudSub.autoCloudSync
              : cloudSub.remoteAccessEnabled !== false,
          updatedAt: new Date().toISOString(),
        };
        setSubscription(merged);
        if (resolvedStatus === 'expired') {
          setSubscriptionCheckMessage(
            `انتهت صلاحية اشتراكك بتاريخ ${merged.expiresAt} — جدد الباقة لاستئناف المزامنة السحابية`
          );
          if (cloudSub.status !== 'expired') {
            saveSubscriptionToCloud(userId, merged).catch(() => {});
          }
        } else if (resolvedStatus === 'pending') {
          setSubscriptionCheckMessage(
            'اشتراكك بانتظار التفعيل — يمكنك العمل محلياً أو إتمام التفعيل الآن'
          );
        } else {
          setSubscriptionCheckMessage(null);
        }
        return merged;
      } catch {
        return currentSub;
      }
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (cancelled) return;
      setFirebaseUser(user);
      setAuthReady(true);
      setCloudError(null);
      if (user && isCloudAuthTrusted(user)) {
        upsertLinkedGoogleAccount(user);
        const isOfflineNow = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (isOfflineNow) {
          setCloudSyncStatus('offline');
          setLastSynced('يعمل محلياً (دون اتصال بالإنترنت)');
          return;
        }
        if (authSyncLockRef.current) return;
        authSyncLockRef.current = true;
        try {
          setCloudSyncStatus('syncing');
          const backendReachable = await testFirestoreConnection();
          if (cancelled) return;
          if (!backendReachable) {
            setCloudSyncStatus('offline');
            setLastSynced('يعمل محلياً (تعذر الوصول للخادم السحابي مؤقتاً)');
            return;
          }
          const verifiedSub = await verifyAndSyncMerchantSubscription(user.uid);
          if (cancelled) return;
          const curCompId = latestSyncRef.current.activeCompanyId;
          const [remoteSnap, counts, manualBackupRes] = await Promise.all([
            fetchWorkspaceSnapshotFromCloud(user.uid, curCompId),
            fetchWorkspaceCountsFromCloud(user.uid),
            fetchManualCloudBackup(user.uid, false, curCompId).catch(() => ({ ok: false, data: null })),
          ]);
          if (cancelled) return;
          setCloudCounts(counts);
          if (manualBackupRes.ok && manualBackupRes.data) {
            setCloudBackupInfo(manualBackupRes.data);
            upsertLinkedGoogleAccount(user, {
              lastBackupAt: manualBackupRes.data.backupAt,
              lastBackupDevice: manualBackupRes.data.deviceName,
            });
          } else {
            setCloudBackupInfo(null);
          }

          const cur = latestSyncRef.current;
          const uidRev = readCloudRevisionMap()[getCompanyRevisionKey(user.uid, cur.activeCompanyId)] ?? 0;
          setLastCloudRevision(uidRev);
          // Ensure current device heartbeat is registered on active subscription
          if (verifiedSub.status === 'active' || verifiedSub.status === 'trial') {
            const devBranch =
              cur.branches.find((b) => b.id === cur.activeBranchId) || cur.branches[0];
            const currentDevEntry: NetworkDeviceRecord = {
              id: cur.lanConfig.deviceId,
              deviceName: cur.lanConfig.deviceName,
              roleMode: cur.lanConfig.roleMode,
              pairingCode: cur.lanConfig.pairingCode,
              localAddress: 'Cloud / Web',
              platform: typeof navigator !== 'undefined' && /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile Web' : 'Desktop Web',
              isOnline: true,
              isCurrentDevice: true,
              branchId: devBranch?.id,
              branchName: devBranch?.name,
              activeUserName: cur.securitySettings.activeUserName || 'مدير النظام',
              permissions: { canSales: true, canInventory: true, canReports: true, canInvoices: true },
              lastSyncAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            };
            setNetworkDevices((prev) => {
              const filtered = prev.filter((d) => d.id !== currentDevEntry.id);
              return [currentDevEntry, ...filtered];
            });
            upsertDeviceInCloud(user.uid, currentDevEntry).catch(() => {});
          }

          const localIsCleanSlate =
            cur.products.length === 0 &&
            cur.invoices.length === 0 &&
            cur.vouchers.length === 0 &&
            cur.accounts.length === 0 &&
            cur.warehouses.length === 0;

          if (
            remoteSnap &&
            remoteSnap.snapshot &&
            (verifiedSub.status === 'active' || verifiedSub.status === 'trial') &&
            (localIsCleanSlate || remoteSnap.revision > uidRev)
          ) {
            isApplyingRemoteSyncRef.current = true;
            try {
              const snapData = remoteSnap.snapshot;
              if (Array.isArray(snapData.products)) setProducts(snapData.products as ProductItem[]);
              if (Array.isArray(snapData.warehouses)) setWarehouses(snapData.warehouses as Warehouse[]);
              if (Array.isArray(snapData.branches) && snapData.branches.length > 0) {
                setBranches(snapData.branches as BranchRecord[]);
              }
              if (Array.isArray(snapData.transfers)) setTransfers(snapData.transfers as StockTransfer[]);
              if (Array.isArray(snapData.invoices)) setInvoices(snapData.invoices as Invoice[]);
              if (Array.isArray(snapData.vouchers)) setVouchers(snapData.vouchers as Voucher[]);
              if (Array.isArray(snapData.accounts)) setAccounts(snapData.accounts as AccountParty[]);
              if (Array.isArray(snapData.currencies)) setCurrencies(snapData.currencies as Currency[]);
              if (Array.isArray(snapData.systemUsers)) setSystemUsers(snapData.systemUsers as SystemUserAccount[]);
              if (Array.isArray(snapData.cashDrawers)) setCashDrawers(snapData.cashDrawers as CashDrawer[]);
              if (Array.isArray(snapData.quotes)) setQuotes(snapData.quotes as CommercialQuote[]);
              if (Array.isArray(snapData.installments)) setInstallments(snapData.installments as InstallmentRecord[]);
              if (Array.isArray(snapData.journalEntries)) setJournalEntries(snapData.journalEntries as JournalEntry[]);
              if (Array.isArray(snapData.cashAccountTransfers)) setCashAccountTransfers(snapData.cashAccountTransfers as CashAccountTransferRecord[]);
              if (Array.isArray(snapData.openingBalances)) setOpeningBalances(snapData.openingBalances as OpeningBalanceRecord[]);
              if (Array.isArray(snapData.stockAdjustmentVouchers)) setStockAdjustmentVouchers(snapData.stockAdjustmentVouchers as StockAdjustmentVoucher[]);
              if (Array.isArray(snapData.debitCreditNotes)) setDebitCreditNotes(snapData.debitCreditNotes as DebitCreditNoteRecord[]);
              if (Array.isArray(snapData.costCenters)) setCostCenters(snapData.costCenters as CostCenterRecord[]);
              if (snapData.storeSettings && typeof snapData.storeSettings === 'object') {
                setStoreSettings((prev) => ({
                  ...prev,
                  ...(snapData.storeSettings as Partial<StoreSettings>),
                  defaultBranchName: prev.defaultBranchName,
                }));
              }
              setLastCloudRevision(remoteSnap.revision);
              writeCloudRevisionForUid(user.uid, remoteSnap.revision, cur.activeCompanyId);
            } finally {
              setTimeout(() => {
                isApplyingRemoteSyncRef.current = false;
              }, 300);
            }
            upsertLinkedGoogleAccount(user, { lastSyncedAt: new Date().toISOString() });
            setLastSynced(`متصل ومتزامن (${new Date().toLocaleTimeString('ar-YE')})`);
            setCloudSyncStatus('synced');
          } else if (counts.invoicesCount > 0 || counts.itemsCount > 0 || remoteSnap) {
            upsertLinkedGoogleAccount(user, { lastSyncedAt: new Date().toISOString() });
            setLastSynced('متصل ومتزامن');
            setCloudSyncStatus('synced');
          } else {
            setCloudSyncStatus('idle');
          }
        } catch (err) {
          if (!cancelled) {
            const isOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
            if (!isOffline && !isFirestoreInternalAssertion(err)) {
              setCloudError(formatFriendlySyncError(err));
            }
            setCloudSyncStatus(isOffline ? 'offline' : 'error');
          }
        } finally {
          authSyncLockRef.current = false;
        }
      } else {
        setCloudCounts(null);
        setCloudBackupInfo(null);
        setSubscriptionCheckMessage(null);
        setCloudSyncStatus(
          typeof navigator !== 'undefined' && navigator.onLine === false ? 'offline' : 'idle'
        );
      }
    });
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [verifyAndSyncMerchantSubscription, upsertLinkedGoogleAccount]);

  const performOAuthSignIn = async (
    provider: 'google' | 'facebook',
    forceReauth = false,
    options?: { loginHint?: string; mode?: 'signin' | 'add' | 'switch' }
  ): Promise<{ ok: boolean; user?: User; message: string }> => {
    if (isSyncing) {
      return { ok: false, message: 'جاري تنفيذ عملية مصادقة أو مزامنة حالياً، يرجى الانتظار.' };
    }
    setCloudError(null);
    setIsSyncing(true);
    setCloudSyncStatus('syncing');
    authSyncLockRef.current = true;
    try {
      if (forceReauth) {
        for (const unsub of activeFirestoreUnsubsRef.current) {
          try {
            unsub();
          } catch {
            // ignore
          }
        }
        activeFirestoreUnsubsRef.current = [];
      }
      const user =
        provider === 'facebook'
          ? await signInWithFacebookPopup(forceReauth)
          : await signInWithGooglePopup(options?.loginHint);

      if (user) {
        setFirebaseUser(user);
      }

      if (user && isCloudAuthTrusted(user)) {
        upsertLinkedGoogleAccount(user);
        setCloudBackupInfo(null);
        setCloudCounts(null);

        const verifiedSub = await verifyAndSyncMerchantSubscription(user.uid);
        const subAllowsRemote = verifiedSub.status === 'active' || verifiedSub.status === 'trial';
        const curCompId = latestSyncRef.current.activeCompanyId;
        const [remoteSnap, manualBackupRes] = await Promise.all([
          fetchWorkspaceSnapshotFromCloud(user.uid, curCompId),
          fetchManualCloudBackup(user.uid, false, curCompId).catch(() => ({ ok: false, data: null })),
        ]);
        if (manualBackupRes.ok && manualBackupRes.data) {
          setCloudBackupInfo(manualBackupRes.data);
          upsertLinkedGoogleAccount(user, {
            lastBackupAt: manualBackupRes.data.backupAt,
            lastBackupDevice: manualBackupRes.data.deviceName,
          });
        } else {
          setCloudBackupInfo(null);
        }

        const cur = latestSyncRef.current;
        const uidRev = readCloudRevisionMap()[getCompanyRevisionKey(user.uid, cur.activeCompanyId)] ?? 0;

        if (subAllowsRemote) {
          const devBranch =
            cur.branches.find((b) => b.id === cur.activeBranchId) || cur.branches[0];
          const currentDevEntry: NetworkDeviceRecord = {
            id: cur.lanConfig.deviceId,
            deviceName: cur.lanConfig.deviceName,
            roleMode: cur.lanConfig.roleMode,
            pairingCode: cur.lanConfig.pairingCode,
            localAddress: 'Cloud / Web',
            platform: typeof navigator !== 'undefined' && /Mobi|Android|iPhone/i.test(navigator.userAgent) ? 'Mobile Web' : 'Desktop Web',
            isOnline: true,
            isCurrentDevice: true,
            branchId: devBranch?.id,
            branchName: devBranch?.name,
            activeUserName: cur.securitySettings.activeUserName || 'مدير النظام',
            permissions: { canSales: true, canInventory: true, canReports: true, canInvoices: true },
            lastSyncAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setNetworkDevices((prev) => [currentDevEntry, ...prev.filter((d) => d.id !== currentDevEntry.id)]);
          upsertDeviceInCloud(user.uid, currentDevEntry).catch(() => {});
        }

        const localIsCleanSlate =
          cur.products.length === 0 &&
          cur.invoices.length === 0 &&
          cur.vouchers.length === 0 &&
          cur.accounts.length === 0 &&
          cur.warehouses.length === 0;

        const shouldPullRemote =
          subAllowsRemote &&
          remoteSnap &&
          remoteSnap.snapshot &&
          (localIsCleanSlate ||
            (options?.mode !== 'add' && remoteSnap.revision > uidRev));

        if (shouldPullRemote && remoteSnap && remoteSnap.snapshot) {
          isApplyingRemoteSyncRef.current = true;
          try {
            const snapData = remoteSnap.snapshot;
            if (Array.isArray(snapData.products)) setProducts(snapData.products as ProductItem[]);
            if (Array.isArray(snapData.warehouses)) setWarehouses(snapData.warehouses as Warehouse[]);
            if (Array.isArray(snapData.branches) && snapData.branches.length > 0) {
              setBranches(snapData.branches as BranchRecord[]);
            }
            if (Array.isArray(snapData.transfers)) setTransfers(snapData.transfers as StockTransfer[]);
            if (Array.isArray(snapData.invoices)) setInvoices(snapData.invoices as Invoice[]);
            if (Array.isArray(snapData.vouchers)) setVouchers(snapData.vouchers as Voucher[]);
            if (Array.isArray(snapData.accounts)) setAccounts(snapData.accounts as AccountParty[]);
            if (Array.isArray(snapData.currencies)) setCurrencies(snapData.currencies as Currency[]);
            if (Array.isArray(snapData.systemUsers)) setSystemUsers(snapData.systemUsers as SystemUserAccount[]);
            if (Array.isArray(snapData.cashDrawers)) setCashDrawers(snapData.cashDrawers as CashDrawer[]);
            if (Array.isArray(snapData.quotes)) setQuotes(snapData.quotes as CommercialQuote[]);
            if (Array.isArray(snapData.installments)) setInstallments(snapData.installments as InstallmentRecord[]);
            if (Array.isArray(snapData.journalEntries)) setJournalEntries(snapData.journalEntries as JournalEntry[]);
            if (Array.isArray(snapData.cashAccountTransfers)) setCashAccountTransfers(snapData.cashAccountTransfers as CashAccountTransferRecord[]);
            if (Array.isArray(snapData.openingBalances)) setOpeningBalances(snapData.openingBalances as OpeningBalanceRecord[]);
            if (Array.isArray(snapData.stockAdjustmentVouchers)) setStockAdjustmentVouchers(snapData.stockAdjustmentVouchers as StockAdjustmentVoucher[]);
            if (Array.isArray(snapData.debitCreditNotes)) setDebitCreditNotes(snapData.debitCreditNotes as DebitCreditNoteRecord[]);
            if (Array.isArray(snapData.costCenters)) setCostCenters(snapData.costCenters as CostCenterRecord[]);
            if (snapData.storeSettings && typeof snapData.storeSettings === 'object') {
              setStoreSettings((prev) => ({
                ...prev,
                ...(snapData.storeSettings as Partial<StoreSettings>),
                defaultBranchName: prev.defaultBranchName,
              }));
            }
            setLastCloudRevision(remoteSnap.revision);
            writeCloudRevisionForUid(user.uid, remoteSnap.revision, cur.activeCompanyId);
          } finally {
            setTimeout(() => {
              isApplyingRemoteSyncRef.current = false;
            }, 300);
          }
          upsertLinkedGoogleAccount(user, { lastSyncedAt: new Date().toISOString() });
          setLastSynced('تم سحب بيانات الحساب من السحابة');
          setCloudSyncStatus('synced');
        } else if (subAllowsRemote && (options?.mode !== 'add' || !remoteSnap)) {
          const nextRev = Math.max(uidRev, remoteSnap?.revision || 0) + 1;
          await Promise.all([
            syncAllWorkspaceToCloud(user.uid, {
              settings: cur.storeSettings,
              invoices: cur.invoices,
              products: cur.products,
              vouchers: cur.vouchers,
              journalEntries: cur.journalEntries,
              accounts: cur.accounts,
            }),
            pushWorkspaceSnapshotToCloud(user.uid, {
              sourceDeviceId: cur.lanConfig.deviceId,
              sourceDeviceName: cur.lanConfig.deviceName,
              revision: nextRev,
              snapshot: buildCompactWorkspaceSnapshot(),
              companyId: cur.activeCompanyId,
            }),
          ]);
          setLastCloudRevision(nextRev);
          writeCloudRevisionForUid(user.uid, nextRev, cur.activeCompanyId);
          setPendingCloudSync(false);
          upsertLinkedGoogleAccount(user, { lastSyncedAt: new Date().toISOString() });
          setLastSynced('الآن');
          setCloudSyncStatus('synced');
          updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
        } else {
          setLastCloudRevision(remoteSnap?.revision || uidRev);
          setCloudSyncStatus(subAllowsRemote ? 'synced' : 'idle');
          setLastSynced(
            subAllowsRemote
              ? 'تم ربط وتنشيط الحساب مع الاحتفاظ ببياناتك المحلية'
              : 'الحساب متصل محلياً (الاشتراك يحتاج تفعيل)'
          );
        }

        const counts = await fetchWorkspaceCountsFromCloud(user.uid);
        setCloudCounts(counts);
        addAuditLog({
          actionType: 'user_switch',
          entityType: 'system',
          entityRef: user.email || user.displayName || provider,
          description: `${
            options?.mode === 'add'
              ? 'إضافة وربط حساب'
              : forceReauth
              ? 'تبديل الحساب'
              : 'تسجيل دخول'
          } عبر ${provider === 'facebook' ? 'Facebook' : 'Google'} على جهاز (${cur.lanConfig.deviceName})`,
          severity: 'normal',
        });
        return { ok: true, user, message: 'تمت مصادقة الحساب بنجاح.' };
      }
      return { ok: false, message: 'تعذر التحقق من صلاحية الحساب السحابي.' };
    } catch (err: any) {
      setCloudSyncStatus('error');
      const code = err?.code || '';
      const rawMsg = err?.message || '';
      let friendlyMsg = '';
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        friendlyMsg = 'تم إغلاق نافذة تسجيل الدخول قبل إكمال العملية. يرجى المحاولة مرة أخرى.';
      } else if (code === 'auth/popup-blocked') {
        friendlyMsg = 'قام المتصفح بحظر النافذة المنبثقة. يرجى السماح بالنوافذ المنبثقة ثم المحاولة مجدداً.';
      } else if (code === 'auth/unauthorized-domain') {
        friendlyMsg = 'هذا النطاق غير مصرح به في إعدادات المصادقة المسموح بها (Firebase Authorized Domains).';
      } else if (code === 'auth/operation-not-allowed') {
        friendlyMsg =
          provider === 'facebook'
            ? 'مزود الدخول Facebook غير مفعّل بعد في Firebase Console — راجع دليل التفعيل في قسم الحساب.'
            : 'مزود الدخول غير مفعّل حالياً في Firebase Console.';
      } else if (code === 'auth/network-request-failed') {
        friendlyMsg = 'تعذر الاتصال بخادم المصادقة. تأكد من اتصالك بالإنترنت.';
      } else if (rawMsg.includes('Pending promise was never set')) {
        friendlyMsg = 'انتهت مهلة نافذة تسجيل الدخول المؤقتة. يرجى إعادة المحاولة.';
      } else {
        friendlyMsg = formatFriendlySyncError(err);
      }
      setCloudError(friendlyMsg);
      return { ok: false, message: friendlyMsg };
    } finally {
      authSyncLockRef.current = false;
      setIsSyncing(false);
    }
  };

  const signInWithGoogle = async () => {
    await performOAuthSignIn('google', false, { mode: 'signin' });
  };
  const signInWithFacebook = async () => {
    await performOAuthSignIn('facebook', false, { mode: 'signin' });
  };
  const switchAuthAccount = async (provider: 'google' | 'facebook') => {
    await performOAuthSignIn(provider, true, { mode: 'switch' });
  };

  const addGoogleAccount = async (): Promise<{
    ok: boolean;
    account?: LinkedGoogleAccount;
    message: string;
  }> => {
    const res = await performOAuthSignIn('google', true, { mode: 'add' });
    if (!res.ok || !res.user) {
      return { ok: false, message: res.message };
    }
    const account = upsertLinkedGoogleAccount(res.user) || undefined;
    registerOrUpdateAccount({
      id: `acc_google_${res.user.uid}`,
      name: res.user.displayName || res.user.email || 'حساب Google',
      email: res.user.email || undefined,
      photoURL: res.user.photoURL || undefined,
      provider: 'google',
    });
    setAccountsRegistry(getAccountsRegistry());
    return {
      ok: true,
      account,
      message: `تمت إضافة حساب Google (${res.user.email || res.user.displayName}) وتنشيطه بنجاح.`,
    };
  };

  const switchToGoogleAccount = async (
    uid: string
  ): Promise<{ ok: boolean; message: string }> => {
    const target = linkedGoogleAccounts.find((a) => a.uid === uid);
    const currentUser = auth.currentUser || firebaseUser;
    const targetAccountId = `acc_google_${uid}`;

    // Ensure account is in registry
    registerOrUpdateAccount({
      id: targetAccountId,
      name: target?.displayName || target?.email || 'حساب Google',
      email: target?.email,
      photoURL: target?.photoURL,
      provider: 'google',
    });
    setAccountsRegistry(getAccountsRegistry());

    if (
      currentUser &&
      currentUser.uid === uid &&
      resolveAuthProviderId(currentUser) === 'google'
    ) {
      upsertLinkedGoogleAccount(currentUser);
      if (activeAccountId !== targetAccountId) {
        await switchAppAccountCleanly(targetAccountId);
      }
      return {
        ok: true,
        message: `الحساب (${target?.email || currentUser.email}) نشط حالياً للمزامنة والنسخ السحابي.`,
      };
    }
    const res = await performOAuthSignIn('google', true, {
      mode: 'switch',
      loginHint: target?.email,
    });
    if (!res.ok || !res.user) {
      return { ok: false, message: res.message };
    }

    // Switch cleanly to the isolated storage of this Google account
    await switchAppAccountCleanly(targetAccountId);
    return {
      ok: true,
      message: `تم التبديل وتنشيط حساب Google (${res.user.email || res.user.displayName}) بنجاح.`,
    };
  };

  const signOutGoogle = async () => {
    for (const unsub of activeFirestoreUnsubsRef.current) {
      try {
        unsub();
      } catch {
        // ignore listener cleanup errors
      }
    }
    activeFirestoreUnsubsRef.current = [];
    await signOutFirebase();
    setFirebaseUser(null);
    setCloudCounts(null);
    setCloudBackupInfo(null);
    setSubscriptionCheckMessage(null);
    setCloudError(null);
    setCloudSyncStatus('idle');
    setLastSynced('تم تسجيل الخروج (الوضع المحلي فقط)');
  };

  const removeLinkedGoogleAccount = async (
    uid: string
  ): Promise<{ ok: boolean; message: string }> => {
    const target = linkedGoogleAccounts.find((a) => a.uid === uid);
    setLinkedGoogleAccounts((prev) => prev.filter((a) => a.uid !== uid));
    const currentUser = auth.currentUser || firebaseUser;
    if (currentUser && currentUser.uid === uid) {
      await signOutGoogle();
    }
    addAuditLog({
      actionType: 'security_change',
      entityType: 'system',
      entityRef: target?.email || uid,
      description: `إزالة حساب Google المرتبط (${target?.email || uid}) من إعدادات الحساب مع بقاء البيانات المحلية`,
      severity: 'normal',
    });
    return {
      ok: true,
      message: `تمت إزالة حساب Google (${target?.email || target?.displayName || ''}) من القائمة بنجاح.`,
    };
  };

  const saveCloudBackupNow = async (): Promise<{
    ok: boolean;
    message: string;
    backupAt?: string;
  }> => {
    const activeUser = auth.currentUser || firebaseUser;
    if (!isCloudAuthTrusted(activeUser) || !activeUser) {
      return {
        ok: false,
        message: 'يرجى تسجيل الدخول بحساب Google أو Facebook أولاً لحفظ النسخة الاحتياطية في السحابة.',
      };
    }

    const sanitizedSettings: StoreSettings = {
      ...storeSettings,
      logoUrl:
        (storeSettings.logoUrl || '').startsWith('data:') &&
        (storeSettings.logoUrl || '').length > 50000
          ? ''
          : storeSettings.logoUrl,
      accountAvatarDataUrl: '',
    };

    const backupAt = new Date().toISOString();
    const deviceName = lanConfig.deviceName || 'جهاز التاجر';
    const snapshot: Record<string, unknown> = {
      version: '2.0',
      backupAt,
      backupDevice: deviceName,
      storeSettings: sanitizedSettings,
      products,
      warehouses,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      currencies,
      quotes,
      supplierQuotes,
      installments,
      coupons,
      batches,
      cashDrawers,
      dailyClosures,
      rolePermissions,
      systemUsers,
      custodyRecords,
      customSubAccounts,
      operatingExpenses,
      employees,
      productBundles,
      fxConversions,
      fixedAssets,
      serviceTickets,
      commercialTasks,
      seasonalPromotions,
      wholesaleOrders,
      giftCards,
      recurringContracts,
      supplierPriceEntries,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
      lanConfig,
      networkDevices,
      subscription,
    };

    const res = await saveManualCloudBackup(activeUser.uid, {
      backupAt,
      deviceName,
      itemsCount: products.length,
      invoicesCount: invoices.length,
      accountsCount: accounts.length,
      vouchersCount: vouchers.length,
      snapshot: {
        ...snapshot,
        companyId: activeCompanyId,
        companyName: activeCompany.name,
        userId: activeUser.uid,
      },
      companyId: activeCompanyId,
    });

    if (!res.ok) {
      return { ok: false, message: res.message };
    }

    setCloudBackupInfo({
      backupAt,
      deviceName,
      itemsCount: products.length,
      invoicesCount: invoices.length,
      accountsCount: accounts.length,
      vouchersCount: vouchers.length,
    });

    updateStoreSettings({
      lastCloudBackupAt: backupAt,
      lastCloudBackupDevice: deviceName,
      lastBackupDate: new Date(backupAt).toLocaleString('ar-YE'),
    });

    upsertLinkedGoogleAccount(activeUser, {
      lastBackupAt: backupAt,
      lastBackupDevice: deviceName,
    });

    addAuditLog({
      actionType: 'backup_restore',
      entityType: 'backup',
      entityRef: `Cloud Backup (${activeUser.email || activeUser.uid})`,
      description: `حفظ نسخة احتياطية سحابية يدوية إلى حساب Google (${products.length} صنف، ${invoices.length} فاتورة)`,
      severity: 'normal',
    });

    return { ok: true, message: res.message, backupAt };
  };

  const backupToGoogleAccount = async (
    uid: string
  ): Promise<{ ok: boolean; message: string; backupAt?: string }> => {
    const currentUser = auth.currentUser || firebaseUser;
    if (
      !currentUser ||
      currentUser.uid !== uid ||
      resolveAuthProviderId(currentUser) !== 'google'
    ) {
      const switched = await switchToGoogleAccount(uid);
      if (!switched.ok) {
        return { ok: false, message: switched.message };
      }
    }
    return await saveCloudBackupNow();
  };

  const fetchCloudBackupPreview = async (): Promise<{
    ok: boolean;
    data: CloudBackupRecordInfo | null;
    message?: string;
  }> => {
    const activeUser = auth.currentUser || firebaseUser;
    if (!isCloudAuthTrusted(activeUser) || !activeUser) {
      return {
        ok: false,
        data: null,
        message: 'يرجى تسجيل الدخول بحساب Google أو Facebook أولاً للاطلاع على النسخة السحابية.',
      };
    }
    const res = await fetchManualCloudBackup(activeUser.uid, false, activeCompanyId);
    if (res.ok && res.data) {
      setCloudBackupInfo(res.data);
      upsertLinkedGoogleAccount(activeUser, {
        lastBackupAt: res.data.backupAt,
        lastBackupDevice: res.data.deviceName,
      });
    }
    return res;
  };

  const restoreFromCloudBackup = async (): Promise<{ ok: boolean; message: string }> => {
    const activeUser = auth.currentUser || firebaseUser;
    if (!isCloudAuthTrusted(activeUser) || !activeUser) {
      return {
        ok: false,
        message: 'يرجى تسجيل الدخول بحساب Google أو Facebook أولاً لاستعادة النسخة السحابية.',
      };
    }

    const res = await fetchManualCloudBackup(activeUser.uid, true, activeCompanyId);
    if (!res.ok) {
      return { ok: false, message: res.message || 'تعذر قراءة النسخة السحابية.' };
    }
    if (!res.data || !res.data.snapshot) {
      return {
        ok: false,
        message: 'لا توجد نسخة احتياطية سحابية محفوظة لهذا الحساب بعد.',
      };
    }

    isApplyingRemoteSyncRef.current = true;
    try {
      const ok = importDatabaseJson(JSON.stringify(res.data.snapshot));
      if (!ok) {
        return { ok: false, message: 'تعذر فك حزمة النسخة السحابية.' };
      }
      updateStoreSettings({
        lastCloudBackupAt: res.data.backupAt,
        lastCloudBackupDevice: res.data.deviceName,
        lastBackupDate: new Date().toLocaleString('ar-YE'),
      });
      setCloudBackupInfo({
        backupAt: res.data.backupAt,
        deviceName: res.data.deviceName,
        itemsCount: res.data.itemsCount,
        invoicesCount: res.data.invoicesCount,
        accountsCount: res.data.accountsCount,
        vouchersCount: res.data.vouchersCount,
      });
      setLastSynced(`تمت الاستعادة السحابية (${new Date().toLocaleTimeString('ar-YE')})`);
      setCloudSyncStatus('synced');
      return {
        ok: true,
        message: `تمت استعادة النسخة السحابية بنجاح (${res.data.itemsCount} صنف و ${res.data.invoicesCount} فاتورة).`,
      };
    } finally {
      setTimeout(() => {
        isApplyingRemoteSyncRef.current = false;
      }, 450);
    }
  };

  const updateStoreSettings = (updates: Partial<StoreSettings>) => {
    try {
      const nextImmediate = { ...storeSettings, ...updates };
      localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(nextImmediate));
      localStorage.setItem('tajer_store_settings_master_backup', JSON.stringify(nextImmediate));
    } catch (err) {
      console.warn('Store settings synchronous save warning:', err);
    }
    setStoreSettings((prev) => {
      const next = { ...prev, ...updates };
      try {
        localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(next));
        localStorage.setItem('tajer_store_settings_master_backup', JSON.stringify(next));
      } catch (err) {
        console.warn('Store settings local save warning:', err);
      }
      if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
        syncMerchantProfileToCloud(firebaseUser.uid, next).catch(() => {});
      }
      return next;
    });
    if (updates.logoUrl !== undefined) {
      setCompanies((prev) =>
        prev.map((c) =>
          c.id === activeCompanyId
            ? { ...c, logoUrl: updates.logoUrl, updatedAt: new Date().toISOString() }
            : c
        )
      );
    }
  };

  // Negative Stock Monitor Warning
  const [negativeStockWarning, setNegativeStockWarning] = useState<string | null>(() => {
    const hasNegative = products.some((p) => p.quantity < 0);
    return hasNegative ? 'توجد حركة للأصناف بالسالب.. يرجى مراجعة الفواتير وتواريخها' : null;
  });

  const [globalSearchInitialQuery, setGlobalSearchInitialQuery] = useState<string>('');
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null);
  const [editingVoucher, setEditingVoucher] = useState<Voucher | null>(null);

  // Modals state
  const [modalState, setModalState] = useState<{
    newSale: boolean;
    newPurchase: boolean;
    newVoucher: boolean;
    voucherDefaultType?: 'receipt' | 'payment';
    newProduct: boolean;
    editingProduct: ProductItem | null;
    stockTransfer: boolean;
    newJournal: boolean;
    shareData: boolean;
    cloudSync: boolean;
    generalSettings: boolean;
    bluetoothPrinter: boolean;
    globalSearch: boolean;
    invoicePreview: Invoice | null;
    voucherPreview: Voucher | null;
    barcodeLabel: ProductItem | null;
    customerStatement: AccountParty | null;
    quickExchangeRate: boolean;
    accountReconciliation: boolean;
    personalAccount: boolean;
    accountSwitcher: boolean;
    transactionJournal: {
      sourceRef: string;
      title?: string;
      txDate?: string;
      partyName?: string;
      amount?: number;
      currencySymbol?: string;
    } | null;
  }>({
    newSale: false,
    newPurchase: false,
    newVoucher: false,
    voucherDefaultType: 'receipt',
    newProduct: false,
    editingProduct: null,
    stockTransfer: false,
    newJournal: false,
    shareData: false,
    cloudSync: false,
    generalSettings: false,
    bluetoothPrinter: false,
    globalSearch: false,
    invoicePreview: null,
    voucherPreview: null,
    barcodeLabel: null,
    customerStatement: null,
    quickExchangeRate: false,
    accountReconciliation: false,
    personalAccount: false,
    accountSwitcher: false,
    transactionJournal: null,
  });

  // Sync dark class, font & accent preferences on documentElement (Tools #5, #6, #7)
  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('tajer_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('tajer_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const fontFamily =
      storeSettings.uiFont === 'ibm'
        ? "'IBM Plex Sans Arabic', 'Cairo', sans-serif"
        : storeSettings.uiFont === 'tajawal'
        ? "'Tajawal', 'Cairo', sans-serif"
        : "'Cairo', 'IBM Plex Sans Arabic', sans-serif";
    document.body.style.fontFamily = fontFamily;
    document.documentElement.setAttribute('data-accent', storeSettings.accentColor || 'teal');
    document.documentElement.setAttribute('data-icon-style', storeSettings.iconStyle || 'duotone');
    document.documentElement.setAttribute('data-lang-mode', storeSettings.uiLanguage || 'ar');
  }, [storeSettings.uiFont, storeSettings.accentColor, storeSettings.iconStyle, storeSettings.uiLanguage]);

  // Global Runtime Error Listener (Tool #99) — ignores internal SDK noise
  const recordErrorLog = (source: string, message: string, stack?: string) => {
    if (
      !message ||
      message.includes('ResizeObserver') ||
      message.includes('Pending promise was never set') ||
      isFirestoreInternalAssertion(message)
    ) {
      return;
    }
    const entry: SystemErrorLogEntry = {
      id: `err-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      source,
      message,
      stack,
    };
    setErrorLogs((prev) => [entry, ...prev].slice(0, 100));
  };

  useEffect(() => {
    const onError = (ev: ErrorEvent) => {
      if (
        ev.message &&
        !ev.message.includes('ResizeObserver') &&
        !isFirestoreInternalAssertion(ev.message)
      ) {
        recordErrorLog(ev.filename || 'Window', ev.message, ev.error?.stack);
      }
    };
    const onRejection = (ev: PromiseRejectionEvent) => {
      const msg =
        ev.reason instanceof Error
          ? ev.reason.message
          : String(ev.reason || 'Unhandled promise rejection');
      if (
        msg.includes('Pending promise was never set') ||
        isFirestoreInternalAssertion(ev.reason)
      ) {
        return;
      }
      recordErrorLog('Promise', msg, ev.reason instanceof Error ? ev.reason.stack : undefined);
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  // Idle Auto-Lock Timer & Exit Auto-Lock (Tools #67, #75)
  useEffect(() => {
    const mins = Number(storeSettings.idleAutoLockMinutes) || 0;
    if (!securitySettings.pinEnabled || mins <= 0 || isAppLocked) return;

    let timer: ReturnType<typeof setTimeout>;
    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        setIsAppLocked(true);
      }, mins * 60 * 1000);
    };

    const events = ['mousemove', 'keydown', 'click', 'touchstart'] as const;
    events.forEach((evt) => window.addEventListener(evt, resetTimer, { passive: true }));
    resetTimer();

    return () => {
      clearTimeout(timer);
      events.forEach((evt) => window.removeEventListener(evt, resetTimer));
    };
  }, [storeSettings.idleAutoLockMinutes, securitySettings.pinEnabled, isAppLocked]);

  useEffect(() => {
    if (!storeSettings.autoLogoutOnExit || !securitySettings.pinEnabled) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') {
        setSecuritySettings((prev) => ({ ...prev, autoLockOnStart: true }));
      }
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, [storeSettings.autoLogoutOnExit, securitySettings.pinEnabled]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  // Auto-save to localStorage + IndexedDB Relational Persistence + FK Check
  useEffect(() => {
    // 1. حماية التهيئة: منع الحفظ التلقائي قبل اكتمال قراءة التخزين المحلي
    if (!isStorageLoaded) {
      return;
    }

    // 2. منع مسح الأصناف: إذا كانت المصفوفة في الذاكرة فارغة، نتحقق من التخزين أولاً
    if (products.length === 0) {
      try {
        const stored = localStorage.getItem(`${STORAGE_KEY}_products`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > 0) {
            // الذاكرة فارغة لكن التخزين يحتوي على أصناف: استعادة الأصناف للذاكرة فوراً لمنع مسحها
            setProducts(parsed);
            return;
          }
        }
      } catch {}
    }

    // 3. منع مسح المخازن: إذا كان في الذاكرة مخزن واحد فقط، والتخزين به مخازن إضافية أنشأها المستخدم
    if (warehouses.length <= 1) {
      try {
        const stored = localStorage.getItem(`${STORAGE_KEY}_warehouses`);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed) && parsed.length > warehouses.length) {
            // التخزين يحتوي على مخازن أكثر: استعادتها للذاكرة فوراً لمنع تصفيرها
            setWarehouses(parsed);
            return;
          }
        }
      } catch {}
    }

    try {
      localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(products));
      localStorage.setItem(`${STORAGE_KEY}_warehouses`, JSON.stringify(warehouses));
      if (products.length > 0) {
        localStorage.setItem('tajer_products_master_backup', JSON.stringify(products));
      }
      if (warehouses.length > 0) {
        localStorage.setItem('tajer_warehouses_master_backup', JSON.stringify(warehouses));
      }
      localStorage.setItem(`${STORAGE_KEY}_branches`, JSON.stringify(branches));
      localStorage.setItem(`${STORAGE_KEY}_active_branch_id`, activeBranchId);
      localStorage.setItem(`${STORAGE_KEY}_invoices`, JSON.stringify(invoices));
      localStorage.setItem(`${STORAGE_KEY}_vouchers`, JSON.stringify(vouchers));
      localStorage.setItem(`${STORAGE_KEY}_accounts`, JSON.stringify(accounts));
      localStorage.setItem(`${STORAGE_KEY}_transfers`, JSON.stringify(transfers));
      localStorage.setItem(`${STORAGE_KEY}_journals`, JSON.stringify(journalEntries));
      localStorage.setItem(`${STORAGE_KEY}_currencies`, JSON.stringify(currencies));
      localStorage.setItem(`${STORAGE_KEY}_notifications`, JSON.stringify(notifications));
      localStorage.setItem(`${STORAGE_KEY}_quotes`, JSON.stringify(quotes));
      localStorage.setItem(`${STORAGE_KEY}_supplier_quotes`, JSON.stringify(supplierQuotes));
      localStorage.setItem(`${STORAGE_KEY}_installments`, JSON.stringify(installments));
      localStorage.setItem(`${STORAGE_KEY}_coupons`, JSON.stringify(coupons));
      localStorage.setItem(`${STORAGE_KEY}_batches`, JSON.stringify(batches));
      localStorage.setItem(`${STORAGE_KEY}_cash_drawers`, JSON.stringify(cashDrawers));
      localStorage.setItem(`${STORAGE_KEY}_cash_account_transfers`, JSON.stringify(cashAccountTransfers));
      localStorage.setItem(`${STORAGE_KEY}_daily_closures`, JSON.stringify(dailyClosures));
      localStorage.setItem(`${STORAGE_KEY}_audit_logs`, JSON.stringify(auditLogs));
      localStorage.setItem(`${STORAGE_KEY}_role_permissions`, JSON.stringify(rolePermissions));
      localStorage.setItem(`${STORAGE_KEY}_system_users`, JSON.stringify(systemUsers));
      localStorage.setItem(`${STORAGE_KEY}_device_users`, JSON.stringify(deviceUsers));
      localStorage.setItem(`${STORAGE_KEY}_security_settings`, JSON.stringify(securitySettings));
      localStorage.setItem(`${STORAGE_KEY}_archived_products`, JSON.stringify(archivedProducts));
      localStorage.setItem(`${STORAGE_KEY}_archived_accounts`, JSON.stringify(archivedAccounts));
      localStorage.setItem(`${STORAGE_KEY}_invoice_drafts`, JSON.stringify(invoiceDrafts));
      localStorage.setItem(`${STORAGE_KEY}_error_logs`, JSON.stringify(errorLogs));
      localStorage.setItem(`${STORAGE_KEY}_custody_records`, JSON.stringify(custodyRecords));
      localStorage.setItem(`${STORAGE_KEY}_custom_sub_accounts`, JSON.stringify(customSubAccounts));
      localStorage.setItem(`${STORAGE_KEY}_archived_journals`, JSON.stringify(archivedJournalEntries));
      localStorage.setItem(`${STORAGE_KEY}_stock_reservations`, JSON.stringify(stockReservations));
      localStorage.setItem(`${STORAGE_KEY}_deleted_invoices`, JSON.stringify(deletedInvoices));
      localStorage.setItem(`${STORAGE_KEY}_purchase_orders`, JSON.stringify(purchaseOrders));
      localStorage.setItem(`${STORAGE_KEY}_supplier_evaluations`, JSON.stringify(supplierEvaluations));
      localStorage.setItem(`${STORAGE_KEY}_supplier_contracts`, JSON.stringify(supplierContracts));
      localStorage.setItem(`${STORAGE_KEY}_consignments`, JSON.stringify(consignmentRecords));
      localStorage.setItem(`${STORAGE_KEY}_product_serials`, JSON.stringify(serialRecords));
      localStorage.setItem(`${STORAGE_KEY}_cheques`, JSON.stringify(cheques));
      localStorage.setItem(`${STORAGE_KEY}_monthly_budgets`, JSON.stringify(monthlyBudgets));
      localStorage.setItem(`${STORAGE_KEY}_fixed_expenses`, JSON.stringify(fixedExpenses));
      localStorage.setItem(`${STORAGE_KEY}_failed_pins`, JSON.stringify(failedPinAttempts));
      localStorage.setItem(`${STORAGE_KEY}_wh_variance_alerts`, JSON.stringify(warehouseVarianceAlerts));
      localStorage.setItem(`${STORAGE_KEY}_wh_alerts_read`, JSON.stringify(warehouseAlertsReadKeys));
      localStorage.setItem(`${STORAGE_KEY}_wh_alerts_dismissed`, JSON.stringify(warehouseAlertsDismissedKeys));
      if (lastWarehouseScanAt) {
        localStorage.setItem(`${STORAGE_KEY}_wh_alerts_scan_at`, lastWarehouseScanAt);
      } else {
        localStorage.removeItem(`${STORAGE_KEY}_wh_alerts_scan_at`);
      }
      localStorage.setItem(`${STORAGE_KEY}_operating_expenses`, JSON.stringify(operatingExpenses));
      localStorage.setItem(`${STORAGE_KEY}_employees`, JSON.stringify(employees));
      localStorage.setItem(`${STORAGE_KEY}_product_bundles`, JSON.stringify(productBundles));
      localStorage.setItem(`${STORAGE_KEY}_fx_conversions`, JSON.stringify(fxConversions));
      localStorage.setItem(`${STORAGE_KEY}_fixed_assets`, JSON.stringify(fixedAssets));
      localStorage.setItem(`${STORAGE_KEY}_service_tickets`, JSON.stringify(serviceTickets));
      localStorage.setItem(`${STORAGE_KEY}_commercial_tasks`, JSON.stringify(commercialTasks));
      localStorage.setItem(`${STORAGE_KEY}_seasonal_promotions`, JSON.stringify(seasonalPromotions));
      localStorage.setItem(`${STORAGE_KEY}_wholesale_orders`, JSON.stringify(wholesaleOrders));
      localStorage.setItem(`${STORAGE_KEY}_gift_cards`, JSON.stringify(giftCards));
      localStorage.setItem(`${STORAGE_KEY}_recurring_contracts`, JSON.stringify(recurringContracts));
      localStorage.setItem(`${STORAGE_KEY}_supplier_price_entries`, JSON.stringify(supplierPriceEntries));
      localStorage.setItem(`${STORAGE_KEY}_cash_account_transfers`, JSON.stringify(cashAccountTransfers));
      localStorage.setItem(`${STORAGE_KEY}_opening_balances`, JSON.stringify(openingBalances));
      localStorage.setItem(`${STORAGE_KEY}_stock_adjustment_vouchers`, JSON.stringify(stockAdjustmentVouchers));
      localStorage.setItem(`${STORAGE_KEY}_debit_credit_notes`, JSON.stringify(debitCreditNotes));
      localStorage.setItem(`${STORAGE_KEY}_cost_centers`, JSON.stringify(costCenters));
      localStorage.setItem(`${STORAGE_KEY}_lan_config`, JSON.stringify(lanConfig));
      localStorage.setItem(`${STORAGE_KEY}_network_devices`, JSON.stringify(networkDevices));
      localStorage.setItem(`${STORAGE_KEY}_subscription`, JSON.stringify(subscription));

      // Isolated per-company local workspace snapshot
      const companySnapshotPayload = {
        companyId: activeCompanyId,
        savedAt: new Date().toISOString(),
        storeSettings,
        products,
        warehouses,
        branches,
        activeBranchId,
        invoices,
        vouchers,
        accounts,
        transfers,
        journalEntries,
        currencies,
        quotes,
        supplierQuotes,
        installments,
        coupons,
        batches,
        cashDrawers,
        cashAccountTransfers,
        dailyClosures,
        auditLogs,
        openingBalances,
        stockAdjustmentVouchers,
        debitCreditNotes,
        costCenters,
        systemUsers,
      };
      localStorage.setItem(`tajer_company_ws_${activeCompanyId}`, JSON.stringify(companySnapshotPayload));
    } catch (e) {
      console.warn('Failed to persist to localStorage', e);
    }

    const report = verifyForeignKeyIntegrity({
      products,
      warehouses,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      batches,
      cashDrawers,
      dailyClosures,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
    });
    setFkReport(report);

    const idbTimer = setTimeout(() => {
      syncTablesToIndexedDB({
        version: '3.0',
        exportedAt: new Date().toISOString(),
        storeSettings,
        products,
        warehouses,
        branches,
        companies,
        invoices,
        vouchers,
        accounts,
        transfers,
        journalEntries,
        currencies,
        quotes,
        supplierQuotes,
        installments,
        coupons,
        batches,
        cashDrawers,
        cashAccountTransfers,
        openingBalances,
        stockAdjustmentVouchers,
        debitCreditNotes,
        costCenters,
        dailyClosures,
        auditLogs,
        systemUsers,
        fixedAssets,
      }).catch(() => {});
    }, 300);

    return () => clearTimeout(idbTimer);
  }, [
    products,
    warehouses,
    branches,
    activeBranchId,
    invoices,
    vouchers,
    accounts,
    transfers,
    journalEntries,
    currencies,
    notifications,
    quotes,
    supplierQuotes,
    installments,
    coupons,
    batches,
    cashDrawers,
    dailyClosures,
    auditLogs,
    rolePermissions,
    systemUsers,
    deviceUsers,
    securitySettings,
    storeSettings,
    archivedProducts,
    archivedAccounts,
    invoiceDrafts,
    errorLogs,
    custodyRecords,
    customSubAccounts,
    archivedJournalEntries,
    stockReservations,
    deletedInvoices,
    purchaseOrders,
    supplierEvaluations,
    supplierContracts,
    consignmentRecords,
    serialRecords,
    cheques,
    monthlyBudgets,
    fixedExpenses,
    failedPinAttempts,
    warehouseVarianceAlerts,
    warehouseAlertsReadKeys,
    warehouseAlertsDismissedKeys,
    lastWarehouseScanAt,
    operatingExpenses,
    employees,
    productBundles,
    fxConversions,
    fixedAssets,
    serviceTickets,
    commercialTasks,
    seasonalPromotions,
    wholesaleOrders,
    giftCards,
    recurringContracts,
    supplierPriceEntries,
    cashAccountTransfers,
    openingBalances,
    stockAdjustmentVouchers,
    debitCreditNotes,
    costCenters,
    lanConfig,
    networkDevices,
    subscription,
    activeCompanyId,
  ]);

  // Background 24h auto-backup & Weekly Database Vacuum (#41, #44)
  useEffect(() => {
    const nowMs = Date.now();
    if (storeSettings.autoBackupEvery24h !== false) {
      const lastMs = storeSettings.lastAutoBackupAt ? Date.parse(storeSettings.lastAutoBackupAt) : 0;
      if (!lastMs || nowMs - lastMs >= 24 * 60 * 60 * 1000) {
        saveLocalAutoSnapshot({
          version: '2.0',
          exportedAt: new Date().toISOString(),
          storeSettings,
          products,
          warehouses,
          invoices,
          vouchers,
          accounts,
          transfers,
          journalEntries,
          currencies,
          quotes,
          installments,
          coupons,
          batches,
          cashDrawers,
          dailyClosures,
        }).then((ok) => {
          if (ok) {
            updateStoreSettings({
              lastAutoBackupAt: new Date().toISOString(),
              lastBackupDate: new Date().toLocaleString('ar-YE'),
            });
          }
        }).catch(() => {});
      }
    }

    if (storeSettings.weeklyVacuumEnabled !== false) {
      const lastVacMs = storeSettings.lastWeeklyVacuumAt ? Date.parse(storeSettings.lastWeeklyVacuumAt) : 0;
      if (!lastVacMs || nowMs - lastVacMs >= 7 * 24 * 60 * 60 * 1000) {
        updateStoreSettings({ lastWeeklyVacuumAt: new Date().toISOString() });
        setAutoSnapshots((prev) => prev.slice(0, 4));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load IndexedDB rolling snapshots on mount & initialize database storage stats
  useEffect(() => {
    let cancelled = false;
    void getDatabaseStorageStats().then((stats) => {
      if (!cancelled) setDbStats(stats);
    });

    listLocalAutoSnapshots().then((snaps) => {
      if (!cancelled) {
        setAutoSnapshots(snaps);
      }
      if (!cancelled && storeSettings.autoBackupDaily) {
        const today = new Date().toISOString().split('T')[0];
        const hasTodaySnap = snaps.some((s) => (s.savedAt || '').startsWith(today));
        if (!hasTodaySnap) {
          saveLocalAutoSnapshot({
            version: '3.0',
            exportedAt: new Date().toISOString(),
            storeSettings,
            products,
            warehouses,
            branches,
            companies,
            invoices,
            vouchers,
            accounts,
            transfers,
            journalEntries,
            currencies,
            quotes,
            supplierQuotes,
            installments,
            coupons,
            batches,
            cashDrawers,
            cashAccountTransfers,
            openingBalances,
            stockAdjustmentVouchers,
            debitCreditNotes,
            costCenters,
            dailyClosures,
            auditLogs,
            systemUsers,
            fixedAssets,
          }).then((created) => {
            if (created && !cancelled) {
              listLocalAutoSnapshots().then((updated) => {
                if (!cancelled) setAutoSnapshots(updated);
              });
              updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
            }
          });
        }
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Currency Helpers (Unified YER Base)
  const getCurrencyRateInYER = (code: CurrencyCode): number => {
    if (!code || code === 'YER') return 1;
    const curr = currencies.find((c) => c.code === code);
    if (!curr || curr.rateAgainstBase <= 0) return 1;
    return curr.rateAgainstBase;
  };

  const convertToBaseYER = (
    amount: number,
    fromCode: CurrencyCode,
    customRate?: number
  ): number => {
    const rate = customRate && customRate > 0 ? customRate : getCurrencyRateInYER(fromCode);
    return Math.round(amount * rate * 100) / 100;
  };

  const convertFromBaseYER = (
    amountInYER: number,
    toCode: CurrencyCode = selectedCurrency
  ): number => {
    if (toCode === 'YER') return amountInYER;
    const rate = getCurrencyRateInYER(toCode);
    if (rate <= 0) return amountInYER;
    return amountInYER / rate;
  };

  const convertFromSAR = (amountInBaseYER: number): number => {
    return convertFromBaseYER(amountInBaseYER, selectedCurrency);
  };

  const formatCurrency = (amountInBaseYER: number): string => {
    const curr = currencies.find((c) => c.code === selectedCurrency) || currencies[0];
    const converted = convertFromBaseYER(amountInBaseYER, curr.code);
    return `${converted.toLocaleString('en-US', {
      minimumFractionDigits: curr.code === 'YER' ? 0 : 2,
      maximumFractionDigits: 2,
    })} ${curr.symbol}`;
  };

  const updateCurrencyRate = (code: CurrencyCode, rate: number) => {
    const target = currencies.find((c) => c.code === code);
    if (target?.isRateLocked) return;
    const safeRate = Math.max(0.0001, Number(rate) || 1);
    setCurrencies((prev) =>
      prev.map((c) => (c.code === code && !c.isRateLocked ? { ...c, rateAgainstBase: safeRate } : c))
    );
    addAuditLog({
      actionType: 'currency_rate_update',
      entityType: 'currency',
      entityRef: code,
      description: `تحديث سعر صرف عملة (${code}) إلى ${safeRate.toLocaleString('en-US')} ر.ي`,
      severity: 'normal',
      amount: safeRate,
    });
  };

  const toggleCurrencyRateLock = (code: CurrencyCode) => {
    setCurrencies((prev) =>
      prev.map((c) => (c.code === code ? { ...c, isRateLocked: !c.isRateLocked } : c))
    );
  };

  const updateCurrencyRatesBatch = (
    updates: Array<{
      code: CurrencyCode;
      rateAgainstBase: number;
      buyRate?: number;
      sellRate?: number;
    }>
  ) => {
    setCurrencies((prev) =>
      prev.map((curr) => {
        if (curr.isRateLocked) return curr;
        const match = updates.find((u) => u.code === curr.code);
        if (!match) return curr;
        return {
          ...curr,
          rateAgainstBase: Math.max(0.0001, Number(match.rateAgainstBase) || curr.rateAgainstBase),
          buyRate: match.buyRate !== undefined ? Math.max(0.0001, Number(match.buyRate) || 1) : curr.buyRate,
          sellRate: match.sellRate !== undefined ? Math.max(0.0001, Number(match.sellRate) || 1) : curr.sellRate,
        };
      })
    );
    addAuditLog({
      actionType: 'currency_rate_update',
      entityType: 'currency',
      entityRef: updates.map((u) => u.code).join(' / '),
      description: `تحديث فوري لأسعار الصرف والشراء والبيع: ${updates
        .map((u) => `${u.code}=${u.rateAgainstBase}`)
        .join(' | ')}`,
      severity: 'normal',
    });
  };

  const restoreDefaultCurrencies = (): { ok: boolean; message: string } => {
    setCurrencies((prev) => {
      const customExtras = prev.filter(
        (existing) => !initialCurrencies.some((def) => def.code === existing.code)
      );
      return [...initialCurrencies, ...customExtras];
    });
    const fallbackCode = (storeSettings.defaultCurrency || 'YER') as CurrencyCode;
    setSelectedCurrency(fallbackCode);
    addAuditLog({
      actionType: 'currency_rate_update',
      entityType: 'currency',
      entityRef: 'YER / SAR / USD',
      description: 'استعادة العملات الأساسية الافتراضية وأسعار الصرف المرجعية ومزامنة العرض',
      severity: 'normal',
    });
    return {
      ok: true,
      message: 'تمت استعادة العملات الافتراضية (YER / SAR / USD) ومزامنة أسعار الصرف بنجاح.',
    };
  };

  const addCurrency = (currency: Currency): { ok: boolean; message: string } => {
    const cleanCode = currency.code.trim().toUpperCase();
    const cleanName = currency.name.trim();
    const cleanSymbol = currency.symbol.trim() || cleanCode;
    if (!cleanCode || !cleanName) {
      return { ok: false, message: 'يرجى إدخال رمز العملة واسمها.' };
    }
    if (currencies.some((c) => c.code.toUpperCase() === cleanCode)) {
      return { ok: false, message: `العملة (${cleanCode}) مضافة مسبقاً.` };
    }
    setCurrencies((prev) => [
      ...prev,
      {
        code: cleanCode,
        name: cleanName,
        symbol: cleanSymbol,
        rateAgainstBase: Math.max(0.0001, Number(currency.rateAgainstBase) || 1),
        buyRate: currency.buyRate,
        sellRate: currency.sellRate,
      },
    ]);
    return { ok: true, message: `تمت إضافة عملة (${cleanName}) بنجاح.` };
  };

  const updateCurrency = (currency: Currency): { ok: boolean; message: string } => {
    const cleanName = currency.name.trim();
    const cleanSymbol = currency.symbol.trim() || currency.code;
    if (!cleanName) {
      return { ok: false, message: 'يرجى إدخال اسم العملة.' };
    }
    setCurrencies((prev) =>
      prev.map((c) =>
        c.code === currency.code
          ? {
              ...c,
              name: cleanName,
              symbol: cleanSymbol,
              rateAgainstBase: c.isBase ? 1 : Math.max(0.0001, Number(currency.rateAgainstBase) || c.rateAgainstBase),
              buyRate: currency.buyRate !== undefined ? Math.max(0.0001, Number(currency.buyRate) || 1) : c.buyRate,
              sellRate: currency.sellRate !== undefined ? Math.max(0.0001, Number(currency.sellRate) || 1) : c.sellRate,
            }
          : c
      )
    );
    addAuditLog({
      actionType: 'currency_rate_update',
      entityType: 'currency',
      entityRef: currency.code,
      description: `تعديل بيانات عملة (${cleanName} - ${currency.code})`,
      severity: 'normal',
    });
    return { ok: true, message: `تم تحديث عملة (${cleanName}) بنجاح.` };
  };

  const deleteCurrency = (code: CurrencyCode): { ok: boolean; message: string } => {
    const target = currencies.find((c) => c.code === code);
    if (!target) return { ok: false, message: 'العملة غير موجودة.' };
    if (target.isBase) {
      return { ok: false, message: 'لا يمكن حذف العملة الأساسية للنظام (ريال يمني).' };
    }
    setCurrencies((prev) => prev.filter((c) => c.code !== code));
    if (selectedCurrency === code) {
      setSelectedCurrency('YER');
    }
    addAuditLog({
      actionType: 'currency_delete',
      entityType: 'currency',
      entityRef: code,
      description: `حذف العملة (${target.name} - ${code}) من قائمة العملات`,
      severity: 'warning',
    });
    return { ok: true, message: `تم حذف عملة (${target.name}) بنجاح.` };
  };

  const addWarehouse = (whData: Omit<Warehouse, 'id'> & { id?: string }): Warehouse => {
    const created: Warehouse = {
      ...whData,
      id: whData.id || `wh-${Date.now()}`,
      branchId: whData.branchId || activeBranch.id,
    };

    // حفظ فوري ومباشر في التخزين الدائم (localStorage) قبل أي تأخير
    try {
      let currentList: Warehouse[] = warehouses;
      const raw = localStorage.getItem(`${STORAGE_KEY}_warehouses`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) currentList = parsed;
        } catch {}
      }
      const updated = [...currentList.filter((w) => w.id !== created.id), created];
      localStorage.setItem(`${STORAGE_KEY}_warehouses`, JSON.stringify(updated));
      localStorage.setItem('tajer_warehouses_master_backup', JSON.stringify(updated));
    } catch (err) {
      console.warn('Direct warehouse save warning:', err);
    }

    setWarehouses((prev) => [...prev.filter((w) => w.id !== created.id), created]);
    addAuditLog({
      actionType: 'warehouse_add',
      entityType: 'warehouse',
      entityRef: created.name,
      description: `إنشاء مخزن جديد (${created.name})${created.location ? ' — ' + created.location : ''}`,
      severity: 'normal',
    });
    return created;
  };

  const updateWarehouse = (wh: Warehouse) => {
    // حفظ فوري ومباشر في التخزين الدائم (localStorage)
    try {
      let currentList: Warehouse[] = warehouses;
      const raw = localStorage.getItem(`${STORAGE_KEY}_warehouses`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) currentList = parsed;
        } catch {}
      }
      const updated = currentList.map((w) => (w.id === wh.id ? wh : w));
      localStorage.setItem(`${STORAGE_KEY}_warehouses`, JSON.stringify(updated));
      localStorage.setItem('tajer_warehouses_master_backup', JSON.stringify(updated));
    } catch (err) {
      console.warn('Direct warehouse update warning:', err);
    }

    setWarehouses((prev) => prev.map((w) => (w.id === wh.id ? wh : w)));
    addAuditLog({
      actionType: 'warehouse_edit',
      entityType: 'warehouse',
      entityRef: wh.name,
      description: `تعديل بيانات المخزن (${wh.name})`,
      severity: 'normal',
    });
  };

  const deleteWarehouse = (id: string): { ok: boolean; message: string } => {
    if (id === 'wh-main' || warehouses.length <= 1) {
      return { ok: false, message: 'لا يمكن حذف مستودع الإنتاج التام الافتراضي للنظام.' };
    }
    const target = warehouses.find((w) => w.id === id);
    if (!target) return { ok: false, message: 'المخزن غير موجود.' };
    const fallbackWhId = warehouses.find((w) => w.id !== id)?.id || 'wh-main';
    // نقل الأصناف للمستودع البديل فوراً لمنع ضياع أي صنف
    setProducts((prev) => {
      const updated = prev.map((p) => (p.warehouseId === id ? { ...p, warehouseId: fallbackWhId } : p));
      try {
        localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(updated));
        localStorage.setItem('tajer_products_master_backup', JSON.stringify(updated));
      } catch (err) {
        console.warn('Storage flush fallback', err);
      }
      return updated;
    });

    const updatedWarehouses = warehouses.filter((w) => w.id !== id);
    try {
      localStorage.setItem(`${STORAGE_KEY}_warehouses`, JSON.stringify(updatedWarehouses));
      localStorage.setItem('tajer_warehouses_master_backup', JSON.stringify(updatedWarehouses));
    } catch (err) {
      console.warn('Direct warehouse delete sync warning:', err);
    }
    setWarehouses(updatedWarehouses);

    if (selectedWarehouseId === id) {
      setSelectedWarehouseId(null);
    }
    addAuditLog({
      actionType: 'warehouse_delete',
      entityType: 'warehouse',
      entityRef: target.name,
      description: `حذف المخزن (${target.name}) ونقل أصنافه تلقائياً للمستودع البديل لمنع فقدانها`,
      severity: 'warning',
    });
    return { ok: true, message: `تم حذف المخزن (${target.name}) ونقل كافة الأصناف لحمايتها من الضياع.` };
  };

  const addAccount = (accountData: Omit<AccountParty, 'id'> & { id?: string }): AccountParty => {
    const created: AccountParty = {
      ...accountData,
      id: accountData.id || `acc-${Date.now()}`,
    };
    setAccounts((prev) => [created, ...prev]);
    return created;
  };

  const updateAccount = (account: AccountParty) => {
    setAccounts((prev) => prev.map((a) => (a.id === account.id ? account : a)));
    addAuditLog({
      actionType: 'account_edit',
      entityType: 'account',
      entityRef: account.name,
      description: `تعديل بيانات الحساب/الطرف (${account.name})`,
      severity: 'normal',
    });
  };

  const deleteAccount = (id: string) => {
    const target = accounts.find((a) => a.id === id);
    setAccounts((prev) => prev.filter((a) => a.id !== id));
    if (target) {
      if (storeSettings.archiveInactiveAccounts !== false) {
        setArchivedAccounts((prev) => [target, ...prev.filter((x) => x.id !== target.id)].slice(0, 100));
      }
      addAuditLog({
        actionType: 'account_delete',
        entityType: 'account',
        entityRef: target.name,
        description: `${storeSettings.archiveInactiveAccounts !== false ? 'أرشفة وحذف' : 'حذف'} الحساب (${target.name})`,
        severity: 'warning',
      });
    }
  };

  const restoreArchivedAccount = (id: string) => {
    const target = archivedAccounts.find((a) => a.id === id);
    if (!target) return;
    setArchivedAccounts((prev) => prev.filter((a) => a.id !== id));
    setAccounts((prev) => (prev.some((a) => a.id === target.id) ? prev : [target, ...prev]));
    addAuditLog({
      actionType: 'system_maintenance',
      entityType: 'account',
      entityRef: target.name,
      description: `استعادة الحساب المؤرشف (${target.name})`,
      severity: 'normal',
    });
  };

  const addAuditLog = (params: {
    actionType: AuditActionType;
    entityType: AuditLogEntry['entityType'];
    entityRef: string;
    description: string;
    beforeSummary?: string;
    afterSummary?: string;
    severity?: AuditSeverity;
    amount?: number;
  }) => {
    if (storeSettings.enableAuditTrail === false && params.severity !== 'critical') {
      return;
    }
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    const time = now.toTimeString().slice(0, 8);
    const entry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: now.toISOString(),
      date,
      time,
      actorName: securitySettings.activeUserName || 'مدير النظام',
      actorRole: securitySettings.activeRole || 'admin',
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      actionType: params.actionType,
      entityType: params.entityType,
      entityRef: params.entityRef,
      description: params.description,
      ...(params.beforeSummary ? { beforeSummary: params.beforeSummary } : {}),
      ...(params.afterSummary ? { afterSummary: params.afterSummary } : {}),
      severity: params.severity || 'normal',
      amount: params.amount,
    };
    setAuditLogs((prev) => [entry, ...prev].slice(0, 500));
  };

  // Business Actions
  const addInvoice = (invoiceData: Omit<Invoice, 'id' | 'invoiceNumber'> & { invoiceNumber?: string }): Invoice => {
    let invoiceNumber = invoiceData.invoiceNumber;
    if (!invoiceNumber) {
      if (invoiceData.type === 'sale') {
        const saleCount = invoices.filter((i) => i.type === 'sale').length + 1;
        invoiceNumber = `رقم #${saleCount}`;
      } else {
        const purCount = invoices.filter((i) => i.type === 'purchase').length + 1;
        invoiceNumber = `PUR-2026-${String(purCount + 40).padStart(4, '0')}`;
      }
    }

    const currCode = invoiceData.currencyCode || 'YER';
    const effectiveRate =
      invoiceData.exchangeRate && invoiceData.exchangeRate > 0
        ? invoiceData.exchangeRate
        : getCurrencyRateInYER(currCode);
    const netInInvoiceCurr = invoiceData.isFreeSamples ? 0 : (invoiceData.netAmount ?? invoiceData.totalAmount);
    const baseNetAmount = invoiceData.isFreeSamples ? 0 : Math.round(netInInvoiceCurr * effectiveRate * 100) / 100;
    const grnNumber =
      invoiceData.type === 'purchase' && !invoiceData.isReturn
        ? invoiceData.goodsReceiptNoticeNumber || `GRN-${String(invoices.filter((i) => i.type === 'purchase').length + 101).padStart(4, '0')}`
        : undefined;

    const normalizeDrawerCurr = (drw?: CashDrawer): CurrencyCode => {
      if (!drw) return 'YER';
      if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
      if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
      return (drw.currencyCode as CurrencyCode) || 'YER';
    };

    const resolvedDrawer =
      (invoiceData.cashDrawerId ? cashDrawers.find((d) => d.id === invoiceData.cashDrawerId) : undefined) ||
      cashDrawers.find((d) => normalizeDrawerCurr(d) === currCode) ||
      cashDrawers.find((d) => d.id === 'drw-main') ||
      cashDrawers[0];

    const totalCogsYERForProfit = Math.round(
      invoiceData.items.reduce((sum, it) => {
        const factor = Math.max(1, it.unitFactor ?? 1);
        const baseQty = (it.baseQuantity ?? it.quantity * factor) + (it.freeQuantity || 0) * factor;
        const prod = products.find((p) => p.id === it.productId);
        const unitCost = prod ? prod.costPrice : it.costPrice;
        return sum + baseQty * unitCost;
      }, 0) * 100
    ) / 100;

    const saleMerchandiseRevCurr = Math.max(
      0,
      netInInvoiceCurr - (invoiceData.taxAmount || 0) - (invoiceData.deliveryFee || 0)
    );
    const saleMerchandiseRevYER = Math.round(saleMerchandiseRevCurr * effectiveRate * 100) / 100;
    const computedBaseNetProfitYER =
      invoiceData.type === 'sale'
        ? Math.round(
            (invoiceData.isReturn
              ? -(saleMerchandiseRevYER - totalCogsYERForProfit)
              : saleMerchandiseRevYER - totalCogsYERForProfit) * 100
          ) / 100
        : undefined;
    const computedNetProfitAmount =
      typeof computedBaseNetProfitYER === 'number'
        ? Math.round((computedBaseNetProfitYER / effectiveRate) * 100) / 100
        : undefined;

    const targetStatus: PostingStatus = invoiceData.postingStatus || 'posted';
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    const resolvedBranch =
      (invoiceData.branchId ? branches.find((b) => b.id === invoiceData.branchId) : undefined) ||
      (invoiceData.branchName ? branches.find((b) => b.name === invoiceData.branchName) : undefined) ||
      activeBranch;

    const newInvoice: Invoice = {
      ...invoiceData,
      id: `inv-${Date.now()}`,
      invoiceNumber,
      goodsReceiptNoticeNumber: grnNumber,
      exchangeRate: effectiveRate,
      baseCurrencyCode: 'YER',
      baseNetAmount,
      netAmount: netInInvoiceCurr,
      totalAmount: invoiceData.isFreeSamples ? 0 : invoiceData.totalAmount,
      paidAmount: invoiceData.isFreeSamples ? 0 : invoiceData.paidAmount,
      remainingAmount: invoiceData.isFreeSamples ? 0 : invoiceData.remainingAmount,
      cashDrawerId: resolvedDrawer?.id,
      cashDrawerName: invoiceData.cashDrawerName || resolvedDrawer?.name,
      baseNetProfitYER: invoiceData.baseNetProfitYER ?? computedBaseNetProfitYER,
      netProfitAmount: invoiceData.netProfitAmount ?? computedNetProfitAmount,
      postingStatus: targetStatus,
      postedAt: targetStatus !== 'draft' ? invoiceData.postedAt || nowIso : undefined,
      approvedBy: targetStatus === 'approved' ? invoiceData.approvedBy || activeUserDisplay : undefined,
      approvedAt: targetStatus === 'approved' ? invoiceData.approvedAt || nowIso : undefined,
      isLocked: targetStatus === 'approved',
      branchId: resolvedBranch.id,
      branchName: invoiceData.branchName || resolvedBranch.name,
      fiscalYear: invoiceData.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString(),
      createdBy: invoiceData.createdBy || activeUserDisplay,
      createdAt: invoiceData.createdAt || nowIso,
    };

    if (targetStatus === 'draft') {
      setInvoices((prev) => [newInvoice, ...prev]);
      addAuditLog({
        actionType: 'invoice_create',
        entityType: 'invoice',
        entityRef: invoiceNumber,
        description: `حفظ مسودة غير مرحلة للفاتورة (${invoiceNumber}) — ${invoiceData.partyName}`,
        severity: 'normal',
        amount: baseNetAmount,
        afterSummary: `الحالة: مسودة غير مرحلة | المبلغ: ${netInInvoiceCurr.toLocaleString('en-US')} ${invoiceData.currencySymbol || 'يمني'} | الأصناف: ${invoiceData.items.length}`,
      });
      return newInvoice;
    }

    if (invoiceData.purchaseOrderId) {
      setPurchaseOrders((prev) =>
        prev.map((po) =>
          po.id === invoiceData.purchaseOrderId
            ? { ...po, status: 'converted', convertedInvoiceNumber: invoiceNumber }
            : po
        )
      );
    }

    // Track serial numbers consumed or added (#24)
    const soldSerialSet = new Set<string>();
    invoiceData.items.forEach((it) => {
      (it.selectedSerials || []).forEach((s) => soldSerialSet.add(s));
    });
    if (soldSerialSet.size > 0) {
      setSerialRecords((prev) =>
        prev.map((rec) =>
          soldSerialSet.has(rec.serialNumber)
            ? {
                ...rec,
                status: invoiceData.type === 'sale' && !invoiceData.isReturn ? 'sold' : 'available',
                invoiceNumber,
                customerName: invoiceData.partyName,
              }
            : rec
        )
      );
    }

    // Update active consignment sales counts (#18)
    if (invoiceData.type === 'sale' && !invoiceData.isReturn) {
      setConsignmentRecords((prev) =>
        prev.map((con) => {
          const line = invoiceData.items.find((it) => it.productId === con.productId);
          if (!line || con.status === 'settled') return con;
          const baseQty = line.baseQuantity ?? line.quantity * Math.max(1, line.unitFactor ?? 1);
          const availableToSell = Math.max(0, con.qtyReceived - con.qtySold);
          if (availableToSell <= 0) return con;
          const inc = Math.min(availableToSell, baseQty);
          return { ...con, qtySold: con.qtySold + inc };
        })
      );
    }

    setInvoices((prev) => {
      const next = [newInvoice, ...prev];
      if (invoiceData.isReturn && invoiceData.relatedInvoiceId) {
        return next.map((orig) => {
          if (orig.id !== invoiceData.relatedInvoiceId) return orig;
          const origRemaining = orig.remainingAmount ?? 0;
          const nextRemaining = Math.max(0, origRemaining - netInInvoiceCurr);

          const updatedItems = (orig.items || []).map((origLine) => {
            const retLine = invoiceData.items.find(
              (it) => it.productId === origLine.productId
            );
            if (!retLine) return origLine;
            const prevReturned = origLine.returnedQuantity || 0;
            return {
              ...origLine,
              returnedQuantity: prevReturned + retLine.quantity,
            };
          });

          const totalOrigQty = updatedItems.reduce((acc, it) => acc + (it.quantity || 0), 0);
          const totalReturnedQty = updatedItems.reduce((acc, it) => acc + (it.returnedQuantity || 0), 0);
          const isFullyReturned = totalReturnedQty >= totalOrigQty && totalOrigQty > 0;
          const returnStatus: 'none' | 'partial' | 'full' = isFullyReturned
            ? 'full'
            : totalReturnedQty > 0
            ? 'partial'
            : 'none';

          const nextReturnedTotal = (orig.returnedTotalAmount || 0) + netInInvoiceCurr;

          return {
            ...orig,
            items: updatedItems,
            returnStatus,
            returnedTotalAmount: nextReturnedTotal,
            remainingAmount: nextRemaining,
            status: nextRemaining === 0 ? 'paid' : orig.status,
            adjustmentNote: `تم عمل مرتجع (${invoiceNumber}) بمبلغ ${netInInvoiceCurr.toLocaleString('en-US')} ${invoiceData.currencySymbol || 'يمني'} [${returnStatus === 'full' ? 'مرتجع كلي' : 'مرتجع جزئي'}]`,
          };
        });
      }
      return next;
    });

    // Proportional shipping + customs cost allocation for purchase invoices (if enabled)
    const allocatableFeesCurr = (invoiceData.otherFees || 0) + (invoiceData.customsFee || 0);
    const shouldAllocateShipping =
      invoiceData.type === 'purchase' &&
      !invoiceData.isReturn &&
      Boolean(invoiceData.allocateShippingToCost) &&
      allocatableFeesCurr > 0;
    const totalShippingYER = shouldAllocateShipping ? allocatableFeesCurr * effectiveRate : 0;
    const totalMerchandiseSubtotal = invoiceData.items.reduce((acc, it) => acc + Math.max(0, it.subtotal), 0);
    const totalBasePurchaseQty = invoiceData.items.reduce(
      (acc, it) => acc + Math.max(0, it.baseQuantity ?? it.quantity * Math.max(1, it.unitFactor ?? 1)),
      0
    );
    const allocMethod = invoiceData.shippingAllocationMethod || 'by_value';

    // Update inventory stock (including inboundQty & outboundQty) based on type and return status
    let foundNegative = false;
    const newNotifications: AppNotification[] = [];
    const updatedCloudProducts: ProductItem[] = [];

    setProducts((prev) =>
      prev.map((prod) => {
        const itemLine = invoiceData.items.find((it) => it.productId === prod.id);
        if (!itemLine) return prod;

        // Multi-unit quantity resolution (e.g., 2 كرتون × 24 حبة = 48 حبة) + freeQuantity (الكمية المجانية)
        const factor = Math.max(1, itemLine.unitFactor ?? 1);
        const totalLineBaseQty =
          (itemLine.baseQuantity ?? itemLine.quantity * factor) + (itemLine.freeQuantity || 0) * factor;

        let newQty = prod.quantity;
        let newInbound = prod.inboundQty ?? prod.quantity;
        let newOutbound = prod.outboundQty ?? 0;
        let updatedCostPrice = prod.costPrice;
        let updatedLayers = [...(prod.stockLayers || [])];
        const method = prod.costMethod || 'AVG';

        if (invoiceData.type === 'sale') {
          if (invoiceData.isReturn) {
            newQty = prod.quantity + totalLineBaseQty;
            newInbound += totalLineBaseQty;
            updatedLayers.push({
              id: `lay-${Date.now()}-${prod.id}`,
              date: invoiceData.date,
              qtyRemaining: totalLineBaseQty,
              unitCostYER: prod.costPrice,
              sourceRef: invoiceNumber,
            });
          } else {
            newQty = prod.quantity - totalLineBaseQty;
            newOutbound += totalLineBaseQty;
            if (newQty < 0) {
              foundNegative = true;
            }
            // FIFO / LIFO layer consumption (#30)
            if ((method === 'FIFO' || method === 'LIFO') && updatedLayers.length > 0) {
              let toConsume = totalLineBaseQty;
              let consumedValue = 0;
              let consumedQty = 0;
              const indices =
                method === 'FIFO'
                  ? updatedLayers.map((_, i) => i)
                  : updatedLayers.map((_, i) => i).reverse();
              for (const idx of indices) {
                if (toConsume <= 0) break;
                const layer = updatedLayers[idx];
                if (!layer || layer.qtyRemaining <= 0) continue;
                const take = Math.min(layer.qtyRemaining, toConsume);
                consumedValue += take * layer.unitCostYER;
                consumedQty += take;
                toConsume -= take;
                updatedLayers[idx] = { ...layer, qtyRemaining: layer.qtyRemaining - take };
              }
              updatedLayers = updatedLayers.filter((l) => l.qtyRemaining > 0);
              if (consumedQty > 0 && updatedLayers.length > 0) {
                const remVal = updatedLayers.reduce((s, l) => s + l.qtyRemaining * l.unitCostYER, 0);
                const remQty = updatedLayers.reduce((s, l) => s + l.qtyRemaining, 0);
                if (remQty > 0) updatedCostPrice = Math.round((remVal / remQty) * 100) / 100;
              } else if (consumedQty > 0) {
                updatedCostPrice = Math.round((consumedValue / consumedQty) * 100) / 100;
              }
            }
          }
        } else {
          if (invoiceData.isReturn) {
            newQty = prod.quantity - totalLineBaseQty;
            newOutbound += totalLineBaseQty;
            if (newQty < 0) {
              foundNegative = true;
            }
          } else {
            newQty = prod.quantity + totalLineBaseQty;
            newInbound += totalLineBaseQty;

            const allowCostAutoUpdate = !invoiceData.isFreeSamples && storeSettings.autoUpdateCostOnPurchase !== false;
            let batchUnitCostYER = prod.costPrice;
            if (invoiceData.isFreeSamples) {
              batchUnitCostYER = 0;
            } else if (shouldAllocateShipping && totalLineBaseQty > 0 && allowCostAutoUpdate) {
              const weightRatio =
                allocMethod === 'by_qty' && totalBasePurchaseQty > 0
                  ? totalLineBaseQty / totalBasePurchaseQty
                  : totalMerchandiseSubtotal > 0
                  ? Math.max(0, itemLine.subtotal) / totalMerchandiseSubtotal
                  : 0;
              const lineShippingShareYER = totalShippingYER * weightRatio;
              const lineBaseMerchYER = Math.max(0, itemLine.subtotal) * effectiveRate;
              const landedUnitCostYER = Math.round(((lineBaseMerchYER + lineShippingShareYER) / totalLineBaseQty) * 100) / 100;
              if (landedUnitCostYER > 0) {
                batchUnitCostYER = landedUnitCostYER;
                updatedCostPrice = landedUnitCostYER;
              }
            } else if (itemLine.unitPrice > 0 && allowCostAutoUpdate) {
              const lineUnitCostYER = Math.round(((itemLine.unitPrice * effectiveRate) / factor) * 100) / 100;
              if (lineUnitCostYER > 0) {
                batchUnitCostYER = lineUnitCostYER;
                if (method === 'AVG' && storeSettings.useWeightedAvgCost !== false && prod.quantity > 0) {
                  const existingVal = prod.quantity * prod.costPrice;
                  const newVal = totalLineBaseQty * lineUnitCostYER;
                  updatedCostPrice = Math.round(((existingVal + newVal) / (prod.quantity + totalLineBaseQty)) * 100) / 100;
                } else if (method === 'AVG') {
                  updatedCostPrice = lineUnitCostYER;
                }
              }
            }

            updatedLayers.push({
              id: `lay-${Date.now()}-${prod.id}`,
              date: invoiceData.date,
              qtyRemaining: totalLineBaseQty,
              unitCostYER: batchUnitCostYER,
              sourceRef: invoiceNumber,
            });
          }
        }

        // Check for shortage / out of stock alerts
        if (invoiceData.type === 'sale' && !invoiceData.isReturn) {
          if (newQty <= 0) {
            newNotifications.push({
              id: `notif-out-${Date.now()}-${prod.id}`,
              title: 'تنبيه النواقص (نفاد الصنف)',
              message: `الصنف (${prod.name}) وصل إلى ${newQty <= 0 ? 'الصفر أو السالب' : newQty} ونفد من المخزن!`,
              type: 'alert',
              timestamp: 'الآن',
              read: false,
              actionRoute: 'warehouse',
            });
          } else if (newQty <= prod.minAlertQuantity) {
            newNotifications.push({
              id: `notif-low-${Date.now()}-${prod.id}`,
              title: 'تنبيه انخفاض المخزون (النواقص)',
              message: `الصنف (${prod.name}) وصل إلى الحد الأدنى (${newQty} ${prod.unit}). يرجى طلب توريد جديد فوراً.`,
              type: 'warning',
              timestamp: 'الآن',
              read: false,
              actionRoute: 'warehouse',
            });
          }
        }

        const updatedUnits =
          updatedCostPrice !== prod.costPrice && prod.units && prod.units.length > 0
            ? prod.units.map((u) => ({
                ...u,
                costPrice: Math.round(updatedCostPrice * u.conversionFactor * 100) / 100,
              }))
            : prod.units;

        const updatedProd: ProductItem = {
          ...prod,
          costPrice: updatedCostPrice,
          units: updatedUnits,
          quantity: newQty,
          inboundQty: newInbound,
          outboundQty: newOutbound,
          stockLayers: updatedLayers,
        };
        updatedCloudProducts.push(updatedProd);
        return updatedProd;
      })
    );

    if (shouldAllocateShipping) {
      addAuditLog({
        actionType: 'shipping_cost_allocate',
        entityType: 'invoice',
        entityRef: invoiceNumber,
        description: `توزيع مصاريف شحن ونقل (${totalShippingYER.toLocaleString('en-US')} ر.ي) تلقائياً على تكلفة الأصناف في فاتورة ${invoiceNumber}`,
        severity: 'normal',
        amount: totalShippingYER,
      });
    }

    if (foundNegative) {
      const alertMsg = 'توجد حركة للأصناف بالسالب.. يرجى مراجعة الفواتير وتواريخها';
      setNegativeStockWarning(alertMsg);
      newNotifications.push({
        id: `notif-neg-${Date.now()}`,
        title: 'تنبيه حركة الأصناف بالسالب',
        message: alertMsg,
        type: 'alert',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'reports',
      });
    }

    if (newNotifications.length > 0) {
      setNotifications((prev) => [...newNotifications, ...prev]);
    }

    // Update account balances in Unified YER Base
    if (invoiceData.partyName) {
      const remainingCurr = typeof invoiceData.remainingAmount === 'number'
        ? invoiceData.remainingAmount
        : invoiceData.paymentMethod === 'credit'
        ? netInInvoiceCurr
        : 0;
      const remainingBaseYER = Math.round(remainingCurr * effectiveRate * 100) / 100;

      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.name === invoiceData.partyName) {
            if (invoiceData.type === 'sale') {
              if (invoiceData.isReturn) {
                return { ...acc, balance: acc.balance + remainingBaseYER };
              } else {
                return { ...acc, balance: acc.balance - remainingBaseYER };
              }
            } else {
              if (invoiceData.isReturn) {
                return { ...acc, balance: acc.balance - remainingBaseYER };
              } else {
                return { ...acc, balance: acc.balance + remainingBaseYER };
              }
            }
          }
          return acc;
        })
      );
    }

    // Add notification
    const isImmediatePay =
      invoiceData.paymentMethod === 'cash' ||
      invoiceData.paymentMethod === 'bank_transfer' ||
      invoiceData.paymentMethod === 'card' ||
      invoiceData.saleType === 'cash' ||
      invoiceData.purchaseType === 'cash';
    const invoiceTitle = invoiceData.type === 'sale'
      ? (invoiceData.isReturn
          ? 'فاتورة مرتجع مبيعات'
          : invoiceData.paymentMethod === 'bank_transfer'
          ? 'فاتورة بيع (تحويل صرافة/بنك)'
          : invoiceData.saleType === 'cash' || invoiceData.paymentMethod === 'cash'
          ? 'فاتورة بيع نقدي'
          : 'فاتورة بيع آجل')
      : (invoiceData.isReturn
          ? 'فاتورة مرتجع مشتريات'
          : invoiceData.paymentMethod === 'bank_transfer'
          ? 'فاتورة شراء (تحويل صرافة/بنك)'
          : invoiceData.purchaseType === 'cash' || invoiceData.paymentMethod === 'cash'
          ? 'فاتورة شراء نقدي'
          : 'فاتورة شراء آجل');

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: invoiceData.type === 'sale' ? invoiceTitle : (invoiceData.isReturn ? 'مرتجع مشتريات' : 'فاتورة مشتريات جديدة'),
      message: `تم اعتماد وقفل فاتورة ${invoiceNumber} بمبلغ ${netInInvoiceCurr.toLocaleString('en-US')} ${invoiceData.currencySymbol || 'يمني'} (${baseNetAmount.toLocaleString('en-US')} ر.ي) لصالح ${invoiceData.partyName}`,
      type: 'success',
      timestamp: 'الآن',
      read: false,
      actionRoute: 'invoices',
    };
    setNotifications((prev) => [notif, ...prev]);

    // Update target cash/bank/exchange drawer (converted accurately to drawer's currency)
    const paidCashUpfrontCurr = invoiceData.isFreeSamples
      ? 0
      : isImmediatePay
      ? invoiceData.paidAmount ?? netInInvoiceCurr
      : invoiceData.paidAmount ?? 0;
    const paidCashUpfrontYER = Math.round(paidCashUpfrontCurr * effectiveRate * 100) / 100;
    if (paidCashUpfrontYER > 0) {
      const cashDeltaYER =
        invoiceData.type === 'sale'
          ? invoiceData.isReturn
            ? -paidCashUpfrontYER
            : paidCashUpfrontYER
          : invoiceData.isReturn
          ? paidCashUpfrontYER
          : -paidCashUpfrontYER;
      setCashDrawers((prev) => {
        const targetId = resolvedDrawer?.id || prev[0]?.id;
        return prev.map((drw) => {
          if (drw.id !== targetId) return drw;
          const drwCurr = normalizeDrawerCurr(drw);
          const drwRate = Math.max(0.01, getCurrencyRateInYER(drwCurr));
          const deltaInDrawerCurr =
            drwCurr === currCode
              ? (invoiceData.type === 'sale'
                  ? invoiceData.isReturn
                    ? -paidCashUpfrontCurr
                    : paidCashUpfrontCurr
                  : invoiceData.isReturn
                  ? paidCashUpfrontCurr
                  : -paidCashUpfrontCurr)
              : Math.round((cashDeltaYER / drwRate) * 100) / 100;
          return { ...drw, currentBalance: Math.round((drw.currentBalance + deltaInDrawerCurr) * 100) / 100 };
        });
      });
    }

    // Non-blocking Firebase Firestore write (with IndexedDB offline cache)
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveInvoiceToCloud(firebaseUser.uid, newInvoice).catch(() => {});
      updatedCloudProducts.forEach((p) => {
        saveItemToCloud(firebaseUser.uid, p).catch(() => {});
      });
    }

    // Record in Hidden Admin Audit Trail
    const belowCostItems = invoiceData.type === 'sale' && !invoiceData.isReturn
      ? invoiceData.items.filter((line) => {
          const factor = Math.max(1, line.unitFactor ?? 1);
          const prod = products.find((p) => p.id === line.productId);
          const effectiveCost = (prod ? prod.costPrice : line.costPrice) * factor;
          return line.unitPrice * effectiveRate < effectiveCost;
        })
      : [];

    const auditAction: AuditActionType = invoiceData.isReturn
      ? invoiceData.type === 'sale'
        ? 'sales_return'
        : 'purchase_return'
      : belowCostItems.length > 0
      ? 'below_cost_sale'
      : 'invoice_create';

    addAuditLog({
      actionType: auditAction,
      entityType: 'invoice',
      entityRef: invoiceNumber,
      description:
        belowCostItems.length > 0
          ? `تحذير بيع بأقل من التكلفة في فاتورة ${invoiceNumber} (${invoiceData.partyName}): ${belowCostItems.map((b) => b.productName).join('، ')}`
          : `${targetStatus === 'approved' ? 'إنشاء واعتماد نهائي' : 'إنشاء وترحيل'} ${invoiceTitle} (${invoiceNumber}) لصالح ${invoiceData.partyName}`,
      severity: belowCostItems.length > 0 || foundNegative ? 'warning' : 'normal',
      amount: baseNetAmount,
      afterSummary: `الحالة: ${targetStatus === 'approved' ? 'معتمد نهائياً' : 'مرحل'} | المبلغ: ${netInInvoiceCurr.toLocaleString('en-US')} ${invoiceData.currencySymbol || 'يمني'} | الدفع: ${invoiceData.paymentMethod}`,
    });

    // 6. Auto-Posting to Daily Journal Entries (ترحيل القيود التلقائي)
    if (baseNetAmount > 0 && storeSettings.autoPostJournalEntries !== false) {
      const autoSeq = String(journalEntries.length + 501).padStart(4, '0');
      const autoEntryNum = `JE-AUTO-${autoSeq}`;
      const paidYER = Math.round(paidCashUpfrontCurr * effectiveRate * 100) / 100;
      const creditYER = Math.max(0, Math.round((baseNetAmount - paidYER) * 100) / 100);
      const totalCogsYER = totalCogsYERForProfit;
      const drawerAccId = resolvedDrawer?.id || 'cash-main';
      const drawerAccName = resolvedDrawer?.name || 'الصندوق الرئيسي';

      const lines: JournalEntry['lines'] = [];

      if (invoiceData.type === 'sale' && !invoiceData.isReturn) {
        if (paidYER > 0) {
          lines.push({
            accountId: drawerAccId,
            accountName: drawerAccName,
            debit: paidYER,
            credit: 0,
            description: `${invoiceData.paymentMethod === 'bank_transfer' ? 'تحويل صرافة/بنك' : 'تحصيل نقدي فوري'} — ${invoiceNumber}`,
          });
        }
        if (creditYER > 0) {
          lines.push({
            accountId: 'acc-party',
            accountName: invoiceData.partyName || 'حساب العملاء',
            debit: creditYER,
            credit: 0,
            description: `ذمم عملاء آجلة — ${invoiceNumber}`,
          });
        }
        lines.push({
          accountId: 'rev-sales',
          accountName: 'إيرادات المبيعات',
          debit: 0,
          credit: baseNetAmount,
          description: `ترحيل صافي المبيعات (${invoiceData.partyName})`,
        });
        if (totalCogsYER > 0) {
          lines.push(
            {
              accountId: 'exp-cogs',
              accountName: 'تكلفة البضاعة المباعة',
              debit: totalCogsYER,
              credit: 0,
              description: `إثبات تكلفة مبيعات ${invoiceNumber}`,
            },
            {
              accountId: 'inv-stock',
              accountName: invoiceData.warehouseName || 'المخزون السلعي',
              debit: 0,
              credit: totalCogsYER,
              description: `صرف مخزني تلقائي — ${invoiceNumber}`,
            }
          );
        }
      } else if (invoiceData.type === 'sale' && invoiceData.isReturn) {
        lines.push({
          accountId: 'rev-sales-return',
          accountName: 'مردودات المبيعات',
          debit: baseNetAmount,
          credit: 0,
          description: `ترحيل مرتجع مبيعات (${invoiceData.partyName})`,
        });
        if (paidYER > 0) {
          lines.push({
            accountId: drawerAccId,
            accountName: drawerAccName,
            debit: 0,
            credit: paidYER,
            description: `رد نقدي لمرتجع مبيعات — ${invoiceNumber}`,
          });
        }
        if (creditYER > 0) {
          lines.push({
            accountId: 'acc-party',
            accountName: invoiceData.partyName || 'حساب العملاء',
            debit: 0,
            credit: creditYER,
            description: `تخفيض مديونية العميل — ${invoiceNumber}`,
          });
        }
        if (totalCogsYER > 0) {
          lines.push(
            {
              accountId: 'inv-stock',
              accountName: invoiceData.warehouseName || 'المخزون السلعي',
              debit: totalCogsYER,
              credit: 0,
              description: `إعادة بضاعة للمخزون — ${invoiceNumber}`,
            },
            {
              accountId: 'exp-cogs',
              accountName: 'تكلفة البضاعة المباعة',
              debit: 0,
              credit: totalCogsYER,
              description: `عكس تكلفة مرتجع ${invoiceNumber}`,
            }
          );
        }
      } else if (invoiceData.type === 'purchase' && !invoiceData.isReturn) {
        lines.push({
          accountId: 'inv-stock',
          accountName: invoiceData.warehouseName || 'المخزون السلعي والمشتريات',
          debit: baseNetAmount,
          credit: 0,
          description: `توريد مشتريات (${invoiceData.partyName})`,
        });
        if (paidYER > 0) {
          lines.push({
            accountId: drawerAccId,
            accountName: drawerAccName,
            debit: 0,
            credit: paidYER,
            description: `${invoiceData.paymentMethod === 'bank_transfer' ? 'سداد تحويل صرافة/بنك' : 'سداد نقدي لمشتريات'} — ${invoiceNumber}`,
          });
        }
        if (creditYER > 0) {
          lines.push({
            accountId: 'acc-party',
            accountName: invoiceData.partyName || 'ذمم الموردين',
            debit: 0,
            credit: creditYER,
            description: `مستحقات مورد آجلة — ${invoiceNumber}`,
          });
        }
      } else {
        if (paidYER > 0) {
          lines.push({
            accountId: drawerAccId,
            accountName: drawerAccName,
            debit: paidYER,
            credit: 0,
            description: `استرداد نقدي لمرتجع مشتريات — ${invoiceNumber}`,
          });
        }
        if (creditYER > 0) {
          lines.push({
            accountId: 'acc-party',
            accountName: invoiceData.partyName || 'ذمم الموردين',
            debit: creditYER,
            credit: 0,
            description: `تخفيض رصيد المورد — ${invoiceNumber}`,
          });
        }
        lines.push({
          accountId: 'inv-stock',
          accountName: invoiceData.warehouseName || 'مردودات المشتريات والمخزون',
          debit: 0,
          credit: baseNetAmount,
          description: `ترحيل مرتجع مشتريات (${invoiceData.partyName})`,
        });
      }

      // Auto-Fraction Adjustment (#31): balance sub-unit rounding difference to rounding account
      let sumDr = Math.round(lines.reduce((s, l) => s + l.debit, 0) * 100) / 100;
      let sumCr = Math.round(lines.reduce((s, l) => s + l.credit, 0) * 100) / 100;
      if (storeSettings.autoFractionAdjustment && Math.abs(sumDr - sumCr) > 0.001 && Math.abs(sumDr - sumCr) <= 50) {
        const diff = Math.round((sumDr - sumCr) * 100) / 100;
        if (diff > 0) {
          lines.push({
            accountId: 'acc-rounding-diff',
            accountName: 'حساب فروقات تقريب وكسور العملات',
            debit: 0,
            credit: diff,
            description: `تسوية كسور تلقائية — ${invoiceNumber}`,
          });
        } else {
          lines.push({
            accountId: 'acc-rounding-diff',
            accountName: 'حساب فروقات تقريب وكسور العملات',
            debit: Math.abs(diff),
            credit: 0,
            description: `تسوية كسور تلقائية — ${invoiceNumber}`,
          });
        }
        sumDr = Math.round(lines.reduce((s, l) => s + l.debit, 0) * 100) / 100;
        sumCr = Math.round(lines.reduce((s, l) => s + l.credit, 0) * 100) / 100;
      }

      const autoJournal: JournalEntry = {
        id: `je-auto-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        entryNumber: autoEntryNum,
        date: invoiceData.date,
        description: `ترحيل تلقائي: ${invoiceTitle} (${invoiceNumber}) — ${invoiceData.partyName}`,
        lines,
        totalDebit: sumDr,
        totalCredit: sumCr,
        isAutoPosted: true,
        sourceRef: invoiceNumber,
        currencyCode: currCode,
        exchangeRate: effectiveRate,
        branchId: newInvoice.branchId,
        branchName: newInvoice.branchName,
        fiscalYear: newInvoice.fiscalYear,
        createdBy: newInvoice.createdBy,
        createdAt: newInvoice.createdAt,
        costCenterId: newInvoice.costCenterId,
        costCenterName: newInvoice.costCenterName,
      };

      setJournalEntries((prev) => [autoJournal, ...prev]);

      if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
        saveTransactionToCloud(firebaseUser.uid, {
          id: autoJournal.id,
          referenceNumber: autoEntryNum,
          txType: 'journal',
          date: autoJournal.date,
          accountName: invoiceData.partyName,
          amount: sumDr,
          currency: 'YER',
          description: autoJournal.description,
          relatedInvoiceNumber: invoiceNumber,
        }).catch(() => {});
      }
    }

    return newInvoice;
  };

  const updateInvoice = (updated: Invoice): boolean => {
    const oldInv = invoices.find((i) => i.id === updated.id);
    if (!oldInv) return false;
    if (oldInv.isLocked || oldInv.postingStatus === 'approved') {
      return false;
    }

    const oldStatus: PostingStatus = oldInv.postingStatus || 'posted';
    const newStatus: PostingStatus = updated.postingStatus || oldStatus;
    const oldWasDraft = oldStatus === 'draft';
    const newIsDraft = newStatus === 'draft';

    const oldRate =
      oldInv.exchangeRate && oldInv.exchangeRate > 0
        ? oldInv.exchangeRate
        : getCurrencyRateInYER(oldInv.currencyCode || 'YER');
    const oldNetCurr = oldInv.netAmount ?? oldInv.totalAmount;
    const oldRemainingCurr =
      typeof oldInv.remainingAmount === 'number'
        ? oldInv.remainingAmount
        : oldInv.paymentMethod === 'credit'
        ? oldNetCurr
        : 0;
    const oldRemainingYER = Math.round(oldRemainingCurr * oldRate * 100) / 100;
    const oldPaidCurr =
      oldInv.paymentMethod === 'cash' ||
      oldInv.paymentMethod === 'bank_transfer' ||
      oldInv.paymentMethod === 'card' ||
      oldInv.saleType === 'cash' ||
      oldInv.purchaseType === 'cash'
        ? oldInv.paidAmount ?? oldNetCurr
        : oldInv.paidAmount ?? 0;
    const oldPaidYER = Math.round(oldPaidCurr * oldRate * 100) / 100;

    const newCurrCode = updated.currencyCode || 'YER';
    const newRate =
      updated.exchangeRate && updated.exchangeRate > 0
        ? updated.exchangeRate
        : getCurrencyRateInYER(newCurrCode);
    const newNetCurr = updated.netAmount ?? updated.totalAmount;
    const newBaseNetAmount = Math.round(newNetCurr * newRate * 100) / 100;
    const newRemainingCurr =
      typeof updated.remainingAmount === 'number'
        ? updated.remainingAmount
        : updated.paymentMethod === 'credit'
        ? newNetCurr
        : 0;
    const newRemainingYER = Math.round(newRemainingCurr * newRate * 100) / 100;
    const newPaidCurr =
      updated.paymentMethod === 'cash' ||
      updated.paymentMethod === 'bank_transfer' ||
      updated.paymentMethod === 'card' ||
      updated.saleType === 'cash' ||
      updated.purchaseType === 'cash'
        ? updated.paidAmount ?? newNetCurr
        : updated.paidAmount ?? 0;
    const newPaidYER = Math.round(newPaidCurr * newRate * 100) / 100;

    const normalizeDrwCurr = (drw?: CashDrawer): CurrencyCode => {
      if (!drw) return 'YER';
      if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
      if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
      return (drw.currencyCode as CurrencyCode) || 'YER';
    };
    const oldDrawer =
      (oldInv.cashDrawerId ? cashDrawers.find((d) => d.id === oldInv.cashDrawerId) : undefined) ||
      cashDrawers.find((d) => normalizeDrwCurr(d) === (oldInv.currencyCode || 'YER')) ||
      cashDrawers.find((d) => d.id === 'drw-main') ||
      cashDrawers[0];
    const newDrawer =
      (updated.cashDrawerId ? cashDrawers.find((d) => d.id === updated.cashDrawerId) : undefined) ||
      cashDrawers.find((d) => normalizeDrwCurr(d) === newCurrCode) ||
      cashDrawers.find((d) => d.id === 'drw-main') ||
      cashDrawers[0];

    const updatedCogsYER = Math.round(
      updated.items.reduce((sum, it) => {
        const f = Math.max(1, it.unitFactor ?? 1);
        const b = (it.baseQuantity ?? it.quantity * f) + (it.freeQuantity || 0) * f;
        const p = products.find((pr) => pr.id === it.productId);
        return sum + b * (p ? p.costPrice : it.costPrice);
      }, 0) * 100
    ) / 100;
    const updatedMerchRevYER = Math.round(
      Math.max(0, newNetCurr - (updated.taxAmount || 0) - (updated.deliveryFee || 0)) * newRate * 100
    ) / 100;
    const updatedBaseNetProfitYER =
      updated.type === 'sale'
        ? Math.round(
            (updated.isReturn ? -(updatedMerchRevYER - updatedCogsYER) : updatedMerchRevYER - updatedCogsYER) * 100
          ) / 100
        : undefined;
    const updatedNetProfitAmount =
      typeof updatedBaseNetProfitYER === 'number'
        ? Math.round((updatedBaseNetProfitYER / newRate) * 100) / 100
        : undefined;

    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const normalizedInv: Invoice = {
      ...updated,
      branchId: updated.branchId || oldInv.branchId || activeBranch.id,
      branchName: updated.branchName || oldInv.branchName || activeBranch.name,
      createdBy: updated.createdBy || oldInv.createdBy || activeUserDisplay,
      exchangeRate: newRate,
      baseCurrencyCode: 'YER',
      baseNetAmount: newBaseNetAmount,
      cashDrawerId: newDrawer?.id,
      cashDrawerName: updated.cashDrawerName || newDrawer?.name,
      baseNetProfitYER: updatedBaseNetProfitYER,
      netProfitAmount: updatedNetProfitAmount,
      postingStatus: newStatus,
      postedAt: !newIsDraft ? (updated.postedAt || oldInv.postedAt || nowIso) : undefined,
      approvedBy: newStatus === 'approved' ? (updated.approvedBy || activeUserDisplay) : undefined,
      approvedAt: newStatus === 'approved' ? (updated.approvedAt || nowIso) : undefined,
      isLocked: newStatus === 'approved',
    };

    setInvoices((prev) => prev.map((inv) => (inv.id === updated.id ? normalizedInv : inv)));

    const beforeSummary = `المبلغ: ${oldNetCurr.toLocaleString('en-US')} ${oldInv.currencySymbol || 'يمني'} | الطرف: ${oldInv.partyName} | الأصناف: ${oldInv.items.length} | الحالة: ${oldStatus === 'draft' ? 'مسودة' : 'مرحل'}`;
    const afterSummary = `المبلغ: ${newNetCurr.toLocaleString('en-US')} ${normalizedInv.currencySymbol || 'يمني'} | الطرف: ${normalizedInv.partyName} | الأصناف: ${normalizedInv.items.length} | الحالة: ${newStatus === 'draft' ? 'مسودة' : newStatus === 'approved' ? 'معتمد' : 'مرحل'}`;

    if (oldWasDraft && newIsDraft) {
      addAuditLog({
        actionType: 'invoice_edit',
        entityType: 'invoice',
        entityRef: normalizedInv.invoiceNumber,
        description: `تعديل مسودة الفاتورة (${normalizedInv.invoiceNumber}) — ${normalizedInv.partyName}`,
        severity: 'normal',
        amount: newBaseNetAmount,
        beforeSummary,
        afterSummary,
      });
      return true;
    }

    // Proportional shipping + customs cost allocation for updated purchase
    const allocatableFeesCurr = (updated.otherFees || 0) + (updated.customsFee || 0);
    const shouldAllocateShipping =
      !newIsDraft &&
      updated.type === 'purchase' &&
      !updated.isReturn &&
      Boolean(updated.allocateShippingToCost) &&
      allocatableFeesCurr > 0;
    const totalShippingYER = shouldAllocateShipping ? allocatableFeesCurr * newRate : 0;
    const totalMerchandiseSubtotal = updated.items.reduce((acc, it) => acc + Math.max(0, it.subtotal), 0);
    const totalBasePurchaseQty = updated.items.reduce(
      (acc, it) => acc + Math.max(0, it.baseQuantity ?? it.quantity * Math.max(1, it.unitFactor ?? 1)),
      0
    );
    const allocMethod = updated.shippingAllocationMethod || 'by_value';

    // Reverse old stock impact (if old was posted), then apply updated stock impact (if new is posted)
    let foundNegative = false;
    setProducts((prev) =>
      prev.map((prod) => {
        let qty = prod.quantity;
        let inbound = prod.inboundQty ?? prod.quantity;
        let outbound = prod.outboundQty ?? 0;
        let cost = prod.costPrice;

        const oldLine = !oldWasDraft ? oldInv.items.find((it) => it.productId === prod.id) : undefined;
        if (oldLine) {
          const fOld = Math.max(1, oldLine.unitFactor ?? 1);
          const bOld = (oldLine.baseQuantity ?? oldLine.quantity * fOld) + (oldLine.freeQuantity || 0) * fOld;
          if (oldInv.type === 'sale') {
            if (oldInv.isReturn) {
              qty -= bOld;
              inbound = Math.max(0, inbound - bOld);
            } else {
              qty += bOld;
              outbound = Math.max(0, outbound - bOld);
            }
          } else {
            if (oldInv.isReturn) {
              qty += bOld;
              outbound = Math.max(0, outbound - bOld);
            } else {
              qty -= bOld;
              inbound = Math.max(0, inbound - bOld);
            }
          }
        }

        const newLine = !newIsDraft ? updated.items.find((it) => it.productId === prod.id) : undefined;
        if (newLine) {
          const fNew = Math.max(1, newLine.unitFactor ?? 1);
          const bNew = (newLine.baseQuantity ?? newLine.quantity * fNew) + (newLine.freeQuantity || 0) * fNew;
          if (updated.type === 'sale') {
            if (updated.isReturn) {
              qty += bNew;
              inbound += bNew;
            } else {
              qty -= bNew;
              outbound += bNew;
              if (qty < 0) foundNegative = true;
            }
          } else {
            if (updated.isReturn) {
              qty -= bNew;
              outbound += bNew;
              if (qty < 0) foundNegative = true;
            } else {
              qty += bNew;
              inbound += bNew;
              const allowCostAutoUpdate = !updated.isFreeSamples && storeSettings.autoUpdateCostOnPurchase !== false;
              if (shouldAllocateShipping && bNew > 0 && allowCostAutoUpdate) {
                const weightRatio =
                  allocMethod === 'by_qty' && totalBasePurchaseQty > 0
                    ? bNew / totalBasePurchaseQty
                    : totalMerchandiseSubtotal > 0
                    ? Math.max(0, newLine.subtotal) / totalMerchandiseSubtotal
                    : 0;
                const lineShippingShareYER = totalShippingYER * weightRatio;
                const lineBaseMerchYER = Math.max(0, newLine.subtotal) * newRate;
                const landedCost = Math.round(((lineBaseMerchYER + lineShippingShareYER) / bNew) * 100) / 100;
                if (landedCost > 0) cost = landedCost;
              } else if (newLine.unitPrice > 0 && allowCostAutoUpdate) {
                const unitCost = Math.round(((newLine.unitPrice * newRate) / fNew) * 100) / 100;
                if (unitCost > 0) cost = unitCost;
              }
            }
          }
        }

        if (!oldLine && !newLine) return prod;
        const updatedUnits =
          cost !== prod.costPrice && prod.units && prod.units.length > 0
            ? prod.units.map((u) => ({
                ...u,
                costPrice: Math.round(cost * u.conversionFactor * 100) / 100,
              }))
            : prod.units;
        return { ...prod, quantity: qty, inboundQty: inbound, outboundQty: outbound, costPrice: cost, units: updatedUnits };
      })
    );

    if (foundNegative) {
      setNegativeStockWarning('توجد حركة للأصناف بالسالب.. يرجى مراجعة الفواتير وتواريخها');
    }

    // Reverse old party account balance (if old was posted) & apply updated party balance (if new is posted)
    setAccounts((prev) =>
      prev.map((acc) => {
        let bal = acc.balance;
        if (!oldWasDraft && oldInv.partyName && acc.name === oldInv.partyName && oldRemainingYER !== 0) {
          if (oldInv.type === 'sale') {
            bal += oldInv.isReturn ? -oldRemainingYER : oldRemainingYER;
          } else {
            bal += oldInv.isReturn ? oldRemainingYER : -oldRemainingYER;
          }
        }
        if (!newIsDraft && updated.partyName && acc.name === updated.partyName && newRemainingYER !== 0) {
          if (updated.type === 'sale') {
            bal += updated.isReturn ? newRemainingYER : -newRemainingYER;
          } else {
            bal += updated.isReturn ? -newRemainingYER : newRemainingYER;
          }
        }
        return bal === acc.balance ? acc : { ...acc, balance: bal };
      })
    );

    // Reverse old cash drawer & apply updated cash drawer delta
    const oldCashDeltaYER = oldWasDraft
      ? 0
      : oldInv.type === 'sale'
      ? oldInv.isReturn
        ? -oldPaidYER
        : oldPaidYER
      : oldInv.isReturn
      ? oldPaidYER
      : -oldPaidYER;
    const newCashDeltaYER = newIsDraft
      ? 0
      : updated.type === 'sale'
      ? updated.isReturn
        ? -newPaidYER
        : newPaidYER
      : updated.isReturn
      ? newPaidYER
      : -newPaidYER;
    if (oldCashDeltaYER !== 0 || newCashDeltaYER !== 0) {
      setCashDrawers((prev) =>
        prev.map((drw) => {
          const drwCurr = normalizeDrwCurr(drw);
          const drwRate = Math.max(0.01, getCurrencyRateInYER(drwCurr));
          let nextBal = drw.currentBalance;
          if (oldDrawer && drw.id === oldDrawer.id && oldCashDeltaYER !== 0) {
            nextBal -= Math.round((oldCashDeltaYER / drwRate) * 100) / 100;
          }
          if (newDrawer && drw.id === newDrawer.id && newCashDeltaYER !== 0) {
            nextBal += Math.round((newCashDeltaYER / drwRate) * 100) / 100;
          }
          return nextBal === drw.currentBalance
            ? drw
            : { ...drw, currentBalance: Math.round(nextBal * 100) / 100 };
        })
      );
    }

    // Update auto-posted journal entry matching oldInv.invoiceNumber
    const paidYER = newPaidYER;
    const creditYER = Math.max(0, Math.round((newBaseNetAmount - paidYER) * 100) / 100);
    const updDrawerId = newDrawer?.id || 'cash-main';
    const updDrawerName = newDrawer?.name || 'الصندوق الرئيسي';
    const updatedLines: JournalEntry['lines'] = [];
    if (updated.type === 'sale' && !updated.isReturn) {
      if (paidYER > 0) updatedLines.push({ accountId: updDrawerId, accountName: updDrawerName, debit: paidYER, credit: 0, description: `تحصيل نقدي — ${normalizedInv.invoiceNumber}` });
      if (creditYER > 0) updatedLines.push({ accountId: 'acc-party', accountName: updated.partyName || 'حساب العملاء', debit: creditYER, credit: 0, description: `ذمم عملاء آجلة — ${normalizedInv.invoiceNumber}` });
      updatedLines.push({ accountId: 'rev-sales', accountName: 'إيرادات المبيعات', debit: 0, credit: newBaseNetAmount, description: `ترحيل صافي المبيعات (${updated.partyName})` });
    } else if (updated.type === 'sale' && updated.isReturn) {
      updatedLines.push({ accountId: 'rev-sales-return', accountName: 'مردودات المبيعات', debit: newBaseNetAmount, credit: 0, description: `ترحيل مرتجع مبيعات (${updated.partyName})` });
      if (paidYER > 0) updatedLines.push({ accountId: updDrawerId, accountName: updDrawerName, debit: 0, credit: paidYER, description: `رد نقدي لمرتجع مبيعات — ${normalizedInv.invoiceNumber}` });
      if (creditYER > 0) updatedLines.push({ accountId: 'acc-party', accountName: updated.partyName || 'حساب العملاء', debit: 0, credit: creditYER, description: `تخفيض مديونية العميل — ${normalizedInv.invoiceNumber}` });
    } else if (updated.type === 'purchase' && !updated.isReturn) {
      updatedLines.push({ accountId: 'inv-stock', accountName: updated.warehouseName || 'المخزون السلعي والمشتريات', debit: newBaseNetAmount, credit: 0, description: `توريد مشتريات (${updated.partyName})` });
      if (paidYER > 0) updatedLines.push({ accountId: updDrawerId, accountName: updDrawerName, debit: 0, credit: paidYER, description: `سداد نقدي لمشتريات — ${normalizedInv.invoiceNumber}` });
      if (creditYER > 0) updatedLines.push({ accountId: 'acc-party', accountName: updated.partyName || 'ذمم الموردين', debit: 0, credit: creditYER, description: `مستحقات مورد آجلة — ${normalizedInv.invoiceNumber}` });
    } else {
      if (paidYER > 0) updatedLines.push({ accountId: updDrawerId, accountName: updDrawerName, debit: paidYER, credit: 0, description: `استرداد نقدي لمرتجع مشتريات — ${normalizedInv.invoiceNumber}` });
      if (creditYER > 0) updatedLines.push({ accountId: 'acc-party', accountName: updated.partyName || 'ذمم الموردين', debit: creditYER, credit: 0, description: `تخفيض رصيد المورد — ${normalizedInv.invoiceNumber}` });
      updatedLines.push({ accountId: 'inv-stock', accountName: updated.warehouseName || 'مردودات المشتريات والمخزون', debit: 0, credit: newBaseNetAmount, description: `ترحيل مرتجع مشتريات (${updated.partyName})` });
    }

    setJournalEntries((prev) => {
      const filtered = prev.filter((e) => !(e.isAutoPosted && e.sourceRef === oldInv.invoiceNumber));
      if (newIsDraft || newBaseNetAmount <= 0) return filtered;
      const sumDr = Math.round(updatedLines.reduce((s, l) => s + l.debit, 0) * 100) / 100;
      const sumCr = Math.round(updatedLines.reduce((s, l) => s + l.credit, 0) * 100) / 100;
      const replacement: JournalEntry = {
        id: `je-auto-${Date.now()}`,
        entryNumber: `JE-AUTO-${String(filtered.length + 501).padStart(4, '0')}`,
        date: normalizedInv.date,
        description: `${oldWasDraft ? 'ترحيل تلقائي' : 'تعديل تلقائي'} للفاتورة (${normalizedInv.invoiceNumber}) — ${normalizedInv.partyName}`,
        lines: updatedLines,
        totalDebit: sumDr,
        totalCredit: sumCr,
        isAutoPosted: true,
        sourceRef: normalizedInv.invoiceNumber,
        currencyCode: newCurrCode,
        exchangeRate: newRate,
      };
      return [replacement, ...filtered];
    });

    if (!newIsDraft && isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveInvoiceToCloud(firebaseUser.uid, normalizedInv).catch(() => {});
    }

    addAuditLog({
      actionType: oldWasDraft && !newIsDraft ? 'record_post' : 'invoice_edit',
      entityType: 'invoice',
      entityRef: normalizedInv.invoiceNumber,
      description: `${oldWasDraft && !newIsDraft ? 'ترحيل الفاتورة' : 'تعديل الفاتورة'} (${normalizedInv.invoiceNumber}) — ${normalizedInv.partyName}`,
      severity: 'warning',
      amount: newBaseNetAmount,
      beforeSummary,
      afterSummary,
    });

    return true;
  };

  const postOrApproveInvoice = (
    invoiceId: string,
    targetStatus: 'posted' | 'approved'
  ): { ok: boolean; message: string } => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return { ok: false, message: 'الفاتورة غير موجودة.' };
    const currentStatus: PostingStatus = inv.postingStatus || 'posted';

    if (targetStatus === 'posted' && currentStatus !== 'draft') {
      return { ok: false, message: 'الفاتورة مرحلة مسبقاً.' };
    }
    if (targetStatus === 'approved' && currentStatus === 'approved') {
      return { ok: false, message: 'الفاتورة معتمدة نهائياً ومقفلة مسبقاً.' };
    }

    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    if (currentStatus === 'draft') {
      const ok = updateInvoice({
        ...inv,
        postingStatus: targetStatus,
        postedAt: nowIso,
        approvedBy: targetStatus === 'approved' ? activeUserDisplay : undefined,
        approvedAt: targetStatus === 'approved' ? nowIso : undefined,
        isLocked: targetStatus === 'approved',
      });
      if (!ok) return { ok: false, message: 'تعذر ترحيل المسودة.' };
      if (targetStatus === 'approved') {
        addAuditLog({
          actionType: 'record_approve',
          entityType: 'invoice',
          entityRef: inv.invoiceNumber,
          description: `ترحيل واعتماد نهائي للفاتورة (${inv.invoiceNumber}) بواسطة ${activeUserDisplay}`,
          severity: 'warning',
          amount: inv.baseNetAmount ?? inv.netAmount ?? inv.totalAmount,
          beforeSummary: 'مسودة غير مرحلة',
          afterSummary: `مرحل ومعتمد نهائياً ومقفل (${activeUserDisplay})`,
        });
      }
      return {
        ok: true,
        message:
          targetStatus === 'approved'
            ? `تم ترحيل واعتماد الفاتورة ${inv.invoiceNumber} نهائياً بنجاح.`
            : `تم ترحيل الفاتورة ${inv.invoiceNumber} للمخزون والحسابات بنجاح.`,
      };
    }

    // Transition posted -> approved (lock without altering balances/stock)
    setInvoices((prev) =>
      prev.map((item) =>
        item.id === invoiceId
          ? {
              ...item,
              postingStatus: 'approved',
              approvedBy: activeUserDisplay,
              approvedAt: nowIso,
              isLocked: true,
            }
          : item
      )
    );
    addAuditLog({
      actionType: 'record_approve',
      entityType: 'invoice',
      entityRef: inv.invoiceNumber,
      description: `اعتماد نهائي وقفل الفاتورة (${inv.invoiceNumber}) بواسطة ${activeUserDisplay}`,
      severity: 'warning',
      amount: inv.baseNetAmount ?? inv.netAmount ?? inv.totalAmount,
      beforeSummary: 'مرحل (قابل للتعديل)',
      afterSummary: `معتمد نهائياً ومقفل (${activeUserDisplay})`,
    });
    return {
      ok: true,
      message: `تم الاعتماد النهائي وقفل الفاتورة ${inv.invoiceNumber}.`,
    };
  };

  const deleteInvoice = (id: string): boolean => {
    const target = invoices.find((i) => i.id === id);
    if (!target) return false;
    const isDraft = target.postingStatus === 'draft';

    const rate =
      target.exchangeRate && target.exchangeRate > 0
        ? target.exchangeRate
        : getCurrencyRateInYER(target.currencyCode || 'YER');
    const netCurr = target.netAmount ?? target.totalAmount;
    const remainingCurr =
      typeof target.remainingAmount === 'number'
        ? target.remainingAmount
        : target.paymentMethod === 'credit'
        ? netCurr
        : 0;
    const remainingYER = Math.round(remainingCurr * rate * 100) / 100;
    const paidCurr =
      target.paymentMethod === 'cash' ||
      target.paymentMethod === 'bank_transfer' ||
      target.paymentMethod === 'card' ||
      target.saleType === 'cash' ||
      target.purchaseType === 'cash'
        ? target.paidAmount ?? netCurr
        : target.paidAmount ?? 0;
    const paidYER = Math.round(paidCurr * rate * 100) / 100;

    setDeletedInvoices((prev) => [
      {
        id: `del-${Date.now()}-${target.id}`,
        invoice: target,
        deletedAt: new Date().toISOString(),
        deletedBy: securitySettings.activeUserName || 'مدير النظام',
      },
      ...prev,
    ].slice(0, 100));

    setInvoices((prev) => prev.filter((i) => i.id !== id));

    if (isDraft) {
      addAuditLog({
        actionType: 'invoice_delete',
        entityType: 'invoice',
        entityRef: target.invoiceNumber,
        description: `حذف مسودة الفاتورة (${target.invoiceNumber}) — ${target.partyName}`,
        severity: 'warning',
        amount: Math.round(netCurr * rate * 100) / 100,
        beforeSummary: `مسودة | ${netCurr.toLocaleString('en-US')} ${target.currencySymbol || 'يمني'} | ${target.items.length} أصناف`,
        afterSummary: 'محذوف (منقول لسلة المحذوفات)',
      });
      return true;
    }

    // Reverse product quantities
    setProducts((prev) =>
      prev.map((prod) => {
        const line = target.items.find((it) => it.productId === prod.id);
        if (!line) return prod;
        const factor = Math.max(1, line.unitFactor ?? 1);
        const qty = (line.baseQuantity ?? line.quantity * factor) + (line.freeQuantity || 0) * factor;
        let newQty = prod.quantity;
        let newInbound = prod.inboundQty ?? prod.quantity;
        let newOutbound = prod.outboundQty ?? 0;

        if (target.type === 'sale') {
          if (target.isReturn) {
            newQty -= qty;
            newInbound = Math.max(0, newInbound - qty);
          } else {
            newQty += qty;
            newOutbound = Math.max(0, newOutbound - qty);
          }
        } else {
          if (target.isReturn) {
            newQty += qty;
            newOutbound = Math.max(0, newOutbound - qty);
          } else {
            newQty -= qty;
            newInbound = Math.max(0, newInbound - qty);
          }
        }
        return { ...prod, quantity: qty === 0 ? prod.quantity : newQty, inboundQty: newInbound, outboundQty: newOutbound };
      })
    );

    // Reverse party account balance
    if (target.partyName && remainingYER !== 0) {
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.name !== target.partyName) return acc;
          const reverseDelta =
            target.type === 'sale'
              ? target.isReturn
                ? -remainingYER
                : remainingYER
              : target.isReturn
              ? remainingYER
              : -remainingYER;
          return { ...acc, balance: acc.balance + reverseDelta };
        })
      );
    }

    // Reverse cash drawer balance
    if (paidYER > 0) {
      const reverseCashDeltaYER =
        target.type === 'sale'
          ? target.isReturn
            ? paidYER
            : -paidYER
          : target.isReturn
          ? -paidYER
          : paidYER;
      setCashDrawers((prev) => {
        const targetDrwId = target.cashDrawerId || prev.find((d) => d.id === 'drw-main')?.id || prev[0]?.id;
        return prev.map((drw) => {
          if (drw.id !== targetDrwId) return drw;
          const drwCurr: CurrencyCode =
            drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي')
              ? 'SAR'
              : drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار')
              ? 'USD'
              : 'YER';
          const drwRate = Math.max(0.01, getCurrencyRateInYER(drwCurr));
          const deltaInDrw = Math.round((reverseCashDeltaYER / drwRate) * 100) / 100;
          return { ...drw, currentBalance: Math.round((drw.currentBalance + deltaInDrw) * 100) / 100 };
        });
      });
    }

    // Remove auto-posted journal entry
    setJournalEntries((prev) =>
      prev.filter((e) => !(e.isAutoPosted && e.sourceRef === target.invoiceNumber))
    );

    addAuditLog({
      actionType: 'invoice_delete',
      entityType: 'invoice',
      entityRef: target.invoiceNumber,
      description: `حذف الفاتورة (${target.invoiceNumber}) — ${target.partyName} وعكس أثرها المخزني والمالي`,
      severity: 'critical',
      amount: Math.round(netCurr * rate * 100) / 100,
      beforeSummary: `المبلغ: ${netCurr.toLocaleString('en-US')} ${target.currencySymbol || 'يمني'} | الطرف: ${target.partyName} | الحالة: ${target.postingStatus === 'approved' ? 'معتمد' : 'مرحل'}`,
      afterSummary: 'محذوف مع عكس الأثر المخزني والمالي ونقلها لسلة المحذوفات',
    });

    return true;
  };

  // Optional Adjustment Entry creator for reconciled/audited invoices:
  const createInvoiceAdjustment = (
    invoice: Invoice,
    reason: string,
    adjustmentAmount: number,
    adjType: 'credit_note' | 'debit_note'
  ): JournalEntry => {
    const seq = String(journalEntries.length + 315).padStart(4, '0');
    const entryNumber = `ADJ-2026-${seq}`;
    const safeAmt = Math.max(0, Number(adjustmentAmount) || 0);
    const desc = `قيد تسوية (${adjType === 'credit_note' ? 'إشعار دائن / خصم' : 'إشعار مدين / إضافة'}) للفاتورة المقفلة ${invoice.invoiceNumber} — السبب: ${reason}`;

    const newEntry: JournalEntry = {
      id: `je-adj-${Date.now()}`,
      entryNumber,
      date: new Date().toISOString().split('T')[0],
      description: desc,
      lines: [
        {
          accountId: 'adj-1',
          accountName: adjType === 'credit_note' ? 'تسويات ومسموحات الفواتير' : invoice.partyName,
          debit: safeAmt,
          credit: 0,
          description: reason,
        },
        {
          accountId: 'adj-2',
          accountName: adjType === 'credit_note' ? invoice.partyName : 'تسويات وإضافات الفواتير',
          debit: 0,
          credit: safeAmt,
          description: `مرجع الفاتورة: ${invoice.invoiceNumber}`,
        },
      ],
      totalDebit: safeAmt,
      totalCredit: safeAmt,
    };

    setJournalEntries((prev) => [newEntry, ...prev]);
    setInvoices((prev) =>
      prev.map((inv) =>
        inv.id === invoice.id
          ? {
              ...inv,
              isLocked: true,
              adjustmentNote: `${entryNumber}: ${reason} (${safeAmt.toLocaleString()} ${inv.currencySymbol || 'يمني'})`,
            }
          : inv
      )
    );

    // Reflect adjustment in party account balance
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.name !== invoice.partyName) return acc;
        if (invoice.type === 'sale') {
          const delta = adjType === 'credit_note' ? safeAmt : -safeAmt;
          return { ...acc, balance: acc.balance + delta };
        } else {
          const delta = adjType === 'credit_note' ? -safeAmt : safeAmt;
          return { ...acc, balance: acc.balance + delta };
        }
      })
    );

    setNotifications((prev) => [
      {
        id: `notif-adj-${Date.now()}`,
        title: `قيد تسوية محاسبي (${entryNumber})`,
        message: desc,
        type: 'info',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'accounts',
      },
      ...prev,
    ]);

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, {
        id: newEntry.id,
        referenceNumber: entryNumber,
        txType: 'adjustment',
        date: newEntry.date,
        accountName: invoice.partyName,
        amount: safeAmt,
        currency: invoice.currencyCode || storeSettings.defaultCurrency || 'YER',
        description: desc,
        relatedInvoiceNumber: invoice.invoiceNumber,
      }).catch(() => {});
    }

    addAuditLog({
      actionType: 'invoice_adjust',
      entityType: 'invoice',
      entityRef: entryNumber,
      description: desc,
      severity: 'warning',
      amount: safeAmt,
    });

    return newEntry;
  };

  const addVoucher = (
    voucherData: Omit<Voucher, 'id' | 'voucherNumber'> & { voucherNumber?: string }
  ): Voucher => {
    let voucherNumber = voucherData.voucherNumber;
    if (!voucherNumber) {
      const count = vouchers.filter((v) => v.type === voucherData.type).length;
      voucherNumber = `رقم #${count + 1}`;
    }

    const rawCurr = voucherData.currencyCode || voucherData.currencySymbol || 'YER';
    const voucherCurrCode: CurrencyCode =
      rawCurr === 'سعودي' || rawCurr === 'SAR'
        ? 'SAR'
        : rawCurr === 'دولار' || rawCurr === 'USD'
        ? 'USD'
        : rawCurr === 'يمني' || rawCurr === 'YER'
        ? 'YER'
        : (rawCurr as CurrencyCode);
    const voucherRate =
      voucherData.exchangeRate && voucherData.exchangeRate > 0
        ? voucherData.exchangeRate
        : getCurrencyRateInYER(voucherCurrCode);
    const amountBaseYER = Math.round(voucherData.amount * voucherRate * 100) / 100;
    const postingStatus: PostingStatus = voucherData.postingStatus || 'posted';
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    const resolvedBranch =
      (voucherData.branchId ? branches.find((b) => b.id === voucherData.branchId) : undefined) ||
      (voucherData.branchName ? branches.find((b) => b.name === voucherData.branchName) : undefined) ||
      activeBranch;

    const newVoucher: Voucher = {
      ...voucherData,
      id: `vch-${Date.now()}`,
      voucherNumber,
      currencyCode: voucherCurrCode,
      exchangeRate: voucherRate,
      referenceNumber: voucherData.referenceNumber?.trim() || undefined,
      postingStatus,
      postedAt: postingStatus !== 'draft' ? voucherData.postedAt || nowIso : undefined,
      approvedBy: postingStatus === 'approved' ? voucherData.approvedBy || activeUserDisplay : undefined,
      approvedAt: postingStatus === 'approved' ? voucherData.approvedAt || nowIso : undefined,
      isLocked: postingStatus === 'approved',
      branchId: resolvedBranch.id,
      branchName: voucherData.branchName || resolvedBranch.name,
      fiscalYear: voucherData.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString(),
      createdBy: voucherData.createdBy || activeUserDisplay,
      createdAt: voucherData.createdAt || nowIso,
    };

    setVouchers((prev) => [newVoucher, ...prev]);

    const currSym =
      voucherData.currencySymbol ||
      (voucherCurrCode === 'SAR' ? 'ر.س' : voucherCurrCode === 'USD' ? '$' : 'ر.ي');

    if (postingStatus === 'draft') {
      addAuditLog({
        actionType: 'voucher_create',
        entityType: 'voucher',
        entityRef: voucherNumber,
        description: `حفظ مسودة غير مرحلة لـ${voucherData.type === 'receipt' ? 'سند قبض' : 'سند صرف'} (${voucherNumber}) — ${voucherData.partyName}`,
        severity: 'normal',
        amount: amountBaseYER,
        afterSummary: `مسودة | ${voucherData.amount.toLocaleString('en-US')} ${currSym}${newVoucher.referenceNumber ? ` | مرجع: ${newVoucher.referenceNumber}` : ''}`,
      });
      return newVoucher;
    }

    // Update source account (treasury or bank) & party in Unified YER Base
    setAccounts((prev) =>
      prev.map((acc) => {
        if (acc.name === voucherData.sourceAccount) {
          const delta = voucherData.type === 'receipt' ? amountBaseYER : -amountBaseYER;
          return { ...acc, balance: acc.balance + delta };
        }
        if (acc.name === voucherData.partyName) {
          const delta = voucherData.type === 'receipt' ? amountBaseYER : -amountBaseYER;
          return { ...acc, balance: acc.balance + delta };
        }
        return acc;
      })
    );

    // Update matching cash drawer balance converted to each drawer's native currency
    const normalizeVoucherDrwCurr = (drw: CashDrawer): CurrencyCode => {
      if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
      if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
      return (drw.currencyCode as CurrencyCode) || 'YER';
    };
    setCashDrawers((prev) => {
      const hasMatch = prev.some((x) => x.name === voucherData.sourceAccount);
      const sign = voucherData.type === 'receipt' ? 1 : -1;
      return prev.map((drw, idx) => {
        if (!(drw.name === voucherData.sourceAccount || (!hasMatch && (drw.id === 'drw-main' || idx === 0)))) {
          return drw;
        }
        const drwCurr = normalizeVoucherDrwCurr(drw);
        const deltaInDrw =
          drwCurr === voucherCurrCode
            ? Math.round(voucherData.amount * sign * 100) / 100
            : Math.round(((amountBaseYER * sign) / Math.max(0.01, getCurrencyRateInYER(drwCurr))) * 100) / 100;
        return { ...drw, currentBalance: Math.round((drw.currentBalance + deltaInDrw) * 100) / 100 };
      });
    });

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: voucherData.type === 'receipt' ? 'سند قبض جديد' : 'سند صرف جديد',
      message: `تم تسجيل سند ${voucherNumber} بمبلغ ${voucherData.amount.toLocaleString('en-US')} ${currSym} (${voucherData.partyName})`,
      type: voucherData.type === 'receipt' ? 'success' : 'info',
      timestamp: 'الآن',
      read: false,
      actionRoute: 'vouchers',
    };
    setNotifications((prev) => [notif, ...prev]);
    emitVoucherBackgroundAlert({
      id: newVoucher.id,
      title: `تاجر سوفت — ${voucherData.type === 'receipt' ? 'سند قبض جديد' : 'سند صرف جديد'} (${voucherNumber})`,
      body: `أضاف ${activeUserDisplay} سند ${voucherData.type === 'receipt' ? 'قبض' : 'صرف'} بمبلغ ${voucherData.amount.toLocaleString('en-US')} ${currSym} — ${voucherData.partyName}`,
      voucherKind: voucherData.type === 'receipt' ? 'receipt' : 'payment',
      voucherNumber,
      partyName: voucherData.partyName,
      amountText: `${voucherData.amount.toLocaleString('en-US')} ${currSym}`,
      createdBy: activeUserDisplay,
      branchName: newVoucher.branchName,
      actionRoute: 'vouchers',
    });

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, {
        id: `tx_v_${newVoucher.id}`,
        referenceNumber: newVoucher.referenceNumber || voucherNumber,
        txType: voucherData.type === 'receipt' ? 'receipt' : 'payment',
        date: voucherData.date,
        accountName: voucherData.sourceAccount || voucherData.partyName,
        amount: voucherData.amount,
        currency: voucherCurrCode,
        description: voucherData.notes || voucherData.partyName,
      }).catch(() => {});
    }

    addAuditLog({
      actionType: 'voucher_create',
      entityType: 'voucher',
      entityRef: voucherNumber,
      description: `${postingStatus === 'approved' ? 'إصدار واعتماد' : 'إصدار وترحيل'} ${voucherData.type === 'receipt' ? 'سند قبض' : 'سند صرف'} (${voucherNumber}) — ${voucherData.partyName} (${voucherData.sourceAccount})`,
      severity: 'normal',
      amount: amountBaseYER,
      afterSummary: `${postingStatus === 'approved' ? 'معتمد' : 'مرحل'} | ${voucherData.amount.toLocaleString('en-US')} ${currSym}${newVoucher.referenceNumber ? ` | مرجع: ${newVoucher.referenceNumber}` : ''}`,
    });

    // Auto-Posting for Receipt/Payment Vouchers
    if (voucherData.amount > 0) {
      const autoSeq = String(journalEntries.length + 502).padStart(4, '0');
      const autoEntryNum = `JE-AUTO-${autoSeq}`;
      const isReceipt = voucherData.type === 'receipt';
      const refSuffix = newVoucher.referenceNumber ? ` (مرجع: ${newVoucher.referenceNumber})` : '';

      const autoJournal: JournalEntry = {
        id: `je-auto-v-${Date.now()}-${Math.floor(Math.random() * 100)}`,
        entryNumber: autoEntryNum,
        date: voucherData.date,
        description: `ترحيل تلقائي: ${isReceipt ? 'سند قبض' : 'سند صرف'} (${voucherNumber}) — ${voucherData.partyName}${refSuffix}`,
        lines: isReceipt
          ? [
              {
                accountId: 'src-treasury',
                accountName: voucherData.sourceAccount || 'الصندوق الرئيسي',
                debit: amountBaseYER,
                credit: 0,
                description: `توريد نقدي بموجب ${voucherNumber}${refSuffix}`,
              },
              {
                accountId: 'acc-party',
                accountName: voucherData.partyName,
                debit: 0,
                credit: amountBaseYER,
                description: voucherData.notes || `سداد من ${voucherData.partyName}`,
              },
            ]
          : [
              {
                accountId: 'acc-party',
                accountName: voucherData.partyName,
                debit: amountBaseYER,
                credit: 0,
                description: voucherData.notes || `صرف لصالح ${voucherData.partyName}`,
              },
              {
                accountId: 'src-treasury',
                accountName: voucherData.sourceAccount || 'الصندوق الرئيسي',
                debit: 0,
                credit: amountBaseYER,
                description: `صرف نقدي بموجب ${voucherNumber}${refSuffix}`,
              },
            ],
        totalDebit: amountBaseYER,
        totalCredit: amountBaseYER,
        isAutoPosted: true,
        sourceRef: voucherNumber,
        referenceNumber: newVoucher.referenceNumber,
        voucherType: 'auto',
        currencyCode: voucherCurrCode,
        exchangeRate: voucherRate,
        branchId: newVoucher.branchId,
        branchName: newVoucher.branchName,
        fiscalYear: newVoucher.fiscalYear,
        createdBy: newVoucher.createdBy,
        createdAt: newVoucher.createdAt,
        costCenterId: newVoucher.costCenterId,
        costCenterName: newVoucher.costCenterName,
      };

      setJournalEntries((prev) => [autoJournal, ...prev]);

      if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
        saveTransactionToCloud(firebaseUser.uid, {
          id: autoJournal.id,
          referenceNumber: autoEntryNum,
          txType: 'journal',
          date: autoJournal.date,
          accountName: voucherData.partyName,
          amount: amountBaseYER,
          currency: 'YER',
          description: autoJournal.description,
        }).catch(() => {});
      }
    }

    return newVoucher;
  };

  const updateVoucher = (updated: Voucher): boolean => {
    const oldV = vouchers.find((v) => v.id === updated.id);
    if (!oldV) return false;
    if (oldV.isLocked || oldV.postingStatus === 'approved') return false;

    const resolveCurr = (v: Voucher): CurrencyCode => {
      const raw = v.currencyCode || v.currencySymbol || 'YER';
      if (raw === 'سعودي' || raw === 'SAR') return 'SAR';
      if (raw === 'دولار' || raw === 'USD') return 'USD';
      if (raw === 'يمني' || raw === 'YER') return 'YER';
      return raw as CurrencyCode;
    };

    const oldStatus: PostingStatus = oldV.postingStatus || 'posted';
    const newStatus: PostingStatus = updated.postingStatus || oldStatus;
    const oldWasDraft = oldStatus === 'draft';
    const newIsDraft = newStatus === 'draft';

    const oldCurr = resolveCurr(oldV);
    const oldRate = oldV.exchangeRate && oldV.exchangeRate > 0 ? oldV.exchangeRate : getCurrencyRateInYER(oldCurr);
    const oldYER = Math.round(oldV.amount * oldRate * 100) / 100;
    const oldDelta = oldWasDraft ? 0 : oldV.type === 'receipt' ? oldYER : -oldYER;

    const newCurr = resolveCurr(updated);
    const newRate = updated.exchangeRate && updated.exchangeRate > 0 ? updated.exchangeRate : getCurrencyRateInYER(newCurr);
    const newYER = Math.round(updated.amount * newRate * 100) / 100;
    const newDelta = newIsDraft ? 0 : updated.type === 'receipt' ? newYER : -newYER;

    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const normalized: Voucher = {
      ...updated,
      branchId: updated.branchId || oldV.branchId || activeBranch.id,
      branchName: updated.branchName || oldV.branchName || activeBranch.name,
      createdBy: updated.createdBy || oldV.createdBy || activeUserDisplay,
      currencyCode: newCurr,
      exchangeRate: newRate,
      referenceNumber: updated.referenceNumber?.trim() || undefined,
      postingStatus: newStatus,
      postedAt: !newIsDraft ? (updated.postedAt || oldV.postedAt || nowIso) : undefined,
      approvedBy: newStatus === 'approved' ? (updated.approvedBy || activeUserDisplay) : undefined,
      approvedAt: newStatus === 'approved' ? (updated.approvedAt || nowIso) : undefined,
      isLocked: newStatus === 'approved',
    };

    setVouchers((prev) => prev.map((v) => (v.id === updated.id ? normalized : v)));

    const beforeSummary = `${oldV.amount.toLocaleString('en-US')} ${oldV.currencySymbol || oldCurr} | ${oldV.partyName} | ${oldStatus === 'draft' ? 'مسودة' : 'مرحل'}`;
    const afterSummary = `${normalized.amount.toLocaleString('en-US')} ${normalized.currencySymbol || newCurr} | ${normalized.partyName} | ${newStatus === 'draft' ? 'مسودة' : newStatus === 'approved' ? 'معتمد' : 'مرحل'}${normalized.referenceNumber ? ` | مرجع: ${normalized.referenceNumber}` : ''}`;

    if (oldWasDraft && newIsDraft) {
      addAuditLog({
        actionType: 'voucher_edit',
        entityType: 'voucher',
        entityRef: normalized.voucherNumber,
        description: `تعديل مسودة السند (${normalized.voucherNumber}) — ${normalized.partyName}`,
        severity: 'normal',
        amount: newYER,
        beforeSummary,
        afterSummary,
      });
      return true;
    }

    // Reverse old account balances and apply new account balances
    setAccounts((prev) =>
      prev.map((acc) => {
        let bal = acc.balance;
        if (!oldWasDraft) {
          if (acc.name === oldV.sourceAccount) bal -= oldDelta;
          if (acc.name === oldV.partyName) bal -= oldDelta;
        }
        if (!newIsDraft) {
          if (acc.name === updated.sourceAccount) bal += newDelta;
          if (acc.name === updated.partyName) bal += newDelta;
        }
        return bal === acc.balance ? acc : { ...acc, balance: bal };
      })
    );

    const normalizeVoucherDrwCurr = (drw: CashDrawer): CurrencyCode => {
      if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
      if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
      return (drw.currencyCode as CurrencyCode) || 'YER';
    };
    setCashDrawers((prev) => {
      const hasOldMatch = prev.some((x) => x.name === oldV.sourceAccount);
      const hasNewMatch = prev.some((x) => x.name === updated.sourceAccount);
      const oldSign = oldV.type === 'receipt' ? 1 : -1;
      const newSign = updated.type === 'receipt' ? 1 : -1;
      return prev.map((drw, idx) => {
        const drwCurr = normalizeVoucherDrwCurr(drw);
        const drwRate = Math.max(0.01, getCurrencyRateInYER(drwCurr));
        let bal = drw.currentBalance;
        if (!oldWasDraft && (drw.name === oldV.sourceAccount || (!hasOldMatch && (drw.id === 'drw-main' || idx === 0)))) {
          const oldInDrw = drwCurr === oldCurr ? oldV.amount * oldSign : (oldYER * oldSign) / drwRate;
          bal -= Math.round(oldInDrw * 100) / 100;
        }
        if (!newIsDraft && (drw.name === updated.sourceAccount || (!hasNewMatch && (drw.id === 'drw-main' || idx === 0)))) {
          const newInDrw = drwCurr === newCurr ? updated.amount * newSign : (newYER * newSign) / drwRate;
          bal += Math.round(newInDrw * 100) / 100;
        }
        return bal === drw.currentBalance ? drw : { ...drw, currentBalance: Math.round(bal * 100) / 100 };
      });
    });

    // Replace auto-posted journal entry
    setJournalEntries((prev) => {
      const filtered = prev.filter((e) => !(e.isAutoPosted && e.sourceRef === oldV.voucherNumber));
      if (newIsDraft || newYER <= 0) return filtered;
      const isReceipt = normalized.type === 'receipt';
      const refSuffix = normalized.referenceNumber ? ` (مرجع: ${normalized.referenceNumber})` : '';
      const replacement: JournalEntry = {
        id: `je-auto-v-${Date.now()}`,
        entryNumber: `JE-AUTO-${String(filtered.length + 502).padStart(4, '0')}`,
        date: normalized.date,
        description: `${oldWasDraft ? 'ترحيل تلقائي' : 'تعديل تلقائي'}: ${isReceipt ? 'سند قبض' : 'سند صرف'} (${normalized.voucherNumber}) — ${normalized.partyName}${refSuffix}`,
        lines: isReceipt
          ? [
              { accountId: 'src-treasury', accountName: normalized.sourceAccount || 'الصندوق الرئيسي', debit: newYER, credit: 0, description: `توريد نقدي بموجب ${normalized.voucherNumber}${refSuffix}` },
              { accountId: 'acc-party', accountName: normalized.partyName, debit: 0, credit: newYER, description: normalized.notes || `سداد من ${normalized.partyName}` },
            ]
          : [
              { accountId: 'acc-party', accountName: normalized.partyName, debit: newYER, credit: 0, description: normalized.notes || `صرف لصالح ${normalized.partyName}` },
              { accountId: 'src-treasury', accountName: normalized.sourceAccount || 'الصندوق الرئيسي', debit: 0, credit: newYER, description: `صرف نقدي بموجب ${normalized.voucherNumber}${refSuffix}` },
            ],
        totalDebit: newYER,
        totalCredit: newYER,
        isAutoPosted: true,
        sourceRef: normalized.voucherNumber,
        referenceNumber: normalized.referenceNumber,
        voucherType: 'auto',
        currencyCode: newCurr,
        exchangeRate: newRate,
      };
      return [replacement, ...filtered];
    });

    if (!newIsDraft && isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, {
        id: `tx_v_${normalized.id}`,
        referenceNumber: normalized.referenceNumber || normalized.voucherNumber,
        txType: normalized.type === 'receipt' ? 'receipt' : 'payment',
        date: normalized.date,
        accountName: normalized.sourceAccount || normalized.partyName,
        amount: normalized.amount,
        currency: newCurr,
        description: normalized.notes || normalized.partyName,
      }).catch(() => {});
    }

    addAuditLog({
      actionType: oldWasDraft && !newIsDraft ? 'record_post' : 'voucher_edit',
      entityType: 'voucher',
      entityRef: normalized.voucherNumber,
      description: `${oldWasDraft && !newIsDraft ? 'ترحيل' : 'تعديل'} ${normalized.type === 'receipt' ? 'سند قبض' : 'سند صرف'} (${normalized.voucherNumber}) — ${normalized.partyName}`,
      severity: 'warning',
      amount: newYER,
      beforeSummary,
      afterSummary,
    });

    return true;
  };

  const postOrApproveVoucher = (
    voucherId: string,
    targetStatus: 'posted' | 'approved'
  ): { ok: boolean; message: string } => {
    const v = vouchers.find((x) => x.id === voucherId);
    if (!v) return { ok: false, message: 'السند غير موجود.' };
    const currentStatus: PostingStatus = v.postingStatus || 'posted';

    if (targetStatus === 'posted' && currentStatus !== 'draft') {
      return { ok: false, message: 'السند مرحل مسبقاً.' };
    }
    if (targetStatus === 'approved' && currentStatus === 'approved') {
      return { ok: false, message: 'السند معتمد نهائياً ومقفل مسبقاً.' };
    }

    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    if (currentStatus === 'draft') {
      const ok = updateVoucher({
        ...v,
        postingStatus: targetStatus,
        postedAt: nowIso,
        approvedBy: targetStatus === 'approved' ? activeUserDisplay : undefined,
        approvedAt: targetStatus === 'approved' ? nowIso : undefined,
        isLocked: targetStatus === 'approved',
      });
      if (!ok) return { ok: false, message: 'تعذر ترحيل مسودة السند.' };
      if (targetStatus === 'approved') {
        addAuditLog({
          actionType: 'record_approve',
          entityType: 'voucher',
          entityRef: v.voucherNumber,
          description: `ترحيل واعتماد السند (${v.voucherNumber}) بواسطة ${activeUserDisplay}`,
          severity: 'warning',
          amount: v.amount,
          beforeSummary: 'مسودة غير مرحلة',
          afterSummary: `معتمد نهائياً ومقفل (${activeUserDisplay})`,
        });
      }
      return {
        ok: true,
        message:
          targetStatus === 'approved'
            ? `تم ترحيل واعتماد السند ${v.voucherNumber} نهائياً.`
            : `تم ترحيل السند ${v.voucherNumber} وتحديث الأرصدة.`,
      };
    }

    setVouchers((prev) =>
      prev.map((item) =>
        item.id === voucherId
          ? {
              ...item,
              postingStatus: 'approved',
              approvedBy: activeUserDisplay,
              approvedAt: nowIso,
              isLocked: true,
            }
          : item
      )
    );
    addAuditLog({
      actionType: 'record_approve',
      entityType: 'voucher',
      entityRef: v.voucherNumber,
      description: `اعتماد نهائي وقفل السند (${v.voucherNumber}) بواسطة ${activeUserDisplay}`,
      severity: 'warning',
      amount: v.amount,
      beforeSummary: 'مرحل',
      afterSummary: `معتمد نهائياً ومقفل (${activeUserDisplay})`,
    });
    return { ok: true, message: `تم الاعتماد النهائي للسند ${v.voucherNumber}.` };
  };

  const deleteVoucher = (id: string): boolean => {
    const target = vouchers.find((v) => v.id === id);
    if (!target) return false;
    const isDraft = target.postingStatus === 'draft';

    const rawCurr = target.currencyCode || target.currencySymbol || 'YER';
    const currCode: CurrencyCode =
      rawCurr === 'سعودي' || rawCurr === 'SAR'
        ? 'SAR'
        : rawCurr === 'دولار' || rawCurr === 'USD'
        ? 'USD'
        : rawCurr === 'يمني' || rawCurr === 'YER'
        ? 'YER'
        : (rawCurr as CurrencyCode);
    const rate = target.exchangeRate && target.exchangeRate > 0 ? target.exchangeRate : getCurrencyRateInYER(currCode);
    const amountBaseYER = Math.round(target.amount * rate * 100) / 100;
    const reverseDelta = target.type === 'receipt' ? -amountBaseYER : amountBaseYER;

    setVouchers((prev) => prev.filter((v) => v.id !== id));

    if (isDraft) {
      addAuditLog({
        actionType: 'voucher_delete',
        entityType: 'voucher',
        entityRef: target.voucherNumber,
        description: `حذف مسودة ${target.type === 'receipt' ? 'سند قبض' : 'سند صرف'} (${target.voucherNumber}) — ${target.partyName}`,
        severity: 'warning',
        amount: target.amount,
        beforeSummary: `مسودة | ${target.amount.toLocaleString('en-US')} ${target.currencySymbol || currCode} | ${target.partyName}`,
        afterSummary: 'محذوف',
      });
      return true;
    }

    setAccounts((prev) =>
      prev.map((acc) => {
        let bal = acc.balance;
        if (acc.name === target.sourceAccount) bal += reverseDelta;
        if (acc.name === target.partyName) bal += reverseDelta;
        return bal === acc.balance ? acc : { ...acc, balance: bal };
      })
    );

    const normalizeVoucherDrwCurr = (drw: CashDrawer): CurrencyCode => {
      if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
      if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
      return (drw.currencyCode as CurrencyCode) || 'YER';
    };
    setCashDrawers((prev) => {
      const hasMatch = prev.some((x) => x.name === target.sourceAccount);
      const reverseSign = target.type === 'receipt' ? -1 : 1;
      return prev.map((drw, idx) => {
        if (!(drw.name === target.sourceAccount || (!hasMatch && (drw.id === 'drw-main' || idx === 0)))) {
          return drw;
        }
        const drwCurr = normalizeVoucherDrwCurr(drw);
        const deltaInDrw =
          drwCurr === currCode
            ? Math.round(target.amount * reverseSign * 100) / 100
            : Math.round(((amountBaseYER * reverseSign) / Math.max(0.01, getCurrencyRateInYER(drwCurr))) * 100) / 100;
        return { ...drw, currentBalance: Math.round((drw.currentBalance + deltaInDrw) * 100) / 100 };
      });
    });

    setJournalEntries((prev) =>
      prev.filter((e) => !(e.isAutoPosted && e.sourceRef === target.voucherNumber))
    );

    addAuditLog({
      actionType: 'voucher_delete',
      entityType: 'voucher',
      entityRef: target.voucherNumber,
      description: `حذف ${target.type === 'receipt' ? 'سند قبض' : 'سند صرف'} (${target.voucherNumber}) الخاص بـ ${target.partyName} وعكس أثره المالي`,
      severity: 'critical',
      amount: target.amount,
      beforeSummary: `${target.amount.toLocaleString('en-US')} ${target.currencySymbol || currCode} | ${target.partyName} | الصندوق: ${target.sourceAccount}`,
      afterSummary: 'محذوف مع عكس الأثر على الحسابات والصندوق والقيد التلقائي',
    });
    return true;
  };

  const addProduct = (productData: Omit<ProductItem, 'id'>): ProductItem => {
    const resolvedWarehouseId = productData.warehouseId?.trim() || warehouses[0]?.id || 'wh-main';
    const newProduct: ProductItem = {
      ...productData,
      warehouseId: resolvedWarehouseId,
      accountId: productData.accountId || activeAccountId,
      itemType: productData.itemType || 'stock',
      inboundQty: productData.inboundQty ?? productData.quantity,
      outboundQty: productData.outboundQty ?? 0,
      id: `p-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    };

    // حفظ فوري ومباشر في التخزين الدائم (localStorage) قبل أي تأخير
    try {
      let currentList: ProductItem[] = products;
      const raw = localStorage.getItem(`${STORAGE_KEY}_products`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) currentList = parsed;
        } catch {}
      }
      const updated = [newProduct, ...currentList.filter((p) => p.id !== newProduct.id)];
      localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(updated));
      localStorage.setItem('tajer_products_master_backup', JSON.stringify(updated));
    } catch (err) {
      console.warn('Direct product save fallback', err);
    }

    setProducts((prev) => [newProduct, ...prev.filter((p) => p.id !== newProduct.id)]);

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveItemToCloud(firebaseUser.uid, newProduct).catch(() => {});
    }
    addAuditLog({
      actionType: 'product_add',
      entityType: 'product',
      entityRef: newProduct.barcode || newProduct.name,
      description: `إضافة صنف جديد (${newProduct.name}) في المخزن (${warehouses.find((w) => w.id === resolvedWarehouseId)?.name || 'الرئيسي'}) برصيد ${newProduct.quantity} ${newProduct.unit}`,
      severity: 'normal',
      amount: newProduct.salePrice,
    });
    return newProduct;
  };

  const updateProduct = (product: ProductItem) => {
    const resolvedWarehouseId = product.warehouseId?.trim() || warehouses[0]?.id || 'wh-main';
    const securedProduct: ProductItem = {
      ...product,
      warehouseId: resolvedWarehouseId,
      accountId: product.accountId || activeAccountId,
    };
    const oldProd = products.find((p) => p.id === securedProduct.id);

    // حفظ فوري ومباشر في التخزين الدائم (localStorage)
    try {
      let currentList: ProductItem[] = products;
      const raw = localStorage.getItem(`${STORAGE_KEY}_products`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) currentList = parsed;
        } catch {}
      }
      const updated = currentList.map((p) => (p.id === securedProduct.id ? securedProduct : p));
      localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(updated));
      localStorage.setItem('tajer_products_master_backup', JSON.stringify(updated));
    } catch (err) {
      console.warn('Direct product update fallback', err);
    }

    setProducts((prev) => prev.map((p) => (p.id === securedProduct.id ? securedProduct : p)));

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveItemToCloud(firebaseUser.uid, securedProduct).catch(() => {});
    }
    const priceDiffs: string[] = [];
    if (oldProd) {
      if (oldProd.costPrice !== product.costPrice) {
        priceDiffs.push(`التكلفة: ${oldProd.costPrice} ← ${product.costPrice}`);
      }
      if (oldProd.salePrice !== product.salePrice) {
        priceDiffs.push(`سعر البيع: ${oldProd.salePrice} ← ${product.salePrice}`);
      }
      if (oldProd.wholesalePrice !== product.wholesalePrice) {
        priceDiffs.push(`الجملة: ${oldProd.wholesalePrice} ← ${product.wholesalePrice}`);
      }
    }
    if (priceDiffs.length > 0) {
      addAuditLog({
        actionType: 'price_change',
        entityType: 'product',
        entityRef: product.barcode || product.name,
        description: `تغيير سعر جذري للصنف (${product.name}): ${priceDiffs.join(' | ')}`,
        severity: 'warning',
        amount: product.salePrice,
        beforeSummary: oldProd ? `التكلفة: ${oldProd.costPrice} | البيع: ${oldProd.salePrice} | الجملة: ${oldProd.wholesalePrice}` : undefined,
        afterSummary: `التكلفة: ${product.costPrice} | البيع: ${product.salePrice} | الجملة: ${product.wholesalePrice}`,
      });
    } else {
      addAuditLog({
        actionType: 'product_edit',
        entityType: 'product',
        entityRef: product.barcode || product.name,
        description: `تعديل بيانات أو أسعار الصنف (${product.name})`,
        severity: 'normal',
        amount: product.salePrice,
        beforeSummary: oldProd ? `${oldProd.name} | الكمية: ${oldProd.quantity}` : undefined,
        afterSummary: `${product.name} | الكمية: ${product.quantity}`,
      });
    }
  };

  const deleteProduct = (id: string) => {
    const target = products.find((p) => p.id === id);

    // حفظ فوري ومباشر في التخزين الدائم (localStorage)
    try {
      let currentList: ProductItem[] = products;
      const raw = localStorage.getItem(`${STORAGE_KEY}_products`);
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) currentList = parsed;
        } catch {}
      }
      const updated = currentList.filter((p) => p.id !== id);
      localStorage.setItem(`${STORAGE_KEY}_products`, JSON.stringify(updated));
      localStorage.setItem('tajer_products_master_backup', JSON.stringify(updated));
    } catch (err) {
      console.warn('Direct product delete sync fallback', err);
    }

    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (target) {
      if (storeSettings.archiveDeletedProducts !== false) {
        setArchivedProducts((prev) => [target, ...prev.filter((x) => x.id !== target.id)].slice(0, 150));
      }
      addAuditLog({
        actionType: 'product_delete',
        entityType: 'product',
        entityRef: target.barcode || target.name,
        description: `${storeSettings.archiveDeletedProducts !== false ? 'أرشفة وحذف' : 'حذف'} الصنف (${target.name}) من دليل المخزون`,
        severity: 'critical',
      });
    }
  };

  const restoreArchivedProduct = (id: string) => {
    const target = archivedProducts.find((p) => p.id === id);
    if (!target) return;
    setArchivedProducts((prev) => prev.filter((p) => p.id !== id));
    setProducts((prev) => (prev.some((p) => p.id === target.id) ? prev : [target, ...prev]));
    addAuditLog({
      actionType: 'system_maintenance',
      entityType: 'product',
      entityRef: target.barcode || target.name,
      description: `استعادة الصنف المؤرشف (${target.name}) إلى المخزن`,
      severity: 'normal',
    });
  };

  const toggleProductActive = (productId: string) => {
    const target = products.find((p) => p.id === productId);
    if (!target) return;
    const nextActive = target.isActive === false ? true : false;
    const updated: ProductItem = { ...target, isActive: nextActive };
    setProducts((prev) => prev.map((p) => (p.id === productId ? updated : p)));
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveItemToCloud(firebaseUser.uid, updated).catch(() => {});
    }
    addAuditLog({
      actionType: 'product_status_toggle',
      entityType: 'product',
      entityRef: target.barcode || target.name,
      description: `${nextActive ? 'إعادة تفعيل الصنف للبيع' : 'إيقاف وحظر الصنف مؤقتاً من فواتير البيع'}: (${target.name})`,
      severity: nextActive ? 'normal' : 'warning',
    });
  };

  const applyTransferMovement = (transferData: {
    fromWarehouseId: string;
    toWarehouseId: string;
    productId: string;
    productName: string;
    quantity: number;
  }) => {
    setProducts((prev) => {
      const sourceProd = prev.find((p) => p.id === transferData.productId);
      if (!sourceProd) return prev;
      const qty = Math.max(0, transferData.quantity);
      const existingDest = prev.find(
        (p) =>
          p.id !== sourceProd.id &&
          p.warehouseId === transferData.toWarehouseId &&
          ((sourceProd.barcode && p.barcode === sourceProd.barcode) || p.name.trim() === sourceProd.name.trim())
      );

      const updatedList = prev.map((p) => {
        if (p.id === sourceProd.id) {
          return { ...p, quantity: Math.max(0, p.quantity - qty) };
        }
        if (existingDest && p.id === existingDest.id) {
          return { ...p, quantity: p.quantity + qty };
        }
        return p;
      });

      if (!existingDest) {
        const cloned: ProductItem = {
          ...sourceProd,
          id: `p-tr-${Date.now()}-${Math.floor(Math.random() * 100)}`,
          warehouseId: transferData.toWarehouseId,
          quantity: qty,
          inboundQty: qty,
          outboundQty: 0,
        };
        return [cloned, ...updatedList];
      }
      return updatedList;
    });
  };

  const addWarehouseTransfer = (
    transferData: Omit<StockTransfer, 'id' | 'date'> & { requireApproval?: boolean }
  ) => {
    const performer = transferData.performedBy?.trim() || securitySettings.activeUserName || 'مدير النظام';
    const isPending = Boolean((transferData as { requireApproval?: boolean }).requireApproval);
    const cleanData = { ...transferData };
    delete (cleanData as { requireApproval?: boolean }).requireApproval;

    const newTransfer: StockTransfer = {
      ...cleanData,
      performedBy: performer,
      branchId: cleanData.branchId || activeBranch.id,
      branchName: cleanData.branchName || activeBranch.name,
      id: `tr-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      status: isPending ? 'pending' : 'approved',
      approvedBy: isPending ? undefined : performer,
      approvedAt: isPending ? undefined : new Date().toISOString(),
    };
    setTransfers((prev) => [newTransfer, ...prev]);

    if (!isPending) {
      applyTransferMovement(transferData);
    }

    const notif: AppNotification = {
      id: `notif-${Date.now()}`,
      title: isPending ? 'طلب تحويل بضاعة بانتظار الاعتماد' : 'تحويل بضاعة بين المخازن',
      message: isPending
        ? `تم تسجيل طلب تحويل ${transferData.quantity} من صنف (${transferData.productName}) وبانتظار موافقة الإدارة.`
        : `تم تحويل ${transferData.quantity} من صنف (${transferData.productName}) بواسطة ${performer}.`,
      type: isPending ? 'warning' : 'info',
      timestamp: 'الآن',
      read: false,
      actionRoute: 'warehouse',
    };
    setNotifications((prev) => [notif, ...prev]);
    addAuditLog({
      actionType: 'warehouse_transfer',
      entityType: 'warehouse',
      entityRef: transferData.productName,
      description: `${isPending ? 'طلب تحويل معلق' : 'تحويل مخزني فوري'} لـ ${transferData.quantity} من (${transferData.productName}) — المسؤول: ${performer}`,
      severity: isPending ? 'warning' : 'normal',
    });
  };

  const approveWarehouseTransfer = (transferId: string): { ok: boolean; message: string } => {
    const tr = transfers.find((t) => t.id === transferId);
    if (!tr) return { ok: false, message: 'إذن التحويل غير موجود.' };
    if (tr.status === 'approved') return { ok: false, message: 'التحويل معتمد بالفعل.' };
    applyTransferMovement(tr);
    const approver = securitySettings.activeUserName || 'مدير النظام';
    setTransfers((prev) =>
      prev.map((t) =>
        t.id === transferId
          ? { ...t, status: 'approved', approvedBy: approver, approvedAt: new Date().toISOString() }
          : t
      )
    );
    addAuditLog({
      actionType: 'transfer_approve',
      entityType: 'warehouse',
      entityRef: tr.productName,
      description: `اعتماد تنفيذ التحويل المخزني (${tr.quantity} من ${tr.productName}) بواسطة ${approver}`,
      severity: 'normal',
    });
    return { ok: true, message: `تم اعتماد ونقل ${tr.quantity} من (${tr.productName}) بنجاح.` };
  };

  const rejectWarehouseTransfer = (transferId: string) => {
    const tr = transfers.find((t) => t.id === transferId);
    if (!tr) return;
    setTransfers((prev) =>
      prev.map((t) => (t.id === transferId ? { ...t, status: 'rejected' } : t))
    );
    addAuditLog({
      actionType: 'transfer_reject',
      entityType: 'warehouse',
      entityRef: tr.productName,
      description: `رفض طلب التحويل المخزني (${tr.quantity} من ${tr.productName})`,
      severity: 'warning',
    });
  };

  const addSupplierQuote = (quoteData: Omit<SupplierQuote, 'id' | 'quoteNumber'>): SupplierQuote => {
    const quoteNumber = `SQ-2026-${String(supplierQuotes.length + 1).padStart(3, '0')}`;
    const created: SupplierQuote = {
      ...quoteData,
      id: `sq-${Date.now()}`,
      quoteNumber,
    };
    setSupplierQuotes((prev) => [created, ...prev]);
    return created;
  };

  const updateSupplierQuoteStatus = (id: string, status: SupplierQuote['status']) => {
    setSupplierQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
  };

  const approveSupplierQuoteToPurchase = (quoteId: string) => {
    const target = supplierQuotes.find((q) => q.id === quoteId);
    if (!target) return;
    setSupplierQuotes((prev) =>
      prev.map((q) => (q.id === quoteId ? { ...q, status: 'converted' } : q))
    );
    setDraftPurchaseFromQuote(target);
    setActiveTab('purchases');
    setPurchaseSubView('new');
  };

  const applyManualJournalBalanceImpact = (entry: JournalEntry, direction: 1 | -1) => {
    if (entry.isAutoPosted) return;
    const lineMatchAcc = (acc: AccountParty, line: JournalEntry['lines'][number]) =>
      acc.id === line.accountId || acc.name === line.accountName;

    setAccounts((prev) =>
      prev.map((acc) => {
        let delta = 0;
        entry.lines.forEach((line) => {
          if (!lineMatchAcc(acc, line)) return;
          const netDrCr = (line.debit || 0) - (line.credit || 0);
          if (acc.type === 'treasury' || acc.type === 'bank') {
            delta += netDrCr * direction;
          } else {
            delta += -netDrCr * direction;
          }
        });
        return delta === 0 ? acc : { ...acc, balance: Math.round((acc.balance + delta) * 100) / 100 };
      })
    );

    const resolveDrwCurr = (drw: CashDrawer): CurrencyCode => {
      if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
      if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
      return (drw.currencyCode as CurrencyCode) || 'YER';
    };
    setCashDrawers((prev) =>
      prev.map((drw) => {
        let deltaYER = 0;
        entry.lines.forEach((line) => {
          if (drw.id === line.accountId || drw.name === line.accountName) {
            deltaYER += ((line.debit || 0) - (line.credit || 0)) * direction;
          }
        });
        if (deltaYER === 0) return drw;
        const drwRate = Math.max(0.01, getCurrencyRateInYER(resolveDrwCurr(drw)));
        const deltaInDrw = Math.round((deltaYER / drwRate) * 100) / 100;
        return { ...drw, currentBalance: Math.round((drw.currentBalance + deltaInDrw) * 100) / 100 };
      })
    );
  };

  const addJournalEntry = (
    entryData: Omit<JournalEntry, 'id' | 'entryNumber'> & { entryNumber?: string }
  ): JournalEntry => {
    const seq = String(journalEntries.length + 315).padStart(4, '0');
    const entryNumber = entryData.entryNumber || `JE-2026-${seq}`;
    const targetStatus: PostingStatus = entryData.postingStatus || 'posted';
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    const resolvedJeBranch =
      (entryData.branchId ? branches.find((b) => b.id === entryData.branchId) : undefined) ||
      (entryData.branchName ? branches.find((b) => b.name === entryData.branchName) : undefined) ||
      activeBranch;

    const newEntry: JournalEntry = {
      ...entryData,
      id: `je-${Date.now()}`,
      entryNumber,
      voucherType: entryData.voucherType || (entryData.isAutoPosted ? 'auto' : 'daily'),
      referenceNumber: entryData.referenceNumber?.trim() || undefined,
      postingStatus: targetStatus,
      postedAt: targetStatus !== 'draft' ? entryData.postedAt || nowIso : undefined,
      approvedBy: targetStatus === 'approved' ? entryData.approvedBy || activeUserDisplay : undefined,
      approvedAt: targetStatus === 'approved' ? entryData.approvedAt || nowIso : undefined,
      isLocked: targetStatus === 'approved',
      branchId: resolvedJeBranch.id,
      branchName: entryData.branchName || resolvedJeBranch.name,
      fiscalYear: entryData.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString(),
      createdBy: entryData.createdBy || activeUserDisplay,
      createdAt: entryData.createdAt || nowIso,
    };
    setJournalEntries((prev) => [newEntry, ...prev]);

    if (targetStatus === 'draft') {
      addAuditLog({
        actionType: 'journal_create',
        entityType: 'journal',
        entityRef: entryNumber,
        description: `حفظ مسودة قيد يومي غير مرحل (${entryNumber}) — ${entryData.description}`,
        severity: 'normal',
        amount: entryData.totalDebit,
        afterSummary: `مسودة | مدين/دائن: ${entryData.totalDebit.toLocaleString('en-US')} ر.ي | ${entryData.lines.length} سطور`,
      });
      return newEntry;
    }

    if (!newEntry.isAutoPosted) {
      applyManualJournalBalanceImpact(newEntry, 1);
      const jeNotif: AppNotification = {
        id: `notif-je-${Date.now()}`,
        title: `سند قيد يومي جديد (${entryNumber})`,
        message: `أضاف ${activeUserDisplay} قيد يومي بمبلغ ${entryData.totalDebit.toLocaleString('en-US')} ر.ي — ${entryData.description || 'قيد محاسبي'}`,
        type: 'info',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'vouchers',
      };
      setNotifications((prev) => [jeNotif, ...prev]);
      emitVoucherBackgroundAlert({
        id: newEntry.id,
        title: `تاجر سوفت — سند قيد يومي جديد (${entryNumber})`,
        body: `أضاف ${activeUserDisplay} قيد يومي بمبلغ ${entryData.totalDebit.toLocaleString('en-US')} ر.ي${entryData.description ? ` — ${entryData.description}` : ''}`,
        voucherKind: 'journal',
        voucherNumber: entryNumber,
        amountText: `${entryData.totalDebit.toLocaleString('en-US')} ر.ي`,
        createdBy: activeUserDisplay,
        branchName: newEntry.branchName,
        actionRoute: 'vouchers',
      });
      addAuditLog({
        actionType: 'journal_create',
        entityType: 'journal',
        entityRef: entryNumber,
        description: `${targetStatus === 'approved' ? 'قيد يومي معتمد' : 'ترحيل قيد يومي'} (${entryNumber}) — ${entryData.description}`,
        severity: 'normal',
        amount: entryData.totalDebit,
        afterSummary: `${targetStatus === 'approved' ? 'معتمد' : 'مرحل'} | المبلغ: ${entryData.totalDebit.toLocaleString('en-US')} ر.ي${newEntry.referenceNumber ? ` | مرجع: ${newEntry.referenceNumber}` : ''}`,
      });
    }

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, {
        id: `tx_j_${newEntry.id}`,
        referenceNumber: newEntry.referenceNumber || entryNumber,
        txType: 'journal',
        date: entryData.date,
        accountName: entryData.lines[0]?.accountName || 'قيد يومي',
        amount: entryData.totalDebit,
        currency: entryData.currencyCode || storeSettings.defaultCurrency || 'YER',
        description: entryData.description,
      }).catch(() => {});
    }
    return newEntry;
  };

  const updateJournalEntry = (updated: JournalEntry): boolean => {
    const oldEntry = journalEntries.find((j) => j.id === updated.id);
    if (!oldEntry) return false;
    if (oldEntry.isLocked || oldEntry.postingStatus === 'approved' || oldEntry.isAutoPosted) {
      return false;
    }

    const oldStatus: PostingStatus = oldEntry.postingStatus || 'posted';
    const newStatus: PostingStatus = updated.postingStatus || oldStatus;
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    const normalized: JournalEntry = {
      ...updated,
      referenceNumber: updated.referenceNumber?.trim() || undefined,
      postingStatus: newStatus,
      postedAt: newStatus !== 'draft' ? updated.postedAt || oldEntry.postedAt || nowIso : undefined,
      approvedBy: newStatus === 'approved' ? updated.approvedBy || activeUserDisplay : undefined,
      approvedAt: newStatus === 'approved' ? updated.approvedAt || nowIso : undefined,
      isLocked: newStatus === 'approved',
    };

    if (oldStatus !== 'draft') {
      applyManualJournalBalanceImpact(oldEntry, -1);
    }
    if (newStatus !== 'draft') {
      applyManualJournalBalanceImpact(normalized, 1);
    }

    setJournalEntries((prev) => prev.map((j) => (j.id === updated.id ? normalized : j)));

    addAuditLog({
      actionType: oldStatus === 'draft' && newStatus !== 'draft' ? 'record_post' : 'journal_edit',
      entityType: 'journal',
      entityRef: normalized.entryNumber,
      description: `${oldStatus === 'draft' && newStatus !== 'draft' ? 'ترحيل قيد يومي' : 'تعديل قيد يومي'} (${normalized.entryNumber})`,
      severity: 'warning',
      amount: normalized.totalDebit,
      beforeSummary: `مدين: ${oldEntry.totalDebit.toLocaleString('en-US')} ر.ي | ${oldEntry.lines.length} سطور | ${oldStatus === 'draft' ? 'مسودة' : 'مرحل'}`,
      afterSummary: `مدين: ${normalized.totalDebit.toLocaleString('en-US')} ر.ي | ${normalized.lines.length} سطور | ${newStatus === 'draft' ? 'مسودة' : newStatus === 'approved' ? 'معتمد' : 'مرحل'}`,
    });
    return true;
  };

  const deleteJournalEntry = (id: string): boolean => {
    const target = journalEntries.find((j) => j.id === id);
    if (!target) return false;
    if (target.isLocked || target.postingStatus === 'approved' || target.isAutoPosted) {
      return false;
    }

    if ((target.postingStatus || 'posted') !== 'draft') {
      applyManualJournalBalanceImpact(target, -1);
    }
    setJournalEntries((prev) => prev.filter((j) => j.id !== id));

    addAuditLog({
      actionType: 'journal_delete',
      entityType: 'journal',
      entityRef: target.entryNumber,
      description: `حذف القيد اليومي (${target.entryNumber}) — ${target.description}`,
      severity: 'critical',
      amount: target.totalDebit,
      beforeSummary: `مدين/دائن: ${target.totalDebit.toLocaleString('en-US')} ر.ي | ${target.lines.length} سطور`,
      afterSummary: 'محذوف مع عكس الأثر على الحسابات',
    });
    return true;
  };

  const postOrApproveJournalEntry = (
    entryId: string,
    targetStatus: 'posted' | 'approved'
  ): { ok: boolean; message: string } => {
    const entry = journalEntries.find((j) => j.id === entryId);
    if (!entry) return { ok: false, message: 'القيد غير موجود.' };
    const currentStatus: PostingStatus = entry.postingStatus || 'posted';

    if (targetStatus === 'posted' && currentStatus !== 'draft') {
      return { ok: false, message: 'القيد مرحل مسبقاً.' };
    }
    if (targetStatus === 'approved' && currentStatus === 'approved') {
      return { ok: false, message: 'القيد معتمد نهائياً بالفعل.' };
    }

    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();

    if (currentStatus === 'draft') {
      const updated: JournalEntry = {
        ...entry,
        postingStatus: targetStatus,
        postedAt: nowIso,
        approvedBy: targetStatus === 'approved' ? activeUserDisplay : undefined,
        approvedAt: targetStatus === 'approved' ? nowIso : undefined,
        isLocked: targetStatus === 'approved',
      };
      if (!updated.isAutoPosted) {
        applyManualJournalBalanceImpact(updated, 1);
      }
      setJournalEntries((prev) => prev.map((j) => (j.id === entryId ? updated : j)));
      addAuditLog({
        actionType: targetStatus === 'approved' ? 'record_approve' : 'record_post',
        entityType: 'journal',
        entityRef: entry.entryNumber,
        description: `${targetStatus === 'approved' ? 'ترحيل واعتماد نهائي' : 'ترحيل'} القيد اليومي (${entry.entryNumber})`,
        severity: 'warning',
        amount: entry.totalDebit,
        beforeSummary: 'مسودة غير مرحلة',
        afterSummary: targetStatus === 'approved' ? `مرحل ومعتمد (${activeUserDisplay})` : 'مرحل للحسابات',
      });
      return {
        ok: true,
        message:
          targetStatus === 'approved'
            ? `تم ترحيل واعتماد القيد ${entry.entryNumber} نهائياً.`
            : `تم ترحيل القيد ${entry.entryNumber} بنجاح.`,
      };
    }

    setJournalEntries((prev) =>
      prev.map((j) =>
        j.id === entryId
          ? {
              ...j,
              postingStatus: 'approved',
              approvedBy: activeUserDisplay,
              approvedAt: nowIso,
              isLocked: true,
            }
          : j
      )
    );
    addAuditLog({
      actionType: 'record_approve',
      entityType: 'journal',
      entityRef: entry.entryNumber,
      description: `اعتماد نهائي وقفل القيد (${entry.entryNumber}) بواسطة ${activeUserDisplay}`,
      severity: 'warning',
      amount: entry.totalDebit,
      beforeSummary: 'مرحل',
      afterSummary: `معتمد نهائياً ومقفل (${activeUserDisplay})`,
    });
    return { ok: true, message: `تم الاعتماد النهائي للقيد ${entry.entryNumber}.` };
  };

  const reconcileAccountBalance = (params: {
    accountId: string;
    targetBalanceYER: number;
    reason: string;
    adjustmentCategory: 'fx_rounding' | 'settlement_discount' | 'balance_audit';
  }): { ok: boolean; message: string } => {
    if (securitySettings.activeRole !== 'admin') {
      return { ok: false, message: 'هذه الأداة مخصصة لمدير النظام الرئيسي فقط.' };
    }
    const targetAcc = accounts.find((a) => a.id === params.accountId);
    if (!targetAcc) {
      return { ok: false, message: 'الحساب المطلوب غير موجود.' };
    }
    const diff = Math.round((params.targetBalanceYER - targetAcc.balance) * 100) / 100;
    if (Math.abs(diff) < 0.01) {
      return { ok: false, message: 'الرصيد المستهدف يطابق الرصيد الحالي بالفعل.' };
    }

    const absDiff = Math.abs(diff);
    const seq = String(journalEntries.length + 401).padStart(4, '0');
    const entryNumber = `REC-2026-${seq}`;
    const catLabel =
      params.adjustmentCategory === 'fx_rounding'
        ? 'تسوية فوارق كسور عملات'
        : params.adjustmentCategory === 'settlement_discount'
        ? 'خصم تسوية ومصالحة رصيد'
        : 'قيد مطابقة وتسوية جردية';

    const newEntry: JournalEntry = {
      id: `je-rec-${Date.now()}`,
      entryNumber,
      date: new Date().toISOString().split('T')[0],
      description: `${catLabel} لحساب (${targetAcc.name}) — ${params.reason}`,
      lines:
        diff > 0
          ? [
              {
                accountId: 'acc-rec-fx',
                accountName: catLabel,
                debit: absDiff,
                credit: 0,
                description: params.reason,
              },
              {
                accountId: targetAcc.id,
                accountName: targetAcc.name,
                debit: 0,
                credit: absDiff,
                description: `تعديل الرصيد بموجب ${entryNumber}`,
              },
            ]
          : [
              {
                accountId: targetAcc.id,
                accountName: targetAcc.name,
                debit: absDiff,
                credit: 0,
                description: `تعديل الرصيد بموجب ${entryNumber}`,
              },
              {
                accountId: 'acc-rec-fx',
                accountName: catLabel,
                debit: 0,
                credit: absDiff,
                description: params.reason,
              },
            ],
      totalDebit: absDiff,
      totalCredit: absDiff,
      isAutoPosted: true,
      sourceRef: entryNumber,
      currencyCode: 'YER',
      exchangeRate: 1,
    };

    setAccounts((prev) =>
      prev.map((a) => (a.id === targetAcc.id ? { ...a, balance: params.targetBalanceYER } : a))
    );
    setJournalEntries((prev) => [newEntry, ...prev]);

    setNotifications((prev) => [
      {
        id: `notif-rec-${Date.now()}`,
        title: `اعتماد قيد تسوية رصيد (${entryNumber})`,
        message: `تم تعديل رصيد (${targetAcc.name}) من ${targetAcc.balance.toLocaleString('en-US')} إلى ${params.targetBalanceYER.toLocaleString('en-US')} ر.ي`,
        type: 'info',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'accounts',
      },
      ...prev,
    ]);

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, {
        id: newEntry.id,
        referenceNumber: entryNumber,
        txType: 'adjustment',
        date: newEntry.date,
        accountName: targetAcc.name,
        amount: absDiff,
        currency: 'YER',
        description: newEntry.description,
      }).catch(() => {});
    }

    addAuditLog({
      actionType: 'balance_reconciliation',
      entityType: 'account',
      entityRef: entryNumber,
      description: `${catLabel} لحساب (${targetAcc.name}): الفارق ${diff > 0 ? '+' : ''}${diff.toLocaleString('en-US')} ر.ي — ${params.reason}`,
      severity: 'warning',
      amount: absDiff,
    });

    return {
      ok: true,
      message: `تم اعتماد قيد التسوية الرسمي (${entryNumber}) وتحديث رصيد (${targetAcc.name}) بنجاح.`,
    };
  };

  const addQuote = (quoteData: Omit<CommercialQuote, 'id' | 'quoteNumber'>): CommercialQuote => {
    const quoteNumber = `QT-2026-${String(quotes.length + 101).padStart(4, '0')}`;
    const newQuote: CommercialQuote = {
      ...quoteData,
      id: `qt-${Date.now()}`,
      quoteNumber,
    };
    setQuotes((prev) => [newQuote, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-qt-${Date.now()}`,
        title: `عرض سعر جديد (${quoteNumber})`,
        message: `تم إصدار عرض سعر للعميل ${quoteData.customerName} بمبلغ ${quoteData.totalAmount.toLocaleString()} ${quoteData.currencySymbol}`,
        type: 'info',
        timestamp: 'الآن',
        read: false,
      },
      ...prev,
    ]);
    return newQuote;
  };

  const updateQuoteStatus = (id: string, status: QuoteStatus) => {
    setQuotes((prev) => prev.map((q) => (q.id === id ? { ...q, status } : q)));
  };

  const convertQuoteToInvoice = (quoteId: string): Invoice | null => {
    const target = quotes.find((q) => q.id === quoteId);
    if (!target || target.status === 'converted') return null;

    const created = addInvoice({
      type: 'sale',
      saleType: 'cash',
      partyName: target.customerName,
      partyPhone: target.customerPhone,
      currencyCode: target.currencyCode,
      currencySymbol: target.currencySymbol,
      date: new Date().toISOString().split('T')[0],
      items: target.items,
      subtotal: target.subtotal,
      taxAmount: target.taxAmount,
      discountAmount: target.discountAmount,
      netAmount: target.totalAmount,
      paidAmount: target.totalAmount,
      remainingAmount: 0,
      totalAmount: target.totalAmount,
      paymentMethod: 'cash',
      status: 'paid',
      notes: `محول تلقائياً من عرض السعر ${target.quoteNumber}${target.notes ? ' — ' + target.notes : ''}`,
    });

    setQuotes((prev) =>
      prev.map((q) =>
        q.id === quoteId
          ? { ...q, status: 'converted', convertedInvoiceNumber: created.invoiceNumber }
          : q
      )
    );
    return created;
  };

  const addInstallment = (instData: Omit<InstallmentRecord, 'id' | 'referenceNumber'>): InstallmentRecord => {
    const referenceNumber = `INS-2026-${String(installments.length + 1).padStart(2, '0')}`;
    const newInst: InstallmentRecord = {
      ...instData,
      id: `inst-${Date.now()}`,
      referenceNumber,
    };
    setInstallments((prev) => [newInst, ...prev]);
    return newInst;
  };

  const payInstallment = (instId: string) => {
    const target = installments.find((i) => i.id === instId);
    if (!target || target.status === 'paid') return;

    const voucherType = target.direction === 'receivable' ? 'receipt' : 'payment';
    addVoucher({
      type: voucherType,
      partyName: target.partyName,
      amount: target.amount,
      date: new Date().toISOString().split('T')[0],
      sourceAccount: 'الصندوق الرئيسي',
      currencyCode: storeSettings.defaultCurrency || 'SAR',
      currencySymbol: target.currencySymbol || 'ر.س',
      notes: `${voucherType === 'receipt' ? 'تحصيل' : 'سداد'} القسط ${target.referenceNumber}${target.relatedInvoiceNumber ? ' لفاتورة ' + target.relatedInvoiceNumber : ''}`,
      category: voucherType === 'receipt' ? 'تحصيل أقساط عملاء' : 'سداد دفعات موردين',
    });

    setInstallments((prev) =>
      prev.map((i) =>
        i.id === instId
          ? { ...i, status: 'paid', paidDate: new Date().toISOString().split('T')[0] }
          : i
      )
    );
  };

  const addCoupon = (couponData: Omit<PromoCoupon, 'id' | 'usageCount'>): PromoCoupon => {
    const newCoupon: PromoCoupon = {
      ...couponData,
      code: couponData.code.trim().toUpperCase(),
      id: `cp-${Date.now()}`,
      usageCount: 0,
    };
    setCoupons((prev) => [newCoupon, ...prev]);
    return newCoupon;
  };

  const toggleCouponStatus = (id: string) => {
    setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c)));
  };

  const incrementCouponUsage = (code: string) => {
    const clean = code.trim().toUpperCase();
    setCoupons((prev) =>
      prev.map((c) => (c.code === clean ? { ...c, usageCount: c.usageCount + 1 } : c))
    );
  };

  const addProductBatch = (batchData: Omit<ProductBatchInfo, 'id'>): ProductBatchInfo => {
    const newBatch: ProductBatchInfo = {
      ...batchData,
      id: `bat-${Date.now()}`,
    };
    setBatches((prev) => [newBatch, ...prev]);
    return newBatch;
  };

  const removeProductBatch = (id: string) => {
    setBatches((prev) => prev.filter((b) => b.id !== id));
  };

  const emitVoucherBackgroundAlert = useCallback(
    (
      payload: VoucherBackgroundNotificationPayload,
      options?: { broadcastCrossTab?: boolean }
    ) => {
      if (!payload.id) return;
      if (notifiedVoucherIdsRef.current.has(payload.id)) return;
      notifiedVoucherIdsRef.current.add(payload.id);
      if (notifiedVoucherIdsRef.current.size > 300) {
        const first = notifiedVoucherIdsRef.current.values().next().value;
        if (first) notifiedVoucherIdsRef.current.delete(first);
      }

      if (latestSyncRef.current.storeSettings.enableBackgroundVoucherNotifications !== false) {
        const tone = latestSyncRef.current.storeSettings.alertSoundTone || 'chime';
        void showSystemNotificationWithAppIcon({
          ...payload,
          tone: payload.silent ? 'silent' : tone,
        });
      }

      if (options?.broadcastCrossTab !== false) {
        broadcastVoucherEventAcrossTabs(payload);
      }
    },
    []
  );

  const notifyRemoteSnapshotVoucherAdditions = useCallback(
    (snapshot: Record<string, unknown>, senderName?: string) => {
      const cur = latestSyncRef.current;
      const newNotifs: AppNotification[] = [];

      if (Array.isArray(snapshot.vouchers)) {
        const existingIds = new Set(cur.vouchers.map((v) => v.id));
        const incoming = snapshot.vouchers as Voucher[];
        for (const v of incoming) {
          if (!v?.id || existingIds.has(v.id) || notifiedVoucherIdsRef.current.has(v.id)) continue;
          if (v.postingStatus === 'draft') continue;
          const actor = v.createdBy || senderName || 'مستخدم آخر';
          const currSym =
            v.currencySymbol ||
            (v.currencyCode === 'SAR' ? 'ر.س' : v.currencyCode === 'USD' ? '$' : 'ر.ي');
          const typeLabel = v.type === 'receipt' ? 'سند قبض جديد' : 'سند صرف جديد';
          const body = `أضاف ${actor} ${v.type === 'receipt' ? 'سند قبض' : 'سند صرف'} (${v.voucherNumber}) بمبلغ ${Number(v.amount || 0).toLocaleString('en-US')} ${currSym} — ${v.partyName}`;
          newNotifs.push({
            id: `notif-remote-${v.id}`,
            title: `${typeLabel} (${v.voucherNumber})`,
            message: body,
            type: v.type === 'receipt' ? 'success' : 'info',
            timestamp: 'الآن',
            read: false,
            actionRoute: 'vouchers',
          });
          emitVoucherBackgroundAlert(
            {
              id: v.id,
              title: `تاجر سوفت — ${typeLabel} (${v.voucherNumber})`,
              body,
              voucherKind: v.type === 'receipt' ? 'receipt' : 'payment',
              voucherNumber: v.voucherNumber,
              partyName: v.partyName,
              amountText: `${Number(v.amount || 0).toLocaleString('en-US')} ${currSym}`,
              createdBy: actor,
              branchName: v.branchName,
              actionRoute: 'vouchers',
              isRemote: true,
            },
            { broadcastCrossTab: false }
          );
        }
      }

      if (Array.isArray(snapshot.journalEntries)) {
        const existingIds = new Set(cur.journalEntries.map((j) => j.id));
        const incoming = snapshot.journalEntries as JournalEntry[];
        for (const j of incoming) {
          if (!j?.id || existingIds.has(j.id) || notifiedVoucherIdsRef.current.has(j.id)) continue;
          if (j.isAutoPosted || j.postingStatus === 'draft') continue;
          const actor = j.createdBy || senderName || 'مستخدم آخر';
          const body = `أضاف ${actor} سند قيد يومي (${j.entryNumber}) بمبلغ ${Number(j.totalDebit || 0).toLocaleString('en-US')} ر.ي${j.description ? ` — ${j.description}` : ''}`;
          newNotifs.push({
            id: `notif-remote-${j.id}`,
            title: `سند قيد يومي جديد (${j.entryNumber})`,
            message: body,
            type: 'info',
            timestamp: 'الآن',
            read: false,
            actionRoute: 'vouchers',
          });
          emitVoucherBackgroundAlert(
            {
              id: j.id,
              title: `تاجر سوفت — سند قيد يومي (${j.entryNumber})`,
              body,
              voucherKind: 'journal',
              voucherNumber: j.entryNumber,
              amountText: `${Number(j.totalDebit || 0).toLocaleString('en-US')} ر.ي`,
              createdBy: actor,
              branchName: j.branchName,
              actionRoute: 'vouchers',
              isRemote: true,
            },
            { broadcastCrossTab: false }
          );
        }
      }

      if (Array.isArray(snapshot.cashAccountTransfers)) {
        const existingIds = new Set(cur.cashAccountTransfers.map((t) => t.id));
        const incoming = snapshot.cashAccountTransfers as CashAccountTransferRecord[];
        for (const trf of incoming) {
          if (!trf?.id || existingIds.has(trf.id) || notifiedVoucherIdsRef.current.has(trf.id)) continue;
          const actor = trf.createdBy || senderName || 'مستخدم آخر';
          const sym = trf.currencySymbol || 'ر.ي';
          const body = `أضاف ${actor} سند تحويل (${trf.transferNumber}) من ${trf.fromName} إلى ${trf.toName} بمبلغ ${Number(trf.amount || 0).toLocaleString('en-US')} ${sym}`;
          newNotifs.push({
            id: `notif-remote-${trf.id}`,
            title: `سند تحويل مالي (${trf.transferNumber})`,
            message: body,
            type: 'info',
            timestamp: 'الآن',
            read: false,
            actionRoute: 'vouchers',
          });
          emitVoucherBackgroundAlert(
            {
              id: trf.id,
              title: `تاجر سوفت — سند تحويل مالي (${trf.transferNumber})`,
              body,
              voucherKind: 'transfer',
              voucherNumber: trf.transferNumber,
              createdBy: actor,
              branchName: trf.branchName,
              actionRoute: 'vouchers',
              isRemote: true,
            },
            { broadcastCrossTab: false }
          );
        }
      }

      if (Array.isArray(snapshot.debitCreditNotes)) {
        const existingIds = new Set(cur.debitCreditNotes.map((n) => n.id));
        const incoming = snapshot.debitCreditNotes as DebitCreditNoteRecord[];
        for (const note of incoming) {
          if (!note?.id || existingIds.has(note.id) || notifiedVoucherIdsRef.current.has(note.id)) continue;
          if (note.postingStatus === 'draft') continue;
          const actor = note.createdBy || senderName || 'مستخدم آخر';
          const label = note.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن';
          const sym = note.currencySymbol || 'ر.ي';
          const body = `أضاف ${actor} ${label} (${note.noteNumber}) لـ ${note.partyName} بمبلغ ${Number(note.amount || 0).toLocaleString('en-US')} ${sym}`;
          newNotifs.push({
            id: `notif-remote-${note.id}`,
            title: `${label} جديد (${note.noteNumber})`,
            message: body,
            type: 'info',
            timestamp: 'الآن',
            read: false,
            actionRoute: 'vouchers',
          });
          emitVoucherBackgroundAlert(
            {
              id: note.id,
              title: `تاجر سوفت — ${label} (${note.noteNumber})`,
              body,
              voucherKind: note.noteType,
              voucherNumber: note.noteNumber,
              partyName: note.partyName,
              createdBy: actor,
              branchName: note.branchName,
              actionRoute: 'vouchers',
              isRemote: true,
            },
            { broadcastCrossTab: false }
          );
        }
      }

      if (newNotifs.length > 0) {
        setNotifications((prev) => [...newNotifs, ...prev]);
      }
    },
    [emitVoucherBackgroundAlert]
  );

  const enableVoucherBackgroundNotifications = useCallback(async () => {
    const res = await requestVoucherNotificationPermission();
    setNotificationPermission(res.permission);
    if (res.ok) {
      updateStoreSettings({ enableBackgroundVoucherNotifications: true });
      await showSystemNotificationWithAppIcon({
        id: `welcome-notif-${Date.now()}`,
        title: 'تاجر سوفت — تم تفعيل إشعارات الأسناد',
        body: 'ستصلك إشعارات فورية في الخلفية بأيقونة تاجر سوفت الأصلية فور إضافة أي سند من المستخدمين.',
        voucherKind: 'receipt',
        actionRoute: 'vouchers',
        tone: latestSyncRef.current.storeSettings.alertSoundTone || 'chime',
      });
    }
    return res;
  }, []);

  const sendTestVoucherNotification = useCallback(async (): Promise<boolean> => {
    let perm = getNotificationPermissionState();
    if (perm === 'default') {
      const res = await requestVoucherNotificationPermission();
      setNotificationPermission(res.permission);
      perm = res.permission;
    }
    if (perm !== 'granted') return false;
    return showSystemNotificationWithAppIcon({
      id: `test-voucher-${Date.now()}`,
      title: 'تاجر سوفت — معاينة إشعار سند جديد',
      body: `أضاف ${latestSyncRef.current.securitySettings.activeUserName || 'مدير النظام'} سند قبض تجريبي بمبلغ 25,000 ر.ي — يظهر في الخلفية بأيقونة التطبيق الأصلية`,
      voucherKind: 'receipt',
      actionRoute: 'vouchers',
      tone: latestSyncRef.current.storeSettings.alertSoundTone || 'chime',
    });
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    ensureServiceWorkerReady().catch(() => {});

    const syncPermission = () => {
      setNotificationPermission(getNotificationPermissionState());
    };
    window.addEventListener('focus', syncPermission);
    document.addEventListener('visibilitychange', syncPermission);

    const unsubCrossTab = subscribeToCrossTabVoucherEvents((payload) => {
      if (notifiedVoucherIdsRef.current.has(payload.id)) return;
      const incomingNotif: AppNotification = {
        id: `notif-tab-${payload.id}`,
        title: payload.title.replace(/^تاجر سوفت — /, ''),
        message: payload.body,
        type: payload.voucherKind === 'receipt' ? 'success' : 'info',
        timestamp: 'الآن',
        read: false,
        actionRoute: payload.actionRoute || 'vouchers',
      };
      setNotifications((prev) => [incomingNotif, ...prev]);
      emitVoucherBackgroundAlert(
        { ...payload, silent: true },
        { broadcastCrossTab: false }
      );
    });

    const handleSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; route?: string } | null;
      if (data?.type === 'OPEN_NOTIFICATION_ROUTE') {
        if (data.route === 'cash_closure') setActiveTab('cash_closure');
        else if (data.route === 'accounts') setActiveTab('accounts');
        else setActiveTab('vouchers');
      }
    };
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleSwMessage);
    }

    // Handle deep-link ?view= from manifest shortcuts or background notification openWindow
    try {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      if (view === 'vouchers') {
        setActiveTab('vouchers');
      } else if (view === 'receipt') {
        openWorkspaceNode({
          id: 'vouchers-receipt',
          label: 'سندات القبض',
          tab: 'vouchers',
          subConfig: { vouchersSubView: 'new', vouchersType: 'receipt' },
        });
      } else if (view === 'sales') {
        setActiveTab('sales');
      }
      if (view) {
        window.history.replaceState({}, '', window.location.pathname);
      }
    } catch {
      // ignore URL parsing errors
    }

    return () => {
      window.removeEventListener('focus', syncPermission);
      document.removeEventListener('visibilitychange', syncPermission);
      unsubCrossTab();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleSwMessage);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [emitVoucherBackgroundAlert]);

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const clearAllNotifications = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  // Live Warehouse Alerts computation (Low Stock / Expiry / Inventory Variances / Overstock)
  const warehouseAlerts = useMemo<WarehouseAlertItem[]>(() => {
    const readSet = new Set(warehouseAlertsReadKeys);
    const dismissedSet = new Set(warehouseAlertsDismissedKeys);
    const expiryThreshold = storeSettings.expiryAlertDays ?? 30;
    const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
    const nowMs = Date.now();
    const list: WarehouseAlertItem[] = [];

    // 1. Negative stock discrepancies (critical variance)
    products.forEach((p) => {
      if (p.quantity < 0) {
        const alertKey = `wh:neg:${p.id}`;
        if (!dismissedSet.has(alertKey)) {
          const whName = whMap.get(p.warehouseId) || 'المخزن';
          list.push({
            alertKey,
            category: 'variance',
            severity: 'critical',
            title: `انحراف رصيد سالب: ${p.name}`,
            detail: `الكمية المسجلة (${p.quantity} ${p.unit}) أقل من الصفر في (${whName}) — يتطلب تسوية جردية عاجلة.`,
            productId: p.id,
            warehouseId: p.warehouseId,
            warehouseName: whName,
            metricLabel: `${p.quantity} ${p.unit}`,
            isRead: readSet.has(alertKey),
          });
        }
      }
    });

    // 2. Recorded Stock Audit / Urgent Adjustment Variances
    warehouseVarianceAlerts.forEach((rec) => {
      const alertKey = `wh:var:${rec.id}`;
      if (!dismissedSet.has(alertKey)) {
        const isShortage = rec.variance < 0;
        list.push({
          alertKey,
          category: 'variance',
          severity: isShortage ? 'critical' : 'warning',
          title: `${isShortage ? 'فارق جرد (عجز)' : 'فارق جرد (فائض)'}: ${rec.productName}`,
          detail: `الدفتري ${rec.bookQty} ← الفعلي ${rec.actualQty} ${rec.unit} · السبب: ${rec.reason}`,
          productId: rec.productId,
          warehouseId: rec.warehouseId,
          warehouseName: rec.warehouseName,
          metricLabel: `${rec.variance > 0 ? `+${rec.variance}` : rec.variance} ${rec.unit}`,
          dateLabel: rec.date,
          isRead: readSet.has(alertKey),
        });
      }
    });

    // 3. Low Stock & Out-of-Stock Alerts
    products.forEach((p) => {
      if (p.quantity >= 0 && p.quantity <= p.minAlertQuantity) {
        const alertKey = `wh:low:${p.id}`;
        if (!dismissedSet.has(alertKey)) {
          const whName = whMap.get(p.warehouseId) || 'المخزن';
          const isZero = p.quantity === 0;
          list.push({
            alertKey,
            category: 'low_stock',
            severity: isZero ? 'critical' : 'warning',
            title: `${isZero ? 'نفاد تام من المخزون' : 'بلغ حد إعادة الطلب'}: ${p.name}`,
            detail: `الرصيد المتاح (${p.quantity} ${p.unit}) · الحد الأدنى للتنبيه (${p.minAlertQuantity} ${p.unit}) في (${whName}).`,
            productId: p.id,
            warehouseId: p.warehouseId,
            warehouseName: whName,
            metricLabel: `${p.quantity} / ${p.minAlertQuantity} ${p.unit}`,
            isRead: readSet.has(alertKey),
          });
        }
      }
    });

    // 4. Product Expiry & Near-Expiry Alerts
    const productExpiryPairs = new Set<string>();
    products.forEach((p) => {
      if (!p.expiryDate) return;
      productExpiryPairs.add(`${p.id}:${p.expiryDate}`);
      const daysLeft = Math.ceil((new Date(p.expiryDate).getTime() - nowMs) / (1000 * 60 * 60 * 24));
      if (daysLeft <= expiryThreshold) {
        const alertKey = `wh:exp:${p.id}`;
        if (!dismissedSet.has(alertKey)) {
          const whName = whMap.get(p.warehouseId) || 'المخزن';
          const isExpired = daysLeft <= 0;
          list.push({
            alertKey,
            category: 'expiry',
            severity: isExpired ? 'critical' : 'warning',
            title: `${isExpired ? 'صنف منتهي الصلاحية' : 'قرب انتهاء الصلاحية'}: ${p.name}`,
            detail: `${
              isExpired
                ? `انتهت الصلاحية بتاريخ ${p.expiryDate}`
                : `متبقي ${daysLeft} يوم للانتهاء (${p.expiryDate})`
            } · الكمية الحالية (${p.quantity} ${p.unit}).`,
            productId: p.id,
            warehouseId: p.warehouseId,
            warehouseName: whName,
            metricLabel: isExpired ? 'منتهي الصلاحية' : `${daysLeft} يوم`,
            dateLabel: p.expiryDate,
            isRead: readSet.has(alertKey),
          });
        }
      }
    });

    // 5. Batch Expiry & Near-Expiry Alerts
    batches.forEach((b) => {
      if (b.quantity <= 0 || !b.expiryDate) return;
      if (productExpiryPairs.has(`${b.productId}:${b.expiryDate}`)) return;
      const daysLeft = Math.ceil((new Date(b.expiryDate).getTime() - nowMs) / (1000 * 60 * 60 * 24));
      if (daysLeft <= expiryThreshold) {
        const alertKey = `wh:batch:${b.id}`;
        if (!dismissedSet.has(alertKey)) {
          const isExpired = daysLeft <= 0;
          list.push({
            alertKey,
            category: 'expiry',
            severity: isExpired ? 'critical' : 'warning',
            title: `${isExpired ? 'دفعة منتهية الصلاحية' : 'دفعة قريبة الانتهاء'}: ${b.productName}`,
            detail: `رقم التشغيلة (${b.batchNumber}) · الكمية (${b.quantity}) · تاريخ الانتهاء (${b.expiryDate}).`,
            productId: b.productId,
            metricLabel: isExpired ? 'منتهية' : `${daysLeft} يوم`,
            dateLabel: b.expiryDate,
            isRead: readSet.has(alertKey),
          });
        }
      }
    });

    // 6. Overstock Alerts
    products.forEach((p) => {
      if (p.maxStockQuantity && p.maxStockQuantity > 0 && p.quantity > p.maxStockQuantity) {
        const alertKey = `wh:over:${p.id}`;
        if (!dismissedSet.has(alertKey)) {
          const whName = whMap.get(p.warehouseId) || 'المخزن';
          list.push({
            alertKey,
            category: 'overstock',
            severity: 'info',
            title: `تجاوز الحد الأقصى للتخزين: ${p.name}`,
            detail: `الرصيد (${p.quantity} ${p.unit}) يتجاوز السقف الأقصى المحدد (${p.maxStockQuantity} ${p.unit}) في (${whName}).`,
            productId: p.id,
            warehouseId: p.warehouseId,
            warehouseName: whName,
            metricLabel: `+${p.quantity - p.maxStockQuantity} فائض`,
            isRead: readSet.has(alertKey),
          });
        }
      }
    });

    return list;
  }, [
    products,
    batches,
    warehouses,
    warehouseVarianceAlerts,
    warehouseAlertsReadKeys,
    warehouseAlertsDismissedKeys,
    storeSettings.expiryAlertDays,
  ]);

  const markWarehouseAlertRead = (alertKey: string) => {
    setWarehouseAlertsReadKeys((prev) => (prev.includes(alertKey) ? prev : [...prev, alertKey]));
  };

  const toggleWarehouseAlertRead = (alertKey: string) => {
    setWarehouseAlertsReadKeys((prev) =>
      prev.includes(alertKey) ? prev.filter((k) => k !== alertKey) : [...prev, alertKey]
    );
  };

  const dismissWarehouseAlert = (alertKey: string) => {
    if (alertKey.startsWith('wh:var:')) {
      const recId = alertKey.replace('wh:var:', '');
      setWarehouseVarianceAlerts((prev) => prev.filter((r) => r.id !== recId));
    } else {
      setWarehouseAlertsDismissedKeys((prev) =>
        prev.includes(alertKey) ? prev : [...prev, alertKey]
      );
    }
    setWarehouseAlertsReadKeys((prev) => prev.filter((k) => k !== alertKey));
  };

  const clearHandledWarehouseAlerts = (): number => {
    const readSet = new Set(warehouseAlertsReadKeys);
    const handledAlerts = warehouseAlerts.filter((a) => readSet.has(a.alertKey));
    if (handledAlerts.length === 0) return 0;

    const varIdsToRemove = new Set<string>();
    const keysToDismiss: string[] = [];
    handledAlerts.forEach((a) => {
      if (a.alertKey.startsWith('wh:var:')) {
        varIdsToRemove.add(a.alertKey.replace('wh:var:', ''));
      } else {
        keysToDismiss.push(a.alertKey);
      }
    });

    if (varIdsToRemove.size > 0) {
      setWarehouseVarianceAlerts((prev) => prev.filter((r) => !varIdsToRemove.has(r.id)));
    }
    if (keysToDismiss.length > 0) {
      setWarehouseAlertsDismissedKeys((prev) => Array.from(new Set([...prev, ...keysToDismiss])));
    }
    const handledKeySet = new Set(handledAlerts.map((a) => a.alertKey));
    setWarehouseAlertsReadKeys((prev) => prev.filter((k) => !handledKeySet.has(k)));
    return handledAlerts.length;
  };

  const clearAllWarehouseAlerts = (): number => {
    const count = warehouseAlerts.length;
    if (count === 0) return 0;
    const keysToDismiss = warehouseAlerts
      .filter((a) => !a.alertKey.startsWith('wh:var:'))
      .map((a) => a.alertKey);
    setWarehouseVarianceAlerts([]);
    if (keysToDismiss.length > 0) {
      setWarehouseAlertsDismissedKeys((prev) => Array.from(new Set([...prev, ...keysToDismiss])));
    }
    setWarehouseAlertsReadKeys([]);
    return count;
  };

  const rescanWarehouseAlerts = () => {
    const expiryThreshold = storeSettings.expiryAlertDays ?? 30;
    const nowMs = Date.now();
    let totalFound = 0;
    let criticalCount = 0;

    const productExpiryPairs = new Set<string>();
    products.forEach((p) => {
      if (p.quantity < 0) {
        totalFound++;
        criticalCount++;
      } else if (p.quantity <= p.minAlertQuantity) {
        totalFound++;
        if (p.quantity === 0) criticalCount++;
      }
      if (p.expiryDate) {
        productExpiryPairs.add(`${p.id}:${p.expiryDate}`);
        const daysLeft = Math.ceil((new Date(p.expiryDate).getTime() - nowMs) / (1000 * 60 * 60 * 24));
        if (daysLeft <= expiryThreshold) {
          totalFound++;
          if (daysLeft <= 0) criticalCount++;
        }
      }
      if (p.maxStockQuantity && p.maxStockQuantity > 0 && p.quantity > p.maxStockQuantity) {
        totalFound++;
      }
    });

    batches.forEach((b) => {
      if (b.quantity > 0 && b.expiryDate && !productExpiryPairs.has(`${b.productId}:${b.expiryDate}`)) {
        const daysLeft = Math.ceil((new Date(b.expiryDate).getTime() - nowMs) / (1000 * 60 * 60 * 24));
        if (daysLeft <= expiryThreshold) {
          totalFound++;
          if (daysLeft <= 0) criticalCount++;
        }
      }
    });

    totalFound += warehouseVarianceAlerts.length;
    criticalCount += warehouseVarianceAlerts.filter((v) => v.variance < 0).length;

    setWarehouseAlertsDismissedKeys([]);
    const scannedAt = new Date().toLocaleTimeString('ar-YE', {
      hour: '2-digit',
      minute: '2-digit',
    });
    setLastWarehouseScanAt(scannedAt);
    return { totalFound, criticalCount, scannedAt };
  };

  const applyStockAuditAdjustments = (
    entries: Array<{ productId: string; actualQty: number }>,
    reason = 'مطابقة الجرد الفعلي بالمخزن'
  ): { modifiedCount: number; message: string } => {
    const todayStr = new Date().toISOString().split('T')[0];
    const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
    const updatesMap = new Map<string, number>();
    const newVarianceRecs: WarehouseVarianceAlertRecord[] = [];
    const journalLines: JournalEntry['lines'] = [];
    let totalVarianceValue = 0;

    entries.forEach(({ productId, actualQty }) => {
      const prod = products.find((p) => p.id === productId);
      if (!prod) return;
      const safeActual = Math.max(0, Number(actualQty) || 0);
      const delta = safeActual - prod.quantity;
      if (delta === 0) return;

      updatesMap.set(productId, safeActual);
      const itemVal = Math.round(Math.abs(delta) * prod.costPrice * 100) / 100;
      totalVarianceValue += itemVal;

      newVarianceRecs.push({
        id: `var-${Date.now()}-${Math.floor(Math.random() * 10000)}-${productId.slice(-4)}`,
        productId: prod.id,
        productName: prod.name,
        warehouseId: prod.warehouseId,
        warehouseName: whMap.get(prod.warehouseId),
        barcode: prod.barcode,
        unit: prod.unit,
        bookQty: prod.quantity,
        actualQty: safeActual,
        variance: delta,
        reason,
        date: todayStr,
        source: 'audit',
        createdAt: new Date().toISOString(),
      });

      if (itemVal > 0) {
        if (delta > 0) {
          journalLines.push(
            {
              accountId: 'inv-stock',
              accountName: 'المخزون السلعي',
              debit: itemVal,
              credit: 0,
              description: `فائض جرد (+${delta} ${prod.unit}) — ${prod.name}`,
            },
            {
              accountId: 'rev-stock-adj',
              accountName: 'أرباح وفروقات جرد مخزني',
              debit: 0,
              credit: itemVal,
              description: reason,
            }
          );
        } else {
          journalLines.push(
            {
              accountId: 'exp-stock-adj',
              accountName: 'عجز وتوالف مخزنية',
              debit: itemVal,
              credit: 0,
              description: reason,
            },
            {
              accountId: 'inv-stock',
              accountName: 'المخزون السلعي',
              debit: 0,
              credit: itemVal,
              description: `عجز جرد (${delta} ${prod.unit}) — ${prod.name}`,
            }
          );
        }
      }
    });

    if (updatesMap.size === 0) {
      return { modifiedCount: 0, message: 'جميع الأرصدة مطابقة تماماً؛ لا توجد فروقات جرد لتسويتها.' };
    }

    setProducts((prev) =>
      prev.map((p) => {
        const nextQty = updatesMap.get(p.id);
        if (nextQty === undefined) return p;
        const delta = nextQty - p.quantity;
        return {
          ...p,
          quantity: nextQty,
          inboundQty: delta > 0 ? (p.inboundQty ?? p.quantity) + delta : p.inboundQty,
          outboundQty: delta < 0 ? (p.outboundQty ?? 0) + Math.abs(delta) : p.outboundQty,
        };
      })
    );

    setWarehouseVarianceAlerts((prev) => [...newVarianceRecs, ...prev].slice(0, 200));

    if (journalLines.length > 0 && storeSettings.autoPostJournalEntries !== false) {
      const debitSum = Math.round(journalLines.reduce((s, l) => s + l.debit, 0) * 100) / 100;
      const creditSum = Math.round(journalLines.reduce((s, l) => s + l.credit, 0) * 100) / 100;
      addJournalEntry({
        date: todayStr,
        description: `قيد تسوية جرد مخزني (${updatesMap.size} أصناف) — ${reason}`,
        lines: journalLines,
        totalDebit: debitSum,
        totalCredit: creditSum,
        isAutoPosted: true,
        sourceRef: `AUD-${todayStr}`,
      });
    }

    addAuditLog({
      actionType: 'stock_adjustment',
      entityType: 'product',
      entityRef: `AUD-${todayStr}`,
      description: `اعتماد محضر جرد مخزني وتحديث أرصدة (${updatesMap.size}) أصناف مع تسجيل قيد تسوية وفروقات الجرد`,
      severity: newVarianceRecs.some((r) => r.variance < 0) ? 'warning' : 'normal',
      amount: Math.round(totalVarianceValue * 100) / 100,
    });

    return {
      modifiedCount: updatesMap.size,
      message: `تم اعتماد الجرد وتسوية ${updatesMap.size} أصناف بقيد محاسبي وتسجيل فروقات الجرد في التنبيهات.`,
    };
  };

  const triggerSync = async () => {
    setIsSyncing(true);
    setCloudError(null);
    try {
      const activeUser = auth.currentUser || firebaseUser;
      if (isCloudAuthTrusted(activeUser) && activeUser) {
        await syncAllWorkspaceToCloud(activeUser.uid, {
          settings: storeSettings,
          invoices,
          products,
          vouchers,
          journalEntries,
          accounts,
        });
        const counts = await fetchWorkspaceCountsFromCloud(activeUser.uid);
        setCloudCounts(counts);
        setLastSynced('الآن');
        setCloudSyncStatus('synced');
        upsertLinkedGoogleAccount(activeUser, { lastSyncedAt: new Date().toISOString() });
        updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
      } else {
        await new Promise((resolve) => setTimeout(resolve, 450));
        setLastSynced('محلي (يلزم تسجيل الدخول للمزامنة السحابية)');
      }
    } catch (err: any) {
      setCloudError(formatFriendlySyncError(err));
      setCloudSyncStatus('error');
    } finally {
      setIsSyncing(false);
    }
  };

  const openModal = (modal: keyof AppContextType['modalState'], extra?: any) => {
    if (modal === 'newVoucher' && extra?.type) {
      setModalState((prev) => ({ ...prev, newVoucher: true, voucherDefaultType: extra.type }));
    } else if (modal === 'newProduct') {
      setModalState((prev) => ({ ...prev, newProduct: true, editingProduct: extra || null }));
    } else if (modal === 'globalSearch') {
      setGlobalSearchInitialQuery(typeof extra?.query === 'string' ? extra.query : '');
      setModalState((prev) => ({ ...prev, globalSearch: true }));
    } else if (modal === 'invoicePreview') {
      setModalState((prev) => ({ ...prev, invoicePreview: extra }));
    } else if (modal === 'voucherPreview') {
      setModalState((prev) => ({ ...prev, voucherPreview: extra }));
    } else if (modal === 'barcodeLabel') {
      setModalState((prev) => ({ ...prev, barcodeLabel: extra || products[0] || null }));
    } else if (modal === 'customerStatement') {
      setModalState((prev) => ({
        ...prev,
        customerStatement: extra || accounts.find((a) => a.type === 'customer') || null,
      }));
    } else if (modal === 'transactionJournal') {
      setModalState((prev) => ({
        ...prev,
        transactionJournal: extra || { sourceRef: '__LATEST__' },
      }));
    } else {
      setModalState((prev) => ({ ...prev, [modal]: true }));
    }
  };

  const closeModal = (modal: keyof AppContextType['modalState']) => {
    if (modal === 'newProduct') {
      setModalState((prev) => ({ ...prev, newProduct: false, editingProduct: null }));
    } else if (modal === 'invoicePreview') {
      setModalState((prev) => ({ ...prev, invoicePreview: null }));
    } else if (modal === 'voucherPreview') {
      setModalState((prev) => ({ ...prev, voucherPreview: null }));
    } else if (modal === 'barcodeLabel') {
      setModalState((prev) => ({ ...prev, barcodeLabel: null }));
    } else if (modal === 'customerStatement') {
      setModalState((prev) => ({ ...prev, customerStatement: null }));
    } else if (modal === 'transactionJournal') {
      setModalState((prev) => ({ ...prev, transactionJournal: null }));
    } else if (modal === 'globalSearch') {
      setGlobalSearchInitialQuery('');
      setModalState((prev) => ({ ...prev, globalSearch: false }));
    } else {
      setModalState((prev) => ({ ...prev, [modal]: false }));
    }
  };

  const updateSecuritySettings = (updates: Partial<SecuritySettings>) => {
    setSecuritySettings((prev) => ({ ...prev, ...updates }));
    addAuditLog({
      actionType: 'security_change',
      entityType: 'security',
      entityRef: 'PIN/Security',
      description: 'تحديث إعدادات الأمان أو رموز الدخول السرية (PIN)',
      severity: 'critical',
    });
  };

  const updateRolePermission = (
    roleId: string,
    field: keyof Omit<UserPermissionRole, 'id' | 'name' | 'role'>,
    value: boolean
  ) => {
    setRolePermissions((prev) =>
      prev.map((r) => (r.id === roleId ? { ...r, [field]: value } : r))
    );
    addAuditLog({
      actionType: 'security_change',
      entityType: 'security',
      entityRef: roleId,
      description: `تعديل صلاحية (${field}) إلى (${value ? 'مفعلة' : 'مقيدة'})`,
      severity: 'warning',
    });
  };

  const defaultWorkPermissionsByRole = (
    role: StaffRoleKey,
    baseDef?: UserPermissionRole
  ): SystemUserWorkPermissions => {
    const isAdm = role === 'admin';
    const isCashier = role === 'cashier';
    const isAccountant = role === 'accountant';
    const isKeeper = role === 'warehouse_keeper';
    return {
      canCreateSales: baseDef ? baseDef.canCreateSales : isAdm || isCashier,
      canEditPrices: baseDef ? baseDef.canEditPrices : isAdm,
      canApplyDiscounts: isAdm || isCashier,
      canSellBelowCost: isAdm,
      canEditOrDeleteInvoices: isAdm,
      canManagePurchases: isAdm || isKeeper || isAccountant,
      canIssueVouchers: isAdm || isAccountant || isCashier,
      canViewProfitsAndCosts: isAdm || isAccountant,
      canViewReports: baseDef ? baseDef.canViewReports : isAdm || isAccountant,
      canManageWarehouse: baseDef ? baseDef.canManageWarehouse : isAdm || isKeeper,
      canStockAdjustments: isAdm || isKeeper,
      canManageAccounts: isAdm || isAccountant,
      canExportBackup: baseDef ? baseDef.canExportBackup : isAdm,
      canViewAuditLog: isAdm,
      canManageBranches: isAdm,
    };
  };

  const currentRoleDef =
    rolePermissions.find((r) => r.role === (activeSystemUser?.baseRole || securitySettings.activeRole)) ||
    rolePermissions[0];

  const resolvedWorkPermissions: SystemUserWorkPermissions = activeSystemUser
    ? activeSystemUser.permissions
    : defaultWorkPermissionsByRole(currentRoleDef.role, currentRoleDef);

  const currentRolePermissions: UserPermissionRole & {
    isAdmin: boolean;
    workPermissions: SystemUserWorkPermissions;
  } = {
    ...currentRoleDef,
    name: activeSystemUser ? `${activeSystemUser.fullName} (${activeSystemUser.jobTitle || currentRoleDef.name.split('(')[0].trim()})` : currentRoleDef.name,
    role: activeSystemUser ? activeSystemUser.baseRole : currentRoleDef.role,
    canCreateSales: resolvedWorkPermissions.canCreateSales,
    canEditPrices: resolvedWorkPermissions.canEditPrices,
    canViewReports: resolvedWorkPermissions.canViewReports,
    canManageWarehouse: resolvedWorkPermissions.canManageWarehouse,
    canExportBackup: resolvedWorkPermissions.canExportBackup,
    isAdmin: (activeSystemUser ? activeSystemUser.baseRole : securitySettings.activeRole) === 'admin',
    workPermissions: resolvedWorkPermissions,
  };

  const addSystemUser = (
    data: Omit<SystemUserAccount, 'id' | 'createdAt' | 'updatedAt'>
  ): SystemUserAccount => {
    const now = new Date().toISOString();
    const created: SystemUserAccount = {
      ...data,
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: now,
      updatedAt: now,
    };
    setSystemUsers((prev) => [created, ...prev]);
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser && subscription.status !== 'expired') {
      upsertStaffInCloud(firebaseUser.uid, created, lanConfig.deviceName).catch(() => {});
    }
    addAuditLog({
      actionType: 'user_create',
      entityType: 'security',
      entityRef: created.fullName,
      description: `إضافة مستخدم جديد (${created.fullName}) بدور (${created.jobTitle || created.baseRole})`,
      severity: 'warning',
    });
    return created;
  };

  const updateSystemUser = (user: SystemUserAccount) => {
    const updated: SystemUserAccount = {
      ...user,
      updatedAt: new Date().toISOString(),
    };
    setSystemUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser && subscription.status !== 'expired') {
      upsertStaffInCloud(firebaseUser.uid, updated, lanConfig.deviceName).catch(() => {});
    }
    if (securitySettings.activeUserId === updated.id) {
      setSecuritySettings((prev) => ({
        ...prev,
        activeRole: updated.baseRole,
        activeUserName: updated.fullName,
      }));
    }
    addAuditLog({
      actionType: 'user_edit',
      entityType: 'security',
      entityRef: updated.fullName,
      description: `تحديث بيانات وتفاصيل عمل المستخدم (${updated.fullName}) — الحالة: ${updated.status === 'active' ? 'نشط' : 'موقوف'}`,
      severity: 'warning',
    });
  };

  const deleteSystemUser = (userId: string) => {
    const target = systemUsers.find((u) => u.id === userId);
    setSystemUsers((prev) => prev.filter((u) => u.id !== userId));
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      deleteStaffFromCloud(firebaseUser.uid, userId).catch(() => {});
    }
    if (securitySettings.activeUserId === userId) {
      const adminDef = rolePermissions.find((r) => r.role === 'admin');
      setSecuritySettings((prev) => ({
        ...prev,
        activeUserId: undefined,
        activeRole: 'admin',
        activeUserName: adminDef?.name.split('(')[0].trim() || 'مدير النظام',
      }));
    }
    if (target) {
      addAuditLog({
        actionType: 'user_delete',
        entityType: 'security',
        entityRef: target.fullName,
        description: `حذف حساب المستخدم (${target.fullName}) من النظام`,
        severity: 'critical',
      });
    }
  };

  const toggleSystemUserStatus = (userId: string) => {
    const target = systemUsers.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus = target.status === 'active' ? 'suspended' : 'active';
    updateSystemUser({ ...target, status: nextStatus });
  };

  const switchActiveSystemUser = (
    userId: string,
    pin?: string
  ): { ok: boolean; message: string } => {
    const target = systemUsers.find((u) => u.id === userId);
    if (!target) return { ok: false, message: 'المستخدم غير موجود.' };
    if (target.status !== 'active') {
      return { ok: false, message: `حساب (${target.fullName}) موقوف مؤقتاً من مدير النظام.` };
    }
    if (
      securitySettings.pinEnabled &&
      target.baseRole === 'admin' &&
      !currentRolePermissions.isAdmin
    ) {
      if (!pin || (pin !== target.pin && pin !== securitySettings.pins.admin)) {
        return { ok: false, message: 'رمز مرور المدير غير صحيح.' };
      }
    }
    setSecuritySettings((prev) => ({
      ...prev,
      activeUserId: target.id,
      activeRole: target.baseRole,
      activeUserName: target.fullName,
    }));
    if (target.assignedBranchId && target.assignedBranchId !== 'all') {
      const assignedBr = branches.find((b) => b.id === target.assignedBranchId && b.isActive !== false);
      if (assignedBr) {
        setActiveBranchId(assignedBr.id);
        setStoreSettings((prev) => {
          const next = { ...prev, defaultBranchName: assignedBr.name };
          localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(next));
          return next;
        });
      }
    }
    addAuditLog({
      actionType: 'user_switch',
      entityType: 'security',
      entityRef: target.fullName,
      description: `تبديل الجلسة النشطة إلى المستخدم (${target.fullName})`,
      severity: 'normal',
    });
    return { ok: true, message: `تم الدخول بحساب (${target.fullName}) بنجاح.` };
  };

  const switchActiveBranch = (
    branchId: string,
    adminPin?: string
  ): { ok: boolean; message: string } => {
    const target = branches.find((b) => b.id === branchId);
    if (!target) {
      return { ok: false, message: 'الفرع المحدد غير موجود.' };
    }
    if (target.isActive === false) {
      return { ok: false, message: `الفرع (${target.name}) موقوف حالياً ولا يمكن التبديل إليه.` };
    }
    if (!canCurrentUserSwitchBranch) {
      if (!adminPin || !verifyAdminPin(adminPin)) {
        return {
          ok: false,
          message: 'ليست لديك صلاحية تبديل الفرع على هذا الجهاز — يرجى إدخال رمز المدير.',
        };
      }
    }
    setActiveBranchId(target.id);
    setStoreSettings((prev) => {
      const next = { ...prev, defaultBranchName: target.name };
      localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(next));
      return next;
    });
    addAuditLog({
      actionType: 'branch_switch',
      entityType: 'branch',
      entityRef: target.name,
      description: `تبديل فرع العمل النشط على الجهاز (${lanConfig.deviceName}) إلى (${target.name})`,
      severity: 'normal',
    });
    return { ok: true, message: `تم تحويل فرع العمل النشط على هذا الجهاز إلى (${target.name}).` };
  };

  const addBranch: AppContextType['addBranch'] = (branchData) => {
    const cleanName = branchData.name.trim();
    if (!cleanName) {
      return { ok: false, message: 'يرجى إدخال اسم الفرع.' };
    }
    const cleanCode =
      branchData.code?.trim() || String(branches.length + 1).padStart(2, '0');
    const nowIso = new Date().toISOString();
    const newBranchId = `branch-${Date.now()}-${Math.floor(Math.random() * 100)}`;

    let resolvedWhId = branchData.defaultWarehouseId;
    let resolvedDrwId = branchData.defaultCashDrawerId;

    if (branchData.createDefaultResources !== false && !resolvedWhId) {
      const newWh: Warehouse = {
        id: `wh-br-${Date.now()}`,
        name: `مخزن ${cleanName}`,
        location: branchData.location?.trim() || cleanName,
        branchId: newBranchId,
        isReadyGoods: true,
        itemCount: 0,
        totalValue: 0,
      };
      setWarehouses((prev) => [...prev, newWh]);
      resolvedWhId = newWh.id;
    }

    if (branchData.createDefaultResources !== false && !resolvedDrwId) {
      const newDrw: CashDrawer = {
        id: `drw-br-${Date.now() + 1}`,
        name: `صندوق ${cleanName} (ريال يمني)`,
        location: branchData.location?.trim() || cleanName,
        branchId: newBranchId,
        currencyCode: 'YER',
        currencySymbol: 'ر.ي',
        drawerType: 'cash',
        openingBalance: 0,
        currentBalance: 0,
        assignedRole: 'cashier',
        status: 'open',
      };
      setCashDrawers((prev) => [...prev, newDrw]);
      resolvedDrwId = newDrw.id;
    }

    const created: BranchRecord = {
      id: newBranchId,
      code: cleanCode,
      name: cleanName,
      location: branchData.location?.trim() || undefined,
      phone: branchData.phone?.trim() || undefined,
      managerName: branchData.managerName?.trim() || undefined,
      defaultWarehouseId: resolvedWhId || warehouses[0]?.id,
      defaultCashDrawerId: resolvedDrwId || cashDrawers[0]?.id,
      isMain: Boolean(branchData.isMain),
      isActive: branchData.isActive !== false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setBranches((prev) => {
      const normalizedPrev = created.isMain ? prev.map((b) => ({ ...b, isMain: false })) : prev;
      return [...normalizedPrev, created];
    });

    addAuditLog({
      actionType: 'branch_manage',
      entityType: 'branch',
      entityRef: created.name,
      description: `إضافة فرع جديد (${created.code} - ${created.name}) مع ربط المخزن والصندوق الافتراضي`,
      severity: 'normal',
    });

    return { ok: true, branch: created, message: `تم إنشاء (${created.name}) بنجاح.` };
  };

  const updateBranch: AppContextType['updateBranch'] = (branch) => {
    const cleanName = branch.name.trim();
    if (!cleanName) return { ok: false, message: 'اسم الفرع مطلوب.' };
    const updated: BranchRecord = {
      ...branch,
      code: branch.code.trim() || '01',
      name: cleanName,
      location: branch.location?.trim() || undefined,
      phone: branch.phone?.trim() || undefined,
      managerName: branch.managerName?.trim() || undefined,
      updatedAt: new Date().toISOString(),
    };
    setBranches((prev) =>
      prev.map((b) => {
        if (b.id === updated.id) return updated;
        return updated.isMain ? { ...b, isMain: false } : b;
      })
    );
    if (activeBranchId === updated.id) {
      setStoreSettings((prev) => {
        const next = { ...prev, defaultBranchName: updated.name };
        localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(next));
        return next;
      });
    }
    addAuditLog({
      actionType: 'branch_manage',
      entityType: 'branch',
      entityRef: updated.name,
      description: `تحديث بيانات وإعدادات (${updated.name})`,
      severity: 'normal',
    });
    return { ok: true, message: `تم تحديث بيانات (${updated.name}) بنجاح.` };
  };

  const deleteBranch: AppContextType['deleteBranch'] = (branchId) => {
    const target = branches.find((b) => b.id === branchId);
    if (!target) return { ok: false, message: 'الفرع غير موجود.' };
    if (branches.length <= 1) {
      return { ok: false, message: 'لا يمكن حذف آخر فرع في النظام.' };
    }
    if (target.isMain) {
      return { ok: false, message: 'لا يمكن حذف الفرع الرئيسي — عيّن فرعاً آخر كفرع رئيسي أولاً.' };
    }
    const usageCount =
      invoices.filter((i) => i.branchId === branchId || i.branchName === target.name).length +
      vouchers.filter((v) => v.branchId === branchId || v.branchName === target.name).length;
    if (usageCount > 0) {
      return {
        ok: false,
        message: `الفرع مرتبط بعدد (${usageCount}) مستند — يمكنك إيقاف تفعيله بدلاً من الحذف للحفاظ على التقارير التاريخية.`,
      };
    }
    setBranches((prev) => prev.filter((b) => b.id !== branchId));
    if (activeBranchId === branchId) {
      const fallback = branches.find((b) => b.id !== branchId && b.isMain) || branches.find((b) => b.id !== branchId);
      if (fallback) setActiveBranchId(fallback.id);
    }
    addAuditLog({
      actionType: 'branch_manage',
      entityType: 'branch',
      entityRef: target.name,
      description: `حذف الفرع (${target.name})`,
      severity: 'warning',
    });
    return { ok: true, message: `تم حذف (${target.name}) بنجاح.` };
  };

  const lockApp = () => {
    setIsAppLocked(true);
  };

  const verifyAdminPin = (pin: string): boolean => {
    const clean = pin.trim();
    if (!clean) return false;
    if (clean === (securitySettings.pins.admin || '1234')) return true;
    return systemUsers.some(
      (u) => u.baseRole === 'admin' && u.status === 'active' && u.pin === clean
    );
  };

  const unlockWithPin = (pin: string, roleOrUserId?: StaffRoleKey | string): boolean => {
    const clean = pin.trim();
    if (!clean) return false;

    const isRoleKey = (v?: string): v is StaffRoleKey =>
      v === 'admin' || v === 'cashier' || v === 'accountant' || v === 'warehouse_keeper';

    // Check specific named user first if roleOrUserId matches a user ID
    if (roleOrUserId && !isRoleKey(roleOrUserId)) {
      const targetUser = systemUsers.find((u) => u.id === roleOrUserId);
      if (!targetUser) return false;
      if (targetUser.status !== 'active') return false;
      if (securitySettings.adminOnlyUnlock && targetUser.baseRole !== 'admin') return false;
      if (targetUser.pin === clean) {
        setSecuritySettings((prev) => ({
          ...prev,
          activeUserId: targetUser.id,
          activeRole: targetUser.baseRole,
          activeUserName: targetUser.fullName,
        }));
        setIsAppLocked(false);
        return true;
      }
      if (storeSettings.alertOnFailedPin !== false) {
        setFailedPinAttempts((prev) => [
          {
            id: `fpin-${Date.now()}`,
            timestamp: new Date().toISOString(),
            attemptedRole: targetUser.fullName,
            dismissed: false,
          },
          ...prev,
        ].slice(0, 30));
        addAuditLog({
          actionType: 'failed_pin',
          entityType: 'security',
          entityRef: targetUser.fullName,
          description: `محاولة إدخال رمز PIN خاطئ للمستخدم (${targetUser.fullName})`,
          severity: 'warning',
        });
      }
      return false;
    }

    const role = isRoleKey(roleOrUserId) ? roleOrUserId : undefined;

    if (securitySettings.adminOnlyUnlock && role && role !== 'admin') {
      return false;
    }

    if (role) {
      if (securitySettings.pins[role] === clean) {
        const matchedRole = rolePermissions.find((r) => r.role === role);
        setSecuritySettings((prev) => ({
          ...prev,
          activeUserId: undefined,
          activeRole: role,
          activeUserName: matchedRole?.name.split('(')[0].trim() || prev.activeUserName,
        }));
        setIsAppLocked(false);
        return true;
      }
      if (storeSettings.alertOnFailedPin !== false) {
        setFailedPinAttempts((prev) => [
          { id: `fpin-${Date.now()}`, timestamp: new Date().toISOString(), attemptedRole: role, dismissed: false },
          ...prev,
        ].slice(0, 30));
        addAuditLog({
          actionType: 'failed_pin',
          entityType: 'security',
          entityRef: role,
          description: `محاولة إدخال رمز PIN خاطئ للدخول بدور (${role})`,
          severity: 'warning',
        });
      }
      return false;
    }

    // Check active named user accounts first when no specific target passed
    const matchedUser = systemUsers.find(
      (u) =>
        u.status === 'active' &&
        u.pin === clean &&
        (!securitySettings.adminOnlyUnlock || u.baseRole === 'admin')
    );
    if (matchedUser) {
      setSecuritySettings((prev) => ({
        ...prev,
        activeUserId: matchedUser.id,
        activeRole: matchedUser.baseRole,
        activeUserName: matchedUser.fullName,
      }));
      setIsAppLocked(false);
      return true;
    }

    // Match any role PIN if no specific role passed (or admin only when locked exclusively)
    const entries = (Object.entries(securitySettings.pins) as Array<[StaffRoleKey, string]>).filter(
      ([r]) => !securitySettings.adminOnlyUnlock || r === 'admin'
    );
    const matchedEntry = entries.find(([, code]) => code === clean);
    if (matchedEntry) {
      const [foundRole] = matchedEntry;
      const matchedDef = rolePermissions.find((r) => r.role === foundRole);
      setSecuritySettings((prev) => ({
        ...prev,
        activeUserId: undefined,
        activeRole: foundRole,
        activeUserName: matchedDef?.name.split('(')[0].trim() || prev.activeUserName,
      }));
      setIsAppLocked(false);
      return true;
    }
    if (storeSettings.alertOnFailedPin !== false) {
      setFailedPinAttempts((prev) => [
        { id: `fpin-${Date.now()}`, timestamp: new Date().toISOString(), attemptedRole: 'general', dismissed: false },
        ...prev,
      ].slice(0, 30));
      addAuditLog({
        actionType: 'failed_pin',
        entityType: 'security',
        entityRef: 'PIN Lock',
        description: 'رصد محاولة فاشلة لإدخال رمز PIN لقفل التطبيق',
        severity: 'warning',
      });
    }
    return false;
  };

  const unlockWithBiometric = async (): Promise<{ ok: boolean; message: string }> => {
    if (typeof window === 'undefined' || !window.PublicKeyCredential) {
      return {
        ok: false,
        message: 'متصفح هذا الجهاز لا يدعم التحقق بالبصمة الحيوية (WebAuthn). استخدم رمز PIN.',
      };
    }

    try {
      const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      if (!available) {
        return {
          ok: false,
          message: 'حساس البصمة أو قفل الجهاز غير متاح على هذا المتصفح. أدخل رمز PIN للمتابعة.',
        };
      }

      const challenge = new Uint8Array(16);
      window.crypto.getRandomValues(challenge);
      const userIdBytes = new TextEncoder().encode(`tajer-${securitySettings.activeRole}`);

      await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: { name: storeSettings.storeName || 'تاجر سوفت' },
          user: {
            id: userIdBytes,
            name: securitySettings.activeUserName || 'admin',
            displayName: securitySettings.activeUserName || 'مدير النظام',
          },
          pubKeyCredParams: [{ alg: -7, type: 'public-key' }],
          authenticatorSelection: {
            authenticatorAttachment: 'platform',
            userVerification: 'required',
          },
          timeout: 45000,
        },
      });

      setIsAppLocked(false);
      return { ok: true, message: 'تم التحقق بالبصمة وفتح النظام بنجاح.' };
    } catch {
      return {
        ok: false,
        message: 'تم إلغاء التحقق بالبصمة أو تعذر إتمامه. يمكنك إدخال رمز PIN.',
      };
    }
  };

  const switchActiveRole = (role: StaffRoleKey, pin?: string): boolean => {
    if (securitySettings.pinEnabled && role === 'admin' && !currentRolePermissions.isAdmin) {
      if (!pin || !verifyAdminPin(pin)) {
        return false;
      }
    }
    const def = rolePermissions.find((r) => r.role === role);
    setSecuritySettings((prev) => ({
      ...prev,
      activeUserId: undefined,
      activeRole: role,
      activeUserName: def?.name.split('(')[0].trim() || prev.activeUserName,
    }));
    return true;
  };

  const addDeviceUser = (user: Omit<DeviceUser, 'id' | 'createdAt'>): DeviceUser => {
    const newUser: DeviceUser = {
      ...user,
      id: `dev-user-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
      passwordHash: user.passwordHash || hashPasswordSync('1234'),
    };
    setDeviceUsers((prev) => {
      const next = [...prev, newUser];
      try {
        localStorage.setItem(`${STORAGE_KEY}_device_users`, JSON.stringify(next));
      } catch (err) {
        console.warn('Failed saving device users', err);
      }
      return next;
    });
    addAuditLog({
      actionType: 'security_change',
      entityType: 'security',
      entityRef: newUser.name,
      description: `إضافة مستخدم جديد للجهاز (#${newUser.userNumber} - ${newUser.name})`,
      severity: 'normal',
    });
    return newUser;
  };

  const updateDeviceUser = (id: string, updates: Partial<DeviceUser>) => {
    setDeviceUsers((prev) => {
      const next = prev.map((u) => (u.id === id ? { ...u, ...updates } : u));
      try {
        localStorage.setItem(`${STORAGE_KEY}_device_users`, JSON.stringify(next));
      } catch (err) {
        console.warn('Failed saving device users', err);
      }
      return next;
    });
  };

  const deleteDeviceUser = (id: string): boolean => {
    const target = deviceUsers.find((u) => u.id === id);
    if (!target) return false;
    if (target.userNumber === 1 || target.role === 'admin') {
      return false;
    }
    setDeviceUsers((prev) => {
      const next = prev.filter((u) => u.id !== id);
      try {
        localStorage.setItem(`${STORAGE_KEY}_device_users`, JSON.stringify(next));
      } catch (err) {
        console.warn('Failed saving device users', err);
      }
      return next;
    });
    addAuditLog({
      actionType: 'security_change',
      entityType: 'security',
      entityRef: target.name,
      description: `حذف مستخدم من الجهاز (#${target.userNumber} - ${target.name})`,
      severity: 'warning',
    });
    return true;
  };

  const loginDeviceUser = (
    userNumberOrName: string | number,
    passwordInput: string
  ): { success: boolean; message: string; user?: DeviceUser } => {
    const query = String(userNumberOrName ?? '').trim();
    if (!query) {
      return { success: false, message: 'يرجى إدخال رقم أو اسم المستخدم' };
    }

    const matched = deviceUsers.find((u) => {
      if (String(u.userNumber) === query) return true;
      if (u.name.toLowerCase() === query.toLowerCase()) return true;
      if (u.id === query) return true;
      return false;
    });

    if (!matched) {
      return { success: false, message: `المستخدم (${query}) غير مسجل على هذا الجهاز` };
    }

    if (matched.isActive === false) {
      return { success: false, message: `حساب المستخدم (${matched.name}) معطل حالياً` };
    }

    const isValid = verifyPasswordSync(passwordInput, matched.passwordHash);
    if (!isValid) {
      return { success: false, message: 'كلمة السر غير صحيحة، تأكد من الرمز وأعد المحاولة' };
    }

    const nowIso = new Date().toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' });
    updateDeviceUser(matched.id, { lastLoginAt: nowIso });

    setSecuritySettings((prev) => ({
      ...prev,
      activeUserId: matched.id,
      activeRole: matched.role,
      activeUserName: matched.name,
    }));
    updateStoreSettings({ lastLoginUserNumber: matched.userNumber });
    setIsAppLocked(false);

    addAuditLog({
      actionType: 'security_change',
      entityType: 'security',
      entityRef: matched.name,
      description: `تسجيل دخول ناجح للمستخدم (${matched.name}) برقم #${matched.userNumber}`,
      severity: 'normal',
    });

    return { success: true, message: `مرحباً بك، ${matched.name}`, user: matched };
  };

  const logoutDeviceUser = () => {
    setIsAppLocked(true);
    addAuditLog({
      actionType: 'security_change',
      entityType: 'security',
      entityRef: securitySettings.activeUserName,
      description: `تسجيل خروج وقفل النظام من المستخدم (${securitySettings.activeUserName})`,
      severity: 'normal',
    });
  };

  const runIntegrityCheck = (): ForeignKeyIntegrityReport => {
    const report = verifyForeignKeyIntegrity({
      products,
      warehouses,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      batches,
      cashDrawers,
      dailyClosures,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
    });
    setFkReport(report);
    void refreshDbStats();
    return report;
  };

  const createLocalSnapshot = async (): Promise<boolean> => {
    const res = await saveLocalAutoSnapshot({
      version: '3.0',
      exportedAt: new Date().toISOString(),
      storeSettings,
      products,
      warehouses,
      branches,
      companies,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      currencies,
      quotes,
      supplierQuotes,
      installments,
      coupons,
      batches,
      cashDrawers,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
      dailyClosures,
      auditLogs,
      systemUsers,
      fixedAssets,
    });
    if (res) {
      const snaps = await listLocalAutoSnapshots();
      setAutoSnapshots(snaps);
      void refreshDbStats();
      updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
      return true;
    }
    return false;
  };

  const restoreLocalSnapshot = (snapshot: RelationalWorkspaceSnapshot) => {
    if (snapshot.products) setProducts(snapshot.products);
    if (snapshot.warehouses) setWarehouses(snapshot.warehouses);
    if (snapshot.branches) setBranches(snapshot.branches);
    if (snapshot.companies) setCompanies(snapshot.companies);
    if (snapshot.invoices) setInvoices(snapshot.invoices);
    if (snapshot.vouchers) setVouchers(snapshot.vouchers);
    if (snapshot.accounts) setAccounts(snapshot.accounts);
    if (snapshot.transfers) setTransfers(snapshot.transfers);
    if (snapshot.journalEntries) setJournalEntries(snapshot.journalEntries);
    if (snapshot.currencies) setCurrencies(snapshot.currencies);
    if (snapshot.quotes) setQuotes(snapshot.quotes);
    if (snapshot.supplierQuotes) setSupplierQuotes(snapshot.supplierQuotes);
    if (snapshot.installments) setInstallments(snapshot.installments);
    if (snapshot.coupons) setCoupons(snapshot.coupons);
    if (snapshot.batches) setBatches(snapshot.batches);
    if (snapshot.cashDrawers) setCashDrawers(snapshot.cashDrawers);
    if (snapshot.cashAccountTransfers) setCashAccountTransfers(snapshot.cashAccountTransfers);
    if (snapshot.openingBalances) setOpeningBalances(snapshot.openingBalances);
    if (snapshot.stockAdjustmentVouchers) setStockAdjustmentVouchers(snapshot.stockAdjustmentVouchers);
    if (snapshot.debitCreditNotes) setDebitCreditNotes(snapshot.debitCreditNotes);
    if (snapshot.costCenters) setCostCenters(snapshot.costCenters);
    if (snapshot.dailyClosures) setDailyClosures(snapshot.dailyClosures);
    if (snapshot.systemUsers) setSystemUsers(snapshot.systemUsers);
    if (snapshot.fixedAssets) setFixedAssets(snapshot.fixedAssets);
    if (snapshot.cashDrawers) setCashDrawers(snapshot.cashDrawers);
    if (snapshot.dailyClosures) setDailyClosures(snapshot.dailyClosures);
    if (snapshot.storeSettings) updateStoreSettings(snapshot.storeSettings);
  };

  const addCashDrawer = (drawerData: Omit<CashDrawer, 'id' | 'status'>): CashDrawer => {
    const created: CashDrawer = {
      ...drawerData,
      id: `drw-${Date.now()}`,
      status: 'open',
      branchId: drawerData.branchId || activeBranch.id,
    };
    setCashDrawers((prev) => [...prev, created]);
    return created;
  };

  const updateCashDrawer = (drawer: CashDrawer) => {
    setCashDrawers((prev) => prev.map((d) => (d.id === drawer.id ? drawer : d)));
  };

  const deleteCashDrawer = (id: string) => {
    setCashDrawers((prev) => prev.filter((d) => d.id !== id));
  };

  const transferBetweenDrawers = (params: {
    fromDrawerId: string;
    toDrawerId: string;
    amount: number;
    notes?: string;
    exchangeRate?: number;
    referenceNumber?: string;
  }): { ok: boolean; message: string } => {
    const amt = Number(params.amount) || 0;
    if (amt <= 0) return { ok: false, message: 'يرجى إدخال مبلغ صحيح أكبر من الصفر.' };
    if (params.fromDrawerId === params.toDrawerId) {
      return { ok: false, message: 'لا يمكن التحويل من وإلى نفس الخزينة.' };
    }
    const fromD = cashDrawers.find((d) => d.id === params.fromDrawerId);
    const toD = cashDrawers.find((d) => d.id === params.toDrawerId);
    if (!fromD || !toD) return { ok: false, message: 'يرجى اختيار الخزائن بشكل صحيح.' };
    if (fromD.currentBalance < amt) {
      return { ok: false, message: `رصيد (${fromD.name}) الحالي لا يكفي لإتمام التحويل.` };
    }

    const resolveCurr = (d: CashDrawer): CurrencyCode => {
      if (d.currencyCode === 'SAR' || d.currencySymbol?.includes('سعودي') || d.currencySymbol === 'ر.س') return 'SAR';
      if (d.currencyCode === 'USD' || d.currencySymbol?.includes('دولار') || d.currencySymbol === '$') return 'USD';
      return (d.currencyCode as CurrencyCode) || 'YER';
    };
    const fromCurr = resolveCurr(fromD);
    const toCurr = resolveCurr(toD);
    const fromRateYER = Math.max(0.01, getCurrencyRateInYER(fromCurr));
    const toRateYER = Math.max(0.01, getCurrencyRateInYER(toCurr));

    const amtYER =
      fromCurr === toCurr
        ? Math.round(amt * fromRateYER * 100) / 100
        : params.exchangeRate && params.exchangeRate > 0 && toCurr === 'YER'
        ? Math.round(amt * params.exchangeRate * 100) / 100
        : Math.round(amt * fromRateYER * 100) / 100;

    const targetAmt =
      fromCurr === toCurr
        ? amt
        : params.exchangeRate && params.exchangeRate > 0
        ? toCurr === 'YER'
          ? Math.round(amt * params.exchangeRate * 100) / 100
          : fromCurr === 'YER'
          ? Math.round((amt / params.exchangeRate) * 100) / 100
          : Math.round((amt * params.exchangeRate) * 100) / 100
        : Math.round((amtYER / toRateYER) * 100) / 100;

    setCashDrawers((prev) =>
      prev.map((d) => {
        if (d.id === fromD.id) return { ...d, currentBalance: Math.round((d.currentBalance - amt) * 100) / 100 };
        if (d.id === toD.id) return { ...d, currentBalance: Math.round((d.currentBalance + targetAmt) * 100) / 100 };
        return d;
      })
    );

    const refNum = params.referenceNumber?.trim() || undefined;
    const transferNumber = `TRF-2026-${String(cashAccountTransfers.length + 101).padStart(4, '0')}`;
    const trfRec: CashAccountTransferRecord = {
      id: `trf-${Date.now()}`,
      transferNumber,
      date: new Date().toISOString().split('T')[0],
      fromType: 'drawer',
      fromId: fromD.id,
      fromName: fromD.name,
      toType: 'drawer',
      toId: toD.id,
      toName: toD.name,
      amount: amt,
      currencyCode: fromCurr,
      currencySymbol: fromD.currencySymbol || (fromCurr === 'SAR' ? 'ر.س' : fromCurr === 'USD' ? '$' : 'ر.ي'),
      exchangeRate: fromRateYER,
      baseAmountYER: amtYER,
      referenceNumber: refNum,
      notes: params.notes,
      postingStatus: 'posted',
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      createdBy: securitySettings.activeUserName || 'مدير النظام',
    };
    setCashAccountTransfers((prev) => [trfRec, ...prev]);

    const conversionNote =
      fromCurr !== toCurr
        ? ` (مكافئ ${targetAmt.toLocaleString('en-US')} ${toD.currencySymbol})`
        : '';
    const refNote = refNum ? ` [مرجع: ${refNum}]` : '';
    const desc = `تحويل نقدي من (${fromD.name}) إلى (${toD.name})${conversionNote}${refNote}${params.notes ? ' — ' + params.notes : ''}`;
    addJournalEntry({
      date: trfRec.date,
      description: desc,
      lines: [
        { accountId: toD.id, accountName: toD.name, debit: amtYER, credit: 0, description: `استلام تحويل نقدي${refNote}` },
        { accountId: fromD.id, accountName: fromD.name, debit: 0, credit: amtYER, description: `صرف تحويل نقدي${refNote}` },
      ],
      totalDebit: amtYER,
      totalCredit: amtYER,
      isAutoPosted: true,
      sourceRef: transferNumber,
      referenceNumber: refNum,
      voucherType: 'transfer',
      currencyCode: fromCurr,
      exchangeRate: fromRateYER,
    });

    const trfNotifTitle = 'تحويل نقدي بين الصناديق والبنوك';
    const trfNotifBody = `${desc} بمبلغ ${amt.toLocaleString('en-US')} ${fromD.currencySymbol}`;
    setNotifications((prev) => [
      {
        id: `notif-trd-${Date.now()}`,
        title: trfNotifTitle,
        message: trfNotifBody,
        type: 'info',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'cash_closure',
      },
      ...prev,
    ]);
    emitVoucherBackgroundAlert({
      id: trfRec.id,
      title: `تاجر سوفت — سند تحويل نقدي (${transferNumber})`,
      body: `أضاف ${trfRec.createdBy || 'مدير النظام'} تحويل نقدي من ${fromD.name} إلى ${toD.name} بمبلغ ${amt.toLocaleString('en-US')} ${fromD.currencySymbol}`,
      voucherKind: 'transfer',
      voucherNumber: transferNumber,
      createdBy: trfRec.createdBy,
      branchName: trfRec.branchName,
      actionRoute: 'vouchers',
    });

    addAuditLog({
      actionType: 'drawer_transfer',
      entityType: 'drawer',
      entityRef: transferNumber,
      description: desc,
      severity: 'normal',
      amount: amtYER,
      afterSummary: `${fromD.name} → ${toD.name} | ${amt.toLocaleString('en-US')} ${fromD.currencySymbol}${refNote}`,
    });

    return {
      ok: true,
      message: `تم تحويل ${amt.toLocaleString('en-US')} ${fromD.currencySymbol}${conversionNote} إلى ${toD.name} بنجاح.`,
    };
  };

  const executeCashOrAccountTransfer = (params: {
    fromType: 'drawer' | 'account';
    fromId: string;
    toType: 'drawer' | 'account';
    toId: string;
    amount: number;
    currencyCode: CurrencyCode;
    exchangeRate?: number;
    referenceNumber?: string;
    date?: string;
    notes?: string;
  }): { ok: boolean; message: string; record?: CashAccountTransferRecord } => {
    const amt = Number(params.amount) || 0;
    if (amt <= 0) return { ok: false, message: 'يرجى إدخال مبلغ صحيح أكبر من الصفر.' };
    if (params.fromType === params.toType && params.fromId === params.toId) {
      return { ok: false, message: 'لا يمكن التحويل من وإلى نفس الطرف.' };
    }

    const fromDrawer = params.fromType === 'drawer' ? cashDrawers.find((d) => d.id === params.fromId) : undefined;
    const fromAccount = params.fromType === 'account' ? accounts.find((a) => a.id === params.fromId) : undefined;
    const toDrawer = params.toType === 'drawer' ? cashDrawers.find((d) => d.id === params.toId) : undefined;
    const toAccount = params.toType === 'account' ? accounts.find((a) => a.id === params.toId) : undefined;

    if ((params.fromType === 'drawer' && !fromDrawer) || (params.fromType === 'account' && !fromAccount)) {
      return { ok: false, message: 'يرجى تحديد الجهة المحول منها بشكل صحيح.' };
    }
    if ((params.toType === 'drawer' && !toDrawer) || (params.toType === 'account' && !toAccount)) {
      return { ok: false, message: 'يرجى تحديد الجهة المحول إليها بشكل صحيح.' };
    }

    const currCode = params.currencyCode || 'YER';
    const currSym = currCode === 'SAR' ? 'ر.س' : currCode === 'USD' ? '$' : 'ر.ي';
    const effRate = params.exchangeRate && params.exchangeRate > 0 ? params.exchangeRate : getCurrencyRateInYER(currCode);
    const amtYER = Math.round(amt * effRate * 100) / 100;

    const resolveDrwCurr = (d: CashDrawer): CurrencyCode => {
      if (d.currencyCode === 'SAR' || d.currencySymbol?.includes('سعودي') || d.currencySymbol === 'ر.س') return 'SAR';
      if (d.currencyCode === 'USD' || d.currencySymbol?.includes('دولار') || d.currencySymbol === '$') return 'USD';
      return (d.currencyCode as CurrencyCode) || 'YER';
    };

    if (fromDrawer) {
      const drwRate = Math.max(0.01, getCurrencyRateInYER(resolveDrwCurr(fromDrawer)));
      const deductFromDrw =
        resolveDrwCurr(fromDrawer) === currCode ? amt : Math.round((amtYER / drwRate) * 100) / 100;
      if (fromDrawer.currentBalance < deductFromDrw) {
        return {
          ok: false,
          message: `رصيد (${fromDrawer.name}) لا يكفي لإتمام التحويل المطلوب.`,
        };
      }
    }

    const fromName = fromDrawer ? fromDrawer.name : (fromAccount?.name || '');
    const toName = toDrawer ? toDrawer.name : (toAccount?.name || '');

    setCashDrawers((prev) =>
      prev.map((d) => {
        const dCurr = resolveDrwCurr(d);
        const dRate = Math.max(0.01, getCurrencyRateInYER(dCurr));
        let nextBal = d.currentBalance;
        if (fromDrawer && d.id === fromDrawer.id) {
          const dec = dCurr === currCode ? amt : Math.round((amtYER / dRate) * 100) / 100;
          nextBal -= dec;
        }
        if (toDrawer && d.id === toDrawer.id) {
          const inc = dCurr === currCode ? amt : Math.round((amtYER / dRate) * 100) / 100;
          nextBal += inc;
        }
        return nextBal === d.currentBalance ? d : { ...d, currentBalance: Math.round(nextBal * 100) / 100 };
      })
    );

    setAccounts((prev) =>
      prev.map((acc) => {
        let bal = acc.balance;
        if (fromDrawer && acc.name === fromDrawer.name) {
          bal -= amtYER;
        }
        if (toDrawer && acc.name === toDrawer.name) {
          bal += amtYER;
        }
        if (fromAccount && acc.id === fromAccount.id) {
          bal += acc.type === 'treasury' || acc.type === 'bank' ? -amtYER : amtYER;
        }
        if (toAccount && acc.id === toAccount.id) {
          bal += acc.type === 'treasury' || acc.type === 'bank' ? amtYER : -amtYER;
        }
        return bal === acc.balance ? acc : { ...acc, balance: Math.round(bal * 100) / 100 };
      })
    );

    const transferNumber = `TRF-2026-${String(cashAccountTransfers.length + 101).padStart(4, '0')}`;
    const refNum = params.referenceNumber?.trim() || undefined;
    const trfDate = params.date || new Date().toISOString().split('T')[0];

    const record: CashAccountTransferRecord = {
      id: `trf-${Date.now()}`,
      transferNumber,
      date: trfDate,
      fromType: params.fromType,
      fromId: params.fromId,
      fromName,
      toType: params.toType,
      toId: params.toId,
      toName,
      amount: amt,
      currencyCode: currCode,
      currencySymbol: currSym,
      exchangeRate: effRate,
      baseAmountYER: amtYER,
      referenceNumber: refNum,
      notes: params.notes,
      postingStatus: 'posted',
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      fiscalYear: storeSettings.activeFiscalYear || new Date().getFullYear().toString(),
      createdBy: securitySettings.activeUserName || 'مدير النظام',
      createdAt: new Date().toISOString(),
    };

    setCashAccountTransfers((prev) => [record, ...prev]);

    const refSuffix = refNum ? ` [مرجع/حوالة: ${refNum}]` : '';
    const desc = `تحويل مالي (${transferNumber}) من (${fromName}) إلى (${toName})${refSuffix}${params.notes ? ' — ' + params.notes : ''}`;

    addJournalEntry({
      date: trfDate,
      description: desc,
      lines: [
        { accountId: params.toId, accountName: toName, debit: amtYER, credit: 0, description: `وارد تحويل من ${fromName}${refSuffix}` },
        { accountId: params.fromId, accountName: fromName, debit: 0, credit: amtYER, description: `صادر تحويل إلى ${toName}${refSuffix}` },
      ],
      totalDebit: amtYER,
      totalCredit: amtYER,
      isAutoPosted: true,
      sourceRef: transferNumber,
      referenceNumber: refNum,
      voucherType: 'transfer',
      currencyCode: currCode,
      exchangeRate: effRate,
    });

    setNotifications((prev) => [
      {
        id: `notif-trf-${Date.now()}`,
        title: `تحويل مالي (${transferNumber})`,
        message: `${fromName} ← ${toName} بمبلغ ${amt.toLocaleString('en-US')} ${currSym}`,
        type: 'info',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'vouchers',
      },
      ...prev,
    ]);
    emitVoucherBackgroundAlert({
      id: record.id,
      title: `تاجر سوفت — سند تحويل مالي (${transferNumber})`,
      body: `أضاف ${record.createdBy || 'مدير النظام'} سند تحويل من ${fromName} إلى ${toName} بمبلغ ${amt.toLocaleString('en-US')} ${currSym}`,
      voucherKind: 'transfer',
      voucherNumber: transferNumber,
      createdBy: record.createdBy,
      branchName: record.branchName,
      actionRoute: 'vouchers',
    });

    addAuditLog({
      actionType: 'account_transfer',
      entityType: params.fromType === 'drawer' && params.toType === 'drawer' ? 'drawer' : 'account',
      entityRef: transferNumber,
      description: desc,
      severity: 'normal',
      amount: amtYER,
      afterSummary: `${fromName} ← ${toName} | ${amt.toLocaleString('en-US')} ${currSym} (${amtYER.toLocaleString('en-US')} ر.ي)${refSuffix}`,
    });

    return {
      ok: true,
      message: `تم تنفيذ التحويل (${transferNumber}) بمبلغ ${amt.toLocaleString('en-US')} ${currSym} بنجاح.`,
      record,
    };
  };

  const submitDailyClosure = (params: {
    drawerId: string;
    openingBalance: number;
    cashSalesTotal: number;
    cashReceiptsTotal: number;
    cashPaymentsTotal: number;
    actualCountedBalance: number;
    notes?: string;
  }): DailyClosureRecord | null => {
    const drawer = cashDrawers.find((d) => d.id === params.drawerId);
    if (!drawer) return null;

    const expectedBalance =
      params.openingBalance + params.cashSalesTotal + params.cashReceiptsTotal - params.cashPaymentsTotal;
    const variance = params.actualCountedBalance - expectedBalance;
    const today = new Date().toISOString().split('T')[0];
    const closureNumber = `Z-2026-${String(dailyClosures.length + 112).padStart(4, '0')}`;

    const record: DailyClosureRecord = {
      id: `cls-${Date.now()}`,
      closureNumber,
      date: today,
      closedAt: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
      drawerId: drawer.id,
      drawerName: drawer.name,
      closedByName: securitySettings.activeUserName || 'مدير النظام',
      closedByRole: securitySettings.activeRole,
      openingBalance: params.openingBalance,
      cashSalesTotal: params.cashSalesTotal,
      cashReceiptsTotal: params.cashReceiptsTotal,
      cashPaymentsTotal: params.cashPaymentsTotal,
      expectedBalance,
      actualCountedBalance: params.actualCountedBalance,
      variance,
      currencySymbol: drawer.currencySymbol || 'يمني',
      notes: params.notes,
    };

    setDailyClosures((prev) => [record, ...prev]);
    setCashDrawers((prev) =>
      prev.map((d) =>
        d.id === drawer.id
          ? {
              ...d,
              openingBalance: params.actualCountedBalance,
              currentBalance: params.actualCountedBalance,
              lastClosedDate: today,
              status: 'open',
            }
          : d
      )
    );

    const statusWord =
      variance === 0
        ? 'مطابق 100%'
        : variance > 0
        ? `زيادة (+${variance.toLocaleString('en-US')})`
        : `عجز (${variance.toLocaleString('en-US')})`;

    setNotifications((prev) => [
      {
        id: `notif-cls-${Date.now()}`,
        title: `تقفيل وردية (${closureNumber}) — ${drawer.name}`,
        message: `المتوقع: ${expectedBalance.toLocaleString('en-US')} | الفعلي: ${params.actualCountedBalance.toLocaleString('en-US')} (${statusWord})`,
        type: variance < 0 ? 'warning' : 'success',
        timestamp: 'الآن',
        read: false,
        actionRoute: 'cash_closure',
      },
      ...prev,
    ]);

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      saveTransactionToCloud(firebaseUser.uid, {
        id: `tx_${record.id}`,
        referenceNumber: closureNumber,
        txType: 'journal',
        date: today,
        accountName: drawer.name,
        amount: Math.max(0, params.actualCountedBalance),
        currency: storeSettings.defaultCurrency || 'YER',
        description: `إغلاق وردية ${drawer.name} — الرصيد المفترض: ${expectedBalance} | الفعلي: ${params.actualCountedBalance} | الفارق: ${variance}`,
      }).catch(() => {});
    }

    addAuditLog({
      actionType: 'shift_closure',
      entityType: 'drawer',
      entityRef: closureNumber,
      description: `تقفيل وردية (${drawer.name}) — المفترض: ${expectedBalance.toLocaleString('en-US')} | الفعلي: ${params.actualCountedBalance.toLocaleString('en-US')} (${statusWord})`,
      severity: variance < 0 ? 'warning' : 'normal',
      amount: params.actualCountedBalance,
    });

    return record;
  };

  const getBackupFileName = useCallback(
    (ext = 'json'): string => {
      const rawName = (activeCompany?.name || storeSettings.storeName || 'tajer-soft').trim();
      const safeSlug = rawName
        .replace(/[^\u0600-\u06FFa-zA-Z0-9_-]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 40) || 'tajer-soft';
      const dateStamp = new Date().toISOString().split('T')[0];
      return `tajer-soft-${safeSlug}-${dateStamp}.${ext}`;
    },
    [activeCompany?.name, storeSettings.storeName]
  );

  const exportDatabaseJson = (): string => {
    const payload = {
      version: '2.0',
      exportedAt: new Date().toISOString(),
      appName: 'تاجر سوفت',
      companyId: activeCompanyId,
      companyName: activeCompany?.name || storeSettings.storeName || 'تاجر سوفت',
      userId: firebaseUser?.uid || 'local',
      storeSettings,
      products,
      warehouses,
      branches,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      currencies,
      quotes,
      supplierQuotes,
      installments,
      coupons,
      batches,
      cashDrawers,
      dailyClosures,
      auditLogs,
      rolePermissions,
      systemUsers,
      custodyRecords,
      customSubAccounts,
      archivedJournalEntries,
      operatingExpenses,
      employees,
      productBundles,
      fxConversions,
      fixedAssets,
      serviceTickets,
      commercialTasks,
      seasonalPromotions,
      wholesaleOrders,
      giftCards,
      recurringContracts,
      supplierPriceEntries,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
      lanConfig,
      networkDevices,
      subscription,
      foreignKeyReport: fkReport,
    };
    const plainJson = JSON.stringify(payload, null, 2);
    if (storeSettings.encryptLocalBackup) {
      const encoded = xorCipherEncrypt(plainJson, storeSettings.backupEncryptionPassphrase || 'TAJER-SOFT-KEY-2026');
      return JSON.stringify(
        {
          encrypted: true,
          algorithm: 'TAJER-XOR-UTF8',
          exportedAt: payload.exportedAt,
          data: encoded,
        },
        null,
        2
      );
    }
    return plainJson;
  };

  const importDatabaseJson = (jsonString: string): boolean => {
    try {
      let parsed = JSON.parse(jsonString);
      if (parsed && parsed.encrypted === true && typeof parsed.data === 'string') {
        const decoded =
          parsed.algorithm === 'TAJER-XOR-UTF8'
            ? xorCipherDecrypt(parsed.data, storeSettings.backupEncryptionPassphrase || 'TAJER-SOFT-KEY-2026')
            : decodeURIComponent(escape(atob(parsed.data)));
        parsed = JSON.parse(decoded);
      }
      const data = parsed;
      if (data.products && Array.isArray(data.products)) setProducts(data.products);
      if (data.invoices && Array.isArray(data.invoices)) setInvoices(data.invoices);
      if (data.vouchers && Array.isArray(data.vouchers)) setVouchers(data.vouchers);
      if (data.accounts && Array.isArray(data.accounts)) setAccounts(data.accounts);
      if (data.warehouses && Array.isArray(data.warehouses)) setWarehouses(data.warehouses);
      if (data.branches && Array.isArray(data.branches) && data.branches.length > 0) setBranches(data.branches);
      if (data.transfers && Array.isArray(data.transfers)) setTransfers(data.transfers);
      if (data.journalEntries && Array.isArray(data.journalEntries)) setJournalEntries(data.journalEntries);
      if (data.currencies && Array.isArray(data.currencies)) setCurrencies(data.currencies);
      if (data.quotes && Array.isArray(data.quotes)) setQuotes(data.quotes);
      if (data.supplierQuotes && Array.isArray(data.supplierQuotes)) setSupplierQuotes(data.supplierQuotes);
      if (data.installments && Array.isArray(data.installments)) setInstallments(data.installments);
      if (data.coupons && Array.isArray(data.coupons)) setCoupons(data.coupons);
      if (data.batches && Array.isArray(data.batches)) setBatches(data.batches);
      if (data.cashDrawers && Array.isArray(data.cashDrawers)) setCashDrawers(data.cashDrawers);
      if (data.dailyClosures && Array.isArray(data.dailyClosures)) setDailyClosures(data.dailyClosures);
      if (data.auditLogs && Array.isArray(data.auditLogs)) setAuditLogs(data.auditLogs);
      if (data.rolePermissions && Array.isArray(data.rolePermissions)) setRolePermissions(data.rolePermissions);
      if (data.systemUsers && Array.isArray(data.systemUsers)) setSystemUsers(data.systemUsers);
      if (data.custodyRecords && Array.isArray(data.custodyRecords)) setCustodyRecords(data.custodyRecords);
      if (data.customSubAccounts && Array.isArray(data.customSubAccounts)) setCustomSubAccounts(data.customSubAccounts);
      if (data.archivedJournalEntries && Array.isArray(data.archivedJournalEntries)) setArchivedJournalEntries(data.archivedJournalEntries);
      if (data.operatingExpenses && Array.isArray(data.operatingExpenses)) setOperatingExpenses(data.operatingExpenses);
      if (data.employees && Array.isArray(data.employees)) setEmployees(data.employees);
      if (data.productBundles && Array.isArray(data.productBundles)) setProductBundles(data.productBundles);
      if (data.fxConversions && Array.isArray(data.fxConversions)) setFxConversions(data.fxConversions);
      if (data.fixedAssets && Array.isArray(data.fixedAssets)) setFixedAssets(data.fixedAssets);
      if (data.serviceTickets && Array.isArray(data.serviceTickets)) setServiceTickets(data.serviceTickets);
      if (data.commercialTasks && Array.isArray(data.commercialTasks)) setCommercialTasks(data.commercialTasks);
      if (data.seasonalPromotions && Array.isArray(data.seasonalPromotions)) setSeasonalPromotions(data.seasonalPromotions);
      if (data.wholesaleOrders && Array.isArray(data.wholesaleOrders)) setWholesaleOrders(data.wholesaleOrders);
      if (data.giftCards && Array.isArray(data.giftCards)) setGiftCards(data.giftCards);
      if (data.recurringContracts && Array.isArray(data.recurringContracts)) setRecurringContracts(data.recurringContracts);
      if (data.supplierPriceEntries && Array.isArray(data.supplierPriceEntries)) setSupplierPriceEntries(data.supplierPriceEntries);
      if (data.cashAccountTransfers && Array.isArray(data.cashAccountTransfers)) setCashAccountTransfers(data.cashAccountTransfers);
      if (data.openingBalances && Array.isArray(data.openingBalances)) setOpeningBalances(data.openingBalances);
      if (data.stockAdjustmentVouchers && Array.isArray(data.stockAdjustmentVouchers)) setStockAdjustmentVouchers(data.stockAdjustmentVouchers);
      if (data.debitCreditNotes && Array.isArray(data.debitCreditNotes)) setDebitCreditNotes(data.debitCreditNotes);
      if (data.costCenters && Array.isArray(data.costCenters)) setCostCenters(data.costCenters);
      if (data.lanConfig && typeof data.lanConfig === 'object') setLanConfig((prev) => ({ ...prev, ...data.lanConfig }));
      if (data.networkDevices && Array.isArray(data.networkDevices)) setNetworkDevices(data.networkDevices);
      if (data.subscription && typeof data.subscription === 'object') setSubscription((prev) => ({ ...prev, ...data.subscription }));
      if (data.storeSettings) updateStoreSettings(data.storeSettings);
      addAuditLog({
        actionType: 'backup_restore',
        entityType: 'backup',
        entityRef: 'JSON Restore',
        description: 'استعادة نسخة احتياطية كاملة من ملف JSON',
        severity: 'critical',
      });
      return true;
    } catch (e) {
      console.error('Invalid JSON imported', e);
      return false;
    }
  };

  const quickBackupToPhone = async (): Promise<{ ok: boolean; message: string }> => {
    if (!currentRolePermissions.canExportBackup) {
      return {
        ok: false,
        message: 'ليست لديك صلاحية تصدير النسخ الاحتياطية وفق دورك الوظيفي.',
      };
    }

    const jsonStr = exportDatabaseJson();
    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = getBackupFileName('json');
    const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
    const nowFormatted = new Date().toLocaleString('ar-YE');

    await createLocalSnapshot();
    updateStoreSettings({ lastBackupDate: nowFormatted });
    addAuditLog({
      actionType: 'backup_restore',
      entityType: 'backup',
      entityRef: fileName,
      description: `أخذ نسخة احتياطية يدوية سريعة (${fileName})`,
      severity: 'normal',
    });

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const file = new File([blob], fileName, { type: 'application/json' });
        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: `نسخة احتياطية ${storeSettings.storeName || 'تاجر سوفت'}`,
            text: `نسخة احتياطية كاملة بتاريخ ${dateStamp}`,
            files: [file],
          });
          return {
            ok: true,
            message: `تمت مشاركة وحفظ ملف النسخة الاحتياطية (${fileName}) بنجاح!`,
          };
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return {
            ok: false,
            message: 'تم إلغاء نافذة مشاركة النسخة الاحتياطية.',
          };
        }
        // Fallback to direct download below
      }
    }

    const dl = triggerSafeFileDownload(blob, fileName, 'application/json;charset=utf-8');
    if (!dl.ok) {
      return {
        ok: false,
        message: dl.errorMessage || formatPermissionOrFileError(null, 'files'),
      };
    }

    return {
      ok: true,
      message: `تم تنزيل النسخة الاحتياطية الكاملة على جهازك (${fileName}) بنجاح!`,
    };
  };

  // Multi-Account clean switching & management
  const switchAppAccountCleanly = useCallback(
    async (targetAccountId: string, options?: { preSwitchBackup?: boolean }) => {
      if (options?.preSwitchBackup) {
        try {
          await quickBackupToPhone();
        } catch (err) {
          console.warn('Backup before switch warning:', err);
        }
      }
      // Flush current account state snapshot to IndexedDB before reload
      try {
        await createLocalSnapshot();
      } catch {}
      executeCleanAccountSwitch(targetAccountId);
    },
    [quickBackupToPhone, createLocalSnapshot]
  );

  const createAppAccount = useCallback(
    (params: {
      name: string;
      provider?: 'local' | 'google' | 'facebook';
      email?: string;
      photoURL?: string;
    }) => {
      const created = createNewAccount(params);
      setAccountsRegistry(getAccountsRegistry());
      return created;
    },
    []
  );

  const deleteAppAccount = useCallback(
    (accountId: string) => {
      const res = deleteAccountDataAndRegistry(accountId);
      if (res.ok) {
        setAccountsRegistry(getAccountsRegistry());
        if (activeAccountId === accountId) {
          executeCleanAccountSwitch('default');
        }
      }
      return res;
    },
    [activeAccountId]
  );

  // Sync active account profile name when user customizes store name
  useEffect(() => {
    const sName = storeSettings.storeName || storeSettings.merchantName;
    if (sName && sName !== 'تاجر سوفت' && activeAccountProfile && activeAccountProfile.name !== sName) {
      registerOrUpdateAccount({
        id: activeAccountId,
        name: sName,
      });
      setAccountsRegistry(getAccountsRegistry());
    }
  }, [storeSettings.storeName, storeSettings.merchantName, activeAccountId, activeAccountProfile]);

  const saveInvoiceDraft = (draft: Omit<InvoiceDraftRecord, 'id' | 'savedAt'>): InvoiceDraftRecord => {
    const seqNum = String(Math.floor(1000 + Math.random() * 8999));
    const rec: InvoiceDraftRecord = {
      ...draft,
      holdBarcode: draft.holdBarcode || `H-${seqNum}`,
      id: `draft-${Date.now()}`,
      savedAt: new Date().toISOString(),
    };
    setInvoiceDrafts((prev) => [rec, ...prev].slice(0, 30));
    return rec;
  };

  const deleteInvoiceDraft = (id: string) => {
    setInvoiceDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const findDraftByHoldBarcode = (code: string): InvoiceDraftRecord | null => {
    const clean = code.trim().toUpperCase();
    if (!clean) return null;
    return (
      invoiceDrafts.find(
        (d) =>
          (d.holdBarcode && d.holdBarcode.toUpperCase() === clean) ||
          d.id.toUpperCase() === clean
      ) || null
    );
  };

  // Urgent Stock Adjustment (#25)
  const urgentStockAdjustment = (
    productId: string,
    newQty: number,
    reason: string
  ): { ok: boolean; message: string } => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return { ok: false, message: 'الصنف المطلوب غير موجود.' };
    const safeNewQty = Math.max(0, Number(newQty) || 0);
    const delta = safeNewQty - prod.quantity;
    if (delta === 0) return { ok: false, message: 'الكمية الجديدة مطابقة للرصيد الحالي.' };

    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? {
              ...p,
              quantity: safeNewQty,
              inboundQty: delta > 0 ? (p.inboundQty ?? p.quantity) + delta : p.inboundQty,
              outboundQty: delta < 0 ? (p.outboundQty ?? 0) + Math.abs(delta) : p.outboundQty,
            }
          : p
      )
    );

    const adjValue = Math.round(Math.abs(delta) * prod.costPrice * 100) / 100;
    if (adjValue > 0 && storeSettings.autoPostJournalEntries !== false) {
      addJournalEntry({
        date: new Date().toISOString().split('T')[0],
        description: `تسوية مخزنية عاجلة للصنف (${prod.name}): ${delta > 0 ? 'زيادة +' : 'عجز '}${delta} ${prod.unit} — ${reason || 'جرد مفاجئ'}`,
        lines:
          delta > 0
            ? [
                { accountId: 'inv-stock', accountName: 'المخزون السلعي', debit: adjValue, credit: 0, description: `زيادة جردية (${prod.name})` },
                { accountId: 'rev-stock-adj', accountName: 'أرباح وفروقات جرد مخزني', debit: 0, credit: adjValue, description: reason || 'تسوية عاجلة' },
              ]
            : [
                { accountId: 'exp-stock-adj', accountName: 'عجز وتوالف مخزنية', debit: adjValue, credit: 0, description: reason || 'تسوية عاجلة' },
                { accountId: 'inv-stock', accountName: 'المخزون السلعي', debit: 0, credit: adjValue, description: `خصم عجز جردي (${prod.name})` },
              ],
        totalDebit: adjValue,
        totalCredit: adjValue,
        isAutoPosted: true,
        sourceRef: `ADJ-${prod.barcode || prod.id}`,
      });
    }

    const whName = warehouses.find((w) => w.id === prod.warehouseId)?.name;
    const varianceRec: WarehouseVarianceAlertRecord = {
      id: `var-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      productId: prod.id,
      productName: prod.name,
      warehouseId: prod.warehouseId,
      warehouseName: whName,
      barcode: prod.barcode,
      unit: prod.unit,
      bookQty: prod.quantity,
      actualQty: safeNewQty,
      variance: delta,
      reason: reason || 'تسوية مخزنية عاجلة',
      date: new Date().toISOString().split('T')[0],
      source: 'urgent_adjust',
      createdAt: new Date().toISOString(),
    };
    setWarehouseVarianceAlerts((prev) => [varianceRec, ...prev].slice(0, 200));

    addAuditLog({
      actionType: 'stock_adjustment',
      entityType: 'product',
      entityRef: prod.barcode || prod.name,
      description: `تسوية مخزنية عاجلة (${prod.name}): من ${prod.quantity} إلى ${safeNewQty} ${prod.unit} (${reason || 'جرد فعلي'})`,
      severity: delta < 0 ? 'warning' : 'normal',
      amount: adjValue,
    });

    return {
      ok: true,
      message: `تمت التسوية المخزنية للصنف (${prod.name}) إلى ${safeNewQty} ${prod.unit} وترحيل القيد المحاسبي.`,
    };
  };

  // Merge two duplicate products (#27)
  const mergeProducts = (sourceId: string, targetId: string): { ok: boolean; message: string } => {
    if (!sourceId || !targetId || sourceId === targetId) {
      return { ok: false, message: 'يرجى اختيار صنفين مختلفين للدمج.' };
    }
    const source = products.find((p) => p.id === sourceId);
    const target = products.find((p) => p.id === targetId);
    if (!source || !target) {
      return { ok: false, message: 'تعذر العثور على أحد الصنفين المحددين.' };
    }

    const combinedExtraBarcodes = Array.from(
      new Set([
        ...(target.additionalBarcodes || []),
        ...(source.additionalBarcodes || []),
        ...(source.barcode && source.barcode !== target.barcode ? [source.barcode] : []),
      ])
    ).filter(Boolean);

    const totalQty = target.quantity + source.quantity;
    const weightedCost =
      totalQty > 0
        ? Math.round(
            ((Math.max(0, target.quantity) * target.costPrice + Math.max(0, source.quantity) * source.costPrice) /
              Math.max(1, Math.max(0, target.quantity) + Math.max(0, source.quantity))) *
              100
          ) / 100
        : target.costPrice;

    setProducts((prev) =>
      prev
        .filter((p) => p.id !== sourceId)
        .map((p) =>
          p.id === targetId
            ? {
                ...p,
                quantity: totalQty,
                inboundQty: (p.inboundQty ?? p.quantity) + (source.inboundQty ?? source.quantity),
                outboundQty: (p.outboundQty ?? 0) + (source.outboundQty ?? 0),
                costPrice: weightedCost > 0 ? weightedCost : p.costPrice,
                additionalBarcodes: combinedExtraBarcodes,
              }
            : p
        )
    );

    setInvoices((prev) =>
      prev.map((inv) => ({
        ...inv,
        items: inv.items.map((it) =>
          it.productId === sourceId ? { ...it, productId: targetId, productName: target.name } : it
        ),
      }))
    );

    setTransfers((prev) =>
      prev.map((tr) =>
        tr.productId === sourceId ? { ...tr, productId: targetId, productName: target.name } : tr
      )
    );

    addAuditLog({
      actionType: 'product_merge',
      entityType: 'product',
      entityRef: target.name,
      description: `دمج الصنف المكرر (${source.name}) في الصنف الرئيسي (${target.name}) وتجميع الكميات (${totalQty} ${target.unit})`,
      severity: 'warning',
    });

    return {
      ok: true,
      message: `تم دمج (${source.name}) داخل (${target.name}) وتوحيد الباركودات والكميات بنجاح!`,
    };
  };

  // Employee Cash Custody & Advances (#33)
  const issueEmployeeCustody = (
    rec: Omit<EmployeeCustodyRecord, 'id' | 'referenceNumber' | 'settledAmountYER' | 'status'>
  ): EmployeeCustodyRecord => {
    const referenceNumber = `CUS-${String(custodyRecords.length + 101).padStart(4, '0')}`;
    const created: EmployeeCustodyRecord = {
      ...rec,
      id: `cus-${Date.now()}`,
      referenceNumber,
      settledAmountYER: 0,
      status: 'open',
    };
    setCustodyRecords((prev) => [created, ...prev]);

    addJournalEntry({
      date: rec.issuedDate,
      description: `صرف ${rec.type === 'custody' ? 'عهدة نقدية' : 'سلفة موظف'} (${referenceNumber}) للموظف ${rec.employeeName}`,
      lines: [
        { accountId: 'acc-emp-custody', accountName: `عهد وسلف — ${rec.employeeName}`, debit: rec.amountYER, credit: 0, description: rec.notes || referenceNumber },
        { accountId: 'cash-main', accountName: 'الصندوق الرئيسي', debit: 0, credit: rec.amountYER, description: `صرف نقدي (${referenceNumber})` },
      ],
      totalDebit: rec.amountYER,
      totalCredit: rec.amountYER,
      isAutoPosted: true,
      sourceRef: referenceNumber,
    });

    addAuditLog({
      actionType: 'custody_issue',
      entityType: 'account',
      entityRef: referenceNumber,
      description: `صرف ${rec.type === 'custody' ? 'عهدة' : 'سلفة'} للموظف (${rec.employeeName}) بمبلغ ${rec.amountYER.toLocaleString('en-US')} ر.ي`,
      severity: 'normal',
      amount: rec.amountYER,
    });
    return created;
  };

  const settleEmployeeCustody = (
    id: string,
    amountYER: number,
    notes?: string
  ): { ok: boolean; message: string } => {
    const target = custodyRecords.find((c) => c.id === id);
    if (!target) return { ok: false, message: 'السجل غير موجود.' };
    const remaining = Math.max(0, target.amountYER - target.settledAmountYER);
    const pay = Math.min(remaining, Math.max(0, Number(amountYER) || 0));
    if (pay <= 0) return { ok: false, message: 'أدخل مبلغ تصفية صحيح.' };

    const nextSettled = target.settledAmountYER + pay;
    const nextStatus: EmployeeCustodyRecord['status'] =
      nextSettled >= target.amountYER ? 'settled' : 'partial';

    setCustodyRecords((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, settledAmountYER: nextSettled, status: nextStatus } : c
      )
    );

    addJournalEntry({
      date: new Date().toISOString().split('T')[0],
      description: `تصفية / سداد ${target.type === 'custody' ? 'عهدة' : 'سلفة'} (${target.referenceNumber}) للموظف ${target.employeeName}`,
      lines: [
        { accountId: 'cash-main', accountName: 'الصندوق الرئيسي / تسوية فواتير', debit: pay, credit: 0, description: notes || 'تصفية عهدة' },
        { accountId: 'acc-emp-custody', accountName: `عهد وسلف — ${target.employeeName}`, debit: 0, credit: pay, description: `إقفال جزء من ${target.referenceNumber}` },
      ],
      totalDebit: pay,
      totalCredit: pay,
      isAutoPosted: true,
      sourceRef: target.referenceNumber,
    });

    addAuditLog({
      actionType: 'custody_settle',
      entityType: 'account',
      entityRef: target.referenceNumber,
      description: `تصفية مبلغ ${pay.toLocaleString('en-US')} ر.ي من عهدة (${target.employeeName})`,
      severity: 'normal',
      amount: pay,
    });
    return {
      ok: true,
      message: `تمت تصفية ${pay.toLocaleString('en-US')} ر.ي وتحديث حالة العهدة بنجاح.`,
    };
  };

  const deleteEmployeeCustody = (id: string) => {
    setCustodyRecords((prev) => prev.filter((c) => c.id !== id));
  };

  // Custom Sub-Accounts (#30)
  const addCustomSubAccount = (
    acc: Omit<CustomSubAccount, 'id' | 'createdAt'>
  ): { ok: boolean; message: string; account?: CustomSubAccount } => {
    const cleanName = acc.name.trim();
    const cleanCode = acc.code.trim();
    if (!cleanName || !cleanCode) {
      return { ok: false, message: 'يرجى إدخال رقم الحساب واسم الحساب الفرعي.' };
    }
    if (customSubAccounts.some((s) => s.code === cleanCode)) {
      return { ok: false, message: `رقم الحساب (${cleanCode}) مستخدم مسبقاً.` };
    }
    const created: CustomSubAccount = {
      ...acc,
      name: cleanName,
      code: cleanCode,
      id: `sub-acc-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setCustomSubAccounts((prev) => [created, ...prev]);
    return { ok: true, message: `تمت إضافة الحساب الفرعي (${cleanName}) إلى الشجرة.`, account: created };
  };

  const deleteCustomSubAccount = (id: string) => {
    setCustomSubAccounts((prev) => prev.filter((s) => s.id !== id));
  };

  // Archive Old Journal Entries (#38)
  const archiveOldJournalEntries = (cutoffDate: string): { archivedCount: number; message: string } => {
    const toArchive = journalEntries.filter((j) => j.date < cutoffDate);
    if (toArchive.length === 0) {
      return { archivedCount: 0, message: `لا توجد قيود يومية أقدم من ${cutoffDate} للأرشفة.` };
    }
    const kept = journalEntries.filter((j) => j.date >= cutoffDate);
    setJournalEntries(kept);
    setArchivedJournalEntries((prev) => [...toArchive, ...prev]);
    addAuditLog({
      actionType: 'journal_archive',
      entityType: 'system',
      entityRef: cutoffDate,
      description: `أرشفة ${toArchive.length} قيد يومية أقدم من ${cutoffDate} لتخفيف حجم الذاكرة`,
      severity: 'normal',
    });
    return {
      archivedCount: toArchive.length,
      message: `تمت أرشفة ${toArchive.length} قيد محاسبي بنجاح مع الاحتفاظ الكامل بالنسخة في الأرشيف.`,
    };
  };

  const restoreArchivedJournals = (): number => {
    if (archivedJournalEntries.length === 0) return 0;
    const count = archivedJournalEntries.length;
    setJournalEntries((prev) => [...prev, ...archivedJournalEntries]);
    setArchivedJournalEntries([]);
    return count;
  };

  // Combined DB Vacuum & Maintenance (#45)
  const runFullDatabaseMaintenance = async (): Promise<{ ok: boolean; message: string }> => {
    const bal = recalculateAllBalances();
    const rep = repairDatabaseIntegrity();
    const cmp = await compressDatabaseSnapshots();
    return {
      ok: true,
      message: `تم الفحص والصيانة الشاملة: مراجعة ${bal.updatedWarehouses} مستودع، إصلاح ${rep.fixedLinks} رابط، وتنظيف ${cmp.removedCount} لقطة قديمة (${cmp.freedKb} KB).`,
    };
  };

  // Direct Telegram Bot Backup Upload (#42)
  const sendBackupToTelegram = async (): Promise<{ ok: boolean; message: string }> => {
    const jsonStr = exportDatabaseJson();
    const res = await sendBackupViaTelegram({
      botToken: storeSettings.telegramBotToken || '',
      chatId: storeSettings.telegramChatId || '',
      storeName: storeSettings.storeName || 'تاجر سوفت',
      jsonPayload: jsonStr,
    });
    if (res.ok) {
      updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
    }
    return res;
  };

  const clearErrorLogs = () => {
    setErrorLogs([]);
  };

  const bulkAdjustProductPrices = (
    percent: number,
    target: 'salePrice' | 'wholesalePrice' | 'costPrice' | 'all'
  ): number => {
    const multiplier = 1 + percent / 100;
    if (multiplier <= 0 || products.length === 0) return 0;
    let count = 0;
    setProducts((prev) =>
      prev.map((p) => {
        count += 1;
        const roundVal = (n: number) => Math.max(0, Math.round(n * multiplier * 100) / 100);
        return {
          ...p,
          salePrice: target === 'salePrice' || target === 'all' ? roundVal(p.salePrice) : p.salePrice,
          wholesalePrice:
            target === 'wholesalePrice' || target === 'all' ? roundVal(p.wholesalePrice) : p.wholesalePrice,
          halfWholesalePrice:
            target === 'wholesalePrice' || target === 'all'
              ? p.halfWholesalePrice
                ? roundVal(p.halfWholesalePrice)
                : p.halfWholesalePrice
              : p.halfWholesalePrice,
          costPrice: target === 'costPrice' || target === 'all' ? roundVal(p.costPrice) : p.costPrice,
        };
      })
    );
    addAuditLog({
      actionType: 'price_change',
      entityType: 'product',
      entityRef: `${percent > 0 ? '+' : ''}${percent}%`,
      description: `تعديل جماعي جذري لأسعار الأصناف (${target}) بنسبة ${percent > 0 ? '+' : ''}${percent}% على ${count} صنف`,
      severity: 'warning',
    });
    return count;
  };

  const bulkImportProducts = (items: Array<Omit<ProductItem, 'id'>>): number => {
    if (!items.length) return 0;
    const defaultWh = storeSettings.mainWarehouseId || storeSettings.defaultWarehouseId || warehouses[0]?.id || '';
    const existingNames = new Set(products.map((p) => p.name.trim().toLowerCase()));
    const existingBarcodes = new Set(products.map((p) => p.barcode.trim()));
    const prepared: ProductItem[] = [];
    items.forEach((item, idx) => {
      if (
        storeSettings.preventDuplicateProduct &&
        (existingNames.has(item.name.trim().toLowerCase()) || existingBarcodes.has(item.barcode.trim()))
      ) {
        return;
      }
      prepared.push({
        ...item,
        id: `p-imp-${Date.now()}-${idx}`,
        warehouseId: item.warehouseId || defaultWh,
        inboundQty: item.quantity,
        outboundQty: 0,
      });
    });
    if (prepared.length > 0) {
      setProducts((prev) => [...prepared, ...prev]);
      addAuditLog({
        actionType: 'system_maintenance',
        entityType: 'product',
        entityRef: `CSV Import (${prepared.length})`,
        description: `استيراد جماعي لعدد (${prepared.length}) صنف من ملف Excel/CSV`,
        severity: 'normal',
      });
    }
    return prepared.length;
  };

  const bulkImportAccounts = (items: Array<Omit<AccountParty, 'id'>>): number => {
    if (!items.length) return 0;
    const existingNames = new Set(accounts.map((a) => a.name.trim().toLowerCase()));
    const prepared: AccountParty[] = [];
    items.forEach((item, idx) => {
      if (existingNames.has(item.name.trim().toLowerCase())) return;
      prepared.push({
        ...item,
        id: `acc-imp-${Date.now()}-${idx}`,
      });
    });
    if (prepared.length > 0) {
      setAccounts((prev) => [...prepared, ...prev]);
      addAuditLog({
        actionType: 'system_maintenance',
        entityType: 'account',
        entityRef: `CSV Import (${prepared.length})`,
        description: `استيراد جماعي لعدد (${prepared.length}) حساب عميل/مورد من ملف CSV`,
        severity: 'normal',
      });
    }
    return prepared.length;
  };

  const recalculateAllBalances = () => {
    // Recompute warehouse itemCount and totalValue from products
    let updatedWarehouses = 0;
    setWarehouses((prev) =>
      prev.map((wh) => {
        const whProds = products.filter((p) => p.warehouseId === wh.id);
        const itemCount = whProds.reduce((s, p) => s + Math.max(0, p.quantity), 0);
        const totalValue = whProds.reduce((s, p) => s + Math.max(0, p.quantity) * p.costPrice, 0);
        updatedWarehouses += 1;
        return { ...wh, itemCount, totalValue };
      })
    );

    const updatedAccounts = accounts.length;
    addAuditLog({
      actionType: 'system_maintenance',
      entityType: 'system',
      entityRef: 'Recalculate Balances',
      description: `إعادة احتساب وتطابق أرصدة المخازن (${updatedWarehouses}) ومراجعة (${updatedAccounts}) حساب`,
      severity: 'normal',
    });

    return {
      updatedAccounts,
      updatedWarehouses,
      message: `تمت مطابقة وإعادة احتساب ${updatedWarehouses} مستودع ومراجعة ${updatedAccounts} حساب بنجاح!`,
    };
  };

  const repairDatabaseIntegrity = () => {
    let fixedLinks = 0;
    const fallbackWhId = storeSettings.mainWarehouseId || warehouses[0]?.id || '';
    if (fallbackWhId) {
      const validWhIds = new Set(warehouses.map((w) => w.id));
      setProducts((prev) =>
        prev.map((p) => {
          if (!p.warehouseId || !validWhIds.has(p.warehouseId)) {
            fixedLinks += 1;
            return { ...p, warehouseId: fallbackWhId };
          }
          return p;
        })
      );
      setInvoices((prev) =>
        prev.map((inv) => {
          if (inv.warehouseId && !validWhIds.has(inv.warehouseId)) {
            fixedLinks += 1;
            const wh = warehouses.find((w) => w.id === fallbackWhId);
            return { ...inv, warehouseId: fallbackWhId, warehouseName: wh?.name || inv.warehouseName };
          }
          return inv;
        })
      );
    }

    const report = verifyForeignKeyIntegrity({
      products,
      warehouses,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      batches,
      cashDrawers,
      dailyClosures,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
    });
    setFkReport(report);
    void refreshDbStats();

    addAuditLog({
      actionType: 'system_maintenance',
      entityType: 'system',
      entityRef: 'Integrity Repair',
      description: `فحص وإصلاح الروابط العلائقية: تم معالجة ${fixedLinks} رابط`,
      severity: 'normal',
    });

    return {
      fixedLinks,
      message:
        fixedLinks > 0
          ? `تم إصلاح ${fixedLinks} رابط مفقود وتحديث حالة قاعدة البيانات.`
          : 'قاعدة البيانات سليمة ولا توجد روابط معطلة تحتاج لإصلاح.',
    };
  };

  const refreshDbStats = async (): Promise<DatabaseStorageStats> => {
    const stats = await getDatabaseStorageStats();
    setDbStats(stats);
    return stats;
  };

  const testCloudDatabaseConnection = async (): Promise<{ ok: boolean; latencyMs: number; message: string }> => {
    const start = performance.now();
    try {
      const ok = await testFirestoreConnection();
      const latencyMs = Math.round(performance.now() - start);
      if (ok) {
        return {
          ok: true,
          latencyMs,
          message: `اتصال سحابي ممتاز بقاعدة بيانات Firestore (${latencyMs}ms)`,
        };
      } else {
        return {
          ok: false,
          latencyMs,
          message: 'تعذر الاتصال بقاعدة بيانات Cloud Firestore السحابية — التطبيق يعمل في وضع عدم الاتصال المستقل.',
        };
      }
    } catch {
      const latencyMs = Math.round(performance.now() - start);
      return {
        ok: false,
        latencyMs,
        message: 'خطأ أثناء اختبار الاتصال السحابي.',
      };
    }
  };

  const restoreWorkspaceFromIndexedDB = async (): Promise<{ ok: boolean; message: string }> => {
    try {
      const idbData = await loadWorkspaceFromIndexedDB();
      if (!idbData) {
        return { ok: false, message: 'لم يتم العثور على جداول صالحة في قاعدة IndexedDB المحلية.' };
      }
      if (Array.isArray(idbData.products) && idbData.products.length > 0) setProducts(idbData.products);
      if (Array.isArray(idbData.warehouses) && idbData.warehouses.length > 0) setWarehouses(idbData.warehouses);
      if (Array.isArray(idbData.branches) && idbData.branches.length > 0) setBranches(idbData.branches);
      if (Array.isArray(idbData.companies) && idbData.companies.length > 0) setCompanies(idbData.companies);
      if (Array.isArray(idbData.invoices)) setInvoices(idbData.invoices);
      if (Array.isArray(idbData.vouchers)) setVouchers(idbData.vouchers);
      if (Array.isArray(idbData.accounts)) setAccounts(idbData.accounts);
      if (Array.isArray(idbData.transfers)) setTransfers(idbData.transfers);
      if (Array.isArray(idbData.journalEntries)) setJournalEntries(idbData.journalEntries);
      if (Array.isArray(idbData.currencies) && idbData.currencies.length > 0) setCurrencies(idbData.currencies);
      if (Array.isArray(idbData.quotes)) setQuotes(idbData.quotes);
      if (Array.isArray(idbData.supplierQuotes)) setSupplierQuotes(idbData.supplierQuotes);
      if (Array.isArray(idbData.installments)) setInstallments(idbData.installments);
      if (Array.isArray(idbData.coupons)) setCoupons(idbData.coupons);
      if (Array.isArray(idbData.batches)) setBatches(idbData.batches);
      if (Array.isArray(idbData.cashDrawers)) setCashDrawers(idbData.cashDrawers);
      if (Array.isArray(idbData.cashAccountTransfers)) setCashAccountTransfers(idbData.cashAccountTransfers);
      if (Array.isArray(idbData.openingBalances)) setOpeningBalances(idbData.openingBalances);
      if (Array.isArray(idbData.stockAdjustmentVouchers)) setStockAdjustmentVouchers(idbData.stockAdjustmentVouchers);
      if (Array.isArray(idbData.debitCreditNotes)) setDebitCreditNotes(idbData.debitCreditNotes);
      if (Array.isArray(idbData.costCenters)) setCostCenters(idbData.costCenters);
      if (Array.isArray(idbData.dailyClosures)) setDailyClosures(idbData.dailyClosures);
      if (Array.isArray(idbData.systemUsers) && idbData.systemUsers.length > 0) setSystemUsers(idbData.systemUsers);
      if (Array.isArray(idbData.fixedAssets)) setFixedAssets(idbData.fixedAssets);
      if (idbData.storeSettings) updateStoreSettings(idbData.storeSettings);

      void refreshDbStats();
      runIntegrityCheck();

      addAuditLog({
        actionType: 'system_maintenance',
        entityType: 'system',
        entityRef: 'IndexedDB Restore',
        description: 'استعادة كاملة لقاعدة البيانات من محرك IndexedDB المحلي',
        severity: 'critical',
      });

      return {
        ok: true,
        message: 'تمت استعادة كافة الجداول والبيانات من قاعدة بيانات IndexedDB المحلية بنجاح!',
      };
    } catch {
      return {
        ok: false,
        message: 'حدث خطأ أثناء قراءة قاعدة بيانات IndexedDB المحلية.',
      };
    }
  };

  const compressDatabaseSnapshots = async () => {
    const before = autoSnapshots.length;
    const kept = autoSnapshots.slice(0, 3);
    const removedCount = Math.max(0, before - kept.length);
    setAutoSnapshots(kept);

    let freedBytes = 0;
    const tempPrefixes = ['tajer_temp_', 'tajer_cache_', 'tajer_bench_'];
    for (let i = localStorage.length - 1; i >= 0; i--) {
      const k = localStorage.key(i);
      if (k && tempPrefixes.some((p) => k.startsWith(p))) {
        freedBytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
        localStorage.removeItem(k);
      }
    }

    const freedKb = (freedBytes / 1024).toFixed(1);
    return {
      removedCount,
      freedKb,
      message: `تم تنظيف الذاكرة المؤقتة وضغط نقاط الاستعادة (${removedCount} لقطة قديمة، تحرير ${freedKb} KB).`,
    };
  };

  const sendAiMessage = async (
    userText: string,
    options?: {
      image?: { data: string; mimeType: string; name?: string; size?: number };
      audio?: { data: string; mimeType: string; duration?: number };
    }
  ): Promise<{ ok: boolean; reply?: string; error?: string }> => {
    const trimmed = (userText || '').trim();
    const hasImage = Boolean(options?.image?.data);
    const hasAudio = Boolean(options?.audio?.data);

    if (!trimmed && !hasImage && !hasAudio) {
      return { ok: false, error: 'الرجاء إدخال رسالة أو إرفاق صورة أو تسجيل صوتي.' };
    }

    let displayText = trimmed;
    if (!displayText) {
      if (hasImage) displayText = '📷 [صورة مرفقة للتحليل]';
      else if (hasAudio) displayText = '🎙️ [تسجيل صوتي للتحليل]';
    }

    const userMsg: AiChatMessage = {
      id: `msg-user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      role: 'user',
      text: displayText,
      timestamp: new Date().toISOString(),
      imageAttachment: options?.image
        ? {
            url: options.image.data,
            name: options.image.name,
            size: options.image.size,
          }
        : undefined,
      audioAttachment: options?.audio
        ? {
            url: options.audio.data,
            duration: options.audio.duration,
          }
        : undefined,
    };

    const nextHistory = [...aiChatHistory, userMsg];
    setAiChatHistory(nextHistory);
    try {
      const safeHistory = nextHistory.map((m) => {
        if (m.imageAttachment && m.imageAttachment.url && m.imageAttachment.url.length > 50000) {
          return {
            ...m,
            imageAttachment: {
              ...m.imageAttachment,
              url: m.imageAttachment.url.slice(0, 100),
            },
          };
        }
        if (m.audioAttachment && m.audioAttachment.url && m.audioAttachment.url.length > 50000) {
          return {
            ...m,
            audioAttachment: {
              ...m.audioAttachment,
              url: undefined,
            },
          };
        }
        return m;
      });
      localStorage.setItem(`${STORAGE_KEY}_ai_chat_history_v1`, JSON.stringify(safeHistory));
    } catch {
      // quota safeguard
    }

    let systemContext = '';
    if (storeSettings.aiAssistantIncludeStoreContext !== false && storeSettings.aiAssistantScreenContextEnabled !== false) {
      const activeBranchObj = branches.find((b) => b.id === activeBranchId);
      const isQuickSummary = storeSettings.aiAssistantAccountingMode === 'quick_summary';
      const showExplanations = storeSettings.aiAssistantShowExplanations !== false;
      const customerMode = storeSettings.aiAssistantCustomerDataUsage || 'full_context';
      
      let customerContext = '';
      if (customerMode === 'full_context') {
        const sampleAccounts = accounts.slice(0, 10).map((a) => a.name).join('، ');
        customerContext = sampleAccounts ? `\n- عينة من أسماء الحسابات والعملاء المعتمدين: ${sampleAccounts}` : '';
      }

      systemContext = `
اسم المتجر / الشركة: ${activeCompany?.name || storeSettings.storeName || 'تاجر سوفت'}
التاجر / المستخدم النشط: ${activeSystemUser?.fullName || storeSettings.merchantName || firebaseUser?.displayName || 'مدير النظام'}
البريد الإلكتروني / الحساب: ${firebaseUser?.email || 'حساب محلي'}
الفرع النشط: ${activeBranchObj ? `${activeBranchObj.code} - ${activeBranchObj.name}` : '01 - المركز الرئيسي'}
السنة المالية النشطة: ${storeSettings.activeFiscalYear || '2026'}
العملات المعتمدة وأسعار الصرف: 
- الريال اليمني (YER - العملة الأساسية)
- الريال السعودي (SAR - سعر الصرف: ${getCurrencyRateInYER('SAR')} ريال يمني)
- الدولار الأمريكي (USD - سعر الصرف: ${getCurrencyRateInYER('USD')} ريال يمني)
إحصائيات النظام الحالية:
- إجمالي الأصناف في المخزون: ${products.length} صنف
- إجمالي المستودعات: ${warehouses.length} مستودع
- إجمالي الفواتير الصادرة: ${invoices.length} فاتورة
- إجمالي السندات المالية: ${vouchers.length} سند
- إجمالي الحسابات (عملاء وموردين): ${accounts.length} حساب${customerContext}
- إجمالي قيود اليومية: ${journalEntries.length} قيد
- الخزائن والصناديق: ${cashDrawers.length} خزينة
- حالة المزامنة السحابية: ${firebaseUser && isOnline ? 'متصل سحابياً مع Google Firestore' : 'يعمل محلياً'}
- نمط الرد المحاسبي المطلوب: ${isQuickSummary ? 'ملخص سريع ومباشر للعمليات والأرقام النهائية' : 'شرح تفصيلي مع توضيح خطوات القيود والتأثيرات المحاسبية'}
- تفضيل الشرح والتفريغ: ${showExplanations ? 'إظهار خطوات الشرح والتفريغ النصي الواضح' : 'ردود موجزة ومباشرة دون خطوات وسيطة'}
`.trim();
    }

    try {
      const chatPayload: {
        message: string;
        history: Array<{ role: 'model' | 'user'; text: string }>;
        systemContext: string;
        preferredDialect: string;
        image?: { data: string; mimeType?: string; name?: string; size?: number };
        audio?: { data: string; mimeType?: string; duration?: number };
      } = {
        message: trimmed,
        history: aiChatHistory.slice(-8).map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          text: m.text,
        })),
        systemContext,
        preferredDialect: storeSettings.aiAssistantPreferredDialect || 'auto',
      };

      if (options?.image?.data) {
        chatPayload.image = {
          data: options.image.data,
          mimeType: options.image.mimeType || 'image/jpeg',
          name: options.image.name,
          size: options.image.size,
        };
      }

      if (options?.audio?.data) {
        chatPayload.audio = {
          data: options.audio.data,
          mimeType: options.audio.mimeType || 'audio/webm',
          duration: options.audio.duration,
        };
      }

      let resp = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chatPayload),
      }).catch(() => null);

      // If /api/chat wasn't successful, try /api/ai/chat
      if (!resp || !resp.ok) {
        const fallbackResp = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(chatPayload),
        }).catch(() => null);
        if (fallbackResp && fallbackResp.ok) {
          resp = fallbackResp;
        }
      }

      let data: any = null;
      if (resp) {
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          try {
            data = await resp.json();
          } catch {
            data = null;
          }
        } else {
          const text = await resp.text();
          try {
            data = JSON.parse(text);
          } catch {
            data = null;
          }
        }
      }

      if (!resp || !resp.ok || !data || !data.ok) {
        const errMsg = data?.error || 'تعذر الاتصال بخدمة الذكاء الاصطناعي (Gemini).';
        console.warn('[TajerSoft Client AI] Server returned error, activating fallback guide:', errMsg);

        const fallbackGuide = generateSupportAssistantReply(trimmed, {
          storeName: activeCompany?.name || storeSettings.storeName || 'تاجر سوفت',
          activeCurrency: selectedCurrency,
          sarRate: getCurrencyRateInYER('SAR'),
          usdRate: getCurrencyRateInYER('USD'),
          productsCount: products.length,
          accountsCount: accounts.length,
          invoicesCount: invoices.length,
          vouchersCount: vouchers.length,
          warehouseAlertsCount: warehouseAlerts.length,
          pinEnabled: Boolean(securitySettings.pinEnabled),
        });

        const fallbackMsgText = `⚠️ تعذر استلام رد مباشر من Gemini API: ${errMsg}\n\n💡 (إليك الدليل الإرشادي الاحتياطي):\n${fallbackGuide.intro}\n\n${fallbackGuide.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}`;

        const fallbackAssistantMsg: AiChatMessage = {
          id: `msg-fallback-${Date.now()}`,
          role: 'assistant',
          text: fallbackMsgText,
          timestamp: new Date().toISOString(),
          isFallback: true,
          errorMessage: errMsg,
          suggestedActions: fallbackGuide.actions,
        };

        const updated = [...nextHistory, fallbackAssistantMsg];
        setAiChatHistory(updated);
        try {
          localStorage.setItem(`${STORAGE_KEY}_ai_chat_history_v1`, JSON.stringify(updated));
        } catch {}
        return { ok: false, error: errMsg, reply: fallbackMsgText };
      }

      const assistantMsg: AiChatMessage = {
        id: `msg-ai-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        role: 'assistant',
        text: data.reply || 'تم استلام الرد بنجاح.',
        timestamp: new Date().toISOString(),
        dialect: storeSettings.aiAssistantPreferredDialect || 'auto',
        suggestedActions: Array.isArray(data.suggestedActions) ? data.suggestedActions : [],
        draftType: data.draftType,
        followUpQuestions: Array.isArray(data.followUpQuestions) ? data.followUpQuestions : [],
        modelUsed: data.model || 'gemini-3.5-flash-lite',
        generatedMedia: data.generatedMedia,
        isFallback: false,
      };

      const finalHistory = [...nextHistory, assistantMsg];
      setAiChatHistory(finalHistory);
      try {
        localStorage.setItem(`${STORAGE_KEY}_ai_chat_history_v1`, JSON.stringify(finalHistory));
      } catch {}

      return { ok: true, reply: assistantMsg.text };
    } catch (e: unknown) {
      const errMsg = e instanceof Error ? e.message : 'حدث انقطاع في الاتصال بالخادم.';
      console.error('[TajerSoft Client AI] Network failure calling /api/ai/chat:', e);

      const fallbackGuide = generateSupportAssistantReply(trimmed, {
        storeName: activeCompany?.name || storeSettings.storeName || 'تاجر سوفت',
        activeCurrency: selectedCurrency,
        sarRate: getCurrencyRateInYER('SAR'),
        usdRate: getCurrencyRateInYER('USD'),
        productsCount: products.length,
        accountsCount: accounts.length,
        invoicesCount: invoices.length,
        vouchersCount: vouchers.length,
        warehouseAlertsCount: warehouseAlerts.length,
        pinEnabled: Boolean(securitySettings.pinEnabled),
      });

      const fallbackMsgText = `⚠️ انقطاع اتصال أو خطأ شبكة: ${errMsg}\n\n💡 (إليك الدليل الإرشادي الاحتياطي):\n${fallbackGuide.intro}\n\n${fallbackGuide.steps.map((s, idx) => `${idx + 1}. ${s}`).join('\n')}`;

      const errorMsg: AiChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        text: fallbackMsgText,
        timestamp: new Date().toISOString(),
        isFallback: true,
        errorMessage: errMsg,
        suggestedActions: fallbackGuide.actions,
      };

      const updated = [...nextHistory, errorMsg];
      setAiChatHistory(updated);
      try {
        localStorage.setItem(`${STORAGE_KEY}_ai_chat_history_v1`, JSON.stringify(updated));
      } catch {}
      return { ok: false, error: errMsg, reply: fallbackMsgText };
    }
  };

  const clearAiChatHistory = () => {
    setAiChatHistory([]);
    try {
      localStorage.removeItem(`${STORAGE_KEY}_ai_chat_history_v1`);
    } catch {}
  };

  const exportAiChatHistory = () => {
    if (aiChatHistory.length === 0) return;
    const shareMode = storeSettings.aiAssistantShareMode || 'summary_links';

    if (shareMode === 'direct_copy') {
      const copyText = aiChatHistory
        .map((m) => `${m.role === 'user' ? 'التاجر' : 'مساعد تاجر سوفت'}: ${m.text}`)
        .join('\n\n');
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        navigator.clipboard.writeText(copyText).catch(() => {});
      }
      setNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          title: 'تم النسخ إلى الحافظة',
          message: 'تم نسخ محادثة المساعد إلى الحافظة بنجاح.',
          type: 'info',
          timestamp: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);
      return;
    }

    const lines = [
      `=== سجل محادثات مساعد تاجر سوفت الذكي ===`,
      `تاريخ التصدير: ${new Date().toLocaleString('ar-YE')}`,
      `الشركة: ${activeCompany?.name || storeSettings.storeName}`,
      `---------------------------------------------`,
      ...aiChatHistory.map(
        (m) =>
          `[${new Date(m.timestamp).toLocaleTimeString('ar-YE')}] ${
            m.role === 'user' ? 'التاجر' : 'مساعد تاجر سوفت'
          }:\n${m.text}\n`
      ),
    ];
    const content = lines.join('\n');
    triggerSafeFileDownload(
      content,
      `tajer-soft-ai-chat-${new Date().toISOString().split('T')[0]}.txt`,
      'text/plain;charset=utf-8'
    );
  };

  const resetToDefaults = () => {
    setProducts(initialProducts);
    setWarehouses(initialWarehouses);
    setBranches(defaultBranchesSeed());
    setActiveBranchId('branch-1');
    setInvoices(initialInvoices);
    setVouchers(initialVouchers);
    setAccounts(initialAccounts);
    setJournalEntries(initialJournalEntries);
    setCurrencies(initialCurrencies);
    setNotifications(initialNotifications);
    setQuotes(initialQuotes);
    setSupplierQuotes(initialSupplierQuotes);
    setInstallments(initialInstallments);
    setCoupons(initialCoupons);
    setBatches(initialBatches);
    setCashDrawers(initialCashDrawers);
    setDailyClosures(initialDailyClosures);
    setAuditLogs(initialAuditLogs);
    setRolePermissions(initialRolePermissions);
    setSystemUsers([]);
    setTransfers([]);
    setArchivedProducts([]);
    setArchivedAccounts([]);
    setInvoiceDrafts([]);
    setErrorLogs([]);
    setEditingInvoice(null);
    setEditingVoucher(null);
    setNegativeStockWarning(null);
    setSelectedWarehouseId(null);
    setWarehouseVarianceAlerts([]);
    setWarehouseAlertsReadKeys([]);
    setWarehouseAlertsDismissedKeys([]);
    setLastWarehouseScanAt(null);
    setOperatingExpenses([]);
    setEmployees([]);
    setProductBundles([]);
    setFxConversions([]);
    setFixedAssets([]);
    setServiceTickets([]);
    setCommercialTasks([]);
    setSeasonalPromotions([]);
    setWholesaleOrders([]);
    setGiftCards([]);
    setRecurringContracts([]);
    setSupplierPriceEntries([]);
    setNetworkDevices([]);
    setLanConfig((prev) => ({
      ...prev,
      enabled: false,
      lastLanSyncAt: undefined,
    }));
    localStorage.removeItem('tajer_accounts_ledger_v2');
  };

  const factoryResetAll = () => {
    resetToDefaults();
    setStoreSettings(defaultStoreSettings);
    setSecuritySettings(defaultSecuritySettings);
    localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(defaultStoreSettings));
    localStorage.setItem(`${STORAGE_KEY}_security_settings`, JSON.stringify(defaultSecuritySettings));
    setIsAppLocked(false);
    setSelectedCurrency('YER');
  };

  const loadDemoData = () => {
    setProducts(demoProducts);
    setWarehouses(demoWarehouses);
    setInvoices(demoInvoices);
    setVouchers(demoVouchers);
    setAccounts(demoAccounts);
    setJournalEntries(demoJournalEntries);
    setCurrencies(initialCurrencies);
    setNotifications(demoNotifications);
    setQuotes(demoQuotes);
    setSupplierQuotes(demoSupplierQuotes);
    setInstallments(demoInstallments);
    setCoupons(demoCoupons);
    setBatches(demoBatches);
    setCashDrawers(demoCashDrawers);
    setDailyClosures(demoDailyClosures);
    setAuditLogs(demoAuditLogs);
    setRolePermissions(initialRolePermissions);
    setTransfers([]);
    setEditingInvoice(null);
    setEditingVoucher(null);
  };

  // Multi-Company Profiles Management & Complete Data Isolation
  const switchCompanyProfile = async (
    targetCompanyId: string
  ): Promise<{ ok: boolean; message: string }> => {
    const targetCompany = companies.find((c) => c.id === targetCompanyId);
    if (!targetCompany) {
      return { ok: false, message: 'الشركة المطلوبة غير موجودة.' };
    }
    if (targetCompany.id === activeCompanyId) {
      return { ok: true, message: `الشركة (${targetCompany.name}) نشطة بالفعل.` };
    }

    // 1. Flush current company workspace snapshot safely
    try {
      const currentSnapshot = {
        companyId: activeCompanyId,
        savedAt: new Date().toISOString(),
        storeSettings,
        products,
        warehouses,
        branches,
        activeBranchId,
        invoices,
        vouchers,
        accounts,
        transfers,
        journalEntries,
        currencies,
        quotes,
        supplierQuotes,
        installments,
        coupons,
        batches,
        cashDrawers,
        cashAccountTransfers,
        dailyClosures,
        auditLogs,
        openingBalances,
        stockAdjustmentVouchers,
        debitCreditNotes,
        costCenters,
        systemUsers,
      };
      localStorage.setItem(
        `tajer_company_ws_${activeCompanyId}`,
        JSON.stringify(currentSnapshot)
      );
    } catch {
      // ignore storage quota errors
    }

    isApplyingRemoteSyncRef.current = true;
    try {
      let loadedSnap: Record<string, unknown> | null = null;
      try {
        const rawLocal = localStorage.getItem(`tajer_company_ws_${targetCompany.id}`);
        if (rawLocal) loadedSnap = JSON.parse(rawLocal) as Record<string, unknown>;
      } catch {
        loadedSnap = null;
      }

      if (!loadedSnap && isCloudAuthTrusted(firebaseUser) && firebaseUser && isOnline) {
        const remote = await fetchWorkspaceSnapshotFromCloud(firebaseUser.uid, targetCompany.id);
        if (remote && remote.snapshot) {
          loadedSnap = remote.snapshot;
        }
      }

      if (loadedSnap) {
        setProducts(Array.isArray(loadedSnap.products) ? (loadedSnap.products as ProductItem[]) : []);
        setWarehouses(Array.isArray(loadedSnap.warehouses) ? (loadedSnap.warehouses as Warehouse[]) : []);
        setBranches(
          Array.isArray(loadedSnap.branches) && loadedSnap.branches.length > 0
            ? (loadedSnap.branches as BranchRecord[])
            : defaultBranchesSeed()
        );
        setActiveBranchId(
          typeof loadedSnap.activeBranchId === 'string' && loadedSnap.activeBranchId
            ? loadedSnap.activeBranchId
            : 'branch-1'
        );
        setInvoices(Array.isArray(loadedSnap.invoices) ? (loadedSnap.invoices as Invoice[]) : []);
        setVouchers(Array.isArray(loadedSnap.vouchers) ? (loadedSnap.vouchers as Voucher[]) : []);
        setAccounts(Array.isArray(loadedSnap.accounts) ? (loadedSnap.accounts as AccountParty[]) : []);
        setTransfers(Array.isArray(loadedSnap.transfers) ? (loadedSnap.transfers as StockTransfer[]) : []);
        setJournalEntries(Array.isArray(loadedSnap.journalEntries) ? (loadedSnap.journalEntries as JournalEntry[]) : []);
        setCurrencies(
          Array.isArray(loadedSnap.currencies) && loadedSnap.currencies.length > 0
            ? (loadedSnap.currencies as Currency[])
            : initialCurrencies
        );
        setQuotes(Array.isArray(loadedSnap.quotes) ? (loadedSnap.quotes as CommercialQuote[]) : []);
        setSupplierQuotes(Array.isArray(loadedSnap.supplierQuotes) ? (loadedSnap.supplierQuotes as SupplierQuote[]) : []);
        setInstallments(Array.isArray(loadedSnap.installments) ? (loadedSnap.installments as InstallmentRecord[]) : []);
        setCoupons(Array.isArray(loadedSnap.coupons) ? (loadedSnap.coupons as PromoCoupon[]) : []);
        setBatches(Array.isArray(loadedSnap.batches) ? (loadedSnap.batches as ProductBatchInfo[]) : []);
        setCashDrawers(Array.isArray(loadedSnap.cashDrawers) ? (loadedSnap.cashDrawers as CashDrawer[]) : []);
        setCashAccountTransfers(
          Array.isArray(loadedSnap.cashAccountTransfers)
            ? (loadedSnap.cashAccountTransfers as CashAccountTransferRecord[])
            : []
        );
        setDailyClosures(Array.isArray(loadedSnap.dailyClosures) ? (loadedSnap.dailyClosures as DailyClosureRecord[]) : []);
        setAuditLogs(Array.isArray(loadedSnap.auditLogs) ? (loadedSnap.auditLogs as AuditLogEntry[]) : []);
        setOpeningBalances(Array.isArray(loadedSnap.openingBalances) ? (loadedSnap.openingBalances as OpeningBalanceRecord[]) : []);
        setStockAdjustmentVouchers(
          Array.isArray(loadedSnap.stockAdjustmentVouchers)
            ? (loadedSnap.stockAdjustmentVouchers as StockAdjustmentVoucher[])
            : []
        );
        setDebitCreditNotes(
          Array.isArray(loadedSnap.debitCreditNotes)
            ? (loadedSnap.debitCreditNotes as DebitCreditNoteRecord[])
            : []
        );
        setCostCenters(Array.isArray(loadedSnap.costCenters) ? (loadedSnap.costCenters as CostCenterRecord[]) : []);
        setSystemUsers(Array.isArray(loadedSnap.systemUsers) ? (loadedSnap.systemUsers as SystemUserAccount[]) : []);
        const nextSettings: StoreSettings = {
          ...defaultStoreSettings,
          ...((loadedSnap.storeSettings && typeof loadedSnap.storeSettings === 'object'
            ? loadedSnap.storeSettings
            : {}) as Partial<StoreSettings>),
          storeName: targetCompany.name,
          phone: targetCompany.phone ?? '',
          address: targetCompany.address ?? '',
          vatNumber: targetCompany.vatNumber ?? '',
          crNumber: targetCompany.commercialRegister ?? '',
          logoUrl: targetCompany.logoUrl ?? '',
          defaultCurrency: targetCompany.defaultCurrency || 'YER',
        };
        setStoreSettings(nextSettings);
        localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(nextSettings));
      } else {
        // Fresh isolated workspace for this new company profile
        const nowIso = new Date().toISOString();
        const seededWarehouse: Warehouse = {
          id: `wh-${targetCompany.id}-1`,
          name: 'المخزن الرئيسي',
          location: targetCompany.address || 'الفرع الرئيسي',
          isReadyGoods: true,
          itemCount: 0,
          totalValue: 0,
          branchId: 'branch-1',
        };
        const seededDrawer: CashDrawer = {
          id: `drw-${targetCompany.id}-1`,
          name: 'الصندوق الرئيسي',
          location: targetCompany.name,
          currencySymbol:
            targetCompany.defaultCurrency === 'SAR'
              ? 'ر.س'
              : targetCompany.defaultCurrency === 'USD'
              ? '$'
              : 'ر.ي',
          openingBalance: 0,
          currentBalance: 0,
          assignedRole: 'cashier',
          status: 'open',
          branchId: 'branch-1',
        };
        const seededBranches = defaultBranchesSeed().map((b, idx) =>
          idx === 0
            ? {
                ...b,
                defaultWarehouseId: seededWarehouse.id,
                defaultCashDrawerId: seededDrawer.id,
                updatedAt: nowIso,
              }
            : b
        );
        setProducts([]);
        setWarehouses([seededWarehouse]);
        setBranches(seededBranches);
        setActiveBranchId('branch-1');
        setInvoices([]);
        setVouchers([]);
        setAccounts([]);
        setTransfers([]);
        setJournalEntries([]);
        setCurrencies(initialCurrencies);
        setQuotes([]);
        setSupplierQuotes([]);
        setInstallments([]);
        setCoupons([]);
        setBatches([]);
        setCashDrawers([seededDrawer]);
        setCashAccountTransfers([]);
        setDailyClosures([]);
        setAuditLogs([]);
        setOpeningBalances([]);
        setStockAdjustmentVouchers([]);
        setDebitCreditNotes([]);
        setCostCenters([]);
        setSystemUsers([]);
        const cleanSettings: StoreSettings = {
          ...defaultStoreSettings,
          storeName: targetCompany.name,
          phone: targetCompany.phone || '',
          address: targetCompany.address || '',
          vatNumber: targetCompany.vatNumber || '',
          crNumber: targetCompany.commercialRegister || '',
          logoUrl: targetCompany.logoUrl || '',
          defaultCurrency: targetCompany.defaultCurrency || 'YER',
        };
        setStoreSettings(cleanSettings);
        localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(cleanSettings));
      }

      setActiveCompanyId(targetCompany.id);
      setSelectedCurrency(targetCompany.defaultCurrency || 'YER');
      setEditingInvoice(null);
      setEditingVoucher(null);
      setNegativeStockWarning(null);
      setPendingCloudSync(false);
      setCloudBackupInfo(null);

      const uid = firebaseUser?.uid;
      const rev = uid ? readCloudRevisionMap()[getCompanyRevisionKey(uid, targetCompany.id)] ?? 0 : 0;
      setLastCloudRevision(rev);

      if (uid && isOnline) {
        fetchManualCloudBackup(uid, false, targetCompany.id)
          .then((res) => {
            if (res.ok && res.data) setCloudBackupInfo(res.data);
          })
          .catch(() => {});
      }

      return {
        ok: true,
        message: `تم التحويل إلى شركة "${targetCompany.name}" بقاعدة بيانات معزولة بالكامل.`,
      };
    } finally {
      setTimeout(() => {
        isApplyingRemoteSyncRef.current = false;
      }, 350);
    }
  };

  const createCompanyProfile = async (
    data: Omit<CompanyProfile, 'id' | 'createdAt' | 'updatedAt' | 'userId'> & {
      switchImmediately?: boolean;
    }
  ): Promise<{ ok: boolean; company?: CompanyProfile; message: string }> => {
    const cleanName = (data.name || '').trim();
    if (!cleanName) {
      return { ok: false, message: 'يرجى إدخال اسم الشركة أو النشاط التجاري.' };
    }
    const nowIso = new Date().toISOString();
    const created: CompanyProfile = {
      id: `comp-${Date.now().toString(36)}`,
      name: cleanName,
      activityType: (data.activityType || '').trim() || 'تجارة عامة',
      defaultCurrency: data.defaultCurrency || 'YER',
      vatNumber: (data.vatNumber || '').trim(),
      commercialRegister: (data.commercialRegister || '').trim(),
      phone: (data.phone || '').trim(),
      address: (data.address || '').trim(),
      logoUrl: data.logoUrl || '',
      userId: firebaseUser?.uid || 'local',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const nextCompanies = [...companies, created];
    setCompanies(nextCompanies);

    if (data.switchImmediately !== false) {
      // Save current company before initializing new clean workspace
      try {
        localStorage.setItem(
          `tajer_company_ws_${activeCompanyId}`,
          JSON.stringify({
            companyId: activeCompanyId,
            savedAt: nowIso,
            storeSettings,
            products,
            warehouses,
            branches,
            activeBranchId,
            invoices,
            vouchers,
            accounts,
            transfers,
            journalEntries,
            currencies,
            quotes,
            supplierQuotes,
            installments,
            coupons,
            batches,
            cashDrawers,
            cashAccountTransfers,
            dailyClosures,
            auditLogs,
            openingBalances,
            stockAdjustmentVouchers,
            debitCreditNotes,
            costCenters,
            systemUsers,
          })
        );
      } catch {
        // ignore
      }

      isApplyingRemoteSyncRef.current = true;
      try {
        const seededWarehouse: Warehouse = {
          id: `wh-${created.id}-1`,
          name: 'المخزن الرئيسي',
          location: created.address || 'الفرع الرئيسي',
          isReadyGoods: true,
          itemCount: 0,
          totalValue: 0,
          branchId: 'branch-1',
        };
        const seededDrawer: CashDrawer = {
          id: `drw-${created.id}-1`,
          name: 'الصندوق الرئيسي',
          location: created.name,
          currencySymbol:
            created.defaultCurrency === 'SAR'
              ? 'ر.س'
              : created.defaultCurrency === 'USD'
              ? '$'
              : 'ر.ي',
          openingBalance: 0,
          currentBalance: 0,
          assignedRole: 'cashier',
          status: 'open',
          branchId: 'branch-1',
        };
        setProducts([]);
        setWarehouses([seededWarehouse]);
        setBranches(
          defaultBranchesSeed().map((b, idx) =>
            idx === 0
              ? {
                  ...b,
                  defaultWarehouseId: seededWarehouse.id,
                  defaultCashDrawerId: seededDrawer.id,
                  updatedAt: nowIso,
                }
              : b
          )
        );
        setActiveBranchId('branch-1');
        setInvoices([]);
        setVouchers([]);
        setAccounts([]);
        setTransfers([]);
        setJournalEntries([]);
        setCurrencies(initialCurrencies);
        setQuotes([]);
        setSupplierQuotes([]);
        setInstallments([]);
        setCoupons([]);
        setBatches([]);
        setCashDrawers([seededDrawer]);
        setCashAccountTransfers([]);
        setDailyClosures([]);
        setAuditLogs([]);
        setOpeningBalances([]);
        setStockAdjustmentVouchers([]);
        setDebitCreditNotes([]);
        setCostCenters([]);
        setSystemUsers([]);
        const cleanSettings: StoreSettings = {
          ...defaultStoreSettings,
          storeName: created.name,
          phone: created.phone || '',
          address: created.address || '',
          vatNumber: created.vatNumber || '',
          crNumber: created.commercialRegister || '',
          logoUrl: created.logoUrl || '',
          defaultCurrency: created.defaultCurrency || 'YER',
        };
        setStoreSettings(cleanSettings);
        localStorage.setItem(`${STORAGE_KEY}_store_settings`, JSON.stringify(cleanSettings));
        setActiveCompanyId(created.id);
        setSelectedCurrency(created.defaultCurrency || 'YER');
        setLastCloudRevision(0);
        setCloudBackupInfo(null);
      } finally {
        setTimeout(() => {
          isApplyingRemoteSyncRef.current = false;
        }, 350);
      }
    }

    return {
      ok: true,
      company: created,
      message: `تم إنشاء ملف الشركة "${created.name}" بنجاح.`,
    };
  };

  const updateCompanyProfile = (updated: CompanyProfile) => {
    const nextComp: CompanyProfile = { ...updated, updatedAt: new Date().toISOString() };
    setCompanies((prev) => prev.map((c) => (c.id === nextComp.id ? nextComp : c)));
    if (nextComp.id === activeCompanyId) {
      updateStoreSettings({
        storeName: nextComp.name,
        phone: nextComp.phone ?? storeSettings.phone,
        address: nextComp.address ?? storeSettings.address,
        vatNumber: nextComp.vatNumber ?? storeSettings.vatNumber,
        crNumber: nextComp.commercialRegister ?? storeSettings.crNumber,
        defaultCurrency: nextComp.defaultCurrency,
        logoUrl: nextComp.logoUrl ?? storeSettings.logoUrl,
      });
    }
  };

  const deleteCompanyProfile = (companyId: string): { ok: boolean; message: string } => {
    if (companies.length <= 1) {
      return { ok: false, message: 'لا يمكن حذف الشركة الوحيدة في النظام.' };
    }
    if (companyId === activeCompanyId) {
      return { ok: false, message: 'يرجى التبديل إلى شركة أخرى قبل حذف الشركة النشطة حالياً.' };
    }
    const target = companies.find((c) => c.id === companyId);
    setCompanies((prev) => prev.filter((c) => c.id !== companyId));
    try {
      localStorage.removeItem(`tajer_company_ws_${companyId}`);
    } catch {
      // ignore
    }
    return {
      ok: true,
      message: `تم حذف ملف الشركة (${target?.name || companyId}) بنجاح.`,
    };
  };

  // === تنفيذ دوال الأدوات الـ 50 الجديدة المربوطة بجذور النظام ===

  // #2: حجز البضاعة المؤقت
  const addStockReservation = (
    resData: Omit<StockReservation, 'id' | 'reservationNumber' | 'createdAt' | 'expiresAt' | 'status'>
  ): StockReservation => {
    const now = new Date();
    const exp = new Date(now.getTime() + Math.max(1, resData.holdHours) * 3600 * 1000);
    const created: StockReservation = {
      ...resData,
      id: `res-${Date.now()}`,
      reservationNumber: `RSV-${String(stockReservations.length + 101).padStart(4, '0')}`,
      createdAt: now.toISOString(),
      expiresAt: exp.toISOString(),
      status: 'active',
    };
    setStockReservations((prev) => [created, ...prev]);
    addAuditLog({
      actionType: 'stock_adjustment',
      entityType: 'product',
      entityRef: created.reservationNumber,
      description: `حجز بضاعة مؤقت (${created.reservationNumber}) للعميل ${created.customerName} لمدة ${created.holdHours} ساعة`,
      severity: 'normal',
      amount: created.totalAmount,
    });
    return created;
  };

  const cancelStockReservation = (id: string) => {
    setStockReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'cancelled' } : r))
    );
  };

  const convertReservationToSale = (reservationId: string) => {
    const target = stockReservations.find((r) => r.id === reservationId);
    if (!target) return;
    setResumingReservation(target);
    setStockReservations((prev) =>
      prev.map((r) => (r.id === reservationId ? { ...r, status: 'converted' } : r))
    );
    setActiveTab('sales');
    setSalesSubView('new');
  };

  const getReservedQtyForProduct = (productId: string): number => {
    const nowMs = Date.now();
    return stockReservations
      .filter((r) => r.status === 'active' && Date.parse(r.expiresAt) > nowMs)
      .reduce((sum, r) => {
        const line = r.items.find((it) => it.productId === productId);
        if (!line) return sum;
        return sum + (line.baseQuantity ?? line.quantity * Math.max(1, line.unitFactor ?? 1));
      }, 0);
  };

  // #4: حالة توصيل المندوب
  const updateInvoiceDeliveryStatus = (
    invoiceId: string,
    status: NonNullable<Invoice['deliveryStatus']>
  ) => {
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === invoiceId ? { ...inv, deliveryStatus: status } : inv))
    );
  };

  // #10: سلة محذوفات الفواتير (استعادة أو حذف نهائي)
  const restoreDeletedInvoice = (deletedRecordId: string): { ok: boolean; message: string } => {
    const rec = deletedInvoices.find((d) => d.id === deletedRecordId);
    if (!rec) return { ok: false, message: 'السجل المطلوب غير موجود في سلة المحذوفات.' };
    const { invoice: _orig } = rec;
    const { id: _oldId, ...rest } = _orig;
    addInvoice(rest);
    setDeletedInvoices((prev) => prev.filter((d) => d.id !== deletedRecordId));
    addAuditLog({
      actionType: 'invoice_restore',
      entityType: 'invoice',
      entityRef: _orig.invoiceNumber,
      description: `استعادة الفاتورة المحذوفة (${_orig.invoiceNumber}) لصالح ${_orig.partyName} من سلة المحذوفات`,
      severity: 'warning',
      amount: _orig.baseNetAmount || _orig.totalAmount,
    });
    return { ok: true, message: `تمت استعادة الفاتورة (${_orig.invoiceNumber}) وتحديث المخزن والحساب بنجاح.` };
  };

  const permanentlyDeleteInvoice = (deletedRecordId: string) => {
    setDeletedInvoices((prev) => prev.filter((d) => d.id !== deletedRecordId));
  };

  // #9: دمج فواتير متعددة لنفس العميل
  const mergeCustomerInvoices = (
    invoiceIds: string[]
  ): { ok: boolean; message: string; mergedInvoice?: Invoice } => {
    if (invoiceIds.length < 2) {
      return { ok: false, message: 'يرجى تحديد فاتورتين على الأقل للدمج.' };
    }
    const targets = invoices.filter((i) => invoiceIds.includes(i.id) && i.type === 'sale' && !i.isReturn);
    if (targets.length < 2) {
      return { ok: false, message: 'يدعم الدمج فواتير المبيعات العادية فقط (فاتورتين فأكثر).' };
    }
    const baseParty = targets[0].partyName;
    if (targets.some((t) => t.partyName !== baseParty)) {
      return { ok: false, message: 'يجب أن تكون جميع الفواتير المختارة لنفس العميل.' };
    }
    const baseCurr = targets[0].currencyCode || 'YER';
    if (targets.some((t) => (t.currencyCode || 'YER') !== baseCurr)) {
      return { ok: false, message: 'يجب توحيد عملة الفواتير المراد دمجها.' };
    }

    const mergedItemsMap = new Map<string, typeof targets[0]['items'][0]>();
    targets.forEach((inv) => {
      inv.items.forEach((it) => {
        const key = `${it.productId}::${it.unit || ''}::${it.unitPrice}`;
        const existing = mergedItemsMap.get(key);
        if (existing) {
          mergedItemsMap.set(key, {
            ...existing,
            quantity: existing.quantity + it.quantity,
            baseQuantity: (existing.baseQuantity ?? existing.quantity) + (it.baseQuantity ?? it.quantity),
            discount: (existing.discount || 0) + (it.discount || 0),
            subtotal: existing.subtotal + it.subtotal,
          });
        } else {
          mergedItemsMap.set(key, { ...it });
        }
      });
    });

    const sumSubtotal = targets.reduce((s, t) => s + t.subtotal, 0);
    const sumTax = targets.reduce((s, t) => s + t.taxAmount, 0);
    const sumDiscount = targets.reduce((s, t) => s + t.discountAmount, 0);
    const sumOtherFees = targets.reduce((s, t) => s + (t.otherFees || 0), 0);
    const sumNet = targets.reduce((s, t) => s + (t.netAmount ?? t.totalAmount), 0);
    const sumPaid = targets.reduce((s, t) => s + (t.paidAmount ?? 0), 0);
    const sumRemaining = targets.reduce((s, t) => s + (t.remainingAmount ?? 0), 0);
    const sumBaseNet = targets.reduce((s, t) => s + (t.baseNetAmount ?? t.totalAmount), 0);
    const mergedNumbers = targets.map((t) => t.invoiceNumber).join(' + ');

    const mergedInvoice: Invoice = {
      ...targets[0],
      id: `inv-mrg-${Date.now()}`,
      invoiceNumber: `MRG-${String(invoices.length + 1).padStart(3, '0')}`,
      date: new Date().toISOString().split('T')[0],
      items: Array.from(mergedItemsMap.values()),
      subtotal: sumSubtotal,
      taxAmount: sumTax,
      discountAmount: sumDiscount,
      otherFees: sumOtherFees,
      netAmount: sumNet,
      totalAmount: sumNet,
      paidAmount: sumPaid,
      remainingAmount: sumRemaining,
      baseNetAmount: sumBaseNet,
      status: sumRemaining <= 0 ? 'paid' : sumPaid > 0 ? 'partial' : 'pending',
      notes: `فاتورة مدمجة من الفواتير: ${mergedNumbers}`,
    };

    const removeSet = new Set(targets.map((t) => t.id));
    setInvoices((prev) => [mergedInvoice, ...prev.filter((i) => !removeSet.has(i.id))]);
    addAuditLog({
      actionType: 'invoice_merge',
      entityType: 'invoice',
      entityRef: mergedInvoice.invoiceNumber,
      description: `دمج ${targets.length} فواتير للعميل (${baseParty}): ${mergedNumbers} في فاتورة موحدة ${mergedInvoice.invoiceNumber}`,
      severity: 'warning',
      amount: sumBaseNet,
    });
    return {
      ok: true,
      message: `تم دمج ${targets.length} فواتير في فاتورة موحدة (${mergedInvoice.invoiceNumber}) بنجاح بدون تكرار الأرصدة!`,
      mergedInvoice,
    };
  };

  // #14: أوامر الشراء الرسمية
  const addPurchaseOrder = (poData: Omit<PurchaseOrder, 'id' | 'poNumber'>): PurchaseOrder => {
    const po: PurchaseOrder = {
      ...poData,
      id: `po-${Date.now()}`,
      poNumber: `PO-2026-${String(purchaseOrders.length + 101).padStart(4, '0')}`,
    };
    setPurchaseOrders((prev) => [po, ...prev]);
    return po;
  };

  const updatePurchaseOrderStatus = (id: string, status: PurchaseOrder['status']) => {
    setPurchaseOrders((prev) => prev.map((po) => (po.id === id ? { ...po, status } : po)));
  };

  const convertPOToPurchaseInvoice = (poId: string) => {
    const po = purchaseOrders.find((p) => p.id === poId);
    if (!po) return;
    setDraftPurchaseFromPO(po);
    setActiveTab('purchases');
    setPurchaseSubView('new');
  };

  // #13: تقييم أداء الموردين
  const addSupplierEvaluation = (
    ev: Omit<SupplierEvaluation, 'id' | 'evaluatedAt' | 'overallScore'>
  ): SupplierEvaluation => {
    const overallScore = Math.round(((ev.onTimeScore + ev.qualityScore + ev.priceScore) / 3) * 10) / 10;
    const created: SupplierEvaluation = {
      ...ev,
      id: `sev-${Date.now()}`,
      evaluatedAt: new Date().toISOString().split('T')[0],
      overallScore,
    };
    setSupplierEvaluations((prev) => [created, ...prev]);
    return created;
  };

  const deleteSupplierEvaluation = (id: string) => {
    setSupplierEvaluations((prev) => prev.filter((e) => e.id !== id));
  };

  // #20: عقود التوريد السنوية
  const addSupplierContract = (
    c: Omit<SupplierContract, 'id' | 'contractNumber' | 'status'>
  ): SupplierContract => {
    const created: SupplierContract = {
      ...c,
      id: `sc-${Date.now()}`,
      contractNumber: `CNT-2026-${String(supplierContracts.length + 11).padStart(3, '0')}`,
      status: 'active',
    };
    setSupplierContracts((prev) => [created, ...prev]);
    return created;
  };

  const renewSupplierContract = (id: string) => {
    setSupplierContracts((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const end = new Date(c.endDate || Date.now());
        end.setFullYear(end.getFullYear() + 1);
        return { ...c, endDate: end.toISOString().split('T')[0], status: 'renewed' };
      })
    );
  };

  const deleteSupplierContract = (id: string) => {
    setSupplierContracts((prev) => prev.filter((c) => c.id !== id));
  };

  // #18: بضاعة الأمانة (Consignment)
  const addConsignmentRecord = (
    c: Omit<ConsignmentRecord, 'id' | 'consignmentNumber' | 'qtySold' | 'settledAmount' | 'status'>
  ): ConsignmentRecord => {
    const created: ConsignmentRecord = {
      ...c,
      id: `con-${Date.now()}`,
      consignmentNumber: `CSG-${String(consignmentRecords.length + 101).padStart(4, '0')}`,
      qtySold: 0,
      settledAmount: 0,
      status: 'active',
    };
    setConsignmentRecords((prev) => [created, ...prev]);
    setProducts((prev) =>
      prev.map((p) =>
        p.id === c.productId
          ? { ...p, quantity: p.quantity + c.qtyReceived, inboundQty: (p.inboundQty ?? p.quantity) + c.qtyReceived }
          : p
      )
    );
    return created;
  };

  const settleConsignmentAmount = (id: string, amountYER: number): { ok: boolean; message: string } => {
    const target = consignmentRecords.find((c) => c.id === id);
    if (!target) return { ok: false, message: 'السجل غير موجود.' };
    const dueTotal = target.qtySold * target.agreedUnitCost;
    const rem = Math.max(0, dueTotal - target.settledAmount);
    const pay = Math.min(rem > 0 ? rem : amountYER, Math.max(0, amountYER));
    if (pay <= 0) return { ok: false, message: 'أدخل مبلغ تصفية صحيح.' };
    const nextSettled = target.settledAmount + pay;
    const isFullyDone = target.qtySold >= target.qtyReceived && nextSettled >= dueTotal;
    setConsignmentRecords((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, settledAmount: nextSettled, status: isFullyDone ? 'settled' : 'active' } : c
      )
    );
    addJournalEntry({
      date: new Date().toISOString().split('T')[0],
      description: `تصفية بضاعة أمانة (${target.consignmentNumber}) للمورد ${target.supplierName}`,
      lines: [
        { accountId: 'acc-party', accountName: target.supplierName, debit: pay, credit: 0, description: `سداد مبيعات أمانة (${target.productName})` },
        { accountId: 'cash-main', accountName: 'الصندوق الرئيسي', debit: 0, credit: pay, description: `صرف نقدي (${target.consignmentNumber})` },
      ],
      totalDebit: pay,
      totalCredit: pay,
      isAutoPosted: true,
      sourceRef: target.consignmentNumber,
    });
    return { ok: true, message: `تمت تصفية ${pay.toLocaleString('en-US')} ر.ي للمورد (${target.supplierName}).` };
  };

  const deleteConsignmentRecord = (id: string) => {
    setConsignmentRecords((prev) => prev.filter((c) => c.id !== id));
  };

  // #24: سجل السيريال / الشاصيه / IMEI
  const addProductSerials = (
    productId: string,
    serials: string[]
  ): { added: number; message: string } => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return { added: 0, message: 'الصنف غير موجود.' };
    const existingSet = new Set(serialRecords.map((s) => s.serialNumber.trim().toUpperCase()));
    const today = new Date().toISOString().split('T')[0];
    const toAdd: ProductSerialRecord[] = [];
    serials.forEach((raw, idx) => {
      const clean = raw.trim();
      if (!clean || existingSet.has(clean.toUpperCase())) return;
      existingSet.add(clean.toUpperCase());
      toAdd.push({
        id: `ser-${Date.now()}-${idx}`,
        productId: prod.id,
        productName: prod.name,
        serialNumber: clean,
        status: 'available',
        addedAt: today,
      });
    });
    if (toAdd.length > 0) {
      setSerialRecords((prev) => [...toAdd, ...prev]);
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, serialTrackingEnabled: true } : p))
      );
    }
    return {
      added: toAdd.length,
      message:
        toAdd.length > 0
          ? `تم تسجيل ${toAdd.length} رقم سيريال للصنف (${prod.name}).`
          : 'لم يتم إضافة أرقام جديدة (قد تكون مكررة أو فارغة).',
    };
  };

  const updateSerialStatus = (
    serialId: string,
    status: ProductSerialRecord['status'],
    invoiceNumber?: string
  ) => {
    setSerialRecords((prev) =>
      prev.map((s) => (s.id === serialId ? { ...s, status, invoiceNumber: invoiceNumber || s.invoiceNumber } : s))
    );
  };

  const deleteProductSerial = (serialId: string) => {
    setSerialRecords((prev) => prev.filter((s) => s.id !== serialId));
  };

  // #23: شطب البضاعة التالفة ومنتهية الصلاحية
  const writeOffDamagedStock = (params: {
    productId: string;
    quantity: number;
    reason: string;
  }): { ok: boolean; message: string } => {
    const prod = products.find((p) => p.id === params.productId);
    if (!prod) return { ok: false, message: 'الصنف غير موجود.' };
    const qty = Math.max(0, Number(params.quantity) || 0);
    if (qty <= 0 || qty > prod.quantity) {
      return { ok: false, message: `الكمية المشطوبة يجب أن تكون بين 1 و ${prod.quantity}.` };
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.id === params.productId
          ? {
              ...p,
              quantity: Math.max(0, p.quantity - qty),
              damagedQty: (p.damagedQty ?? 0) + qty,
              outboundQty: (p.outboundQty ?? 0) + qty,
            }
          : p
      )
    );
    const lossYER = Math.round(qty * prod.costPrice * 100) / 100;
    if (lossYER > 0) {
      addJournalEntry({
        date: new Date().toISOString().split('T')[0],
        description: `إتلاف وشطب مخزون (${prod.name}) عدد ${qty} ${prod.unit} — السبب: ${params.reason || 'تلف/انتهاء صلاحية'}`,
        lines: [
          { accountId: 'exp-damaged-stock', accountName: 'عجز وتوالف مخزنية', debit: lossYER, credit: 0, description: params.reason || 'شطب توالف' },
          { accountId: 'inv-stock', accountName: 'المخزون السلعي', debit: 0, credit: lossYER, description: `تخفيض المخزون التالف (${prod.name})` },
        ],
        totalDebit: lossYER,
        totalCredit: lossYER,
        isAutoPosted: true,
        sourceRef: `DMG-${prod.barcode || prod.id}`,
      });
    }
    addAuditLog({
      actionType: 'stock_writeoff',
      entityType: 'product',
      entityRef: prod.barcode || prod.name,
      description: `شطب تالف (${qty} ${prod.unit}) من (${prod.name}) بقيمة ${lossYER.toLocaleString('en-US')} ر.ي — السبب: ${params.reason}`,
      severity: 'warning',
      amount: lossYER,
    });
    return { ok: true, message: `تم شطب ${qty} ${prod.unit} من (${prod.name}) وترحيل قيد التوالف بقيمة ${lossYER.toLocaleString('en-US')} ر.ي.` };
  };

  // #35: متابعة الشيكات الواردة والصادرة
  const addCheque = (chq: Omit<ChequeRecord, 'id' | 'status'>): ChequeRecord => {
    const created: ChequeRecord = { ...chq, id: `chq-${Date.now()}`, status: 'pending' };
    setCheques((prev) => [created, ...prev]);
    addAuditLog({
      actionType: 'cheque_status',
      entityType: 'account',
      entityRef: created.chequeNumber,
      description: `تسجيل شيك ${created.direction === 'incoming' ? 'وارد من' : 'صادر إلى'} (${created.partyName}) بمبلغ ${created.amountYER.toLocaleString('en-US')} ر.ي — استحقاق ${created.dueDate}`,
      severity: 'normal',
      amount: created.amountYER,
    });
    return created;
  };

  const updateChequeStatus = (
    id: string,
    status: ChequeRecord['status']
  ): { ok: boolean; message: string } => {
    const chq = cheques.find((c) => c.id === id);
    if (!chq) return { ok: false, message: 'الشيك غير موجود.' };
    if (chq.status === status) return { ok: false, message: 'حالة الشيك لم تتغير.' };

    setCheques((prev) => prev.map((c) => (c.id === id ? { ...c, status } : c)));

    if (status === 'cleared' && chq.status !== 'cleared') {
      const amt = chq.amountYER;
      setAccounts((prev) =>
        prev.map((acc) => {
          if (acc.name === chq.partyName) {
            return { ...acc, balance: acc.balance + (chq.direction === 'incoming' ? amt : -amt) };
          }
          if (acc.name === chq.bankName || acc.type === 'bank') {
            return { ...acc, balance: acc.balance + (chq.direction === 'incoming' ? amt : -amt) };
          }
          return acc;
        })
      );
      addJournalEntry({
        date: new Date().toISOString().split('T')[0],
        description: `تحصيل/صرف شيك رقم (${chq.chequeNumber}) — ${chq.partyName}`,
        lines:
          chq.direction === 'incoming'
            ? [
                { accountId: 'bank-main', accountName: chq.bankName || 'البنك', debit: amt, credit: 0, description: `تحصيل شيك ${chq.chequeNumber}` },
                { accountId: 'acc-party', accountName: chq.partyName, debit: 0, credit: amt, description: `سداد شيك وارد` },
              ]
            : [
                { accountId: 'acc-party', accountName: chq.partyName, debit: amt, credit: 0, description: `صرف شيك صادر ${chq.chequeNumber}` },
                { accountId: 'bank-main', accountName: chq.bankName || 'البنك', debit: 0, credit: amt, description: `خصم بنكي شيك ${chq.chequeNumber}` },
              ],
        totalDebit: amt,
        totalCredit: amt,
        isAutoPosted: true,
        sourceRef: chq.chequeNumber,
      });
    }

    addAuditLog({
      actionType: 'cheque_status',
      entityType: 'account',
      entityRef: chq.chequeNumber,
      description: `تحديث حالة الشيك (${chq.chequeNumber}) إلى (${status === 'cleared' ? 'تم التحصيل' : status === 'bounced' ? 'مرتجع/مرفوض' : 'تحت التحصيل'})`,
      severity: status === 'bounced' ? 'critical' : 'normal',
      amount: chq.amountYER,
    });
    return { ok: true, message: `تم تحديث حالة الشيك (${chq.chequeNumber}) بنجاح.` };
  };

  const deleteCheque = (id: string) => {
    setCheques((prev) => prev.filter((c) => c.id !== id));
  };

  // #38: ميزانية المصروفات الشهرية التقديرية
  const upsertMonthlyBudget = (category: string, categoryLabel: string, budgetLimitYER: number) => {
    const safeLimit = Math.max(0, Number(budgetLimitYER) || 0);
    setMonthlyBudgets((prev) => {
      const exists = prev.find((b) => b.category === category);
      if (exists) {
        return prev.map((b) => (b.category === category ? { ...b, budgetLimitYER: safeLimit, categoryLabel } : b));
      }
      return [{ id: `bdg-${Date.now()}`, category, categoryLabel, budgetLimitYER: safeLimit }, ...prev];
    });
  };

  const deleteMonthlyBudget = (id: string) => {
    setMonthlyBudgets((prev) => prev.filter((b) => b.id !== id));
  };

  // #33: المصاريف التشغيلية الثابتة لحساب صافي الربح التشغيلي الحقيقي
  const addFixedExpense = (exp: Omit<FixedOperatingExpense, 'id'>): FixedOperatingExpense => {
    const created: FixedOperatingExpense = { ...exp, id: `fexp-${Date.now()}` };
    setFixedExpenses((prev) => [created, ...prev]);
    return created;
  };

  const toggleFixedExpense = (id: string) => {
    setFixedExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, isActive: !e.isActive } : e)));
  };

  const deleteFixedExpense = (id: string) => {
    setFixedExpenses((prev) => prev.filter((e) => e.id !== id));
  };

  // #32: ترحيل الزائد من الدرج إلى الخزينة الرئيسية بضغطة واحدة
  const transferExcessDrawerToVault = (
    drawerId: string,
    targetVaultId?: string
  ): { ok: boolean; message: string } => {
    const drawer = cashDrawers.find((d) => d.id === drawerId);
    if (!drawer) return { ok: false, message: 'الدرج المحدد غير موجود.' };
    const limit = Number(drawer.maxCashLimit) || 0;
    if (limit <= 0 || drawer.currentBalance <= limit) {
      return { ok: false, message: 'رصيد الدرج لا يتجاوز السقف المحدد.' };
    }
    const excess = Math.round((drawer.currentBalance - limit) * 100) / 100;
    const vault =
      cashDrawers.find((d) => d.id === targetVaultId) ||
      cashDrawers.find((d) => d.id !== drawerId) ||
      null;
    if (!vault) {
      return { ok: false, message: 'يرجى إضافة خزينة رئيسية ثانية للترحيل إليها.' };
    }
    return transferBetweenDrawers({
      fromDrawerId: drawer.id,
      toDrawerId: vault.id,
      amount: excess,
      notes: `ترحيل تلقائي لفائض السقف الأعلى (${limit.toLocaleString('en-US')})`,
    });
  };

  // #34: سند القبض الجماعي
  const submitBatchReceiptVoucher = (params: {
    entries: Array<{ partyName: string; amount: number; notes?: string }>;
    sourceAccount: string;
    currencyCode: CurrencyCode;
    currencySymbol: string;
    date: string;
  }): { ok: boolean; count: number; message: string } => {
    const valid = params.entries.filter((e) => e.partyName.trim() && e.amount > 0);
    if (valid.length === 0) {
      return { ok: false, count: 0, message: 'أدخل عميلاً ومبلغاً واحداً صحيحاً على الأقل.' };
    }
    valid.forEach((entry, idx) => {
      addVoucher({
        type: 'receipt',
        partyName: entry.partyName.trim(),
        amount: entry.amount,
        date: params.date,
        sourceAccount: params.sourceAccount,
        currencyCode: params.currencyCode,
        currencySymbol: params.currencySymbol,
        notes: entry.notes || `تحصيل ضمن سند قبض جماعي (${idx + 1}/${valid.length})`,
        category: 'تحصيل جماعي من العملاء',
        voucherPaymentMethod: 'cash',
      });
    });
    return {
      ok: true,
      count: valid.length,
      message: `تم إصدار وترحيل ${valid.length} سندات قبض بنجاح وتحديث الخزينة وحسابات العملاء!`,
    };
  };

  // #48 & #49 & #50: إخفاء الأرقام والإنذار وإعادة التهيئة الموجهة
  const dismissFailedPinAlerts = () => {
    setFailedPinAttempts((prev) => prev.map((a) => ({ ...a, dismissed: true })));
  };

  const togglePrivacyMask = () => {
    updateStoreSettings({ privacyMaskMode: !storeSettings.privacyMaskMode });
  };

  const selectiveFactoryReset = (options: {
    keepProducts: boolean;
    zeroProductQuantities: boolean;
    keepAccounts: boolean;
  }) => {
    setInvoices([]);
    setDeletedInvoices([]);
    setVouchers([]);
    setJournalEntries([]);
    setArchivedJournalEntries([]);
    setTransfers([]);
    setQuotes([]);
    setSupplierQuotes([]);
    setPurchaseOrders([]);
    setStockReservations([]);
    setInstallments([]);
    setDailyClosures([]);
    setCheques([]);
    setCustodyRecords([]);
    setConsignmentRecords([]);
    setInvoiceDrafts([]);
    setWholesaleOrders([]);
    setNegativeStockWarning(null);
    setEditingInvoice(null);
    setEditingVoucher(null);

    setCashDrawers((prev) =>
      prev.map((d) => ({ ...d, openingBalance: 0, currentBalance: 0, lastClosedDate: undefined }))
    );

    if (options.keepAccounts) {
      setAccounts((prev) => prev.map((a) => ({ ...a, balance: 0 })));
    } else {
      setAccounts(initialAccounts);
    }

    if (options.keepProducts) {
      if (options.zeroProductQuantities) {
        setProducts((prev) =>
          prev.map((p) => ({
            ...p,
            quantity: 0,
            inboundQty: 0,
            outboundQty: 0,
            damagedQty: 0,
            stockLayers: [],
          }))
        );
      }
    } else {
      setProducts([]);
      setSerialRecords([]);
    }
    setWarehouseVarianceAlerts([]);
    setWarehouseAlertsReadKeys([]);
    setWarehouseAlertsDismissedKeys([]);
    setLastWarehouseScanAt(null);

    addAuditLog({
      actionType: 'selective_reset',
      entityType: 'system',
      entityRef: 'Guided Factory Reset',
      description: `تصفير مالي وحركات موجه (الإبقاء على الأصناف: ${options.keepProducts ? 'نعم' : 'لا'}، الإبقاء على الحسابات: ${options.keepAccounts ? 'نعم' : 'لا'})`,
      severity: 'critical',
    });
  };

  // === تنفيذ منظومة الـ 10 ميزات المتكاملة الجديدة ===

  const addOperatingExpense = (
    exp: Omit<OperatingExpenseRecord, 'id' | 'createdAt' | 'voucherId' | 'voucherNumber'> & {
      createVoucher?: boolean;
    }
  ): OperatingExpenseRecord => {
    const shouldCreateVoucher = exp.createVoucher !== false;
    let linkedVoucher: Voucher | undefined;

    if (shouldCreateVoucher) {
      const vchCategory: Voucher['expenseCategory'] =
        exp.category === 'rent' ||
        exp.category === 'utilities' ||
        exp.category === 'transport' ||
        exp.category === 'maintenance' ||
        exp.category === 'hospitality'
          ? exp.category
          : exp.category === 'payroll'
          ? 'salaries'
          : 'general';

      linkedVoucher = addVoucher({
        type: 'payment',
        partyName: exp.paidTo?.trim() || exp.categoryLabel,
        amount: exp.amount,
        date: exp.date,
        sourceAccount: exp.drawerName || cashDrawers[0]?.name || 'الصندوق الرئيسي',
        currencyCode: exp.currencyCode,
        currencySymbol: exp.currencySymbol,
        exchangeRate: exp.exchangeRate,
        notes: `${exp.title}${exp.notes ? ' — ' + exp.notes : ''}`,
        category: exp.categoryLabel,
        isPettyCash: true,
        expenseCategory: vchCategory,
      });
    }

    const record: OperatingExpenseRecord = {
      id: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      voucherId: linkedVoucher?.id,
      voucherNumber: linkedVoucher?.voucherNumber,
      date: exp.date,
      category: exp.category,
      categoryLabel: exp.categoryLabel,
      title: exp.title,
      amount: exp.amount,
      currencyCode: exp.currencyCode,
      currencySymbol: exp.currencySymbol,
      exchangeRate: exp.exchangeRate,
      amountYER: exp.amountYER,
      drawerName: exp.drawerName || cashDrawers[0]?.name || 'الصندوق الرئيسي',
      paidTo: exp.paidTo,
      notes: exp.notes,
      createdAt: new Date().toISOString(),
    };

    setOperatingExpenses((prev) => [record, ...prev]);
    addAuditLog({
      actionType: 'voucher_create',
      entityType: 'voucher',
      entityRef: linkedVoucher?.voucherNumber || record.id,
      description: `تسجيل مصروف تشغيلي (${record.categoryLabel}): ${record.title} بقيمة ${record.amount} ${record.currencyCode}`,
      severity: 'normal',
      amount: record.amountYER,
    });
    return record;
  };

  const deleteOperatingExpense = (id: string) => {
    const target = operatingExpenses.find((e) => e.id === id);
    if (!target) return;
    setOperatingExpenses((prev) => prev.filter((e) => e.id !== id));
    if (target.voucherId) {
      deleteVoucher(target.voucherId);
    }
  };

  const addEmployee = (emp: Omit<EmployeeProfile, 'id'>): EmployeeProfile => {
    const created: EmployeeProfile = {
      ...emp,
      id: `emp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setEmployees((prev) => [created, ...prev]);
    return created;
  };

  const updateEmployee = (emp: EmployeeProfile) => {
    setEmployees((prev) => prev.map((e) => (e.id === emp.id ? emp : e)));
  };

  const deleteEmployee = (id: string) => {
    setEmployees((prev) => prev.filter((e) => e.id !== id));
  };

  const payEmployeeSalary = (params: {
    employeeId: string;
    commissionsYER: number;
    bonusYER: number;
    deductionsYER: number;
    drawerName: string;
    notes?: string;
  }): { ok: boolean; voucherNumber?: string; message: string } => {
    const emp = employees.find((e) => e.id === params.employeeId);
    if (!emp) return { ok: false, message: 'الموظف غير موجود.' };

    const empRate = getCurrencyRateInYER(emp.currencyCode || 'YER');
    const baseYER = Math.round(emp.baseSalary * empRate * 100) / 100;
    const netPayYER = Math.max(
      0,
      Math.round(
        (baseYER + params.commissionsYER + params.bonusYER - params.deductionsYER) * 100
      ) / 100
    );

    if (netPayYER <= 0) {
      return { ok: false, message: 'صافي الراتب المستحق يساوي صفراً، لا يمكن إصدار سند صرف.' };
    }

    const todayStr = new Date().toISOString().split('T')[0];
    const vch = addVoucher({
      type: 'payment',
      partyName: emp.name,
      amount: netPayYER,
      date: todayStr,
      sourceAccount: params.drawerName || cashDrawers[0]?.name || 'الصندوق الرئيسي',
      currencyCode: 'YER',
      currencySymbol: 'ر.ي',
      exchangeRate: 1,
      notes:
        params.notes?.trim() ||
        `صرف راتب وعمولات الموظف ${emp.name} (${emp.roleTitle}) — الأساسي: ${baseYER.toLocaleString()} + عمولات: ${params.commissionsYER.toLocaleString()} + حوافز: ${params.bonusYER.toLocaleString()} - استقطاعات: ${params.deductionsYER.toLocaleString()}`,
      category: 'رواتب وأجور الموظفين',
      isPettyCash: false,
      expenseCategory: 'salaries',
    });

    setEmployees((prev) =>
      prev.map((e) => (e.id === emp.id ? { ...e, lastPaidDate: todayStr } : e))
    );

    return {
      ok: true,
      voucherNumber: vch.voucherNumber,
      message: `تم صرف صافي راتب ${emp.name} بمبلغ ${formatCurrency(netPayYER)} بسند صرف ${vch.voucherNumber}.`,
    };
  };

  const addProductBundle = (bundle: Omit<ProductBundle, 'id' | 'createdAt'>): ProductBundle => {
    const created: ProductBundle = {
      ...bundle,
      id: `bnd-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: new Date().toISOString(),
    };
    setProductBundles((prev) => [created, ...prev]);
    return created;
  };

  const updateProductBundle = (bundle: ProductBundle) => {
    setProductBundles((prev) => prev.map((b) => (b.id === bundle.id ? bundle : b)));
  };

  const deleteProductBundle = (id: string) => {
    setProductBundles((prev) => prev.filter((b) => b.id !== id));
  };

  const sellProductBundle = (params: {
    bundleId: string;
    customerName: string;
    paymentMethod: 'cash' | 'credit';
    currencyCode: CurrencyCode;
    warehouseId?: string;
  }): { ok: boolean; invoice?: Invoice; message: string } => {
    const bundle = productBundles.find((b) => b.id === params.bundleId);
    if (!bundle || bundle.items.length === 0) {
      return { ok: false, message: 'الباقة غير موجودة أو فارغة.' };
    }

    const rate = getCurrencyRateInYER(params.currencyCode);
    const currObj = currencies.find((c) => c.code === params.currencyCode);
    const symbol = currObj?.symbol || params.currencyCode;

    if (!storeSettings.allowNegativeStock) {
      for (const bi of bundle.items) {
        const liveProd = products.find((p) => p.id === bi.productId);
        if (!liveProd || liveProd.quantity < bi.quantity) {
          return {
            ok: false,
            message: `الكمية المتاحة من "${bi.productName}" لا تكفي لتلبية الباقة (المطلوب: ${bi.quantity}).`,
          };
        }
      }
    }

    const totalRetailSumYER = bundle.items.reduce(
      (s, i) => s + Math.max(1, i.unitSaleYER) * i.quantity,
      0
    );
    const targetTotalInCurr = Math.round((bundle.bundlePriceYER / rate) * 100) / 100;

    let runningAllocated = 0;
    const lineItems = bundle.items.map((bi, idx) => {
      const liveProd = products.find((p) => p.id === bi.productId);
      const itemFullWeight =
        totalRetailSumYER > 0
          ? (Math.max(1, bi.unitSaleYER) * bi.quantity) / totalRetailSumYER
          : 1 / bundle.items.length;

      let subtotalCurr = Math.round(targetTotalInCurr * itemFullWeight * 100) / 100;
      if (idx === bundle.items.length - 1) {
        subtotalCurr = Math.round((targetTotalInCurr - runningAllocated) * 100) / 100;
      } else {
        runningAllocated += subtotalCurr;
      }
      const unitPriceCurr =
        bi.quantity > 0 ? Math.round((subtotalCurr / bi.quantity) * 100) / 100 : subtotalCurr;
      const costInCurr =
        Math.round(((liveProd?.costPrice ?? bi.unitCostYER) / rate) * 100) / 100;

      return {
        productId: bi.productId,
        productName: `${bi.productName} (ضمن باقة: ${bundle.name})`,
        unit: liveProd?.unit || 'حبة',
        unitFactor: 1,
        baseQuantity: bi.quantity,
        quantity: bi.quantity,
        unitPrice: unitPriceCurr,
        costPrice: costInCurr,
        subtotal: subtotalCurr,
      };
    });

    const todayStr = new Date().toISOString().split('T')[0];
    const wh = warehouses.find((w) => w.id === (params.warehouseId || warehouses[0]?.id));

    const inv = addInvoice({
      type: 'sale',
      saleType: params.paymentMethod === 'cash' ? 'cash' : 'credit',
      paymentMethod: params.paymentMethod === 'cash' ? 'cash' : 'credit',
      partyName: params.customerName.trim() || 'عميل نقدي مباشر',
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      currencyCode: params.currencyCode,
      currencySymbol: symbol,
      exchangeRate: rate,
      date: todayStr,
      items: lineItems,
      subtotal: targetTotalInCurr,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: targetTotalInCurr,
      netAmount: targetTotalInCurr,
      paidAmount: params.paymentMethod === 'cash' ? targetTotalInCurr : 0,
      remainingAmount: params.paymentMethod === 'cash' ? 0 : targetTotalInCurr,
      status: params.paymentMethod === 'cash' ? 'paid' : 'pending',
      notes: `بيع باقة مجمعة: ${bundle.name}`,
    });

    return {
      ok: true,
      invoice: inv,
      message: `تم بيع باقة "${bundle.name}" وإصدار الفاتورة ${inv.invoiceNumber} بنجاح.`,
    };
  };

  const recordFxConversion = (params: {
    fromDrawerId?: string;
    toDrawerId?: string;
    fromCurrencyCode: CurrencyCode;
    toCurrencyCode: CurrencyCode;
    fromAmount: number;
    exchangeRate: number;
    notes?: string;
  }): { ok: boolean; record?: FxConversionRecord; message: string } => {
    const amt = Number(params.fromAmount) || 0;
    const rate = Number(params.exchangeRate) || 0;
    if (amt <= 0 || rate <= 0) {
      return { ok: false, message: 'يرجى إدخال مبلغ وسعر صرف صحيحين أكبر من الصفر.' };
    }
    if (params.fromCurrencyCode === params.toCurrencyCode) {
      return { ok: false, message: 'يرجى اختيار عملتين مختلفتين لإتمام المصارفة.' };
    }

    const fromRateInYER = getCurrencyRateInYER(params.fromCurrencyCode);
    const toRateInYER = getCurrencyRateInYER(params.toCurrencyCode);
    const toAmount = Math.round(amt * rate * 100) / 100;
    const fromValueYER = Math.round(amt * fromRateInYER * 100) / 100;
    const toValueYER = Math.round(toAmount * toRateInYER * 100) / 100;

    const fromDrawer = cashDrawers.find((d) => d.id === params.fromDrawerId) || cashDrawers[0];
    const toDrawer = cashDrawers.find((d) => d.id === params.toDrawerId) || cashDrawers[0];

    if (fromDrawer && toDrawer && fromDrawer.id !== toDrawer.id) {
      setCashDrawers((prev) =>
        prev.map((d) => {
          if (d.id === fromDrawer.id) return { ...d, currentBalance: d.currentBalance - fromValueYER };
          if (d.id === toDrawer.id) return { ...d, currentBalance: d.currentBalance + toValueYER };
          return d;
        })
      );
    } else if (fromDrawer && fromDrawer.id === toDrawer?.id) {
      const netDelta = toValueYER - fromValueYER;
      if (Math.abs(netDelta) > 0.01) {
        setCashDrawers((prev) =>
          prev.map((d) =>
            d.id === fromDrawer.id ? { ...d, currentBalance: d.currentBalance + netDelta } : d
          )
        );
      }
    }

    const refNo = `FX-${String(fxConversions.length + 101).padStart(4, '0')}`;
    const todayStr = new Date().toISOString().split('T')[0];

    const record: FxConversionRecord = {
      id: `fx-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      referenceNumber: refNo,
      date: todayStr,
      fromDrawerId: fromDrawer?.id,
      fromDrawerName: fromDrawer?.name || 'الخزينة الرئيسية',
      toDrawerId: toDrawer?.id,
      toDrawerName: toDrawer?.name || 'الخزينة الرئيسية',
      fromCurrencyCode: params.fromCurrencyCode,
      toCurrencyCode: params.toCurrencyCode,
      fromAmount: amt,
      exchangeRate: rate,
      toAmount,
      fromValueYER,
      toValueYER,
      notes: params.notes,
    };

    setFxConversions((prev) => [record, ...prev]);

    addJournalEntry({
      date: todayStr,
      description: `مصارفة عملات ${refNo}: تحويل ${amt} ${params.fromCurrencyCode} إلى ${toAmount} ${params.toCurrencyCode}`,
      isAutoPosted: true,
      sourceRef: refNo,
      currencyCode: params.toCurrencyCode,
      exchangeRate: toRateInYER,
      totalDebit: Math.max(fromValueYER, toValueYER),
      totalCredit: Math.max(fromValueYER, toValueYER),
      lines: [
        {
          accountId: toDrawer?.id || 'cash',
          accountName: `${toDrawer?.name || 'الصندوق'} (${params.toCurrencyCode})`,
          debit: toValueYER,
          credit: 0,
          description: `إيداع مصارفة ${toAmount} ${params.toCurrencyCode}`,
        },
        {
          accountId: fromDrawer?.id || 'cash',
          accountName: `${fromDrawer?.name || 'الصندوق'} (${params.fromCurrencyCode})`,
          debit: 0,
          credit: fromValueYER,
          description: `سحب مصارفة ${amt} ${params.fromCurrencyCode}`,
        },
      ],
    });

    addAuditLog({
      actionType: 'currency_rate_update',
      entityType: 'currency',
      entityRef: refNo,
      description: `عملية مصارفة داخلية: ${amt} ${params.fromCurrencyCode} ← ${toAmount} ${params.toCurrencyCode} (سعر التحويل: ${rate})`,
      severity: 'normal',
      amount: toValueYER,
    });

    return {
      ok: true,
      record,
      message: `تم تنفيذ عملية المصارفة ${refNo}: ${amt} ${params.fromCurrencyCode} ← ${toAmount} ${params.toCurrencyCode}.`,
    };
  };

  const deleteFxConversion = (id: string) => {
    setFxConversions((prev) => prev.filter((r) => r.id !== id));
  };

  const addFixedAsset = (
    asset: Omit<FixedAssetRecord, 'id' | 'assetCode'>
  ): FixedAssetRecord => {
    const code = `AST-${String(fixedAssets.length + 101).padStart(4, '0')}`;
    const created: FixedAssetRecord = {
      ...asset,
      id: `ast-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      assetCode: code,
    };
    setFixedAssets((prev) => [created, ...prev]);
    return created;
  };

  const updateFixedAsset = (asset: FixedAssetRecord) => {
    setFixedAssets((prev) => prev.map((a) => (a.id === asset.id ? asset : a)));
  };

  const deleteFixedAsset = (id: string) => {
    setFixedAssets((prev) => prev.filter((a) => a.id !== id));
  };

  const addServiceTicket = (
    ticket: Omit<ServiceTicketRecord, 'id' | 'ticketNumber' | 'createdAt'>
  ): ServiceTicketRecord => {
    const num = `SRV-${String(serviceTickets.length + 101).padStart(4, '0')}`;
    const created: ServiceTicketRecord = {
      ...ticket,
      id: `srv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      ticketNumber: num,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setServiceTickets((prev) => [created, ...prev]);
    return created;
  };

  const updateServiceTicket = (ticket: ServiceTicketRecord) => {
    setServiceTickets((prev) => prev.map((t) => (t.id === ticket.id ? ticket : t)));
  };

  const deleteServiceTicket = (id: string) => {
    setServiceTickets((prev) => prev.filter((t) => t.id !== id));
  };

  const settleServiceTicketPayment = (
    ticketId: string,
    drawerName: string
  ): { ok: boolean; voucherNumber?: string; message: string } => {
    const ticket = serviceTickets.find((t) => t.id === ticketId);
    if (!ticket) return { ok: false, message: 'تذكرة الصيانة غير موجودة.' };

    const amountYER = ticket.finalCostYER > 0 ? ticket.finalCostYER : ticket.estimatedCostYER;
    if (amountYER <= 0 || ticket.warrantyClaim) {
      setServiceTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status: 'delivered' } : t))
      );
      return {
        ok: true,
        message: `تم تسليم التذكرة ${ticket.ticketNumber} (${ticket.warrantyClaim ? 'ضمن الضمان مجاناً' : 'بدون رسوم'}).`,
      };
    }

    if (ticket.paidVoucherId) {
      setServiceTickets((prev) =>
        prev.map((t) => (t.id === ticketId ? { ...t, status: 'delivered' } : t))
      );
      return { ok: true, message: `تم تسليم التذكرة ${ticket.ticketNumber} (محصّلة مسبقاً).` };
    }

    const vch = addVoucher({
      type: 'receipt',
      partyName: ticket.customerName || 'عميل صيانة مباشر',
      amount: amountYER,
      date: new Date().toISOString().split('T')[0],
      sourceAccount: drawerName || cashDrawers[0]?.name || 'الصندوق الرئيسي',
      currencyCode: 'YER',
      currencySymbol: 'ر.ي',
      exchangeRate: 1,
      notes: `تحصيل أجور صيانة تذكرة ${ticket.ticketNumber} — ${ticket.deviceName}`,
      category: 'إيرادات صيانة وخدمات',
    });

    setServiceTickets((prev) =>
      prev.map((t) =>
        t.id === ticketId
          ? { ...t, status: 'delivered', finalCostYER: amountYER, paidVoucherId: vch.id }
          : t
      )
    );

    return {
      ok: true,
      voucherNumber: vch.voucherNumber,
      message: `تم تسليم التذكرة ${ticket.ticketNumber} وتحصيل ${formatCurrency(amountYER)} بسند قبض ${vch.voucherNumber}.`,
    };
  };

  const addCommercialTask = (
    task: Omit<CommercialTaskRecord, 'id' | 'createdAt' | 'status'>
  ): CommercialTaskRecord => {
    const created: CommercialTaskRecord = {
      ...task,
      id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      status: 'pending',
      createdAt: new Date().toISOString().split('T')[0],
    };
    setCommercialTasks((prev) => [created, ...prev]);
    return created;
  };

  const toggleCommercialTaskStatus = (id: string) => {
    setCommercialTasks((prev) =>
      prev.map((t) =>
        t.id === id ? { ...t, status: t.status === 'pending' ? 'done' : 'pending' } : t
      )
    );
  };

  const deleteCommercialTask = (id: string) => {
    setCommercialTasks((prev) => prev.filter((t) => t.id !== id));
  };

  // === تنفيذ الـ 5 ميزات التجارية المتقدمة الجديدة ===

  const addSeasonalPromotion = (
    promo: Omit<SeasonalPromotion, 'id' | 'usageCount'>
  ): SeasonalPromotion => {
    const created: SeasonalPromotion = {
      ...promo,
      id: `prm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      usageCount: 0,
    };
    setSeasonalPromotions((prev) => [created, ...prev]);
    return created;
  };

  const toggleSeasonalPromotion = (id: string) => {
    setSeasonalPromotions((prev) =>
      prev.map((p) => (p.id === id ? { ...p, isActive: !p.isActive } : p))
    );
  };

  const deleteSeasonalPromotion = (id: string) => {
    setSeasonalPromotions((prev) => prev.filter((p) => p.id !== id));
  };

  const applyPromotionQuickSale = (params: {
    promoId: string;
    productId?: string;
    quantity: number;
    customerName: string;
    currencyCode: CurrencyCode;
    paymentMethod: 'cash' | 'credit';
  }): { ok: boolean; invoice?: Invoice; message: string } => {
    const promo = seasonalPromotions.find((p) => p.id === params.promoId);
    if (!promo || !promo.isActive) {
      return { ok: false, message: 'العرض الترويجي غير متاح أو موقوف.' };
    }
    const prodId = promo.productId || params.productId || products[0]?.id;
    const prod = products.find((p) => p.id === prodId);
    if (!prod) {
      return { ok: false, message: 'يرجى تحديد صنف متاح في المخزون لتطبيق العرض.' };
    }
    const qty = Math.max(1, Number(params.quantity) || 1);
    if (qty < promo.minQty) {
      return {
        ok: false,
        message: `الحد الأدنى لتفعيل هذا العرض هو (${promo.minQty}) ${prod.unit}.`,
      };
    }
    if (!storeSettings.allowNegativeStock && prod.quantity < qty) {
      return {
        ok: false,
        message: `الكمية المتاحة من "${prod.name}" (${prod.quantity}) لا تكفي للكمية المطلوبة (${qty}).`,
      };
    }

    const rate = getCurrencyRateInYER(params.currencyCode);
    const currObj = currencies.find((c) => c.code === params.currencyCode);
    const symbol = currObj?.symbol || params.currencyCode;
    const unitPriceCurr = Math.round((prod.salePrice / rate) * 100) / 100;
    const costInCurr = Math.round((prod.costPrice / rate) * 100) / 100;
    const lineSubtotal = Math.round(unitPriceCurr * qty * 100) / 100;

    let discountInCurr = 0;
    if (promo.promoType === 'fixed_amount') {
      discountInCurr = Math.min(lineSubtotal, Math.round((promo.discountValue / rate) * 100) / 100);
    } else {
      discountInCurr = Math.round(lineSubtotal * (promo.discountValue / 100) * 100) / 100;
    }
    const netInCurr = Math.max(0, Math.round((lineSubtotal - discountInCurr) * 100) / 100);
    const todayStr = new Date().toISOString().split('T')[0];
    const wh = warehouses[0];

    const inv = addInvoice({
      type: 'sale',
      saleType: params.paymentMethod === 'cash' ? 'cash' : 'credit',
      paymentMethod: params.paymentMethod === 'cash' ? 'cash' : 'credit',
      partyName: params.customerName.trim() || 'عميل نقدي مباشر',
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      currencyCode: params.currencyCode,
      currencySymbol: symbol,
      exchangeRate: rate,
      date: todayStr,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          unitFactor: 1,
          baseQuantity: qty,
          quantity: qty,
          unitPrice: unitPriceCurr,
          discount: discountInCurr,
          costPrice: costInCurr,
          subtotal: netInCurr,
        },
      ],
      subtotal: lineSubtotal,
      taxAmount: 0,
      discountAmount: discountInCurr,
      totalAmount: lineSubtotal,
      netAmount: netInCurr,
      paidAmount: params.paymentMethod === 'cash' ? netInCurr : 0,
      remainingAmount: params.paymentMethod === 'cash' ? 0 : netInCurr,
      status: params.paymentMethod === 'cash' ? 'paid' : 'pending',
      notes: `تطبيق عرض تجاري: ${promo.name}`,
    });

    setSeasonalPromotions((prev) =>
      prev.map((p) => (p.id === promo.id ? { ...p, usageCount: p.usageCount + 1 } : p))
    );

    return {
      ok: true,
      invoice: inv,
      message: `تم إصدار فاتورة العرض ${inv.invoiceNumber} بعد خصم ${discountInCurr} ${symbol}.`,
    };
  };

  const addWholesaleOrder = (
    order: Omit<WholesaleDistributionOrder, 'id' | 'orderNumber'>
  ): WholesaleDistributionOrder => {
    const num = `WHS-${String(wholesaleOrders.length + 101).padStart(4, '0')}`;
    const created: WholesaleDistributionOrder = {
      ...order,
      id: `whs-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      orderNumber: num,
    };
    setWholesaleOrders((prev) => [created, ...prev]);
    return created;
  };

  const updateWholesaleOrderStatus = (
    id: string,
    status: WholesaleDistributionOrder['status']
  ) => {
    setWholesaleOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status } : o)));
  };

  const deleteWholesaleOrder = (id: string) => {
    setWholesaleOrders((prev) => prev.filter((o) => o.id !== id));
  };

  const convertWholesaleOrderToInvoice = (
    orderId: string
  ): { ok: boolean; invoice?: Invoice; message: string } => {
    const order = wholesaleOrders.find((o) => o.id === orderId);
    if (!order) return { ok: false, message: 'طلب التوزيع غير موجود.' };
    if (order.status === 'invoiced' && order.invoiceNumber) {
      return { ok: false, message: `تم تحويل هذا الطلب مسبقاً إلى الفاتورة ${order.invoiceNumber}.` };
    }
    if (order.items.length === 0) {
      return { ok: false, message: 'الطلب فارغ من الأصناف.' };
    }

    if (!storeSettings.allowNegativeStock) {
      for (const it of order.items) {
        const live = products.find((p) => p.id === it.productId);
        if (!live || live.quantity < it.quantity) {
          return {
            ok: false,
            message: `الرصيد المتاح للصنف "${it.productName}" لا يكفي لإصدار فاتورة الجملة.`,
          };
        }
      }
    }

    const rate = getCurrencyRateInYER(order.currencyCode);
    const currObj = currencies.find((c) => c.code === order.currencyCode);
    const symbol = currObj?.symbol || order.currencyCode;
    const lineItems = order.items.map((it) => {
      const unitPriceCurr = Math.round((it.unitPriceYER / rate) * 100) / 100;
      const costInCurr = Math.round((it.costPriceYER / rate) * 100) / 100;
      return {
        productId: it.productId,
        productName: it.productName,
        unit: it.unit,
        unitFactor: 1,
        baseQuantity: it.quantity,
        quantity: it.quantity,
        unitPrice: unitPriceCurr,
        costPrice: costInCurr,
        subtotal: Math.round(unitPriceCurr * it.quantity * 100) / 100,
      };
    });
    const totalCurr = Math.round(lineItems.reduce((s, i) => s + i.subtotal, 0) * 100) / 100;
    const wh = warehouses.find((w) => w.id === (order.warehouseId || warehouses[0]?.id));
    const todayStr = new Date().toISOString().split('T')[0];

    const inv = addInvoice({
      type: 'sale',
      saleType: order.paymentMethod === 'cash' ? 'cash' : 'credit',
      paymentMethod: order.paymentMethod === 'cash' ? 'cash' : 'credit',
      partyName: order.customerName,
      partyPhone: order.customerPhone,
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      currencyCode: order.currencyCode,
      currencySymbol: symbol,
      exchangeRate: rate,
      date: todayStr,
      items: lineItems,
      subtotal: totalCurr,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: totalCurr,
      netAmount: totalCurr,
      paidAmount: order.paymentMethod === 'cash' ? totalCurr : 0,
      remainingAmount: order.paymentMethod === 'cash' ? 0 : totalCurr,
      status: order.paymentMethod === 'cash' ? 'paid' : 'pending',
      salesRep: order.repName,
      deliveryDriverName: order.repName,
      deliveryStatus: 'delivered',
      notes: `أمر توزيع جملة ${order.orderNumber} — خط السير: ${order.routeArea}`,
    });

    setWholesaleOrders((prev) =>
      prev.map((o) =>
        o.id === order.id
          ? { ...o, status: 'invoiced', invoiceNumber: inv.invoiceNumber }
          : o
      )
    );

    return {
      ok: true,
      invoice: inv,
      message: `تم تحويل طلب الجملة ${order.orderNumber} إلى فاتورة بيع معتمدة ${inv.invoiceNumber}.`,
    };
  };

  const issueGiftCard = (params: {
    holderName: string;
    holderPhone?: string;
    initialAmountYER: number;
    currencyCode: CurrencyCode;
    expiryDate: string;
    createReceiptVoucher?: boolean;
    drawerName?: string;
  }): { ok: boolean; card?: GiftCardRecord; message: string } => {
    const amt = Math.max(0, Number(params.initialAmountYER) || 0);
    if (!params.holderName.trim() || amt <= 0) {
      return { ok: false, message: 'يرجى إدخال اسم المستفيد وقيمة رصيد صالحة.' };
    }

    const code = `GC-${String(giftCards.length + 1001).padStart(4, '0')}`;
    const todayStr = new Date().toISOString().split('T')[0];
    let vchNum: string | undefined;

    if (params.createReceiptVoucher !== false) {
      const rate = getCurrencyRateInYER(params.currencyCode);
      const currObj = currencies.find((c) => c.code === params.currencyCode);
      const amtInCurr = Math.round((amt / rate) * 100) / 100;
      const vch = addVoucher({
        type: 'receipt',
        partyName: params.holderName.trim(),
        amount: amtInCurr,
        date: todayStr,
        sourceAccount: params.drawerName || cashDrawers[0]?.name || 'الصندوق الرئيسي',
        currencyCode: params.currencyCode,
        currencySymbol: currObj?.symbol || params.currencyCode,
        exchangeRate: rate,
        notes: `إصدار بطاقة هدية / رصيد متجر مسبق الدفع (${code})`,
        category: 'بطاقات هدايا ورصيد ولاء',
      });
      vchNum = vch.voucherNumber;
    }

    const card: GiftCardRecord = {
      id: `gc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      cardCode: code,
      holderName: params.holderName.trim(),
      holderPhone: params.holderPhone?.trim() || undefined,
      initialAmountYER: amt,
      remainingBalanceYER: amt,
      currencyCode: params.currencyCode,
      issueDate: todayStr,
      expiryDate: params.expiryDate,
      status: 'active',
      voucherNumber: vchNum,
      transactions: [
        {
          id: `gctx-${Date.now()}`,
          date: todayStr,
          type: 'issue',
          amountYER: amt,
          note: vchNum ? `إصدار بسند ${vchNum}` : 'رصيد افتتاحي للبطاقة',
        },
      ],
    };

    setGiftCards((prev) => [card, ...prev]);
    return {
      ok: true,
      card,
      message: vchNum
        ? `تم إصدار بطاقة الهدية ${code} وتحصيل قيمتها بسند ${vchNum}.`
        : `تم إصدار بطاقة الهدية ${code} بنجاح.`,
    };
  };

  const redeemGiftCard = (params: {
    cardId: string;
    amountYER: number;
    note?: string;
  }): { ok: boolean; message: string } => {
    const card = giftCards.find((c) => c.id === params.cardId);
    if (!card) return { ok: false, message: 'البطاقة غير موجودة.' };
    if (card.status === 'frozen') return { ok: false, message: 'البطاقة مجمدة حالياً.' };
    const amt = Math.max(0, Number(params.amountYER) || 0);
    if (amt <= 0 || amt > card.remainingBalanceYER) {
      return { ok: false, message: 'مبلغ السحب يتجاوز الرصيد المتاح في البطاقة.' };
    }
    const nextBalance = Math.round((card.remainingBalanceYER - amt) * 100) / 100;
    const todayStr = new Date().toISOString().split('T')[0];

    setGiftCards((prev) =>
      prev.map((c) =>
        c.id === card.id
          ? {
              ...c,
              remainingBalanceYER: nextBalance,
              status: nextBalance <= 0 ? 'depleted' : 'active',
              transactions: [
                {
                  id: `gctx-${Date.now()}`,
                  date: todayStr,
                  type: 'redeem',
                  amountYER: amt,
                  note: params.note?.trim() || 'استخدام رصيد شراء من المتجر',
                },
                ...c.transactions,
              ],
            }
          : c
      )
    );

    return {
      ok: true,
      message: `تم خصم ${formatCurrency(amt)} من البطاقة ${card.cardCode}. المتبقي: ${formatCurrency(nextBalance)}.`,
    };
  };

  const toggleGiftCardFreeze = (id: string) => {
    setGiftCards((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              status:
                c.status === 'frozen'
                  ? c.remainingBalanceYER > 0
                    ? 'active'
                    : 'depleted'
                  : 'frozen',
            }
          : c
      )
    );
  };

  const deleteGiftCard = (id: string) => {
    setGiftCards((prev) => prev.filter((c) => c.id !== id));
  };

  const addRecurringContract = (
    contract: Omit<RecurringInvoiceContract, 'id' | 'contractNumber' | 'generatedCount'>
  ): RecurringInvoiceContract => {
    const num = `REC-${String(recurringContracts.length + 101).padStart(4, '0')}`;
    const created: RecurringInvoiceContract = {
      ...contract,
      id: `rec-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      contractNumber: num,
      generatedCount: 0,
    };
    setRecurringContracts((prev) => [created, ...prev]);
    return created;
  };

  const toggleRecurringContractStatus = (id: string) => {
    setRecurringContracts((prev) =>
      prev.map((c) =>
        c.id === id ? { ...c, status: c.status === 'active' ? 'paused' : 'active' } : c
      )
    );
  };

  const deleteRecurringContract = (id: string) => {
    setRecurringContracts((prev) => prev.filter((c) => c.id !== id));
  };

  const executeRecurringContractNow = (
    contractId: string
  ): { ok: boolean; invoice?: Invoice; message: string } => {
    const contract = recurringContracts.find((c) => c.id === contractId);
    if (!contract || contract.items.length === 0) {
      return { ok: false, message: 'العقد غير موجود أو لا يحتوي على أصناف.' };
    }

    const rate = getCurrencyRateInYER(contract.currencyCode);
    const currObj = currencies.find((c) => c.code === contract.currencyCode);
    const symbol = currObj?.symbol || contract.currencyCode;

    if (contract.invoiceType === 'sale' && !storeSettings.allowNegativeStock) {
      for (const it of contract.items) {
        const live = products.find((p) => p.id === it.productId);
        if (!live || live.quantity < it.quantity) {
          return {
            ok: false,
            message: `الرصيد المتاح للصنف "${it.productName}" لا يكفي لإصدار الفاتورة الدورية.`,
          };
        }
      }
    }

    const lineItems = contract.items.map((it) => {
      const unitPriceCurr = Math.round((it.unitPriceYER / rate) * 100) / 100;
      const costInCurr = Math.round((it.costPriceYER / rate) * 100) / 100;
      return {
        productId: it.productId,
        productName: it.productName,
        unit: it.unit,
        unitFactor: 1,
        baseQuantity: it.quantity,
        quantity: it.quantity,
        unitPrice: unitPriceCurr,
        costPrice: costInCurr,
        subtotal: Math.round(unitPriceCurr * it.quantity * 100) / 100,
      };
    });
    const totalCurr = Math.round(lineItems.reduce((s, i) => s + i.subtotal, 0) * 100) / 100;
    const todayStr = new Date().toISOString().split('T')[0];
    const dueDt = new Date(Date.now() + contract.creditTermsDays * 86400000)
      .toISOString()
      .split('T')[0];
    const nextBillingDt = new Date(Date.now() + contract.intervalDays * 86400000)
      .toISOString()
      .split('T')[0];
    const wh = warehouses[0];

    const inv = addInvoice({
      type: contract.invoiceType,
      saleType:
        contract.invoiceType === 'sale'
          ? contract.paymentMethod === 'cash'
            ? 'cash'
            : 'credit'
          : undefined,
      purchaseType:
        contract.invoiceType === 'purchase'
          ? contract.paymentMethod === 'cash'
            ? 'cash'
            : 'credit'
          : undefined,
      paymentMethod: contract.paymentMethod === 'cash' ? 'cash' : 'credit',
      partyName: contract.partyName,
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      currencyCode: contract.currencyCode,
      currencySymbol: symbol,
      exchangeRate: rate,
      date: todayStr,
      dueDate: dueDt,
      items: lineItems,
      subtotal: totalCurr,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: totalCurr,
      netAmount: totalCurr,
      paidAmount: contract.paymentMethod === 'cash' ? totalCurr : 0,
      remainingAmount: contract.paymentMethod === 'cash' ? 0 : totalCurr,
      status: contract.paymentMethod === 'cash' ? 'paid' : 'pending',
      notes: `فاتورة دورية تلقائية (${contract.contractNumber} — ${contract.title}) · شرط السداد: ${contract.creditTermsDays} يوم`,
    });

    setRecurringContracts((prev) =>
      prev.map((c) =>
        c.id === contract.id
          ? {
              ...c,
              lastBilledDate: todayStr,
              nextBillingDate: nextBillingDt,
              generatedCount: c.generatedCount + 1,
            }
          : c
      )
    );

    return {
      ok: true,
      invoice: inv,
      message: `تم إصدار الفاتورة الدورية ${inv.invoiceNumber} وتحديث الاستحقاق القادم إلى ${nextBillingDt}.`,
    };
  };

  const addSupplierPriceEntry = (entry: Omit<SupplierPriceEntry, 'id'>): SupplierPriceEntry => {
    const created: SupplierPriceEntry = {
      ...entry,
      id: `sp-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setSupplierPriceEntries((prev) => [created, ...prev]);
    return created;
  };

  const deleteSupplierPriceEntry = (id: string) => {
    setSupplierPriceEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const quickPurchaseFromSupplier = (params: {
    entryId: string;
    quantity: number;
    paymentMethod: 'cash' | 'credit';
  }): { ok: boolean; invoice?: Invoice; message: string } => {
    const entry = supplierPriceEntries.find((e) => e.id === params.entryId);
    if (!entry) return { ok: false, message: 'عرض سعر المورد غير موجود.' };
    const prod = products.find((p) => p.id === entry.productId);
    if (!prod) return { ok: false, message: 'الصنف غير موجود في المخزون.' };

    const qty = Math.max(1, Number(params.quantity) || entry.minOrderQty || 1);
    const rate = getCurrencyRateInYER(entry.currencyCode);
    const currObj = currencies.find((c) => c.code === entry.currencyCode);
    const symbol = currObj?.symbol || entry.currencyCode;
    const subtotalCurr = Math.round(entry.unitPrice * qty * 100) / 100;
    const wh = warehouses[0];
    const todayStr = new Date().toISOString().split('T')[0];

    const inv = addInvoice({
      type: 'purchase',
      purchaseType: params.paymentMethod === 'cash' ? 'cash' : 'credit',
      paymentMethod: params.paymentMethod === 'cash' ? 'cash' : 'credit',
      partyName: entry.supplierName,
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      currencyCode: entry.currencyCode,
      currencySymbol: symbol,
      exchangeRate: rate,
      date: todayStr,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          unitFactor: 1,
          baseQuantity: qty,
          quantity: qty,
          unitPrice: entry.unitPrice,
          costPrice: entry.unitPrice,
          subtotal: subtotalCurr,
        },
      ],
      subtotal: subtotalCurr,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: subtotalCurr,
      netAmount: subtotalCurr,
      paidAmount: params.paymentMethod === 'cash' ? subtotalCurr : 0,
      remainingAmount: params.paymentMethod === 'cash' ? 0 : subtotalCurr,
      status: params.paymentMethod === 'cash' ? 'paid' : 'pending',
      notes: `أمر توريد مباشر من مقارنة الموردين (${entry.supplierName})`,
    });

    return {
      ok: true,
      invoice: inv,
      message: `تم إصدار فاتورة الشراء ${inv.invoiceNumber} من "${entry.supplierName}" وإضافة (${qty}) ${prod.unit} للمخزون.`,
    };
  };

  // === منظومة شبكة الواي فاي والأجهزة + الاشتراك والوصول عن بُعد ===
  const effectiveMerchantKey = useMemo(() => {
    if (firebaseUser?.uid) return `fb-${firebaseUser.uid}`;
    return subscription.merchantTenantId || 'default-merchant';
  }, [firebaseUser?.uid, subscription.merchantTenantId]);

  // Isolate tenant ID automatically when Google/Firebase user signs in
  useEffect(() => {
    if (!firebaseUser?.uid) return;
    const fbTenant = `fb-${firebaseUser.uid}`;
    setSubscription((prev) =>
      prev.merchantTenantId === fbTenant
        ? prev
        : {
            ...prev,
            merchantTenantId: fbTenant,
            merchantCode: prev.merchantCode || firebaseUser.uid.slice(0, 8).toUpperCase(),
            updatedAt: new Date().toISOString(),
          }
    );
  }, [firebaseUser?.uid]);

  const subscriptionDaysRemaining = useMemo(() => {
    const exp = Date.parse(subscription.expiresAt);
    if (Number.isNaN(exp)) return 0;
    const diffDays = Math.ceil((exp - Date.now()) / (24 * 60 * 60 * 1000));
    return Math.max(0, diffDays);
  }, [subscription.expiresAt]);

  const applyIncomingLanSnapshot = useCallback((snapshot: Record<string, unknown>, senderName?: string) => {
    if (!snapshot || typeof snapshot !== 'object') return;
    notifyRemoteSnapshotVoucherAdditions(snapshot, senderName);
    isApplyingRemoteSyncRef.current = true;
    try {
      if (Array.isArray(snapshot.products)) setProducts(snapshot.products as ProductItem[]);
      if (Array.isArray(snapshot.warehouses)) setWarehouses(snapshot.warehouses as Warehouse[]);
      if (Array.isArray(snapshot.branches) && snapshot.branches.length > 0) setBranches(snapshot.branches as BranchRecord[]);
      if (Array.isArray(snapshot.transfers)) setTransfers(snapshot.transfers as StockTransfer[]);
      if (Array.isArray(snapshot.invoices)) setInvoices(snapshot.invoices as Invoice[]);
      if (Array.isArray(snapshot.vouchers)) setVouchers(snapshot.vouchers as Voucher[]);
      if (Array.isArray(snapshot.accounts)) setAccounts(snapshot.accounts as AccountParty[]);
      if (Array.isArray(snapshot.currencies)) setCurrencies(snapshot.currencies as Currency[]);
      if (Array.isArray(snapshot.systemUsers)) setSystemUsers(snapshot.systemUsers as SystemUserAccount[]);
      if (Array.isArray(snapshot.cashDrawers)) setCashDrawers(snapshot.cashDrawers as CashDrawer[]);
      if (Array.isArray(snapshot.quotes)) setQuotes(snapshot.quotes as CommercialQuote[]);
      if (Array.isArray(snapshot.installments)) setInstallments(snapshot.installments as InstallmentRecord[]);
      if (Array.isArray(snapshot.journalEntries)) setJournalEntries(snapshot.journalEntries as JournalEntry[]);
      if (Array.isArray(snapshot.cashAccountTransfers)) setCashAccountTransfers(snapshot.cashAccountTransfers as CashAccountTransferRecord[]);
      if (Array.isArray(snapshot.openingBalances)) setOpeningBalances(snapshot.openingBalances as OpeningBalanceRecord[]);
      if (Array.isArray(snapshot.stockAdjustmentVouchers)) setStockAdjustmentVouchers(snapshot.stockAdjustmentVouchers as StockAdjustmentVoucher[]);
      if (Array.isArray(snapshot.debitCreditNotes)) setDebitCreditNotes(snapshot.debitCreditNotes as DebitCreditNoteRecord[]);
      if (Array.isArray(snapshot.costCenters)) setCostCenters(snapshot.costCenters as CostCenterRecord[]);
      if (snapshot.storeSettings && typeof snapshot.storeSettings === 'object') {
        setStoreSettings((prev) => ({
          ...prev,
          ...(snapshot.storeSettings as Partial<StoreSettings>),
          defaultBranchName: prev.defaultBranchName,
        }));
      }
      const nowIso = new Date().toISOString();
      setLanConfig((prev) => ({
        ...prev,
        lastLanSyncAt: nowIso,
        lastSyncDirection: 'pull',
      }));
      setLanConnectionMessage(
        senderName
          ? `تم استلام تحديث فوري عبر الشبكة من (${senderName})`
          : 'تمت مزامنة البيانات عبر الشبكة المحلية'
      );
    } finally {
      setTimeout(() => {
        isApplyingRemoteSyncRef.current = false;
      }, 250);
    }
  }, []);

  const refreshLanHostInfo = useCallback(async () => {
    try {
      const resp = await fetch(`/api/lan/info?merchantKey=${encodeURIComponent(effectiveMerchantKey)}`);
      if (!resp.ok) return;
      const data = await resp.json();
      if (data?.ok) {
        setLanHostInfo({
          port: Number(data.port) || 3000,
          hostIps: Array.isArray(data.hostIps) ? data.hostIps : [],
          localUrls: Array.isArray(data.localUrls) ? data.localUrls : [],
          hasPrimaryHost: Boolean(data.hasPrimaryHost),
          connectedCount: Number(data.connectedCount) || 0,
          snapshotVersion: Number(data.snapshotVersion) || 0,
          lastSyncedAt: data.lastSyncedAt || null,
        });
      }
    } catch {
      // Ignore transient network errors when offline
    }
  }, [effectiveMerchantKey]);

  useEffect(() => {
    refreshLanHostInfo();
  }, [refreshLanHostInfo, lanConfig.enabled]);

  // Same-origin multi-tab BroadcastChannel + SSE real-time LAN listener
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const channel =
      typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('tajer_lan_sync_v1') : null;
    lanBroadcastRef.current = channel;

    if (channel) {
      channel.onmessage = (event) => {
        const msg = event.data as {
          type?: string;
          merchantKey?: string;
          senderDeviceId?: string;
          senderDeviceName?: string;
          pairingCode?: string;
          snapshot?: Record<string, unknown>;
        };
        if (!msg || !lanConfig.enabled) return;
        if (msg.merchantKey !== effectiveMerchantKey) return;
        if (msg.senderDeviceId === lanConfig.deviceId) return;
        if (msg.pairingCode && msg.pairingCode !== lanConfig.pairingCode) return;
        if (msg.type === 'workspace:sync' && msg.snapshot) {
          applyIncomingLanSnapshot(msg.snapshot, msg.senderDeviceName);
        }
      };
    }

    if (!lanConfig.enabled) {
      setLanConnectionStatus('disconnected');
      setLanConnectionMessage('المزامنة عبر الواي فاي متوقفة حالياً');
      return () => {
        channel?.close();
        lanBroadcastRef.current = null;
      };
    }

    let cancelled = false;
    let es: EventSource | null = null;
    setLanConnectionStatus('connecting');
    setLanConnectionMessage('جارِ الاتصال بالشبكة المحلية وتسجيل الجهاز...');

    const mergeServerDevices = (serverDevices: Array<Record<string, unknown>>) => {
      if (!Array.isArray(serverDevices)) return;
      setNetworkDevices((prev) => {
        const prevMap = new Map(prev.map((d) => [d.id, d]));
        for (const sd of serverDevices) {
          const id = String(sd.deviceId || '');
          if (!id) continue;
          const permsRaw = (sd.permissions || {}) as Record<string, unknown>;
          prevMap.set(id, {
            id,
            deviceName: String(sd.deviceName || 'جهاز مقترن'),
            roleMode: sd.roleMode === 'secondary' ? 'secondary' : 'primary',
            pairingCode: String(sd.pairingCode || lanConfig.pairingCode),
            localAddress: sd.ipAddress ? String(sd.ipAddress) : undefined,
            platform: 'LAN / Wi-Fi',
            isOnline: sd.status !== 'offline',
            permissions: {
              canSales: permsRaw.canSales !== false,
              canInventory: permsRaw.canInventory !== false,
              canReports: permsRaw.canReports !== false,
              canInvoices: permsRaw.canInvoices !== false,
            },
            lastSyncAt: sd.lastSyncAt ? String(sd.lastSyncAt) : undefined,
            updatedAt: String(sd.lastSeenAt || new Date().toISOString()),
            isCurrentDevice: id === lanConfig.deviceId,
          });
        }
        return Array.from(prevMap.values());
      });
    };

    (async () => {
      try {
        const regRes = await fetch('/api/lan/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            merchantKey: effectiveMerchantKey,
            deviceId: lanConfig.deviceId,
            deviceName: lanConfig.deviceName,
            roleMode: lanConfig.roleMode,
            pairingCode: lanConfig.pairingCode,
            permissions: {
              canSales: true,
              canInventory: true,
              canReports: true,
              canInvoices: true,
            },
          }),
        });
        const regJson = await regRes.json();
        if (cancelled) return;
        if (!regRes.ok || !regJson.ok) {
          setLanConnectionStatus('error');
          setLanConnectionMessage(regJson.error || 'تعذر التحقق من رمز الربط على الشبكة المحلية');
          return;
        }
        mergeServerDevices(regJson.devices || []);
        refreshLanHostInfo();
      } catch {
        if (!cancelled) {
          setLanConnectionStatus('error');
          setLanConnectionMessage('تعذر الوصول لخادم الشبكة المحلية — وضع المزامنة المحلي جاهز');
        }
      }

      if (cancelled || typeof EventSource === 'undefined') return;
      es = new EventSource(
        `/api/lan/events?merchantKey=${encodeURIComponent(effectiveMerchantKey)}&deviceId=${encodeURIComponent(
          lanConfig.deviceId
        )}`
      );

      es.addEventListener('connected', (evt) => {
        if (cancelled) return;
        setLanConnectionStatus('connected');
        setLanConnectionMessage(
          lanConfig.roleMode === 'primary'
            ? 'متصل كجهاز رئيسي ومستعد لاستقبال وبث التحديثات عبر الواي فاي'
            : 'متصل كجهاز فرعي — يتم استقبال التحديثات من الجهاز الرئيسي لحظياً'
        );
        try {
          const payload = JSON.parse((evt as MessageEvent).data);
          if (Array.isArray(payload.devices)) mergeServerDevices(payload.devices);
        } catch {
          // ignore
        }
      });

      es.addEventListener('device:updated', (evt) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse((evt as MessageEvent).data);
          if (Array.isArray(payload.devices)) mergeServerDevices(payload.devices);
        } catch {
          // ignore
        }
      });

      es.addEventListener('device:removed', (evt) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse((evt as MessageEvent).data);
          if (payload.deviceId) {
            setNetworkDevices((prev) => prev.filter((d) => d.id !== payload.deviceId));
          }
        } catch {
          // ignore
        }
      });

      es.addEventListener('workspace:sync', (evt) => {
        if (cancelled) return;
        try {
          const payload = JSON.parse((evt as MessageEvent).data);
          if (payload.senderDeviceId === lanConfig.deviceId) return;
          if (payload.snapshot) {
            applyIncomingLanSnapshot(payload.snapshot, payload.senderDeviceName);
          }
        } catch {
          // ignore
        }
      });

      es.onerror = () => {
        if (cancelled) return;
        setLanConnectionStatus('error');
        setLanConnectionMessage('انقطع الاتصال الفوري المؤقت — يعيد النظام المحاولة تلقائياً');
      };
    })();

    return () => {
      cancelled = true;
      es?.close();
      channel?.close();
      lanBroadcastRef.current = null;
    };
  }, [
    lanConfig.enabled,
    lanConfig.roleMode,
    lanConfig.deviceId,
    lanConfig.deviceName,
    lanConfig.pairingCode,
    effectiveMerchantKey,
    applyIncomingLanSnapshot,
    refreshLanHostInfo,
  ]);

  const refreshCloudWorkspaceNow = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
  }> => {
    const cur = latestSyncRef.current;
    const activeUser = auth.currentUser || cur.firebaseUser;
    if (!isCloudAuthTrusted(activeUser) || !activeUser) {
      return {
        ok: false,
        message: 'يرجى تسجيل الدخول بحساب Google أو Facebook أولاً لتشغيل المزامنة السحابية.',
      };
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setIsOnline(false);
      setPendingCloudSync(true);
      setCloudSyncStatus('offline');
      setLastSynced('يعمل محلياً (مؤجل لحين عودة الإنترنت)');
      return {
        ok: false,
        message: 'أنت غير متصل بالإنترنت حالياً — تم حفظ بياناتك محلياً وستُرفع تلقائياً فور عودة الاتصال.',
      };
    }

    setIsSyncing(true);
    setCloudSyncStatus('syncing');
    setCloudError(null);
    try {
      const uid = activeUser.uid;
      const verifiedSub = await verifyAndSyncMerchantSubscription(uid);
      if (verifiedSub.status === 'expired' || verifiedSub.status === 'pending') {
        setCloudSyncStatus('idle');
        return {
          ok: false,
          message:
            verifiedSub.status === 'expired'
              ? 'اشتراكك السحابي منتهٍ — يرجى تجديد الباقة لتتمكن من المزامنة السحابية.'
              : 'الاشتراك بانتظار التفعيل — يرجى تفعيل الباقة أولاً.',
        };
      }

      const remoteSnap = await fetchWorkspaceSnapshotFromCloud(uid, cur.activeCompanyId);
      const localIsCleanSlate =
        cur.products.length === 0 &&
        cur.invoices.length === 0 &&
        cur.vouchers.length === 0 &&
        cur.accounts.length === 0 &&
        cur.warehouses.length === 0;

      if (
        remoteSnap &&
        remoteSnap.snapshot &&
        (localIsCleanSlate ||
          (remoteSnap.sourceDeviceId !== cur.lanConfig.deviceId &&
            remoteSnap.revision > cur.lastCloudRevision))
      ) {
        isApplyingRemoteSyncRef.current = true;
        try {
          const s = remoteSnap.snapshot;
          const hadOfflineChanges = cur.pendingCloudSync && !localIsCleanSlate;
          if (Array.isArray(s.products)) {
            const r = s.products as ProductItem[];
            setProducts((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.warehouses)) {
            const r = s.warehouses as Warehouse[];
            setWarehouses((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.branches) && s.branches.length > 0) {
            const r = s.branches as BranchRecord[];
            setBranches((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.transfers)) {
            const r = s.transfers as StockTransfer[];
            setTransfers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.invoices)) {
            const r = s.invoices as Invoice[];
            setInvoices((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.vouchers)) {
            const r = s.vouchers as Voucher[];
            setVouchers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.accounts)) {
            const r = s.accounts as AccountParty[];
            setAccounts((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.currencies)) setCurrencies(s.currencies as Currency[]);
          if (Array.isArray(s.systemUsers)) {
            const r = s.systemUsers as SystemUserAccount[];
            setSystemUsers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.cashDrawers)) {
            const r = s.cashDrawers as CashDrawer[];
            setCashDrawers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.quotes)) {
            const r = s.quotes as CommercialQuote[];
            setQuotes((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.installments)) {
            const r = s.installments as InstallmentRecord[];
            setInstallments((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.journalEntries)) {
            const r = s.journalEntries as JournalEntry[];
            setJournalEntries((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.cashAccountTransfers)) {
            const r = s.cashAccountTransfers as CashAccountTransferRecord[];
            setCashAccountTransfers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.openingBalances)) {
            const r = s.openingBalances as OpeningBalanceRecord[];
            setOpeningBalances((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.stockAdjustmentVouchers)) {
            const r = s.stockAdjustmentVouchers as StockAdjustmentVoucher[];
            setStockAdjustmentVouchers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.debitCreditNotes)) {
            const r = s.debitCreditNotes as DebitCreditNoteRecord[];
            setDebitCreditNotes((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.costCenters)) {
            const r = s.costCenters as CostCenterRecord[];
            setCostCenters((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (s.storeSettings && typeof s.storeSettings === 'object') {
            setStoreSettings((prev) => ({
              ...prev,
              ...(s.storeSettings as Partial<StoreSettings>),
              defaultBranchName: prev.defaultBranchName,
            }));
          }
          setLastCloudRevision(remoteSnap.revision);
        } finally {
          setTimeout(() => {
            isApplyingRemoteSyncRef.current = false;
          }, 300);
        }
        const counts = await fetchWorkspaceCountsFromCloud(uid);
        setCloudCounts(counts);
        setPendingCloudSync(false);
        setCloudSyncStatus('synced');
        upsertLinkedGoogleAccount(activeUser, { lastSyncedAt: new Date().toISOString() });
        setLastSynced(`متصل ومتزامن (${new Date().toLocaleTimeString('ar-YE')})`);
        return {
          ok: true,
          message: `تم استلام ومطابقة أحدث بيانات المتجر من السحابة (${remoteSnap.sourceDeviceName || 'جهاز آخر'}).`,
        };
      }

      const nextRev = Math.max(cur.lastCloudRevision, remoteSnap?.revision || 0) + 1;
      const pushRes = await pushWorkspaceSnapshotToCloud(uid, {
        sourceDeviceId: cur.lanConfig.deviceId,
        sourceDeviceName: cur.lanConfig.deviceName,
        revision: nextRev,
        snapshot: buildCompactWorkspaceSnapshot(),
        companyId: cur.activeCompanyId,
      });
      await syncAllWorkspaceToCloud(uid, {
        settings: cur.storeSettings,
        invoices: cur.invoices,
        products: cur.products,
        vouchers: cur.vouchers,
        journalEntries: cur.journalEntries,
        accounts: cur.accounts,
      });
      const counts = await fetchWorkspaceCountsFromCloud(uid);
      setCloudCounts(counts);
      if (pushRes.offline) {
        setPendingCloudSync(true);
        setCloudSyncStatus('offline');
        return {
          ok: false,
          message: 'تعذر الوصول للإنترنت — ستتم المزامنة تلقائياً عند توفر الاتصال.',
        };
      }
      setLastCloudRevision(nextRev);
      setPendingCloudSync(false);
      setCloudSyncStatus('synced');
      upsertLinkedGoogleAccount(activeUser, { lastSyncedAt: new Date().toISOString() });
      setLastSynced(`متصل ومتزامن (${new Date().toLocaleTimeString('ar-YE')})`);
      updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
      return {
        ok: true,
        message: 'تمت مزامنة ورفع جميع بيانات المتجر إلى السحابة بنجاح.',
      };
    } catch (err: any) {
      const msg = formatFriendlySyncError(err);
      setCloudError(msg);
      setCloudSyncStatus(isOnline ? 'error' : 'offline');
      return { ok: false, message: msg };
    } finally {
      setIsSyncing(false);
    }
  }, [buildCompactWorkspaceSnapshot, verifyAndSyncMerchantSubscription, isOnline, upsertLinkedGoogleAccount]);

  // Monitor browser online/offline state & auto-flush queued offline sync when connection returns
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = async () => {
      setIsOnline(true);
      await ensureFirestoreNetwork().catch(() => {});
      if (
        isCloudAuthTrusted(latestSyncRef.current.firebaseUser) &&
        (pendingCloudSync ||
          (latestSyncRef.current.subscription.remoteAccessEnabled &&
            latestSyncRef.current.subscription.autoCloudSync &&
            (latestSyncRef.current.subscription.status === 'active' ||
              latestSyncRef.current.subscription.status === 'trial')))
      ) {
        refreshCloudWorkspaceNow().catch(() => {});
      } else {
        setCloudSyncStatus('idle');
      }
    };
    const handleOffline = () => {
      setIsOnline(false);
      setCloudSyncStatus('offline');
      setLastSynced('يعمل محلياً (دون اتصال بالإنترنت)');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [pendingCloudSync, refreshCloudWorkspaceNow]);

  // Ensure all Firestore real-time listeners unsubscribe cleanly on page unload/tab hide
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const cleanupAll = () => {
      for (const unsub of activeFirestoreUnsubsRef.current) {
        try {
          unsub();
        } catch {
          // ignore cleanup noise
        }
      }
      activeFirestoreUnsubsRef.current = [];
    };
    window.addEventListener('beforeunload', cleanupAll);
    window.addEventListener('pagehide', cleanupAll);
    return () => {
      window.removeEventListener('beforeunload', cleanupAll);
      window.removeEventListener('pagehide', cleanupAll);
      cleanupAll();
    };
  }, []);

  // Firestore real-time subscription status listener (always active when signed in & online)
  useEffect(() => {
    if (!isCloudAuthTrusted(firebaseUser) || !firebaseUser || !isOnline) return;
    const unsubSub = subscribeToSubscriptionFromCloud(firebaseUser.uid, (cloudSub) => {
      if (!cloudSub) return;
      const expTs = cloudSub.expiresAt ? Date.parse(cloudSub.expiresAt) : NaN;
      const isExp = !Number.isNaN(expTs) && expTs < Date.now();
      const nextStatus: SubscriptionStatus = isExp ? 'expired' : cloudSub.status || 'trial';
      setSubscription((prev) => ({
        ...prev,
        ...cloudSub,
        merchantTenantId: `fb-${firebaseUser.uid}`,
        status: nextStatus,
        remoteAccessEnabled:
          nextStatus === 'expired' || nextStatus === 'pending'
            ? false
            : cloudSub.remoteAccessEnabled !== false,
        autoCloudSync:
          nextStatus === 'expired' || nextStatus === 'pending'
            ? false
            : typeof cloudSub.autoCloudSync === 'boolean'
            ? cloudSub.autoCloudSync
            : cloudSub.remoteAccessEnabled !== false,
      }));
      if (nextStatus === 'expired') {
        setSubscriptionCheckMessage(
          `انتهى اشتراك الباقة بتاريخ ${cloudSub.expiresAt || ''} — يرجى التجديد لاستعادة المزامنة السحابية`
        );
      } else if (nextStatus === 'pending') {
        setSubscriptionCheckMessage('الاشتراك بانتظار التفعيل حالياً.');
      } else {
        setSubscriptionCheckMessage(null);
      }
    }, (err) => {
      if (!isFirestoreInternalAssertion(err)) {
        setCloudError(formatFriendlySyncError(err));
      }
    });
    activeFirestoreUnsubsRef.current.push(unsubSub);
    return () => {
      try {
        unsubSub();
      } catch {
        // ignore
      }
      activeFirestoreUnsubsRef.current = activeFirestoreUnsubsRef.current.filter(
        (fn) => fn !== unsubSub
      );
    };
  }, [firebaseUser, isOnline]);

  // Firestore real-time workspace listeners when Remote Cloud Access is enabled & subscription active/trial
  useEffect(() => {
    const canRemoteSync =
      isOnline &&
      isCloudAuthTrusted(firebaseUser) &&
      subscription.remoteAccessEnabled &&
      (subscription.status === 'active' || subscription.status === 'trial');

    if (!canRemoteSync || !firebaseUser) {
      setRemoteLiveStatus((prev) => ({ ...prev, connected: false }));
      return;
    }

    const handleListenerError = (err: unknown) => {
      if (isFirestoreInternalAssertion(err)) {
        setCloudSyncStatus(isOnline ? 'synced' : 'offline');
        return;
      }
      setCloudError(formatFriendlySyncError(err));
      setCloudSyncStatus(isOnline ? 'error' : 'offline');
    };

    const unsubDevices = subscribeToDevicesFromCloud(
      firebaseUser.uid,
      (cloudDevices) => {
        const currentRevoked = cloudDevices.find(
          (cd) => cd.id === lanConfig.deviceId && cd.platform === 'REVOKED'
        );
        if (currentRevoked) {
          signOutFirebase().catch(() => {});
          setCloudCounts(null);
          setSubscriptionCheckMessage(null);
          setCloudSyncStatus('idle');
          setLastSynced('تم تسجيل خروج هذا الجهاز من إدارة الجلسات النشطة');
          setCloudError('تم إغلاق جلسة هذا الجهاز عن بُعد من إعدادات الحساب.');
          return;
        }
        setNetworkDevices((prev) => {
          const map = new Map(prev.map((d) => [d.id, d]));
          for (const cd of cloudDevices) {
            if (cd.platform === 'REVOKED') {
              map.delete(cd.id);
            } else {
              map.set(cd.id, { ...cd, isCurrentDevice: cd.id === lanConfig.deviceId });
            }
          }
          return Array.from(map.values());
        });
      },
      handleListenerError
    );

    const unsubStaff = subscribeToStaffFromCloud(
      firebaseUser.uid,
      (cloudStaff) => {
        if (!cloudStaff.length) return;
        setSystemUsers((prev) => {
          const map = new Map(prev.map((u) => [u.id, u]));
          for (const cs of cloudStaff) {
            const existing = map.get(cs.id);
            if (existing) {
              map.set(cs.id, {
                ...existing,
                fullName: cs.fullName,
                username: cs.username,
                baseRole: cs.roleKey,
                status: cs.status,
                jobTitle: cs.deviceName || existing.jobTitle,
              });
            } else {
              const now = new Date().toISOString();
              map.set(cs.id, {
                id: cs.id,
                fullName: cs.fullName,
                username: cs.username,
                jobTitle: cs.deviceName || '',
                baseRole: cs.roleKey,
                pin: '0000',
                status: cs.status,
                maxDiscountPercent: cs.roleKey === 'admin' ? 100 : cs.roleKey === 'cashier' ? 10 : 0,
                maxInvoiceAmountYER: 0,
                permissions: defaultWorkPermissionsByRole(cs.roleKey),
                createdAt: now,
                updatedAt: now,
              });
            }
          }
          return Array.from(map.values());
        });
      },
      handleListenerError
    );

    const unsubWorkspaceSnap = subscribeToWorkspaceSnapshotFromCloud(
      firebaseUser.uid,
      lanConfig.deviceId,
      (remote) => {
        if (!remote.snapshot) return;
        if (remote.revision <= latestSyncRef.current.lastCloudRevision) return;
        if (latestSyncRef.current.lastCloudRevision > 0) {
          notifyRemoteSnapshotVoucherAdditions(remote.snapshot, remote.sourceDeviceName);
        }
        isApplyingRemoteSyncRef.current = true;
        try {
          const s = remote.snapshot;
          const hadOfflineChanges = latestSyncRef.current.pendingCloudSync;
          if (Array.isArray(s.products)) {
            const r = s.products as ProductItem[];
            setProducts((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.warehouses)) {
            const r = s.warehouses as Warehouse[];
            setWarehouses((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.branches) && s.branches.length > 0) {
            const r = s.branches as BranchRecord[];
            setBranches((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.transfers)) {
            const r = s.transfers as StockTransfer[];
            setTransfers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.invoices)) {
            const r = s.invoices as Invoice[];
            setInvoices((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.vouchers)) {
            const r = s.vouchers as Voucher[];
            setVouchers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.accounts)) {
            const r = s.accounts as AccountParty[];
            setAccounts((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.currencies)) setCurrencies(s.currencies as Currency[]);
          if (Array.isArray(s.systemUsers)) {
            const r = s.systemUsers as SystemUserAccount[];
            setSystemUsers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.cashDrawers)) {
            const r = s.cashDrawers as CashDrawer[];
            setCashDrawers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.quotes)) {
            const r = s.quotes as CommercialQuote[];
            setQuotes((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.installments)) {
            const r = s.installments as InstallmentRecord[];
            setInstallments((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.journalEntries)) {
            const r = s.journalEntries as JournalEntry[];
            setJournalEntries((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.cashAccountTransfers)) {
            const r = s.cashAccountTransfers as CashAccountTransferRecord[];
            setCashAccountTransfers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.openingBalances)) {
            const r = s.openingBalances as OpeningBalanceRecord[];
            setOpeningBalances((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.stockAdjustmentVouchers)) {
            const r = s.stockAdjustmentVouchers as StockAdjustmentVoucher[];
            setStockAdjustmentVouchers((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.debitCreditNotes)) {
            const r = s.debitCreditNotes as DebitCreditNoteRecord[];
            setDebitCreditNotes((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (Array.isArray(s.costCenters)) {
            const r = s.costCenters as CostCenterRecord[];
            setCostCenters((prev) => (hadOfflineChanges ? mergeById(prev, r) : r));
          }
          if (s.storeSettings && typeof s.storeSettings === 'object') {
            setStoreSettings((prev) => ({
              ...prev,
              ...(s.storeSettings as Partial<StoreSettings>),
              defaultBranchName: prev.defaultBranchName,
            }));
          }
          setLastCloudRevision(remote.revision);
          setCloudError(null);
          setCloudSyncStatus('synced');
          setLastSynced(
            `تحديث لحظي من ${remote.sourceDeviceName || 'جهاز آخر'} (${new Date().toLocaleTimeString('ar-YE')})`
          );
        } finally {
          setTimeout(() => {
            isApplyingRemoteSyncRef.current = false;
          }, 300);
        }
      },
      handleListenerError,
      activeCompanyId
    );

    const unsubRemoteWorkspace = subscribeToRemoteWorkspaceChanges(
      firebaseUser.uid,
      (counts) => {
        setRemoteLiveStatus({
          connected: true,
          invoicesCount: counts.invoicesCount,
          itemsCount: counts.itemsCount,
          lastEventAt: new Date().toLocaleTimeString('ar-YE'),
        });
      },
      handleListenerError
    );

    const unsubs = [unsubDevices, unsubStaff, unsubWorkspaceSnap, unsubRemoteWorkspace];
    activeFirestoreUnsubsRef.current.push(...unsubs);

    return () => {
      for (const fn of unsubs) {
        try {
          fn();
        } catch {
          // ignore teardown errors
        }
      }
      activeFirestoreUnsubsRef.current = activeFirestoreUnsubsRef.current.filter(
        (fn) => !unsubs.includes(fn)
      );
    };
  }, [
    firebaseUser,
    activeCompanyId,
    subscription.remoteAccessEnabled,
    subscription.status,
    lanConfig.deviceId,
    isOnline,
  ]);

  // Debounced auto-push workspace snapshot to Cloud Firestore (queues offline if disconnected)
  useEffect(() => {
    if (!isCloudAuthTrusted(firebaseUser) || !firebaseUser) return;
    if (!subscription.remoteAccessEnabled || !subscription.autoCloudSync) return;
    if (subscription.status !== 'active' && subscription.status !== 'trial') return;
    if (isApplyingRemoteSyncRef.current) return;

    if (!isOnline) {
      setPendingCloudSync(true);
      setCloudSyncStatus('offline');
      return;
    }

    const timer = setTimeout(async () => {
      if (isApplyingRemoteSyncRef.current) return;
      const cur = latestSyncRef.current;
      const nextRev = cur.lastCloudRevision + 1;
      setCloudSyncStatus('syncing');
      try {
        const res = await pushWorkspaceSnapshotToCloud(firebaseUser.uid, {
          sourceDeviceId: cur.lanConfig.deviceId,
          sourceDeviceName: cur.lanConfig.deviceName,
          revision: nextRev,
          snapshot: buildCompactWorkspaceSnapshot(),
          companyId: cur.activeCompanyId,
        });
        if (res.offline) {
          setPendingCloudSync(true);
          setCloudSyncStatus('offline');
        } else if (res.ok) {
          setLastCloudRevision(nextRev);
          setPendingCloudSync(false);
          setCloudSyncStatus('synced');
          setLastSynced(`متصل ومتزامن (${new Date().toLocaleTimeString('ar-YE')})`);
        }
      } catch {
        setPendingCloudSync(true);
        setCloudSyncStatus('error');
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [
    firebaseUser,
    activeCompanyId,
    subscription.remoteAccessEnabled,
    subscription.autoCloudSync,
    subscription.status,
    isOnline,
    products,
    warehouses,
    branches,
    transfers,
    invoices,
    vouchers,
    accounts,
    currencies,
    systemUsers,
    storeSettings,
    cashDrawers,
    quotes,
    installments,
    journalEntries,
    cashAccountTransfers,
    openingBalances,
    stockAdjustmentVouchers,
    debitCreditNotes,
    costCenters,
    buildCompactWorkspaceSnapshot,
  ]);

  // Live device branch & active user heartbeat in Cloud Firestore for Manager multi-branch dashboard
  useEffect(() => {
    if (!isCloudAuthTrusted(firebaseUser) || !firebaseUser) return;
    if (!isOnline || !subscription.remoteAccessEnabled) return;
    if (subscription.status !== 'active' && subscription.status !== 'trial') return;
    const nowIso = new Date().toISOString();
    const devicePayload: NetworkDeviceRecord = {
      id: lanConfig.deviceId,
      deviceName: lanConfig.deviceName,
      roleMode: lanConfig.roleMode,
      pairingCode: lanConfig.pairingCode,
      localAddress: 'Cloud / Web',
      platform:
        typeof navigator !== 'undefined' && /Mobi|Android|iPhone/i.test(navigator.userAgent)
          ? 'Mobile Web'
          : 'Desktop Web',
      isOnline: true,
      isCurrentDevice: true,
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      activeUserName: securitySettings.activeUserName || 'مدير النظام',
      permissions: { canSales: true, canInventory: true, canReports: true, canInvoices: true },
      lastSyncAt: nowIso,
      updatedAt: nowIso,
    };
    setNetworkDevices((prev) => {
      const existingIdx = prev.findIndex((d) => d.id === devicePayload.id);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = { ...next[existingIdx], ...devicePayload };
        return next;
      }
      return [devicePayload, ...prev];
    });
    upsertDeviceInCloud(firebaseUser.uid, devicePayload).catch(() => {});
  }, [
    firebaseUser,
    isOnline,
    subscription.remoteAccessEnabled,
    subscription.status,
    lanConfig.deviceId,
    lanConfig.deviceName,
    lanConfig.roleMode,
    lanConfig.pairingCode,
    activeBranch.id,
    activeBranch.name,
    securitySettings.activeUserName,
  ]);

  const updateLanConfig = (updates: Partial<LanNetworkConfig>) => {
    setLanConfig((prev) => ({ ...prev, ...updates }));
  };

  const addOrPairNetworkDevice = async (params: {
    deviceName: string;
    roleMode: DeviceSyncRole;
    pairingCode: string;
    localAddress?: string;
    permissions?: Partial<NetworkDevicePermissions>;
  }): Promise<{ ok: boolean; device?: NetworkDeviceRecord; message: string }> => {
    const cleanName = params.deviceName.trim();
    const cleanCode = params.pairingCode.trim() || lanConfig.pairingCode;
    if (!cleanName) {
      return { ok: false, message: 'يرجى إدخال اسم الجهاز قبل الإضافة.' };
    }
    if (cleanCode.length < 4) {
      return { ok: false, message: 'يجب أن يتكون رمز الربط من 4 أحرف/أرقام على الأقل.' };
    }
    if (networkDevices.length >= subscription.maxDevices) {
      return {
        ok: false,
        message: `تم بلوغ الحد الأقصى للأجهزة في الباقة الحالية (${subscription.maxDevices} أجهزة). قم بترقية الاشتراك لإضافة المزيد.`,
      };
    }

    const nowIso = new Date().toISOString();
    const newDevice: NetworkDeviceRecord = {
      id: `dev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
      deviceName: cleanName,
      roleMode: params.roleMode,
      pairingCode: cleanCode,
      localAddress: params.localAddress?.trim() || lanHostInfo?.localUrls?.[0] || 'LAN',
      platform: 'Wi-Fi POS',
      isOnline: true,
      permissions: {
        canSales: params.permissions?.canSales !== false,
        canInventory: params.permissions?.canInventory !== false,
        canReports: params.permissions?.canReports !== false,
        canInvoices: params.permissions?.canInvoices !== false,
      },
      lastSyncAt: nowIso,
      updatedAt: nowIso,
    };

    try {
      await fetch('/api/lan/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantKey: effectiveMerchantKey,
          deviceId: newDevice.id,
          deviceName: newDevice.deviceName,
          roleMode: newDevice.roleMode,
          pairingCode: newDevice.pairingCode,
          permissions: newDevice.permissions,
        }),
      });
    } catch {
      // keep local entry if offline
    }

    setNetworkDevices((prev) => [newDevice, ...prev.filter((d) => d.id !== newDevice.id)]);

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser && subscription.remoteAccessEnabled) {
      upsertDeviceInCloud(firebaseUser.uid, newDevice).catch(() => {});
    }

    addAuditLog({
      actionType: 'network_sync',
      entityType: 'system',
      entityRef: newDevice.deviceName,
      description: `إضافة/إقران جهاز على الشبكة (${newDevice.deviceName}) بوضع ${
        newDevice.roleMode === 'primary' ? 'جهاز رئيسي' : 'جهاز فرعي'
      }`,
      severity: 'normal',
    });

    return { ok: true, device: newDevice, message: `تم ربط الجهاز "${newDevice.deviceName}" بنجاح.` };
  };

  const updateNetworkDevicePermissions = async (
    deviceId: string,
    permissions: NetworkDevicePermissions
  ) => {
    const nowIso = new Date().toISOString();
    const existingTarget = networkDevices.find((d) => d.id === deviceId) || null;
    const updatedDevice: NetworkDeviceRecord | null = existingTarget
      ? { ...existingTarget, permissions, updatedAt: nowIso }
      : null;

    setNetworkDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, permissions, updatedAt: nowIso } : d))
    );

    try {
      await fetch(`/api/lan/device/${encodeURIComponent(deviceId)}/permissions`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantKey: effectiveMerchantKey,
          permissions,
        }),
      });
    } catch {
      // ignore offline
    }

    if (updatedDevice && isCloudAuthTrusted(firebaseUser) && firebaseUser && subscription.remoteAccessEnabled) {
      upsertDeviceInCloud(firebaseUser.uid, updatedDevice).catch(() => {});
    }

    addAuditLog({
      actionType: 'security_change',
      entityType: 'system',
      entityRef: deviceId,
      description: `تعديل صلاحيات الشبكة للجهاز (${updatedDevice?.deviceName || deviceId})`,
      severity: 'normal',
    });
  };

  const removeNetworkDevice = async (deviceId: string) => {
    const target = networkDevices.find((d) => d.id === deviceId);
    setNetworkDevices((prev) => prev.filter((d) => d.id !== deviceId));

    try {
      await fetch(
        `/api/lan/device/${encodeURIComponent(deviceId)}?merchantKey=${encodeURIComponent(
          effectiveMerchantKey
        )}`,
        { method: 'DELETE' }
      );
    } catch {
      // ignore
    }

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      deleteDeviceFromCloud(firebaseUser.uid, deviceId).catch(() => {});
    }

    if (target) {
      addAuditLog({
        actionType: 'network_sync',
        entityType: 'system',
        entityRef: target.deviceName,
        description: `فصل وإزالة الجهاز "${target.deviceName}" من شبكة الأجهزة`,
        severity: 'warning',
      });
    }
  };

  const triggerLanSyncNow = async (
    direction: 'push' | 'pull' = 'push'
  ): Promise<{ ok: boolean; message: string }> => {
    const nowIso = new Date().toISOString();
    if (direction === 'pull') {
      try {
        const res = await fetch(
          `/api/lan/state?merchantKey=${encodeURIComponent(
            effectiveMerchantKey
          )}&pairingCode=${encodeURIComponent(lanConfig.pairingCode)}`
        );
        const data = await res.json();
        if (!res.ok || !data.ok) {
          return { ok: false, message: data.error || 'تعذر سحب البيانات من الجهاز الرئيسي.' };
        }
        if (data.snapshot) {
          applyIncomingLanSnapshot(data.snapshot, 'الجهاز الرئيسي');
          return { ok: true, message: 'تم استلام أحدث نسخة من بيانات الجهاز الرئيسي بنجاح.' };
        }
        return {
          ok: true,
          message: 'تم الاتصال بنجاح، ولا توجد نسخة مرسلة من الجهاز الرئيسي بعد.',
        };
      } catch {
        return { ok: false, message: 'تعذر الوصول لخادم الشبكة المحلية.' };
      }
    }

    const snapshotPayload: Record<string, unknown> = {
      products,
      warehouses,
      branches,
      transfers,
      invoices,
      vouchers,
      accounts,
      currencies,
      systemUsers,
      cashDrawers,
      journalEntries,
      storeSettings,
    };

    try {
      const resp = await fetch('/api/lan/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantKey: effectiveMerchantKey,
          senderDeviceId: lanConfig.deviceId,
          senderDeviceName: lanConfig.deviceName,
          pairingCode: lanConfig.pairingCode,
          snapshot: snapshotPayload,
          updatedAt: nowIso,
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.ok) {
        return { ok: false, message: data.error || 'فشل إرسال المزامنة عبر الشبكة المحلية.' };
      }

      lanBroadcastRef.current?.postMessage({
        type: 'workspace:sync',
        merchantKey: effectiveMerchantKey,
        senderDeviceId: lanConfig.deviceId,
        senderDeviceName: lanConfig.deviceName,
        pairingCode: lanConfig.pairingCode,
        snapshot: snapshotPayload,
      });

      setLanConfig((prev) => ({
        ...prev,
        enabled: true,
        lastLanSyncAt: nowIso,
        lastSyncDirection: 'push',
      }));
      setLanConnectionStatus('connected');
      setLanConnectionMessage(`آخر مزامنة ناجحة (${new Date().toLocaleTimeString('ar-YE')})`);
      refreshLanHostInfo();

      return {
        ok: true,
        message: `تمت مزامنة البيانات عبر الشبكة المحلية بنجاح (إصدار #${data.snapshotVersion}).`,
      };
    } catch {
      return { ok: false, message: 'تعذر إرسال حزمة المزامنة عبر خادم الشبكة المحلية.' };
    }
  };

  // Auto-broadcast workspace deltas on LAN when enabled in primary mode
  useEffect(() => {
    if (!lanConfig.enabled || lanConfig.roleMode !== 'primary') return;
    if (isApplyingRemoteSyncRef.current) return;
    const t = setTimeout(() => {
      if (isApplyingRemoteSyncRef.current) return;
      const snapshotPayload = {
        products,
        warehouses,
        branches,
        transfers,
        invoices,
        vouchers,
        accounts,
        currencies,
        systemUsers,
        cashDrawers,
        journalEntries,
        storeSettings,
      };
      fetch('/api/lan/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          merchantKey: effectiveMerchantKey,
          senderDeviceId: lanConfig.deviceId,
          senderDeviceName: lanConfig.deviceName,
          pairingCode: lanConfig.pairingCode,
          snapshot: snapshotPayload,
          updatedAt: new Date().toISOString(),
        }),
      }).catch(() => {});
      lanBroadcastRef.current?.postMessage({
        type: 'workspace:sync',
        merchantKey: effectiveMerchantKey,
        senderDeviceId: lanConfig.deviceId,
        senderDeviceName: lanConfig.deviceName,
        pairingCode: lanConfig.pairingCode,
        snapshot: snapshotPayload,
      });
    }, 1200);
    return () => clearTimeout(t);
  }, [
    lanConfig.enabled,
    lanConfig.roleMode,
    lanConfig.deviceId,
    lanConfig.deviceName,
    lanConfig.pairingCode,
    effectiveMerchantKey,
    products,
    warehouses,
    branches,
    transfers,
    invoices,
    vouchers,
    accounts,
    currencies,
    systemUsers,
    cashDrawers,
    journalEntries,
    storeSettings,
  ]);

  const PLAN_CATALOG: Record<
    SubscriptionPlanType,
    { days: number; maxDevices: number; prices: Record<'YER' | 'SAR' | 'USD', number> }
  > = {
    trial: { days: 14, maxDevices: 5, prices: { YER: 0, SAR: 0, USD: 0 } },
    monthly: { days: 30, maxDevices: 5, prices: { YER: 15000, SAR: 100, USD: 27 } },
    annual: { days: 365, maxDevices: 15, prices: { YER: 150000, SAR: 1000, USD: 270 } },
    enterprise: { days: 365, maxDevices: 50, prices: { YER: 280000, SAR: 1850, USD: 500 } },
  };

  const activateOrRenewSubscription = async (params: {
    planType: SubscriptionPlanType;
    currencyCode: 'YER' | 'SAR' | 'USD';
    activationCode?: string;
    maxDevices?: number;
  }): Promise<{ ok: boolean; message: string }> => {
    const meta = PLAN_CATALOG[params.planType];
    const cleanCode = (params.activationCode || '').trim().toUpperCase();
    if (cleanCode && cleanCode.length < 6) {
      return { ok: false, message: 'كود التفعيل غير صالح (يجب أن يكون 6 أحرف/أرقام على الأقل).' };
    }

    const now = new Date();
    const baseTime =
      subscription.status === 'active' && Date.parse(subscription.expiresAt) > now.getTime()
        ? Date.parse(subscription.expiresAt)
        : now.getTime();
    const nextExpiry = new Date(baseTime + meta.days * 24 * 60 * 60 * 1000);

    const nextSub: MerchantSubscriptionRecord = {
      ...subscription,
      merchantTenantId: effectiveMerchantKey,
      planType: params.planType,
      status: params.planType === 'trial' ? 'trial' : 'active',
      currencyCode: params.currencyCode,
      priceAmount: meta.prices[params.currencyCode],
      maxDevices: params.maxDevices || meta.maxDevices,
      remoteAccessEnabled: params.planType === 'trial' ? subscription.remoteAccessEnabled : true,
      autoCloudSync: params.planType === 'trial' ? subscription.autoCloudSync : true,
      startedAt: subscription.startedAt || now.toISOString().split('T')[0],
      expiresAt: nextExpiry.toISOString().split('T')[0],
      activationRef: cleanCode || `TJ-${Date.now().toString(36).toUpperCase()}`,
      updatedAt: now.toISOString(),
    };

    setSubscription(nextSub);
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      await saveSubscriptionToCloud(firebaseUser.uid, nextSub).catch(() => {});
    }

    addAuditLog({
      actionType: 'subscription_update',
      entityType: 'system',
      entityRef: nextSub.planType,
      description: `تجديد/تفعيل اشتراك الباقة (${params.planType}) بالعملة (${params.currencyCode}) حتى ${nextSub.expiresAt}`,
      severity: 'normal',
      amount: nextSub.priceAmount,
    });

    return {
      ok: true,
      message: `تم تفعيل الباقة بنجاح حتى تاريخ ${nextSub.expiresAt} (${nextSub.maxDevices} أجهزة).`,
    };
  };

  const updateSubscriptionCurrency = async (currencyCode: 'YER' | 'SAR' | 'USD') => {
    const meta = PLAN_CATALOG[subscription.planType];
    const nextSub: MerchantSubscriptionRecord = {
      ...subscription,
      currencyCode,
      priceAmount: meta.prices[currencyCode],
      updatedAt: new Date().toISOString(),
    };
    setSubscription(nextSub);
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      await saveSubscriptionToCloud(firebaseUser.uid, nextSub).catch(() => {});
    }
  };

  const toggleRemoteCloudAccess = async (
    enabled: boolean
  ): Promise<{ ok: boolean; message: string }> => {
    if (enabled && subscription.status === 'expired') {
      return {
        ok: false,
        message: 'الاشتراك منتهٍ حالياً. يرجى تجديد الباقة أولاً لتفعيل المزامنة السحابية عن بُعد.',
      };
    }
    const nextSub: MerchantSubscriptionRecord = {
      ...subscription,
      remoteAccessEnabled: enabled,
      autoCloudSync: enabled,
      updatedAt: new Date().toISOString(),
    };
    setSubscription(nextSub);
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      await saveSubscriptionToCloud(firebaseUser.uid, nextSub).catch(() => {});
      if (enabled) {
        await triggerSync();
      }
    }
    addAuditLog({
      actionType: 'subscription_update',
      entityType: 'system',
      entityRef: 'remote-cloud',
      description: enabled
        ? 'تفعيل الوصول والمزامنة السحابية من خارج المحل والبلد'
        : 'إيقاف الوصول والمزامنة السحابية عن بُعد',
      severity: 'normal',
    });
    return {
      ok: true,
      message: enabled
        ? isCloudAuthTrusted(firebaseUser)
          ? 'تم تفعيل المزامنة السحابية والوصول عن بُعد وربطها بحساب التاجر المعزول.'
          : 'تم تفعيل الخيار — سجّل الدخول بحساب Google أو Facebook لبدء المزامنة السحابية فوراً.'
        : 'تم إيقاف المزامنة السحابية عن بُعد.',
    };
  };

  const toggleAutoCloudSync = async (
    enabled: boolean
  ): Promise<{ ok: boolean; message: string }> => {
    if (enabled && subscription.status === 'expired') {
      return {
        ok: false,
        message: 'الاشتراك منتهٍ حالياً — يرجى تجديد الباقة أولاً لتفعيل المزامنة التلقائية.',
      };
    }
    const nextSub: MerchantSubscriptionRecord = {
      ...subscription,
      remoteAccessEnabled: enabled ? true : subscription.remoteAccessEnabled,
      autoCloudSync: enabled,
      updatedAt: new Date().toISOString(),
    };
    setSubscription(nextSub);
    if (isCloudAuthTrusted(firebaseUser) && firebaseUser) {
      await saveSubscriptionToCloud(firebaseUser.uid, nextSub).catch(() => {});
      if (enabled) {
        await refreshCloudWorkspaceNow().catch(() => {});
      }
    }
    addAuditLog({
      actionType: 'subscription_update',
      entityType: 'system',
      entityRef: 'auto-sync',
      description: enabled
        ? 'ضبط وضع المزامنة السحابية: تلقائي لحظي'
        : 'ضبط وضع المزامنة السحابية: يدوي حسب الطلب',
      severity: 'normal',
    });
    return {
      ok: true,
      message: enabled
        ? 'تم تفعيل المزامنة السحابية التلقائية فور كل عملية.'
        : 'تم التحويل إلى وضع المزامنة اليدوية — استخدم زر "مزامنة البيانات الآن" متى شئت.',
    };
  };

  const activeAuthProvider = useMemo(() => resolveAuthProviderId(firebaseUser), [firebaseUser]);

  const effectiveAvatarUrl = useMemo(() => {
    void profileRevision;
    return storeSettings.accountAvatarDataUrl || auth.currentUser?.photoURL || firebaseUser?.photoURL || null;
  }, [storeSettings.accountAvatarDataUrl, firebaseUser?.photoURL, profileRevision]);

  const effectiveDisplayName = useMemo(() => {
    void profileRevision;
    return (
      auth.currentUser?.displayName ||
      firebaseUser?.displayName ||
      storeSettings.merchantName ||
      'تاجر سوفت'
    );
  }, [firebaseUser?.displayName, storeSettings.merchantName, profileRevision]);

  const unlockSettingsWithPin = (pin: string): boolean => {
    if (verifyAdminPin(pin)) {
      setSettingsUnlocked(true);
      return true;
    }
    return false;
  };

  const lockSettingsPanel = () => {
    setSettingsUnlocked(false);
  };

  const updatePersonalAccount = async (params: {
    displayName?: string;
    avatarFile?: File | null;
  }): Promise<{ ok: boolean; message: string }> => {
    const cleanName = params.displayName?.trim();
    if (!firebaseUser) {
      return { ok: false, message: 'يرجى تسجيل الدخول بحساب Google أولاً لتحديث بيانات الحساب الشخصي.' };
    }
    try {
      const res = await updateFirebaseAccountProfile({
        displayName: cleanName,
        avatarFile: params.avatarFile,
      });
      const settingsUpdates: Partial<StoreSettings> = {};
      if (res.displayName) {
        settingsUpdates.merchantName = res.displayName;
      }
      if (res.uploadedToStorage && res.photoURL) {
        settingsUpdates.accountAvatarDataUrl = res.photoURL;
      } else if (res.localDataUrl) {
        settingsUpdates.accountAvatarDataUrl = res.localDataUrl;
      }
      if (Object.keys(settingsUpdates).length > 0) {
        updateStoreSettings(settingsUpdates);
      }
      setProfileRevision((v) => v + 1);
      addAuditLog({
        actionType: 'security_change',
        entityType: 'system',
        entityRef: firebaseUser.email || firebaseUser.uid,
        description: `تحديث بيانات الحساب الشخصي (${res.displayName || 'الصورة الشخصية'}) ومزامنتها عبر الأجهزة`,
        severity: 'normal',
      });
      return {
        ok: true,
        message: 'تم حفظ بيانات الحساب الشخصي ومزامنتها عبر كافة أجهزتك بنجاح.',
      };
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error && !isFirestoreInternalAssertion(err)
          ? err.message
          : formatFriendlySyncError(err),
      };
    }
  };

  const revokeDeviceSession = async (
    deviceId: string
  ): Promise<{ ok: boolean; message: string }> => {
    const target = networkDevices.find((d) => d.id === deviceId);
    if (deviceId === lanConfig.deviceId) {
      await signOutGoogle();
      return { ok: true, message: 'تم تسجيل خروج هذا الجهاز بنجاح.' };
    }

    if (isCloudAuthTrusted(firebaseUser) && firebaseUser && target) {
      await upsertDeviceInCloud(firebaseUser.uid, {
        ...target,
        isOnline: false,
        platform: 'REVOKED',
        updatedAt: new Date().toISOString(),
      }).catch(() => {});
      setTimeout(() => {
        deleteDeviceFromCloud(firebaseUser.uid, deviceId).catch(() => {});
      }, 2500);
    }

    setNetworkDevices((prev) => prev.filter((d) => d.id !== deviceId));
    try {
      await fetch(
        `/api/lan/device/${encodeURIComponent(deviceId)}?merchantKey=${encodeURIComponent(
          effectiveMerchantKey
        )}`,
        { method: 'DELETE' }
      );
    } catch {
      // ignore offline
    }

    addAuditLog({
      actionType: 'security_change',
      entityType: 'system',
      entityRef: target?.deviceName || deviceId,
      description: `تسجيل خروج الجلسة النشطة للجهاز "${target?.deviceName || deviceId}" عن بُعد`,
      severity: 'warning',
    });

    return {
      ok: true,
      message: `تم تسجيل خروج الجهاز "${target?.deviceName || deviceId}" وإنهاء جلسته عن بُعد.`,
    };
  };

  // =========================================================================
  // الأرصدة الافتتاحية الموحدة (مخازن/أصناف + عملاء/موردين + صناديق/حسابات)
  // =========================================================================
  const recordOpeningBalanceBatch: AppContextType['recordOpeningBalanceBatch'] = (params) => {
    const validLines = params.lines.filter((l) => (Number(l.amount) || 0) > 0 || (params.category === 'inventory' && (Number(l.quantity) || 0) >= 0 && (Number(l.amount) || 0) >= 0));
    const nonZeroLines = validLines.filter((l) =>
      params.category === 'inventory'
        ? (Number(l.quantity) || 0) > 0 || (Number(l.unitCost) || 0) > 0
        : (Number(l.amount) || 0) > 0
    );
    if (nonZeroLines.length === 0) {
      return { ok: false, message: 'يرجى إدخال سطر واحد صحيح على الأقل برصيد أو كمية افتتاحية.' };
    }

    const currCode: CurrencyCode = params.currencyCode || 'YER';
    const currSym = currCode === 'SAR' ? 'ر.س' : currCode === 'USD' ? '$' : 'ر.ي';
    const effRate = currCode === 'YER' ? 1 : Math.max(0.01, params.exchangeRate || getCurrencyRateInYER(currCode));
    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const resolvedBranch =
      (params.branchId ? branches.find((b) => b.id === params.branchId) : undefined) ||
      (params.branchName ? branches.find((b) => b.name === params.branchName) : undefined) ||
      activeBranch;
    const branchId = resolvedBranch.id;
    const branchName = params.branchName || resolvedBranch.name;
    const fiscalYear = params.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();
    const docNumber = `OPN-${fiscalYear}-${String(openingBalances.length + 101).padStart(4, '0')}`;

    const normalizedLines = nonZeroLines.map((l) => {
      const amt = Number(l.amount) || 0;
      const amtYER = Math.round(amt * effRate * 100) / 100;
      return {
        ...l,
        currencyCode: currCode,
        currencySymbol: currSym,
        exchangeRate: effRate,
        amountBaseYER: amtYER,
      };
    });

    const totalBaseYER = Math.round(normalizedLines.reduce((s, l) => s + l.amountBaseYER, 0) * 100) / 100;

    if (params.category === 'inventory') {
      const qtyMap = new Map<string, { qty: number; unitCostYER: number }>();
      normalizedLines.forEach((l) => {
        const qty = Math.max(0, Number(l.quantity) || 0);
        const rawCost = Number(l.unitCost) || 0;
        const unitCostYER = Math.round(rawCost * effRate * 100) / 100;
        qtyMap.set(l.targetId, { qty, unitCostYER });
      });

      setProducts((prev) =>
        prev.map((p) => {
          const item = qtyMap.get(p.id);
          if (!item) return p;
          const nextQty = params.mode === 'set' ? item.qty : Math.max(0, p.quantity + item.qty);
          const nextCost = item.unitCostYER > 0 ? item.unitCostYER : p.costPrice;
          return {
            ...p,
            quantity: nextQty,
            costPrice: nextCost,
            inboundQty: params.mode === 'set' ? item.qty : (p.inboundQty ?? p.quantity) + item.qty,
          };
        })
      );
    } else if (params.category === 'customer' || params.category === 'supplier') {
      const accMap = new Map<string, { amtYER: number; nature: 'debit' | 'credit' }>();
      normalizedLines.forEach((l) => {
        accMap.set(l.targetId, { amtYER: l.amountBaseYER, nature: l.nature });
      });
      setAccounts((prev) =>
        prev.map((acc) => {
          const item = accMap.get(acc.id);
          if (!item) return acc;
          const signedYER = item.nature === 'credit' ? item.amtYER : -item.amtYER;
          const nextBal = params.mode === 'set' ? signedYER : acc.balance + signedYER;
          return { ...acc, balance: Math.round(nextBal * 100) / 100 };
        })
      );
    } else if (params.category === 'drawer') {
      const drwMap = new Map<string, { amt: number; amtYER: number; nature: 'debit' | 'credit' }>();
      normalizedLines.forEach((l) => {
        drwMap.set(l.targetId, { amt: l.amount, amtYER: l.amountBaseYER, nature: l.nature });
      });
      const resolveDrwCurr = (d: CashDrawer): CurrencyCode => {
        if (d.currencyCode === 'SAR' || d.currencySymbol?.includes('سعودي') || d.currencySymbol === 'ر.س') return 'SAR';
        if (d.currencyCode === 'USD' || d.currencySymbol?.includes('دولار') || d.currencySymbol === '$') return 'USD';
        return (d.currencyCode as CurrencyCode) || 'YER';
      };
      setCashDrawers((prev) =>
        prev.map((d) => {
          const item = drwMap.get(d.id);
          if (!item) return d;
          const drwCurr = resolveDrwCurr(d);
          const drwRate = Math.max(0.01, getCurrencyRateInYER(drwCurr));
          const valInDrw =
            drwCurr === currCode ? item.amt : Math.round((item.amtYER / drwRate) * 100) / 100;
          const signedVal = item.nature === 'debit' ? valInDrw : -valInDrw;
          const nextCurrent = params.mode === 'set' ? signedVal : d.currentBalance + signedVal;
          const nextOpen = params.mode === 'set' ? signedVal : d.openingBalance + signedVal;
          return {
            ...d,
            openingBalance: Math.round(nextOpen * 100) / 100,
            currentBalance: Math.round(nextCurrent * 100) / 100,
          };
        })
      );
      setAccounts((prev) =>
        prev.map((acc) => {
          const item = normalizedLines.find((l) => l.targetName === acc.name || l.targetId === acc.id);
          if (!item) return acc;
          const signedYER = item.nature === 'debit' ? item.amountBaseYER : -item.amountBaseYER;
          const nextBal = params.mode === 'set' ? signedYER : acc.balance + signedYER;
          return { ...acc, balance: Math.round(nextBal * 100) / 100 };
        })
      );
    } else if (params.category === 'account') {
      const accMap = new Map<string, { amtYER: number; nature: 'debit' | 'credit' }>();
      normalizedLines.forEach((l) => accMap.set(l.targetId, { amtYER: l.amountBaseYER, nature: l.nature }));
      setAccounts((prev) =>
        prev.map((acc) => {
          const item = accMap.get(acc.id);
          if (!item) return acc;
          const isAssetTreasury = acc.type === 'treasury' || acc.type === 'bank';
          const signedYER = isAssetTreasury
            ? item.nature === 'debit'
              ? item.amtYER
              : -item.amtYER
            : item.nature === 'credit'
            ? item.amtYER
            : -item.amtYER;
          const nextBal = params.mode === 'set' ? signedYER : acc.balance + signedYER;
          return { ...acc, balance: Math.round(nextBal * 100) / 100 };
        })
      );
    }

    const journalLines: JournalEntry['lines'] = [];
    if (totalBaseYER > 0) {
      normalizedLines.forEach((l) => {
        if (l.amountBaseYER <= 0) return;
        const isDebit = l.nature === 'debit';
        journalLines.push({
          accountId: params.category === 'inventory' ? 'inv-stock' : l.targetId,
          accountName: params.category === 'inventory' ? `المخزون الافتتاحي — ${l.targetName}` : l.targetName,
          debit: isDebit ? l.amountBaseYER : 0,
          credit: !isDebit ? l.amountBaseYER : 0,
          description: `رصيد افتتاحي (${l.amount.toLocaleString('en-US')} ${currSym})`,
        });
        journalLines.push({
          accountId: 'acc-opening-contra',
          accountName: 'الأرصدة الافتتاحية المدورة / رأس المال',
          debit: !isDebit ? l.amountBaseYER : 0,
          credit: isDebit ? l.amountBaseYER : 0,
          description: `طرف موازي لرصيد افتتاحي (${l.targetName})`,
        });
      });
    }

    let jeNumber: string | undefined;
    if (journalLines.length > 0 && storeSettings.autoPostJournalEntries !== false) {
      const catLabel =
        params.category === 'inventory'
          ? 'المخازن والأصناف'
          : params.category === 'customer'
          ? 'العملاء'
          : params.category === 'supplier'
          ? 'الموردين'
          : params.category === 'drawer'
          ? 'الصناديق والبنوك'
          : 'الحسابات العامة';
      const je = addJournalEntry({
        date: params.date,
        description: `قيد أرصدة افتتاحية (${catLabel}) — ${docNumber}${params.notes ? ' — ' + params.notes : ''}`,
        lines: journalLines,
        totalDebit: totalBaseYER,
        totalCredit: totalBaseYER,
        isAutoPosted: true,
        sourceRef: docNumber,
        voucherType: 'auto',
        currencyCode: currCode,
        exchangeRate: effRate,
        branchId,
        branchName,
        fiscalYear,
      });
      jeNumber = je.entryNumber;
    }

    const record: OpeningBalanceRecord = {
      id: `opn-${Date.now()}`,
      docNumber,
      category: params.category,
      date: params.date,
      mode: params.mode,
      currencyCode: currCode,
      currencySymbol: currSym,
      exchangeRate: effRate,
      totalBaseYER,
      lines: normalizedLines,
      journalEntryNumber: jeNumber,
      notes: params.notes,
      branchId,
      branchName,
      fiscalYear,
      createdBy: activeUserDisplay,
      createdAt: nowIso,
    };

    setOpeningBalances((prev) => [record, ...prev]);

    addAuditLog({
      actionType: 'opening_balance',
      entityType: 'opening_balance',
      entityRef: docNumber,
      description: `تسجيل أرصدة افتتاحية (${docNumber}) لعدد ${normalizedLines.length} بنداً بقيمة إجمالية ${totalBaseYER.toLocaleString('en-US')} ر.ي`,
      severity: 'normal',
      amount: totalBaseYER,
      afterSummary: `${branchName} | سنة ${fiscalYear} | ${normalizedLines.length} بنود (${currSym})`,
    });

    return {
      ok: true,
      message: `تم اعتماد وترحيل الأرصدة الافتتاحية (${docNumber}) وتوليد القيد المحاسبي بنجاح.`,
      record,
    };
  };

  // =========================================================================
  // سندات التسوية المخزنية والهالك والإتلاف
  // =========================================================================
  const applyStockAdjustmentVoucherEffects = (vch: StockAdjustmentVoucher, direction: 1 | -1) => {
    const qtyDeltas = new Map<string, { deltaBase: number; isWaste: boolean }>();
    vch.lines.forEach((l) => {
      const signed =
        vch.mode === 'audit_variance' ? l.varianceBaseQty * direction : -Math.abs(l.varianceBaseQty) * direction;
      qtyDeltas.set(l.productId, {
        deltaBase: signed,
        isWaste: vch.mode !== 'audit_variance',
      });
    });

    setProducts((prev) =>
      prev.map((p) => {
        const eff = qtyDeltas.get(p.id);
        if (!eff || eff.deltaBase === 0) return p;
        const nextQty = Math.max(0, Math.round((p.quantity + eff.deltaBase) * 1000) / 1000);
        return {
          ...p,
          quantity: nextQty,
          inboundQty: eff.deltaBase > 0 ? (p.inboundQty ?? p.quantity) + eff.deltaBase : p.inboundQty,
          outboundQty: eff.deltaBase < 0 ? (p.outboundQty ?? 0) + Math.abs(eff.deltaBase) : p.outboundQty,
          damagedQty: eff.isWaste
            ? Math.max(0, (p.damagedQty ?? 0) + (direction === 1 ? Math.abs(eff.deltaBase) : -Math.abs(eff.deltaBase)))
            : p.damagedQty,
        };
      })
    );

    if (direction === 1 && vch.totalValueYER > 0 && storeSettings.autoPostJournalEntries !== false) {
      const jLines: JournalEntry['lines'] = [];
      vch.lines.forEach((l) => {
        if (l.totalValueYER <= 0) return;
        const isIncrease = vch.mode === 'audit_variance' && l.varianceBaseQty > 0;
        if (isIncrease) {
          jLines.push(
            {
              accountId: 'inv-stock',
              accountName: 'المخزون السلعي',
              debit: l.totalValueYER,
              credit: 0,
              description: `زيادة تسوية مخزنية (${l.productName})`,
            },
            {
              accountId: 'rev-stock-adj',
              accountName: 'أرباح وفروقات جرد مخزني',
              debit: 0,
              credit: l.totalValueYER,
              description: l.reason || vch.notes || 'تسوية جردية',
            }
          );
        } else {
          jLines.push(
            {
              accountId: vch.mode === 'audit_variance' ? 'exp-stock-adj' : 'exp-damaged-stock',
              accountName: vch.mode === 'audit_variance' ? 'عجز وتوالف مخزنية' : 'خسائر التوالف والهالك المخزني',
              debit: l.totalValueYER,
              credit: 0,
              description: `${l.reason || (vch.mode === 'expiry_writeoff' ? 'انتهاء صلاحية' : 'هالك وإتلاف')} (${l.productName})`,
            },
            {
              accountId: 'inv-stock',
              accountName: 'المخزون السلعي',
              debit: 0,
              credit: l.totalValueYER,
              description: `صرف تسوية/تالف (${l.productName})`,
            }
          );
        }
      });
      if (jLines.length > 0) {
        addJournalEntry({
          date: vch.date,
          description: `قيد ${vch.mode === 'audit_variance' ? 'تسوية مخزنية' : vch.mode === 'expiry_writeoff' ? 'شطب منتهي الصلاحية' : 'إتلاف وهالك'} (${vch.docNumber}) — ${vch.warehouseName}`,
          lines: jLines,
          totalDebit: vch.totalValueYER,
          totalCredit: vch.totalValueYER,
          isAutoPosted: true,
          sourceRef: vch.docNumber,
          referenceNumber: vch.referenceNumber,
          voucherType: 'adjustment',
          currencyCode: vch.currencyCode,
          exchangeRate: vch.exchangeRate,
          branchName: vch.branchName,
          fiscalYear: vch.fiscalYear,
        });
      }
    }
  };

  const saveStockAdjustmentVoucher: AppContextType['saveStockAdjustmentVoucher'] = (params) => {
    if (!params.lines || params.lines.length === 0) {
      return { ok: false, message: 'يرجى إضافة صنف واحد على الأقل في سند التسوية.' };
    }
    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const resolvedBranch =
      (params.branchId ? branches.find((b) => b.id === params.branchId) : undefined) ||
      (params.branchName ? branches.find((b) => b.name === params.branchName) : undefined) ||
      activeBranch;
    const branchId = resolvedBranch.id;
    const branchName = params.branchName || resolvedBranch.name;
    const fiscalYear = params.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();
    const whName = warehouses.find((w) => w.id === params.warehouseId)?.name || 'المخزن الرئيسي';
    const prefix = params.mode === 'audit_variance' ? 'ADJ' : 'DMG';
    const docNumber = `${prefix}-${fiscalYear}-${String(stockAdjustmentVouchers.length + 101).padStart(4, '0')}`;
    const totalValueYER = Math.round(params.lines.reduce((s, l) => s + Math.abs(l.totalValueYER), 0) * 100) / 100;

    const voucher: StockAdjustmentVoucher = {
      id: `sadj-${Date.now()}`,
      docNumber,
      mode: params.mode,
      date: params.date,
      warehouseId: params.warehouseId,
      warehouseName: whName,
      referenceNumber: params.referenceNumber?.trim() || undefined,
      currencyCode: params.currencyCode || 'YER',
      exchangeRate: params.exchangeRate || 1,
      totalValueYER,
      lines: params.lines,
      notes: params.notes,
      postingStatus: params.postingStatus,
      postedAt: params.postingStatus !== 'draft' ? nowIso : undefined,
      approvedBy: params.postingStatus === 'approved' ? activeUserDisplay : undefined,
      approvedAt: params.postingStatus === 'approved' ? nowIso : undefined,
      isLocked: params.postingStatus === 'approved',
      branchId,
      branchName,
      fiscalYear,
      createdBy: activeUserDisplay,
      createdAt: nowIso,
    };

    setStockAdjustmentVouchers((prev) => [voucher, ...prev]);

    if (params.postingStatus !== 'draft') {
      applyStockAdjustmentVoucherEffects(voucher, 1);
      const varAlerts: WarehouseVarianceAlertRecord[] = voucher.lines.map((l) => ({
        id: `var-${Date.now()}-${l.productId.slice(-4)}`,
        productId: l.productId,
        productName: l.productName,
        warehouseId: voucher.warehouseId,
        warehouseName: whName,
        barcode: l.barcode || '',
        unit: l.unit,
        bookQty: l.bookQty,
        actualQty: l.actualQty,
        variance: voucher.mode === 'audit_variance' ? l.varianceBaseQty : -Math.abs(l.varianceBaseQty),
        reason: l.reason || voucher.notes || 'تسوية مخزنية',
        date: voucher.date,
        source: 'audit',
        createdAt: nowIso,
      }));
      setWarehouseVarianceAlerts((prev) => [...varAlerts, ...prev].slice(0, 200));
    }

    addAuditLog({
      actionType: params.mode === 'audit_variance' ? 'stock_adjustment' : 'stock_writeoff',
      entityType: 'adjustment',
      entityRef: docNumber,
      description: `${params.postingStatus === 'draft' ? 'حفظ مسودة' : 'ترحيل'} سند ${params.mode === 'audit_variance' ? 'تسوية مخزنية' : 'هالك وإتلاف'} (${docNumber}) في ${whName}`,
      severity: params.mode === 'audit_variance' ? 'normal' : 'warning',
      amount: totalValueYER,
      afterSummary: `${branchName} | ${voucher.lines.length} أصناف | ${totalValueYER.toLocaleString('en-US')} ر.ي`,
    });

    return {
      ok: true,
      message:
        params.postingStatus === 'draft'
          ? `تم حفظ المسودة (${docNumber}) بنجاح بدون ترحيل.`
          : `تم اعتماد وترحيل سند (${docNumber}) للمخزون والحسابات بنجاح.`,
      voucher,
    };
  };

  const postOrApproveStockAdjustment: AppContextType['postOrApproveStockAdjustment'] = (id, targetStatus) => {
    const target = stockAdjustmentVouchers.find((v) => v.id === id);
    if (!target) return { ok: false, message: 'السند غير موجود.' };
    if (target.isLocked || target.postingStatus === 'approved') {
      return { ok: false, message: 'السند معتمد ومقفل نهائياً.' };
    }
    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const wasDraft = target.postingStatus === 'draft';
    if (wasDraft) {
      applyStockAdjustmentVoucherEffects(target, 1);
    }
    setStockAdjustmentVouchers((prev) =>
      prev.map((v) =>
        v.id === id
          ? {
              ...v,
              postingStatus: targetStatus,
              postedAt: v.postedAt || nowIso,
              approvedBy: targetStatus === 'approved' ? activeUserDisplay : v.approvedBy,
              approvedAt: targetStatus === 'approved' ? nowIso : v.approvedAt,
              isLocked: targetStatus === 'approved',
            }
          : v
      )
    );
    addAuditLog({
      actionType: targetStatus === 'approved' ? 'record_approve' : 'record_post',
      entityType: 'adjustment',
      entityRef: target.docNumber,
      description: `${targetStatus === 'approved' ? 'اعتماد وقفل' : 'ترحيل'} سند التسوية (${target.docNumber})`,
      severity: 'normal',
      amount: target.totalValueYER,
    });
    return {
      ok: true,
      message: targetStatus === 'approved' ? `تم اعتماد السند (${target.docNumber}) وقفله نهائياً.` : `تم ترحيل السند (${target.docNumber}) للمخزون والحسابات.`,
    };
  };

  const deleteStockAdjustmentVoucher: AppContextType['deleteStockAdjustmentVoucher'] = (id) => {
    const target = stockAdjustmentVouchers.find((v) => v.id === id);
    if (!target) return { ok: false, message: 'السند غير موجود.' };
    if (target.isLocked || target.postingStatus === 'approved') {
      return { ok: false, message: 'لا يمكن حذف سند تسوية معتمد ومقفل نهائياً.' };
    }
    if (target.postingStatus !== 'draft') {
      applyStockAdjustmentVoucherEffects(target, -1);
      setJournalEntries((prev) => prev.filter((j) => j.sourceRef !== target.docNumber));
    }
    setStockAdjustmentVouchers((prev) => prev.filter((v) => v.id !== id));
    addAuditLog({
      actionType: 'stock_adjustment',
      entityType: 'adjustment',
      entityRef: target.docNumber,
      description: `حذف سند تسوية مخزنية (${target.docNumber}) وعكس أثره`,
      severity: 'warning',
      amount: target.totalValueYER,
    });
    return { ok: true, message: `تم حذف السند (${target.docNumber}) بنجاح.` };
  };

  // =========================================================================
  // إشعار مدين / إشعار دائن للعملاء والموردين
  // =========================================================================
  const applyDebitCreditNoteBalanceEffect = (note: DebitCreditNoteRecord, direction: 1 | -1) => {
    const delta =
      (note.noteType === 'debit_note' ? -note.amountBaseYER : note.amountBaseYER) * direction;
    setAccounts((prev) =>
      prev.map((acc) =>
        acc.id === note.partyId || acc.name === note.partyName
          ? { ...acc, balance: Math.round((acc.balance + delta) * 100) / 100 }
          : acc
      )
    );
  };

  const saveDebitCreditNote: AppContextType['saveDebitCreditNote'] = (params) => {
    const amt = Number(params.amount) || 0;
    if (!params.partyName.trim() || amt <= 0) {
      return { ok: false, message: 'يرجى تحديد الطرف وإدخال مبلغ صحيح أكبر من الصفر.' };
    }
    const currCode: CurrencyCode = params.currencyCode || 'YER';
    const currSym = currCode === 'SAR' ? 'ر.س' : currCode === 'USD' ? '$' : 'ر.ي';
    const effRate = currCode === 'YER' ? 1 : Math.max(0.01, params.exchangeRate || getCurrencyRateInYER(currCode));
    const amountBaseYER = Math.round(amt * effRate * 100) / 100;
    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const resolvedBranch =
      (params.branchId ? branches.find((b) => b.id === params.branchId) : undefined) ||
      (params.branchName ? branches.find((b) => b.name === params.branchName) : undefined) ||
      activeBranch;
    const branchId = resolvedBranch.id;
    const branchName = params.branchName || resolvedBranch.name;
    const fiscalYear = params.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();
    const prefix = params.noteType === 'debit_note' ? 'DN' : 'CN';
    const noteNumber = `${prefix}-${fiscalYear}-${String(debitCreditNotes.length + 101).padStart(4, '0')}`;

    const note: DebitCreditNoteRecord = {
      id: `dcn-${Date.now()}`,
      noteNumber,
      noteType: params.noteType,
      partyType: params.partyType,
      partyId: params.partyId,
      partyName: params.partyName,
      partyPhone: params.partyPhone,
      relatedInvoiceNumber: params.relatedInvoiceNumber?.trim() || undefined,
      counterAccountId: params.counterAccountId,
      counterAccountName: params.counterAccountName,
      date: params.date,
      amount: amt,
      currencyCode: currCode,
      currencySymbol: currSym,
      exchangeRate: effRate,
      amountBaseYER,
      referenceNumber: params.referenceNumber?.trim() || undefined,
      reason: params.reason,
      notes: params.notes,
      postingStatus: params.postingStatus,
      postedAt: params.postingStatus !== 'draft' ? nowIso : undefined,
      approvedBy: params.postingStatus === 'approved' ? activeUserDisplay : undefined,
      approvedAt: params.postingStatus === 'approved' ? nowIso : undefined,
      isLocked: params.postingStatus === 'approved',
      branchId,
      branchName,
      fiscalYear,
      createdBy: activeUserDisplay,
      createdAt: nowIso,
    };

    setDebitCreditNotes((prev) => [note, ...prev]);

    if (params.postingStatus !== 'draft') {
      applyDebitCreditNoteBalanceEffect(note, 1);
      if (storeSettings.autoPostJournalEntries !== false) {
        const noteLabel = params.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن';
        const lines: JournalEntry['lines'] =
          params.noteType === 'debit_note'
            ? [
                {
                  accountId: params.partyId || params.partyName,
                  accountName: params.partyName,
                  debit: amountBaseYER,
                  credit: 0,
                  description: `${noteLabel} — ${params.reason}`,
                },
                {
                  accountId: params.counterAccountId,
                  accountName: params.counterAccountName,
                  debit: 0,
                  credit: amountBaseYER,
                  description: `${noteLabel} (${params.partyName})`,
                },
              ]
            : [
                {
                  accountId: params.counterAccountId,
                  accountName: params.counterAccountName,
                  debit: amountBaseYER,
                  credit: 0,
                  description: `${noteLabel} — ${params.reason}`,
                },
                {
                  accountId: params.partyId || params.partyName,
                  accountName: params.partyName,
                  debit: 0,
                  credit: amountBaseYER,
                  description: `${noteLabel} (${params.partyName})`,
                },
              ];
        addJournalEntry({
          date: params.date,
          description: `${noteLabel} (${noteNumber}) للـ${params.partyType === 'customer' ? 'عميل' : 'مورد'} ${params.partyName} — ${params.reason}`,
          lines,
          totalDebit: amountBaseYER,
          totalCredit: amountBaseYER,
          isAutoPosted: true,
          sourceRef: noteNumber,
          referenceNumber: note.referenceNumber,
          voucherType: 'adjustment',
          currencyCode: currCode,
          exchangeRate: effRate,
          branchName,
          fiscalYear,
        });
      }
    }

    if (params.postingStatus !== 'draft') {
      const noteLabel = params.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن';
      const noteBody = `أضاف ${activeUserDisplay} ${noteLabel} (${noteNumber}) لـ ${params.partyName} بمبلغ ${amt.toLocaleString('en-US')} ${currSym}`;
      setNotifications((prev) => [
        {
          id: `notif-dcn-${Date.now()}`,
          title: `${noteLabel} جديد (${noteNumber})`,
          message: noteBody,
          type: 'info',
          timestamp: 'الآن',
          read: false,
          actionRoute: 'vouchers',
        },
        ...prev,
      ]);
      emitVoucherBackgroundAlert({
        id: note.id,
        title: `تاجر سوفت — ${noteLabel} جديد (${noteNumber})`,
        body: noteBody,
        voucherKind: note.noteType,
        voucherNumber: noteNumber,
        partyName: params.partyName,
        createdBy: activeUserDisplay,
        branchName,
        actionRoute: 'vouchers',
      });
    }

    addAuditLog({
      actionType: 'debit_credit_note',
      entityType: 'note',
      entityRef: noteNumber,
      description: `${params.postingStatus === 'draft' ? 'حفظ مسودة' : 'ترحيل'} ${params.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن'} (${noteNumber}) — ${params.partyName}`,
      severity: 'normal',
      amount: amountBaseYER,
      afterSummary: `${amt.toLocaleString('en-US')} ${currSym} | ${params.counterAccountName} | ${branchName}`,
    });

    return {
      ok: true,
      message:
        params.postingStatus === 'draft'
          ? `تم حفظ مسودة الإشعار (${noteNumber}) بدون ترحيل.`
          : `تم ترحيل ${params.noteType === 'debit_note' ? 'الإشعار المدين' : 'الإشعار الدائن'} (${noteNumber}) وتحديث حساب ${params.partyName} بنجاح.`,
      note,
    };
  };

  const postOrApproveDebitCreditNote: AppContextType['postOrApproveDebitCreditNote'] = (id, targetStatus) => {
    const target = debitCreditNotes.find((n) => n.id === id);
    if (!target) return { ok: false, message: 'الإشعار غير موجود.' };
    if (target.isLocked || target.postingStatus === 'approved') {
      return { ok: false, message: 'الإشعار معتمد ومقفل نهائياً.' };
    }
    const nowIso = new Date().toISOString();
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    if (target.postingStatus === 'draft') {
      applyDebitCreditNoteBalanceEffect(target, 1);
      if (storeSettings.autoPostJournalEntries !== false) {
        const noteLabel = target.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن';
        addJournalEntry({
          date: target.date,
          description: `${noteLabel} (${target.noteNumber}) — ${target.partyName} — ${target.reason}`,
          lines:
            target.noteType === 'debit_note'
              ? [
                  { accountId: target.partyId || target.partyName, accountName: target.partyName, debit: target.amountBaseYER, credit: 0, description: target.reason },
                  { accountId: target.counterAccountId, accountName: target.counterAccountName, debit: 0, credit: target.amountBaseYER, description: noteLabel },
                ]
              : [
                  { accountId: target.counterAccountId, accountName: target.counterAccountName, debit: target.amountBaseYER, credit: 0, description: target.reason },
                  { accountId: target.partyId || target.partyName, accountName: target.partyName, debit: 0, credit: target.amountBaseYER, description: noteLabel },
                ],
          totalDebit: target.amountBaseYER,
          totalCredit: target.amountBaseYER,
          isAutoPosted: true,
          sourceRef: target.noteNumber,
          referenceNumber: target.referenceNumber,
          voucherType: 'adjustment',
          currencyCode: target.currencyCode,
          exchangeRate: target.exchangeRate,
          branchName: target.branchName,
          fiscalYear: target.fiscalYear,
        });
      }
    }
    setDebitCreditNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              postingStatus: targetStatus,
              postedAt: n.postedAt || nowIso,
              approvedBy: targetStatus === 'approved' ? activeUserDisplay : n.approvedBy,
              approvedAt: targetStatus === 'approved' ? nowIso : n.approvedAt,
              isLocked: targetStatus === 'approved',
            }
          : n
      )
    );
    addAuditLog({
      actionType: targetStatus === 'approved' ? 'record_approve' : 'record_post',
      entityType: 'note',
      entityRef: target.noteNumber,
      description: `${targetStatus === 'approved' ? 'اعتماد وقفل' : 'ترحيل'} الإشعار (${target.noteNumber})`,
      severity: 'normal',
      amount: target.amountBaseYER,
    });
    return {
      ok: true,
      message: targetStatus === 'approved' ? `تم اعتماد الإشعار (${target.noteNumber}) وقفله نهائياً.` : `تم ترحيل الإشعار (${target.noteNumber}) بنجاح.`,
    };
  };

  const deleteDebitCreditNote: AppContextType['deleteDebitCreditNote'] = (id) => {
    const target = debitCreditNotes.find((n) => n.id === id);
    if (!target) return { ok: false, message: 'الإشعار غير موجود.' };
    if (target.isLocked || target.postingStatus === 'approved') {
      return { ok: false, message: 'لا يمكن حذف إشعار معتمد ومقفل نهائياً.' };
    }
    if (target.postingStatus !== 'draft') {
      applyDebitCreditNoteBalanceEffect(target, -1);
      setJournalEntries((prev) => prev.filter((j) => j.sourceRef !== target.noteNumber));
    }
    setDebitCreditNotes((prev) => prev.filter((n) => n.id !== id));
    addAuditLog({
      actionType: 'debit_credit_note',
      entityType: 'note',
      entityRef: target.noteNumber,
      description: `حذف الإشعار (${target.noteNumber}) وعكس أثره المحاسبي`,
      severity: 'warning',
      amount: target.amountBaseYER,
    });
    return { ok: true, message: `تم حذف الإشعار (${target.noteNumber}) بنجاح.` };
  };

  // =========================================================================
  // ONYX PRO COST CENTERS MANAGEMENT
  // =========================================================================
  const addCostCenter: AppContextType['addCostCenter'] = (params) => {
    const cleanName = params.name.trim();
    if (!cleanName) {
      return { ok: false, message: 'يرجى إدخال اسم مركز التكلفة.' };
    }
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();
    const branchId = params.branchId || activeBranch.id;
    const branchName = params.branchName || activeBranch.name;
    const fiscalYear =
      params.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();

    let generatedCode = params.code?.trim();
    if (!generatedCode) {
      if (params.centerType === 'sub' && params.parentId) {
        const parent = costCenters.find((c) => c.id === params.parentId);
        const siblingCount = costCenters.filter((c) => c.parentId === params.parentId).length;
        const parentCode = parent?.code || 'CC-01';
        generatedCode = `${parentCode}-${String(siblingCount + 1).padStart(2, '0')}`;
      } else {
        const mainCount = costCenters.filter((c) => c.centerType === 'main').length;
        generatedCode = `CC-${String(mainCount + 1).padStart(2, '0')}`;
      }
    }

    if (costCenters.some((c) => c.code.toLowerCase() === generatedCode!.toLowerCase())) {
      return { ok: false, message: `رمز مركز التكلفة (${generatedCode}) مستخدم مسبقاً.` };
    }

    const record: CostCenterRecord = {
      id: `cc-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      code: generatedCode,
      name: cleanName,
      parentId: params.centerType === 'sub' ? params.parentId || undefined : undefined,
      centerType: params.centerType,
      category: params.category,
      managerName: params.managerName?.trim() || undefined,
      budgetYER: params.budgetYER && params.budgetYER > 0 ? Math.round(params.budgetYER) : undefined,
      notes: params.notes?.trim() || undefined,
      isActive: params.isActive !== false,
      branchId,
      branchName,
      fiscalYear,
      createdBy: activeUserDisplay,
      createdAt: nowIso,
    };

    setCostCenters((prev) => [...prev, record]);
    addAuditLog({
      actionType: 'cost_center',
      entityType: 'cost_center',
      entityRef: record.code,
      description: `إضافة مركز تكلفة (${record.code} - ${record.name})`,
      severity: 'normal',
      amount: record.budgetYER,
      afterSummary: `${record.centerType === 'main' ? 'مركز رئيسي' : 'مركز فرعي'} | ${record.category}`,
    });
    return { ok: true, message: `تم إنشاء مركز التكلفة (${record.code} — ${record.name}) بنجاح.`, record };
  };

  const updateCostCenter: AppContextType['updateCostCenter'] = (record) => {
    const cleanName = record.name.trim();
    if (!cleanName) return { ok: false, message: 'اسم مركز التكلفة مطلوب.' };
    if (
      costCenters.some(
        (c) => c.id !== record.id && c.code.toLowerCase() === record.code.trim().toLowerCase()
      )
    ) {
      return { ok: false, message: `الرمز (${record.code}) مستخدم لمركز آخر.` };
    }
    const cleanRecord: CostCenterRecord = {
      ...record,
      code: record.code.trim(),
      name: cleanName,
      parentId: record.centerType === 'sub' ? record.parentId || undefined : undefined,
      managerName: record.managerName?.trim() || undefined,
      notes: record.notes?.trim() || undefined,
    };
    setCostCenters((prev) => prev.map((c) => (c.id === cleanRecord.id ? cleanRecord : c)));
    addAuditLog({
      actionType: 'cost_center',
      entityType: 'cost_center',
      entityRef: cleanRecord.code,
      description: `تحديث بيانات مركز التكلفة (${cleanRecord.code} - ${cleanRecord.name})`,
      severity: 'normal',
      amount: cleanRecord.budgetYER,
    });
    return { ok: true, message: `تم تحديث مركز التكلفة (${cleanRecord.code}) بنجاح.` };
  };

  const toggleCostCenterActive: AppContextType['toggleCostCenterActive'] = (id) => {
    const target = costCenters.find((c) => c.id === id);
    if (!target) return;
    const nextState = !target.isActive;
    setCostCenters((prev) => prev.map((c) => (c.id === id ? { ...c, isActive: nextState } : c)));
    addAuditLog({
      actionType: 'cost_center',
      entityType: 'cost_center',
      entityRef: target.code,
      description: `${nextState ? 'تفعيل' : 'إيقاف'} مركز التكلفة (${target.name})`,
      severity: 'normal',
    });
  };

  const deleteCostCenter: AppContextType['deleteCostCenter'] = (id) => {
    const target = costCenters.find((c) => c.id === id);
    if (!target) return { ok: false, message: 'مركز التكلفة غير موجود.' };
    if (costCenters.some((c) => c.parentId === id)) {
      return { ok: false, message: 'لا يمكن حذف مركز رئيسي يحتوي على مراكز فرعية تابعة له.' };
    }
    const linkedInvoices = invoices.filter((i) => i.costCenterId === id).length;
    const linkedVouchers = vouchers.filter((v) => v.costCenterId === id).length;
    const linkedJournals = journalEntries.filter(
      (j) => j.costCenterId === id || j.lines.some((l) => l.costCenterId === id)
    ).length;
    if (linkedInvoices + linkedVouchers + linkedJournals > 0) {
      return {
        ok: false,
        message: `المركز مرتبط بعدد (${linkedInvoices + linkedVouchers + linkedJournals}) عملية محاسبية — يمكنك إيقاف تفعيله بدلاً من الحذف.`,
      };
    }
    setCostCenters((prev) => prev.filter((c) => c.id !== id));
    addAuditLog({
      actionType: 'cost_center',
      entityType: 'cost_center',
      entityRef: target.code,
      description: `حذف مركز التكلفة (${target.code} - ${target.name})`,
      severity: 'warning',
    });
    return { ok: true, message: `تم حذف مركز التكلفة (${target.name}) بنجاح.` };
  };

  const seedStandardCostCenters: AppContextType['seedStandardCostCenters'] = () => {
    const activeUserDisplay = securitySettings.activeUserName || 'مدير النظام';
    const nowIso = new Date().toISOString();
    const branchId = activeBranch.id;
    const branchName = activeBranch.name;
    const fiscalYear = storeSettings.activeFiscalYear || new Date().getFullYear().toString();
    const mainSalesId = `cc-seed-sales-${Date.now()}`;
    const mainAdminId = `cc-seed-admin-${Date.now() + 1}`;
    const standards: CostCenterRecord[] = [
      {
        id: mainSalesId,
        code: 'CC-01',
        name: 'مركز المبيعات والتسويق',
        centerType: 'main',
        category: 'department',
        budgetYER: 2500000,
        isActive: true,
        branchName,
        fiscalYear,
        createdBy: activeUserDisplay,
        createdAt: nowIso,
      },
      {
        id: `cc-seed-retail-${Date.now() + 2}`,
        code: 'CC-01-01',
        name: 'مبيعات التجزئة والمعرض',
        parentId: mainSalesId,
        centerType: 'sub',
        category: 'sales_channel',
        budgetYER: 1500000,
        isActive: true,
        branchName,
        fiscalYear,
        createdBy: activeUserDisplay,
        createdAt: nowIso,
      },
      {
        id: `cc-seed-wholesale-${Date.now() + 3}`,
        code: 'CC-01-02',
        name: 'مبيعات الجملة والتوزيع',
        parentId: mainSalesId,
        centerType: 'sub',
        category: 'sales_channel',
        budgetYER: 1000000,
        isActive: true,
        branchName,
        fiscalYear,
        createdBy: activeUserDisplay,
        createdAt: nowIso,
      },
      {
        id: mainAdminId,
        code: 'CC-02',
        name: 'الإدارة والمخازن والتشغيل',
        centerType: 'main',
        category: 'branch',
        budgetYER: 1800000,
        isActive: true,
        branchName,
        fiscalYear,
        createdBy: activeUserDisplay,
        createdAt: nowIso,
      },
      {
        id: `cc-seed-wh-${Date.now() + 4}`,
        code: 'CC-02-01',
        name: 'مركز تكلفة المستودع الرئيسي',
        parentId: mainAdminId,
        centerType: 'sub',
        category: 'warehouse',
        budgetYER: 800000,
        isActive: true,
        branchName,
        fiscalYear,
        createdBy: activeUserDisplay,
        createdAt: nowIso,
      },
    ];
    const existingCodes = new Set(costCenters.map((c) => c.code.toLowerCase()));
    const toAdd = standards.filter((s) => !existingCodes.has(s.code.toLowerCase()));
    if (toAdd.length === 0) {
      return { ok: false, message: 'الهيكل القياسي لمراكز التكلفة مضاف مسبقاً.' };
    }
    setCostCenters((prev) => [...prev, ...toAdd]);
    addAuditLog({
      actionType: 'cost_center',
      entityType: 'cost_center',
      entityRef: 'CC-SEED',
      description: `إنشاء هيكل قياسي لعدد ${toAdd.length} مراكز تكلفة على نمط أونكس`,
      severity: 'normal',
    });
    return { ok: true, message: `تم إنشاء ${toAdd.length} مراكز تكلفة قياسية بنجاح.` };
  };

  return (
    <AppContext.Provider
      value={{
        isDark,
        toggleTheme,
        isReadingMode,
        setIsReadingMode,
        toggleReadingMode,
        viewportMode,
        isDesktopViewportMode,
        setViewportMode,
        toggleViewportMode,
        desktopZoom,
        setDesktopZoom,
        fitDesktopViewport,
        desktopScrollTick,
        requestRtlScrollReset,
        triggerWideScreenFit,
        storeSettings,
        updateStoreSettings,
        negativeStockWarning,
        setNegativeStockWarning,
        activeTab,
        setActiveTab,
        returnsInitialInvoiceId,
        setReturnsInitialInvoiceId,
        openReturnsForInvoice,
        salesSubView,
        setSalesSubView,
        purchaseSubView,
        setPurchaseSubView,
        commercialSection,
        setCommercialSection,
        openCommercialSection,
        selectedWarehouseId,
        setSelectedWarehouseId,
        warehouseInitialSubTab,
        setWarehouseInitialSubTab,
        settingsInitialSection,
        setSettingsInitialSection,
        operationsInitialTool,
        setOperationsInitialTool,
        tradeInitialTool,
        setTradeInitialTool,
        openTabsHistory,
        closeDesktopTab,
        workspaceTabs,
        activeWorkspaceTabId,
        activeTreeNodeId,
        setActiveTreeNodeId,
        openWorkspaceNode,
        closeWorkspaceTab,
        isDesktopTreeOpen,
        setIsDesktopTreeOpen,
        toggleDesktopTree,
        shouldFocusMobileTree,
        setShouldFocusMobileTree,
        returnToTreeHub,
        vouchersInitialState,
        setVouchersInitialState,
        openingBalanceInitialTab,
        setOpeningBalanceInitialTab,
        debitCreditInitialConfig,
        setDebitCreditInitialConfig,
        stockAdjustmentInitialMode,
        setStockAdjustmentInitialMode,
        accountsInitialPartyFilter,
        setAccountsInitialPartyFilter,
        reportsInitialView,
        setReportsInitialView,
        reportsInitialPartyType,
        setReportsInitialPartyType,
        reportsInitialBranchFilter,
        setReportsInitialBranchFilter,
        branches,
        activeBranchId,
        activeBranch,
        canCurrentUserSwitchBranch,
        canCurrentUserViewAllBranches,
        switchActiveBranch,
        addBranch,
        updateBranch,
        deleteBranch,
        getBranchDefaultWarehouseId,
        getBranchDefaultDrawerId,
        cashClosureInitialFocus,
        setCashClosureInitialFocus,
        costCenterInitialTab,
        setCostCenterInitialTab,
        costCenterInitialSelectedId,
        setCostCenterInitialSelectedId,
        currencies,
        selectedCurrency,
        setSelectedCurrency,
        getCurrencyRateInYER,
        convertToBaseYER,
        convertFromBaseYER,
        formatCurrency,
        convertFromSAR,
        updateCurrencyRate,
        updateCurrencyRatesBatch,
        restoreDefaultCurrencies,
        addCurrency,
        updateCurrency,
        deleteCurrency,
        companies,
        activeCompanyId,
        activeCompany,
        createCompanyProfile,
        updateCompanyProfile,
        switchCompanyProfile,
        deleteCompanyProfile,
        getBackupFileName,
        globalSearchInitialQuery,
        setGlobalSearchInitialQuery,
        products,
        warehouses,
        addWarehouse,
        updateWarehouse,
        deleteWarehouse,
        invoices,
        vouchers,
        accounts,
        addAccount,
        updateAccount,
        deleteAccount,
        transfers,
        journalEntries,
        notifications,
        quotes,
        supplierQuotes,
        addSupplierQuote,
        updateSupplierQuoteStatus,
        draftPurchaseFromQuote,
        setDraftPurchaseFromQuote,
        approveSupplierQuoteToPurchase,
        installments,
        coupons,
        batches,
        cashDrawers,
        dailyClosures,
        auditLogs,
        addAuditLog,
        securitySettings,
        updateSecuritySettings,
        rolePermissions,
        updateRolePermission,
        systemUsers,
        activeSystemUser,
        addSystemUser,
        updateSystemUser,
        deleteSystemUser,
        toggleSystemUserStatus,
        switchActiveSystemUser,
        currentRolePermissions,
        isAppLocked,
        lockApp,
        unlockWithPin,
        unlockWithBiometric,
        switchActiveRole,
        verifyAdminPin,
        deviceUsers,
        addDeviceUser,
        updateDeviceUser,
        deleteDeviceUser,
        loginDeviceUser,
        logoutDeviceUser,
        fkReport,
        runIntegrityCheck,
        autoSnapshots,
        createLocalSnapshot,
        restoreLocalSnapshot,
        dbStats,
        refreshDbStats,
        restoreWorkspaceFromIndexedDB,
        testCloudDatabaseConnection,
        isDbModalOpen,
        setIsDbModalOpen,
        isAiAssistantOpen,
        setIsAiAssistantOpen,
        aiChatHistory,
        sendAiMessage,
        clearAiChatHistory,
        exportAiChatHistory,
        mediaGallery,
        saveMediaToGallery,
        deleteMediaFromGallery,
        addCashDrawer,
        updateCashDrawer,
        deleteCashDrawer,
        transferBetweenDrawers,
        cashAccountTransfers,
        executeCashOrAccountTransfer,
        openingBalances,
        recordOpeningBalanceBatch,
        stockAdjustmentVouchers,
        saveStockAdjustmentVoucher,
        postOrApproveStockAdjustment,
        deleteStockAdjustmentVoucher,
        debitCreditNotes,
        saveDebitCreditNote,
        postOrApproveDebitCreditNote,
        deleteDebitCreditNote,
        costCenters,
        addCostCenter,
        updateCostCenter,
        toggleCostCenterActive,
        deleteCostCenter,
        seedStandardCostCenters,
        submitDailyClosure,
        editingInvoice,
        setEditingInvoice,
        editingVoucher,
        setEditingVoucher,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        postOrApproveInvoice,
        createInvoiceAdjustment,
        addVoucher,
        updateVoucher,
        deleteVoucher,
        postOrApproveVoucher,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductActive,
        addWarehouseTransfer,
        approveWarehouseTransfer,
        rejectWarehouseTransfer,
        addJournalEntry,
        updateJournalEntry,
        deleteJournalEntry,
        postOrApproveJournalEntry,
        reconcileAccountBalance,
        addQuote,
        updateQuoteStatus,
        convertQuoteToInvoice,
        addInstallment,
        payInstallment,
        addCoupon,
        toggleCouponStatus,
        incrementCouponUsage,
        addProductBatch,
        removeProductBatch,
        markNotificationAsRead,
        clearAllNotifications,
        notificationPermission,
        enableVoucherBackgroundNotifications,
        sendTestVoucherNotification,
        warehouseAlerts,
        lastWarehouseScanAt,
        markWarehouseAlertRead,
        toggleWarehouseAlertRead,
        dismissWarehouseAlert,
        clearHandledWarehouseAlerts,
        clearAllWarehouseAlerts,
        rescanWarehouseAlerts,
        applyStockAuditAdjustments,
        firebaseUser,
        authReady,
        activeAuthProvider,
        effectiveAvatarUrl,
        effectiveDisplayName,
        linkedGoogleAccounts,
        addGoogleAccount,
        switchToGoogleAccount,
        removeLinkedGoogleAccount,
        backupToGoogleAccount,
        signInWithGoogle,
        signInWithFacebook,
        switchAuthAccount,
        signOutGoogle,
        updatePersonalAccount,
        revokeDeviceSession,
        settingsUnlocked,
        unlockSettingsWithPin,
        lockSettingsPanel,
        isSyncing,
        lastSynced,
        cloudError,
        cloudCounts,
        triggerSync,
        isOnline,
        pendingCloudSync,
        cloudSyncStatus,
        subscriptionCheckMessage,
        lastCloudRevision,
        refreshCloudWorkspaceNow,
        cloudBackupInfo,
        saveCloudBackupNow,
        fetchCloudBackupPreview,
        restoreFromCloudBackup,
        modalState,
        openModal,
        closeModal,
        isDrawerOpen,
        setIsDrawerOpen,
        archivedProducts,
        restoreArchivedProduct,
        archivedAccounts,
        restoreArchivedAccount,
        invoiceDrafts,
        saveInvoiceDraft,
        deleteInvoiceDraft,
        errorLogs,
        clearErrorLogs,
        recordErrorLog,
        bulkAdjustProductPrices,
        bulkImportProducts,
        bulkImportAccounts,
        recalculateAllBalances,
        repairDatabaseIntegrity,
        compressDatabaseSnapshots,
        exportDatabaseJson,
        importDatabaseJson,
        quickBackupToPhone,
        resetToDefaults,
        factoryResetAll,
        loadDemoData,
        toggleCurrencyRateLock,
        mergeProducts,
        urgentStockAdjustment,
        custodyRecords,
        issueEmployeeCustody,
        settleEmployeeCustody,
        deleteEmployeeCustody,
        customSubAccounts,
        addCustomSubAccount,
        deleteCustomSubAccount,
        archivedJournalEntries,
        archiveOldJournalEntries,
        restoreArchivedJournals,
        findDraftByHoldBarcode,
        resumingDraft,
        setResumingDraft,
        runFullDatabaseMaintenance,
        sendBackupToTelegram,
        stockReservations,
        addStockReservation,
        cancelStockReservation,
        resumingReservation,
        setResumingReservation,
        convertReservationToSale,
        getReservedQtyForProduct,
        updateInvoiceDeliveryStatus,
        deletedInvoices,
        restoreDeletedInvoice,
        permanentlyDeleteInvoice,
        mergeCustomerInvoices,
        purchaseOrders,
        addPurchaseOrder,
        updatePurchaseOrderStatus,
        draftPurchaseFromPO,
        setDraftPurchaseFromPO,
        convertPOToPurchaseInvoice,
        supplierEvaluations,
        addSupplierEvaluation,
        deleteSupplierEvaluation,
        supplierContracts,
        addSupplierContract,
        renewSupplierContract,
        deleteSupplierContract,
        consignmentRecords,
        addConsignmentRecord,
        settleConsignmentAmount,
        deleteConsignmentRecord,
        serialRecords,
        addProductSerials,
        updateSerialStatus,
        deleteProductSerial,
        writeOffDamagedStock,
        cheques,
        addCheque,
        updateChequeStatus,
        deleteCheque,
        monthlyBudgets,
        upsertMonthlyBudget,
        deleteMonthlyBudget,
        fixedExpenses,
        addFixedExpense,
        toggleFixedExpense,
        deleteFixedExpense,
        transferExcessDrawerToVault,
        submitBatchReceiptVoucher,
        failedPinAttempts,
        dismissFailedPinAlerts,
        togglePrivacyMask,
        selectiveFactoryReset,
        operatingExpenses,
        addOperatingExpense,
        deleteOperatingExpense,
        employees,
        addEmployee,
        updateEmployee,
        deleteEmployee,
        payEmployeeSalary,
        productBundles,
        addProductBundle,
        updateProductBundle,
        deleteProductBundle,
        sellProductBundle,
        fxConversions,
        recordFxConversion,
        deleteFxConversion,
        fixedAssets,
        addFixedAsset,
        updateFixedAsset,
        deleteFixedAsset,
        serviceTickets,
        addServiceTicket,
        updateServiceTicket,
        deleteServiceTicket,
        settleServiceTicketPayment,
        commercialTasks,
        addCommercialTask,
        toggleCommercialTaskStatus,
        deleteCommercialTask,
        seasonalPromotions,
        addSeasonalPromotion,
        toggleSeasonalPromotion,
        deleteSeasonalPromotion,
        applyPromotionQuickSale,
        wholesaleOrders,
        addWholesaleOrder,
        updateWholesaleOrderStatus,
        deleteWholesaleOrder,
        convertWholesaleOrderToInvoice,
        giftCards,
        issueGiftCard,
        redeemGiftCard,
        toggleGiftCardFreeze,
        deleteGiftCard,
        recurringContracts,
        addRecurringContract,
        toggleRecurringContractStatus,
        deleteRecurringContract,
        executeRecurringContractNow,
        supplierPriceEntries,
        addSupplierPriceEntry,
        deleteSupplierPriceEntry,
        quickPurchaseFromSupplier,
        lanConfig,
        networkDevices,
        lanHostInfo,
        lanConnectionStatus,
        lanConnectionMessage,
        updateLanConfig,
        refreshLanHostInfo,
        addOrPairNetworkDevice,
        updateNetworkDevicePermissions,
        removeNetworkDevice,
        triggerLanSyncNow,
        subscription,
        subscriptionDaysRemaining,
        remoteLiveStatus,
        activateOrRenewSubscription,
        updateSubscriptionCurrency,
        toggleRemoteCloudAccess,
        toggleAutoCloudSync,
        activeAccountId,
        activeAccountProfile,
        accountsRegistry,
        switchAppAccountCleanly,
        createAppAccount,
        deleteAppAccount,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
