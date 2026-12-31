export type CurrencyCode = 'SAR' | 'USD' | 'AED' | 'YER' | 'EUR' | (string & {});

export interface Currency {
  code: CurrencyCode;
  name: string;
  symbol: string;
  rateAgainstBase: number; // base is YER (1)
  buyRate?: number;
  sellRate?: number;
  isBase?: boolean;
  isRateLocked?: boolean;
}

export type PaymentMethod = 'cash' | 'credit' | 'bank_transfer' | 'card';

export type CustomerPriceTier = 'retail' | 'half_wholesale' | 'wholesale';

export type PostingStatus = 'draft' | 'posted' | 'approved';

export interface ProductUnitOption {
  id: string;
  name: string;
  conversionFactor: number; // e.g., 1 for حبة, 24 for كرتون
  costPrice?: number; // سعر الشراء / التكلفة لهذه الوحدة
  price: number; // سعر التجزئة لهذه الوحدة
  wholesalePrice?: number; // سعر الجملة لهذه الوحدة
  halfWholesalePrice?: number; // سعر نصف الجملة لهذه الوحدة
  specialPrice?: number; // سعر خاص لهذه الوحدة
  barcode?: string;
  isDefault?: boolean;
}

export interface SalePriceRecord {
  id: string;
  productId: string;
  productName: string;
  unitName: string;
  conversionFactor: number;
  salePrice: number;
  costPrice: number;
  currency: 'YER' | 'USD' | 'SAR';
  date: string;
  accountId: string;
  notes?: string;
  barcode?: string;
}

export interface ProductItem {
  id: string;
  code?: string; // كود / رقم الصنف (مثل أونكس 2700 أو توليد تلقائي)
  name: string;
  barcode: string;
  category: string;
  itemType?: 'stock' | 'service'; // نوع الصنف (مخزني / خدمي)
  unit: string;
  costPrice: number;
  salePrice: number;
  halfWholesalePrice?: number;
  wholesalePrice: number;
  specialPrice?: number; // سعر خاص
  lastPurchasePrice?: number; // آخر سعر شراء
  quantity: number;
  inboundQty?: number; // الكميات الواردة
  outboundQty?: number; // الكميات الصادرة
  minAlertQuantity: number;
  warehouseId: string;
  units?: ProductUnitOption[]; // وحدات قياس متعددة (حبة / نصف كرتون / كرتون)
  trackExpiry?: boolean; // تفعيل تاريخ الإنتاج والصلاحية للأصناف الغذائية والحساسة
  productionDate?: string;
  expiryDate?: string;
  batchNumber?: string;
  isActive?: boolean; // تفعيل أو إيقاف الصنف عن البيع مؤقتاً (حظر الأصناف المتوقفة)
  additionalBarcodes?: string[]; // باركودات متعددة لنفس الصنف (#19)
  aisleNumber?: string; // رقم الممر في المستودع (#20)
  shelfNumber?: string; // رقم الرف في المستودع (#20)
  maxStockQuantity?: number; // الحد الأعلى للمخزون (#26)
  zoneName?: string; // المنطقة أو القسم داخل المخزن (#26 الجدد)
  damagedQty?: number; // إجمالي الكمية التالفة المشطوبة (#23 الجدد)
  serialTrackingEnabled?: boolean; // تفعيل تتبع السيريال / الشاصيه (#24 الجدد)
  costMethod?: 'AVG' | 'FIFO' | 'LIFO'; // سياسة تقييم التكلفة (#30 الجدد)
  stockLayers?: ProductStockLayer[]; // طبقات الدفعات لحساب FIFO/LIFO (#30 الجدد)
  imageUrl?: string; // صورة الصنف المضغوطة تلقائياً
  notes?: string; // ملاحظات الصنف
  accountId?: string; // معرّف الحساب المعزول
}

export interface ProductStockLayer {
  id: string;
  date: string;
  qtyRemaining: number;
  unitCostYER: number;
  sourceRef?: string;
}

