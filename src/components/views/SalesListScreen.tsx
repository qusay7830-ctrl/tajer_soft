import React, { useState } from 'react';
import {
  TrendingUp,
  Search,
  Download,
  SlidersHorizontal,
  Plus,
  ChevronRight,
  Printer,
  FileSpreadsheet,
  CheckCircle2,
  Scale,
  FileText,
  RotateCcw,
  Pencil,
  Trash2,
  Truck,
  Layers,
  UserX,
  MessageCircle,
  ArchiveRestore,
  X,
  Lock,
  ShieldCheck,
  CheckCheck,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Invoice } from '../../types';
import { InvoiceAdjustmentModal } from '../modals/InvoiceAdjustmentModal';
import {
  OfficialLetterheadBanner,
  OfficialSignoffFooter,
} from '../OfficialTaxDocument';
import { DocumentViewButton } from '../DocumentViewButton';

interface SalesListScreenProps {
  onOpenNewSale?: () => void;
}

export const SalesListScreen: React.FC<SalesListScreenProps> = ({ onOpenNewSale }) => {
  const {
    invoices,
    accounts,
    openModal,
    setActiveTab,
    openReturnsForInvoice,
    setSalesSubView,
    setEditingInvoice,
    deleteInvoice,
    warehouses,
    isReadingMode,
    toggleReadingMode,
    storeSettings,
    updateInvoiceDeliveryStatus,
    deletedInvoices,
    restoreDeletedInvoice,
    permanentlyDeleteInvoice,
    mergeCustomerInvoices,
    currentRolePermissions,
    postOrApproveInvoice,
    convertToBaseYER,
  } = useApp();

  const [adjustingInvoice, setAdjustingInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [warehouseFilter, setWarehouseFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'cash' | 'credit' | 'partial' | 'return'>('all');
  const [postingFilter, setPostingFilter] = useState<'all' | 'draft' | 'posted' | 'approved'>('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [selectedMergeIds, setSelectedMergeIds] = useState<string[]>([]);
  const [showRecycleBinModal, setShowRecycleBinModal] = useState(false);
  const [showDormantAlerts, setShowDormantAlerts] = useState(false);

  // Separate sales invoices only
  const salesInvoices = invoices.filter((inv) => inv.type === 'sale');

  const uniqueBranches = React.useMemo(() => {
    const set = new Set<string>();
    salesInvoices.forEach((inv) => {
      if (inv.branchName) set.add(inv.branchName);
    });
    return Array.from(set);
  }, [salesInvoices]);

  const uniqueUsers = React.useMemo(() => {
    const set = new Set<string>();
    salesInvoices.forEach((inv) => {
      if (inv.createdBy) set.add(inv.createdBy);
    });
    return Array.from(set);
  }, [salesInvoices]);

  const filteredSales = salesInvoices.filter((inv) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.partyName.toLowerCase().includes(q) ||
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
    const isPartialInv =
      !inv.isReturn &&
      (inv.status === 'partial' || ((inv.paidAmount ?? 0) > 0 && (inv.remainingAmount ?? 0) > 0));
    if (typeFilter === 'cash') {
      matchesType = !isPartialInv && (inv.saleType === 'cash' || inv.paymentMethod === 'cash');
    } else if (typeFilter === 'credit') {
      matchesType = !isPartialInv && (inv.saleType === 'credit' || inv.paymentMethod === 'credit');
    } else if (typeFilter === 'partial') {
      matchesType = isPartialInv;
    } else if (typeFilter === 'return') {
      matchesType = Boolean(inv.isReturn);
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

  const totalAmountSum = filteredSales.reduce((acc, cur) => {
    return acc + (cur.netAmount ?? cur.totalAmount);
  }, 0);

  const totalRemainingSum = filteredSales.reduce((acc, cur) => {
    return acc + (cur.remainingAmount ?? 0);
  }, 0);

  const currencyLabel =
    filteredSales[0]?.currencyCode === 'YER'
      ? 'يمني'
      : filteredSales[0]?.currencySymbol || 'يمني';

  // Dormant Customers (>60 days inactive since last sale, #7)
  const dormantCustomers = React.useMemo(() => {
    const nowMs = Date.now();
    const thresholdDays = 60;
    return accounts
      .filter((a) => a.type === 'customer')
      .map((cust) => {
        const custSales = salesInvoices
          .filter((inv) => !inv.isReturn && inv.partyName.trim() === cust.name.trim())
          .sort((a, b) => b.date.localeCompare(a.date));
        if (custSales.length === 0) return null;
        const lastDateStr = custSales[0].date;
        const diffDays = Math.floor((nowMs - new Date(lastDateStr).getTime()) / (1000 * 60 * 60 * 24));
        if (diffDays <= thresholdDays) return null;
        return { cust, lastDate: lastDateStr, daysSince: diffDays, totalCount: custSales.length };
      })
      .filter((x): x is { cust: typeof accounts[number]; lastDate: string; daysSince: number; totalCount: number } => Boolean(x))
      .sort((a, b) => b.daysSince - a.daysSince);
  }, [accounts, salesInvoices]);

  const toggleMergeSelection = (invId: string) => {
    setSelectedMergeIds((prev) =>
      prev.includes(invId) ? prev.filter((x) => x !== invId) : [...prev, invId]
    );
  };

  const handleMergeSelected = () => {
    const res = mergeCustomerInvoices(selectedMergeIds);
    setExportNotice(res.message);
    if (res.ok) {
      setSelectedMergeIds([]);
    }
    setTimeout(() => setExportNotice(null), 4000);
  };

  const cycleDeliveryStatus = (inv: Invoice) => {
    const order: Array<'pending' | 'dispatched' | 'delivered'> = ['pending', 'dispatched', 'delivered'];
    const idx = order.indexOf(inv.deliveryStatus || 'pending');
    const next = order[(idx + 1) % order.length];
    updateInvoiceDeliveryStatus(inv.id, next);
  };

  const handleExport = () => {
    setExportNotice('تم تصدير سجل فواتير المبيعات إلى ملف CSV بنجاح!');
    setTimeout(() => {
      setExportNotice(null);
    }, 2500);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      'رقم الفاتورة,التاريخ,العميل,المخزن,الفرع,السنة المالية,المستخدم,الصافي,المتبقي,العملة,الحالة\n' +
      filteredSales
        .map(
          (inv) =>
            `"${inv.invoiceNumber}","${inv.date}","${inv.partyName}","${inv.warehouseName || ''}","${inv.branchName || ''}","${inv.fiscalYear || ''}","${inv.createdBy || ''}","${inv.netAmount ?? inv.totalAmount}","${inv.remainingAmount ?? 0}","${inv.currencySymbol || 'يمني'}","${inv.status}"`
        )
        .join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `سجلات_المبيعات_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateNew = () => {
    setEditingInvoice(null);
    if (onOpenNewSale) {
      onOpenNewSale();
    } else {
      openModal('newSale');
    }
  };

  const handleEditSale = (inv: Invoice) => {
    setEditingInvoice(inv);
    if (onOpenNewSale) {
      onOpenNewSale();
    } else {
      setSalesSubView('new');
    }
  };

  return (
    <div className={`space-y-4 max-w-5xl mx-auto relative ${isReadingMode ? 'pb-10' : 'pb-28'}`}>
      {isReadingMode && (
        <OfficialLetterheadBanner
          storeSettings={storeSettings}
          docTypeBadge="سجل فواتير المبيعات الضريبية"
          title="كشف سجلات وفواتير المبيعات الرسمية"
          subtitle="كشف رسمي لفواتير البيع النقدي والآجل ومرتجعات العملاء"
          extraMeta={[
            { label: 'عدد الفواتير', value: String(filteredSales.length) },
            { label: 'الإجمالي الصافي', value: `${totalAmountSum.toLocaleString('en-US')} ${currencyLabel}` },
            { label: 'المتبقي للتحصيل', value: `${totalRemainingSum.toLocaleString('en-US')} ${currencyLabel}` },
          ]}
        />
      )}

      {/* Header */}
      {!isReadingMode && (
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-5 print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="text-xs text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>الرئيسية</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-slate-400">/</span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                سجلات المبيعات
              </span>
            </div>

            <div className="flex items-center gap-2.5 mt-1">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  سجلات وفواتير المبيعات
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  أرشيف مستقل لفواتير البيع النقدي والآجل ومرتجعات العملاء
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative min-w-[200px] sm:min-w-[250px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث برقم الفاتورة أو العميل أو المخزن..."
                className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="p-2 sm:px-3 sm:py-2 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              title="طباعة سجل فواتير المبيعات"
            >
              <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span className="hidden sm:inline">طباعة</span>
            </button>

            <DocumentViewButton
              variant="compact"
              getPayload={() => {
                const totalYER = filteredSales.reduce((acc, inv) => {
                  const net = inv.netAmount ?? inv.totalAmount;
                  const sign = inv.isReturn ? -1 : 1;
                  return acc + sign * convertToBaseYER(net, inv.currencyCode || 'YER', inv.exchangeRate);
                }, 0);
                return {
                  title: 'كشف سجلات وفواتير المبيعات',
                  subtitle: `عدد الفواتير المعروضة: ${filteredSales.length}`,
                  storeName: storeSettings.storeName || 'تاجر سوفت',
                  storePhone: storeSettings.phone,
                  storeAddress: storeSettings.address,
                  vatNumber: storeSettings.vatNumber,
                  dateLabel: new Date().toISOString().split('T')[0],
                  amountInYER: totalYER,
                  summaryRows: [
                    { label: 'عدد الفواتير', value: String(filteredSales.length) },
                    { label: 'الإجمالي الصافي', value: `${totalAmountSum.toLocaleString('en-US')} ${currencyLabel}` },
                    { label: 'المتبقي للتحصيل', value: `${totalRemainingSum.toLocaleString('en-US')} ${currencyLabel}` },
                  ],
                  tableHeaders: ['رقم الفاتورة', 'التاريخ', 'العميل', 'الفرع', 'الصافي', 'العملة', 'المتبقي'],
                  tableRows: filteredSales.map((inv) => [
                    inv.invoiceNumber,
                    inv.date,
                    inv.partyName,
                    inv.branchName || '-',
                    (inv.netAmount ?? inv.totalAmount).toLocaleString('en-US'),
                    inv.currencySymbol || 'يمني',
                    (inv.remainingAmount ?? 0).toLocaleString('en-US'),
                  ]),
                  fileName: 'sales-archive-report',
                };
              }}
              onToggleReadingMode={toggleReadingMode}
              isReadingMode={isReadingMode}
              onPrintDirect={() => window.print()}
              title="عرض ومعاينة السجل وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() => setActiveTab('returns')}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="الانتقال إلى قسم المرتجعات الذكي"
            >
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">قسم المرتجعات</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const firstCust = accounts.find((a) => a.type === 'customer');
                if (firstCust) openModal('customerStatement', firstCust);
              }}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="كشف حساب عميل مفصل PDF"
            >
              <FileText className="w-4 h-4" />
              <span className="hidden sm:inline">كشف حساب PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="تصدير سجلات المبيعات CSV"
            >
              <Download className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span className="hidden sm:inline">تصدير</span>
            </button>

            <button
              type="button"
              onClick={() => setShowRecycleBinModal(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 tabular-nums"
              title="سلة المحذوفات والاسترجاع (#10)"
            >
              <ArchiveRestore className="w-4 h-4" />
              <span className="hidden sm:inline">المحذوفات ({deletedInvoices.filter((d) => d.invoice.type === 'sale').length})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowFilters(!showFilters)}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl border transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                showFilters
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
              }`}
              title="خيارات التصفية"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">خيارات</span>
            </button>
          </div>
        </div>

        {exportNotice && (
          <div className="mt-3 p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{exportNotice}</span>
          </div>
        )}

        {showFilters && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/80 flex flex-wrap items-center gap-3 text-xs">
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-750 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setTypeFilter('all')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                الكل ({salesInvoices.length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('cash')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'cash'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                بيع نقدي
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('credit')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'credit'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                بيع آجل
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('partial')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'partial'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                دفع جزئي
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('return')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'return'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                مرتجع مبيعات
              </button>
            </div>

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
                إعادة ضبط
              </button>
            )}
          </div>
        )}
      </div>
      )}

      {/* تنبيه العملاء الخاملين > 60 يوماً (#7) */}
      {!isReadingMode && dormantCustomers.length > 0 && (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 rounded-2xl border border-amber-200 dark:border-amber-800 p-3.5 text-xs print:hidden">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-bold text-amber-900 dark:text-amber-200">
              <UserX className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                رصد العملاء الخاملين (#7): يوجد {dormantCustomers.length} عميل لم يسجل أي شراء منذ أكثر من 60 يوماً.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDormantAlerts((v) => !v)}
              className="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200 font-bold cursor-pointer"
            >
              {showDormantAlerts ? 'إخفاء القائمة' : 'عرض ومتابعة بالواتساب'}
            </button>
          </div>
          {showDormantAlerts && (
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {dormantCustomers.map(({ cust, lastDate, daysSince }) => {
                const msg = encodeURIComponent(
                  `مرحباً ${cust.name}، اشتقنا لتعاملكم معنا في ${storeSettings.storeName || 'تاجر سوفت'}. تتوفر لدينا عروض جديدة وأصناف مميزة.`
                );
                const cleanPhone = (cust.phone || '').replace(/[^\d]/g, '');
                return (
                  <div
                    key={cust.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">{cust.name}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        آخر فاتورة: {lastDate} (منذ {daysSince} يوم)
                      </div>
                    </div>
                    <a
                      href={cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shrink-0"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>تواصل</span>
                    </a>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* شريط دمج الفواتير المتعددة لنفس العميل (#9) */}
      {!isReadingMode && selectedMergeIds.length > 0 && (
        <div className="p-3 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-300 dark:border-indigo-700 flex flex-wrap items-center justify-between gap-2 text-xs print:hidden">
          <div className="flex items-center gap-2 font-bold text-indigo-900 dark:text-indigo-200">
            <Layers className="w-4 h-4 text-indigo-600" />
            <span>تم تحديد {selectedMergeIds.length} فواتير للدمج في فاتورة مجمّعة واحدة لنفس العميل</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleMergeSelected}
              disabled={selectedMergeIds.length < 2}
              className="px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              دمج الفواتير المحددة لنفس العميل
            </button>
            <button
              type="button"
              onClick={() => setSelectedMergeIds([])}
              className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-indigo-200 text-slate-600 dark:text-slate-300 font-bold cursor-pointer"
            >
              إلغاء التحديد
            </button>
          </div>
        </div>
      )}

      {/* Sales Invoices Table */}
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
                {!isReadingMode && <th className="p-3.5 w-10 text-center print:hidden">دمج</th>}
                <th className="p-3.5 w-24 text-center">رقم الفاتورة</th>
                <th className="p-3.5 w-32">التاريخ</th>
                <th className="p-3.5">العميل</th>
                <th className="p-3.5">المخزن المخصوم منه</th>
                <th className="p-3.5 w-36 text-left">الصافي</th>
                <th className="p-3.5 w-32 text-left">المتبقي</th>
                {!isReadingMode && <th className="p-3.5 w-32 text-center print:hidden">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredSales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-10 text-center text-slate-500">
                    <div className="font-bold text-sm text-slate-700 dark:text-slate-200 mb-1">
                      {salesInvoices.length === 0
                        ? 'سجل فواتير المبيعات فارغ حالياً'
                        : 'لا توجد فواتير مبيعات تطابق شروط البحث الحالية'}
                    </div>
                    <p className="text-xs text-slate-500 mb-3">
                      {salesInvoices.length === 0
                        ? 'ابدأ بإصدار أول فاتورة مبيعات للعملاء.'
                        : 'جرّب تغيير خيارات التصفية أو البحث.'}
                    </p>
                    {salesInvoices.length === 0 && (
                      <button
                        type="button"
                        onClick={handleCreateNew}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إنشاء أول فاتورة مبيعات</span>
                      </button>
                    )}
                  </td>
                </tr>
              ) : (
                filteredSales.map((inv) => {
                  const invoiceNo = inv.invoiceNumber.replace(/[^\d]/g, '') || inv.invoiceNumber;
                  const finalAmount = inv.netAmount ?? inv.totalAmount;
                  const remaining = inv.remainingAmount ?? 0;
                  const curr = inv.currencyCode === 'YER' ? 'يمني' : inv.currencySymbol || 'يمني';

                  return (
                    <tr
                      key={inv.id}
                      onClick={() => openModal('invoicePreview', inv)}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-750/70 cursor-pointer transition-colors group"
                    >
                      {!isReadingMode && (
                        <td className="p-3.5 text-center print:hidden" onClick={(e) => e.stopPropagation()}>
                          {!inv.isReturn && (
                            <input
                              type="checkbox"
                              checked={selectedMergeIds.includes(inv.id)}
                              onChange={() => toggleMergeSelection(inv.id)}
                              className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
                              title="تحديد للدمج في فاتورة مجمّعة"
                            />
                          )}
                        </td>
                      )}
                      <td className="p-3.5 text-center font-mono font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                        #{invoiceNo}
                      </td>
                      <td className="p-3.5 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        {inv.date}
                      </td>
                      <td className="p-3.5 font-bold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span>{inv.partyName}</span>
                          {(() => {
                            const isPartialInv =
                              !inv.isReturn &&
                              (inv.status === 'partial' ||
                                ((inv.paidAmount ?? 0) > 0 && remaining > 0));
                            if (isPartialInv) {
                              return (
                                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                                  دفع جزئي (نقد + آجل)
                                </span>
                              );
                            }
                            const isCashInv = inv.saleType === 'cash' || inv.paymentMethod === 'cash';
                            return (
                              <span
                                className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                                  isCashInv
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                    : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                                }`}
                              >
                                {isCashInv ? 'نقدي' : 'آجل'}
                              </span>
                            );
                          })()}
                          {inv.dueDate && remaining > 0 && !inv.isReturn && (() => {
                            const todayStr = new Date().toISOString().split('T')[0];
                            const isOverdueInv = inv.dueDate < todayStr;
                            return (
                              <span
                                className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded tabular-nums ${
                                  isOverdueInv
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300'
                                }`}
                              >
                                {isOverdueInv ? `متأخر (${inv.dueDate})` : `استحقاق: ${inv.dueDate}`}
                              </span>
                            );
                          })()}
                          {inv.isReturn && (
                            <span className="text-[10px] text-rose-700 bg-rose-100 dark:bg-rose-950 dark:text-rose-300 px-1.5 py-0.5 rounded font-bold">
                              مرتجع{inv.returnReason ? ` (${inv.returnReason})` : ''}
                            </span>
                          )}
                          {!inv.isReturn && (
                            inv.returnStatus === 'full' ? (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-200">
                                مرتجع كلي
                              </span>
                            ) : inv.returnStatus === 'partial' ? (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                                مرتجع جزئي
                              </span>
                            ) : (
                              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                                مكتملة
                              </span>
                            )
                          )}
                          {inv.priceTier && inv.priceTier !== 'retail' && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                              {inv.priceTier === 'wholesale' ? 'تسعيرة: جملة' : 'تسعيرة: نصف جملة'}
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
                          {inv.deliveryDriverName && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                cycleDeliveryStatus(inv);
                              }}
                              className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded font-bold cursor-pointer ${
                                inv.deliveryStatus === 'delivered'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                  : inv.deliveryStatus === 'dispatched'
                                  ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                              title={`السائق: ${inv.deliveryDriverName} — اضغط لتبديل حالة التوصيل`}
                            >
                              <Truck className="w-3 h-3" />
                              <span>
                                {inv.deliveryDriverName} (
                                {inv.deliveryStatus === 'delivered'
                                  ? 'تم التسليم'
                                  : inv.deliveryStatus === 'dispatched'
                                  ? 'خرج للتوصيل'
                                  : 'قيد التجهيز'}
                                )
                              </span>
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
                      <td className="p-3.5 text-slate-700 dark:text-slate-300 font-medium">
                        {inv.warehouseName || '—'}
                      </td>
                      <td className="p-3.5 text-left font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {finalAmount.toLocaleString('en-US')} {curr}
                      </td>
                      <td className="p-3.5 text-left font-mono font-bold text-xs tabular-nums">
                        <span className={remaining > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}>
                          {remaining.toLocaleString('en-US')} {curr}
                        </span>
                      </td>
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
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                              title="ترحيل الفاتورة للمخزون والحسابات"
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
                          {!inv.isReturn && inv.returnStatus !== 'full' && (
                            <button
                              type="button"
                              onClick={() => openReturnsForInvoice(inv.id)}
                              className="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900 text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                              title="إرجاع / عمل مرتجع لهذه الفاتورة في قسم المرتجعات"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span className="hidden sm:inline">عمل مرتجع</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => openModal('invoicePreview', inv)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            title="عرض وطباعة الفاتورة"
                          >
                            <Printer className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isLockedRow}
                            onClick={() => handleEditSale(inv)}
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
                                title: `القيد المحاسبي لفاتورة المبيعات (${inv.invoiceNumber})`,
                                txDate: inv.date,
                                partyName: inv.partyName,
                                amount: finalAmount,
                                currencySymbol: curr,
                              })
                            }
                            className="p-1.5 rounded-lg text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/60 transition-colors cursor-pointer"
                            title="عرض القيد المحاسبي للفاتورة"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </button>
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
          extraNote={`إجمالي المبيعات (${filteredSales.length} فاتورة): ${totalAmountSum.toLocaleString('en-US')} ${currencyLabel} · المتبقي للتحصيل: ${totalRemainingSum.toLocaleString('en-US')} ${currencyLabel}`}
        />
      )}

      {/* Bottom Summary Bar */}
      {!isReadingMode && (
      <div className="fixed bottom-16 sm:bottom-4 inset-x-0 z-30 px-4 print:hidden">
        <div className="max-w-5xl mx-auto bg-slate-900/95 dark:bg-slate-800/95 text-white backdrop-blur-md rounded-2xl p-4 shadow-xl border border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                إجمالي فواتير المبيعات ({filteredSales.length} فاتورة) · المتبقي للتحصيل:{' '}
                <strong className="text-amber-300 tabular-nums">
                  {totalRemainingSum.toLocaleString('en-US')} {currencyLabel}
                </strong>
              </span>
              <div className="text-xl font-black font-mono tracking-tight text-white tabular-nums">
                {totalAmountSum.toLocaleString('en-US')}{' '}
                <span className="text-sm font-sans font-bold text-emerald-400">{currencyLabel}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCreateNew}
            className="flex items-center gap-2 px-5 py-3 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-95 rounded-xl shadow-lg transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-5 h-5" />
            <span className="font-black">فاتورة مبيعات جديدة (+)</span>
          </button>
        </div>
      </div>
      )}

      <InvoiceAdjustmentModal
        invoice={adjustingInvoice}
        onClose={() => setAdjustingInvoice(null)}
      />

      {/* سلة المحذوفات والاسترجاع (#10) */}
      {showRecycleBinModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-2">
                <ArchiveRestore className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  سلة محذوفات الفواتير (استرجاع أو حذف نهائي #10)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowRecycleBinModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-2.5 max-h-[65vh] overflow-y-auto text-xs">
              {deletedInvoices.filter((d) => d.invoice.type === 'sale').length === 0 ? (
                <div className="py-10 text-center text-slate-400">
                  سلة المحذوفات فارغة حالياً.
                </div>
              ) : (
                deletedInvoices
                  .filter((d) => d.invoice.type === 'sale')
                  .map((rec) => (
                    <div
                      key={rec.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">
                          {rec.invoice.invoiceNumber} · {rec.invoice.partyName}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                          المبلغ: {(rec.invoice.netAmount ?? rec.invoice.totalAmount).toLocaleString('en-US')} {rec.invoice.currencySymbol || 'يمني'} · حُذفت بواسطة: {rec.deletedBy} بتاريخ {rec.deletedAt.slice(0, 10)}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        {currentRolePermissions.isAdmin ? (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const res = restoreDeletedInvoice(rec.id);
                                setExportNotice(res.message);
                                setTimeout(() => setExportNotice(null), 3500);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                            >
                              استعادة الفاتورة
                            </button>
                            <button
                              type="button"
                              onClick={() => permanentlyDeleteInvoice(rec.id)}
                              className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                            >
                              حذف نهائي
                            </button>
                          </>
                        ) : (
                          <span className="text-[11px] text-amber-700 font-bold">استعادة المحذوفات للمدير فقط</span>
                        )}
                      </div>
                    </div>
                  ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
