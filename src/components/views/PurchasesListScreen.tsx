import React, { useState } from 'react';
import {
  ShoppingCart,
  Search,
  Download,
  SlidersHorizontal,
  Plus,
  Calendar,
  Warehouse as WarehouseIcon,
  ChevronRight,
  Printer,
  FileSpreadsheet,
  ArrowUpDown,
  Filter,
  CheckCircle2,
  Clock,
  RotateCcw,
  Scale,
  Pencil,
  Trash2,
  AlertTriangle,
  Truck,
  ClipboardCheck,
  X,
  Share2,
  BookOpen,
  FileText,
  Lock,
  ShieldCheck,
  CheckCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Invoice } from '../../types';
import { InvoiceAdjustmentModal } from '../modals/InvoiceAdjustmentModal';
import {
  OfficialLetterheadBanner,
  OfficialSignoffFooter,
} from '../OfficialTaxDocument';
import { DocumentViewButton } from '../DocumentViewButton';
import { shareProfessionalDocument } from '../../utils/pdfShare';

interface PurchasesListScreenProps {
  onOpenNewPurchase?: () => void;
}

export const PurchasesListScreen: React.FC<PurchasesListScreenProps> = ({ onOpenNewPurchase }) => {
  const {
    invoices,
    accounts,
    openModal,
    setActiveTab,
    setPurchaseSubView,
    setEditingInvoice,
    updateInvoice,
    deleteInvoice,
    warehouses,
    isReadingMode,
    toggleReadingMode,
    storeSettings,
    postOrApproveInvoice,
    convertToBaseYER,
  } = useApp();

  const [adjustingInvoice, setAdjustingInvoice] = useState<Invoice | null>(null);
  const [grnInvoice, setGrnInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'cash' | 'credit' | 'return'>('all');
  const [postingFilter, setPostingFilter] = useState<'all' | 'draft' | 'posted' | 'approved'>('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Filter purchase invoices only
  const purchaseInvoices = invoices.filter((inv) => inv.type === 'purchase');

  const uniqueBranches = React.useMemo(() => {
    const set = new Set<string>();
    purchaseInvoices.forEach((inv) => {
      if (inv.branchName) set.add(inv.branchName);
    });
    return Array.from(set);
  }, [purchaseInvoices]);

  const uniqueUsers = React.useMemo(() => {
    const set = new Set<string>();
    purchaseInvoices.forEach((inv) => {
      if (inv.createdBy) set.add(inv.createdBy);
    });
    return Array.from(set);
  }, [purchaseInvoices]);

  // تنبيه فواتير الموردين المستحقة خلال 3 أيام أو المتأخرة (#13)
  const urgentDuePurchases = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return purchaseInvoices.filter((inv) => {
      if (inv.isReturn || (inv.remainingAmount ?? 0) <= 0 || !inv.dueDate) return false;
      const diffDays = Math.ceil((new Date(inv.dueDate).getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 3;
    });
  }, [purchaseInvoices]);

  // Filter based on search, warehouse, and type
  const filteredPurchases = purchaseInvoices.filter((inv) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.partyName.toLowerCase().includes(q) ||
      (inv.shipmentNumber && inv.shipmentNumber.toLowerCase().includes(q)) ||
      (inv.creditNoteRef && inv.creditNoteRef.toLowerCase().includes(q)) ||
      (inv.warehouseName && inv.warehouseName.toLowerCase().includes(q)) ||
      (inv.branchName && inv.branchName.toLowerCase().includes(q)) ||
      (inv.createdBy && inv.createdBy.toLowerCase().includes(q)) ||
      (inv.fiscalYear && inv.fiscalYear.toLowerCase().includes(q));

    const matchesWarehouse = warehouseFilter === 'all' || inv.warehouseId === warehouseFilter;
    const matchesBranch = branchFilter === 'all' || inv.branchName === branchFilter;
    const matchesUser = userFilter === 'all' || inv.createdBy === userFilter;
    const matchesDateFrom = !dateFrom || inv.date >= dateFrom;
    const matchesDateTo = !dateTo || inv.date <= dateTo;

    let matchesType = true;
    if (typeFilter === 'cash') {
      matchesType = inv.purchaseType === 'cash' || inv.paymentMethod === 'cash';
    } else if (typeFilter === 'credit') {
      matchesType = inv.purchaseType === 'credit' || inv.paymentMethod === 'credit';
    } else if (typeFilter === 'return') {
      matchesType = !!inv.isReturn;
    }

    const effectivePostState = inv.postingStatus || (inv.isLocked ? 'approved' : 'posted');
    const matchesPosting = postingFilter === 'all' || effectivePostState === postingFilter;

    return (
      matchesSearch &&
      matchesWarehouse &&
      matchesBranch &&
      matchesUser &&
      matchesDateFrom &&
      matchesDateTo &&
      matchesType &&
      matchesPosting
    );
  });

  // Calculate total amounts for visible invoices
  const totalAmountSum = filteredPurchases.reduce((acc, cur) => {
    return acc + (cur.netAmount ?? cur.totalAmount);
  }, 0);

  // Get active currency label (defaults to YER/يمني from sample)
  const currencyLabel =
    filteredPurchases[0]?.currencyCode === 'YER'
      ? 'يمني'
      : filteredPurchases[0]?.currencySymbol || 'يمني';

  const handleExport = () => {
    setExportNotice('تم تصدير قائمة المشتريات إلى ملف بيانات بنجاح!');
    setTimeout(() => {
      setExportNotice(null);
    }, 2500);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      'رقم الفاتورة,التاريخ,المورد,المخزن,الفرع,السنة المالية,المستخدم,المبلغ,العملة,الحالة\n' +
      filteredPurchases
        .map(
          (inv) =>
            `"${inv.invoiceNumber}","${inv.date}","${inv.partyName}","${inv.warehouseName || ''}","${inv.branchName || ''}","${inv.fiscalYear || ''}","${inv.createdBy || ''}","${inv.netAmount || inv.totalAmount}","${inv.currencySymbol || 'يمني'}","${inv.status}"`
        )
        .join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `قائمة_المشتريات_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateNew = () => {
    setEditingInvoice(null);
    if (onOpenNewPurchase) {
      onOpenNewPurchase();
    } else {
      openModal('newPurchase');
    }
  };

  const handleEditPurchase = (inv: Invoice) => {
    setEditingInvoice(inv);
    if (onOpenNewPurchase) {
      onOpenNewPurchase();
    } else {
      setPurchaseSubView('new');
    }
  };

  return (
    <div className={`space-y-4 max-w-5xl mx-auto relative ${isReadingMode ? 'pb-10' : 'pb-28'}`}>
      {isReadingMode && (
        <OfficialLetterheadBanner
          storeSettings={storeSettings}
          docTypeBadge="سجل فواتير المشتريات الضريبية"
          title="كشف فواتير المشتريات والتوريد الرسمية"
          subtitle="سجل رسمي معتمد لفواتير التوريد وحسابات الموردين"
          extraMeta={[
            { label: 'عدد الفواتير', value: String(filteredPurchases.length) },
            { label: 'إجمالي المشتريات', value: `${totalAmountSum.toLocaleString('en-US')} ${currencyLabel}` },
          ]}
        />
      )}

      {/* ======================================================== */}
      {/* رأس الشاشة: اسم القائمة "قائمة المشتريات"                */}
      {/* مع أيقونات البحث، التصدير، والخيارات الإضافية في الأعلى */}
      {/* ======================================================== */}
      {!isReadingMode && (
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          
          {/* Right side: Breadcrumb & Title */}
          <div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('home')}
                className="text-xs text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1"
              >
                <span>الرئيسية</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-slate-400">/</span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                المشتريات
              </span>
            </div>

            <div className="flex items-center gap-2.5 mt-1">
              <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shadow-xs">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  قائمة المشتريات
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  سجل ومتابعة فواتير الشراء السابقة وحسابات الموردين
                </p>
              </div>
            </div>
          </div>

          {/* Left side: Header Action Icons */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Search Toggle / Input */}
            <div className="relative min-w-[200px] sm:min-w-[260px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث برقم الفاتورة أو المورد أو المخزن..."
                className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 sm:px-3 sm:py-2 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              title="طباعة قائمة المشتريات"
            >
              <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">طباعة</span>
            </button>

            <DocumentViewButton
              variant="compact"
              getPayload={() => {
                const totalYER = filteredPurchases.reduce((acc, inv) => {
                  const net = inv.netAmount ?? inv.totalAmount;
                  const sign = inv.isReturn ? -1 : 1;
                  return acc + sign * convertToBaseYER(net, inv.currencyCode || 'YER', inv.exchangeRate);
                }, 0);
                return {
                  title: 'كشف قائمة وفواتير المشتريات',
                  subtitle: `عدد الفواتير المعروضة: ${filteredPurchases.length}`,
                  storeName: storeSettings.storeName || 'تاجر سوفت',
                  storePhone: storeSettings.phone,
                  storeAddress: storeSettings.address,
                  vatNumber: storeSettings.vatNumber,
                  dateLabel: new Date().toISOString().split('T')[0],
                  amountInYER: totalYER,
                  summaryRows: [
                    { label: 'عدد الفواتير', value: String(filteredPurchases.length) },
                    { label: 'إجمالي المشتريات', value: `${totalAmountSum.toLocaleString('en-US')} ${currencyLabel}` },
                  ],
                  tableHeaders: ['رقم الفاتورة', 'التاريخ', 'المورد', 'الفرع', 'الصافي', 'العملة', 'المتبقي'],
                  tableRows: filteredPurchases.map((inv) => [
                    inv.invoiceNumber,
                    inv.date,
                    inv.partyName,
                    inv.branchName || '-',
                    (inv.netAmount ?? inv.totalAmount).toLocaleString('en-US'),
                    inv.currencySymbol || 'يمني',
                    (inv.remainingAmount ?? 0).toLocaleString('en-US'),
                  ]),
                  fileName: 'purchases-archive-report',
                };
              }}
              onToggleReadingMode={toggleReadingMode}
              isReadingMode={isReadingMode}
              onPrintDirect={() => window.print()}
              title="عرض ومعاينة قائمة المشتريات وتصدير/فتح PDF بالعملات الثلاث"
            />

            {/* أيقونة التصدير (Export) */}
            <button
              onClick={handleExport}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-650 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="تصدير قائمة المشتريات إلى ملف Excel / CSV"
              aria-label="تصدير"
            >
              <Download className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              <span className="hidden sm:inline">تصدير</span>
            </button>

            {/* أيقونة الخيارات الإضافية (Filter/Options) */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl border transition-colors flex items-center gap-1.5 text-xs font-bold ${
                showFilters
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
              }`}
              title="خيارات الفرز والتصفية الإضافية"
              aria-label="الخيارات الإضافية"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">الخيارات</span>
            </button>

          </div>

        </div>

        {/* Export Notification Notice */}
        {exportNotice && (
          <div className="mt-3 p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* Collapsible Additional Options Bar */}
        {showFilters && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/80 flex flex-wrap items-center gap-3 animate-in fade-in text-xs">
            
            {/* Filter by Type */}
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-750 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  typeFilter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                الكل ({purchaseInvoices.length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('cash')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  typeFilter === 'cash'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                نقدي
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('credit')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  typeFilter === 'credit'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                آجل
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('return')}
                className={`px-3 py-1 rounded-lg font-bold transition-all ${
                  typeFilter === 'return'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                مرتجع
              </button>
            </div>

            {/* Filter by Warehouse */}
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-semibold">المخزن:</span>
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-medium focus:outline-none"
              >
                <option value="all">كافة المخازن</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-750 p-1 rounded-xl">
              {[
                { id: 'all' as const, label: 'كل الحالات' },
                { id: 'draft' as const, label: 'مسودات' },
                { id: 'posted' as const, label: 'مرحلة' },
                { id: 'approved' as const, label: 'معتمدة 🔒' },
              ].map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setPostingFilter(st.id)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                    postingFilter === st.id
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>

            {uniqueBranches.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">الفرع:</span>
                <select
                  value={branchFilter}
                  onChange={(e) => setBranchFilter(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-medium focus:outline-none"
                >
                  <option value="all">كل الفروع</option>
                  {uniqueBranches.map((br) => (
                    <option key={br} value={br}>
                      {br}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {uniqueUsers.length > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="text-slate-500 font-semibold">المستخدم:</span>
                <select
                  value={userFilter}
                  onChange={(e) => setUserFilter(e.target.value)}
                  className="text-xs px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-medium focus:outline-none"
                >
                  <option value="all">كل المستخدمين</option>
                  {uniqueUsers.map((usr) => (
                    <option key={usr} value={usr}>
                      {usr}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">من:</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="text-xs px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono tabular-nums"
              />
              <span className="text-slate-500 font-semibold">إلى:</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="text-xs px-2 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono tabular-nums"
              />
            </div>

            {/* Clear filters button */}
            {(warehouseFilter !== 'all' ||
              typeFilter !== 'all' ||
              postingFilter !== 'all' ||
              branchFilter !== 'all' ||
              userFilter !== 'all' ||
              dateFrom ||
              dateTo ||
              searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setWarehouseFilter('all');
                  setTypeFilter('all');
                  setPostingFilter('all');
                  setBranchFilter('all');
                  setUserFilter('all');
                  setDateFrom('');
                  setDateTo('');
                  setSearchTerm('');
                }}
                className="text-slate-500 hover:text-rose-600 font-bold underline cursor-pointer"
              >
                إعادة ضبط التصفية
              </button>
            )}

          </div>
        )}

      </div>
      )}

      {!isReadingMode && urgentDuePurchases.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              تنبيه استحقاق سداد الموردين (خلال 3 أيام): {urgentDuePurchases.length} فاتورة آجلة غير مسددة (
              {urgentDuePurchases
                .slice(0, 3)
                .map((u) => `${u.partyName}: ${u.dueDate}`)
                .join(' · ')}
              )
            </span>
          </div>
          <span className="font-mono font-black text-amber-800 dark:text-amber-300 tabular-nums">
            المتبقي: {urgentDuePurchases.reduce((s, u) => s + (u.remainingAmount ?? 0), 0).toLocaleString('en-US')}
          </span>
        </div>
      )}

      {/* ======================================================== */}
      {/* جدول أو بطاقات الفواتير السابقة:                           */}
      {/* الأعمدة: رقم الفاتورة | التاريخ | الاسم/المورد | المخزن | المبلغ */}
      {/* ======================================================== */}
      <div
        className={`overflow-hidden ${
          isReadingMode
            ? 'bg-white text-slate-950 border-2 border-slate-900 rounded-xl shadow-none'
            : 'bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm'
        }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead
              className={
                isReadingMode
                  ? 'bg-slate-100 text-slate-950 font-black border-b-2 border-slate-900'
                  : 'bg-slate-50 dark:bg-slate-750 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700'
              }
            >
              <tr>
                {/* رقم الفاتورة (مثل: 3, 2, 1) */}
                <th className="p-3.5 w-24 text-center">رقم الفاتورة</th>
                {/* التاريخ (مثل: 2026-09-07, 2026-09-06) */}
                <th className="p-3.5 w-32">التاريخ</th>
                {/* الاسم / المورد (مثل: قصي آل مهدي - نقد) */}
                <th className="p-3.5">الاسم / المورد</th>
                {/* المخزن (مثل: مخزن الإنتاج التام أو مخزن المواد الأولية) */}
                <th className="p-3.5">المخزن</th>
                {/* المبلغ (إجمالي الفاتورة مع العملة) */}
                <th className="p-3.5 w-40 text-left">المبلغ</th>
                {/* إجراءات */}
                {!isReadingMode && <th className="p-3.5 w-32 text-center print:hidden">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredPurchases.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    <div className="font-bold text-sm text-slate-700 dark:text-slate-200 mb-1">
                      {purchaseInvoices.length === 0
                        ? 'قائمة المشتريات فارغة حالياً'
                        : 'لا توجد فواتير مشتريات تطابق شروط البحث الحالية'}
                    </div>
                    <p className="text-xs text-slate-500 mb-3">
                      {purchaseInvoices.length === 0
                        ? 'ابدأ بتسجيل أول فاتورة شراء وتوريد بضاعة من الموردين.'
                        : 'جرّب تغيير شروط التصفية أو البحث.'}
                    </p>
                    {purchaseInvoices.length === 0 && (
                      <button
                        type="button"
                        onClick={handleCreateNew}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إنشاء أول فاتورة مشتريات</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredPurchases.map((inv) => {
                  const invoiceNo = inv.invoiceNumber.replace(/[^\d]/g, '') || inv.invoiceNumber;
                  const finalAmount = inv.netAmount ?? inv.totalAmount;
                  const curr = inv.currencyCode === 'YER' ? 'يمني' : inv.currencySymbol || 'يمني';

                  return (
                    <tr
                      key={inv.id}
                      onClick={() => openModal('invoicePreview', inv)}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-750/70 cursor-pointer transition-colors group"
                    >
                      {/* رقم الفاتورة (مثل: 3, 2, 1) */}
                      <td className="p-3.5 text-center font-mono font-bold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                        {invoiceNo}
                      </td>

                      {/* التاريخ (مثل: 2026-09-07) */}
                      <td className="p-3.5 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        {inv.date}
                      </td>

                      {/* الاسم / المورد (مثل: قصي آل مهدي - نقد) */}
                      <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{inv.partyName}</span>
                          {inv.isReturn && (
                            <span className="text-[10px] text-amber-700 bg-amber-100 dark:bg-amber-950 dark:text-amber-300 px-1.5 py-0.5 rounded font-bold">
                              مرتجع
                            </span>
                          )}
                          {(() => {
                            const ps = inv.postingStatus || (inv.isLocked ? 'approved' : 'posted');
                            if (ps === 'draft') {
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-200">
                                  <Clock className="w-2.5 h-2.5" />
                                  <span>مسودة غير مرحلة</span>
                                </span>
                              );
                            }
                            if (ps === 'approved' || inv.isLocked) {
                              return (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 dark:bg-indigo-950/70 dark:text-indigo-200">
                                  <Lock className="w-2.5 h-2.5" />
                                  <span>معتمد ومقفل</span>
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                <CheckCheck className="w-2.5 h-2.5" />
                                <span>مرحل</span>
                              </span>
                            );
                          })()}
                          {inv.shipmentNumber && (
                            <span className="inline-flex items-center gap-1 text-[10px] text-blue-700 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-300 px-1.5 py-0.5 rounded font-mono">
                              <Truck className="w-3 h-3" />
                              {inv.shipmentNumber}
                            </span>
                          )}
                          {inv.goodsReceiptNoticeNumber && !inv.isReturn && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setGrnInvoice(inv);
                              }}
                              className="inline-flex items-center gap-1 text-[10px] text-teal-700 bg-teal-50 dark:bg-teal-950/60 dark:text-teal-300 px-1.5 py-0.5 rounded font-mono font-bold hover:bg-teal-100 cursor-pointer"
                              title="معاينة وطباعة إشعار الإضافة المخزنية (GRN)"
                            >
                              <ClipboardCheck className="w-3 h-3" />
                              {inv.goodsReceiptNoticeNumber}
                            </button>
                          )}
                          {inv.isFreeSamples && (
                            <span className="text-[10px] text-emerald-700 bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-300 px-1.5 py-0.5 rounded font-bold">
                              عينات مجانية
                            </span>
                          )}
                          {inv.earlyPaymentDiscount && inv.earlyPaymentDiscount > 0 ? (
                            <span className="text-[10px] text-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 dark:text-indigo-300 px-1.5 py-0.5 rounded font-bold">
                              خصم مبكر {inv.earlyPaymentDiscount}%
                            </span>
                          ) : null}
                          {inv.qualityStatus && inv.qualityStatus !== 'accepted' && (
                            <span className="text-[10px] text-rose-700 bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 px-1.5 py-0.5 rounded font-bold">
                              {inv.qualityStatus === 'rejected' ? 'فحص: مرفوضة' : 'فحص: تلف جزئي'}
                            </span>
                          )}
                          {inv.dueDate && (inv.remainingAmount ?? 0) > 0 && !inv.isReturn && (
                            <span className="text-[10px] text-amber-700 dark:text-amber-300 font-mono">
                              استحقاق: {inv.dueDate}
                            </span>
                          )}
                          {inv.isReturn && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                updateInvoice({
                                  ...inv,
                                  creditNoteStatus: inv.creditNoteStatus === 'received' ? 'pending' : 'received',
                                });
                              }}
                              className={`text-[10px] px-1.5 py-0.5 rounded font-bold cursor-pointer border ${
                                inv.creditNoteStatus === 'received'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800'
                                  : 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                              }`}
                              title="اضغط لتبديل حالة إشعار الخصم الدائن من المورد"
                            >
                              {inv.creditNoteStatus === 'received'
                                ? `إشعار خصم مستلم${inv.creditNoteRef ? ` (${inv.creditNoteRef})` : ''}`
                                : 'بانتظار إشعار خصم'}
                            </button>
                          )}
                        </div>
                        {inv.adjustmentNote && (
                          <div className="text-[10px] text-amber-700 dark:text-amber-400 font-medium mt-0.5">
                            {inv.adjustmentNote}
                          </div>
                        )}
                        {(inv.branchName || inv.createdBy || inv.fiscalYear) && (
                          <div className="text-[10px] text-slate-400 dark:text-slate-500 font-normal mt-0.5 flex flex-wrap items-center gap-x-2">
                            {inv.branchName && <span>{inv.branchName}</span>}
                            {inv.fiscalYear && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">{inv.fiscalYear}</span>
                              </>
                            )}
                            {inv.createdBy && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>المستخدم: {inv.createdBy}</span>
                              </>
                            )}
                          </div>
                        )}
                      </td>

                      {/* المخزن */}
                      <td className="p-3.5 text-slate-700 dark:text-slate-300 font-medium">
                        {inv.warehouseName || '—'}
                      </td>

                      {/* المبلغ (إجمالي الفاتورة مع العملة) */}
                      <td className="p-3.5 text-left font-mono font-bold text-sm text-slate-900 dark:text-white tabular-nums">
                        {finalAmount.toLocaleString('en-US')} {curr}
                      </td>

                      {/* إجراءات */}
                      {!isReadingMode && (
                      <td className="p-3.5 text-center print:hidden">
                        {(() => {
                          const ps = inv.postingStatus || (inv.isLocked ? 'approved' : 'posted');
                          const isLockedRow = Boolean(inv.isLocked || ps === 'approved');
                          return (
                        <div className="flex items-center justify-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {ps === 'draft' && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = postOrApproveInvoice(inv.id, 'posted');
                                setExportNotice(res.message);
                                setTimeout(() => setExportNotice(null), 3500);
                              }}
                              className="px-2 py-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[10px] font-bold cursor-pointer"
                              title="ترحيل التوريد للمخزن والحسابات"
                            >
                              ترحيل
                            </button>
                          )}
                          {ps !== 'approved' && !isLockedRow && (
                            <button
                              type="button"
                              onClick={() => {
                                const res = postOrApproveInvoice(inv.id, 'approved');
                                setExportNotice(res.message);
                                setTimeout(() => setExportNotice(null), 3500);
                              }}
                              className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer"
                              title="اعتماد نهائي وقفل الفاتورة"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openModal('invoicePreview', inv)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            title="عرض وطباعة الفاتورة"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isLockedRow}
                            onClick={() => handleEditPurchase(inv)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            title={isLockedRow ? 'الفاتورة معتمدة ومقفلة' : 'تعديل الفاتورة'}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              openModal('transactionJournal', {
                                sourceRef: inv.invoiceNumber,
                                title: `القيد المحاسبي لفاتورة المشتريات (${inv.invoiceNumber})`,
                                txDate: inv.date,
                                partyName: inv.partyName,
                                amount: finalAmount,
                                currencySymbol: curr,
                              })
                            }
                            className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
                            title="عرض القيد المحاسبي للفاتورة"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>
                          {(() => {
                            const matchedSup = accounts.find(
                              (a) => a.type === 'supplier' && a.name === inv.partyName
                            );
                            if (!matchedSup) return null;
                            return (
                              <button
                                type="button"
                                onClick={() => openModal('customerStatement', matchedSup)}
                                className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors cursor-pointer"
                                title={`كشف حساب المورد (${matchedSup.name})`}
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => setAdjustingInvoice(inv)}
                            className="p-1.5 rounded-lg text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/60 transition-colors cursor-pointer"
                            title="إنشاء قيد تسوية للفاتورة"
                          >
                            <Scale className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === inv.id ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteInvoice(inv.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={isLockedRow}
                              onClick={() => setConfirmDeleteId(inv.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              title={isLockedRow ? 'لا يمكن حذف فاتورة معتمدة ومقفلة' : 'حذف الفاتورة وإلغاء أثرها'}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                          );
                        })()}
                      </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isReadingMode && (
        <OfficialSignoffFooter
          storeSettings={storeSettings}
          extraNote={`إجمالي فواتير المشتريات الظاهرة (${filteredPurchases.length} فاتورة): ${totalAmountSum.toLocaleString('en-US')} ${currencyLabel}`}
        />
      )}

      {/* ======================================================== */}
      {/* شريط الإجمالي السفلي (Footer Bar):                       */}
      {/* يعرض إجمالي المبالغ الكلية لكل الفواتير الظاهرة          */}
      {/* (مثلاً: 1,755,000) مع زر الإضافة السريعة (+)              */}
      {/* ======================================================== */}
      {!isReadingMode && (
      <div className="fixed bottom-16 sm:bottom-4 inset-x-0 z-30 px-4 print:hidden">
        <div className="max-w-5xl mx-auto bg-slate-900/95 dark:bg-slate-800/95 text-white backdrop-blur-md rounded-2xl p-4 shadow-xl border border-slate-700/80 flex items-center justify-between gap-4">
          
          {/* الإجمالي الكلي للفواتير الظاهرة */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                إجمالي فواتير المشتريات الظاهرة ({filteredPurchases.length} فاتورة)
              </span>
              <div className="text-xl font-black font-mono tracking-tight text-white tabular-nums">
                {totalAmountSum.toLocaleString('en-US')} <span className="text-sm font-sans font-bold text-blue-400">{currencyLabel}</span>
              </div>
            </div>
          </div>

          {/* زر الإضافة السريعة (+): زر بارز للانتقال فوراً لشاشة إنشاء فاتورة شراء جديدة */}
          <button
            type="button"
            onClick={handleCreateNew}
            className="flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-95 rounded-xl shadow-lg transition-all cursor-pointer shrink-0"
            title="إنشاء فاتورة شراء جديدة (+)"
          >
            <Plus className="w-5 h-5" />
            <span className="font-black">فاتورة شراء جديدة (+)</span>
          </button>

        </div>
      </div>
      )}

      <InvoiceAdjustmentModal
        invoice={adjustingInvoice}
        onClose={() => setAdjustingInvoice(null)}
      />

      {/* #19: نافذة إشعار الإضافة المخزنية القابل للطباعة (GRN) */}
      {grnInvoice && (
        <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-teal-50/70 dark:bg-slate-800 print:hidden">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="w-5 h-5 text-teal-600" />
                <div>
                  <h3 className="font-black text-sm text-slate-900 dark:text-white">
                    إشعار إضافة مخزنية رسمي ({grnInvoice.goodsReceiptNoticeNumber || `GRN-${grnInvoice.invoiceNumber}`})
                  </h3>
                  <p className="text-[11px] text-slate-500">مستند استلام وفحص مخزني مرتبط بفاتورة {grnInvoice.invoiceNumber}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGrnInvoice(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-slate-500 block">رقم الإشعار</span>
                  <strong className="font-mono">{grnInvoice.goodsReceiptNoticeNumber || grnInvoice.invoiceNumber}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">المورد</span>
                  <strong>{grnInvoice.partyName}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">المخزن المستلم</span>
                  <strong>{grnInvoice.warehouseName || 'المخزن الرئيسي'}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">التاريخ وحالة الفحص</span>
                  <strong>
                    {grnInvoice.date} ·{' '}
                    {grnInvoice.qualityStatus === 'rejected'
                      ? 'مرفوض'
                      : grnInvoice.qualityStatus === 'partial_damage'
                      ? 'تلف جزئي'
                      : 'سليم ومطابق'}
                  </strong>
                </div>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold">
                    <tr>
                      <th className="p-2.5 text-center w-10">#</th>
                      <th className="p-2.5">اسم الصنف</th>
                      <th className="p-2.5 text-center">الوحدة</th>
                      <th className="p-2.5 text-center">الكمية المستلمة</th>
                      <th className="p-2.5 text-center">الكمية المضافة للمخزن</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {grnInvoice.items.map((it, idx) => (
                      <tr key={idx}>
                        <td className="p-2.5 text-center font-mono">{idx + 1}</td>
                        <td className="p-2.5 font-bold">{it.productName}</td>
                        <td className="p-2.5 text-center">{it.unit || 'حبة'}</td>
                        <td className="p-2.5 text-center font-mono font-bold tabular-nums">{it.quantity}</td>
                        <td className="p-2.5 text-center font-mono tabular-nums">
                          {it.baseQuantity ?? it.quantity * (it.unitFactor || 1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grid grid-cols-3 gap-3 pt-4 text-center text-[11px] font-bold text-slate-600 dark:text-slate-400">
                <div className="border-t border-slate-300 dark:border-slate-700 pt-2">توقيع أمين المخزن</div>
                <div className="border-t border-slate-300 dark:border-slate-700 pt-2">توقيع مسؤول الجودة</div>
                <div className="border-t border-slate-300 dark:border-slate-700 pt-2">توقيع المورد / الناقل</div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <button
                type="button"
                onClick={() => setGrnInvoice(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة الإشعار</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await shareProfessionalDocument({
                      title: `إشعار إضافة مخزنية (${grnInvoice.goodsReceiptNoticeNumber || grnInvoice.invoiceNumber})`,
                      subtitle: `المورد: ${grnInvoice.partyName} · المخزن: ${grnInvoice.warehouseName || 'الرئيسي'}`,
                      storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                      storePhone: storeSettings.phone,
                      storeAddress: storeSettings.address,
                      dateLabel: grnInvoice.date,
                      summaryRows: [
                        { label: 'فاتورة التوريد', value: grnInvoice.invoiceNumber },
                        { label: 'عدد الأصناف المستلمة', value: String(grnInvoice.items.length) },
                      ],
                      tableHeaders: ['الصنف', 'الوحدة', 'الكمية المستلمة', 'الرصيد المضاف'],
                      tableRows: grnInvoice.items.map((it) => [
                        it.productName,
                        it.unit || 'حبة',
                        String(it.quantity),
                        String(it.baseQuantity ?? it.quantity * (it.unitFactor || 1)),
                      ]),
                      fileName: `grn-${grnInvoice.goodsReceiptNoticeNumber || grnInvoice.invoiceNumber}`,
                    });
                    setExportNotice(res.message);
                    setTimeout(() => setExportNotice(null), 3500);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>تصدير PDF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