export interface InvoiceLineItem {
  productId: string;
  productCode?: string; // رقم الصنف / الباركود
  productName: string;
  unit?: string;
  unitFactor?: number; // معامل التحويل للوحدة (1 للوحدة الأساسية، 24 للكرتون)
  baseQuantity?: number; // الكمية الفعلية المخصومة من المخزن بالوحدة الأساسية
  quantity: number;
  returnedQuantity?: number; // الكمية المرتجعة تراكمياً حتى الآن
  freeQuantity?: number; // الكمية المجانية (بونص / مجاني)
  unitPrice: number;
  discount?: number; // خصم على مستوى الصنف
  costPrice: number;
  subtotal: number;
  selectedSerials?: string[]; // أرقام السيريال المصروفة/المضافة (#24 الجدد)
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  type: 'sale' | 'purchase';
  saleType?: 'credit' | 'cash'; // 'credit' = بيع آجل, 'cash' = بيع نقدي
  purchaseType?: 'credit' | 'cash'; // 'credit' = شراء آجل, 'cash' = شراء نقدي
  isReturn?: boolean; // مرتجع
  returnStatus?: 'none' | 'partial' | 'full'; // حالة الإرجاع للفاتورة الأصلية (مكتملة / مرتجع جزئي / مرتجع كلي)
  returnedTotalAmount?: number; // إجمالي المبالغ المسترجعة من الفاتورة
  relatedInvoiceId?: string; // رقم الفاتورة الأصلية المرتبطة بالمرتجع
  relatedInvoiceNumber?: string;
  partyName: string; // Customer name for sale, Supplier name for purchase
  partyPhone?: string;
  partyVatNumber?: string;
  branchId?: string; // معرف الفرع
  branchName?: string; // اسم/رقم الفرع
  warehouseId?: string;
  warehouseName?: string;
  geoRegion?: string; // المنطقة / المحافظة للبيانات الجغرافية
  geoAddress?: string; // العنوان التفصيلي / خط السير
  currencyCode?: CurrencyCode;
  currencySymbol?: string;
  exchangeRate?: number; // سعر الصرف المعتمد وقت الفاتورة مقابل العملة الأساسية (يمني)
  baseCurrencyCode?: CurrencyCode; // العملة الأساسية الموحدة (YER)
  baseNetAmount?: number; // صافي الفاتورة بالعملة الأساسية (ريال يمني)
  allocateShippingToCost?: boolean; // توزيع مصاريف النقل والشحن على تكلفة الأصناف
  shippingAllocationMethod?: 'by_value' | 'by_qty'; // طريقة توزيع الشحن والتنزيل على التكلفة
  date: string;
  items: InvoiceLineItem[];
  subtotal: number;
  taxAmount: number; // e.g. 15%
  discountAmount: number;
  otherFees?: number; // رسوم أخرى / شحن ونقل
  netAmount?: number; // الصافي بعملة الفاتورة
  paidAmount?: number; // المبلغ المدفوع
  remainingAmount?: number; // المبلغ المتبقي
  totalAmount: number;
  paymentMethod: PaymentMethod;
  notes?: string;
  status: 'paid' | 'partial' | 'pending';
  postingStatus?: PostingStatus; // حالة الترحيل والاعتماد: مسودة / مرحل / معتمد
  approvedBy?: string;
  approvedAt?: string;
  postedAt?: string;
  priceTier?: CustomerPriceTier; // قائمة الأسعار المطبقة (تجزئة / نصف جملة / جملة)
  isLocked?: boolean; // منع التعديل المزدوج: قفل الفواتير المرحلة والمعتمدة
  fiscalYear?: string; // السنة المالية
  createdBy?: string; // المستخدم المدخل
  createdAt?: string; // تاريخ ووقت الإدخال
  adjustmentNote?: string;
  salesRep?: string; // مندوب المبيعات (#2)
  salesRepCommissionPercent?: number; // نسبة عمولة المندوب (#2)
  salesRepCommissionAmount?: number; // مبلغ عمولة المندوب (#2)
  deliveryFee?: number; // رسوم توصيل وشحن خارجية منفصلة (#8)
  customsFee?: number; // رسوم جمركية وتخليص (#11)
  shipmentNumber?: string; // رقم الشحنة الواردة (#12)
  shipmentCarrier?: string; // شركة النقل أو الناقل (#12)
  dueDate?: string; // تاريخ الاستحقاق للفواتير الآجلة (#13)
  qualityStatus?: 'accepted' | 'rejected' | 'partial_damage'; // حالة فحص الجودة (#15)
  qualityNotes?: string; // ملاحظات فحص الجودة (#15)
  creditNoteStatus?: 'pending' | 'received'; // حالة الإشعار الدائن لمرتجع المشتريات (#18)
  creditNoteRef?: string; // رقم الإشعار الدائن (#18)
  couponCode?: string; // كود الخصم الترويجي المطبق (#3 الجدد)
  deliveryDriverName?: string; // اسم سائق التوصيل (#4 الجدد)
  deliveryDriverPhone?: string; // رقم جوال المندوب/السائق (#4 الجدد)
  deliveryStatus?: 'pending' | 'dispatched' | 'delivered'; // حالة التوصيل (#4 الجدد)
  returnReason?: ReturnReasonType; // سبب الإرجاع الإلزامي (#8 الجدد)
  purchaseOrderId?: string; // مرجع أمر الشراء المطابق (#15 الجدد)
  matchedQuoteId?: string; // مرجع عرض السعر المطابق (#15 الجدد)
  isFreeSamples?: boolean; // توريد عينات مجانية للمورد (#16 الجدد)
  earlyPaymentDiscount?: number; // خصم السداد المبكر للمورد (#17 الجدد)
  latePaymentPenalty?: number; // غرامة تأخير السداد (#17 الجدد)
  goodsReceiptNoticeNumber?: string; // رقم إشعار الإضافة المخزنية (#19 الجدد)
  cashDrawerId?: string; // معرف الصندوق / البنك / الصرافة المستلم أو الدافع
  cashDrawerName?: string; // اسم الصندوق / البنك / الصرافة
  costCenterId?: string; // معرف مركز التكلفة (نظام أونكس)
  costCenterName?: string; // اسم مركز التكلفة
  netProfitAmount?: number; // صافي ربح الفاتورة بعملة الفاتورة
  baseNetProfitYER?: number; // صافي ربح الفاتورة بالعملة الأساسية (ر.ي)
}

export type ReturnReasonType = 'تالف' | 'خطأ بالطلب' | 'عيب مصنعي' | 'أخرى' | string;

export type VoucherType = 'receipt' | 'payment'; // قبض (Receipt) أو صرف (Payment)

export interface VoucherEntryLine {
  id: string;
  accountId: string;
  accountCode?: string;
  accountName: string;
  analyticalAccount?: string;
  amount: number;
  debit?: number;
  credit?: number;
  currency: 'يمني' | 'دولار' | 'سعودي';
  notes?: string;
  referenceNumber?: string;
  costCenterId?: string;
  costCenterName?: string;
  attachmentName?: string;
  attachmentData?: string; // base64 or placeholder preview
}

export type VoucherExpenseCategory =
  | 'rent'
  | 'salaries'
  | 'utilities'
  | 'hospitality'
  | 'transport'
  | 'maintenance'
  | 'general';

export interface Voucher {
  id: string;
  voucherNumber: string;
  type: VoucherType;
  partyName: string; // Customer, Supplier, or Account
  amount: number;
  date: string;
  sourceAccount: string; // الصندوق الرئيسي، بنك الراجحي، العهدة
  currencyCode?: string; // مثل: YER أو يمني
  currencySymbol?: string;
  exchangeRate?: number; // سعر الصرف مقابل الريال اليمني وقت السند
  notes: string;
  category: string;
  entries?: VoucherEntryLine[];
  voucherPaymentMethod?: 'cash' | 'card' | 'bank_transfer'; // طريقة الدفع في السند (#29)
  referenceNumber?: string; // رقم المرجع / الحوالة / الشيك
  postingStatus?: PostingStatus; // حالة الترحيل والاعتماد: مسودة / مرحل / معتمد
  approvedBy?: string;
  approvedAt?: string;
  postedAt?: string;
  isLocked?: boolean;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy?: string;
  createdAt?: string;
  costCenterId?: string;
  costCenterName?: string;
  isPettyCash?: boolean; // مصروف عهدة / نثرية يومية (#37)
  expenseCategory?: VoucherExpenseCategory; // تصنيف النثريات (#37 الجدد)
}

export interface AccountParty {
  id: string;
  name: string;
  type: 'customer' | 'supplier' | 'treasury' | 'bank';
  phone: string;
  balance: number; // positive = we owe them or credit, negative = they owe us or debit (unified in YER base)
  vatNumber?: string;
  notes?: string;
  creditLimit?: number; // الحد الأقصى للدين المسموح به للعميل (0 أو undefined = بدون سقف مخصص)
  priceTier?: CustomerPriceTier; // فئة تسعيرة العميل (تجزئة / نصف جملة / جملة)
  blockedProductIds?: string[]; // الأصناف المحظور بيعها لهذا العميل (#10)
}

