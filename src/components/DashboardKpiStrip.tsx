import React, { useState, useMemo } from 'react';
import {
  Search,
  TrendingUp,
  Wallet,
  Users,
  ArrowLeft,
  Command,
  Package,
  FileText,
  Receipt,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DashboardKpiStrip: React.FC = () => {
  const {
    invoices,
    cashDrawers,
    accounts,
    products,
    vouchers,
    installments,
    formatCurrency,
    setActiveTab,
    openModal,
    storeSettings,
  } = useApp();

  const [quickQuery, setQuickQuery] = useState('');
  const isMasked = Boolean(storeSettings.privacyMaskMode);
  const displayMoney = (val: number) => (isMasked ? '••••••' : formatCurrency(val));

  // 1. Today's Sales (مبيعات اليوم)
  const todayIso = new Date().toISOString().split('T')[0];
  const todaySalesInvoices = invoices.filter(
    (inv) => inv.type === 'sale' && !inv.isReturn && inv.date === todayIso
  );
  const allSalesInvoices = invoices.filter((inv) => inv.type === 'sale' && !inv.isReturn);
  const todaySalesTotal = todaySalesInvoices.reduce(
    (sum, inv) => sum + (inv.netAmount ?? inv.totalAmount),
    0
  );
  const allSalesTotal = allSalesInvoices.reduce(
    (sum, inv) => sum + (inv.netAmount ?? inv.totalAmount),
    0
  );

  // 2. Cash Liquidity in Safe/Drawers (النقدية المتاحة في الصندوق)
  const totalCashLiquidity = cashDrawers.reduce((sum, d) => sum + d.currentBalance, 0);
  const activeDrawersCount = cashDrawers.filter((d) => d.status === 'open').length;

  // 3. Receivables / Customer Debts (إجمالي الديون والذمم المستحقة على العملاء)
  const customerAccounts = accounts.filter((a) => a.type === 'customer' && a.balance < 0);
  const totalCustomerDebts = customerAccounts.reduce((sum, a) => sum + Math.abs(a.balance), 0);
  const overdueInstallmentsCount = installments.filter((i) => i.status === 'overdue').length;

  // 4. Financial Ratios (#36): Liquidity, Debt, Inventory Turnover
  const supplierPayables = accounts
    .filter((a) => a.type === 'supplier' && a.balance > 0)
    .reduce((sum, a) => sum + a.balance, 0);
  const totalInventoryCostValue = products.reduce(
    (sum, p) => sum + Math.max(0, p.quantity) * Math.max(0, p.costPrice),
    0
  );
  const totalCogsSold = allSalesInvoices.reduce((sum, inv) => {
    const rate = inv.exchangeRate && inv.exchangeRate > 0 ? inv.exchangeRate : 1;
    const invCost = inv.items.reduce((s, it) => s + (it.baseQuantity ?? it.quantity) * (it.costPrice || 0), 0);
    return sum + invCost * (invCost > 0 ? 1 : rate * 0);
  }, 0);
  const totalCurrentAssets = totalCashLiquidity + totalCustomerDebts + totalInventoryCostValue;
  const liquidityRatio =
    supplierPayables > 0
      ? Math.round(((totalCashLiquidity + totalCustomerDebts) / supplierPayables) * 100) / 100
      : totalCashLiquidity + totalCustomerDebts > 0
      ? 9.9
      : 0;
  const debtRatioPct =
    totalCurrentAssets > 0 ? Math.min(100, Math.round((supplierPayables / totalCurrentAssets) * 1000) / 10) : 0;
  const inventoryTurnover =
    totalInventoryCostValue > 0 ? Math.round((totalCogsSold / totalInventoryCostValue) * 100) / 100 : 0;

  // Instant inline matches when typing in Home Search Bar
  const instantMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: Array<{
      id: string;
      typeLabel: string;
      title: string;
      meta: string;
      icon: React.ElementType;
      action: () => void;
    }> = [];

    accounts.forEach((acc) => {
      if (acc.name.toLowerCase().includes(q) || (acc.phone || '').includes(q)) {
        matches.push({
          id: `q-acc-${acc.id}`,
          typeLabel: acc.type === 'customer' ? 'عميل' : acc.type === 'supplier' ? 'مورد' : 'حساب',
          title: acc.name,
          meta: formatCurrency(Math.abs(acc.balance)),
          icon: Users,
          action: () => {
            setQuickQuery('');
            setActiveTab('accounts');
          },
        });
      }
    });

    invoices.forEach((inv) => {
      if (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.partyName.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `q-inv-${inv.id}`,
          typeLabel: inv.type === 'sale' ? 'فاتورة بيع' : 'فاتورة شراء',
          title: `${inv.invoiceNumber} — ${inv.partyName}`,
          meta: `${(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')} ${inv.currencySymbol || 'يمني'}`,
          icon: FileText,
          action: () => {
            setQuickQuery('');
            openModal('invoicePreview', inv);
          },
        });
      }
    });

    products.forEach((p) => {
      if (p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)) {
        matches.push({
          id: `q-prod-${p.id}`,
          typeLabel: 'صنف',
          title: p.name,
          meta: `${p.quantity} ${p.unit} · ${formatCurrency(p.salePrice)}`,
          icon: Package,
          action: () => {
            setQuickQuery('');
            setActiveTab('warehouse');
          },
        });
      }
    });

    vouchers.forEach((v) => {
      if (
        v.voucherNumber.toLowerCase().includes(q) ||
        v.partyName.toLowerCase().includes(q)
      ) {
        matches.push({
          id: `q-vch-${v.id}`,
          typeLabel: v.type === 'receipt' ? 'سند قبض' : 'سند صرف',
          title: `${v.voucherNumber} — ${v.partyName}`,
          meta: `${v.amount.toLocaleString('en-US')} ${v.currencySymbol || 'يمني'}`,
          icon: Receipt,
          action: () => {
            setQuickQuery('');
            openModal('voucherPreview', v);
          },
        });
      }
    });

    return matches.slice(0, 6);
  }, [quickQuery, accounts, invoices, products, vouchers, formatCurrency, setActiveTab, openModal]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = quickQuery.trim();
    setQuickQuery('');
    openModal('globalSearch', { query: q });
  };

  return (
    <section className="space-y-4">
      {/* 1. شريط البحث الشامل الفوري (Global Instant Search Bar) */}
      <div className="relative">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-2.5 focus-within:border-teal-600 dark:focus-within:border-teal-500 transition-colors"
        >
          <Search className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
          <input
            type="text"
            value={quickQuery}
            onChange={(e) => setQuickQuery(e.target.value)}
            placeholder="ابحث عن اسم عميل، رقم فاتورة، اسم صنف، باركود، أو رقم سند..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none py-1"
          />
          {quickQuery && (
            <button
              type="button"
              onClick={() => setQuickQuery('')}
              aria-label="مسح البحث"
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>بحث شامل</span>
            <span className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono opacity-85">
              <Command className="w-2.5 h-2.5" />K
            </span>
          </button>
        </form>

        {/* Live Instant Dropdown Preview */}
        {quickQuery.trim() && (
          <div className="absolute inset-x-0 top-full mt-1.5 z-30 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {instantMatches.length === 0 ? (
              <button
                type="button"
                onClick={() => {
                  const q = quickQuery.trim();
                  setQuickQuery('');
                  openModal('globalSearch', { query: q });
                }}
                className="w-full p-3.5 text-center text-xs text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/60 cursor-pointer"
              >
                اضغط Enter لفتح البحث المتقدم عن &quot;{quickQuery}&quot;
              </button>
            ) : (
              <>
                {instantMatches.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={item.action}
                      className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-teal-50/60 dark:hover:bg-teal-950/30 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                            {item.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.typeLabel}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                          {item.meta}
                        </span>
                        <ArrowLeft className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => {
                    const q = quickQuery.trim();
                    setQuickQuery('');
                    openModal('globalSearch', { query: q });
                  }}
                  className="w-full px-4 py-2 text-center text-xs font-bold text-teal-600 dark:text-teal-400 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  عرض كافة النتائج في محرك البحث الشامل ←
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* 2. لوحة المؤشرات الذكية العلوية (Smart KPI Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* KPI 1: إجمالي مبيعات اليوم */}
        <button
          type="button"
          onClick={() => setActiveTab('profit_summary')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 transition-colors flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              إجمالي مبيعات اليوم
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
              {displayMoney(todaySalesTotal)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {todaySalesInvoices.length > 0
                ? `${todaySalesInvoices.length} فاتورة اليوم · الإجمالي: ${displayMoney(allSalesTotal)}`
                : `إجمالي المبيعات الكلي: ${displayMoney(allSalesTotal)} (${allSalesInvoices.length} فاتورة)`}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </button>

        {/* KPI 2: النقدية الحالية في الصندوق */}
        <button
          type="button"
          onClick={() => setActiveTab('cash_closure')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 hover:border-teal-500/60 transition-colors flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              النقدية المتاحة في الصندوق
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
              {displayMoney(totalCashLiquidity)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {activeDrawersCount} صناديق نشطة · عرض الخزائن وإغلاق الوردية
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </button>

        {/* KPI 3: إجمالي الديون والذمم المستحقة على العملاء */}
        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 transition-colors flex items-center justify-between gap-4 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              الديون والذمم المستحقة على العملاء
            </span>
            <div className="text-xl sm:text-2xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
              {displayMoney(totalCustomerDebts)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              {customerAccounts.length} عملاء مدينين
              {overdueInstallmentsCount > 0 ? ` · ${overdueInstallmentsCount} أقساط متأخرة` : ''}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* 3. مؤشرات الأداء المالية الحية (#36): نسبة السيولة، المديونية، ودوران المخزون */}
      <div className="grid grid-cols-3 gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className="bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 transition-colors flex items-center justify-between gap-2 text-right cursor-pointer"
        >
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">نسبة السيولة</span>
          <span className={`text-xs sm:text-sm font-black font-mono tabular-nums ${liquidityRatio >= 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'}`}>
            {isMasked ? '•••' : `${liquidityRatio}x`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className="bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 transition-colors flex items-center justify-between gap-2 text-right cursor-pointer"
        >
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">نسبة المديونية</span>
          <span className={`text-xs sm:text-sm font-black font-mono tabular-nums ${debtRatioPct <= 40 ? 'text-slate-800 dark:text-slate-100' : 'text-rose-600'}`}>
            {isMasked ? '•••' : `${debtRatioPct}%`}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className="bg-white dark:bg-slate-900 rounded-xl px-3.5 py-2.5 border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 transition-colors flex items-center justify-between gap-2 text-right cursor-pointer"
        >
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">دوران المخزون</span>
          <span className="text-xs sm:text-sm font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            {isMasked ? '•••' : `${inventoryTurnover}x`}
          </span>
        </button>
      </div>
    </section>
  );
};
