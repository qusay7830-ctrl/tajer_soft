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
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  ClipboardCheck,
  BarChart3,
  Coins,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const ARABIC_SHORT_DAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

export const DashboardKpiStrip: React.FC = () => {
  const {
    invoices,
    cashDrawers,
    accounts,
    products,
    vouchers,
    installments,
    formatCurrency,
    convertToBaseYER,
    setActiveTab,
    openWorkspaceNode,
    openModal,
    storeSettings,
  } = useApp();

  const [quickQuery, setQuickQuery] = useState('');
  const isMasked = Boolean(storeSettings.privacyMaskMode);
  const displayMoney = (val: number) => (isMasked ? '••••••' : formatCurrency(val));

  // Helper: convert invoice amount to base YER consistently
  const getInvoiceNetYER = (inv: (typeof invoices)[number]) => {
    if (typeof inv.baseNetAmount === 'number' && Number.isFinite(inv.baseNetAmount)) {
      return inv.baseNetAmount;
    }
    const amt = inv.netAmount ?? inv.totalAmount;
    return convertToBaseYER(amt, inv.currencyCode || 'YER', inv.exchangeRate);
  };

  // 1. Today's Sales & Estimated Profits
  const todayIso = new Date().toISOString().split('T')[0];
  const allSalesInvoices = invoices.filter((inv) => inv.type === 'sale' && !inv.isReturn);
  const todaySalesInvoices = allSalesInvoices.filter((inv) => inv.date === todayIso);

  const todaySalesTotal = todaySalesInvoices.reduce((sum, inv) => sum + getInvoiceNetYER(inv), 0);
  const allSalesTotal = allSalesInvoices.reduce((sum, inv) => sum + getInvoiceNetYER(inv), 0);

  const computeSalesCostYER = (list: typeof allSalesInvoices) =>
    list.reduce((sum, inv) => {
      const invCost = inv.items.reduce(
        (s, it) => s + (it.baseQuantity ?? it.quantity) * (it.costPrice || 0),
        0
      );
      return sum + invCost;
    }, 0);

  const todayEstimatedProfit = Math.max(0, todaySalesTotal - computeSalesCostYER(todaySalesInvoices));
  const totalEstimatedProfit = allSalesTotal - computeSalesCostYER(allSalesInvoices);

  // 2. Cash Liquidity in Safe/Drawers (النقدية المتاحة في الصناديق)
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
  const totalCogsSold = computeSalesCostYER(allSalesInvoices);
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

  // 5. Weekly Sales Chart Data (Last 7 days live)
  const weeklySalesData = useMemo(() => {
    const days: Array<{ iso: string; dayLabel: string; totalYER: number; count: number }> = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset--) {
      const d = new Date(now);
      d.setDate(now.getDate() - offset);
      const iso = d.toISOString().split('T')[0];
      const dayInvoices = allSalesInvoices.filter((inv) => inv.date === iso);
      const totalYER = dayInvoices.reduce((s, inv) => s + getInvoiceNetYER(inv), 0);
      days.push({
        iso,
        dayLabel: offset === 0 ? 'اليوم' : ARABIC_SHORT_DAYS[d.getDay()],
        totalYER,
        count: dayInvoices.length,
      });
    }
    const maxVal = Math.max(1, ...days.map((d) => d.totalYER));
    const weekSum = days.reduce((s, d) => s + d.totalYER, 0);
    return { days, maxVal, weekSum };
  }, [allSalesInvoices, convertToBaseYER]);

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
      {/* 1. شريط البحث الشامل الفوري */}
      <div className="relative">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 py-2.5 focus-within:border-emerald-700 dark:focus-within:border-emerald-500 transition-colors"
        >
          <Search className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" />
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
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl app-accent-bg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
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
                      className="w-full px-4 py-2.5 flex items-center justify-between gap-3 text-right hover:bg-emerald-50/60 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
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
                  className="w-full px-4 py-2 text-center text-xs font-bold text-emerald-700 dark:text-emerald-400 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  عرض كافة النتائج في محرك البحث الشامل ←
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* 2. لوحة المؤشرات الذكية الرئيسية (4 KPI Cards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {/* KPI 1: مبيعات اليوم */}
        <button
          type="button"
          onClick={() => setActiveTab('sales')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-emerald-600/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              مبيعات اليوم
            </span>
            <div className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white tabular-nums mt-1">
              {displayMoney(todaySalesTotal)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
              {todaySalesInvoices.length > 0
                ? `${todaySalesInvoices.length} فاتورة اليوم · الكلي ${displayMoney(allSalesTotal)}`
                : `الإجمالي الكلي: ${displayMoney(allSalesTotal)}`}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </button>

        {/* KPI 2: الأرباح التقديرية */}
        <button
          type="button"
          onClick={() => setActiveTab('profit_summary')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-teal-600/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              الأرباح التقديرية
            </span>
            <div className="text-lg sm:text-xl font-extrabold text-teal-700 dark:text-teal-400 tabular-nums mt-1">
              {displayMoney(todaySalesInvoices.length > 0 ? todayEstimatedProfit : totalEstimatedProfit)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
              إجمالي الأرباح التراكمية: {displayMoney(totalEstimatedProfit)}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-400 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
        </button>

        {/* KPI 3: النقدية في الصناديق */}
        <button
          type="button"
          onClick={() => setActiveTab('cash_closure')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-sky-600/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              النقدية في الصناديق
            </span>
            <div className="text-lg sm:text-xl font-extrabold text-sky-700 dark:text-sky-400 tabular-nums mt-1">
              {displayMoney(totalCashLiquidity)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
              {activeDrawersCount} صناديق نشطة · عرض الخزائن
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
            <Wallet className="w-5 h-5" />
          </div>
        </button>

        {/* KPI 4: الديون والذمم المستحقة */}
        <button
          type="button"
          onClick={() => setActiveTab('accounts')}
          className="text-right bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 hover:border-amber-500/60 transition-colors flex items-center justify-between gap-3 cursor-pointer"
        >
          <div className="min-w-0">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 block">
              ذمم العملاء المستحقة
            </span>
            <div className="text-lg sm:text-xl font-extrabold text-amber-700 dark:text-amber-400 tabular-nums mt-1">
              {displayMoney(totalCustomerDebts)}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums truncate">
              {customerAccounts.length} عملاء مدينين
              {overdueInstallmentsCount > 0 ? ` · ${overdueInstallmentsCount} متأخرة` : ''}
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* 3. أزرار الاختصارات السريعة الملونة (4 عمليات يومية رئيسية) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'sales:new',
              label: 'فواتير المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:new',
              subConfig: { salesSubView: 'new' },
            })
          }
          className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-colors cursor-pointer text-right shadow-xs"
        >
          <div>
            <div className="text-xs sm:text-sm font-black">فاتورة مبيعات</div>
            <div className="text-[10px] text-emerald-100">إصدار سريع وطباعة</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'finance:receipt',
              label: 'سند القبض',
              tab: 'vouchers',
              treeNodeId: 'finance:receipt',
              subConfig: { vouchersSubView: 'new', vouchersType: 'receipt' },
            })
          }
          className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-sky-600 hover:bg-sky-700 text-white font-bold transition-colors cursor-pointer text-right shadow-xs"
        >
          <div>
            <div className="text-xs sm:text-sm font-black">سند قبض</div>
            <div className="text-[10px] text-sky-100">تحصيل نقدي أو حوالة</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ArrowDownLeft className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'finance:payment',
              label: 'سند الصرف',
              tab: 'vouchers',
              treeNodeId: 'finance:payment',
              subConfig: { vouchersSubView: 'new', vouchersType: 'payment' },
            })
          }
          className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors cursor-pointer text-right shadow-xs"
        >
          <div>
            <div className="text-xs sm:text-sm font-black">سند صرف</div>
            <div className="text-[10px] text-rose-100">صرف للموردين والمصاريف</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <ArrowUpRight className="w-5 h-5" />
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'warehouse:audit',
              label: 'جرد مخزن',
              tab: 'warehouse',
              treeNodeId: 'warehouse:audit',
              subConfig: { warehouseSubTab: 'audit' },
            })
          }
          className="flex items-center justify-between gap-2.5 p-3.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold transition-colors cursor-pointer text-right shadow-xs"
        >
          <div>
            <div className="text-xs sm:text-sm font-black">جرد مخزن</div>
            <div className="text-[10px] text-slate-900/80">مطابقة وتسوية سريعة</div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-slate-950/10 flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
        </button>
      </div>

      {/* 4. الرسم البياني الأسبوعي للمبيعات + المؤشرات المالية السريعة */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Weekly Sales Bar Chart */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  مؤشر مبيعات الأسبوع (آخر 7 أيام)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  إجمالي الأسبوع: {displayMoney(weeklySalesData.weekSum)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              التقارير التفصيلية ←
            </button>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 border-t border-slate-100 dark:border-slate-800">
            {weeklySalesData.days.map((day, idx) => {
              const pct =
                weeklySalesData.weekSum > 0
                  ? Math.max(8, Math.round((day.totalYER / weeklySalesData.maxVal) * 100))
                  : 8;
              const isToday = idx === 6;
              return (
                <div
                  key={day.iso}
                  title={`${day.dayLabel} (${day.iso}): ${displayMoney(day.totalYER)} (${day.count} فاتورة)`}
                  className="flex flex-col items-center justify-end h-full gap-1.5 group"
                >
                  <span className="text-[9px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums opacity-85 truncate max-w-full">
                    {day.totalYER > 0
                      ? isMasked
                        ? '••'
                        : day.totalYER >= 1000
                        ? `${Math.round(day.totalYER / 1000)}k`
                        : Math.round(day.totalYER)
                      : '0'}
                  </span>
                  <div className="w-full max-w-[36px] flex-1 flex items-end justify-center bg-slate-100/80 dark:bg-slate-800/60 rounded-lg overflow-hidden p-0.5">
                    <div
                      style={{ height: `${day.totalYER > 0 ? pct : 6}%` }}
                      className={`w-full rounded-md transition-all ${
                        day.totalYER === 0
                          ? 'bg-slate-300 dark:bg-slate-700'
                          : isToday
                          ? 'bg-[#0E5A44] dark:bg-emerald-500'
                          : 'bg-emerald-500/80 dark:bg-emerald-600/80 group-hover:bg-[#0E5A44]'
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[10px] font-bold whitespace-nowrap ${
                      isToday
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {day.dayLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Financial Ratios Stack */}
        <div className="lg:col-span-4 grid grid-cols-3 lg:grid-cols-1 gap-2.5">
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="bg-white dark:bg-slate-900 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 hover:border-emerald-600/50 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 text-right cursor-pointer"
          >
            <div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                نسبة السيولة
              </span>
              <span className="hidden lg:block text-[10px] text-slate-400">
                تغطية النقد والذمم للالتزامات
              </span>
            </div>
            <span
              className={`text-sm sm:text-base font-black font-mono tabular-nums ${
                liquidityRatio >= 1 ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600'
              }`}
            >
              {isMasked ? '•••' : `${liquidityRatio}x`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="bg-white dark:bg-slate-900 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 hover:border-emerald-600/50 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 text-right cursor-pointer"
          >
            <div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                نسبة المديونية
              </span>
              <span className="hidden lg:block text-[10px] text-slate-400">
                مستحقات الموردين إلى الأصول
              </span>
            </div>
            <span
              className={`text-sm sm:text-base font-black font-mono tabular-nums ${
                debtRatioPct <= 40 ? 'text-slate-800 dark:text-slate-100' : 'text-rose-600'
              }`}
            >
              {isMasked ? '•••' : `${debtRatioPct}%`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="bg-white dark:bg-slate-900 rounded-2xl px-4 py-3 border border-slate-200 dark:border-slate-800 hover:border-emerald-600/50 transition-colors flex flex-col lg:flex-row items-start lg:items-center justify-between gap-1 text-right cursor-pointer"
          >
            <div>
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                دوران المخزون
              </span>
              <span className="hidden lg:block text-[10px] text-slate-400">
                كفاءة تصريف البضاعة المخزنية
              </span>
            </div>
            <span className="text-sm sm:text-base font-black font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
              {isMasked ? '•••' : `${inventoryTurnover}x`}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