export interface BranchRecord {
  id: string;
  code: string;
  name: string;
  location?: string;
  phone?: string;
  managerName?: string;
  defaultWarehouseId?: string;
  defaultCashDrawerId?: string;
  isMain?: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Warehouse {
  id: string;
  name: string;
  location: string;
  branchId?: string;
  isReadyGoods?: boolean; // مخزن الإنتاج التام / البضائع الجاهزة
  isSamplesWarehouse?: boolean; // مخزن الهدايا والعينات المجانية (#16 الجدد)
  itemCount: number;
  totalValue: number;
}

export interface StockTransfer {
  id: string;
  date: string;
  fromWarehouseId: string;
  toWarehouseId: string;
  productId: string;
  productName: string;
  quantity: number;
  branchId?: string;
  branchName?: string;
  performedBy?: string;
  notes?: string;
  status?: 'pending' | 'approved' | 'rejected'; // حالة اعتماد التحويل المخزني (#27 الجدد)
  approvedBy?: string;
  approvedAt?: string;
}

export interface SupplierQuote {
  id: string;
  quoteNumber: string;
  supplierName: string;
  supplierPhone?: string;
  date: string;
  validUntil: string;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  exchangeRate: number;
  items: InvoiceLineItem[];
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  deliveryDays: number;
  notes?: string;
  status: 'pending' | 'approved' | 'converted';
  convertedInvoiceNumber?: string;
}

export interface JournalEntryLine {
  accountId: string;
  accountName: string;
  debit: number; // مدين
  credit: number; // دائن
  description: string;
  costCenterId?: string;
  costCenterName?: string;
}

export interface JournalEntry {
  id: string;
  entryNumber: string;
  date: string;
  description: string;
  lines: JournalEntryLine[];
  totalDebit: number;
  totalCredit: number;
  isAutoPosted?: boolean;
  sourceRef?: string;
  referenceNumber?: string; // رقم المرجع / الحوالة المستندية
  voucherType?: 'daily' | 'auto' | 'adjustment' | 'transfer';
  postingStatus?: PostingStatus;
  approvedBy?: string;
  approvedAt?: string;
  postedAt?: string;
  isLocked?: boolean;
  currencyCode?: CurrencyCode;
  exchangeRate?: number;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy?: string;
  createdAt?: string;
  costCenterId?: string;
  costCenterName?: string;
}

export interface CashAccountTransferRecord {
  id: string;
  transferNumber: string;
  date: string;
  fromType: 'drawer' | 'account';
  fromId: string;
  fromName: string;
  toType: 'drawer' | 'account';
  toId: string;
  toName: string;
  amount: number;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  exchangeRate: number;
  targetAmount?: number;
  targetCurrencyCode?: CurrencyCode;
  targetCurrencySymbol?: string;
  baseAmountYER: number;
  referenceNumber?: string; // رقم المرجع / الحوالة البنكية أو الصرافة
  notes?: string;
  postingStatus: PostingStatus;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy: string;
  createdAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success' | 'alert';
  timestamp: string;
  read: boolean;
  actionRoute?: string;
}

export interface StoreSettings {
  // 1. الهوية والظهور العام للمتجر (1-10)
  storeName: string;
  merchantName?: string;
  logoUrl?: string;
  phone: string;
  secondaryPhone?: string;
  address: string;
  vatNumber: string;
  crNumber: string;
  signatureUrl?: string; // توقيع المنشأة / الفاتورة
  englishName?: string; // الاسم بالإنجليزية (Name)
  englishAddress?: string; // العنوان بالإنجليزية (Address)
  accountVerificationTemplate?: string; // نموذج المصادقة على الحساب
  invoiceFooterNote: string;
  uiLanguage?: 'ar' | 'ar_en';
  uiFont?: 'cairo' | 'ibm' | 'tajawal';
  accentColor?: 'teal' | 'emerald' | 'indigo' | 'blue' | 'amber';
  iconStyle?: 'duotone' | 'outline' | 'bold';
  showWelcomeBanner?: boolean;
  hiddenHomeSections?: string[];
  homeSectionOrder?: string[];

  // 2. فواتير المبيعات والمشتريات (11-25)
  allowNegativeStock: boolean;
  invoiceNumberingMode?: 'auto' | 'manual';
  requireCustomerName?: boolean;
  warnBelowCostSale?: boolean;
  discountInputMode?: 'amount' | 'percent';
  enableExternalRefField?: boolean;
  enableSalesRepField?: boolean;
  defaultWarehouseId?: string;
  enableVatTax?: boolean;
  vatRatePercent?: number;
  allowInlinePriceEdit?: boolean;
  showCustomerPrevBalance?: boolean;
  enableInvoiceDrafts?: boolean;
  enableBarcodeScanning?: boolean;
  autoRoundTotals?: boolean;
  confirmBeforeInvoiceSave?: boolean;

  // 3. الطباعة وتصدير الصور وخيارات أونكس (26-35)
  defaultPrintSize?: '80mm' | '58mm' | 'A4';
  autoSaveInvoicePng?: boolean;
  printBarcodeOnInvoice?: boolean;
  networkPrinterEnabled?: boolean;
  networkPrinterIp?: string;
  networkPrinterPort?: number;
  oneClickWhatsappShare?: boolean;
  printFontScale?: 'small' | 'medium' | 'large';
  printMarginMm?: number;
  showQrOnInvoice?: boolean;
  autoPrintSecondCopy?: boolean;
  alwaysPreviewBeforePrint?: boolean;

  // إعدادات خيارات الطباعة المعتمدة (Onyx Print Options)
  printShowPersonalData?: boolean; // إظهار البيانات (طباعة البيانات الشخصية)
  printElectronicInvoice?: boolean; // طباعة الفاتورة الإلكترونية
  printHeaderLinesCount?: number; // عدد الأسطر أعلى الصفحة (1، 2، 3...)
  printSortAscending?: boolean; // طباعة البيانات تصاعدياً (من التاريخ الأقدم للأحدث)
  printShowDate?: boolean; // إظهار التاريخ (إظهار التاريخ أسفل الطباعة)
  printAllCurrencies?: boolean; // طباعة الحساب بجميع العملات
  printDebitLabel?: string; // تسمية مدين
  printCreditLabel?: string; // تسمية دائن
  printStatementFooterNote?: string; // ملاحظة أسفل الكشف
  printInvoiceFooterNote?: string; // ملاحظة أسفل الفاتورة
  printShowBalanceBelowVoucher?: boolean; // إظهار رصيد الحساب أسفل السند
  printNumberToWords?: boolean; // تفقيط الأرقام
  printHideDocColumnInStatement?: boolean; // إخفاء عمود المستند في الكشف
  printTotalOperationsBelowAccount?: boolean; // إجمالي العمليات أسفل الحساب
  printEachInvoiceOnPage?: boolean; // طباعة كل فاتورة في صفحة
  printSignatureOnInvoices?: boolean; // طباعة التوقيع في الفواتير

