import React, { useState } from 'react';
import {
  Receipt,
  Search,
  Download,
  SlidersHorizontal,
  Plus,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Printer,
  Eye,
  FileSpreadsheet,
  CheckCircle2,
  Send,
  Trash2,
  Pencil,
  BookOpen,
  Lock,
  Clock,
  CheckCheck,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { PostingStatus, Voucher } from '../../types';
import { VouchersBatchPrintModal } from '../modals/VouchersBatchPrintModal';
import { DocumentViewButton } from '../DocumentViewButton';

interface VouchersArchiveScreenProps {
  onOpenNewVoucher?: (type?: 'receipt' | 'payment') => void;
  onEditVoucher?: (voucher: Voucher) => void;
  onPreviewVoucher?: (voucher: Voucher, autoPrint?: boolean) => void;
}

export const VouchersArchiveScreen: React.FC<VouchersArchiveScreenProps> = ({
  onOpenNewVoucher,
  onEditVoucher,
  onPreviewVoucher,
}) => {
  const {
    vouchers,
    accounts,
    cashDrawers,
    storeSettings,
    openModal,
    setActiveTab,
    deleteVoucher,
    postOrApproveVoucher,
    setEditingVoucher,
    convertToBaseYER,
  } = useApp();

  const sourceOptions = React.useMemo(() => {
    const set = new Set<string>();
    cashDrawers.forEach((d) => set.add(d.name));
    accounts
      .filter((a) => a.type === 'treasury' || a.type === 'bank')
      .forEach((a) => set.add(a.name));
    vouchers.forEach((v) => {
      if (v.sourceAccount) set.add(v.sourceAccount);
    });
    return Array.from(set);
  }, [cashDrawers, accounts, vouchers]);

  const uniqueBranches = React.useMemo(() => {
    const set = new Set<string>();
    vouchers.forEach((v) => {
      if (v.branchName) set.add(v.branchName);
    });
    return Array.from(set);
  }, [vouchers]);

  const uniqueUsers = React.useMemo(() => {
    const set = new Set<string>();
    vouchers.forEach((v) => {
      if (v.createdBy) set.add(v.createdBy);
    });
    return Array.from(set);
  }, [vouchers]);

  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'receipt' | 'payment'>('all');
  const [postingFilter, setPostingFilter] = useState<'all' | PostingStatus>('all');
  const [sourceFilter, setSourceFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [userFilter, setUserFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [isBatchPrintOpen, setIsBatchPrintOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Filter vouchers
  const filteredVouchers = vouchers.filter((vch) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch =
      !q ||
      vch.voucherNumber.toLowerCase().includes(q) ||
      vch.partyName.toLowerCase().includes(q) ||
      vch.notes.toLowerCase().includes(q) ||
      (vch.referenceNumber && vch.referenceNumber.toLowerCase().includes(q)) ||
      (vch.sourceAccount && vch.sourceAccount.toLowerCase().includes(q)) ||
      (vch.branchName && vch.branchName.toLowerCase().includes(q)) ||
      (vch.createdBy && vch.createdBy.toLowerCase().includes(q)) ||
      (vch.fiscalYear && vch.fiscalYear.toLowerCase().includes(q));

    const matchesType = typeFilter === 'all' || vch.type === typeFilter;
    const matchesSource = sourceFilter === 'all' || vch.sourceAccount === sourceFilter;
    const vStatus: PostingStatus = vch.postingStatus || 'posted';
    const matchesPosting = postingFilter === 'all' || vStatus === postingFilter;
    const matchesBranch = branchFilter === 'all' || vch.branchName === branchFilter;
    const matchesUser = userFilter === 'all' || vch.createdBy === userFilter;
    const matchesDateFrom = !dateFrom || vch.date >= dateFrom;
    const matchesDateTo = !dateTo || vch.date <= dateTo;

    return (
      matchesSearch &&
      matchesType &&
      matchesSource &&
      matchesPosting &&
      matchesBranch &&
      matchesUser &&
      matchesDateFrom &&
      matchesDateTo
    );
  });

  // Calculate totals
  const totalAmountSum = filteredVouchers.reduce((acc, cur) => acc + cur.amount, 0);
  const receiptsCount = filteredVouchers.filter((v) => v.type === 'receipt').length;
  const paymentsCount = filteredVouchers.filter((v) => v.type === 'payment').length;

  const handleExport = () => {
    setExportNotice('تم تصدير أرشيف سندات القبض والصرف بنجاح!');
    setTimeout(() => {
      setExportNotice(null);
    }, 2500);

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' +
      'رقم السند,التاريخ,المجموع,نوع السند,الحالة,رقم المرجع,البيان,الصندوق,الفرع,السنة المالية,المستخدم,العملة\n' +
      filteredVouchers
        .map((v) => {
          const st =
            v.postingStatus === 'draft'
              ? 'مسودة'
              : v.postingStatus === 'approved'
              ? 'معتمد'
              : 'مرحل';
          return `"${v.voucherNumber}","${v.date}","${v.amount}","${v.type === 'receipt' ? 'سند قبض' : 'سند صرف'}","${st}","${v.referenceNumber || ''}","${v.notes || v.partyName}","${v.sourceAccount || 'الصندوق الرئيسي'}","${v.branchName || ''}","${v.fiscalYear || ''}","${v.createdBy || ''}","${v.currencySymbol || 'يمني'}"`;
        })
        .join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `أرشيف_قبض_صرف_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCreateNew = () => {
    if (onOpenNewVoucher) {
      onOpenNewVoucher('receipt');
    } else {
      openModal('newVoucher');
    }
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-28 relative">
      
      {/* ======================================================== */}
      {/* رأس الشاشة: اسم القائمة "قبض/صرف"                          */}
      {/* مع أيقونات البحث، التصدير، والخيارات في الأعلى            */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          
          {/* Breadcrumb & Title */}
          <div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActiveTab('home')}
                className="text-xs text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <span>الرئيسية</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs text-slate-400">/</span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                الحركات النقدية
              </span>
            </div>

            <div className="flex items-center gap-2.5 mt-1">
              <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold shadow-xs">
                <Receipt className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                  قبض/صرف
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  شاشة الأرشيف والعرض الخاصة بالحركات النقدية الداخلة والخارجة
                </p>
              </div>
            </div>
          </div>

          {/* Action Icons: البحث، التصدير، والخيارات */}
          <div className="flex items-center gap-2">
            
            {/* Search Input */}
            <div className="relative min-w-[180px] sm:min-w-[230px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث برقم السند، البيان، أو الحساب..."
                className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>

            {/* معاينة وطباعة كشف الأسناد */}
            <button
              type="button"
              onClick={() => setIsBatchPrintOpen(true)}
              className="p-2 sm:px-3.5 sm:py-2 min-h-[36px] rounded-xl bg-amber-600 hover:bg-amber-700 text-white transition-colors flex items-center gap-1.5 text-xs font-bold shadow-xs cursor-pointer"
              title="معاينة وطباعة كشف الأسناد المصفى"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">معاينة وطباعة الأسناد</span>
            </button>

            <DocumentViewButton
              variant="compact"
              getPayload={() => {
                const totalYER = filteredVouchers.reduce(
                  (acc, v) => acc + convertToBaseYER(v.amount, v.currencyCode || 'YER', v.exchangeRate),
                  0
                );
                return {
                  title: 'كشف أرشيف سندات القبض والصرف',
                  subtitle: `عدد الأسناد: ${filteredVouchers.length} (قبض: ${receiptsCount} · صرف: ${paymentsCount})`,
                  storeName: storeSettings.storeName || 'تاجر سوفت',
                  storePhone: storeSettings.phone,
                  storeAddress: storeSettings.address,
                  vatNumber: storeSettings.vatNumber,
                  dateLabel: new Date().toISOString().split('T')[0],
                  amountInYER: totalYER,
                  summaryRows: [
                    { label: 'سندات القبض', value: String(receiptsCount) },
                    { label: 'سندات الصرف', value: String(paymentsCount) },
                    { label: 'إجمالي المبالغ', value: totalAmountSum.toLocaleString('en-US') },
                  ],
                  tableHeaders: ['رقم السند', 'النوع', 'التاريخ', 'الطرف', 'الصندوق', 'المبلغ', 'العملة'],
                  tableRows: filteredVouchers.map((v) => [
                    v.voucherNumber,
                    v.type === 'receipt' ? 'قبض' : 'صرف',
                    v.date,
                    v.partyName,
                    v.sourceAccount || '-',
                    v.amount.toLocaleString('en-US'),
                    v.currencySymbol || 'يمني',
                  ]),
                  fileName: 'vouchers-archive-report',
                };
              }}
              onOpenOfficialPreview={() => setIsBatchPrintOpen(true)}
              officialPreviewLabel="فتح كشف طباعة الأسناد المجمع"
              title="عرض ومعاينة الأسناد وتصدير/فتح PDF بالعملات الثلاث"
            />

            {/* أيقونة التصدير */}
            <button
              onClick={handleExport}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-650 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="تصدير الأرشيف إلى ملف Excel / CSV"
              aria-label="تصدير"
            >
              <Download className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">تصدير</span>
            </button>

            {/* أيقونة الخيارات الإضافية */}
            <button
              onClick={() => setShowOptions(!showOptions)}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl border transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer ${
                showOptions
                  ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
              }`}
              title="خيارات الفرز والتصفية"
              aria-label="الخيارات"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">الخيارات</span>
            </button>

          </div>

        </div>

        {/* Notice */}
        {exportNotice && (
          <div className="mt-3 p-2 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{exportNotice}</span>
          </div>
        )}

        {/* Filter bar */}
        {showOptions && (
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-700/80 flex flex-wrap items-center gap-3 animate-in fade-in text-xs">
            {/* Filter by Type */}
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
                الكل ({vouchers.length})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('receipt')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'receipt'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                سندات القبض ({receiptsCount})
              </button>
              <button
                type="button"
                onClick={() => setTypeFilter('payment')}
                className={`px-3 py-1 rounded-lg font-bold transition-all cursor-pointer ${
                  typeFilter === 'payment'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                سندات الصرف ({paymentsCount})
              </button>
            </div>

            {/* Filter by Box / Treasury */}
            <div className="flex items-center gap-2">
              <span className="text-slate-500 font-semibold">الصندوق:</span>
              <select
                value={sourceFilter}
                onChange={(e) => setSourceFilter(e.target.value)}
                className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-medium focus:outline-none"
              >
                <option value="all">كافة الصناديق والخزائن</option>
                {sourceOptions.map((src) => (
                  <option key={src} value={src}>
                    {src}
                  </option>
                ))}
              </select>
            </div>

            {/* Filter by Posting Status */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 font-semibold">الحالة:</span>
              <select
                value={postingFilter}
                onChange={(e) => setPostingFilter(e.target.value as 'all' | PostingStatus)}
                className="text-xs px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-semibold focus:outline-none"
              >
                <option value="all">كل الحالات</option>
                <option value="draft">مسودة غير مرحلة</option>
                <option value="posted">مرحل</option>
                <option value="approved">معتمد ومقفل</option>
              </select>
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

            {(typeFilter !== 'all' ||
              sourceFilter !== 'all' ||
              postingFilter !== 'all' ||
              branchFilter !== 'all' ||
              userFilter !== 'all' ||
              dateFrom ||
              dateTo ||
              searchTerm) && (
              <button
                type="button"
                onClick={() => {
                  setTypeFilter('all');
                  setSourceFilter('all');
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

      {/* ======================================================== */}
      {/* جدول البيانات: يعرض السندات السابقة مرتبة حسب:           */}
      {/* 1. رقم السند                                             */}
      {/* 2. التاريخ                                               */}
      {/* 3. المجموع (قيمة السند)                                   */}
      {/* 4. البيان (شرح الحركة)                                   */}
      {/* 5. نوعه (سند قبض أم سند صرف)                             */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-750 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                {/* 1. رقم السند */}
                <th className="p-3.5 w-24 text-center">رقم السند</th>
                {/* 2. التاريخ */}
                <th className="p-3.5 w-32">التاريخ</th>
                {/* 3. المجموع (قيمة السند) */}
                <th className="p-3.5 w-36 text-left">المجموع</th>
                {/* 4. البيان (شرح الحركة) */}
                <th className="p-3.5">البيان (شرح الحركة)</th>
                {/* 5. نوعه (سند قبض أم سند صرف) */}
                <th className="p-3.5 w-28 text-center">نوعه</th>
                {/* إجراء المعاينة والطباعة */}
                <th className="p-3.5 w-32 text-center">معاينة / طباعة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredVouchers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-3">
                      <span className="font-bold text-sm text-slate-700 dark:text-slate-300">
                        {vouchers.length === 0
                          ? 'لا توجد سندات قبض أو صرف مسجلة حتى الآن'
                          : 'لا توجد سندات قبض أو صرف مطابقة لخيارات البحث'}
                      </span>
                      {vouchers.length === 0 && (
                        <div className="flex flex-wrap items-center justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenNewVoucher ? onOpenNewVoucher('receipt') : handleCreateNew()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>إضافة أول سند قبض (+)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenNewVoucher ? onOpenNewVoucher('payment') : handleCreateNew()}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                          >
                            <Plus className="w-4 h-4" />
                            <span>إضافة سند صرف (-)</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredVouchers.map((vch) => {
                  const curr = vch.currencySymbol || 'يمني';
                  const isReceipt = vch.type === 'receipt';

                  return (
                    <tr
                      key={vch.id}
                      onClick={() => onPreviewVoucher ? onPreviewVoucher(vch) : null}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-750/70 cursor-pointer transition-colors group"
                    >
                      {/* 1. رقم السند (مثل: رقم #1) */}
                      <td className="p-3.5 text-center font-mono font-bold text-slate-900 dark:text-white group-hover:text-amber-600 transition-colors">
                        {vch.voucherNumber}
                      </td>

                      {/* 2. التاريخ (مثل: 2026-11-11) */}
                      <td className="p-3.5 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                        {vch.date}
                      </td>

                      {/* 3. المجموع (قيمة السند) */}
                      <td className="p-3.5 text-left font-mono font-bold text-sm tabular-nums">
                        <span
                          className={
                            isReceipt
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {isReceipt ? '+' : '-'} {vch.amount.toLocaleString('en-US')} {curr}
                        </span>
                      </td>

                      {/* 4. البيان (شرح الحركة) */}
                      <td className="p-3.5 text-slate-900 dark:text-slate-100">
                        <div className="font-semibold flex flex-wrap items-center gap-1.5">
                          <span>{vch.notes || 'سند حركة نقدية'}</span>
                          {vch.referenceNumber && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-mono text-[10px] font-bold">
                              مرجع: {vch.referenceNumber}
                            </span>
                          )}
                          {(() => {
                            const st: PostingStatus = vch.postingStatus || 'posted';
                            if (st === 'draft') {
                              return (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold">
                                  <Clock className="w-2.5 h-2.5" />
                                  مسودة
                                </span>
                              );
                            }
                            if (st === 'approved') {
                              return (
                                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 text-[10px] font-bold">
                                  <Lock className="w-2.5 h-2.5" />
                                  معتمد ومقفل
                                </span>
                              );
                            }
                            return (
                              <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                                <CheckCheck className="w-2.5 h-2.5" />
                                مرحل
                              </span>
                            );
                          })()}
                        </div>
                        <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-2 mt-0.5">
                          <span>الجهة: {vch.partyName}</span>
                          <span>•</span>
                          <span>{vch.sourceAccount || 'الصندوق الرئيسي'}</span>
                          {(vch.branchName || vch.fiscalYear || vch.createdBy) && (
                            <>
                              {vch.branchName && (
                                <>
                                  <span>•</span>
                                  <span>{vch.branchName}</span>
                                </>
                              )}
                              {vch.fiscalYear && (
                                <>
                                  <span>•</span>
                                  <span className="font-mono tabular-nums">{vch.fiscalYear}</span>
                                </>
                              )}
                              {vch.createdBy && (
                                <>
                                  <span>•</span>
                                  <span>المستخدم: {vch.createdBy}</span>
                                </>
                              )}
                            </>
                          )}
                          {vch.expenseCategory && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold text-[10px]">
                              {vch.expenseCategory === 'rent'
                                ? 'إيجارات'
                                : vch.expenseCategory === 'salaries'
                                ? 'رواتب وأجور'
                                : vch.expenseCategory === 'utilities'
                                ? 'كهرباء ومياه'
                                : vch.expenseCategory === 'transport'
                                ? 'نقل وشحن'
                                : vch.expenseCategory === 'hospitality'
                                ? 'ضيافة وقرطاسية'
                                : vch.expenseCategory === 'maintenance'
                                ? 'صيانة'
                                : 'مصروفات عامة'}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* 5. نوعه (سند قبض أم سند صرف) */}
                      <td className="p-3.5 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            isReceipt
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                          }`}
                        >
                          {isReceipt ? (
                            <>
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                              <span>سند قبض</span>
                            </>
                          ) : (
                            <>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                              <span>سند صرف</span>
                            </>
                          )}
                        </span>
                      </td>

                      {/* إجراء المعاينة والطباعة والواتساب */}
                      <td className="p-3.5 text-center">
                        <div className="inline-flex items-center justify-center gap-1">
                          <a
                            href={(() => {
                              const matched = accounts.find((a) => a.name === vch.partyName);
                              const phone = matched?.phone ? matched.phone.replace(/\D/g, '') : '';
                              const msg = encodeURIComponent(
                                `🧾 *${isReceipt ? 'سند قبض' : 'سند صرف'}* (${storeSettings.storeName || 'تاجر سوفت'})\nرقم السند: ${vch.voucherNumber}\nالتاريخ: ${vch.date}\nالجهة: ${vch.partyName}\nالمبلغ: ${vch.amount.toLocaleString('en-US')} ${curr}\nالبيان: ${vch.notes || '-'}`
                              );
                              return phone ? `https://wa.me/${phone}?text=${msg}` : `https://wa.me/?text=${msg}`;
                            })()}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="p-1.5 rounded-lg text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 transition-colors"
                            title="إرسال السند للعميل/المورد عبر واتساب"
                            aria-label="إرسال عبر واتساب"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onPreviewVoucher) {
                                onPreviewVoucher(vch, false);
                              } else {
                                openModal('voucherPreview', vch);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-amber-100 dark:hover:bg-amber-950/60 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
                            title="معاينة السند"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>معاينة</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (onPreviewVoucher) {
                                onPreviewVoucher(vch, true);
                              } else {
                                openModal('voucherPreview', vch);
                              }
                            }}
                            className="p-1.5 rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 dark:hover:bg-amber-900/60 transition-colors cursor-pointer"
                            title="طباعة السند مباشرة"
                            aria-label="طباعة السند"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal('transactionJournal', {
                                sourceRef: vch.voucherNumber,
                                title: `القيد المحاسبي للسند (${vch.voucherNumber})`,
                                txDate: vch.date,
                                partyName: vch.partyName,
                                amount: vch.amount,
                                currencySymbol: curr,
                              });
                            }}
                            className="p-1.5 rounded-lg text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 dark:hover:bg-teal-900/60 transition-colors cursor-pointer"
                            title="عرض القيد المحاسبي للسند"
                            aria-label="عرض القيد المحاسبي"
                          >
                            <BookOpen className="w-3.5 h-3.5" />
                          </button>
                          {(!vch.postingStatus || vch.postingStatus === 'draft') && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const res = postOrApproveVoucher(vch.id, 'posted');
                                setExportNotice(res.message);
                                setTimeout(() => setExportNotice(null), 2600);
                              }}
                              className="px-2 py-1 rounded-lg text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                              title="ترحيل السند للحسابات والصندوق"
                            >
                              ترحيل
                            </button>
                          )}
                          {vch.postingStatus !== 'approved' && !vch.isLocked && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const res = postOrApproveVoucher(vch.id, 'approved');
                                setExportNotice(res.message);
                                setTimeout(() => setExportNotice(null), 2600);
                              }}
                              className="p-1.5 rounded-lg text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-100 cursor-pointer"
                              title="اعتماد السند نهائياً وإقفال تعديله"
                              aria-label="اعتماد السند"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={Boolean(vch.isLocked || vch.postingStatus === 'approved')}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (vch.isLocked || vch.postingStatus === 'approved') return;
                              if (onEditVoucher) {
                                onEditVoucher(vch);
                              } else {
                                setEditingVoucher(vch);
                                openModal('newVoucher');
                              }
                            }}
                            className="p-1.5 rounded-lg text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 dark:hover:bg-sky-900/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                            title={vch.isLocked || vch.postingStatus === 'approved' ? 'سند معتمد ومقفل' : 'تعديل السند'}
                            aria-label="تعديل السند"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === vch.id ? (
                            <div
                              className="inline-flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  deleteVoucher(vch.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-1.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              disabled={Boolean(vch.isLocked || vch.postingStatus === 'approved')}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (vch.isLocked || vch.postingStatus === 'approved') return;
                                setConfirmDeleteId(vch.id);
                              }}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
                              title={vch.isLocked || vch.postingStatus === 'approved' ? 'سند معتمد ومقفل' : 'حذف السند (يعكس أثره على الصندوق والحساب والقيود)'}
                              aria-label="حذف السند"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* شريط سفلي: زر الإضافة السريعة (+) لإنشاء سند جديد        */}
      {/* ======================================================== */}
      <div className="fixed bottom-16 sm:bottom-4 inset-x-0 z-30 px-4">
        <div className="max-w-5xl mx-auto bg-slate-900/95 dark:bg-slate-800/95 text-white backdrop-blur-md rounded-2xl p-4 shadow-xl border border-slate-700/80 flex items-center justify-between gap-4">
          
          {/* إجمالي المبالغ */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block font-medium">
                إجمالي حركة السندات المعروضة ({filteredVouchers.length} سند)
              </span>
              <div className="text-xl font-black font-mono tracking-tight text-white tabular-nums">
                {totalAmountSum.toLocaleString('en-US')} <span className="text-sm font-sans font-bold text-amber-400">يمني</span>
              </div>
            </div>
          </div>

          {/* زر الإضافة السريعة (+) لإنشاء سند جديد */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenNewVoucher ? onOpenNewVoucher('receipt') : handleCreateNew()}
              className="flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-500 active:scale-95 rounded-xl shadow-lg transition-all cursor-pointer"
              title="إنشاء سند قبض جديد (+)"
            >
              <Plus className="w-4 h-4" />
              <span>سند قبض (+)</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenNewVoucher ? onOpenNewVoucher('payment') : handleCreateNew()}
              className="flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm font-bold text-white bg-rose-600 hover:bg-rose-500 active:scale-95 rounded-xl shadow-lg transition-all cursor-pointer"
              title="إنشاء سند صرف جديد (-)"
            >
              <Plus className="w-4 h-4" />
              <span>سند صرف (-)</span>
            </button>
          </div>
        </div>
      </div>

      {/* Batch Print & Preview Modal for filtered vouchers */}
      <VouchersBatchPrintModal
        isOpen={isBatchPrintOpen}
        onClose={() => setIsBatchPrintOpen(false)}
        vouchers={filteredVouchers}
        filterLabel={
          typeFilter !== 'all' || sourceFilter !== 'all' || searchTerm
            ? `نتائج مفلترة (${filteredVouchers.length} من ${vouchers.length})`
            : 'كافة السندات المسجلة بالنظام'
        }
      />

    </div>
  );
};
