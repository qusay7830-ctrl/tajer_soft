import React, { useState, useMemo } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Award,
  CheckCircle2,
  ArrowLeftRight,
  Truck,
  Calendar,
  X,
  AlertTriangle,
  Share2,
  Send,
  ClipboardList,
  Star,
  FileSignature,
  PackageCheck,
  TrendingDown,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode, SupplierQuote } from '../../types';
import { shareProfessionalDocument, buildWhatsappShareHref } from '../../utils/pdfShare';

type SupplySubTab = 'quotes' | 'po' | 'scorecard' | 'consignment_forecast';

export const SupplierQuotesScreen: React.FC = () => {
  const {
    supplierQuotes,
    addSupplierQuote,
    approveSupplierQuoteToPurchase,
    purchaseOrders,
    addPurchaseOrder,
    updatePurchaseOrderStatus,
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
    invoices,
    accounts,
    products,
    warehouses,
    currencies,
    getCurrencyRateInYER,
    convertToBaseYER,
    formatCurrency,
    storeSettings,
  } = useApp();

  const [subTab, setSubTab] = useState<SupplySubTab>('quotes');
  const [showAddForm, setShowAddForm] = useState(false);
  const [supplierName, setSupplierName] = useState(
    () => accounts.find((a) => a.type === 'supplier')?.name || ''
  );
  const [productId, setProductId] = useState(products[0]?.id || '');
  const [qty, setQty] = useState(20);
  const [unitPrice, setUnitPrice] = useState(products[0]?.costPrice || 0);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState(1);
  const [shippingCost, setShippingCost] = useState(0);
  const [deliveryDays, setDeliveryDays] = useState(3);
  const [validDays] = useState(10);
  const [notes, setNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);
  const [sortByCheapest, setSortByCheapest] = useState<boolean>(true);

  // #14: Official PO state
  const [poSupplier, setPoSupplier] = useState(() => accounts.find((a) => a.type === 'supplier')?.name || '');
  const [poWarehouseId, setPoWarehouseId] = useState(() => warehouses[0]?.id || '');
  const [poProductId, setPoProductId] = useState(() => products[0]?.id || '');
  const [poQty, setPoQty] = useState(10);
  const [poPrice, setPoPrice] = useState(() => products[0]?.costPrice || 0);
  const [poCurrency, setPoCurrency] = useState<CurrencyCode>('YER');
  const [poExpectedDate, setPoExpectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().split('T')[0];
  });
  const [poShipping, setPoShipping] = useState(0);
  const [poNotes, setPoNotes] = useState('');

  // #13: Supplier Scorecard state
  const [evalSupplier, setEvalSupplier] = useState(() => accounts.find((a) => a.type === 'supplier')?.name || '');
  const [onTimeScore, setOnTimeScore] = useState(5);
  const [qualityScore, setQualityScore] = useState(5);
  const [priceScore, setPriceScore] = useState(4);
  const [evalNote, setEvalNote] = useState('');

  // #20: Supplier Contract state
  const [cntSupplier, setCntSupplier] = useState(() => accounts.find((a) => a.type === 'supplier')?.name || '');
  const [cntStart, setCntStart] = useState(() => new Date().toISOString().split('T')[0]);
  const [cntEnd, setCntEnd] = useState(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().split('T')[0];
  });
  const [cntValue, setCntValue] = useState(0);
  const [cntTerms, setCntTerms] = useState('');
  const [cntAutoRenew, setCntAutoRenew] = useState(true);

  // #18: Consignment state
  const [conSupplier, setConSupplier] = useState(() => accounts.find((a) => a.type === 'supplier')?.name || '');
  const [conProductId, setConProductId] = useState(() => products[0]?.id || '');
  const [conQty, setConQty] = useState(10);
  const [conUnitCost, setConUnitCost] = useState(() => products[0]?.costPrice || 0);
  const [conNotes, setConNotes] = useState('');
  const [settleInputs, setSettleInputs] = useState<Record<string, number>>({});

  const suppliers = accounts.filter((a) => a.type === 'supplier');

  // Identify lowest YER landed cost among active pending/approved quotes
  const bestQuoteId = useMemo(() => {
    const active = supplierQuotes.filter((q) => q.status !== 'converted');
    if (active.length === 0) return null;
    let minId = active[0].id;
    let minVal = convertToBaseYER(active[0].totalAmount, active[0].currencyCode, active[0].exchangeRate);
    active.forEach((q) => {
      const valYER = convertToBaseYER(q.totalAmount, q.currencyCode, q.exchangeRate);
      if (valYER < minVal) {
        minVal = valYER;
        minId = q.id;
      }
    });
    return minId;
  }, [supplierQuotes, convertToBaseYER]);

  const sortedQuotes = useMemo(() => {
    if (!sortByCheapest) return supplierQuotes;
    return [...supplierQuotes].sort((a, b) => {
      const valA = convertToBaseYER(a.totalAmount, a.currencyCode, a.exchangeRate);
      const valB = convertToBaseYER(b.totalAmount, b.currencyCode, b.exchangeRate);
      return valA - valB;
    });
  }, [supplierQuotes, sortByCheapest, convertToBaseYER]);

  // #20: Expiring contracts alert (<= 30 days)
  const expiringContractsCount = useMemo(() => {
    const now = Date.now();
    return supplierContracts.filter((c) => {
      const diff = (new Date(c.endDate).getTime() - now) / (1000 * 60 * 60 * 24);
      return diff <= 30;
    }).length;
  }, [supplierContracts]);

  // #11: Days-to-Stockout velocity forecast
  const stockoutForecast = useMemo(() => {
    const cutoffMs = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const recentSales = invoices.filter(
      (i) => i.type === 'sale' && !i.isReturn && new Date(i.date).getTime() >= cutoffMs
    );
    const soldMap = new Map<string, number>();
    recentSales.forEach((inv) => {
      inv.items.forEach((it) => {
        const qtyBase = it.baseQuantity ?? it.quantity * (it.unitFactor || 1);
        soldMap.set(it.productId, (soldMap.get(it.productId) || 0) + qtyBase);
      });
    });

    return products
      .map((p) => {
        const sold30d = soldMap.get(p.id) || 0;
        const dailyRate = Math.round((sold30d / 30) * 100) / 100;
        const daysLeft = dailyRate > 0 ? Math.floor(p.quantity / dailyRate) : 999;
        const suggestedReorder = dailyRate > 0 ? Math.max(0, Math.ceil(dailyRate * 15 - p.quantity)) : 0;
        return {
          product: p,
          sold30d,
          dailyRate,
          daysLeft,
          suggestedReorder,
        };
      })
      .filter((r) => r.sold30d > 0 || r.product.quantity <= r.product.minAlertQuantity)
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [products, invoices]);

  const handleCurrencyChange = (code: CurrencyCode) => {
    setCurrencyCode(code);
    setExchangeRate(getCurrencyRateInYER(code));
  };

  const handleProductChange = (pid: string) => {
    setProductId(pid);
    const p = products.find((x) => x.id === pid);
    if (p) {
      const rate = getCurrencyRateInYER(currencyCode);
      setUnitPrice(Math.round((p.costPrice / (rate || 1)) * 100) / 100);
    }
  };

  const handleSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === productId);
    if (!supplierName.trim() || !prod || qty <= 0 || unitPrice <= 0) {
      setFormError('يرجى تحديد المورد والصنف والكمية وسعر العرض بشكل صحيح.');
      return;
    }
    setFormError(null);
    const currObj = currencies.find((c) => c.code === currencyCode);
    const sub = qty * unitPrice;
    const total = sub + (Number(shippingCost) || 0);
    const today = new Date();
    const valid = new Date(today);
    valid.setDate(valid.getDate() + validDays);

    addSupplierQuote({
      supplierName: supplierName.trim(),
      supplierPhone: suppliers.find((s) => s.name === supplierName.trim())?.phone,
      date: today.toISOString().split('T')[0],
      validUntil: valid.toISOString().split('T')[0],
      currencyCode,
      currencySymbol: currObj?.symbol || currencyCode,
      exchangeRate,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          unitFactor: 1,
          baseQuantity: qty,
          quantity: qty,
          unitPrice,
          costPrice: Math.round(unitPrice * exchangeRate),
          subtotal: sub,
        },
      ],
      subtotal: sub,
      shippingCost: Number(shippingCost) || 0,
      totalAmount: total,
      deliveryDays,
      notes: notes.trim() || undefined,
      status: 'pending',
    });

    setShowAddForm(false);
    setNotes('');
    setSuccessBanner('تم حفظ عرض سعر المورد وإضافته إلى جدول المقارنة بالريال اليمني.');
    setTimeout(() => setSuccessBanner(null), 3500);
  };

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === poProductId);
    if (!poSupplier.trim() || !prod || poQty <= 0) {
      setSuccessBanner('يرجى تحديد المورد والصنف والكمية لأمر الشراء.');
      return;
    }
    const currObj = currencies.find((c) => c.code === poCurrency);
    const rate = getCurrencyRateInYER(poCurrency);
    const wh = warehouses.find((w) => w.id === poWarehouseId);
    const sub = poQty * poPrice;
    const total = sub + (Number(poShipping) || 0);
    addPurchaseOrder({
      supplierName: poSupplier.trim(),
      supplierPhone: suppliers.find((s) => s.name === poSupplier.trim())?.phone,
      warehouseId: wh?.id,
      warehouseName: wh?.name,
      date: new Date().toISOString().split('T')[0],
      expectedDeliveryDate: poExpectedDate,
      currencyCode: poCurrency,
      currencySymbol: currObj?.symbol || poCurrency,
      exchangeRate: rate,
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          unitFactor: 1,
          baseQuantity: poQty,
          quantity: poQty,
          unitPrice: poPrice,
          costPrice: Math.round(poPrice * rate),
          subtotal: sub,
        },
      ],
      subtotal: sub,
      shippingCost: Number(poShipping) || 0,
      totalAmount: total,
      status: 'sent',
      notes: poNotes.trim() || undefined,
    });
    setPoNotes('');
    setSuccessBanner('تم إصدار أمر الشراء الرسمي بنجاح! يمكنك الآن إرساله للمورد أو تحويله لفاتورة شراء عند الوصول.');
    setTimeout(() => setSuccessBanner(null), 3500);
  };

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-12">
      {/* Header & Sub-Tabs */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-black text-slate-900 dark:text-white">
                سلاسل التوريد، عروض الأسعار وأوامر الشراء
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مقارنة العروض، إصدار أوامر الشراء، تقييم الموردين، عقود التوريد، بضاعة الأمانة وتوقعات النفاد
              </p>
            </div>
          </div>

          {subTab === 'quotes' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const res = await shareProfessionalDocument({
                    title: 'أرشيف ومقارنة عروض أسعار الموردين',
                    subtitle: `عدد العروض المقارنة: ${supplierQuotes.length}`,
                    storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                    storePhone: storeSettings.phone,
                    storeAddress: storeSettings.address,
                    summaryRows: [
                      { label: 'إجمالي طلبات وعروض الشراء', value: String(supplierQuotes.length) },
                      {
                        label: 'قيد المقارنة',
                        value: String(supplierQuotes.filter((q) => q.status !== 'converted').length),
                      },
                    ],
                    tableHeaders: ['رقم العرض', 'المورد', 'التاريخ', 'الصالح حتى', 'الإجمالي بالعملة', 'المكافئ باليمني', 'الحالة'],
                    tableRows: supplierQuotes.map((q) => [
                      q.quoteNumber,
                      q.supplierName,
                      q.date,
                      q.validUntil,
                      `${q.totalAmount.toLocaleString('en-US')} ${q.currencySymbol}`,
                      formatCurrency(convertToBaseYER(q.totalAmount, q.currencyCode, q.exchangeRate)),
                      q.status === 'converted' ? `تم التحويل (${q.convertedInvoiceNumber || ''})` : 'قيد المقارنة',
                    ]),
                    fileName: 'supplier-quotes-archive',
                  });
                  setSuccessBanner(res.message);
                  setTimeout(() => setSuccessBanner(null), 4000);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة الأرشيف (PDF)</span>
              </button>

              <button
                type="button"
                onClick={() => setSortByCheapest((prev) => !prev)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer ${
                  sortByCheapest
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300'
                    : 'bg-white border-slate-200 text-slate-700 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>{sortByCheapest ? 'الأقل سعراً أولاً' : 'الأحدث'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAddForm(!showAddForm)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>عرض سعر مورد جديد</span>
              </button>
            </div>
          )}
        </div>

        {/* Sub-tab switch */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-700/80 text-xs">
          <button
            type="button"
            onClick={() => setSubTab('quotes')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'quotes'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>عروض الأسعار ({supplierQuotes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('po')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'po'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <ClipboardList className="w-3.5 h-3.5" />
            <span>أوامر الشراء الرسمية ({purchaseOrders.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('scorecard')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'scorecard'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>
              تقييم الموردين والعقود
              {expiringContractsCount > 0 ? ` (${expiringContractsCount} تنبيه)` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setSubTab('consignment_forecast')}
            className={`px-3.5 py-2 rounded-xl font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
              subTab === 'consignment_forecast'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5" />
            <span>بضاعة الأمانة وتوقعات النفاد</span>
          </button>
        </div>
      </div>

      {successBanner && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{successBanner}</span>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 1: QUOTES                                                    */}
      {/* ================================================================ */}
      {subTab === 'quotes' && (
        <>
          {showAddForm && (
            <form
              onSubmit={handleSaveQuote}
              className="bg-white dark:bg-slate-800 rounded-2xl border border-blue-200 dark:border-blue-800 p-4 sm:p-5 space-y-4 shadow-sm"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-700 pb-2">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  إضافة عرض سعر مورد جديد للمقارنة
                </h3>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المورد *</label>
                  <input
                    type="text"
                    list="quote-suppliers"
                    value={supplierName}
                    onChange={(e) => setSupplierName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                    required
                  />
                  <datalist id="quote-suppliers">
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.name} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الصنف *</label>
                  <select
                    value={productId}
                    onChange={(e) => handleProductChange(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                  >
                    <option value="">-- اختر صنفاً --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.unit})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الكمية المطلوبة</label>
                  <input
                    type="number"
                    min={1}
                    value={qty}
                    onChange={(e) => setQty(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">العملة</label>
                  <select
                    value={currencyCode}
                    onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سعر الصرف (مقابل 1 يمني)
                  </label>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    value={exchangeRate}
                    onChange={(e) => setExchangeRate(Math.max(0.01, parseFloat(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سعر الوحدة المقدم ({currencyCode})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    تكلفة الشحن المقدرة ({currencyCode})
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={shippingCost}
                    onChange={(e) => setShippingCost(Math.max(0, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    مدة التوريد (أيام)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={deliveryDays}
                    onChange={(e) => setDeliveryDays(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ملاحظات العرض
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="شروط الدفع، جودة البضاعة..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
                <div className="text-xs font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                  الإجمالي المقوم باليمني:{' '}
                  <span className="text-blue-600 dark:text-blue-400">
                    {formatCurrency(convertToBaseYER(qty * unitPrice + shippingCost, currencyCode, exchangeRate))}
                  </span>
                </div>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl cursor-pointer"
                >
                  حفظ عرض السعر في الأرشيف
                </button>
              </div>
            </form>
          )}

          {supplierQuotes.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                لا توجد عروض أسعار مسجلة من الموردين بعد
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                سجل عروض الموردين لمقارنتها بالريال اليمني واعتماد أفضل عرض وتحويله مباشرة إلى فاتورة شراء.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {sortedQuotes.map((q: SupplierQuote) => {
                const totalInYER = convertToBaseYER(q.totalAmount, q.currencyCode, q.exchangeRate);
                const isBest = q.id === bestQuoteId && q.status !== 'converted';
                const mainItem = q.items[0];
                const unitCostYER =
                  mainItem && mainItem.quantity > 0 ? Math.round(totalInYER / mainItem.quantity) : 0;

                return (
                  <div
                    key={q.id}
                    className={`bg-white dark:bg-slate-800 rounded-2xl border p-4 flex flex-col justify-between space-y-3 shadow-xs ${
                      isBest
                        ? 'border-emerald-500 ring-1 ring-emerald-500/40'
                        : 'border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-mono text-[11px] font-bold text-slate-500">{q.quoteNumber}</div>
                          <h3 className="font-black text-sm text-slate-900 dark:text-white mt-0.5">
                            {q.supplierName}
                          </h3>
                        </div>

                        {isBest ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                            <Award className="w-3 h-3" />
                            أفضل عرض سعر
                          </span>
                        ) : q.status === 'converted' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300">
                            تم التحويل ({q.convertedInvoiceNumber})
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                            قيد المقارنة
                          </span>
                        )}
                      </div>

                      <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-750 border border-slate-100 dark:border-slate-700 text-xs space-y-1">
                        {q.items.map((it, i) => (
                          <div key={i} className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-800 dark:text-slate-200 truncate">
                              {it.productName} (×{it.quantity})
                            </span>
                            <span className="font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
                              {it.unitPrice.toLocaleString('en-US')} {q.currencySymbol}
                            </span>
                          </div>
                        ))}
                        {q.shippingCost > 0 && (
                          <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200 dark:border-slate-700">
                            <span className="flex items-center gap-1">
                              <Truck className="w-3 h-3" />
                              شحن وتوصيل:
                            </span>
                            <span className="font-mono tabular-nums">
                              {q.shippingCost.toLocaleString('en-US')} {q.currencySymbol}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">الإجمالي بعملة المورد:</span>
                          <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                            {q.totalAmount.toLocaleString('en-US')} {q.currencySymbol}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-slate-500">التكلفة المقومة باليمني:</span>
                          <span className="font-mono font-black text-blue-600 dark:text-blue-400 tabular-nums">
                            {formatCurrency(totalInYER)}
                          </span>
                        </div>
                        {unitCostYER > 0 && (
                          <div className="flex items-center justify-between text-[11px] text-slate-500">
                            <span>تكلفة الوحدة الواصلة:</span>
                            <span className="font-mono font-bold tabular-nums">{formatCurrency(unitCostYER)}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                        <span className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          صالح حتى: {q.validUntil}
                        </span>
                        <span>التوريد: {q.deliveryDays} أيام</span>
                      </div>

                      {q.notes && <p className="text-[11px] text-slate-500 line-clamp-2">{q.notes}</p>}
                    </div>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-700 space-y-2">
                      <button
                        type="button"
                        disabled={q.status === 'converted'}
                        onClick={() => approveSupplierQuoteToPurchase(q.id)}
                        className={`w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-colors ${
                          q.status === 'converted'
                            ? 'bg-slate-100 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                            : isBest
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                            : 'bg-blue-600 hover:bg-blue-700 text-white cursor-pointer'
                        }`}
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>
                          {q.status === 'converted'
                            ? 'تم التحويل لفاتورة مشتريات'
                            : 'اعتماد وتحويل لفاتورة شراء'}
                        </span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            const res = await shareProfessionalDocument({
                              title: `عرض سعر مورد رقم ${q.quoteNumber}`,
                              subtitle: `المورد: ${q.supplierName} · صالح حتى: ${q.validUntil}`,
                              storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                              storePhone: storeSettings.phone,
                              storeAddress: storeSettings.address,
                              dateLabel: q.date,
                              summaryRows: [
                                { label: 'الإجمالي بعملة المورد', value: `${q.totalAmount.toLocaleString('en-US')} ${q.currencySymbol}` },
                                { label: 'التكلفة المقومة باليمني', value: formatCurrency(totalInYER) },
                                { label: 'مدة التوريد', value: `${q.deliveryDays} أيام` },
                              ],
                              tableHeaders: ['الصنف', 'الكمية', 'سعر الوحدة', 'الإجمالي'],
                              tableRows: q.items.map((it) => [
                                it.productName,
                                String(it.quantity),
                                `${it.unitPrice.toLocaleString('en-US')} ${q.currencySymbol}`,
                                `${it.subtotal.toLocaleString('en-US')} ${q.currencySymbol}`,
                              ]),
                              footerNote: q.notes || 'طلب / عرض سعر مورد مسجل بنظام تاجر سوفت',
                              fileName: `supplier-quote-${q.quoteNumber}`,
                            });
                            setSuccessBanner(res.message);
                            setTimeout(() => setSuccessBanner(null), 4000);
                          }}
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold hover:bg-indigo-50 dark:hover:bg-indigo-950/30 cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>مشاركة PDF</span>
                        </button>

                        <a
                          href={buildWhatsappShareHref(
                            {
                              title: `طلب/عرض شراء ${q.quoteNumber}`,
                              subtitle: `المورد: ${q.supplierName}`,
                              storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                              dateLabel: q.date,
                              summaryRows: [
                                { label: 'الإجمالي', value: `${q.totalAmount.toLocaleString('en-US')} ${q.currencySymbol}` },
                                { label: 'المقوّم باليمني', value: formatCurrency(totalInYER) },
                                { label: 'صالح حتى', value: q.validUntil },
                              ],
                            },
                            q.supplierPhone
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>واتساب</span>
                        </a>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* ================================================================ */}
      {/* TAB 2: OFFICIAL PURCHASE ORDERS (#14)                            */}
      {/* ================================================================ */}
      {subTab === 'po' && (
        <div className="space-y-4">
          <form
            onSubmit={handleCreatePO}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-3 shadow-xs text-xs"
          >
            <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-blue-600" />
              <span>إصدار أمر شراء رسمي للمورد (Purchase Order #14)</span>
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div>
                <label className="block font-bold mb-1">المورد *</label>
                <input
                  type="text"
                  list="po-suppliers"
                  value={poSupplier}
                  onChange={(e) => setPoSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  required
                />
                <datalist id="po-suppliers">
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold mb-1">الصنف المطلوب *</label>
                <select
                  value={poProductId}
                  onChange={(e) => {
                    setPoProductId(e.target.value);
                    const p = products.find((x) => x.id === e.target.value);
                    if (p) setPoPrice(p.costPrice);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  <option value="">-- اختر صنفاً --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">الكمية</label>
                <input
                  type="number"
                  min={1}
                  value={poQty}
                  onChange={(e) => setPoQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">السعر التقديري ({poCurrency})</label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={poPrice}
                  onChange={(e) => setPoPrice(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">المستودع المستهدف</label>
                <select
                  value={poWarehouseId}
                  onChange={(e) => setPoWarehouseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">العملة</label>
                <select
                  value={poCurrency}
                  onChange={(e) => setPoCurrency(e.target.value as CurrencyCode)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">تاريخ التوريد المتوقع</label>
                <input
                  type="date"
                  value={poExpectedDate}
                  onChange={(e) => setPoExpectedDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">شحن وتخليص متوقع</label>
                <input
                  type="number"
                  min={0}
                  value={poShipping || ''}
                  onChange={(e) => setPoShipping(Math.max(0, parseFloat(e.target.value) || 0))}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
              <input
                type="text"
                value={poNotes}
                onChange={(e) => setPoNotes(e.target.value)}
                placeholder="ملاحظات وشروط التوريد..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer whitespace-nowrap"
              >
                + إصدار أمر الشراء (PO)
              </button>
            </div>
          </form>

          {purchaseOrders.length === 0 ? (
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center text-xs text-slate-500">
              لا توجد أوامر شراء صادرة حالياً — أصدر أول أمر شراء من النموذج أعلاه لإرساله للمورد ومتابعته.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {purchaseOrders.map((po) => (
                <div
                  key={po.id}
                  className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 space-y-3 text-xs shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{po.poNumber}</span>
                      <h3 className="font-black text-sm text-slate-900 dark:text-white">{po.supplierName}</h3>
                      <p className="text-[11px] text-slate-500">
                        المستودع: {po.warehouseName || 'الرئيسي'} · التسليم المتوقع: {po.expectedDeliveryDate || '—'}
                      </p>
                    </div>
                    <select
                      value={po.status}
                      disabled={po.status === 'converted'}
                      onChange={(e) => updatePurchaseOrderStatus(po.id, e.target.value as typeof po.status)}
                      className="px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold text-[11px]"
                    >
                      <option value="draft">مسودة</option>
                      <option value="sent">مرسل للمورد</option>
                      <option value="received">تم الاستلام</option>
                      <option value="converted">محوّل لفاتورة ({po.convertedInvoiceNumber || ''})</option>
                      <option value="cancelled">ملغى</option>
                    </select>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-750 space-y-1">
                    {po.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between font-semibold">
                        <span>
                          {it.productName} × {it.quantity} {it.unit}
                        </span>
                        <span className="font-mono tabular-nums">
                          {it.subtotal.toLocaleString('en-US')} {po.currencySymbol}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between font-black text-blue-700 dark:text-blue-300 pt-1 border-t border-slate-200 dark:border-slate-700">
                      <span>الإجمالي التقديري:</span>
                      <span className="font-mono tabular-nums">
                        {po.totalAmount.toLocaleString('en-US')} {po.currencySymbol}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={po.status === 'converted' || po.status === 'cancelled'}
                      onClick={() => convertPOToPurchaseInvoice(po.id)}
                      className={`flex-1 py-2 px-3 rounded-xl font-bold flex items-center justify-center gap-1.5 ${
                        po.status === 'converted' || po.status === 'cancelled'
                          ? 'bg-slate-100 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>{po.status === 'converted' ? 'تم التحويل' : 'تحويل لفاتورة شراء'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={async () => {
                        const res = await shareProfessionalDocument({
                          title: `أمر شراء رسمي ${po.poNumber}`,
                          subtitle: `المورد: ${po.supplierName} · الاستلام: ${po.expectedDeliveryDate || '—'}`,
                          storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                          storePhone: storeSettings.phone,
                          storeAddress: storeSettings.address,
                          dateLabel: po.date,
                          summaryRows: [
                            { label: 'الإجمالي المقدر', value: `${po.totalAmount.toLocaleString('en-US')} ${po.currencySymbol}` },
                            { label: 'المستودع', value: po.warehouseName || 'الرئيسي' },
                          ],
                          tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'سعر الوحدة', 'الإجمالي'],
                          tableRows: po.items.map((it) => [
                            it.productName,
                            it.unit || 'حبة',
                            String(it.quantity),
                            it.unitPrice.toLocaleString('en-US'),
                            it.subtotal.toLocaleString('en-US'),
                          ]),
                          footerNote: po.notes || 'أمر شراء رسمي صادر عن نظام تاجر سوفت',
                          fileName: `po-${po.poNumber}`,
                        });
                        setSuccessBanner(res.message);
                        setTimeout(() => setSuccessBanner(null), 3500);
                      }}
                      className="px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-50 cursor-pointer"
                    >
                      PDF
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 3: SUPPLIER SCORECARD & ANNUAL CONTRACTS (#13 & #20)         */}
      {/* ================================================================ */}
      {subTab === 'scorecard' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* #13: Supplier Scorecard */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4 text-xs">
            <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <Star className="w-4 h-4 text-amber-500" />
              <span>بطاقة تقييم أداء الموردين (#13)</span>
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <label className="block font-bold mb-1">اسم المورد *</label>
                <input
                  type="text"
                  list="eval-suppliers"
                  value={evalSupplier}
                  onChange={(e) => setEvalSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                />
                <datalist id="eval-suppliers">
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold mb-1">سرعة التوريد (1-5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={onTimeScore}
                  onChange={(e) => setOnTimeScore(Math.min(5, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">جودة البضاعة (1-5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={qualityScore}
                  onChange={(e) => setQualityScore(Math.min(5, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">عدالة الأسعار (1-5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={priceScore}
                  onChange={(e) => setPriceScore(Math.min(5, Math.max(1, parseInt(e.target.value) || 1)))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">ملاحظة</label>
                <input
                  type="text"
                  value={evalNote}
                  onChange={(e) => setEvalNote(e.target.value)}
                  placeholder="مثال: ملتزم بالمواعيد"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                if (!evalSupplier.trim()) return;
                addSupplierEvaluation({
                  supplierName: evalSupplier.trim(),
                  onTimeScore,
                  qualityScore,
                  priceScore,
                  note: evalNote.trim() || undefined,
                });
                setEvalNote('');
                setSuccessBanner(`تم حفظ تقييم المورد (${evalSupplier.trim()}).`);
                setTimeout(() => setSuccessBanner(null), 3000);
              }}
              className="w-full py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
            >
              اعتماد وإضافة التقييم
            </button>

            <div className="space-y-2 max-h-72 overflow-y-auto pt-2 border-t border-slate-100 dark:border-slate-700">
              {supplierEvaluations.length === 0 ? (
                <p className="text-center text-slate-400 py-4">لا توجد تقييمات موردين مسجلة بعد.</p>
              ) : (
                supplierEvaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="font-black text-slate-900 dark:text-white">{ev.supplierName}</div>
                      <div className="text-[11px] text-slate-500">
                        {ev.evaluatedAt} · توصيل: {ev.onTimeScore}/5 · جودة: {ev.qualityScore}/5 · سعر: {ev.priceScore}/5
                      </div>
                      {ev.note && <div className="text-[11px] text-slate-600 dark:text-slate-400">{ev.note}</div>}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-mono font-black tabular-nums">
                        {ev.overallScore} / 5
                      </span>
                      <button
                        type="button"
                        onClick={() => deleteSupplierEvaluation(ev.id)}
                        className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* #20: Supplier Annual Contracts */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4 text-xs">
            <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-indigo-600" />
              <span>عقود التوريد السنوية والتنبيه المبكر (#20)</span>
            </h2>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="col-span-2">
                <label className="block font-bold mb-1">اسم المورد *</label>
                <input
                  type="text"
                  list="cnt-suppliers"
                  value={cntSupplier}
                  onChange={(e) => setCntSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                />
                <datalist id="cnt-suppliers">
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold mb-1">تاريخ البداية</label>
                <input
                  type="date"
                  value={cntStart}
                  onChange={(e) => setCntStart(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">تاريخ الانتهاء</label>
                <input
                  type="date"
                  value={cntEnd}
                  onChange={(e) => setCntEnd(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">قيمة العقد السنوية (ر.ي)</label>
                <input
                  type="number"
                  min={0}
                  value={cntValue || ''}
                  onChange={(e) => setCntValue(Math.max(0, parseFloat(e.target.value) || 0))}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">ملخص الشروط</label>
                <input
                  type="text"
                  value={cntTerms}
                  onChange={(e) => setCntTerms(e.target.value)}
                  placeholder="توريد شهري ثابت، خصم سنوي..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={cntAutoRenew}
                onChange={(e) => setCntAutoRenew(e.target.checked)}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>تجديد سنوي تلقائي مع تنبيه قبل الانتهاء بـ 30 يوماً</span>
            </label>

            <button
              type="button"
              onClick={() => {
                if (!cntSupplier.trim()) return;
                addSupplierContract({
                  supplierName: cntSupplier.trim(),
                  startDate: cntStart,
                  endDate: cntEnd,
                  valueYER: cntValue,
                  autoRenew: cntAutoRenew,
                  termsSummary: cntTerms.trim() || undefined,
                });
                setCntTerms('');
                setSuccessBanner(`تم تسجيل عقد التوريد مع (${cntSupplier.trim()}).`);
                setTimeout(() => setSuccessBanner(null), 3000);
              }}
              className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              تسجيل عقد التوريد
            </button>

            <div className="space-y-2 max-h-72 overflow-y-auto pt-2 border-t border-slate-100 dark:border-slate-700">
              {supplierContracts.length === 0 ? (
                <p className="text-center text-slate-400 py-4">لا توجد عقود توريد مسجلة حالياً.</p>
              ) : (
                supplierContracts.map((c) => {
                  const daysLeft = Math.ceil((new Date(c.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
                  const isSoon = daysLeft <= 30;
                  return (
                    <div
                      key={c.id}
                      className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                        isSoon
                          ? 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                          : 'bg-slate-50 dark:bg-slate-900/60 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="font-black text-slate-900 dark:text-white">
                          {c.contractNumber} · {c.supplierName}
                        </div>
                        <div className="text-[11px] text-slate-500 tabular-nums">
                          {c.startDate} ← {c.endDate} ({daysLeft <= 0 ? 'منتهي!' : `متبقي ${daysLeft} يوم`}) ·{' '}
                          {formatCurrency(c.valueYER)}
                        </div>
                        {c.termsSummary && <div className="text-[11px] text-slate-600 dark:text-slate-400">{c.termsSummary}</div>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => renewSupplierContract(c.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] cursor-pointer"
                        >
                          <RefreshCw className="w-3 h-3" />
                          <span>تجديد سنة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSupplierContract(c.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================ */}
      {/* TAB 4: CONSIGNMENT & STOCKOUT VELOCITY FORECAST (#18 & #11)      */}
      {/* ================================================================ */}
      {subTab === 'consignment_forecast' && (
        <div className="space-y-4">
          {/* #18: Consignment Stock */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-4 text-xs">
            <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-emerald-600" />
              <span>نظام بضاعة الأمانة / التصريف (يُحتسب للمورد ما يباع فقط #18)</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              <div>
                <label className="block font-bold mb-1">المورد المودِع *</label>
                <input
                  type="text"
                  list="con-suppliers"
                  value={conSupplier}
                  onChange={(e) => setConSupplier(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                />
                <datalist id="con-suppliers">
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-bold mb-1">الصنف *</label>
                <select
                  value={conProductId}
                  onChange={(e) => {
                    setConProductId(e.target.value);
                    const p = products.find((x) => x.id === e.target.value);
                    if (p) setConUnitCost(p.costPrice);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-semibold"
                >
                  <option value="">-- اختر صنفاً --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold mb-1">الكمية المستلمة</label>
                <input
                  type="number"
                  min={1}
                  value={conQty}
                  onChange={(e) => setConQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold mb-1">التكلفة المتفق عليها (ر.ي)</label>
                <input
                  type="number"
                  min={0}
                  value={conUnitCost}
                  onChange={(e) => setConUnitCost(Math.max(0, parseFloat(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => {
                    const prod = products.find((p) => p.id === conProductId);
                    if (!conSupplier.trim() || !prod || conQty <= 0) return;
                    addConsignmentRecord({
                      supplierName: conSupplier.trim(),
                      productId: prod.id,
                      productName: prod.name,
                      qtyReceived: conQty,
                      agreedUnitCost: conUnitCost,
                      currencyCode: 'YER',
                      receivedDate: new Date().toISOString().split('T')[0],
                      notes: conNotes.trim() || undefined,
                    });
                    setConNotes('');
                    setSuccessBanner(`تمت إضافة ${conQty} من (${prod.name}) كـ بضاعة أمانة وزيدت بالمخزن.`);
                    setTimeout(() => setSuccessBanner(null), 3500);
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                >
                  + تسجيل استلام أمانة
                </button>
              </div>
            </div>

            {consignmentRecords.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-750 font-bold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="p-2.5">المرجع</th>
                      <th className="p-2.5">المورد</th>
                      <th className="p-2.5">الصنف</th>
                      <th className="p-2.5 text-center">المستلم</th>
                      <th className="p-2.5 text-center">المباع تلقائياً</th>
                      <th className="p-2.5 text-center">المستحق للمورد</th>
                      <th className="p-2.5 text-center">المصفى</th>
                      <th className="p-2.5 text-center">تصفية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {consignmentRecords.map((con) => {
                      const dueTotal = con.qtySold * con.agreedUnitCost;
                      const rem = Math.max(0, dueTotal - con.settledAmount);
                      const payVal = settleInputs[con.id] ?? rem;
                      return (
                        <tr key={con.id}>
                          <td className="p-2.5 font-mono font-bold">{con.consignmentNumber}</td>
                          <td className="p-2.5 font-bold">{con.supplierName}</td>
                          <td className="p-2.5">{con.productName}</td>
                          <td className="p-2.5 text-center font-mono tabular-nums">{con.qtyReceived}</td>
                          <td className="p-2.5 text-center font-mono font-bold text-emerald-600 tabular-nums">
                            {con.qtySold}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold text-rose-600 tabular-nums">
                            {formatCurrency(rem)}
                          </td>
                          <td className="p-2.5 text-center font-mono tabular-nums">
                            {formatCurrency(con.settledAmount)}
                          </td>
                          <td className="p-2.5 text-center">
                            <div className="flex items-center justify-center gap-1">
                              {rem > 0 && (
                                <>
                                  <input
                                    type="number"
                                    min={1}
                                    value={payVal || ''}
                                    onChange={(e) =>
                                      setSettleInputs((prev) => ({
                                        ...prev,
                                        [con.id]: parseFloat(e.target.value) || 0,
                                      }))
                                    }
                                    className="w-20 px-1.5 py-1 rounded border border-slate-300 dark:border-slate-700 text-center font-mono tabular-nums"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = settleConsignmentAmount(con.id, payVal);
                                      setSuccessBanner(res.message);
                                      setTimeout(() => setSuccessBanner(null), 3500);
                                    }}
                                    className="px-2 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                                  >
                                    سداد
                                  </button>
                                </>
                              )}
                              <button
                                type="button"
                                onClick={() => deleteConsignmentRecord(con.id)}
                                className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* #11: Days-to-Stockout Velocity Forecast */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 sm:p-5 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-rose-600" />
                <span>مؤشر توقع نفاد المخزون حسب سرعة البيع (آخر 30 يوماً #11)</span>
              </h2>
              <span className="text-[11px] text-slate-500">
                يحسب معدل السحب اليومي ويقترح كمية إعادة الطلب لـ 15 يوماً قادماً
              </span>
            </div>

            {stockoutForecast.length === 0 ? (
              <p className="text-center text-slate-500 py-6">
                لا توجد بيانات بيع خلال الـ 30 يوماً الماضية أو نواقص لحساب سرعة السحب بعد.
              </p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-750 font-bold text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="p-2.5">الصنف</th>
                      <th className="p-2.5 text-center">الرصيد الحالي</th>
                      <th className="p-2.5 text-center">مبيعات 30 يوم</th>
                      <th className="p-2.5 text-center">متوسط البيع اليومي</th>
                      <th className="p-2.5 text-center">الأيام المتبقية للنفاد</th>
                      <th className="p-2.5 text-center">الطلب المقترح</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {stockoutForecast.slice(0, 20).map((row) => (
                      <tr key={row.product.id}>
                        <td className="p-2.5 font-bold">{row.product.name}</td>
                        <td className="p-2.5 text-center font-mono tabular-nums">
                          {row.product.quantity} {row.product.unit}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums">{row.sold30d}</td>
                        <td className="p-2.5 text-center font-mono tabular-nums">{row.dailyRate} / يوم</td>
                        <td className="p-2.5 text-center">
                          <span
                            className={`px-2 py-0.5 rounded-full font-mono font-bold tabular-nums text-[11px] ${
                              row.daysLeft <= 7
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : row.daysLeft <= 21
                                ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {row.daysLeft >= 999 ? 'بطيء الحركة' : `${row.daysLeft} يوم`}
                          </span>
                        </td>
                        <td className="p-2.5 text-center font-mono font-bold text-blue-600 tabular-nums">
                          {row.suggestedReorder > 0 ? `+${row.suggestedReorder} ${row.product.unit}` : 'كافٍ'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