  // 4. إدارة المخازن والأصناف (36-50)
  enableLowStockAlerts?: boolean;
  enableExpiryTracking?: boolean;
  barcodePrefix?: string;
  enableMultiUnits?: boolean;
  customUnitsList?: Array<{ name: string; factor: number }>;
  enableSubCategories?: boolean;
  enableMobileQuickCount?: boolean;
  preventDuplicateProduct?: boolean;
  useWeightedAvgCost?: boolean;
  hideInactiveProducts?: boolean;
  enableProductThumbnails?: boolean;
  enableCustomerPriceTiers?: boolean;
  archiveDeletedProducts?: boolean;
  enableSerialNumbers?: boolean;
  mainWarehouseId?: string;

  // 5. الحسابات والعملات (51-65)
  defaultCurrency: 'YER' | 'SAR' | 'USD';
  enableMultiCurrency?: boolean;
  autoPostJournalEntries?: boolean;
  enableCreditLimitAlerts?: boolean;
  autoCalculateFxGains?: boolean;
  showLiveItemProfitOnSale?: boolean;
  autoFractionAdjustment?: boolean;
  restrictCashVoucherRoles?: boolean;
  enableTriCurrencyDrawerReports?: boolean;
  minCashDrawerAlert?: number;
  archiveInactiveAccounts?: boolean;

  // 6. الأمان والصلاحيات والنسخ الاحتياطي (66-80)
  autoBackupDaily: boolean;
  lastBackupDate?: string;
  idleAutoLockMinutes?: number;
  cloudBackupProvider?: 'none' | 'google_drive' | 'telegram';
  telegramBotToken?: string;
  telegramChatId?: string;
  enableAuditTrail?: boolean;
  encryptLocalBackup?: boolean;
  autoLogoutOnExit?: boolean;
  preventScreenshotsMode?: boolean;
  alertOnFailedPin?: boolean;
  maintenanceMode?: boolean;

  // 7. الإشعارات والرسائل الذكية (81-90)
  whatsappVoucherAutoSend?: boolean;
  scheduledStatementFreq?: 'off' | 'weekly' | 'monthly';
  enableOverdueDebtAlerts?: boolean;
  overdueDebtAlertDays?: number;
  notifyOnPurchaseArrival?: boolean;
  newCustomerWelcomeMsg?: string;
  enableBarcodeSound: boolean;
  alertSoundTone?: 'chime' | 'beep' | 'soft' | 'silent';
  morningLowCashAlert?: boolean;
  dailySalesEmailDigest?: string;
  enableDailyEmailReport?: boolean;
  enableToastPopups?: boolean;
  enableBackgroundVoucherNotifications?: boolean;

  // 8. خصائص الأدوات المتقدمة الإضافية
  enableFastPullHome?: boolean; // شريط السحب السريع بالرئيسية (#9)
  autoUpdateCostOnPurchase?: boolean; // تحديث التكلفة الافتراضية تلقائياً عند الشراء (#17)
  expiryAlertDays?: number; // مهلة التنبيه قبل انتهاء الصلاحية بالأيام (#24)
  pettyCashDailyLimit?: number; // سقف المصروفات النثرية اليومية (#37)
  customPrintPaperWidth?: 'A4' | '80mm' | '58mm'; // تفضيل عرض الطباعة المباشر (#7)
  backupEncryptionPassphrase?: string; // كلمة مرور تشفير النسخة المحلية (#41)

  // 9. أدوات الذكاء الميداني والأمن السيبراني الـ 50 الجديدة
  autoBackupEvery24h?: boolean; // النسخ التلقائي المجدول كل 24 ساعة (#41)
  lastAutoBackupAt?: string;
  workingHoursLockEnabled?: boolean; // القفل التلقائي خارج ساعات العمل (#42)
  workingHoursStart?: string; // مثل "08:00"
  workingHoursEnd?: string; // مثل "22:00"
  weeklyVacuumEnabled?: boolean; // التنظيف والضغط الأسبوعي لقاعدة البيانات (#44)
  lastWeeklyVacuumAt?: string;
  wifiRestrictionEnabled?: boolean; // حصر دخول النظام على شبكة المحل (#46)
  allowedWifiIpPrefix?: string; // مثل "192.168.1." أو اسم/عنوان IP الشبكة المصرح بها
  privacyMaskMode?: boolean; // وضع التمويه والخصوصية الفوري للأرقام (#48)
  accountAvatarDataUrl?: string; // صورة الملف الشخصي المضغوطة للمزامنة السحابية الفورية
  settingsPinLockEnabled?: boolean; // قفل الإعدادات وإدارة الحساب برمز أمان (PIN)
  lastCloudBackupAt?: string; // تاريخ ووقت آخر نسخة احتياطية سحابية يدوية
  lastCloudBackupDevice?: string; // اسم الجهاز الذي أنشأ النسخة السحابية
  activeFiscalYear?: string; // السنة المالية النشطة (مثل 2026)
  defaultBranchName?: string; // الفرع الافتراضي لبيانات السجل
  aiAssistantEnabled?: boolean; // تفعيل المساعد الذكي لنظام تاجر سوفت
  aiAssistantPreferredDialect?: 'auto' | 'fusha' | 'yemeni' | 'gulf' | 'egyptian' | 'levantine' | 'english';
  aiAssistantIncludeStoreContext?: boolean; // إرفاق ملخص إحصائيات المتجر للإجابة الدقيقة
  aiAssistantShareMode?: 'summary_links' | 'text_only' | 'direct_copy'; // 1. مشاركة الروابط والردود
  aiAssistantVoiceTone?: 'calm_arabic' | 'confident_formal' | 'natural_chat' | 'disabled'; // 2. صوت المساعد
  aiAssistantInterruptOnSpeech?: boolean; // 3. مقاطعة الردود أثناء التحدث
  aiAssistantShowExplanations?: boolean; // 4. عرض الشرح والنصوص
  aiAssistantQuickMicMode?: 'tap_to_talk' | 'hold_to_talk' | 'instant_send'; // 6. التحدث السريع بالميكروفون
  aiAssistantScreenContextEnabled?: boolean; // 7. سياق الشاشة والفواتير
  aiAssistantCustomerDataUsage?: 'full_context' | 'anonymized' | 'disabled'; // 8. بيانات العملاء والحسابات
  aiAssistantSubscriptionTier?: 'active_trial' | 'unlimited' | 'locked'; // 9. حالة الاشتراك والرصيد
  aiAssistantLockScreenAccess?: boolean; // 10. استخدام المساعد على شاشة القفل
  aiAssistantAccountingMode?: 'detailed_steps' | 'quick_summary'; // 11. وضع الرد المحاسبي

