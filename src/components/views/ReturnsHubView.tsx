import React, { useState, useMemo, useEffect } from 'react';
import {
  RotateCcw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Printer,
  MessageCircle,
  FileText,
  Share2,
  Calendar,
  DollarSign,
  Building2,
  Warehouse as WarehouseIcon,
  Lock,
  Copy,
  Check,
  Eye,
  X,
  Plus,
  Coins,
  ArrowRightLeft,
  ChevronDown,
  ShoppingBag,
  FileSpreadsheet,
  Clock,
  User,
  Hash,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  Invoice,
  InvoiceLineItem,
  CurrencyCode,
  ReturnReasonType,
} from '../../types';

interface ReturnsHubViewProps {
  initialInvoiceId?: string | null;
  onNavigateToSales?: () => void;
}

interface ReturnDraftItem {
  productId: string;
  productName: string;
  unit: string;
  unitFactor: number;
  origQuantity: number;
  alreadyReturnedQuantity: number;
  availableQuantity: number;
  returnQuantity: number;
  unitPrice: number;
  costPrice: number;
  subtotal: number;
}

export const ReturnsHubView: React.FC<ReturnsHubViewProps> = ({
  initialInvoiceId,
  onNavigateToSales,
}) => {
  const {
    invoices,
    accounts,
    warehouses,
    currencies,
    cashDrawers,
    storeSettings,
    addInvoice,
    openModal,
    returnsInitialInvoiceId,
    setReturnsInitialInvoiceId,
    getCurrencyRateInYER,
    activeBranch,
    securitySettings,
  } = useApp();

  // Active top-level sub-view: 'new' | 'history'
  const [activeSubTab, setActiveSubTab] = useState<'new' | 'history'>('new');

  // Input lock & Invoice Selection state
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [customerSearchQuery, setCustomerSearchQuery] = useState('');
  const [isInvoicePickerOpen, setIsInvoicePickerOpen] = useState(false);

  // Return Form State
  const [draftItems, setDraftItems] = useState<ReturnDraftItem[]>([]);
  const [itemsSearchFilter, setItemsSearchFilter] = useState('');
  const [selectedCurrencyCode, setSelectedCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [refundMethod, setRefundMethod] = useState<'cash' | 'credit'>('cash');
  const [selectedDrawerId, setSelectedDrawerId] = useState<string>('');
  const [returnReason, setReturnReason] = useState<ReturnReasonType>('خطأ بالطلب');
  const [customReason, setCustomReason] = useState('');
  const [notes, setNotes] = useState('');
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Validation & alerts
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  // History state
  const [historySearchTerm, setHistorySearchTerm] = useState('');
  const [historyMethodFilter, setHistoryMethodFilter] = useState<'all' | 'cash' | 'credit'>('all');
  const [viewingReturnInvoice, setViewingReturnInvoice] = useState<Invoice | null>(null);
  const [copiedShareNotice, setCopiedShareNotice] = useState(false);

  // Available sales invoices for returns (non-return sale invoices)
  const availableSalesInvoices = useMemo(() => {
    return invoices.filter((inv) => inv.type === 'sale' && !inv.isReturn);
  }, [invoices]);

  // Filtered available invoices based on search
  const filteredInvoiceOptions = useMemo(() => {
    const qInv = invoiceSearchQuery.trim().toLowerCase();
    const qCust = customerSearchQuery.trim().toLowerCase();
    return availableSalesInvoices.filter((inv) => {
      const matchInv =
        !qInv ||
        inv.invoiceNumber.toLowerCase().includes(qInv) ||
        inv.invoiceNumber.replace(/[^\d]/g, '').includes(qInv);
      const matchCust =
        !qCust ||
        inv.partyName.toLowerCase().includes(qCust) ||
        (inv.partyPhone && inv.partyPhone.includes(qCust));
      return matchInv && matchCust;
    });
  }, [availableSalesInvoices, invoiceSearchQuery, customerSearchQuery]);

  // Selected original invoice object
  const originalInvoice = useMemo(() => {
    if (!selectedInvoiceId) return null;
    return availableSalesInvoices.find((inv) => inv.id === selectedInvoiceId) || null;
  }, [selectedInvoiceId, availableSalesInvoices]);

  // Handle initialInvoiceId prop or context
  useEffect(() => {
    const targetId = initialInvoiceId || returnsInitialInvoiceId;
    if (targetId) {
      const found = availableSalesInvoices.find((i) => i.id === targetId);
      if (found) {
        setSelectedInvoiceId(found.id);
        setActiveSubTab('new');
        setReturnsInitialInvoiceId(null);
      }
    }
  }, [initialInvoiceId, returnsInitialInvoiceId, availableSalesInvoices, setReturnsInitialInvoiceId]);

  // When original invoice changes, populate draft items and currency
  useEffect(() => {
    if (!originalInvoice) {
      setDraftItems([]);
      return;
    }

    const curr = originalInvoice.currencyCode || 'YER';
    setSelectedCurrencyCode(curr);
    const rate = originalInvoice.exchangeRate && originalInvoice.exchangeRate > 0
      ? originalInvoice.exchangeRate
      : getCurrencyRateInYER(curr);
    setExchangeRate(rate);

    // Default refund method based on original invoice payment method
    if (originalInvoice.paymentMethod === 'credit' || originalInvoice.saleType === 'credit') {
      setRefundMethod('credit');
    } else {
      setRefundMethod('cash');
    }

    // Default cash drawer
    if (originalInvoice.cashDrawerId) {
      setSelectedDrawerId(originalInvoice.cashDrawerId);
    } else if (cashDrawers.length > 0) {
      setSelectedDrawerId(cashDrawers[0].id);
    }

    // Populate draft line items
    const lines: ReturnDraftItem[] = (originalInvoice.items || []).map((it) => {
      const factor = Math.max(1, it.unitFactor ?? 1);
      const origQty = it.quantity;
      const alreadyRet = it.returnedQuantity ?? 0;
      const avail = Math.max(0, origQty - alreadyRet);
      return {
        productId: it.productId,
        productName: it.productName,
        unit: it.unit || 'حبة',
        unitFactor: factor,
        origQuantity: origQty,
        alreadyReturnedQuantity: alreadyRet,
        availableQuantity: avail,
        returnQuantity: 0, // initially 0 so user explicitly picks what to return
        unitPrice: it.unitPrice,
        costPrice: it.costPrice,
        subtotal: 0,
      };
    });
    setDraftItems(lines);
    setValidationError(null);
  }, [originalInvoice, getCurrencyRateInYER, cashDrawers]);

  // Update currency and exchange rate
  const handleCurrencyChange = (newCurr: CurrencyCode) => {
    setSelectedCurrencyCode(newCurr);
    const rate = getCurrencyRateInYER(newCurr);
    setExchangeRate(rate);
  };

  // Stepper / input updater for draft items
  const updateReturnQuantity = (productId: string, val: number) => {
    setDraftItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        const clamped = Math.max(0, Math.min(val, item.availableQuantity));
        return {
          ...item,
          returnQuantity: clamped,
          subtotal: Math.round(clamped * item.unitPrice * 100) / 100,
        };
      })
    );
    setValidationError(null);
  };

  const handleReturnAllItem = (productId: string) => {
    setDraftItems((prev) =>
      prev.map((item) => {
        if (item.productId !== productId) return item;
        return {
          ...item,
          returnQuantity: item.availableQuantity,
          subtotal: Math.round(item.availableQuantity * item.unitPrice * 100) / 100,
        };
      })
    );
    setValidationError(null);
  };

  const handleReturnAllAllItems = () => {
    setDraftItems((prev) =>
      prev.map((item) => ({
        ...item,
        returnQuantity: item.availableQuantity,
        subtotal: Math.round(item.availableQuantity * item.unitPrice * 100) / 100,
      }))
    );
    setValidationError(null);
  };

  const handleResetDraftQuantities = () => {
    setDraftItems((prev) =>
      prev.map((item) => ({
        ...item,
        returnQuantity: 0,
        subtotal: 0,
      }))
    );
    setValidationError(null);
  };

  // Totals calculations
  const totalReturnAmount = useMemo(() => {
    return draftItems.reduce((sum, it) => sum + it.subtotal, 0);
  }, [draftItems]);

  const totalReturnItemsCount = useMemo(() => {
    return draftItems.reduce((sum, it) => sum + (it.returnQuantity > 0 ? 1 : 0), 0);
  }, [draftItems]);

  const totalReturnUnitsCount = useMemo(() => {
    return draftItems.reduce((sum, it) => sum + it.returnQuantity, 0);
  }, [draftItems]);

  const origInvoiceTotal = originalInvoice?.netAmount ?? originalInvoice?.totalAmount ?? 0;
  const differenceAfterReturn = Math.max(0, origInvoiceTotal - (originalInvoice?.returnedTotalAmount || 0) - totalReturnAmount);

  // Filtered draft items for search inside invoice
  const visibleDraftItems = useMemo(() => {
    const q = itemsSearchFilter.trim().toLowerCase();
    if (!q) return draftItems;
    return draftItems.filter((it) => it.productName.toLowerCase().includes(q));
  }, [draftItems, itemsSearchFilter]);

  // Save Return Function with Smart Validation Barrier
  const handleSaveReturn = () => {
    setValidationError(null);

    // Rule 1: Must select invoice or customer
    if (!originalInvoice) {
      setValidationError('⚠️ تنبيه أمان: لا يمكن حفظ المرتجع! يجب اختيار أو كتابة رقم الفاتورة أو اسم العميل أولاً لجلب الأصناف ومطابقة الكميات بدقة.');
      return;
    }

    // Rule 2: Must have at least one item with quantity > 0
    const returnedItemsToSave = draftItems.filter((it) => it.returnQuantity > 0);
    if (returnedItemsToSave.length === 0) {
      setValidationError('⚠️ لا يمكن حفظ مرتجع فارغ! يرجى تحديد كمية الصنف المراد إرجاعه (أكبر من صفر).');
      return;
    }

    // Rule 3: Check that return quantity does not exceed available quantity
    const overReturned = draftItems.find((it) => it.returnQuantity > it.availableQuantity);
    if (overReturned) {
      setValidationError(`⚠️ تجاوز الكمية المسموحة: الصنف (${overReturned.productName}) لا يسمح بإرجاع أكثر من ${overReturned.availableQuantity} ${overReturned.unit}.`);
      return;
    }

    const effectiveReason = returnReason === 'أخرى' && customReason.trim() ? customReason.trim() : returnReason;

    // Convert draft items to InvoiceLineItem
    const invoiceLineItems: InvoiceLineItem[] = returnedItemsToSave.map((it) => ({
      productId: it.productId,
      productName: it.productName,
      unit: it.unit,
      unitFactor: it.unitFactor,
      baseQuantity: it.returnQuantity * it.unitFactor,
      quantity: it.returnQuantity,
      unitPrice: it.unitPrice,
      costPrice: it.costPrice,
      subtotal: it.subtotal,
    }));

    const resolvedWarehouseId = originalInvoice.warehouseId || warehouses[0]?.id;
    const resolvedWarehouseName = originalInvoice.warehouseName || warehouses[0]?.name;

    const returnInvoicePayload = {
      type: 'sale' as const,
      isReturn: true,
      relatedInvoiceId: originalInvoice.id,
      relatedInvoiceNumber: originalInvoice.invoiceNumber,
      partyName: originalInvoice.partyName,
      partyPhone: originalInvoice.partyPhone,
      partyVatNumber: originalInvoice.partyVatNumber,
      warehouseId: resolvedWarehouseId,
      warehouseName: resolvedWarehouseName,
      currencyCode: selectedCurrencyCode,
      currencySymbol: selectedCurrencyCode === 'YER' ? 'يمني' : selectedCurrencyCode === 'USD' ? '$' : 'ر.س',
      exchangeRate,
      date: returnDate,
      items: invoiceLineItems,
      subtotal: totalReturnAmount,
      taxAmount: 0,
      discountAmount: 0,
      totalAmount: totalReturnAmount,
      netAmount: totalReturnAmount,
      paidAmount: refundMethod === 'cash' ? totalReturnAmount : 0,
      remainingAmount: refundMethod === 'credit' ? totalReturnAmount : 0,
      paymentMethod: refundMethod === 'cash' ? ('cash' as const) : ('credit' as const),
      saleType: refundMethod === 'cash' ? ('cash' as const) : ('credit' as const),
      cashDrawerId: refundMethod === 'cash' ? selectedDrawerId : undefined,
      returnReason: effectiveReason,
      notes: notes.trim() ? notes.trim() : `مرتجع مبيعات مرتبط بالفاتورة #${originalInvoice.invoiceNumber}`,
      status: 'paid' as const,
      postingStatus: 'posted' as const,
      branchId: activeBranch.id,
      branchName: activeBranch.name,
      createdBy: securitySettings.activeUserName || 'مدير النظام',
    };

    const saved = addInvoice(returnInvoicePayload);

    setSuccessNotice(`✅ تم اعتماد وقفل مرتجع المبيعات (${saved.invoiceNumber}) بنجاح بمبلغ ${totalReturnAmount.toLocaleString('en-US')} ${selectedCurrencyCode === 'YER' ? 'يمني' : selectedCurrencyCode}.`);
    
    // Clear selection and switch to history or show details
    setTimeout(() => {
      setSelectedInvoiceId('');
      setDraftItems([]);
      setNotes('');
      setCustomReason('');
      setSuccessNotice(null);
      setViewingReturnInvoice(saved);
      setActiveSubTab('history');
    }, 1500);
  };

  // History returns: sale invoices where isReturn === true
  const pastReturns = useMemo(() => {
    return invoices
      .filter((inv) => inv.type === 'sale' && inv.isReturn)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [invoices]);

  const filteredPastReturns = useMemo(() => {
    const q = historySearchTerm.trim().toLowerCase();
    return pastReturns.filter((ret) => {
      const matchSearch =
        !q ||
        ret.invoiceNumber.toLowerCase().includes(q) ||
        (ret.relatedInvoiceNumber && ret.relatedInvoiceNumber.toLowerCase().includes(q)) ||
        ret.partyName.toLowerCase().includes(q) ||
        ret.date.includes(q) ||
        ret.items.some((it) => it.productName.toLowerCase().includes(q));

      const isCash = ret.paymentMethod === 'cash' || ret.saleType === 'cash';
      const matchMethod =
        historyMethodFilter === 'all' ||
        (historyMethodFilter === 'cash' && isCash) ||
        (historyMethodFilter === 'credit' && !isCash);

      return matchSearch && matchMethod;
    });
  }, [pastReturns, historySearchTerm, historyMethodFilter]);

  // Total summary of returns
  const totalReturnsSumYER = useMemo(() => {
    return pastReturns.reduce((sum, ret) => {
      const amt = ret.netAmount ?? ret.totalAmount;
      const rate = ret.exchangeRate || 1;
      return sum + amt * rate;
    }, 0);
  }, [pastReturns]);

  // WhatsApp share builder
  const buildWhatsAppText = (ret: Invoice) => {
    const amt = ret.netAmount ?? ret.totalAmount;
    const curr = ret.currencyCode === 'YER' ? 'ريال يمني' : ret.currencySymbol || 'يمني';
    const itemsLines = (ret.items || [])
      .map(
        (it, idx) =>
          `▪️ ${idx + 1}. ${it.productName} (${it.quantity} ${it.unit || 'حبة'} × ${it.unitPrice.toLocaleString('en-US')}) = ${it.subtotal.toLocaleString('en-US')}`
      )
      .join('\n');

    const methodLabel = ret.paymentMethod === 'cash' || ret.saleType === 'cash'
      ? 'نقداً (استرداد من الصندوق)'
      : 'خصم من رصيد الحساب';

    return [
      `*سند مردود مبيعات رسمـي — ${storeSettings.storeName || 'تاجر سوفت'}*`,
      `📄 رقم المرتجع: ${ret.invoiceNumber}`,
      `🔗 الفاتورة الأصلية: ${ret.relatedInvoiceNumber || '—'}`,
      `👤 العميل: ${ret.partyName}`,
      `📅 التاريخ: ${ret.date}`,
      `💵 طريقة التسوية: ${methodLabel}`,
      `🏷️ سبب الإرجاع: ${ret.returnReason || 'خطأ بالطلب'}`,
      `----------------------------`,
      `*الأصناف المسترجعة:*`,
      itemsLines,
      `----------------------------`,
      `💰 *إجمالي قيمة المرتجع:* ${amt.toLocaleString('en-US')} ${curr}`,
      storeSettings.phone ? `📞 للاستفسار: ${storeSettings.phone}` : '',
      `_تم التوثيق والترحيل آلياً بنظام تاجر سوفت المحاسبي_`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleCopySummary = async (ret: Invoice) => {
    const text = buildWhatsAppText(ret);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedShareNotice(true);
      setTimeout(() => setCopiedShareNotice(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleShareWhatsApp = (ret: Invoice) => {
    const text = buildWhatsAppText(ret);
    const cleanPhone = ret.partyPhone?.replace(/[^\d]/g, '');
    const url = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="w-full max-w-full overflow-hidden space-y-4 pb-20 select-none animate-in fade-in duration-200">
      {/* 1. Header Bar with Tabs */}
      <div className="bg-gradient-to-l from-slate-900 via-teal-950 to-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-xl border border-teal-800/40">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-rose-500 to-amber-600 text-white flex items-center justify-center shadow-lg shadow-rose-950/40 shrink-0">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                  قسم المرتجعات
                </h1>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-teal-500/20 text-teal-300 border border-teal-500/30">
                  {activeBranch.name}
                </span>
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  ربط محاسبي ومخزني فوري
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                إرجاع الأصناف مع مطابقة كميات الفواتير الأصلية، استرداد الصندوق أو قيد الحساب، وتعديل أرصدة المخازن
              </p>
            </div>
          </div>

          {/* Action buttons / Tabs */}
          <div className="flex items-center gap-2 bg-slate-800/80 p-1.5 rounded-xl border border-slate-700/70 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setActiveSubTab('new')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'new'
                  ? 'bg-rose-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>إصدار مرتجع جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('history')}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'history'
                  ? 'bg-teal-600 text-white shadow-md'
                  : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>📜 سجل المرتجعات ({pastReturns.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Success Notification Banner */}
      {successNotice && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500 text-emerald-800 dark:text-emerald-200 text-sm font-bold flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="w-5 h-5 shrink-0 text-emerald-600" />
          <span>{successNotice}</span>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: NEW RETURN SCREEN WITH SMART LOCKING & ORIGINAL INVOICE DISPLAY */}
      {/* ========================================================================= */}
      {activeSubTab === 'new' && (
        <div className="space-y-4">
          {/* Smart Locking Guidance Box */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold ${
                  originalInvoice ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                }`}>
                  {originalInvoice ? <CheckCircle2 className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <h2 className="text-sm font-black text-slate-900 dark:text-white">
                    {originalInvoice ? 'تم جلب الفاتورة الأصلية ومطابقة الأصناف' : 'قفل الإدخال والتحقق الذكي (مطلوب تحديد الفاتورة)'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    {originalInvoice
                      ? `مرتبط بفاتورة #${originalInvoice.invoiceNumber} — العميل: ${originalInvoice.partyName}`
                      : 'لا يُقبل حفظ أي مرتجع إلا بعد تحديد رقم الفاتورة أو اختيار اسم العميل لمنع تكرار الإرجاع'}
                  </p>
                </div>
              </div>

              {originalInvoice && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedInvoiceId('');
                    setDraftItems([]);
                  }}
                  className="px-2.5 py-1 text-xs font-bold rounded-lg text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 hover:bg-rose-100 cursor-pointer"
                >
                  تغيير الفاتورة
                </button>
              )}
            </div>

            {/* Invoice & Customer Search Inputs */}
            {!originalInvoice && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      1. البحث برقم الفاتورة:
                    </label>
                    <div className="relative">
                      <Hash className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        value={invoiceSearchQuery}
                        onChange={(e) => {
                          setInvoiceSearchQuery(e.target.value);
                          setIsInvoicePickerOpen(true);
                        }}
                        placeholder="اكتب رقم الفاتورة مثلا: 1 أو 102..."
                        className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-teal-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      2. أو البحث باسم / هاتف العميل:
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
                      <input
                        type="text"
                        value={customerSearchQuery}
                        onChange={(e) => {
                          setCustomerSearchQuery(e.target.value);
                          setIsInvoicePickerOpen(true);
                        }}
                        placeholder="ابحث باسم العميل أو رقمه..."
                        className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-teal-600"
                      />
                    </div>
                  </div>
                </div>

                {/* Invoices Selection List */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden bg-slate-50/50 dark:bg-slate-850">
                  <div className="px-3 py-2 bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span>قائمة فواتير المبيعات المتاحة للإرجاع ({filteredInvoiceOptions.length})</span>
                    <span className="text-[10px] text-slate-400">انقر على الفاتورة لجلب بياناتها</span>
                  </div>

                  <div className="max-h-60 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
                    {filteredInvoiceOptions.length === 0 ? (
                      <div className="p-6 text-center text-xs text-slate-500">
                        لا توجد فواتير مبيعات مطابقة لمعايير البحث الحالية.
                      </div>
                    ) : (
                      filteredInvoiceOptions.slice(0, 15).map((inv) => {
                        const amt = inv.netAmount ?? inv.totalAmount;
                        const curr = inv.currencyCode === 'YER' ? 'يمني' : inv.currencySymbol || 'يمني';
                        const isFullRet = inv.returnStatus === 'full';
                        const isPartRet = inv.returnStatus === 'partial';

                        return (
                          <div
                            key={inv.id}
                            onClick={() => {
                              if (!isFullRet) {
                                setSelectedInvoiceId(inv.id);
                                setIsInvoicePickerOpen(false);
                              }
                            }}
                            className={`p-3 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                              isFullRet
                                ? 'opacity-50 bg-slate-100/60 dark:bg-slate-900/40 cursor-not-allowed'
                                : 'hover:bg-teal-50/60 dark:hover:bg-slate-800 cursor-pointer'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-8 h-8 rounded-lg bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center font-mono font-bold text-xs shrink-0">
                                #{inv.invoiceNumber.replace(/[^\d]/g, '') || inv.invoiceNumber}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-xs text-slate-900 dark:text-white truncate">
                                    {inv.partyName}
                                  </span>
                                  {inv.partyPhone && (
                                    <span className="text-[10px] text-slate-400 font-mono">
                                      ({inv.partyPhone})
                                    </span>
                                  )}
                                  {isFullRet ? (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                                      مرتجع كلي (مقفلة)
                                    </span>
                                  ) : isPartRet ? (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                                      مرتجع جزئي سابق
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                      مكتملة
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-3 mt-0.5">
                                  <span>التاريخ: {inv.date}</span>
                                  <span>المخزن: {inv.warehouseName || 'المخزن الرئيسي'}</span>
                                  <span>الأصناف: {inv.items.length}</span>
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                              <div className="text-left font-mono font-black text-xs text-emerald-700 dark:text-emerald-400">
                                {amt.toLocaleString('en-US')} {curr}
                              </div>
                              {!isFullRet ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedInvoiceId(inv.id);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                                >
                                  اختيار الفاتورة
                                </button>
                              ) : (
                                <span className="text-[10px] text-rose-600 font-bold">لا يمكن الإرجاع</span>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Validation Error Banner */}
          {validationError && (
            <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/70 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
              <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
              <span>{validationError}</span>
            </div>
          )}

          {/* ===================================================================== */}
          {/* ORIGINAL INVOICE OVERVIEW CARD (IF SELECTED) */}
          {/* ===================================================================== */}
          {originalInvoice && (
            <div className="bg-slate-900 text-white rounded-2xl p-4 sm:p-5 shadow-lg border border-slate-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-teal-500/20 text-teal-300 border border-teal-500/30 flex items-center justify-center font-bold">
                    <FileText className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-black text-base text-teal-400">
                        #{originalInvoice.invoiceNumber}
                      </span>
                      <span className="text-xs text-slate-300 font-bold">
                        {originalInvoice.partyName}
                      </span>
                      {originalInvoice.partyPhone && (
                        <span className="text-[10px] text-slate-400 font-mono">
                          ({originalInvoice.partyPhone})
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-3 mt-0.5">
                      <span>تاريخ الشراء: {originalInvoice.date}</span>
                      <span>المخزن: {originalInvoice.warehouseName || 'المخزن الرئيسي'}</span>
                    </div>
                  </div>
                </div>

                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block font-medium">صافي الفاتورة الأصلية</span>
                  <div className="text-lg font-black font-mono text-emerald-400">
                    {origInvoiceTotal.toLocaleString('en-US')}{' '}
                    <span className="text-xs font-sans">
                      {originalInvoice.currencyCode === 'YER' ? 'يمني' : originalInvoice.currencySymbol || 'يمني'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status & previous return badge */}
              {(originalInvoice.returnedTotalAmount || 0) > 0 && (
                <div className="bg-amber-950/40 border border-amber-800/60 p-2.5 rounded-xl flex items-center justify-between text-xs text-amber-200">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      توجد مرتجعات سابقة لهذه الفاتورة بقيمة{' '}
                      <strong>{originalInvoice.returnedTotalAmount?.toLocaleString('en-US')}</strong>
                    </span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                    تم حسم الكميات السابقة تلقائياً
                  </span>
                </div>
              )}

              {/* Quick Action Bar for Items */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleReturnAllAllItems}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer transition-colors"
                  >
                    إرجاع كامل الفاتورة
                  </button>
                  <button
                    type="button"
                    onClick={handleResetDraftQuantities}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer transition-colors"
                  >
                    تفريغ الكميات (إعادة للصفر)
                  </button>
                </div>

                <div className="w-full sm:w-64">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
                    <input
                      type="text"
                      value={itemsSearchFilter}
                      onChange={(e) => setItemsSearchFilter(e.target.value)}
                      placeholder="بحث سريع باسم الصنف..."
                      className="w-full pr-8 pl-3 py-1.5 text-xs rounded-lg border border-slate-700 bg-slate-800/80 text-white focus:outline-teal-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* ITEMS TO RETURN TABLE / CARDS */}
          {/* ===================================================================== */}
          {originalInvoice && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <div className="p-3.5 bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-md bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 flex items-center justify-center font-bold text-xs">
                    {visibleDraftItems.length}
                  </div>
                  <h3 className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-100">
                    أصناف الفاتورة الأصلية (حدد الكميات المراد إرجاعها)
                  </h3>
                </div>
                <span className="text-[11px] text-slate-500">
                  الكمية المسموحة = المباعة - المرتجعة سابقاً
                </span>
              </div>

              {/* Items List */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleDraftItems.length === 0 ? (
                  <div className="p-8 text-center text-xs text-slate-400">
                    لا توجد أصناف تطابق البحث في هذه الفاتورة.
                  </div>
                ) : (
                  visibleDraftItems.map((item, idx) => {
                    const isFullyExhausted = item.availableQuantity <= 0;
                    const isSelectedForReturn = item.returnQuantity > 0;

                    return (
                      <div
                        key={item.productId}
                        className={`p-3.5 sm:p-4 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          isSelectedForReturn
                            ? 'bg-rose-50/40 dark:bg-rose-950/20'
                            : isFullyExhausted
                            ? 'bg-slate-50/60 dark:bg-slate-950/30 opacity-60'
                            : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        {/* Item Info */}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-slate-400">
                              #{idx + 1}
                            </span>
                            <span className="font-black text-xs sm:text-sm text-slate-900 dark:text-white">
                              {item.productName}
                            </span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {item.unit}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 font-mono">
                            <span>الكمية المباعة: <strong className="text-slate-800 dark:text-slate-200">{item.origQuantity}</strong></span>
                            {item.alreadyReturnedQuantity > 0 && (
                              <span className="text-amber-600 dark:text-amber-400">
                                مرجع سابقاً: <strong>{item.alreadyReturnedQuantity}</strong>
                              </span>
                            )}
                            <span className={item.availableQuantity > 0 ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-rose-500 font-bold'}>
                              المتاح للإرجاع: {item.availableQuantity}
                            </span>
                            <span>سعر الوحدة: <strong className="text-slate-800 dark:text-slate-200">{item.unitPrice.toLocaleString('en-US')}</strong></span>
                          </div>
                        </div>

                        {/* Quantity controls & Subtotal */}
                        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                          {isFullyExhausted ? (
                            <span className="text-xs font-bold text-rose-600 dark:text-rose-400 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/50">
                              تم إرجاع كامل الكمية
                            </span>
                          ) : (
                            <div className="flex items-center gap-2">
                              {/* Quantity Stepper */}
                              <div className="flex items-center border border-slate-300 dark:border-slate-700 rounded-xl overflow-hidden bg-white dark:bg-slate-800 shadow-xs">
                                <button
                                  type="button"
                                  onClick={() => updateReturnQuantity(item.productId, item.returnQuantity - 1)}
                                  className="w-8 h-8 flex items-center justify-center text-base font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                  -
                                </button>
                                <input
                                  type="number"
                                  min={0}
                                  max={item.availableQuantity}
                                  value={item.returnQuantity === 0 ? '' : item.returnQuantity}
                                  placeholder="0"
                                  onChange={(e) => updateReturnQuantity(item.productId, Number(e.target.value) || 0)}
                                  className="w-14 text-center font-mono font-black text-sm bg-transparent border-x border-slate-200 dark:border-slate-700 py-1 text-slate-900 dark:text-white focus:outline-hidden"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateReturnQuantity(item.productId, item.returnQuantity + 1)}
                                  className="w-8 h-8 flex items-center justify-center text-base font-bold text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700 cursor-pointer"
                                >
                                  +
                                </button>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleReturnAllItem(item.productId)}
                                className="px-2 py-1 text-[11px] font-bold rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                                title="إرجاع كامل الكمية المتاحة لهذا الصنف"
                              >
                                الكل ({item.availableQuantity})
                              </button>
                            </div>
                          )}

                          {/* Line Subtotal */}
                          <div className="text-left font-mono min-w-[90px]">
                            <span className="text-[10px] text-slate-400 block font-sans">قيمة المرتجع</span>
                            <div className="text-xs sm:text-sm font-black text-rose-600 dark:text-rose-400 tabular-nums">
                              {item.subtotal.toLocaleString('en-US')}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* RETURN SETTINGS: CURRENCY, REFUND METHOD, REASON & NOTES */}
          {/* ===================================================================== */}
          {originalInvoice && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Box 1: Financial & Settlement */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3.5 shadow-sm">
                <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <DollarSign className="w-4 h-4 text-teal-600" />
                  <span>العملة والتسوية المالية للمرتجع</span>
                </h4>

                {/* Currency selector */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    عملة المرتجع:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(['YER', 'USD', 'SAR'] as CurrencyCode[]).map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => handleCurrencyChange(c)}
                        className={`py-2 px-2 rounded-xl text-xs font-bold transition-all border cursor-pointer ${
                          selectedCurrencyCode === c
                            ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                            : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {c === 'YER' ? 'ريال يمني' : c === 'USD' ? 'دولار أمريكي' : 'ريال سعودي'}
                      </button>
                    ))}
                  </div>
                  {selectedCurrencyCode !== 'YER' && (
                    <div className="text-[11px] text-teal-600 dark:text-teal-400 font-medium mt-1">
                      سعر الصرف المعتمد: {exchangeRate.toLocaleString('en-US')} ريال يمني
                    </div>
                  )}
                </div>

                {/* Refund Method: Cash drawer vs Customer Credit */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    طريقة استرداد المبلغ:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setRefundMethod('cash')}
                      className={`p-2.5 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 cursor-pointer ${
                        refundMethod === 'cash'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-md'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Coins className="w-4 h-4" />
                      <span>نقداً (من الصندوق)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRefundMethod('credit')}
                      className={`p-2.5 rounded-xl text-xs font-bold transition-all border flex flex-col items-center gap-1 cursor-pointer ${
                        refundMethod === 'credit'
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <Building2 className="w-4 h-4" />
                      <span>خصم من حساب العميل</span>
                    </button>
                  </div>
                  <p className="text-[10px] text-slate-400 mt-1">
                    {refundMethod === 'cash'
                      ? 'يتم صرف المبلغ للعميل نقداً وتخفيض رصيد الصندوق فوراً.'
                      : 'يتم قيد المبلغ في كشف حساب العميل لتخفيض مديونيته أو كدائن.'}
                  </p>
                </div>

                {/* Cash Drawer selector if cash */}
                {refundMethod === 'cash' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                      الصندوق المصروف منه:
                    </label>
                    <select
                      value={selectedDrawerId}
                      onChange={(e) => setSelectedDrawerId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      {cashDrawers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.currencyCode || 'YER'}) — رصيد: {d.balance.toLocaleString('en-US')}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              {/* Box 2: Return Reason & Logistics */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 space-y-3.5 shadow-sm">
                <h4 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-2">
                  <RotateCcw className="w-4 h-4 text-rose-600" />
                  <span>سبب الإرجاع والملاحظات</span>
                </h4>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    تاريخ المرتجع:
                  </label>
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    سبب الإرجاع:
                  </label>
                  <select
                    value={returnReason}
                    onChange={(e) => setReturnReason(e.target.value as ReturnReasonType)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="خطأ بالطلب">خطأ بالطلب</option>
                    <option value="تالف">تالف أو به كسر</option>
                    <option value="عيب مصنعي">عيب مصنعي</option>
                    <option value="رغبة العميل">رغبة العميل / استبدال</option>
                    <option value="أخرى">أخرى (كتابة يدوية)</option>
                  </select>
                </div>

                {returnReason === 'أخرى' && (
                  <div>
                    <input
                      type="text"
                      value={customReason}
                      onChange={(e) => setCustomReason(e.target.value)}
                      placeholder="اكتب سبب الإرجاع بالتفصيل..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    ملاحظات إضافية (اختياري):
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="أي ملاحظات فنية أو إدارية توثق في سجل المرتجع..."
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ===================================================================== */}
          {/* LUXURY SUMMARY & CONFIRMATION BAR */}
          {/* ===================================================================== */}
          {originalInvoice && (
            <div className="bg-gradient-to-l from-slate-900 via-slate-850 to-slate-900 text-white p-4 sm:p-5 rounded-2xl border border-slate-700 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-6">
                <div>
                  <span className="text-[11px] text-slate-400 block font-medium">عدد الأصناف المرتجعة</span>
                  <div className="text-lg font-black font-mono text-white">
                    {totalReturnItemsCount} صنف ({totalReturnUnitsCount} وحدة)
                  </div>
                </div>

                <div className="border-r border-slate-700 pr-6">
                  <span className="text-[11px] text-slate-400 block font-medium">إجمالي المرتجع الحالي</span>
                  <div className="text-2xl font-black font-mono text-rose-400">
                    {totalReturnAmount.toLocaleString('en-US')}{' '}
                    <span className="text-xs font-sans text-slate-300">
                      {selectedCurrencyCode === 'YER' ? 'يمني' : selectedCurrencyCode}
                    </span>
                  </div>
                </div>

                <div className="border-r border-slate-700 pr-6 hidden sm:block">
                  <span className="text-[11px] text-slate-400 block font-medium">طريقة التسوية</span>
                  <div className="text-sm font-bold text-teal-300">
                    {refundMethod === 'cash' ? 'نقداً من الصندوق' : 'خصم من حساب العميل'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveReturn}
                  disabled={totalReturnAmount <= 0}
                  className="w-full md:w-auto px-8 py-3.5 rounded-xl bg-gradient-to-r from-rose-600 to-rose-700 hover:from-rose-500 hover:to-rose-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-black text-sm shadow-lg shadow-rose-900/40 active:scale-95 transition-all cursor-pointer flex items-center justify-center gap-2"
                >
                  <CheckCircle2 className="w-5 h-5" />
                  <span>حفظ واعتماد المرتجع</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: RETURNS LOG & HISTORY (📜 المرتجعات) */}
      {/* ========================================================================= */}
      {activeSubTab === 'history' && (
        <div className="space-y-4">
          {/* Top Filter and Stats Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex-1 max-w-md">
                <div className="relative">
                  <Search className="w-4 h-4 absolute right-3 top-3 text-slate-400" />
                  <input
                    type="text"
                    value={historySearchTerm}
                    onChange={(e) => setHistorySearchTerm(e.target.value)}
                    placeholder="ابحث برقم المرتجع، الفاتورة، العميل، التاريخ، أو الصنف..."
                    className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-teal-600"
                  />
                </div>
              </div>

              {/* Method filter */}
              <div className="flex items-center gap-1.5 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setHistoryMethodFilter('all')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    historyMethodFilter === 'all'
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  الكل
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryMethodFilter('cash')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    historyMethodFilter === 'cash'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  نقدي
                </button>
                <button
                  type="button"
                  onClick={() => setHistoryMethodFilter('credit')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    historyMethodFilter === 'credit'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  آجل / حساب
                </button>
              </div>
            </div>

            {/* Quick Stat Tiles */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="text-[10px] text-slate-500 dark:text-slate-400 block font-bold">عدد المرتجعات</span>
                <span className="text-base font-black font-mono text-slate-900 dark:text-white">
                  {pastReturns.length} عملية
                </span>
              </div>
              <div className="bg-rose-50 dark:bg-rose-950/40 p-3 rounded-xl border border-rose-200 dark:border-rose-900">
                <span className="text-[10px] text-rose-700 dark:text-rose-300 block font-bold">إجمالي المرتجعات (يمني)</span>
                <span className="text-base font-black font-mono text-rose-600 dark:text-rose-400">
                  {totalReturnsSumYER.toLocaleString('en-US')} ر.ي
                </span>
              </div>
              <div className="bg-emerald-50 dark:bg-emerald-950/40 p-3 rounded-xl border border-emerald-200 dark:border-emerald-900">
                <span className="text-[10px] text-emerald-700 dark:text-emerald-300 block font-bold">المرتجعات النقدية</span>
                <span className="text-base font-black font-mono text-emerald-600 dark:text-emerald-400">
                  {pastReturns.filter((r) => r.paymentMethod === 'cash' || r.saleType === 'cash').length}
                </span>
              </div>
              <div className="bg-indigo-50 dark:bg-indigo-950/40 p-3 rounded-xl border border-indigo-200 dark:border-indigo-900">
                <span className="text-[10px] text-indigo-700 dark:text-indigo-300 block font-bold">خصم من الحساب</span>
                <span className="text-base font-black font-mono text-indigo-600 dark:text-indigo-400">
                  {pastReturns.filter((r) => r.paymentMethod === 'credit' || r.saleType === 'credit').length}
                </span>
              </div>
            </div>
          </div>

          {/* Returns Cards List */}
          <div className="space-y-2.5">
            {filteredPastReturns.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                  <RotateCcw className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  لا توجد مرتجعات مسجلة
                </h3>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  يمكنك إنشاء مرتجع مبيعات جديد بالضغط على زر «إصدار مرتجع جديد» بالأعلى أو عبر فواتير المبيعات.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveSubTab('new')}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                >
                  + إضافة أول مرتجع الآن
                </button>
              </div>
            ) : (
              filteredPastReturns.map((ret) => {
                const amt = ret.netAmount ?? ret.totalAmount;
                const curr = ret.currencyCode === 'YER' ? 'يمني' : ret.currencySymbol || 'يمني';
                const isCash = ret.paymentMethod === 'cash' || ret.saleType === 'cash';

                return (
                  <div
                    key={ret.id}
                    onClick={() => setViewingReturnInvoice(ret)}
                    className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-teal-500/50 p-4 transition-all shadow-xs hover:shadow-md cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300 flex items-center justify-center font-bold text-sm shrink-0">
                        <RotateCcw className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                            {ret.invoiceNumber}
                          </span>
                          <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                            {ret.partyName}
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            isCash
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                          }`}>
                            {isCash ? 'نقداً من الصندوق' : 'خصم من الحساب'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                          <span>الفاتورة الأصلية: <strong className="text-slate-700 dark:text-slate-300">#{ret.relatedInvoiceNumber || '—'}</strong></span>
                          <span>التاريخ: {ret.date}</span>
                          <span>السبب: {ret.returnReason || 'خطأ بالطلب'}</span>
                          <span>الأصناف: {ret.items.length} صنف</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                      <div className="text-left font-mono">
                        <span className="text-[10px] text-slate-400 block font-sans">إجمالي المرتجع</span>
                        <div className="text-base font-black text-rose-600 dark:text-rose-400 tabular-nums">
                          {amt.toLocaleString('en-US')} {curr}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setViewingReturnInvoice(ret)}
                          className="p-2 rounded-xl text-slate-500 hover:text-teal-600 hover:bg-teal-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="عرض تفاصيل المرتجع"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal('invoicePreview', ret)}
                          className="p-2 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="طباعة سند المرتجع (حراري أو ورقي)"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareWhatsApp(ret)}
                          className="p-2 rounded-xl text-slate-500 hover:text-green-600 hover:bg-green-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                          title="إرسال سند المرتجع عبر واتساب"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* LUXURY RETURN DETAILS MODAL */}
      {/* ========================================================================= */}
      {viewingReturnInvoice && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-xl w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-l from-slate-900 to-teal-950 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-rose-500 text-white flex items-center justify-center font-bold">
                  <RotateCcw className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-black text-sm text-white">
                    تفاصيل سند مردود المبيعات
                  </h3>
                  <span className="font-mono text-xs text-teal-300">
                    {viewingReturnInvoice.invoiceNumber}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setViewingReturnInvoice(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs">
              {/* Info Grid */}
              <div className="grid grid-cols-2 gap-2.5 bg-slate-50 dark:bg-slate-850 p-3 rounded-2xl border border-slate-200 dark:border-slate-800">
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">العميل</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {viewingReturnInvoice.partyName}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">الفاتورة الأصلية المرتبطة</span>
                  <span className="font-bold font-mono text-teal-600 dark:text-teal-400">
                    #{viewingReturnInvoice.relatedInvoiceNumber || '—'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">التاريخ</span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {viewingReturnInvoice.date}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">طريقة التسوية</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {viewingReturnInvoice.paymentMethod === 'cash' ? 'نقداً من الصندوق' : 'خصم من حساب العميل'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">سبب الإرجاع</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    {viewingReturnInvoice.returnReason || 'خطأ بالطلب'}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">المستخدم المدخل</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {viewingReturnInvoice.createdBy || 'مدير النظام'}
                  </span>
                </div>
              </div>

              {/* Returned Items */}
              <div>
                <h4 className="font-black text-xs text-slate-800 dark:text-slate-200 mb-2">
                  الأصناف المرتجعة ({viewingReturnInvoice.items.length})
                </h4>
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {viewingReturnInvoice.items.map((it, idx) => (
                    <div key={idx} className="p-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white block">
                          {it.productName}
                        </span>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {it.quantity} {it.unit || 'حبة'} × {it.unitPrice.toLocaleString('en-US')}
                        </span>
                      </div>
                      <div className="font-mono font-bold text-rose-600 dark:text-rose-400">
                        {it.subtotal.toLocaleString('en-US')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total Card */}
              <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between">
                <div>
                  <span className="text-[10px] text-slate-400 block">إجمالي قيمة المرتجع</span>
                  <span className="text-xl font-black font-mono text-emerald-400">
                    {(viewingReturnInvoice.netAmount ?? viewingReturnInvoice.totalAmount).toLocaleString('en-US')}{' '}
                    <span className="text-xs font-sans">
                      {viewingReturnInvoice.currencyCode === 'YER' ? 'يمني' : viewingReturnInvoice.currencySymbol || 'يمني'}
                    </span>
                  </span>
                </div>
                <div className="text-left text-[11px] text-slate-400">
                  حالة الترحيل: <strong className="text-emerald-400">مرحل ومقفل</strong>
                </div>
              </div>

              {viewingReturnInvoice.notes && (
                <div className="text-[11px] text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-2.5 rounded-xl">
                  <strong>ملاحظات:</strong> {viewingReturnInvoice.notes}
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openModal('invoicePreview', viewingReturnInvoice)}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة السند</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleShareWhatsApp(viewingReturnInvoice)}
                  className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>مشاركة واتساب</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleCopySummary(viewingReturnInvoice)}
                  className="p-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
                  title="نسخ ملخص السند"
                >
                  {copiedShareNotice ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <button
                type="button"
                onClick={() => setViewingReturnInvoice(null)}
                className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
