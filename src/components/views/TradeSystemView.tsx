import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgePercent,
  Truck,
  Gift,
  Repeat,
  Scale,
  Plus,
  Trash2,
  Download,
  FileDown,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  PauseCircle,
  PlayCircle,
  Lock,
  Unlock,
  ShoppingCart,
  Receipt,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CurrencyCode,
  SeasonalPromotion,
  TradeFeatureTabId,
  WholesaleDistributionOrder,
  WholesaleOrderItem,
} from '../../types';
import { downloadElementAsPdf, downloadElementAsPng } from '../../utils/invoiceExport';

export const TradeSystemView: React.FC = () => {
  const {
    tradeInitialTool,
    setTradeInitialTool,
    storeSettings,
    currencies,
    selectedCurrency,
    products,
    accounts,
    warehouses,
    cashDrawers,
    invoices,
    formatCurrency,
    getCurrencyRateInYER,
    openModal,

    // 1. Seasonal Promotions
    seasonalPromotions,
    addSeasonalPromotion,
    toggleSeasonalPromotion,
    deleteSeasonalPromotion,
    applyPromotionQuickSale,

    // 2. Wholesale Dispatch Orders
    wholesaleOrders,
    addWholesaleOrder,
    updateWholesaleOrderStatus,
    deleteWholesaleOrder,
    convertWholesaleOrderToInvoice,

    // 3. Gift Cards
    giftCards,
    issueGiftCard,
    redeemGiftCard,
    toggleGiftCardFreeze,
    deleteGiftCard,

    // 4. Recurring Contracts
    recurringContracts,
    addRecurringContract,
    toggleRecurringContractStatus,
    deleteRecurringContract,
    executeRecurringContractNow,

    // 5. Supplier Comparison
    supplierPriceEntries,
    addSupplierPriceEntry,
    deleteSupplierPriceEntry,
    quickPurchaseFromSupplier,
  } = useApp();

  const [activeTool, setActiveTool] = useState<TradeFeatureTabId>('promotions');
  const [statusBanner, setStatusBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const exportSheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (tradeInitialTool) {
      setActiveTool(tradeInitialTool);
      setTradeInitialTool(null);
    }
  }, [tradeInitialTool, setTradeInitialTool]);

  const notify = (type: 'ok' | 'err', text: string) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 5000);
  };

  const today = new Date().toISOString().split('T')[0];
  const nextMonth = new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0];

  // =========================================================================
  // 1. PROMOTIONS STATE
  // =========================================================================
  const [promoForm, setPromoForm] = useState<{
    name: string;
    promoType: SeasonalPromotion['promoType'];
    productId: string;
    minQty: string;
    discountValue: string;
    startDate: string;
    endDate: string;
    notes: string;
  }>({
    name: '',
    promoType: 'percentage',
    productId: '',
    minQty: '1',
    discountValue: '10',
    startDate: today,
    endDate: nextMonth,
    notes: '',
  });
  const [promoSaleModal, setPromoSaleModal] = useState<{
    promoId: string;
    productId: string;
    customerName: string;
    quantity: string;
    currencyCode: CurrencyCode;
    paymentMethod: 'cash' | 'credit';
  } | null>(null);

  // =========================================================================
  // 2. WHOLESALE DISPATCH STATE
  // =========================================================================
  const [whsForm, setWhsForm] = useState<{
    customerName: string;
    customerPhone: string;
    routeArea: string;
    repName: string;
    vehicleInfo: string;
    currencyCode: CurrencyCode;
    paymentMethod: 'cash' | 'credit';
    warehouseId: string;
    notes: string;
  }>({
    customerName: '',
    customerPhone: '',
    routeArea: '',
    repName: '',
    vehicleInfo: '',
    currencyCode: selectedCurrency,
    paymentMethod: 'credit',
    warehouseId: warehouses[0]?.id || '',
    notes: '',
  });
  const [whsItemPick, setWhsItemPick] = useState<{ productId: string; qty: string }>({
    productId: '',
    qty: '1',
  });
  const [whsDraftItems, setWhsDraftItems] = useState<WholesaleOrderItem[]>([]);

  // =========================================================================
  // 3. GIFT CARDS STATE
  // =========================================================================
  const [gcForm, setGcForm] = useState<{
    holderName: string;
    holderPhone: string;
    amount: string;
    currencyCode: CurrencyCode;
    expiryDate: string;
    createReceiptVoucher: boolean;
    drawerName: string;
  }>({
    holderName: '',
    holderPhone: '',
    amount: '',
    currencyCode: selectedCurrency,
    expiryDate: new Date(Date.now() + 180 * 86400000).toISOString().split('T')[0],
    createReceiptVoucher: true,
    drawerName: cashDrawers[0]?.name || 'الصندوق الرئيسي',
  });
  const [redeemInputs, setRedeemInputs] = useState<Record<string, { amount: string; note: string }>>({});
  const [expandedCardTx, setExpandedCardTx] = useState<Record<string, boolean>>({});
  const [selectedExportCardId, setSelectedExportCardId] = useState<string>('');

  // =========================================================================
  // 4. RECURRING INVOICES STATE
  // =========================================================================
  const [recForm, setRecForm] = useState<{
    title: string;
    invoiceType: 'sale' | 'purchase';
    partyName: string;
    paymentMethod: 'cash' | 'credit';
    creditTermsDays: string;
    intervalDays: string;
    nextBillingDate: string;
    currencyCode: CurrencyCode;
    notes: string;
  }>({
    title: '',
    invoiceType: 'sale',
    partyName: '',
    paymentMethod: 'credit',
    creditTermsDays: '15',
    intervalDays: '30',
    nextBillingDate: today,
    currencyCode: selectedCurrency,
    notes: '',
  });
  const [recItemPick, setRecItemPick] = useState<{ productId: string; qty: string }>({
    productId: '',
    qty: '1',
  });
  const [recDraftItems, setRecDraftItems] = useState<WholesaleOrderItem[]>([]);

  // =========================================================================
  // 5. SUPPLIER COMPARISON STATE
  // =========================================================================
  const [supForm, setSupForm] = useState<{
    productId: string;
    supplierName: string;
    unitPrice: string;
    currencyCode: CurrencyCode;
    leadTimeDays: string;
    minOrderQty: string;
    notes: string;
  }>({
    productId: '',
    supplierName: '',
    unitPrice: '',
    currencyCode: selectedCurrency,
    leadTimeDays: '2',
    minOrderQty: '1',
    notes: '',
  });
  const [supFilterProductId, setSupFilterProductId] = useState<string>('all');
  const [quickBuyQty, setQuickBuyQty] = useState<Record<string, string>>({});

  // =========================================================================
  // COMPUTED HELPERS
  // =========================================================================
  const promoCostWarning = useMemo(() => {
    if (!promoForm.productId) return null;
    const prod = products.find((p) => p.id === promoForm.productId);
    if (!prod) return null;
    const discVal = Number(promoForm.discountValue) || 0;
    const effectivePriceYER =
      promoForm.promoType === 'fixed_amount'
        ? Math.max(0, prod.salePrice - discVal)
        : Math.max(0, prod.salePrice * (1 - discVal / 100));
    if (effectivePriceYER < prod.costPrice) {
      return `تنبيه: السعر بعد الخصم (${formatCurrency(effectivePriceYER)}) أقل من التكلفة المسجلة (${formatCurrency(prod.costPrice)}).`;
    }
    return null;
  }, [promoForm, products, formatCurrency]);

  const historicalPurchases = useMemo(() => {
    const rows: {
      productId: string;
      productName: string;
      supplierName: string;
      unitPriceYER: number;
      currencyCode: CurrencyCode;
      date: string;
      invoiceNumber: string;
    }[] = [];
    invoices
      .filter((inv) => inv.type === 'purchase' && !inv.isReturn)
      .forEach((inv) => {
        const rate = inv.exchangeRate || getCurrencyRateInYER(inv.currencyCode || 'YER');
        inv.items.forEach((it) => {
          rows.push({
            productId: it.productId,
            productName: it.productName,
            supplierName: inv.partyName,
            unitPriceYER: Math.round(it.unitPrice * rate * 100) / 100,
            currencyCode: (inv.currencyCode || 'YER') as CurrencyCode,
            date: inv.date,
            invoiceNumber: inv.invoiceNumber,
          });
        });
      });
    return rows;
  }, [invoices, getCurrencyRateInYER]);

  const lowestCostByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    supplierPriceEntries.forEach((entry) => {
      if (map[entry.productId] === undefined || entry.unitPriceYER < map[entry.productId]) {
        map[entry.productId] = entry.unitPriceYER;
      }
    });
    return map;
  }, [supplierPriceEntries]);

  const navItems: {
    id: TradeFeatureTabId;
    title: string;
    subtitle: string;
    count: number;
    icon: React.ElementType;
  }[] = [
    {
      id: 'promotions',
      title: 'العروض الموسمية والخصومات',
      subtitle: 'خصم كمي وحماية الربحية',
      count: seasonalPromotions.length,
      icon: BadgePercent,
    },
    {
      id: 'wholesale_orders',
      title: 'طلبات الجملة والتوزيع',
      subtitle: 'تجهيز خطوط السير والمندوبين',
      count: wholesaleOrders.length,
      icon: Truck,
    },
    {
      id: 'gift_cards',
      title: 'بطاقات الهدايا والولاء',
      subtitle: 'أرصدة مسبقة الدفع وخصم فوري',
      count: giftCards.length,
      icon: Gift,
    },
    {
      id: 'recurring_invoices',
      title: 'الفواتير الدورية والعقود',
      subtitle: 'جدولة وتوليد بضغطة واحدة',
      count: recurringContracts.length,
      icon: Repeat,
    },
    {
      id: 'supplier_compare',
      title: 'مقارنة أسعار الموردين',
      subtitle: 'تاريخ التكلفة والتوريد السريع',
      count: supplierPriceEntries.length,
      icon: Scale,
    },
  ];

  const handleExportPng = async (name: string) => {
    if (!exportSheetRef.current) return;
    await downloadElementAsPng(exportSheetRef.current, `${name}.png`);
    notify('ok', 'تم تصدير المستند بصيغة صورة PNG عالية الدقة.');
  };

  const handleExportPdf = async (name: string) => {
    if (!exportSheetRef.current) return;
    await downloadElementAsPdf(exportSheetRef.current, `${name}.pdf`);
    notify('ok', 'تم تصدير المستند بصيغة PDF بنجاح.');
  };

  // Handlers
  const handleCreatePromo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!promoForm.name.trim()) {
      notify('err', 'يرجى كتابة اسم العرض التجاري.');
      return;
    }
    const prod = products.find((p) => p.id === promoForm.productId);
    addSeasonalPromotion({
      name: promoForm.name.trim(),
      promoType: promoForm.promoType,
      productId: prod?.id,
      productName: prod?.name || 'كافة الأصناف',
      minQty: Math.max(1, Number(promoForm.minQty) || 1),
      discountValue: Math.max(0, Number(promoForm.discountValue) || 0),
      startDate: promoForm.startDate,
      endDate: promoForm.endDate,
      isActive: true,
      notes: promoForm.notes.trim() || undefined,
    });
    setPromoForm({
      name: '',
      promoType: 'percentage',
      productId: '',
      minQty: '1',
      discountValue: '10',
      startDate: today,
      endDate: nextMonth,
      notes: '',
    });
    notify('ok', 'تمت إضافة العرض الموسمي بنجاح.');
  };

  const addDraftItem = (
    pick: { productId: string; qty: string },
    setList: React.Dispatch<React.SetStateAction<WholesaleOrderItem[]>>,
    setPick: React.Dispatch<React.SetStateAction<{ productId: string; qty: string }>>
  ) => {
    const prod = products.find((p) => p.id === pick.productId);
    const qty = Math.max(1, Number(pick.qty) || 1);
    if (!prod) return;
    setList((prev) => {
      const existing = prev.find((i) => i.productId === prod.id);
      if (existing) {
        return prev.map((i) => (i.productId === prod.id ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          quantity: qty,
          unitPriceYER: prod.salePrice,
          costPriceYER: prod.costPrice,
        },
      ];
    });
    setPick({ productId: '', qty: '1' });
  };

  const handleCreateWholesaleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!whsForm.customerName.trim() || !whsForm.routeArea.trim() || !whsForm.repName.trim()) {
      notify('err', 'يرجى تعبئة اسم العميل، خط السير، واسم المندوب.');
      return;
    }
    if (whsDraftItems.length === 0) {
      notify('err', 'يرجى إضافة صنف واحد على الأقل إلى طلب التوزيع.');
      return;
    }
    const totalYER = whsDraftItems.reduce((s, i) => s + i.unitPriceYER * i.quantity, 0);
    addWholesaleOrder({
      date: today,
      customerName: whsForm.customerName.trim(),
      customerPhone: whsForm.customerPhone.trim() || undefined,
      routeArea: whsForm.routeArea.trim(),
      repName: whsForm.repName.trim(),
      vehicleInfo: whsForm.vehicleInfo.trim() || undefined,
      currencyCode: whsForm.currencyCode,
      paymentMethod: whsForm.paymentMethod,
      warehouseId: whsForm.warehouseId || warehouses[0]?.id,
      items: whsDraftItems,
      totalYER,
      status: 'draft',
      notes: whsForm.notes.trim() || undefined,
    });
    setWhsForm({
      customerName: '',
      customerPhone: '',
      routeArea: '',
      repName: '',
      vehicleInfo: '',
      currencyCode: selectedCurrency,
      paymentMethod: 'credit',
      warehouseId: warehouses[0]?.id || '',
      notes: '',
    });
    setWhsDraftItems([]);
    notify('ok', 'تم تسجيل طلب الجملة والتوزيع بنجاح.');
  };

  const handleCreateGiftCard = (e: React.FormEvent) => {
    e.preventDefault();
    const rawAmount = Math.max(0, Number(gcForm.amount) || 0);
    const rate = getCurrencyRateInYER(gcForm.currencyCode);
    const amountYER = Math.round(rawAmount * rate * 100) / 100;
    const res = issueGiftCard({
      holderName: gcForm.holderName,
      holderPhone: gcForm.holderPhone,
      initialAmountYER: amountYER,
      currencyCode: gcForm.currencyCode,
      expiryDate: gcForm.expiryDate,
      createReceiptVoucher: gcForm.createReceiptVoucher,
      drawerName: gcForm.drawerName,
    });
    if (!res.ok) {
      notify('err', res.message);
      return;
    }
    if (res.card) {
      setSelectedExportCardId(res.card.id);
    }
    setGcForm({
      ...gcForm,
      holderName: '',
      holderPhone: '',
      amount: '',
    });
    notify('ok', res.message);
  };

  const handleCreateRecurring = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recForm.title.trim() || !recForm.partyName.trim() || recDraftItems.length === 0) {
      notify('err', 'يرجى إدخال عنوان العقد واسم الطرف وصنف واحد على الأقل.');
      return;
    }
    const totalYER = recDraftItems.reduce((s, i) => s + i.unitPriceYER * i.quantity, 0);
    addRecurringContract({
      title: recForm.title.trim(),
      invoiceType: recForm.invoiceType,
      partyName: recForm.partyName.trim(),
      paymentMethod: recForm.paymentMethod,
      creditTermsDays: Math.max(0, Number(recForm.creditTermsDays) || 0),
      intervalDays: Math.max(1, Number(recForm.intervalDays) || 30),
      nextBillingDate: recForm.nextBillingDate || today,
      currencyCode: recForm.currencyCode,
      items: recDraftItems,
      totalYER,
      status: 'active',
      notes: recForm.notes.trim() || undefined,
    });
    setRecForm({
      ...recForm,
      title: '',
      partyName: '',
      notes: '',
    });
    setRecDraftItems([]);
    notify('ok', 'تم إنشاء عقد الفاتورة الدورية بنجاح.');
  };

  const handleAddSupplierPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const prod = products.find((p) => p.id === supForm.productId);
    const unitPrice = Math.max(0, Number(supForm.unitPrice) || 0);
    if (!prod || !supForm.supplierName.trim() || unitPrice <= 0) {
      notify('err', 'يرجى اختيار الصنف، اسم المورد، وسعر التوريد الصحيح.');
      return;
    }
    const rate = getCurrencyRateInYER(supForm.currencyCode);
    addSupplierPriceEntry({
      productId: prod.id,
      productName: prod.name,
      supplierName: supForm.supplierName.trim(),
      unitPrice,
      currencyCode: supForm.currencyCode,
      unitPriceYER: Math.round(unitPrice * rate * 100) / 100,
      leadTimeDays: Math.max(0, Number(supForm.leadTimeDays) || 0),
      minOrderQty: Math.max(1, Number(supForm.minOrderQty) || 1),
      quotedDate: today,
      notes: supForm.notes.trim() || undefined,
    });
    setSupForm({
      ...supForm,
      supplierName: '',
      unitPrice: '',
      notes: '',
    });
    notify('ok', 'تمت إضافة تسعيرة المورد للمقارنة بنجاح.');
  };

  const filteredSupplierEntries =
    supFilterProductId === 'all'
      ? supplierPriceEntries
      : supplierPriceEntries.filter((e) => e.productId === supFilterProductId);

  const activeExportGiftCard =
    giftCards.find((g) => g.id === selectedExportCardId) || giftCards[0] || null;

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              مركز التجارة المتقدم — 5 منظومات تجارية مترابطة
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              العروض الموسمية · طلبات الجملة والتوزيع · بطاقات الهدايا · الفواتير الدورية · مقارنة الموردين
            </p>
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          {storeSettings.storeName || 'تاجر سوفت'} · عملة العرض: {selectedCurrency}
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            statusBanner.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {statusBanner.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      {/* Desktop Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4 items-start">
        {/* Left/Right Navigation Column */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-2 flex lg:flex-col gap-1 overflow-x-auto">
          {navItems.map((nav) => {
            const Icon = nav.icon;
            const isActive = activeTool === nav.id;
            return (
              <button
                key={nav.id}
                type="button"
                onClick={() => setActiveTool(nav.id)}
                className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-right transition-colors cursor-pointer shrink-0 lg:shrink lg:w-full ${
                  isActive
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-teal-600 dark:text-teal-400'
                    }`}
                  />
                  <span className="min-w-0">
                    <span className="block text-xs font-bold whitespace-nowrap">{nav.title}</span>
                    <span
                      className={`hidden lg:block text-[10px] truncate ${
                        isActive ? 'text-teal-100' : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {nav.subtitle}
                    </span>
                  </span>
                </span>
                <span
                  className={`text-[11px] font-mono tabular-nums ${
                    isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'
                  }`}
                >
                  {nav.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Main Active Tool Workspace */}
        <div className="space-y-4 min-w-0">
          {/* ================================================================= */}
          {/* 1. SEASONAL PROMOTIONS                                            */}
          {/* ================================================================= */}
          {activeTool === 'promotions' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreatePromo}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    إضافة عرض موسمي أو خصم متدرج بالكمية
                  </h2>
                  <span className="text-[11px] text-slate-400">مربوط بالمخزون وفاتورة البيع الفورية</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم العرض *
                    </label>
                    <input
                      type="text"
                      value={promoForm.name}
                      onChange={(e) => setPromoForm({ ...promoForm, name: e.target.value })}
                      placeholder="مثال: تخفيضات نهاية الشهر"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      نوع الخصم
                    </label>
                    <select
                      value={promoForm.promoType}
                      onChange={(e) =>
                        setPromoForm({
                          ...promoForm,
                          promoType: e.target.value as SeasonalPromotion['promoType'],
                        })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="percentage">نسبة مئوية (%)</option>
                      <option value="fixed_amount">مبلغ خصم ثابت (بالريال اليمني)</option>
                      <option value="quantity_tier">خصم كمي (% عند بلوغ الحد الأدنى)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      الصنف المستهدف
                    </label>
                    <select
                      value={promoForm.productId}
                      onChange={(e) => setPromoForm({ ...promoForm, productId: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="">كافة الأصناف (اختر عند الفوترة)</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatCurrency(p.salePrice)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        الحد الأدنى للكمية
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={promoForm.minQty}
                        onChange={(e) => setPromoForm({ ...promoForm, minQty: e.target.value })}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        {promoForm.promoType === 'fixed_amount' ? 'قيمة الخصم (ر.ي)' : 'نسبة الخصم %'}
                      </label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={promoForm.discountValue}
                        onChange={(e) => setPromoForm({ ...promoForm, discountValue: e.target.value })}
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      تاريخ البدء
                    </label>
                    <input
                      type="date"
                      value={promoForm.startDate}
                      onChange={(e) => setPromoForm({ ...promoForm, startDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      تاريخ الانتهاء
                    </label>
                    <input
                      type="date"
                      value={promoForm.endDate}
                      onChange={(e) => setPromoForm({ ...promoForm, endDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>اعتماد وإضافة العرض</span>
                    </button>
                  </div>
                </div>

                {promoCostWarning && (
                  <div className="px-3 py-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{promoCostWarning}</span>
                  </div>
                )}
              </form>

              {/* Promotions List & Quick Sale Modal Strip */}
              {promoSaleModal && (
                <div className="bg-white dark:bg-slate-900 border border-teal-500 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-black text-teal-700 dark:text-teal-300">
                      إصدار فاتورة بيع فورية بالعرض المختار
                    </h3>
                    <button
                      type="button"
                      onClick={() => setPromoSaleModal(null)}
                      className="text-xs text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                    <select
                      value={promoSaleModal.productId}
                      onChange={(e) =>
                        setPromoSaleModal({ ...promoSaleModal, productId: e.target.value })
                      }
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="">اختر الصنف</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.quantity} {p.unit})
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={promoSaleModal.customerName}
                      onChange={(e) =>
                        setPromoSaleModal({ ...promoSaleModal, customerName: e.target.value })
                      }
                      placeholder="اسم العميل (اختياري)"
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                    <input
                      type="number"
                      min={1}
                      value={promoSaleModal.quantity}
                      onChange={(e) =>
                        setPromoSaleModal({ ...promoSaleModal, quantity: e.target.value })
                      }
                      placeholder="الكمية"
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <select
                      value={promoSaleModal.currencyCode}
                      onChange={(e) =>
                        setPromoSaleModal({
                          ...promoSaleModal,
                          currencyCode: e.target.value as CurrencyCode,
                        })
                      }
                      className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {currencies.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const res = applyPromotionQuickSale({
                          promoId: promoSaleModal.promoId,
                          productId: promoSaleModal.productId,
                          customerName: promoSaleModal.customerName,
                          quantity: Number(promoSaleModal.quantity) || 1,
                          currencyCode: promoSaleModal.currencyCode,
                          paymentMethod: promoSaleModal.paymentMethod,
                        });
                        if (!res.ok) {
                          notify('err', res.message);
                          return;
                        }
                        notify('ok', res.message);
                        setPromoSaleModal(null);
                        if (res.invoice) openModal('invoicePreview', res.invoice);
                      }}
                      className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                    >
                      اعتماد الفاتورة الآن
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    قائمة العروض والخصومات الموسمية ({seasonalPromotions.length})
                  </h3>
                  {seasonalPromotions.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportPng('promotions-sheet')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-teal-600" />
                        <span>نشرة العروض PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportPdf('promotions-sheet')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-rose-500 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5 text-rose-600" />
                        <span>تصدير PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                {seasonalPromotions.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    لا توجد عروض موسمية مسجلة بعد — ابدأ بإضافة أول عرض تجاري أعلاه.
                  </div>
                ) : (
                  <div ref={exportSheetRef} className="overflow-x-auto bg-white dark:bg-slate-900 p-2 rounded-lg">
                    <div className="mb-2 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
                      <span>{storeSettings.storeName || 'تاجر سوفت'} — جدول العروض التجارية المعتمدة</span>
                      <span className="tabular-nums">{today}</span>
                    </div>
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-right">
                          <th className="py-2 px-2">اسم العرض</th>
                          <th className="py-2 px-2">الصنف</th>
                          <th className="py-2 px-2">قيمة الخصم</th>
                          <th className="py-2 px-2">الشرط</th>
                          <th className="py-2 px-2">الفترة</th>
                          <th className="py-2 px-2">مرات الاستخدام</th>
                          <th className="py-2 px-2 text-left">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {seasonalPromotions.map((promo) => (
                          <tr key={promo.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2.5 px-2 font-bold text-slate-900 dark:text-white">
                              {promo.name}
                            </td>
                            <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">
                              {promo.productName || 'كافة الأصناف'}
                            </td>
                            <td className="py-2.5 px-2 font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                              {promo.promoType === 'fixed_amount'
                                ? formatCurrency(promo.discountValue)
                                : `${promo.discountValue}%`}
                            </td>
                            <td className="py-2.5 px-2 tabular-nums text-slate-600 dark:text-slate-300">
                              من {promo.minQty} وحدة فأكثر
                            </td>
                            <td className="py-2.5 px-2 tabular-nums text-slate-500 dark:text-slate-400">
                              {promo.startDate} · {promo.endDate}
                            </td>
                            <td className="py-2.5 px-2 tabular-nums font-bold text-slate-700 dark:text-slate-200">
                              {promo.usageCount}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={!promo.isActive}
                                  onClick={() =>
                                    setPromoSaleModal({
                                      promoId: promo.id,
                                      productId: promo.productId || products[0]?.id || '',
                                      customerName: accounts.find((a) => a.type === 'customer')?.name || '',
                                      quantity: String(promo.minQty),
                                      currencyCode: selectedCurrency,
                                      paymentMethod: 'cash',
                                    })
                                  }
                                  className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  بيع بالعرض
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleSeasonalPromotion(promo.id)}
                                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500 cursor-pointer"
                                  title={promo.isActive ? 'إيقاف مؤقت' : 'تفعيل'}
                                >
                                  {promo.isActive ? (
                                    <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                                  ) : (
                                    <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteSeasonalPromotion(promo.id)}
                                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-500 hover:border-rose-500 cursor-pointer"
                                  title="حذف العرض"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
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

          {/* ================================================================= */}
          {/* 2. WHOLESALE DISPATCH ORDERS                                      */}
          {/* ================================================================= */}
          {activeTool === 'wholesale_orders' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateWholesaleOrder}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    إعداد أمر توزيع جملة أو طلبية مندوب ميداني
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    يتحول بضغطة واحدة إلى فاتورة بيع معتمدة ومخصومة من المخزون
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم العميل / المحل *
                    </label>
                    <input
                      type="text"
                      list="whs-customers-list"
                      value={whsForm.customerName}
                      onChange={(e) => setWhsForm({ ...whsForm, customerName: e.target.value })}
                      placeholder="اختر أو اكتب اسم عميل الجملة"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                    <datalist id="whs-customers-list">
                      {accounts
                        .filter((a) => a.type === 'customer')
                        .map((a) => (
                          <option key={a.id} value={a.name} />
                        ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      خط السير / المنطقة *
                    </label>
                    <input
                      type="text"
                      value={whsForm.routeArea}
                      onChange={(e) => setWhsForm({ ...whsForm, routeArea: e.target.value })}
                      placeholder="مثال: خط الشرق - حدة"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم المندوب / السائق *
                    </label>
                    <input
                      type="text"
                      value={whsForm.repName}
                      onChange={(e) => setWhsForm({ ...whsForm, repName: e.target.value })}
                      placeholder="اسم مندوب التوصيل"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      هاتف المستلم
                    </label>
                    <input
                      type="text"
                      value={whsForm.customerPhone}
                      onChange={(e) => setWhsForm({ ...whsForm, customerPhone: e.target.value })}
                      placeholder="77xxxxxxx"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      العملة وطريقة السداد
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={whsForm.currencyCode}
                        onChange={(e) =>
                          setWhsForm({ ...whsForm, currencyCode: e.target.value as CurrencyCode })
                        }
                        className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {currencies.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={whsForm.paymentMethod}
                        onChange={(e) =>
                          setWhsForm({
                            ...whsForm,
                            paymentMethod: e.target.value as 'cash' | 'credit',
                          })
                        }
                        className="px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="credit">آجل</option>
                        <option value="cash">نقدي</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      رقم المركبة / ملاحظة تحميل
                    </label>
                    <input
                      type="text"
                      value={whsForm.vehicleInfo}
                      onChange={(e) => setWhsForm({ ...whsForm, vehicleInfo: e.target.value })}
                      placeholder="رقم الباص أو الدينة"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                {/* Items Picker */}
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={whsItemPick.productId}
                      onChange={(e) => setWhsItemPick({ ...whsItemPick, productId: e.target.value })}
                      className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="">اختر الصنف لإضافته لأمر التحميل...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} — متاح: {p.quantity} {p.unit} ({formatCurrency(p.salePrice)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={whsItemPick.qty}
                      onChange={(e) => setWhsItemPick({ ...whsItemPick, qty: e.target.value })}
                      className="w-24 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => addDraftItem(whsItemPick, setWhsDraftItems, setWhsItemPick)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                    >
                      + إضافة للصنف
                    </button>
                  </div>

                  {whsDraftItems.length > 0 && (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {whsDraftItems.map((it) => (
                        <div key={it.productId} className="py-1.5 flex items-center justify-between">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {it.productName} ({it.quantity} {it.unit})
                          </span>
                          <div className="flex items-center gap-3 tabular-nums">
                            <span>{formatCurrency(it.unitPriceYER * it.quantity)}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setWhsDraftItems((prev) =>
                                  prev.filter((x) => x.productId !== it.productId)
                                )
                              }
                              className="text-rose-500 cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>حفظ طلبية الجملة والتوزيع</span>
                  </button>
                </div>
              </form>

              {/* Wholesale Orders Table */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    سجل طلبيات التوزيع والمندوبين ({wholesaleOrders.length})
                  </h3>
                  {wholesaleOrders.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportPng('wholesale-dispatch')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-teal-600" />
                        <span>كشف التحميل PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportPdf('wholesale-dispatch')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5 text-rose-600" />
                        <span>تصدير PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                {wholesaleOrders.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    لا توجد طلبيات توزيع جملة بعد — أنشئ أول طلبية مندوب أعلاه.
                  </div>
                ) : (
                  <div ref={exportSheetRef} className="overflow-x-auto bg-white dark:bg-slate-900 p-2 rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-right">
                          <th className="py-2 px-2">رقم الطلب</th>
                          <th className="py-2 px-2">العميل والمنطقة</th>
                          <th className="py-2 px-2">المندوب</th>
                          <th className="py-2 px-2">الإجمالي</th>
                          <th className="py-2 px-2">الحالة</th>
                          <th className="py-2 px-2 text-left">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {wholesaleOrders.map((ord) => (
                          <tr key={ord.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2.5 px-2 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                              {ord.orderNumber}
                              {ord.invoiceNumber && (
                                <span className="block text-[10px] text-emerald-600 dark:text-emerald-400">
                                  فاتورة: {ord.invoiceNumber}
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 px-2">
                              <span className="font-bold text-slate-900 dark:text-white block">
                                {ord.customerName}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                {ord.routeArea} · {ord.items.length} أصناف
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">
                              {ord.repName}
                              {ord.vehicleInfo ? ` · ${ord.vehicleInfo}` : ''}
                            </td>
                            <td className="py-2.5 px-2 font-bold tabular-nums text-slate-900 dark:text-white">
                              {formatCurrency(ord.totalYER)}
                            </td>
                            <td className="py-2.5 px-2">
                              <select
                                disabled={ord.status === 'invoiced'}
                                value={ord.status}
                                onChange={(e) =>
                                  updateWholesaleOrderStatus(
                                    ord.id,
                                    e.target.value as WholesaleDistributionOrder['status']
                                  )
                                }
                                className="px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                              >
                                <option value="draft">مسودة تجهيز</option>
                                <option value="loaded">محملة بالسيارة</option>
                                <option value="delivered">تم التسليم</option>
                                <option value="invoiced">تمت الفوترة</option>
                                <option value="cancelled">ملغاة</option>
                              </select>
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="flex items-center justify-end gap-1.5">
                                {ord.status !== 'invoiced' && ord.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = convertWholesaleOrderToInvoice(ord.id);
                                      if (!res.ok) {
                                        notify('err', res.message);
                                        return;
                                      }
                                      notify('ok', res.message);
                                      if (res.invoice) openModal('invoicePreview', res.invoice);
                                    }}
                                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    تحويل لفاتورة بيع
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => deleteWholesaleOrder(ord.id)}
                                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-500 hover:border-rose-500 cursor-pointer"
                                  title="حذف الطلبية"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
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

          {/* ================================================================= */}
          {/* 3. GIFT CARDS & PREPAID STORE BALANCE                             */}
          {/* ================================================================= */}
          {activeTool === 'gift_cards' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateGiftCard}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    إصدار بطاقة هدية أو رصيد عميل مسبق الدفع
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    يمكن ربط الإصدار بسند قبض فوري للصندوق بالعملات الثلاث
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم المستفيد *
                    </label>
                    <input
                      type="text"
                      value={gcForm.holderName}
                      onChange={(e) => setGcForm({ ...gcForm, holderName: e.target.value })}
                      placeholder="اسم صاحب البطاقة"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      رقم الهاتف
                    </label>
                    <input
                      type="text"
                      value={gcForm.holderPhone}
                      onChange={(e) => setGcForm({ ...gcForm, holderPhone: e.target.value })}
                      placeholder="77xxxxxxx"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      الرصيد المشحون *
                    </label>
                    <input
                      type="number"
                      min={1}
                      step="0.01"
                      value={gcForm.amount}
                      onChange={(e) => setGcForm({ ...gcForm, amount: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      العملة
                    </label>
                    <select
                      value={gcForm.currencyCode}
                      onChange={(e) =>
                        setGcForm({ ...gcForm, currencyCode: e.target.value as CurrencyCode })
                      }
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {currencies.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      تاريخ الانتهاء
                    </label>
                    <input
                      type="date"
                      value={gcForm.expiryDate}
                      onChange={(e) => setGcForm({ ...gcForm, expiryDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={gcForm.createReceiptVoucher}
                      onChange={(e) =>
                        setGcForm({ ...gcForm, createReceiptVoucher: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>تحصيل القيمة بسند قبض إلى الخزينة فوراً</span>
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Receipt className="w-4 h-4" />
                    <span>إصدار وتفعيل البطاقة</span>
                  </button>
                </div>
              </form>

              {/* Active Gift Cards & Export Card Sheet */}
              <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-4 items-start">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    بطاقات الهدايا والأرصدة المصدرة ({giftCards.length})
                  </h3>

                  {giftCards.length === 0 ? (
                    <div className="py-10 text-center text-xs text-slate-400">
                      لا توجد بطاقات هدايا مصدرة حالياً.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {giftCards.map((card) => {
                        const input = redeemInputs[card.id] || { amount: '', note: '' };
                        const showTx = Boolean(expandedCardTx[card.id]);
                        return (
                          <div
                            key={card.id}
                            className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-black text-teal-700 dark:text-teal-300 tabular-nums">
                                    {card.cardCode}
                                  </span>
                                  <span className="text-xs font-bold text-slate-900 dark:text-white">
                                    {card.holderName}
                                  </span>
                                  <span className="text-[11px] text-slate-500">
                                    · {card.status === 'active' ? 'فعالة' : card.status === 'frozen' ? 'مجمدة' : 'مستهلكة'}
                                  </span>
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                                  الرصيد المتاح:{' '}
                                  <strong className="text-emerald-700 dark:text-emerald-400">
                                    {formatCurrency(card.remainingBalanceYER)}
                                  </strong>{' '}
                                  من أصل {formatCurrency(card.initialAmountYER)} · تنتهي: {card.expiryDate}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => setSelectedExportCardId(card.id)}
                                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                                >
                                  تجهيز للطباعة
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleGiftCardFreeze(card.id)}
                                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                                  title={card.status === 'frozen' ? 'إلغاء التجميد' : 'تجميد البطاقة'}
                                >
                                  {card.status === 'frozen' ? (
                                    <Unlock className="w-3.5 h-3.5 text-emerald-500" />
                                  ) : (
                                    <Lock className="w-3.5 h-3.5 text-amber-500" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedCardTx((prev) => ({
                                      ...prev,
                                      [card.id]: !prev[card.id],
                                    }))
                                  }
                                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                                  title="سجل الحركات"
                                >
                                  {showTx ? (
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  ) : (
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteGiftCard(card.id)}
                                  className="p-1.5 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-rose-500 cursor-pointer"
                                  title="حذف البطاقة"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {card.status === 'active' && card.remainingBalanceYER > 0 && (
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                <input
                                  type="number"
                                  min={1}
                                  value={input.amount}
                                  onChange={(e) =>
                                    setRedeemInputs((prev) => ({
                                      ...prev,
                                      [card.id]: { ...input, amount: e.target.value },
                                    }))
                                  }
                                  placeholder="مبلغ السحب (ر.ي)"
                                  className="w-36 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                                />
                                <input
                                  type="text"
                                  value={input.note}
                                  onChange={(e) =>
                                    setRedeemInputs((prev) => ({
                                      ...prev,
                                      [card.id]: { ...input, note: e.target.value },
                                    }))
                                  }
                                  placeholder="ملاحظة السحب أو رقم الفاتورة"
                                  className="flex-1 min-w-[140px] px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = redeemGiftCard({
                                      cardId: card.id,
                                      amountYER: Number(input.amount) || 0,
                                      note: input.note,
                                    });
                                    notify(res.ok ? 'ok' : 'err', res.message);
                                    if (res.ok) {
                                      setRedeemInputs((prev) => ({
                                        ...prev,
                                        [card.id]: { amount: '', note: '' },
                                      }));
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  خصم من البطاقة
                                </button>
                              </div>
                            )}

                            {showTx && (
                              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                                {card.transactions.map((tx) => (
                                  <div
                                    key={tx.id}
                                    className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 tabular-nums"
                                  >
                                    <span>
                                      {tx.date} · {tx.note}
                                    </span>
                                    <span
                                      className={
                                        tx.type === 'redeem' ? 'text-rose-600 font-bold' : 'text-emerald-600 font-bold'
                                      }
                                    >
                                      {tx.type === 'redeem' ? '-' : '+'} {formatCurrency(tx.amountYER)}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Printable Gift Card Preview */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                  <h4 className="text-xs font-black text-slate-900 dark:text-white">
                    بطاقة الإهداء القابلة للتصدير (PNG / PDF)
                  </h4>
                  {activeExportGiftCard ? (
                    <>
                      <div
                        ref={exportSheetRef}
                        className="p-4 rounded-xl border border-teal-600 bg-slate-900 text-white space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-black text-teal-400">
                            {storeSettings.storeName || 'تاجر سوفت'}
                          </span>
                          <span className="font-mono tabular-nums">{activeExportGiftCard.cardCode}</span>
                        </div>
                        <div className="py-2 border-y border-slate-700">
                          <div className="text-[11px] text-slate-400">بطاقة هدية / رصيد متجر لـ</div>
                          <div className="text-sm font-black mt-0.5">{activeExportGiftCard.holderName}</div>
                          <div className="text-lg font-black text-emerald-400 mt-1 tabular-nums">
                            {formatCurrency(activeExportGiftCard.remainingBalanceYER)}
                          </div>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-400 tabular-nums">
                          <span>تاريخ الإصدار: {activeExportGiftCard.issueDate}</span>
                          <span>صالحة حتى: {activeExportGiftCard.expiryDate}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => handleExportPng(`gift-card-${activeExportGiftCard.cardCode}`)}
                          className="flex items-center justify-center gap-1 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-teal-600" />
                          <span>PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportPdf(`gift-card-${activeExportGiftCard.cardCode}`)}
                          className="flex items-center justify-center gap-1 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          <FileDown className="w-3.5 h-3.5 text-rose-600" />
                          <span>PDF</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="py-6 text-center text-xs text-slate-400">
                      أصدر بطاقة لمعاينتها وتصديرها هنا.
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================= */}
          {/* 4. RECURRING INVOICES & CREDIT TERMS                              */}
          {/* ================================================================= */}
          {activeTool === 'recurring_invoices' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateRecurring}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    تعريف عقد فواتير دورية أو توريد متكرر بشروط سداد
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    إصدار الفاتورة الدورية يحدد تاريخ الاستحقاق القادم تلقائياً
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      عنوان العقد / الفاتورة *
                    </label>
                    <input
                      type="text"
                      value={recForm.title}
                      onChange={(e) => setRecForm({ ...recForm, title: e.target.value })}
                      placeholder="مثال: توريد شهري لبقالة النور"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم العميل أو المورد *
                    </label>
                    <input
                      type="text"
                      list="rec-parties-list"
                      value={recForm.partyName}
                      onChange={(e) => setRecForm({ ...recForm, partyName: e.target.value })}
                      placeholder="اسم الطرف"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                    <datalist id="rec-parties-list">
                      {accounts.map((a) => (
                        <option key={a.id} value={a.name} />
                      ))}
                    </datalist>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        النوع
                      </label>
                      <select
                        value={recForm.invoiceType}
                        onChange={(e) =>
                          setRecForm({
                            ...recForm,
                            invoiceType: e.target.value as 'sale' | 'purchase',
                          })
                        }
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        <option value="sale">مبيعات دورية</option>
                        <option value="purchase">مشتريات دورية</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                        العملة
                      </label>
                      <select
                        value={recForm.currencyCode}
                        onChange={(e) =>
                          setRecForm({ ...recForm, currencyCode: e.target.value as CurrencyCode })
                        }
                        className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      >
                        {currencies.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      تكرار كل (أيام)
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={recForm.intervalDays}
                      onChange={(e) => setRecForm({ ...recForm, intervalDays: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      شرط مهلة السداد (أيام)
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={recForm.creditTermsDays}
                      onChange={(e) => setRecForm({ ...recForm, creditTermsDays: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      تاريخ الفوترة القادم
                    </label>
                    <input
                      type="date"
                      value={recForm.nextBillingDate}
                      onChange={(e) => setRecForm({ ...recForm, nextBillingDate: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                </div>

                {/* Items Picker */}
                <div className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={recItemPick.productId}
                      onChange={(e) => setRecItemPick({ ...recItemPick, productId: e.target.value })}
                      className="flex-1 min-w-[180px] px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="">اختر الصنف للعقد الدوري...</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatCurrency(p.salePrice)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={recItemPick.qty}
                      onChange={(e) => setRecItemPick({ ...recItemPick, qty: e.target.value })}
                      className="w-24 px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => addDraftItem(recItemPick, setRecDraftItems, setRecItemPick)}
                      className="px-3.5 py-2 rounded-lg bg-slate-800 dark:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                    >
                      + إضافة للعقد
                    </button>
                  </div>

                  {recDraftItems.length > 0 && (
                    <div className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                      {recDraftItems.map((it) => (
                        <div key={it.productId} className="py-1.5 flex items-center justify-between">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {it.productName} ({it.quantity} {it.unit})
                          </span>
                          <div className="flex items-center gap-3 tabular-nums">
                            <span>{formatCurrency(it.unitPriceYER * it.quantity)}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setRecDraftItems((prev) =>
                                  prev.filter((x) => x.productId !== it.productId)
                                )
                              }
                              className="text-rose-500 cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>اعتماد العقد الدوري</span>
                  </button>
                </div>
              </form>

              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  العقود والفواتير الدورية النشطة ({recurringContracts.length})
                </h3>
                {recurringContracts.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-400">
                    لا توجد عقود فواتير دورية مسجلة حالياً.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-right">
                          <th className="py-2 px-2">العقد</th>
                          <th className="py-2 px-2">الطرف والنوع</th>
                          <th className="py-2 px-2">القيمة</th>
                          <th className="py-2 px-2">التكرار والسداد</th>
                          <th className="py-2 px-2">الاستحقاق القادم</th>
                          <th className="py-2 px-2 text-left">إجراءات</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {recurringContracts.map((contract) => (
                          <tr key={contract.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                            <td className="py-2.5 px-2">
                              <span className="font-mono text-[11px] text-teal-700 dark:text-teal-300 font-bold block tabular-nums">
                                {contract.contractNumber}
                              </span>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {contract.title}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-slate-600 dark:text-slate-300">
                              <span className="block font-semibold">{contract.partyName}</span>
                              <span className="text-[11px] text-slate-400">
                                {contract.invoiceType === 'sale' ? 'فاتورة بيع' : 'فاتورة شراء'} · أُصدرت{' '}
                                {contract.generatedCount} مرة
                              </span>
                            </td>
                            <td className="py-2.5 px-2 font-bold tabular-nums text-slate-900 dark:text-white">
                              {formatCurrency(contract.totalYER)}
                            </td>
                            <td className="py-2.5 px-2 tabular-nums text-slate-600 dark:text-slate-300">
                              كل {contract.intervalDays} يوم · مهلة {contract.creditTermsDays} يوم
                            </td>
                            <td className="py-2.5 px-2 tabular-nums font-bold text-slate-700 dark:text-slate-200">
                              {contract.nextBillingDate}
                            </td>
                            <td className="py-2.5 px-2">
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  disabled={contract.status !== 'active'}
                                  onClick={() => {
                                    const res = executeRecurringContractNow(contract.id);
                                    notify(res.ok ? 'ok' : 'err', res.message);
                                    if (res.ok && res.invoice) openModal('invoicePreview', res.invoice);
                                  }}
                                  className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                >
                                  إصدار الفاتورة الآن
                                </button>
                                <button
                                  type="button"
                                  onClick={() => toggleRecurringContractStatus(contract.id)}
                                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer"
                                  title={contract.status === 'active' ? 'إيقاف مؤقت' : 'استئناف'}
                                >
                                  {contract.status === 'active' ? (
                                    <PauseCircle className="w-3.5 h-3.5 text-amber-500" />
                                  ) : (
                                    <PlayCircle className="w-3.5 h-3.5 text-emerald-500" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteRecurringContract(contract.id)}
                                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-500 cursor-pointer"
                                  title="حذف العقد"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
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

          {/* ================================================================= */}
          {/* 5. SUPPLIER PRICE COMPARISON & COST HISTORY                       */}
          {/* ================================================================= */}
          {activeTool === 'supplier_compare' && (
            <div className="space-y-4">
              <form
                onSubmit={handleAddSupplierPrice}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    تسجيل تسعيرة مورد للمقارنة والتوريد الفوري
                  </h2>
                  <span className="text-[11px] text-slate-400">
                    يميز أرخص مورد تلقائياً مقارنة بتكلفة المخزون الحالية
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                  <div className="lg:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      الصنف *
                    </label>
                    <select
                      value={supForm.productId}
                      onChange={(e) => setSupForm({ ...supForm, productId: e.target.value })}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    >
                      <option value="">اختر الصنف للمقارنة</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (التكلفة: {formatCurrency(p.costPrice)})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم المورد *
                    </label>
                    <input
                      type="text"
                      list="sup-names-list"
                      value={supForm.supplierName}
                      onChange={(e) => setSupForm({ ...supForm, supplierName: e.target.value })}
                      placeholder="اسم المورد"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                      required
                    />
                    <datalist id="sup-names-list">
                      {accounts
                        .filter((a) => a.type === 'supplier')
                        .map((a) => (
                          <option key={a.id} value={a.name} />
                        ))}
                    </datalist>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      السعر المعروض *
                    </label>
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={supForm.unitPrice}
                      onChange={(e) => setSupForm({ ...supForm, unitPrice: e.target.value })}
                      placeholder="0.00"
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      العملة
                    </label>
                    <select
                      value={supForm.currencyCode}
                      onChange={(e) =>
                        setSupForm({ ...supForm, currencyCode: e.target.value as CurrencyCode })
                      }
                      className="w-full px-2.5 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {currencies.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="submit"
                      className="w-full flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      <span>حفظ السعر</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Comparison Matrix */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-black text-slate-900 dark:text-white">
                      جدول مقارنة أسعار الموردين ({filteredSupplierEntries.length})
                    </h3>
                    <select
                      value={supFilterProductId}
                      onChange={(e) => setSupFilterProductId(e.target.value)}
                      className="px-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                    >
                      <option value="all">جميع الأصناف</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {filteredSupplierEntries.length > 0 && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleExportPng('supplier-price-comparison')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5 text-teal-600" />
                        <span>تصدير PNG</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleExportPdf('supplier-price-comparison')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        <FileDown className="w-3.5 h-3.5 text-rose-600" />
                        <span>تصدير PDF</span>
                      </button>
                    </div>
                  )}
                </div>

                {filteredSupplierEntries.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400">
                    لا توجد أسعار موردين مضافة للمقارنة بعد.
                  </div>
                ) : (
                  <div ref={exportSheetRef} className="overflow-x-auto bg-white dark:bg-slate-900 p-2 rounded-lg">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-right">
                          <th className="py-2 px-2">الصنف</th>
                          <th className="py-2 px-2">المورد</th>
                          <th className="py-2 px-2">سعر العرض</th>
                          <th className="py-2 px-2">المعادل بالأساس</th>
                          <th className="py-2 px-2">التوصيل</th>
                          <th className="py-2 px-2 text-left">توريد سريع</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {filteredSupplierEntries.map((entry) => {
                          const isBest = lowestCostByProduct[entry.productId] === entry.unitPriceYER;
                          const prod = products.find((p) => p.id === entry.productId);
                          const savings = prod ? prod.costPrice - entry.unitPriceYER : 0;
                          const qtyVal = quickBuyQty[entry.id] || String(entry.minOrderQty || 1);
                          return (
                            <tr key={entry.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                              <td className="py-2.5 px-2 font-bold text-slate-900 dark:text-white">
                                {entry.productName}
                                {isBest && (
                                  <span className="block text-[10px] text-emerald-600 dark:text-emerald-400">
                                    أفضل سعر متاح
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-2 text-slate-700 dark:text-slate-200 font-semibold">
                                {entry.supplierName}
                              </td>
                              <td className="py-2.5 px-2 font-mono font-bold tabular-nums text-slate-900 dark:text-white">
                                {entry.unitPrice} {entry.currencyCode}
                              </td>
                              <td className="py-2.5 px-2 tabular-nums">
                                <span className="font-bold text-slate-900 dark:text-white block">
                                  {formatCurrency(entry.unitPriceYER)}
                                </span>
                                {savings > 0 && (
                                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                                    يوفر {formatCurrency(savings)} للوحدة
                                  </span>
                                )}
                              </td>
                              <td className="py-2.5 px-2 tabular-nums text-slate-500 dark:text-slate-400">
                                {entry.leadTimeDays} يوم
                              </td>
                              <td className="py-2.5 px-2">
                                <div className="flex items-center justify-end gap-1.5">
                                  <input
                                    type="number"
                                    min={1}
                                    value={qtyVal}
                                    onChange={(e) =>
                                      setQuickBuyQty((prev) => ({
                                        ...prev,
                                        [entry.id]: e.target.value,
                                      }))
                                    }
                                    className="w-16 px-2 py-1 text-[11px] rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const res = quickPurchaseFromSupplier({
                                        entryId: entry.id,
                                        quantity: Number(qtyVal) || 1,
                                        paymentMethod: 'credit',
                                      });
                                      notify(res.ok ? 'ok' : 'err', res.message);
                                      if (res.ok && res.invoice) openModal('invoicePreview', res.invoice);
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                                  >
                                    <ShoppingCart className="w-3 h-3" />
                                    <span>شراء سريع</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => deleteSupplierPriceEntry(entry.id)}
                                    className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-rose-500 cursor-pointer"
                                    title="حذف العرض"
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

                {/* Historical Cost Ledger from Purchase Invoices */}
                {historicalPurchases.length > 0 && (
                  <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      سجل التكلفة التاريخي من فواتير المشتريات المعتمدة ({historicalPurchases.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                      {historicalPurchases.slice(0, 9).map((h, i) => (
                        <div
                          key={`${h.invoiceNumber}-${h.productId}-${i}`}
                          className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-xs flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              {h.productName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {h.supplierName} · {h.date}
                            </div>
                          </div>
                          <div className="text-left tabular-nums shrink-0">
                            <span className="font-bold text-sky-700 dark:text-sky-300 block">
                              {formatCurrency(h.unitPriceYER)}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">{h.invoiceNumber}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