  // 10. شاشة خيارات أخرى المعتمدة (Other Options Screen - 11 عناصر بالترتيب)
  allowEditVoucherDate?: boolean; // تعديل تاريخ العملية في القيود
  defaultCashDrawerId?: string; // حساب الصندوق الإفتراضي
  useWhatsAppBusiness?: boolean; // استخدام واتساب للأعمال
  barcodeScannerType?: 'camera' | 'external'; // نوع الباركود (الكاميرا / قارئ خارجي)
  autoFillSalePriceOnSelect?: boolean; // إضافة سعر الصنف تلقائياً في الفاتورة
  autoSetDefaultQtyOne?: boolean; // إضافة الكمية (1) تلقائياً في الفاتورة
  autoUpdateSalePriceOnInvoice?: boolean; // تحديث أسعار البيع عند إدخال الفاتورة
  hideTaxInPurchases?: boolean; // إخفاء الضريبة من المشتريات
  hideTaxInSales?: boolean; // إخفاء الضريبة من المبيعات
  showTimeInAccountStatement?: boolean; // إظهار الوقت في شاشة الحساب
  requirePasswordOnLogin?: boolean; // تفعيل كلمة السر - طلب كلمة السر عند الدخول (الصورة 2)
  loginLanguage?: 'ar' | 'en'; // لغة شاشة الدخول
  rememberLoginCredentials?: boolean; // تذكر بياناتي
  lastLoginUserNumber?: number; // رقم آخر مستخدم سجل الدخول
}

export interface AiChatAction {
  target: string;
  label: string;
  primary?: boolean;
}

export interface AiGeneratedMedia {
  id: string;
  type: 'image' | 'video';
  url: string; // Data URL or Blob URL
  posterUrl?: string; // Poster thumbnail for videos
  mimeType: string;
  prompt: string;
  title: string;
  description?: string;
  downloadName?: string;
  aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3';
  duration?: number; // Video duration in seconds
  source?: 'gemini' | 'creative_engine';
  videoSpec?: {
    title: string;
    subtitle: string;
    badge: string;
    price?: string;
    theme: string;
    category: string;
    aspectRatio: string;
  };
  createdAt?: string;
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  dialect?: string;
  suggestedAction?: string;
  suggestedActions?: AiChatAction[];
  isFallback?: boolean;
  errorMessage?: string;
  modelUsed?: string;
  draftType?: 'sales_invoice' | 'receipt_voucher' | 'payment_voucher' | 'new_product';
  followUpQuestions?: string[];
  imageAttachment?: {
    url: string; // base64 preview data URL
    name?: string;
    size?: number;
  };
  audioAttachment?: {
    url?: string;
    duration?: number;
  };
  generatedMedia?: AiGeneratedMedia;
}

export interface InvoiceDraftRecord {
  id: string;
  type: 'sale' | 'purchase';
  partyName: string;
  partyPhone?: string;
  warehouseId?: string;
  currencyCode: CurrencyCode;
  items: InvoiceLineItem[];
  discountAmount: number;
  otherFees: number;
  deliveryFee?: number;
  salesRep?: string;
  salesRepCommissionPercent?: number;
  holdBarcode?: string; // باركود مؤقت للفاتورة المعلقة (#3)
  notes?: string;
  savedAt: string;
}

export interface EmployeeCustodyRecord {
  id: string;
  referenceNumber: string;
  employeeName: string;
  employeePhone?: string;
  type: 'custody' | 'advance'; // عهدة عمل أم سلفة شخصية (#33)
  amountYER: number;
  settledAmountYER: number;
  currencyCode: CurrencyCode;
  issuedDate: string;
  status: 'open' | 'partial' | 'settled';
  notes?: string;
}

export interface CustomSubAccount {
  id: string;
  code: string;
  name: string;
  parentCategory: 'assets' | 'liabilities' | 'equity' | 'revenue' | 'expenses';
  normalSide: 'debit' | 'credit';
  createdAt: string;
}

export interface SystemErrorLogEntry {
  id: string;
  timestamp: string;
  source: string;
  message: string;
  stack?: string;
}

export interface SystemUserWorkPermissions {
  canCreateSales: boolean;
  canEditPrices: boolean;
  canApplyDiscounts: boolean;
  canSellBelowCost: boolean;
  canEditOrDeleteInvoices: boolean;
  canManagePurchases: boolean;
  canIssueVouchers: boolean;
  canViewProfitsAndCosts: boolean;
  canViewReports: boolean;
  canManageWarehouse: boolean;
  canStockAdjustments: boolean;
  canManageAccounts: boolean;
  canExportBackup: boolean;
  canViewAuditLog: boolean;
  canManageBranches?: boolean;
}

export interface SystemUserAccount {
  id: string;
  fullName: string;
  username: string;
  phone?: string;
  jobTitle: string;
  baseRole: StaffRoleKey;
  pin: string;
  status: 'active' | 'suspended';
  assignedBranchId?: string; // معرف الفرع المخصص للمستخدم أو 'all' لجميع الفروع
  canSwitchBranch?: boolean; // السماح بالتنقل بين الفروع من الجلسة
  canViewAllBranchesReports?: boolean; // السماح بمشاهدة تقارير جميع الفروع المجمعة
  assignedWarehouseId?: string;
  assignedDrawerId?: string;
  workShiftStart?: string;
  workShiftEnd?: string;
  workDays?: string;
  maxDiscountPercent: number;
  maxInvoiceAmountYER: number;
  notes?: string;
  permissions: SystemUserWorkPermissions;
  createdAt: string;
  updatedAt: string;
}

export interface UserPermissionRole {
  id: string;
  name: string;
  role: 'admin' | 'cashier' | 'accountant' | 'warehouse_keeper';
  canCreateSales: boolean;
  canEditPrices: boolean;
  canViewReports: boolean;
  canManageWarehouse: boolean;
  canExportBackup: boolean;
}

export type QuoteStatus = 'draft' | 'approved' | 'converted' | 'expired';

export interface CommercialQuote {
  id: string;
  quoteNumber: string;
  customerName: string;
  customerPhone?: string;
  date: string;
  validUntil: string;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  items: InvoiceLineItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: QuoteStatus;
  notes?: string;
  convertedInvoiceNumber?: string;
}

export interface InstallmentRecord {
  id: string;
  referenceNumber: string;
  partyName: string;
  partyPhone?: string;
  direction: 'receivable' | 'payable'; // مستحق لنا (عميل) أو علينا (مورد)
  relatedInvoiceNumber?: string;
  dueDate: string;
  amount: number;
  currencySymbol: string;
  status: 'pending' | 'overdue' | 'paid';
  paidDate?: string;
  notes?: string;
}

export interface PromoCoupon {
  id: string;
  code: string;
  title: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minInvoiceAmount: number;
  expiryDate: string;
  usageCount: number;
  isActive: boolean;
}

export interface ProductBatchInfo {
  id: string;
  productId: string;
  productName: string;
  batchNumber: string;
  expiryDate: string;
  warrantyMonths: number;
  quantity: number;
  notes?: string;
}

export type StaffRoleKey = 'admin' | 'cashier' | 'accountant' | 'warehouse_keeper';

export interface DeviceUser {
  id: string;
  userNumber: number; // الرقم التسلسلي مثل 1, 2, 3
  name: string;
  username?: string;
  role: StaffRoleKey;
  passwordHash: string; // تجزئة مشفرة محلياً
  requiresExternalSecurity?: boolean; // هل يتطلب شاشة الأمان الخارجية (اختصار الرقم 1)
  isActive: boolean;
  lastLoginAt?: string;
  createdAt: string;
}

export interface SecuritySettings {
  pinEnabled: boolean;
  biometricEnabled: boolean;
  activeRole: StaffRoleKey;
  activeUserName: string;
  activeUserId?: string;
  pins: Record<StaffRoleKey, string>;
  autoLockOnStart: boolean;
  adminOnlyUnlock?: boolean;
  requirePasswordOnLogin?: boolean; // تفعيل كلمة السر - طلب كلمة السر عند الدخول (الصورة 2)
  masterPasswordHash?: string; // كلمة السر المعتمدة محلياً
  deviceUsers?: DeviceUser[]; // مستخدمو الجهاز الواحد
}

export interface CashDrawer {
  id: string;
  name: string;
  location: string;
  branchId?: string;
  currencyCode?: CurrencyCode;
  currencySymbol: string;
  drawerType?: 'cash' | 'bank' | 'exchange';
  openingBalance: number;
  currentBalance: number;
  assignedRole: StaffRoleKey;
  status: 'open' | 'closed';
  lastClosedDate?: string;
  maxCashLimit?: number; // الحد الأعلى المسموح به في الدرج قبل الترحيل للخزينة (#32 الجدد)
}

export interface DailyClosureRecord {
  id: string;
  closureNumber: string;
  date: string;
  closedAt: string;
  drawerId: string;
  drawerName: string;
  closedByName: string;
  closedByRole: StaffRoleKey;
  openingBalance: number;
  cashSalesTotal: number;
  cashReceiptsTotal: number;
  cashPaymentsTotal: number;
  expectedBalance: number;
  actualCountedBalance: number;
  variance: number;
  currencySymbol: string;
  notes?: string;
}

export type ThermalPaperWidth = '58mm' | '80mm';

export type AuditActionType =
  | 'invoice_create'
  | 'invoice_edit'
  | 'invoice_delete'
  | 'invoice_restore'
  | 'invoice_merge'
  | 'invoice_adjust'
  | 'voucher_create'
  | 'voucher_edit'
  | 'voucher_delete'
  | 'product_add'
  | 'product_edit'
  | 'price_change'
  | 'product_delete'
  | 'stock_writeoff'
  | 'warehouse_add'
  | 'warehouse_edit'
  | 'warehouse_delete'
  | 'account_edit'
  | 'account_delete'
  | 'currency_delete'
  | 'warehouse_transfer'
  | 'transfer_approve'
  | 'transfer_reject'
  | 'drawer_transfer'
  | 'shift_closure'
  | 'cheque_status'
  | 'security_change'
  | 'user_create'
  | 'user_edit'
  | 'user_delete'
  | 'user_switch'
  | 'failed_pin'
  | 'backup_restore'
  | 'below_cost_sale'
  | 'credit_limit_block'
  | 'currency_rate_update'
  | 'shipping_cost_allocate'
  | 'sales_return'
  | 'purchase_return'
  | 'balance_reconciliation'
  | 'product_status_toggle'
  | 'product_merge'
  | 'stock_adjustment'
  | 'custody_issue'
  | 'custody_settle'
  | 'journal_archive'
  | 'emergency_restore'
  | 'selective_reset'
  | 'settings_change'
  | 'journal_create'
  | 'journal_edit'
  | 'journal_delete'
  | 'record_post'
  | 'record_approve'
  | 'account_transfer'
  | 'system_maintenance'
  | 'network_sync'
  | 'subscription_update'
  | 'opening_balance'
  | 'debit_credit_note'
  | 'cost_center'
  | 'branch_manage'
  | 'branch_switch';

export type AuditSeverity = 'normal' | 'warning' | 'critical';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  date: string;
  time: string;
  actorName: string;
  actorRole: StaffRoleKey;
  actionType: AuditActionType;
  entityType: 'invoice' | 'voucher' | 'product' | 'warehouse' | 'drawer' | 'security' | 'backup' | 'currency' | 'account' | 'journal' | 'system' | 'opening_balance' | 'adjustment' | 'note' | 'cost_center' | 'branch';
  entityRef: string;
  description: string;
  beforeSummary?: string;
  afterSummary?: string;
  severity: AuditSeverity;
  amount?: number;
  branchId?: string;
  branchName?: string;
}

