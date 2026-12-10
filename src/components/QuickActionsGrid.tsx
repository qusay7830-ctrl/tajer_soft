import React from 'react';
import {
  TrendingUp,
  ShoppingCart,
  Receipt,
  Users,
  BookOpen,
  Plus,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronLeft,
  Package,
  Warehouse,
  BarChart3,
  Settings,
  Wallet,
  LayoutGrid,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const QuickActionsGrid: React.FC = () => {
  const {
    invoices,
    vouchers,
    accounts,
    journalEntries,
    openModal,
    setActiveTab,
    setSalesSubView,
    setPurchaseSubView,
    formatCurrency,
  } = useApp();

  const salesInvoices = invoices.filter((i) => i.type === 'sale');
  const purchaseInvoices = invoices.filter((i) => i.type === 'purchase');

  const totalSales = salesInvoices.reduce((acc, cur) => acc + cur.totalAmount, 0);
  const totalPurchases = purchaseInvoices.reduce((acc, cur) => acc + cur.totalAmount, 0);

  const receipts = vouchers.filter((v) => v.type === 'receipt');
  const payments = vouchers.filter((v) => v.type === 'payment');

  const totalReceipts = receipts.reduce((acc, cur) => acc + cur.amount, 0);
  const totalPayments = payments.reduce((acc, cur) => acc + cur.amount, 0);

  const customerDebts = accounts
    .filter((a) => a.type === 'customer' && a.balance < 0)
    .reduce((acc, cur) => acc + Math.abs(cur.balance), 0);

  const supplierDebts = accounts
    .filter((a) => a.type === 'supplier' && a.balance > 0)
    .reduce((acc, cur) => acc + cur.balance, 0);

  const totalJournalsAmount = journalEntries.reduce((acc, j) => acc + j.totalDebit, 0);

  return (
    <section>
      <div className="flex items-center justify-between mb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white">
            الاختصارات والعمليات اليومية السريعة
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            إصدار الفواتير، تسجيل السندات النقدية، متابعة الحسابات، والقيود اليومية بضغطة واحدة
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* 1. المبيعات */}
        <div className="group bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                <TrendingUp className="w-5 h-5" />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openModal('newSale');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 active:scale-95 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="إضافة فاتورة بيع نقدي أو آجل"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>بيع</span>
              </button>
            </div>

            <div
              onClick={() => {
                setSalesSubView('new');
                setActiveTab('sales');
              }}
              className="cursor-pointer"
            >
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors flex items-center justify-between">
                <span>المبيعات</span>
                <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                فواتير البيع النقدي والآجل
              </p>
            </div>
          </div>

          <div
            onClick={() => {
              setSalesSubView('list');
              setActiveTab('sales');
            }}
            className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 cursor-pointer flex items-end justify-between gap-2"
          >
            <div>
              <span className="text-[10px] text-slate-400 block">سجلات المبيعات</span>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(totalSales)}
              </span>
            </div>
            <span className="text-[11px] text-teal-700 dark:text-teal-400 font-bold tabular-nums">
              {salesInvoices.length} فاتورة
            </span>
          </div>
        </div>

        {/* 2. المشتريات */}
        <div className="group bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-sky-500/60 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5" />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openModal('newPurchase');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 active:scale-95 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="إضافة فاتورة مشتريات موردين"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>شراء</span>
              </button>
            </div>

            <div
              onClick={() => {
                setPurchaseSubView('new');
                setActiveTab('purchases');
              }}
              className="cursor-pointer"
            >
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-sky-600 dark:group-hover:text-sky-400 transition-colors flex items-center justify-between">
                <span>المشتريات</span>
                <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                فواتير التوريد والموردين
              </p>
            </div>
          </div>

          <div
            onClick={() => {
              setPurchaseSubView('list');
              setActiveTab('purchases');
            }}
            className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 cursor-pointer flex items-end justify-between gap-2"
          >
            <div>
              <span className="text-[10px] text-slate-400 block">سجلات المشتريات</span>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(totalPurchases)}
              </span>
            </div>
            <span className="text-[11px] text-sky-700 dark:text-sky-400 font-bold tabular-nums">
              {purchaseInvoices.length} فاتورة
            </span>
          </div>
        </div>

        {/* 3. قبض / صرف */}
        <div className="group bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3 gap-1">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <Receipt className="w-5 h-5" />
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal('newVoucher', { type: 'receipt' });
                  }}
                  className="flex items-center gap-0.5 px-2 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-lg transition-all cursor-pointer"
                  title="سند قبض (+)"
                >
                  <Plus className="w-3 h-3" />
                  <span>قبض</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openModal('newVoucher', { type: 'payment' });
                  }}
                  className="flex items-center gap-0.5 px-2 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-700 active:scale-95 rounded-lg transition-all cursor-pointer"
                  title="سند صرف (-)"
                >
                  <Plus className="w-3 h-3" />
                  <span>صرف</span>
                </button>
              </div>
            </div>

            <div onClick={() => setActiveTab('vouchers')} className="cursor-pointer">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors flex items-center justify-between">
                <span>قبض / صرف</span>
                <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                حركة السندات النقدية
              </p>
            </div>
          </div>

          <div
            onClick={() => setActiveTab('vouchers')}
            className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 cursor-pointer flex items-center justify-between gap-2 text-[11px]"
          >
            <div className="flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-bold tabular-nums">
              <ArrowDownLeft className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{formatCurrency(totalReceipts)}</span>
            </div>
            <div className="flex items-center gap-1 text-rose-700 dark:text-rose-400 font-bold tabular-nums">
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{formatCurrency(totalPayments)}</span>
            </div>
          </div>
        </div>

        {/* 4. الحسابات */}
        <div className="group bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-purple-500/60 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab('accounts');
                }}
                className="text-[11px] font-bold text-purple-700 dark:text-purple-300 bg-purple-50 dark:bg-purple-950/50 px-2.5 py-1.5 rounded-lg hover:bg-purple-100 transition-colors cursor-pointer"
              >
                الأرصدة
              </button>
            </div>

            <div onClick={() => setActiveTab('accounts')} className="cursor-pointer">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors flex items-center justify-between">
                <span>الحسابات</span>
                <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                متابعة الصناديق والأرصدة
              </p>
            </div>
          </div>

          <div
            onClick={() => setActiveTab('accounts')}
            className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 cursor-pointer flex items-center justify-between text-[11px]"
          >
            <div>
              <span className="text-[10px] text-slate-400 block">لنا</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {formatCurrency(customerDebts)}
              </span>
            </div>
            <div className="text-left">
              <span className="text-[10px] text-slate-400 block">علينا</span>
              <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                {formatCurrency(supplierDebts)}
              </span>
            </div>
          </div>
        </div>

        {/* 5. القيود اليومية */}
        <div className="group bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-indigo-500/60 transition-all flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <BookOpen className="w-5 h-5" />
              </div>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  openModal('newJournal');
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
                title="تسجيل قيد يومي جديد"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>قيد</span>
              </button>
            </div>

            <div onClick={() => openModal('newJournal')} className="cursor-pointer">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors flex items-center justify-between">
                <span>القيود اليومية</span>
                <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                قيود اليوم والأرصدة الافتتاحية
              </p>
            </div>
          </div>

          <div
            onClick={() => setActiveTab('reports')}
            className="mt-3.5 pt-2.5 border-t border-slate-100 dark:border-slate-800 cursor-pointer flex items-end justify-between gap-2"
          >
            <div>
              <span className="text-[10px] text-slate-400 block">إجمالي القيود</span>
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {formatCurrency(totalJournalsAmount)}
              </span>
            </div>
            <span className="text-[11px] text-indigo-700 dark:text-indigo-400 font-bold tabular-nums">
              {journalEntries.length} قيد
            </span>
          </div>
        </div>
      </div>

      {/* اختصارات الوصول السريع لكافة أقسام النظام */}
      <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-9 gap-2">
        <button
          type="button"
          onClick={() => {
            setSalesSubView('new');
            setActiveTab('sales');
          }}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-emerald-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <TrendingUp className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>المبيعات</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setPurchaseSubView('new');
            setActiveTab('purchases');
          }}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ShoppingCart className="w-4 h-4 text-blue-600 shrink-0" />
          <span>المشتريات</span>
        </button>
        <button
          type="button"
          onClick={() => openModal('newProduct')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Package className="w-4 h-4 text-teal-600 shrink-0" />
          <span>الأصناف والوحدات</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('warehouse')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-amber-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Warehouse className="w-4 h-4 text-amber-600 shrink-0" />
          <span>المخازن</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('cash_closure')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Wallet className="w-4 h-4 text-purple-600 shrink-0" />
          <span>الحسابات والصناديق</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-indigo-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <BarChart3 className="w-4 h-4 text-indigo-600 shrink-0" />
          <span>التقارير</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('trade_hub')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 border border-emerald-600 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>التجارة (5 ميزات)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('operations_hub')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 border border-teal-600 text-xs font-bold text-white transition-colors cursor-pointer whitespace-nowrap"
        >
          <LayoutGrid className="w-4 h-4 shrink-0" />
          <span>التكامل (10 ميزات)</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('settings')}
          className="flex items-center justify-center gap-2 min-h-[42px] px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-slate-500 text-xs font-bold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Settings className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
          <span>الإعدادات</span>
        </button>
      </div>
    </section>
  );
};
