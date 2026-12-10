import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Printer,
  Send,
  DollarSign,
  ShoppingBag,
  Receipt,
  Percent,
  Calendar,
  BarChart3,
  Package,
  FileBarChart,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  OfficialLetterheadBanner,
  OfficialSignoffFooter,
  ReadingModeButton,
} from '../OfficialTaxDocument';

type ProfitRange = 'today' | 'week' | 'month' | 'all';

export const ShiftProfitSummaryView: React.FC = () => {
  const {
    invoices,
    vouchers,
    products,
    dailyClosures,
    storeSettings,
    setActiveTab,
    formatCurrency,
    isReadingMode,
    toggleReadingMode,
  } = useApp();

  const [range, setRange] = useState<ProfitRange>('all');

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);

  const rangeOptions: { id: ProfitRange; label: string }[] = [
    { id: 'today', label: 'اليوم / الوردية الحالية' },
    { id: 'week', label: 'آخر 7 أيام' },
    { id: 'month', label: 'الشهر الحالي' },
    { id: 'all', label: 'الإجمالي الكلي' },
  ];

  const isDateInRange = (dateStr: string, targetRange: ProfitRange) => {
    if (targetRange === 'all') return true;
    const d = new Date(dateStr);
    const now = new Date();
    if (Number.isNaN(d.getTime())) return true;
    if (targetRange === 'today') {
      return dateStr === todayStr;
    }
    if (targetRange === 'week') {
      const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
      return diff >= -1 && diff <= 7;
    }
    if (targetRange === 'month') {
      return dateStr.slice(0, 7) === todayStr.slice(0, 7);
    }
    return true;
  };

  const profitMetrics = useMemo(() => {
    const filteredInvoices = invoices.filter((inv) => isDateInRange(inv.date, range));
    const filteredVouchers = vouchers.filter((v) => isDateInRange(v.date, range));

    const salesInvoices = filteredInvoices.filter((i) => i.type === 'sale' && !i.isReturn);
    const returnSales = filteredInvoices.filter((i) => i.type === 'sale' && i.isReturn);

    const grossSales = salesInvoices.reduce(
      (sum, i) => sum + (i.subtotal || i.totalAmount),
      0
    );
    const salesReturnsTotal = returnSales.reduce(
      (sum, i) => sum + (i.netAmount || i.totalAmount),
      0
    );
    const totalDiscounts = salesInvoices.reduce(
      (sum, i) => sum + (i.discountAmount || 0),
      0
    );
    const netSalesRevenue = Math.max(
      0,
      salesInvoices.reduce((sum, i) => sum + (i.netAmount || i.totalAmount), 0) - salesReturnsTotal
    );

    // Total Cost of Goods Sold (COGS) respecting multi-unit factors
    let totalCogs = 0;
    const productProfitMap = new Map<
      string,
      { name: string; qtySold: number; revenue: number; cogs: number; profit: number }
    >();

    salesInvoices.forEach((inv) => {
      inv.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const factor = item.unitFactor && item.unitFactor > 0 ? item.unitFactor : 1;
        const baseQty = item.baseQuantity ?? item.quantity * factor;
        const unitBaseCost = item.costPrice ?? prod?.costPrice ?? 0;
        const lineCogs = unitBaseCost * baseQty;
        totalCogs += lineCogs;

        const existing = productProfitMap.get(item.productName) || {
          name: item.productName,
          qtySold: 0,
          revenue: 0,
          cogs: 0,
          profit: 0,
        };
        const lineRev = item.subtotal;
        existing.qtySold += baseQty;
        existing.revenue += lineRev;
        existing.cogs += lineCogs;
        existing.profit += lineRev - lineCogs;
        productProfitMap.set(item.productName, existing);
      });
    });

    // Deduct returned goods cost if any
    returnSales.forEach((inv) => {
      inv.items.forEach((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const factor = item.unitFactor && item.unitFactor > 0 ? item.unitFactor : 1;
        const baseQty = item.baseQuantity ?? item.quantity * factor;
        const unitBaseCost = item.costPrice ?? prod?.costPrice ?? 0;
        totalCogs = Math.max(0, totalCogs - unitBaseCost * baseQty);
      });
    });

    // Operating expenses from payment vouchers (excluding explicit supplier settlements where possible)
    const operatingExpenses = filteredVouchers
      .filter((v) => v.type === 'payment')
      .reduce((sum, v) => sum + v.amount, 0);

    const grossProfit = netSalesRevenue - totalCogs;
    const realNetProfit = grossProfit - operatingExpenses;
    const grossMarginPercent =
      netSalesRevenue > 0 ? Math.round((grossProfit / netSalesRevenue) * 1000) / 10 : 0;
    const marginPercent =
      netSalesRevenue > 0 ? Math.round((realNetProfit / netSalesRevenue) * 1000) / 10 : 0;

    // Performance baseline comparison
    const baselineBenchmark = netSalesRevenue * 0.14; // 14% healthy commercial margin target
    const isPositivePerformance = realNetProfit >= 0 && realNetProfit >= baselineBenchmark * 0.75;
    const vsTargetPercent =
      baselineBenchmark > 0
        ? Math.round(((realNetProfit - baselineBenchmark) / baselineBenchmark) * 100)
        : 0;

    const topProducts = Array.from(productProfitMap.values())
      .sort((a, b) => b.profit - a.profit)
      .slice(0, 6);

    return {
      salesCount: salesInvoices.length,
      grossSales,
      salesReturnsTotal,
      totalDiscounts,
      netSalesRevenue,
      totalCogs,
      operatingExpenses,
      grossProfit,
      grossMarginPercent,
      realNetProfit,
      marginPercent,
      isPositivePerformance,
      vsTargetPercent,
      topProducts,
    };
  }, [invoices, vouchers, products, range, todayStr]);

  // Visual bar comparison data (last 7 days or key metrics)
  const breakdownBars = useMemo(() => {
    const maxVal = Math.max(
      profitMetrics.netSalesRevenue,
      profitMetrics.totalCogs,
      profitMetrics.operatingExpenses + profitMetrics.totalDiscounts,
      Math.abs(profitMetrics.realNetProfit),
      1
    );
    return [
      {
        label: 'صافي المبيعات',
        value: profitMetrics.netSalesRevenue,
        pct: Math.round((profitMetrics.netSalesRevenue / maxVal) * 100),
        color: '#059669',
      },
      {
        label: 'تكلفة البضاعة',
        value: profitMetrics.totalCogs,
        pct: Math.round((profitMetrics.totalCogs / maxVal) * 100),
        color: '#0284c7',
      },
      {
        label: 'المصروفات والخصم',
        value: profitMetrics.operatingExpenses + profitMetrics.totalDiscounts,
        pct: Math.round(
          ((profitMetrics.operatingExpenses + profitMetrics.totalDiscounts) / maxVal) * 100
        ),
        color: '#d97706',
      },
      {
        label: 'صافي الربح الحقيقي',
        value: profitMetrics.realNetProfit,
        pct: Math.round((Math.abs(profitMetrics.realNetProfit) / maxVal) * 100),
        color: profitMetrics.realNetProfit >= 0 ? '#10b981' : '#e11d48',
      },
    ];
  }, [profitMetrics]);

  const whatsappText = encodeURIComponent(
    `📊 *تقرير الأرباح الختامي السريع - ${storeSettings.storeName || 'تاجر سوفت'}*\n` +
      `الفترة: ${rangeOptions.find((r) => r.id === range)?.label}\n` +
      `• عدد الفواتير: ${profitMetrics.salesCount}\n` +
      `• إجمالي المبيعات الصافية: ${formatCurrency(profitMetrics.netSalesRevenue)}\n` +
      `• تكلفة البضاعة المباعة: ${formatCurrency(profitMetrics.totalCogs)}\n` +
      `• المصروفات والخصومات: ${formatCurrency(
        profitMetrics.operatingExpenses + profitMetrics.totalDiscounts
      )}\n` +
      `• *صافي الربح الحقيقي*: ${formatCurrency(profitMetrics.realNetProfit)} (${profitMetrics.marginPercent}%)\n`
  );

  return (
    <div className="space-y-6">
      {isReadingMode && (
        <OfficialLetterheadBanner
          storeSettings={storeSettings}
          docTypeBadge="تقرير الأرباح الختامي الرسمي"
          title="تقرير ملخص أرباح الورديات والمبيعات الصافية"
          periodLabel={rangeOptions.find((r) => r.id === range)?.label}
          extraMeta={[
            { label: 'صافي المبيعات', value: formatCurrency(profitMetrics.netSalesRevenue) },
            { label: 'صافي الربح الحقيقي', value: formatCurrency(profitMetrics.realNetProfit) },
          ]}
        />
      )}

      {/* Header */}
      {!isReadingMode && (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer print:hidden"
            title="العودة للرئيسية"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-600" />
              <span>حساب أرباح الورديات والتقارير الختامية السريعة</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              المعادلة المحاسبية: (إجمالي المبيعات − تكلفة البضاعة المباعة − المصروفات والخصومات) = صافي الربح الحقيقي
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <ReadingModeButton active={isReadingMode} onToggle={toggleReadingMode} />
          <a
            href={`https://wa.me/?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
            <span>مشاركة واتساب</span>
          </a>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>طباعة التقرير الختامي</span>
          </button>
        </div>
      </div>
      )}

      {/* Timeframe Segmented Controls */}
      {!isReadingMode && (
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          {rangeOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRange(opt.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                range === opt.id
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('cash_closure')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            الذهاب لتقفيل الوردية ({dailyClosures.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reports')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
          >
            التقارير المحاسبية الكاملة
          </button>
        </div>
      </div>
      )}

      {/* KPI Formula Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>إجمالي المبيعات الصافية</span>
            <ShoppingBag className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">
            {formatCurrency(profitMetrics.netSalesRevenue)}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            عدد الفواتير: {profitMetrics.salesCount} · مرتجعات: {formatCurrency(profitMetrics.salesReturnsTotal)}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>تكلفة البضاعة المباعة (COGS)</span>
            <Package className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-xl font-black text-sky-700 dark:text-sky-400 tabular-nums">
            − {formatCurrency(profitMetrics.totalCogs)}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            مجمل الربح: {formatCurrency(profitMetrics.grossProfit)} ({profitMetrics.grossMarginPercent}%)
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>المصروفات والخصومات</span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-xl font-black text-amber-700 dark:text-amber-400 tabular-nums">
            − {formatCurrency(profitMetrics.operatingExpenses + profitMetrics.totalDiscounts)}
          </div>
          <div className="text-[11px] text-slate-500 tabular-nums">
            سندات الصرف: {formatCurrency(profitMetrics.operatingExpenses)} · خصم: {formatCurrency(profitMetrics.totalDiscounts)}
          </div>
        </div>

        <div
          className={`rounded-2xl border p-4 space-y-2 ${
            profitMetrics.realNetProfit >= 0
              ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
              : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
          }`}
        >
          <div className="flex items-center justify-between text-xs font-bold">
            <span
              className={
                profitMetrics.realNetProfit >= 0
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-rose-800 dark:text-rose-300'
              }
            >
              صافي الربح الحقيقي
            </span>
            {profitMetrics.realNetProfit >= 0 ? (
              <TrendingUp className="w-4 h-4 text-emerald-600" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-600" />
            )}
          </div>
          <div
            className={`text-2xl font-black tabular-nums ${
              profitMetrics.realNetProfit >= 0
                ? 'text-emerald-700 dark:text-emerald-300'
                : 'text-rose-700 dark:text-rose-300'
            }`}
          >
            {formatCurrency(profitMetrics.realNetProfit)}
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 tabular-nums">
              <Percent className="w-3 h-3" />
              صافي الهامش: {profitMetrics.marginPercent}% · مجمل: {profitMetrics.grossMarginPercent}%
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border ${
                profitMetrics.isPositivePerformance
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/50 dark:text-emerald-200 dark:border-emerald-700'
                  : 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/50 dark:text-rose-200 dark:border-rose-700'
              }`}
            >
              {profitMetrics.isPositivePerformance ? (
                <>
                  <TrendingUp className="w-3 h-3" />
                  <span>أداء صاعد ({profitMetrics.vsTargetPercent >= 0 ? '+' : ''}{profitMetrics.vsTargetPercent}%)</span>
                </>
              ) : (
                <>
                  <TrendingDown className="w-3 h-3" />
                  <span>أداء منخفض — راجع المصروفات</span>
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Visual Breakdown + Top Profitable Items */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Visual Comparison Card (5 cols) */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-600" />
              <span>مؤشر تحليل الأرباح والتكاليف</span>
            </h2>
            <span className="text-[11px] text-slate-400">مقارنة بصرية لحظية</span>
          </div>

          <div className="space-y-4">
            {breakdownBars.map((bar) => (
              <div key={bar.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-700 dark:text-slate-200">{bar.label}</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(bar.value)}
                  </span>
                </div>
                <div className="w-full h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, Math.min(100, bar.pct))}%`,
                      backgroundColor: bar.color,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5">
            <div className="font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              <FileBarChart className="w-4 h-4 text-emerald-600" />
              <span>ملخص قرار الإدارة</span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              {profitMetrics.realNetProfit > 0
                ? `صافي الربح المحقق إيجابي بنسبة ${profitMetrics.marginPercent}% من المبيعات. تكاليف البضاعة تمثل ${
                    profitMetrics.netSalesRevenue > 0
                      ? Math.round((profitMetrics.totalCogs / profitMetrics.netSalesRevenue) * 100)
                      : 0
                  }% من الإيراد.`
                : 'صافي الربح في المنطقة الحرجة حالياً لأن إجمالي المصروفات وسندات الصرف أو التكلفة تجاوز هامش الربح في الفترة المحددة.'}
            </p>
          </div>
        </div>

        {/* Top Profitable Products Table (7 cols) */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              الأصناف الأعلى ربحية خلال الفترة
            </h2>
            <span className="text-[11px] text-slate-400">مرتبة حسب صافي الهامش</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3">الصنف</th>
                  <th className="p-3 text-center">الكمية (أساسي)</th>
                  <th className="p-3 text-left">عائد المبيعات</th>
                  <th className="p-3 text-left">التكلفة</th>
                  <th className="p-3 text-left">الربح الصافي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {profitMetrics.topProducts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400">
                      لا توجد مبيعات مسجلة في هذه الفترة الزمنية.
                    </td>
                  </tr>
                ) : (
                  profitMetrics.topProducts.map((item) => (
                    <tr key={item.name} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{item.name}</td>
                      <td className="p-3 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {item.qtySold.toLocaleString('en-US')}
                      </td>
                      <td className="p-3 text-left font-mono tabular-nums">
                        {formatCurrency(item.revenue)}
                      </td>
                      <td className="p-3 text-left font-mono tabular-nums text-slate-500">
                        {formatCurrency(item.cogs)}
                      </td>
                      <td
                        className={`p-3 text-left font-mono font-bold tabular-nums ${
                          item.profit >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(item.profit)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isReadingMode && (
        <OfficialSignoffFooter
          storeSettings={storeSettings}
          extraNote={`صافي الربح الحقيقي للفترة: ${formatCurrency(profitMetrics.realNetProfit)} (${profitMetrics.marginPercent}%)`}
        />
      )}
    </div>
  );
};