// === الأنواع الجديدة للأدوات الـ 50 المتقدمة المربوطة بجذور النظام ===

export interface StockReservation {
  id: string;
  reservationNumber: string;
  customerName: string;
  customerPhone?: string;
  warehouseId?: string;
  warehouseName?: string;
  items: InvoiceLineItem[];
  holdHours: number;
  createdAt: string;
  expiresAt: string;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  totalAmount: number;
  status: 'active' | 'converted' | 'expired' | 'cancelled';
  notes?: string;
  convertedInvoiceNumber?: string;
}

export interface DeletedInvoiceRecord {
  id: string;
  invoice: Invoice;
  deletedAt: string;
  deletedBy: string;
  reason?: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  supplierPhone?: string;
  warehouseId?: string;
  warehouseName?: string;
  date: string;
  expectedDeliveryDate?: string;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  exchangeRate: number;
  items: InvoiceLineItem[];
  subtotal: number;
  shippingCost: number;
  totalAmount: number;
  status: 'draft' | 'sent' | 'received' | 'converted' | 'cancelled';
  convertedInvoiceNumber?: string;
  notes?: string;
}

export interface SupplierEvaluation {
  id: string;
  supplierName: string;
  evaluatedAt: string;
  onTimeScore: number; // 1-5
  qualityScore: number; // 1-5
  priceScore: number; // 1-5
  overallScore: number;
  note?: string;
}

export interface SupplierContract {
  id: string;
  contractNumber: string;
  supplierName: string;
  startDate: string;
  endDate: string;
  valueYER: number;
  autoRenew: boolean;
  termsSummary?: string;
  status: 'active' | 'renewed' | 'expired';
}

export interface ConsignmentRecord {
  id: string;
  consignmentNumber: string;
  supplierName: string;
  productId: string;
  productName: string;
  qtyReceived: number;
  qtySold: number;
  agreedUnitCost: number;
  settledAmount: number;
  currencyCode: CurrencyCode;
  receivedDate: string;
  status: 'active' | 'settled';
  notes?: string;
}

