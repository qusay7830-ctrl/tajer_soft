import React, { useState } from 'react';
import {
  FileText,
  Plus,
  Search,
  Filter,
  Printer,
  Calendar,
  ChevronRight,
  TrendingUp,
  ShoppingCart,
  Eye,
  Scale,
  AlertTriangle,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Invoice } from '../../types';
import { InvoiceAdjustmentModal } from '../modals/InvoiceAdjustmentModal';
import {
  OfficialLetterheadBanner,
  OfficialSignoffFooter,
  ReadingModeButton,
} from '../OfficialTaxDocument';
import { DocumentViewButton } from '../DocumentViewButton';

export const InvoicesView: React.FC = () => {
  const {
    invoices,
    openModal,
    formatCurrency,
    setActiveTab,
    setSalesSubView,
    setPurchaseSubView,
    setEditingInvoice,
    deleteInvoice,
    currentRolePermissions,
    isReadingMode,
    toggleReadingMode,
    storeSettings,
    convertToBaseYER,
  } = useApp();

  const [adjustingInvoice, setAdjustingInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [rbacAlert, setRbacAlert] = useState<string | null>(null);

  const [typeFilter, setTypeFilter] = useState<'all' | 'sale' | 'purchase'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredInvoices = invoices.filter((inv) => {
    const matchesType = typeFilter === 'all' || inv.type === typeFilter;
    const matchesSearch =
      inv.invoiceNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      inv.partyName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    return matchesType && matchesSearch && matchesStatus;
  });

  const totalSales = invoices
    .filter((i) => i.type === 'sale')
    .reduce((acc, cur) => acc + cur.totalAmount, 0);

  const totalPurchases = invoices
    .filter((i) => i.type === 'purchase')
    .reduce((acc, cur) => acc + cur.totalAmount, 0);

  return (
    <div className="space-y-6">
      
      {/* Reading Mode Official Letterhead */}
      {isReadingMode && (
        <OfficialLetterheadBanner
          storeSettings={storeSettings}
          docTypeBadge="سجل الفواتير الضريبية الموحد"
          title="كشف فواتير المبيعات والمشتريات الرسمية"
          subtitle="سجل معتمد ومطابق للطباعة المباشرة"
          extraMeta={[
            { label: 'عدد الفواتير', value: String(filteredInvoices.length) },
            { label: 'إجمالي المبيعات', value: formatCurrency(totalSales) },
            { label: 'إجمالي المشتريات', value: formatCurrency(totalPurchases) },
          ]}
        />
      )}

      {/* View Header */}
      {!isReadingMode && (
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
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
              إدارة الفواتير
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            فواتير المبيعات والمشتريات
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            سجل حركة البيع للعملاء وعمليات الشراء والتوريد من الموردين
          </p>
        </div>

        {/* Quick Add, Print & View Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-2 min-h-[38px] text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 rounded-xl shadow-xs transition-all cursor-pointer"
            title="طباعة سجل الفواتير"
          >
            <Printer className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>طباعة</span>
          </button>
          <DocumentViewButton
            variant="modern"
            getPayload={() => {
              const totalYER = filteredInvoices.reduce((acc, inv) => {
                const net = inv.netAmount ?? inv.totalAmount;
                return acc + convertToBaseYER(net, inv.currencyCode || 'YER', inv.exchangeRate);
              }, 0);
              return {
                title: 'كشف الفواتير الموحد (المبيعات والمشتريات)',
                subtitle: `عدد الفواتير الظاهرة: ${filteredInvoices.length}`,
                storeName: storeSettings.storeName || 'تاجر سوفت',
                storePhone: storeSettings.phone,
                storeAddress: storeSettings.address,
                vatNumber: storeSettings.vatNumber,
                dateLabel: new Date().toISOString().split('T')[0],
                amountInYER: totalYER,
                summaryRows: [
                  { label: 'عدد الفواتير', value: String(filteredInvoices.length) },
                  { label: 'إجمالي المبيعات', value: formatCurrency(totalSales) },
                  { label: 'إجمالي المشتريات', value: formatCurrency(totalPurchases) },
                ],
                tableHeaders: ['رقم الفاتورة', 'النوع', 'التاريخ', 'الطرف', 'الفرع', 'الإجمالي', 'العملة'],
                tableRows: filteredInvoices.map((inv) => [
                  inv.invoiceNumber,
                  inv.type === 'sale' ? (inv.isReturn ? 'مرتجع مبيعات' : 'مبيعات') : inv.isReturn ? 'مرتجع مشتريات' : 'مشتريات',
                  inv.date,
                  inv.partyName,
                  inv.branchName || '-',
                  (inv.netAmount ?? inv.totalAmount).toLocaleString('en-US'),
                  inv.currencySymbol || 'يمني',
                ]),
                fileName: 'unified-invoices-report',
              };
            }}
            onToggleReadingMode={toggleReadingMode}
            isReadingMode={isReadingMode}
            onPrintDirect={() => window.print()}
            title="عرض ومعاينة الفواتير وتصدير/فتح PDF بالعملات الثلاث"
          />
          <ReadingModeButton active={isReadingMode} onToggle={toggleReadingMode} />
          <button
            onClick={() => openModal('newSale')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>فاتورة بيع جديدة</span>
          </button>
          <button
            onClick={() => openModal('newPurchase')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>فاتورة شراء جديدة</span>
          </button>
        </div>
      </div>
      )}

      {!isReadingMode && rbacAlert && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center justify-between gap-2 print:hidden"
        >
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{rbacAlert}</span>
          </div>
          <button
            type="button"
            onClick={() => setRbacAlert(null)}
            className="text-[11px] underline cursor-pointer"
          >
            إخفاء
          </button>
        </div>
      )}

      {/* KPI mini-cards */}
      {!isReadingMode && (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 print:hidden">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs block">إجمالي مبيعات العملاء</span>
            <span className="text-lg font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatCurrency(totalSales)}
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              {invoices.filter((i) => i.type === 'sale').length} فاتورة بيع
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div>
            <span className="text-slate-400 text-xs block">إجمالي مشتريات الموردين</span>
            <span className="text-lg font-bold text-blue-600 dark:text-blue-400 tabular-nums">
              {formatCurrency(totalPurchases)}
            </span>
            <span className="text-[11px] text-slate-500 block mt-0.5">
              {invoices.filter((i) => i.type === 'purchase').length} فاتورة شراء
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-between sm:col-span-2 lg:col-span-1">
          <div>
            <span className="text-slate-400 text-xs block">صافي الحركة التجارية</span>
            <span className="text-lg font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {formatCurrency(totalSales - totalPurchases)}
            </span>
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block mt-0.5">
              فارق المبيعات عن المشتريات
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 flex items-center justify-center">
            <FileText className="w-5 h-5" />
          </div>
        </div>
      </div>
      )}

      {/* Filter & Search Bar */}
      {!isReadingMode && (
      <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 print:hidden">
        
        {/* Type tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-700/60 rounded-xl">
          <button
            onClick={() => setTypeFilter('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              typeFilter === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            الكل ({invoices.length})
          </button>
          <button
            onClick={() => setTypeFilter('sale')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              typeFilter === 'sale'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            فواتير المبيعات ({invoices.filter((i) => i.type === 'sale').length})
          </button>
          <button
            onClick={() => setTypeFilter('purchase')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
              typeFilter === 'purchase'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            فواتير المشتريات ({invoices.filter((i) => i.type === 'purchase').length})
          </button>
        </div>

        {/* Search Input */}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث برقم الفاتورة أو اسم الطرف..."
            className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>
      </div>
      )}

      {/* Invoices Table */}
      <div
        className={`rounded-2xl overflow-hidden ${
          isReadingMode
            ? 'bg-white text-slate-950 border-2 border-slate-900 rounded-xl shadow-none'
            : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xs'
        }`}
      >
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead
              className={
                isReadingMode
                  ? 'bg-slate-100 text-slate-950 font-black border-b-2 border-slate-900'
                  : 'bg-slate-50 dark:bg-slate-800/90 text-slate-500 border-b border-slate-200 dark:border-slate-700'
              }
            >
              <tr>
                <th className="p-3.5">النوع</th>
                <th className="p-3.5">رقم الفاتورة</th>
                <th className="p-3.5">العميل / المورد</th>
                <th className="p-3.5">التاريخ</th>
                <th className="p-3.5">طريقة الدفع</th>
                <th className="p-3.5">عدد البنود</th>
                <th className="p-3.5">الإجمالي المستحق</th>
                <th className="p-3.5">الحالة</th>
                {!isReadingMode && <th className="p-3.5 text-center print:hidden">إجراءات</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-10 text-center text-slate-500">
                    <div className="font-bold text-sm text-slate-700 dark:text-slate-200 mb-1">
                      {invoices.length === 0
                        ? 'سجل الفواتير فارغ حالياً'
                        : 'لا توجد فواتير تطابق شروط البحث الحالية'}
                    </div>
                    <p className="text-xs text-slate-500 mb-3">
                      {invoices.length === 0
                        ? 'يمكنك البدء بإصدار فاتورة مبيعات أو فاتورة مشتريات جديدة.'
                        : 'جرّب تغيير شروط البحث أو التصفية.'}
                    </p>
                    {invoices.length === 0 && (
                      <div className="flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openModal('newSale')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>فاتورة بيع جديدة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal('newPurchase')}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>فاتورة شراء جديدة</span>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-750 transition-colors">
                    <td className="p-3.5">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          inv.type === 'sale'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                            : 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                        }`}
                      >
                        {inv.type === 'sale' ? 'بيع' : 'شراء'}
                      </span>
                    </td>
                    <td className="p-3.5 font-mono font-bold text-slate-900 dark:text-white">
                      {inv.invoiceNumber}
                    </td>
                    <td className="p-3.5 font-semibold text-slate-900 dark:text-slate-100">
                      {inv.partyName}
                    </td>
                    <td className="p-3.5 text-slate-500 dark:text-slate-400 tabular-nums">
                      {inv.date}
                    </td>
                    <td className="p-3.5 text-slate-600 dark:text-slate-300">
                      {inv.paymentMethod === 'cash'
                        ? 'نقداً'
                        : inv.paymentMethod === 'card'
                        ? 'شبكة مدى'
                        : inv.paymentMethod === 'bank_transfer'
                        ? 'تحويل بنكي'
                        : 'آجل'}
                    </td>
                    <td className="p-3.5 tabular-nums text-slate-600 dark:text-slate-300">
                      {inv.items.length} أصناف
                    </td>
                    <td className="p-3.5 font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 text-sm">
                      {formatCurrency(inv.totalAmount)}
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              inv.status === 'paid'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            {inv.status === 'paid' ? 'مسددة' : 'آجل / معلقة'}
                          </span>
                        </div>
                        {inv.adjustmentNote && (
                          <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                            {inv.adjustmentNote}
                          </span>
                        )}
                      </div>
                    </td>
                    {!isReadingMode && (
                    <td className="p-3.5 text-center print:hidden">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => openModal('invoicePreview', inv)}
                          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          title="معاينة وطباعة الفاتورة"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingInvoice(inv);
                            if (inv.type === 'sale') {
                              setSalesSubView('new');
                              setActiveTab('sales');
                            } else {
                              setPurchaseSubView('new');
                              setActiveTab('purchases');
                            }
                          }}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/60 transition-colors cursor-pointer"
                          title="تعديل الفاتورة"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentRolePermissions.isAdmin) {
                              setRbacAlert(
                                `صلاحيتك الحالية (${currentRolePermissions.name}) لا تسمح بتسوية الفواتير — يرجى الدخول بصلاحية مدير النظام.`
                              );
                              return;
                            }
                            setAdjustingInvoice(inv);
                          }}
                          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-bold transition-colors cursor-pointer ${
                            currentRolePermissions.isAdmin
                              ? 'text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100'
                              : 'text-slate-500 bg-slate-100 dark:bg-slate-800'
                          }`}
                          title="إنشاء قيد تسوية للفاتورة"
                        >
                          <Scale className="w-3 h-3" />
                          <span>تسوية</span>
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
                            onClick={() => setConfirmDeleteId(inv.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                            title="حذف الفاتورة"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isReadingMode && (
        <OfficialSignoffFooter
          storeSettings={storeSettings}
          extraNote={`صافي الحركة التجارية للفواتير المعروضة: ${formatCurrency(totalSales - totalPurchases)}`}
        />
      )}

      <InvoiceAdjustmentModal
        invoice={adjustingInvoice}
        onClose={() => setAdjustingInvoice(null)}
      />
    </div>
  );
};