export interface ProductSerialRecord {
  id: string;
  productId: string;
  productName: string;
  serialNumber: string;
  status: 'available' | 'sold' | 'damaged';
  invoiceNumber?: string;
  customerName?: string;
  addedAt: string;
}

export interface ChequeRecord {
  id: string;
  chequeNumber: string;
  bankName: string;
  issueDate: string;
  dueDate: string;
  partyName: string;
  direction: 'incoming' | 'outgoing';
  amountYER: number;
  amount?: number;
  currencyCode?: CurrencyCode;
  status: 'pending' | 'cleared' | 'bounced';
  notes?: string;
}

export interface MonthlyBudgetItem {
  id: string;
  category: string;
  categoryLabel: string;
  budgetLimitYER: number;
}

export interface FixedOperatingExpense {
  id: string;
  title: string;
  category: string;
  monthlyAmountYER: number;
  isActive: boolean;
}

export interface FailedPinAttempt {
  id: string;
  timestamp: string;
  attemptedRole?: string;
  dismissed?: boolean;
}

export type WarehouseAlertCategory = 'low_stock' | 'expiry' | 'variance' | 'overstock';

export interface WarehouseVarianceAlertRecord {
  id: string;
  productId: string;
  productName: string;
  warehouseId?: string;
  warehouseName?: string;
  barcode: string;
  unit: string;
  bookQty: number;
  actualQty: number;
  variance: number;
  reason: string;
  date: string;
  source: 'audit' | 'urgent_adjust' | 'negative_stock';
  createdAt: string;
}

export interface WarehouseAlertItem {
  alertKey: string;
  category: WarehouseAlertCategory;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  productId?: string;
  warehouseId?: string;
  warehouseName?: string;
  metricLabel: string;
  dateLabel?: string;
  isRead: boolean;
}

// === منظومة الـ 10 ميزات المتكاملة الجديدة لتاجر سوفت ===

export type OperationsToolId =
  | 'expenses'
  | 'payroll'
  | 'bundles'
  | 'price_catalog'
  | 'fx_exchange'
  | 'margin_pricing'
  | 'debt_aging'
  | 'fixed_assets'
  | 'service_tickets'
  | 'tasks_scheduler';

export type ExpenseCategoryKey =
  | 'rent'
  | 'utilities'
  | 'payroll'
  | 'transport'
  | 'maintenance'
  | 'telecom'
  | 'hospitality'
  | 'taxes'
  | 'other';

export interface OperatingExpenseRecord {
  id: string;
  voucherId?: string;
  voucherNumber?: string;
  date: string;
  category: ExpenseCategoryKey;
  categoryLabel: string;
  title: string;
  amount: number;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  exchangeRate: number;
  amountYER: number;
  drawerName: string;
  paidTo?: string;
  notes?: string;
  createdAt: string;
}

export interface EmployeeProfile {
  id: string;
  name: string;
  roleTitle: string;
  phone?: string;
  baseSalary: number;
  currencyCode: CurrencyCode;
  commissionPercent: number;
  status: 'active' | 'inactive';
  hireDate: string;
  lastPaidDate?: string;
  notes?: string;
}

export interface ProductBundleItem {
  productId: string;
  productName: string;
  quantity: number;
  unitCostYER: number;
  unitSaleYER: number;
}

export interface ProductBundle {
  id: string;
  name: string;
  barcode?: string;
  description?: string;
  items: ProductBundleItem[];
  bundlePriceYER: number;
  isActive: boolean;
  createdAt: string;
}

export interface FxConversionRecord {
  id: string;
  referenceNumber: string;
  date: string;
  fromDrawerId?: string;
  fromDrawerName: string;
  toDrawerId?: string;
  toDrawerName: string;
  fromCurrencyCode: CurrencyCode;
  toCurrencyCode: CurrencyCode;
  fromAmount: number;
  exchangeRate: number;
  toAmount: number;
  fromValueYER: number;
  toValueYER: number;
  notes?: string;
}

export type FixedAssetCategory =
  | 'equipment'
  | 'vehicles'
  | 'furniture'
  | 'computers'
  | 'cooling'
  | 'buildings';

export interface FixedAssetRecord {
  id: string;
  assetCode: string;
  name: string;
  category: FixedAssetCategory;
  purchaseDate: string;
  originalCostYER: number;
  salvageValueYER: number;
  usefulLifeYears: number;
  location?: string;
  status: 'active' | 'disposed';
  notes?: string;
}

export type ServiceTicketStatus =
  | 'inspecting'
  | 'repairing'
  | 'ready'
  | 'delivered'
  | 'cancelled';

export interface ServiceTicketRecord {
  id: string;
  ticketNumber: string;
  customerName: string;
  customerPhone?: string;
  deviceName: string;
  serialOrImei?: string;
  issueDescription: string;
  estimatedCostYER: number;
  finalCostYER: number;
  currencyCode: CurrencyCode;
  dueDate: string;
  createdAt: string;
  status: ServiceTicketStatus;
  warrantyClaim: boolean;
  paidVoucherId?: string;
  notes?: string;
}

export type CommercialTaskCategory =
  | 'collection'
  | 'purchase'
  | 'inventory'
  | 'delivery'
  | 'maintenance'
  | 'general';

export interface CommercialTaskRecord {
  id: string;
  title: string;
  category: CommercialTaskCategory;
  priority: 'high' | 'medium' | 'low';
  dueDate: string;
  relatedPartyName?: string;
  amountYER?: number;
  currencyCode?: CurrencyCode;
  status: 'pending' | 'done';
  notes?: string;
  createdAt: string;
}

// === 5 ميزات تجارية متقدمة جديدة ===
export type TradeFeatureTabId =
  | 'promotions'
  | 'wholesale_orders'
  | 'gift_cards'
  | 'recurring_invoices'
  | 'supplier_compare';

export interface SeasonalPromotion {
  id: string;
  name: string;
  promoType: 'percentage' | 'fixed_amount' | 'quantity_tier';
  productId?: string;
  productName?: string;
  minQty: number;
  discountValue: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  usageCount: number;
  notes?: string;
}

export interface WholesaleOrderItem {
  productId: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPriceYER: number;
  costPriceYER: number;
}

export interface WholesaleDistributionOrder {
  id: string;
  orderNumber: string;
  date: string;
  customerName: string;
  customerPhone?: string;
  routeArea: string;
  repName: string;
  vehicleInfo?: string;
  currencyCode: CurrencyCode;
  paymentMethod: 'cash' | 'credit';
  warehouseId?: string;
  items: WholesaleOrderItem[];
  totalYER: number;
  status: 'draft' | 'loaded' | 'delivered' | 'invoiced' | 'cancelled';
  invoiceNumber?: string;
  notes?: string;
}

export interface GiftCardTransaction {
  id: string;
  date: string;
  type: 'issue' | 'topup' | 'redeem';
  amountYER: number;
  note?: string;
}

export interface GiftCardRecord {
  id: string;
  cardCode: string;
  holderName: string;
  holderPhone?: string;
  initialAmountYER: number;
  remainingBalanceYER: number;
  currencyCode: CurrencyCode;
  issueDate: string;
  expiryDate: string;
  status: 'active' | 'frozen' | 'depleted';
  voucherNumber?: string;
  transactions: GiftCardTransaction[];
}

export interface RecurringInvoiceContract {
  id: string;
  contractNumber: string;
  title: string;
  invoiceType: 'sale' | 'purchase';
  partyName: string;
  paymentMethod: 'cash' | 'credit';
  creditTermsDays: number;
  intervalDays: number;
  nextBillingDate: string;
  lastBilledDate?: string;
  currencyCode: CurrencyCode;
  items: WholesaleOrderItem[];
  totalYER: number;
  status: 'active' | 'paused';
  generatedCount: number;
  notes?: string;
}

export interface SupplierPriceEntry {
  id: string;
  productId: string;
  productName: string;
  supplierName: string;
  unitPrice: number;
  currencyCode: CurrencyCode;
  unitPriceYER: number;
  leadTimeDays: number;
  minOrderQty: number;
  quotedDate: string;
  notes?: string;
}

// === شبكة الواي فاي والأجهزة + الاشتراك والوصول عن بُعد ===
export type DeviceSyncRole = 'primary' | 'secondary';

export interface NetworkDevicePermissions {
  canSales: boolean;
  canInventory: boolean;
  canReports: boolean;
  canInvoices: boolean;
}

export interface NetworkDeviceRecord {
  id: string;
  deviceName: string;
  roleMode: DeviceSyncRole;
  pairingCode: string;
  localAddress?: string;
  platform?: string;
  isOnline: boolean;
  permissions: NetworkDevicePermissions;
  branchId?: string;
  branchName?: string;
  activeUserName?: string;
  lastSyncAt?: string;
  updatedAt: string;
  isCurrentDevice?: boolean;
}

export interface LanNetworkConfig {
  enabled: boolean;
  roleMode: DeviceSyncRole;
  deviceId: string;
  deviceName: string;
  pairingCode: string;
  hostAddress: string;
  autoSyncIntervalSec: number;
  lastLanSyncAt?: string;
  lastSyncDirection?: 'push' | 'pull';
}

export interface LanHostInfo {
  port: number;
  hostIps: string[];
  localUrls: string[];
  hasPrimaryHost: boolean;
  connectedCount: number;
  snapshotVersion: number;
  lastSyncedAt: string | null;
}

export type SubscriptionPlanType = 'trial' | 'monthly' | 'annual' | 'enterprise';
export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'pending';

export interface MerchantSubscriptionRecord {
  id: string;
  merchantTenantId: string;
  merchantCode: string;
  planType: SubscriptionPlanType;
  status: SubscriptionStatus;
  currencyCode: 'YER' | 'SAR' | 'USD';
  priceAmount: number;
  maxDevices: number;
  remoteAccessEnabled: boolean;
  autoCloudSync: boolean;
  startedAt: string;
  expiresAt: string;
  activationRef?: string;
  updatedAt: string;
}

export interface CloudBackupRecordInfo {
  backupAt: string;
  deviceName: string;
  itemsCount: number;
  invoicesCount: number;
  accountsCount: number;
  vouchersCount: number;
  snapshot?: Record<string, unknown>;
}

// === الأرصدة الافتتاحية، التسويات المخزنية، وإشعارات المدين والدائن ===
export type OpeningBalanceCategory = 'inventory' | 'customer' | 'supplier' | 'drawer' | 'account';

export interface OpeningBalanceLineItem {
  targetId: string;
  targetName: string;
  unit?: string;
  quantity?: number;
  unitCost?: number;
  amount: number;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  exchangeRate: number;
  amountBaseYER: number;
  nature: 'debit' | 'credit';
  warehouseId?: string;
  warehouseName?: string;
}

export interface OpeningBalanceRecord {
  id: string;
  docNumber: string;
  category: OpeningBalanceCategory;
  date: string;
  mode: 'set' | 'adjust';
  currencyCode: CurrencyCode;
  currencySymbol: string;
  exchangeRate: number;
  totalBaseYER: number;
  lines: OpeningBalanceLineItem[];
  journalEntryNumber?: string;
  notes?: string;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy: string;
  createdAt: string;
}

export type StockAdjustmentMode = 'audit_variance' | 'waste_damage' | 'expiry_writeoff';

export interface StockAdjustmentVoucherLine {
  productId: string;
  productName: string;
  barcode?: string;
  unit: string;
  unitFactor: number;
  bookQty: number;
  actualQty: number;
  varianceQty: number;
  varianceBaseQty: number;
  unitCostYER: number;
  totalValueYER: number;
  reason: string;
}

export interface StockAdjustmentVoucher {
  id: string;
  docNumber: string;
  mode: StockAdjustmentMode;
  date: string;
  warehouseId: string;
  warehouseName: string;
  referenceNumber?: string;
  currencyCode: CurrencyCode;
  exchangeRate: number;
  totalValueYER: number;
  lines: StockAdjustmentVoucherLine[];
  notes?: string;
  postingStatus: PostingStatus;
  postedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  isLocked?: boolean;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy: string;
  createdAt: string;
}

export interface DebitCreditNoteRecord {
  id: string;
  noteNumber: string;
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
  currencySymbol: string;
  exchangeRate: number;
  amountBaseYER: number;
  referenceNumber?: string;
  reason: string;
  notes?: string;
  postingStatus: PostingStatus;
  postedAt?: string;
  approvedBy?: string;
  approvedAt?: string;
  isLocked?: boolean;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy: string;
  createdAt: string;
}

export type CostCenterCategory = 'branch' | 'department' | 'project' | 'sales_channel' | 'warehouse';

export interface CostCenterRecord {
  id: string;
  code: string;
  name: string;
  parentId?: string;
  centerType: 'main' | 'sub';
  category: CostCenterCategory;
  managerName?: string;
  budgetYER?: number;
  notes?: string;
  isActive: boolean;
  branchId?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy: string;
  createdAt: string;
}

export interface LinkedGoogleAccount {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  addedAt: string;
  lastActiveAt: string;
  lastSyncedAt?: string;
  lastBackupAt?: string;
  lastBackupDevice?: string;
}

export interface CompanyProfile {
  id: string;
  userId?: string;
  name: string;
  activityType?: string;
  logoUrl?: string;
  defaultCurrency: 'YER' | 'SAR' | 'USD';
  vatNumber?: string;
  commercialRegister?: string;
  phone?: string;
  address?: string;
  isDefault?: boolean;
  createdAt: string;
  updatedAt: string;
}
