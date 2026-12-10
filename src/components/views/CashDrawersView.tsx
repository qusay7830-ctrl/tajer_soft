import React, { useMemo, useState } from 'react';
import {
  Wallet,
  ChevronRight,
  Plus,
  ArrowLeftRight,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Printer,
  Send,
  Calculator,
  X,
  History,
  UserCheck,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Coins,
  RefreshCw,
  Pencil,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CashDrawer, CurrencyCode, DailyClosureRecord, StaffRoleKey } from '../../types';

const YER_DENOMINATIONS = [1000, 500, 250, 200, 100, 50, 20, 10];

export const CashDrawersView: React.FC = () => {
  const {
    setActiveTab,
    cashDrawers,
    dailyClosures,
    invoices,
    vouchers,
    addCashDrawer,
    updateCashDrawer,
    deleteCashDrawer,
    transferBetweenDrawers,
    transferExcessDrawerToVault,
    submitDailyClosure,
    storeSettings,
    openModal,
    getCurrencyRateInYER,
    currencies,
    toggleCurrencyRateLock,
    cashClosureInitialFocus,
    setCashClosureInitialFocus,
    openWorkspaceNode,
  } = useApp();

  const [selectedDrawerId, setSelectedDrawerId] = useState<string>(
    cashDrawers[0]?.id || ''
  );
  const selectedDrawer =
    cashDrawers.find((d) => d.id === selectedDrawerId) || cashDrawers[0];

  // Add / Edit Drawer Form State
  const [showAddDrawer, setShowAddDrawer] = useState(false);
  const [editingDrawer, setEditingDrawer] = useState<CashDrawer | null>(null);
  const [confirmDeleteDrawerId, setConfirmDeleteDrawerId] = useState<string | null>(null);
  const [newDrawerName, setNewDrawerName] = useState('');
  const [newDrawerLocation, setNewDrawerLocation] = useState('');
  const [newDrawerOpening, setNewDrawerOpening] = useState('0');
  const [newDrawerMaxLimit, setNewDrawerMaxLimit] = useState('');
  const [newDrawerRole, setNewDrawerRole] = useState<StaffRoleKey>('cashier');
  const [newDrawerCurrency, setNewDrawerCurrency] = useState<CurrencyCode>('YER');
  const [newDrawerType, setNewDrawerType] = useState<'cash' | 'bank' | 'exchange'>('cash');
  const [drawerCurrencyFilter, setDrawerCurrencyFilter] = useState<'all' | 'YER' | 'SAR' | 'USD'>('all');

  // Transfer Between Drawers State
  const [showTransfer, setShowTransfer] = useState(false);
  const [fromDrawerId, setFromDrawerId] = useState(cashDrawers[0]?.id || '');
  const [toDrawerId, setToDrawerId] = useState(cashDrawers[1]?.id || cashDrawers[0]?.id || '');
  const [transferAmount, setTransferAmount] = useState('');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferReferenceNumber, setTransferReferenceNumber] = useState('');
  const [transferExchangeRate, setTransferExchangeRate] = useState('');

  React.useEffect(() => {
    if (cashDrawers.length > 0) {
      if (!cashDrawers.some((d) => d.id === selectedDrawerId)) {
        setSelectedDrawerId(cashDrawers[0].id);
      }
      if (!cashDrawers.some((d) => d.id === fromDrawerId)) {
        setFromDrawerId(cashDrawers[0].id);
      }
      if (!cashDrawers.some((d) => d.id === toDrawerId)) {
        setToDrawerId((cashDrawers[1] || cashDrawers[0]).id);
      }
    } else {
      setSelectedDrawerId('');
      setFromDrawerId('');
      setToDrawerId('');
    }
  }, [cashDrawers, selectedDrawerId, fromDrawerId, toDrawerId]);

  React.useEffect(() => {
    if (!cashClosureInitialFocus) return;
    if (cashClosureInitialFocus === 'closure') {
      const timer = setTimeout(() => {
        const el = document.getElementById('daily-closure-section');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 80);
      setCashClosureInitialFocus(null);
      return () => clearTimeout(timer);
    }
    setCashClosureInitialFocus(null);
  }, [cashClosureInitialFocus, setCashClosureInitialFocus]);

  // Denomination Counter Helper
  const [showDenomHelper, setShowDenomHelper] = useState(false);
  const [denomCounts, setDenomCounts] = useState<Record<number, string>>({});

  // Daily Shift Closure Form State
  const [actualCountedInput, setActualCountedInput] = useState('');
  const [closureNotes, setClosureNotes] = useState('');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [previewClosure, setPreviewClosure] = useState<DailyClosureRecord | null>(null);

  const today = new Date().toISOString().split('T')[0];

  const resolveDrawerCurr = (d?: CashDrawer): 'YER' | 'SAR' | 'USD' => {
    if (!d) return 'YER';
    if (d.currencyCode === 'SAR' || d.currencySymbol?.includes('سعودي') || d.currencySymbol === 'ر.س') return 'SAR';
    if (d.currencyCode === 'USD' || d.currencySymbol?.includes('دولار') || d.currencySymbol === '$') return 'USD';
    return 'YER';
  };

  // Calculate today's / active shift flows cleanly
  const shiftMetrics = useMemo(() => {
    const openingBalance = selectedDrawer?.openingBalance || 0;

    // Immediate-pay sales (cash / bank_transfer / card) routed to matching drawer
    const todayCashSales = invoices
      .filter(
        (inv) =>
          inv.type === 'sale' &&
          !inv.isReturn &&
          (inv.paymentMethod === 'cash' || inv.paymentMethod === 'bank_transfer' || inv.paymentMethod === 'card' || inv.saleType === 'cash') &&
          (inv.cashDrawerId
            ? inv.cashDrawerId === selectedDrawer?.id
            : selectedDrawer?.id === 'drw-main' || inv.date === today)
      )
      .reduce((acc, inv) => {
        if (inv.date === today) {
          return acc + (inv.paidAmount ?? inv.netAmount ?? inv.totalAmount);
        }
        return acc;
      }, 0);

    const matchingReceipts = vouchers
      .filter(
        (v) =>
          v.type === 'receipt' &&
          v.date === today &&
          (!v.sourceAccount || v.sourceAccount === selectedDrawer?.name)
      )
      .reduce((acc, v) => acc + v.amount, 0);

    const matchingPayments = vouchers
      .filter(
        (v) =>
          v.type === 'payment' &&
          v.date === today &&
          (!v.sourceAccount || v.sourceAccount === selectedDrawer?.name)
      )
      .reduce((acc, v) => acc + v.amount, 0);

    // Ensure consistency with drawer.currentBalance if shifts had activity prior to today
    const formulaExpected =
      openingBalance + todayCashSales + matchingReceipts - matchingPayments;
    const expectedBalance =
      todayCashSales === 0 && matchingReceipts === 0 && matchingPayments === 0
        ? selectedDrawer?.currentBalance ?? openingBalance
        : formulaExpected;

    return {
      openingBalance,
      cashSalesTotal: todayCashSales,
      cashReceiptsTotal: matchingReceipts,
      cashPaymentsTotal: matchingPayments,
      expectedBalance,
    };
  }, [selectedDrawer, invoices, vouchers, today]);

  const actualCountedNum =
    actualCountedInput.trim() === ''
      ? shiftMetrics.expectedBalance
      : Math.max(0, Number(actualCountedInput) || 0);
  const variance = actualCountedNum - shiftMetrics.expectedBalance;

  const totalDrawersLiquidity = cashDrawers.reduce((sum, d) => {
    const code = resolveDrawerCurr(d);
    const rate = code === 'YER' ? 1 : getCurrencyRateInYER(code);
    return sum + (d.currentBalance || 0) * rate;
  }, 0);

  // سجل أرصدة الصناديق بالعملات الثلاث (يمني، سعودي، دولار)
  const threeCurrencyCashLedger = useMemo(() => {
    const normalizeCurr = (raw?: string): 'YER' | 'SAR' | 'USD' => {
      if (raw === 'SAR' || raw === 'سعودي' || raw === 'ر.س') return 'SAR';
      if (raw === 'USD' || raw === 'دولار' || raw === '$') return 'USD';
      return 'YER';
    };

    const drawersByCurr: Record<'YER' | 'SAR' | 'USD', { sum: number; count: number }> = {
      YER: { sum: 0, count: 0 },
      SAR: { sum: 0, count: 0 },
      USD: { sum: 0, count: 0 },
    };
    cashDrawers.forEach((d) => {
      const c = resolveDrawerCurr(d);
      drawersByCurr[c].sum += d.currentBalance || 0;
      drawersByCurr[c].count += 1;
    });

    const buckets: Record<
      'YER' | 'SAR' | 'USD',
      { code: 'YER' | 'SAR' | 'USD'; name: string; symbol: string; inflows: number; outflows: number; net: number; rate: number }
    > = {
      YER: {
        code: 'YER',
        name: 'صناديق وبنوك الريال اليمني',
        symbol: 'يمني',
        inflows: drawersByCurr.YER.sum,
        outflows: 0,
        net: drawersByCurr.YER.sum,
        rate: 1,
      },
      SAR: {
        code: 'SAR',
        name: 'صناديق وبنوك الريال السعودي',
        symbol: 'سعودي',
        inflows: drawersByCurr.SAR.sum,
        outflows: 0,
        net: drawersByCurr.SAR.sum,
        rate: getCurrencyRateInYER('SAR'),
      },
      USD: {
        code: 'USD',
        name: 'صناديق وبنوك الدولار الأمريكي',
        symbol: 'دولار',
        inflows: drawersByCurr.USD.sum,
        outflows: 0,
        net: drawersByCurr.USD.sum,
        rate: getCurrencyRateInYER('USD'),
      },
    };

    // Only aggregate legacy un-routed non-YER movements if no drawer exists for that currency
    invoices.forEach((inv) => {
      const code = normalizeCurr(inv.currencyCode);
      if (code === 'YER' || inv.cashDrawerId || drawersByCurr[code].count > 0) return;
      const paid =
        inv.paidAmount ??
        (inv.paymentMethod === 'cash' ||
        inv.paymentMethod === 'bank_transfer' ||
        inv.paymentMethod === 'card' ||
        inv.saleType === 'cash' ||
        inv.purchaseType === 'cash'
          ? inv.netAmount ?? inv.totalAmount
          : 0);
      if (paid <= 0) return;
      const isInflow =
        (inv.type === 'sale' && !inv.isReturn) || (inv.type === 'purchase' && inv.isReturn);
      if (isInflow) {
        buckets[code].inflows += paid;
        buckets[code].net += paid;
      } else {
        buckets[code].outflows += paid;
        buckets[code].net -= paid;
      }
    });

    vouchers.forEach((v) => {
      const code = normalizeCurr(v.currencyCode);
      if (code === 'YER' || drawersByCurr[code].count > 0) return;
      if (v.type === 'receipt') {
        buckets[code].inflows += v.amount;
        buckets[code].net += v.amount;
      } else {
        buckets[code].outflows += v.amount;
        buckets[code].net -= v.amount;
      }
    });

    return Object.values(buckets);
  }, [cashDrawers, invoices, vouchers, getCurrencyRateInYER]);

  const handleApplyDenominations = () => {
    const sum = YER_DENOMINATIONS.reduce(
      (acc, denom) => acc + denom * (Math.max(0, Number(denomCounts[denom]) || 0)),
      0
    );
    setActualCountedInput(String(sum));
    setShowDenomHelper(false);
  };

  const handleStartEditDrawer = (drawer: CashDrawer) => {
    setEditingDrawer(drawer);
    setNewDrawerName(drawer.name);
    setNewDrawerLocation(drawer.location);
    setNewDrawerOpening(String(drawer.currentBalance));
    setNewDrawerMaxLimit(drawer.maxCashLimit && drawer.maxCashLimit > 0 ? String(drawer.maxCashLimit) : '');
    setNewDrawerRole(drawer.assignedRole);
    setNewDrawerCurrency(resolveDrawerCurr(drawer));
    setNewDrawerType(drawer.drawerType || 'cash');
    setShowAddDrawer(true);
  };

  const handleAddDrawerSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDrawerName.trim()) {
      setBanner({ type: 'error', text: 'يرجى إدخال اسم الخزينة أو الصندوق.' });
      return;
    }
    const bal = Math.max(0, Number(newDrawerOpening) || 0);
    const maxLimitNum = Math.max(0, Number(newDrawerMaxLimit) || 0);
    const maxCashLimit = maxLimitNum > 0 ? maxLimitNum : undefined;
    const currencySymbol =
      newDrawerCurrency === 'SAR' ? 'سعودي' : newDrawerCurrency === 'USD' ? 'دولار' : 'يمني';
    if (editingDrawer) {
      updateCashDrawer({
        ...editingDrawer,
        name: newDrawerName.trim(),
        location: newDrawerLocation.trim() || 'نقطة بيع',
        currentBalance: bal,
        assignedRole: newDrawerRole,
        maxCashLimit,
        currencyCode: newDrawerCurrency,
        currencySymbol,
        drawerType: newDrawerType,
      });
      setBanner({
        type: 'success',
        text: `تم تحديث بيانات الخزينة (${newDrawerName.trim()}) بنجاح.`,
      });
      setEditingDrawer(null);
    } else {
      const created = addCashDrawer({
        name: newDrawerName.trim(),
        location: newDrawerLocation.trim() || 'نقطة بيع فرعية',
        currencyCode: newDrawerCurrency,
        currencySymbol,
        drawerType: newDrawerType,
        openingBalance: bal,
        currentBalance: bal,
        assignedRole: newDrawerRole,
        maxCashLimit,
      });
      setSelectedDrawerId(created.id);
      setBanner({
        type: 'success',
        text: `تمت إضافة (${created.name}) بعملة ${currencySymbol} ورصيد افتتاحي ${bal.toLocaleString('en-US')} ${currencySymbol}.`,
      });
    }
    setNewDrawerName('');
    setNewDrawerLocation('');
    setNewDrawerOpening('0');
    setNewDrawerMaxLimit('');
    setNewDrawerCurrency('YER');
    setNewDrawerType('cash');
    setShowAddDrawer(false);
  };

  const fromTransferDrawer = cashDrawers.find((d) => d.id === fromDrawerId);
  const toTransferDrawer = cashDrawers.find((d) => d.id === toDrawerId);
  const fromTransferCurr = resolveDrawerCurr(fromTransferDrawer);
  const toTransferCurr = resolveDrawerCurr(toTransferDrawer);
  const isCrossCurrencyTransfer = Boolean(
    fromTransferDrawer && toTransferDrawer && fromTransferCurr !== toTransferCurr
  );
  const defaultTransferRate = useMemo(() => {
    if (!isCrossCurrencyTransfer) return 1;
    const fRate = Math.max(0.01, getCurrencyRateInYER(fromTransferCurr));
    const tRate = Math.max(0.01, getCurrencyRateInYER(toTransferCurr));
    if (toTransferCurr === 'YER') return fRate;
    if (fromTransferCurr === 'YER') return tRate;
    return Math.round((fRate / tRate) * 10000) / 10000;
  }, [isCrossCurrencyTransfer, fromTransferCurr, toTransferCurr, getCurrencyRateInYER]);

  const effectiveTransferRate =
    Number(transferExchangeRate) > 0 ? Number(transferExchangeRate) : defaultTransferRate;
  const previewReceivedAmount = useMemo(() => {
    const raw = Math.max(0, Number(transferAmount) || 0);
    if (raw <= 0) return 0;
    if (!isCrossCurrencyTransfer) return raw;
    if (toTransferCurr === 'YER') return Math.round(raw * effectiveTransferRate * 100) / 100;
    if (fromTransferCurr === 'YER') return Math.round((raw / effectiveTransferRate) * 100) / 100;
    return Math.round(raw * effectiveTransferRate * 100) / 100;
  }, [transferAmount, isCrossCurrencyTransfer, toTransferCurr, fromTransferCurr, effectiveTransferRate]);

  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = transferBetweenDrawers({
      fromDrawerId,
      toDrawerId,
      amount: Number(transferAmount) || 0,
      notes: transferNotes,
      exchangeRate: isCrossCurrencyTransfer ? effectiveTransferRate : undefined,
      referenceNumber: transferReferenceNumber.trim() || undefined,
    });
    setBanner({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setTransferAmount('');
      setTransferNotes('');
      setTransferReferenceNumber('');
      setTransferExchangeRate('');
      setShowTransfer(false);
    }
  };

  const handleCloseShiftSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDrawer) return;
    const rec = submitDailyClosure({
      drawerId: selectedDrawer.id,
      openingBalance: shiftMetrics.openingBalance,
      cashSalesTotal: shiftMetrics.cashSalesTotal,
      cashReceiptsTotal: shiftMetrics.cashReceiptsTotal,
      cashPaymentsTotal: shiftMetrics.cashPaymentsTotal,
      actualCountedBalance: actualCountedNum,
      notes: closureNotes.trim() || undefined,
    });
    if (rec) {
      setPreviewClosure(rec);
      setActualCountedInput('');
      setClosureNotes('');
      setBanner({
        type: 'success',
        text: `تم اعتماد إغلاق الوردية (${rec.closureNumber}) لخزينة ${rec.drawerName} بنجاح.`,
      });
    }
  };

  const buildClosureWhatsappHref = (rec: DailyClosureRecord) => {
    const statusText =
      rec.variance === 0
        ? 'مطابق تماماً (0)'
        : rec.variance > 0
        ? `زيادة (+${rec.variance.toLocaleString('en-US')})`
        : `عجز (${rec.variance.toLocaleString('en-US')})`;
    const text = `🧾 *تقرير إغلاق الوردية (Z-Report)* - ${storeSettings.storeName || 'تاجر سوفت'}
رقم التقفيل: ${rec.closureNumber}
التاريخ: ${rec.date} (${rec.closedAt})
الصندوق: ${rec.drawerName}
المسؤول: ${rec.closedByName}
-------------------------
رصيد الصباح: ${rec.openingBalance.toLocaleString('en-US')} ${rec.currencySymbol}
+ المبيعات النقدية: ${rec.cashSalesTotal.toLocaleString('en-US')} ${rec.currencySymbol}
+ سندات القبض: ${rec.cashReceiptsTotal.toLocaleString('en-US')} ${rec.currencySymbol}
- سندات الصرف: ${rec.cashPaymentsTotal.toLocaleString('en-US')} ${rec.currencySymbol}
-------------------------
المفترض بالصندوق: ${rec.expectedBalance.toLocaleString('en-US')} ${rec.currencySymbol}
الجرد الفعلي: ${rec.actualCountedBalance.toLocaleString('en-US')} ${rec.currencySymbol}
الفارق: ${statusText}`;
    return `https://wa.me/?text=${encodeURIComponent(text)}`;
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto pb-24">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="hover:text-emerald-600 flex items-center gap-1 cursor-pointer"
            >
              <span>الرئيسية</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span>/</span>
            <span className="font-semibold text-slate-700 dark:text-slate-300">
              الخزائن وإغلاق الوردية
            </span>
          </div>
          <div className="flex items-center gap-2.5 mt-1.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs shrink-0">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                إدارة الخزائن المتعددة وإغلاق الوردية (Z-Report)
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                متابعة أكثر من صندوق وخزينة، التحويل النقدي الداخلي، والجرد اليومي لمنع العجز والسرقة
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
            <span className="text-slate-500 dark:text-slate-400 block text-[10px]">
              إجمالي المكافئ بكل الصناديق ({cashDrawers.length})
            </span>
            <span className="font-mono font-black text-sm text-emerald-600 dark:text-emerald-400 tabular-nums">
              {Math.round(totalDrawersLiquidity).toLocaleString('en-US')} يمني
            </span>
          </div>

          <button
            type="button"
            onClick={() => openModal('quickExchangeRate')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
            <span>تحديث أسعار الصرف السريع</span>
          </button>

          {cashDrawers.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                setTransferExchangeRate('');
                setShowTransfer((v) => !v);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>تحويل بين الخزائن</span>
            </button>
          )}

          <button
            type="button"
            onClick={() =>
              openWorkspaceNode({
                id: 'tab-finance-transfers',
                label: 'التحويل بين الصناديق والحسابات',
                tab: 'vouchers',
                treeNodeId: 'finance:transfers',
                subConfig: { vouchersSubView: 'transfer' },
              })
            }
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>تحويل صناديق وحسابات</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingDrawer(null);
              setNewDrawerName('');
              setNewDrawerLocation('');
              setNewDrawerOpening('0');
              setNewDrawerMaxLimit('');
              setNewDrawerCurrency('YER');
              setNewDrawerType('cash');
              setShowAddDrawer((v) => !v);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>خزينة / بنك جديد</span>
          </button>
        </div>
      </div>

      {/* Three-Currency Cash Box Ledger */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-sm text-slate-900 dark:text-white">
                سجل أرصدة الصناديق بالعملات الثلاث (يمني · سعودي · دولار)
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                متابعة النقدية المتوفرة في الصناديق لكل عملة على حدة دون دمج ومعادلها بالريال اليمني
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => openModal('quickExchangeRate')}
            className="text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
          >
            تعديل أسعار الصرف اليومية ←
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {threeCurrencyCashLedger.map((b) => {
            const currObj = currencies.find((c) => c.code === b.code);
            const isLocked = Boolean(currObj?.isRateLocked);
            return (
            <div
              key={b.code}
              className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/50 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900 dark:text-white">{b.name}</span>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[11px] font-bold text-teal-700 dark:text-teal-400">
                    {b.code}
                  </span>
                  {b.code !== 'YER' && (
                    <button
                      type="button"
                      onClick={() => toggleCurrencyRateLock(b.code)}
                      className={`p-1 rounded-md cursor-pointer transition-colors ${
                        isLocked
                          ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                          : 'bg-slate-200/70 dark:bg-slate-700 text-slate-500 hover:text-amber-600'
                      }`}
                      title={isLocked ? 'مقفول: فك قفل سعر الصرف (#36)' : 'قفل سعر الصرف (#36)'}
                    >
                      {isLocked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
              <div className="font-mono font-black text-lg text-slate-950 dark:text-white tabular-nums">
                {b.net.toLocaleString('en-US', { maximumFractionDigits: 2 })} {b.symbol}
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1 border-t border-slate-200/70 dark:border-slate-700/70">
                <span>وارد: {b.inflows.toLocaleString('en-US')}</span>
                <span>منصرف: {b.outflows.toLocaleString('en-US')}</span>
                <span className="font-mono font-semibold">
                  ≈ {Math.round(b.net * b.rate).toLocaleString('en-US')} ر.ي
                </span>
              </div>
            </div>
            );
          })}
        </div>
      </div>

      {/* Inline Status Banner */}
      {banner && (
        <div
          role="alert"
          className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 text-xs font-bold ${
            banner.type === 'success'
              ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Optional Form: Add New Drawer */}
      {showAddDrawer && (
        <form
          onSubmit={handleAddDrawerSubmit}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4 sm:p-5 space-y-3 text-xs animate-in fade-in"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white">
              {editingDrawer ? `تعديل بيانات الخزينة (${editingDrawer.name})` : 'إضافة صندوق أو خزينة جديدة'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setShowAddDrawer(false);
                setEditingDrawer(null);
              }}
              className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                اسم الصندوق / البنك / الصرافة *
              </label>
              <input
                type="text"
                value={newDrawerName}
                onChange={(e) => setNewDrawerName(e.target.value)}
                placeholder="مثال: صندوق السعودي أو بنك الكريمي"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                العملة الأساسية للصندوق *
              </label>
              <select
                value={newDrawerCurrency}
                onChange={(e) => setNewDrawerCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
              >
                <option value="YER">ريال يمني (YER)</option>
                <option value="SAR">ريال سعودي (SAR)</option>
                <option value="USD">دولار أمريكي (USD)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                نوع الحساب المالي
              </label>
              <select
                value={newDrawerType}
                onChange={(e) => setNewDrawerType(e.target.value as 'cash' | 'bank' | 'exchange')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
              >
                <option value="cash">صندوق نقدي (كاش)</option>
                <option value="bank">حساب بنكي</option>
                <option value="exchange">شركة صرافة / محفظة</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                الرصيد ({newDrawerCurrency === 'SAR' ? 'سعودي' : newDrawerCurrency === 'USD' ? 'دولار' : 'يمني'})
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={newDrawerOpening}
                onChange={(e) => setNewDrawerOpening(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                الموقع / الفرع / رقم الحساب
              </label>
              <input
                type="text"
                value={newDrawerLocation}
                onChange={(e) => setNewDrawerLocation(e.target.value)}
                placeholder="صالة المبيعات أو رقم حساب البنك"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                سقف الكاش الأعلى (#32)
              </label>
              <input
                type="number"
                min="0"
                value={newDrawerMaxLimit}
                onChange={(e) => setNewDrawerMaxLimit(e.target.value)}
                placeholder="اختياري (مثال 500000)"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                المسؤول المخصص
              </label>
              <select
                value={newDrawerRole}
                onChange={(e) => setNewDrawerRole(e.target.value as StaffRoleKey)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="cashier">كاشير / بائع</option>
                <option value="admin">مدير النظام</option>
                <option value="accountant">محاسب مالي</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setShowAddDrawer(false);
                setEditingDrawer(null);
              }}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
            >
              {editingDrawer ? 'حفظ التعديلات' : 'حفظ وإضافة الخزينة'}
            </button>
          </div>
        </form>
      )}

      {/* Optional Form: Inter-Drawer Cash Transfer */}
      {showTransfer && (
        <form
          onSubmit={handleTransferSubmit}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-sky-200 dark:border-sky-800 p-4 sm:p-5 space-y-3 text-xs animate-in fade-in"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-sky-600" />
              <span>تحويل نقدي بين الصناديق والخزائن</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowTransfer(false)}
              className="p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                من خزينة / حساب (المصدر):
              </label>
              <select
                value={fromDrawerId}
                onChange={(e) => {
                  setFromDrawerId(e.target.value);
                  setTransferExchangeRate('');
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {cashDrawers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.currentBalance.toLocaleString('en-US')} {d.currencySymbol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                إلى خزينة / حساب (المستلم):
              </label>
              <select
                value={toDrawerId}
                onChange={(e) => {
                  setToDrawerId(e.target.value);
                  setTransferExchangeRate('');
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {cashDrawers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.currentBalance.toLocaleString('en-US')} {d.currencySymbol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                المبلغ المحول ({fromTransferDrawer?.currencySymbol || 'يمني'}) *
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={transferAmount}
                onChange={(e) => setTransferAmount(e.target.value)}
                placeholder="مثال: 25000"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                البيان / السبب
              </label>
              <input
                type="text"
                value={transferNotes}
                onChange={(e) => setTransferNotes(e.target.value)}
                placeholder="تغذية الصندوق أو مصارفة عملة"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">
                رقم المرجع / الحوالة (اختياري)
              </label>
              <input
                type="text"
                value={transferReferenceNumber}
                onChange={(e) => setTransferReferenceNumber(e.target.value)}
                placeholder="مثال: TRF-8841 أو رقم الحوالة"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
              />
            </div>
          </div>

          {isCrossCurrencyTransfer && (
            <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block font-bold text-sky-900 dark:text-sky-200 mb-1">
                  سعر الصرف ({fromTransferCurr} ⇄ {toTransferCurr})
                </label>
                <input
                  type="number"
                  min="0.0001"
                  step="any"
                  value={transferExchangeRate || String(defaultTransferRate)}
                  onChange={(e) => setTransferExchangeRate(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
              <div className="text-xs">
                <span className="text-slate-500 dark:text-slate-400 block">
                  المبلغ المستلم التقديري في ({toTransferDrawer?.name}):
                </span>
                <span className="font-mono font-black text-base text-sky-700 dark:text-sky-300 tabular-nums">
                  {previewReceivedAmount.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
                  {toTransferDrawer?.currencySymbol}
                </span>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer"
            >
              تنفيذ التحويل وتوليد قيد محاسبي
            </button>
          </div>
        </form>
      )}

      {/* Drawers Currency Filter + Cards Grid */}
      {cashDrawers.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold">
            {(
              [
                { id: 'all', label: `كافة الصناديق (${cashDrawers.length})` },
                { id: 'YER', label: 'يمني (YER)' },
                { id: 'SAR', label: 'سعودي (SAR)' },
                { id: 'USD', label: 'دولار (USD)' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDrawerCurrencyFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                  drawerCurrencyFilter === opt.id
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Drawers Cards Selector or Clean Slate Empty Card */}
      {cashDrawers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center mx-auto">
            <Wallet className="w-6 h-6" />
          </div>
          <h3 className="font-bold text-base text-slate-900 dark:text-white">
            لا توجد خزائن أو صناديق نقدية مضافة بعد
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            ابدأ بإنشاء أول صندوق أو خزينة نقدية لمحلك لتسجيل المبيعات والسندات ومراقبة إغلاق الورديات اليومية.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingDrawer(null);
              setShowAddDrawer(true);
            }}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة أول خزينة / صندوق (+)</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {cashDrawers
            .filter((d) => drawerCurrencyFilter === 'all' || resolveDrawerCurr(d) === drawerCurrencyFilter)
            .map((drawer) => {
            const isSelected = drawer.id === selectedDrawer?.id;
            const dCurr = resolveDrawerCurr(drawer);
            const typeLabel =
              drawer.drawerType === 'bank'
                ? 'حساب بنكي'
                : drawer.drawerType === 'exchange'
                ? 'شركة صرافة'
                : 'صندوق نقدي';
            return (
              <div
                key={drawer.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedDrawerId(drawer.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedDrawerId(drawer.id);
                }}
                className={`text-right p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/30 shadow-sm'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2 w-full">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                        {drawer.name}
                      </h3>
                      <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300">
                        {dCurr}
                      </span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                        {typeLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {drawer.location}
                    </p>
                  </div>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        isSelected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isSelected ? 'قيد الجرد' : 'نشط'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStartEditDrawer(drawer)}
                      className="p-1 rounded-md text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer"
                      title="تعديل الخزينة"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {confirmDeleteDrawerId === drawer.id ? (
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            deleteCashDrawer(drawer.id);
                            setConfirmDeleteDrawerId(null);
                            setBanner({ type: 'success', text: `تم حذف الخزينة "${drawer.name}".` });
                          }}
                          className="px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteDrawerId(null)}
                          className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteDrawerId(drawer.id)}
                        className="p-1 rounded-md text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="حذف الخزينة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-slate-100 dark:border-slate-800 w-full">
                  <div>
                    <span className="text-[10px] text-slate-400 block">الرصيد الدفتري الحالي</span>
                    <span className="font-mono font-black text-base text-slate-900 dark:text-white tabular-nums">
                      {drawer.currentBalance.toLocaleString('en-US')} {drawer.currencySymbol}
                    </span>
                    {drawer.maxCashLimit && drawer.maxCashLimit > 0 && (
                      <span className="text-[10px] text-slate-500 block font-mono tabular-nums">
                        السقف: {drawer.maxCashLimit.toLocaleString('en-US')}
                      </span>
                    )}
                  </div>
                  <div className="text-left text-[10px] text-slate-400 flex items-center gap-1">
                    <UserCheck className="w-3 h-3 text-emerald-600" />
                    <span>
                      {drawer.lastClosedDate ? `آخر تقفيل: ${drawer.lastClosedDate}` : 'وردية مفتوحة'}
                    </span>
                  </div>
                </div>

                {drawer.maxCashLimit && drawer.maxCashLimit > 0 && drawer.currentBalance > drawer.maxCashLimit && (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="mt-1 p-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="font-bold text-amber-800 dark:text-amber-200 tabular-nums">
                      فائض سقف (+{(drawer.currentBalance - drawer.maxCashLimit).toLocaleString('en-US')})
                    </span>
                    {cashDrawers.length >= 2 && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = transferExcessDrawerToVault(drawer.id);
                          setBanner({ type: res.ok ? 'success' : 'error', text: res.message });
                        }}
                        className="px-2 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        ترحيل الفائض للخزينة
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Main Split: Daily Closure Calculation Form + Recent Z-Reports */}
      {selectedDrawer && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left / Right Column (7 cols): Daily Closure Panel */}
        <form
          id="daily-closure-section"
          onSubmit={handleCloseShiftSubmit}
          className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="font-black text-base text-slate-900 dark:text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-600" />
                <span>إغلاق الوردية والتقفيل اليومي — {selectedDrawer.name}</span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                مقارنة الجرد النقدي الفعلي بالرصيد المفترض وجوده حسب حركة المبيعات والسندات
              </p>
            </div>
            <span className="text-[11px] font-mono font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
              {today}
            </span>
          </div>

          {/* 4 Formula Breakdown Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
              <span className="text-[10px] text-slate-500 block">رصيد الصباح</span>
              <span className="font-mono font-black text-sm text-slate-900 dark:text-white tabular-nums">
                {shiftMetrics.openingBalance.toLocaleString('en-US')}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900">
              <span className="text-[10px] text-emerald-700 dark:text-emerald-300 flex items-center gap-1">
                <TrendingUp className="w-3 h-3" />
                <span>+ مبيعات نقدية</span>
              </span>
              <span className="font-mono font-black text-sm text-emerald-700 dark:text-emerald-300 tabular-nums">
                {shiftMetrics.cashSalesTotal.toLocaleString('en-US')}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-900">
              <span className="text-[10px] text-sky-700 dark:text-sky-300 flex items-center gap-1">
                <ArrowDownLeft className="w-3 h-3" />
                <span>+ سندات القبض</span>
              </span>
              <span className="font-mono font-black text-sm text-sky-700 dark:text-sky-300 tabular-nums">
                {shiftMetrics.cashReceiptsTotal.toLocaleString('en-US')}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900">
              <span className="text-[10px] text-rose-700 dark:text-rose-300 flex items-center gap-1">
                <ArrowUpRight className="w-3 h-3" />
                <span>- سندات الصرف</span>
              </span>
              <span className="font-mono font-black text-sm text-rose-700 dark:text-rose-300 tabular-nums">
                {shiftMetrics.cashPaymentsTotal.toLocaleString('en-US')}
              </span>
            </div>
          </div>

          {/* Expected Cash Result Banner */}
          <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-[11px] text-slate-400 block">
                المبلغ المفترض وجوده في الصندوق (رصيد الصباح + المبيعات والقبض - الصرف):
              </span>
              <span className="text-xl font-black font-mono text-emerald-400 tabular-nums">
                {shiftMetrics.expectedBalance.toLocaleString('en-US')}{' '}
                <span className="text-xs font-sans">{selectedDrawer?.currencySymbol || 'يمني'}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowDenomHelper((v) => !v)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-amber-300 cursor-pointer"
            >
              <Calculator className="w-4 h-4" />
              <span>حاسبة عد الفئات النقدية</span>
            </button>
          </div>

          {/* Optional Denomination Counter Helper */}
          {showDenomHelper && (
            <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900 space-y-3 text-xs animate-in fade-in">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-800 dark:text-amber-200">
                  أدخل عدد الأوراق النقدية لكل فئة لحساب الجرد بدقة:
                </span>
                <button
                  type="button"
                  onClick={handleApplyDenominations}
                  className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                >
                  تطبيق المجموع
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {YER_DENOMINATIONS.map((denom) => (
                  <div
                    key={denom}
                    className="flex items-center justify-between gap-2 bg-white dark:bg-slate-900 p-2 rounded-lg border border-slate-200 dark:border-slate-700"
                  >
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                      {denom}
                    </span>
                    <input
                      type="number"
                      min="0"
                      placeholder="0"
                      value={denomCounts[denom] || ''}
                      onChange={(e) =>
                        setDenomCounts((prev) => ({ ...prev, [denom]: e.target.value }))
                      }
                      className="w-16 text-center px-1.5 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Actual Counted Cash Input + Variance */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الجرد النقدي الفعلي داخل الصندوق الآن:
              </label>
              <input
                type="number"
                min="0"
                value={actualCountedInput}
                onChange={(e) => setActualCountedInput(e.target.value)}
                placeholder={String(shiftMetrics.expectedBalance)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-black text-base tabular-nums focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                الفارق (العجز أو الزيادة):
              </label>
              <div
                className={`px-3.5 py-2.5 rounded-xl border font-mono font-black text-base tabular-nums flex items-center justify-between ${
                  variance === 0
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : variance < 0
                    ? 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300'
                }`}
              >
                <span>
                  {variance > 0 ? `+${variance.toLocaleString('en-US')}` : variance.toLocaleString('en-US')}
                </span>
                <span className="text-xs font-sans font-bold">
                  {variance === 0 ? 'مطابق 100%' : variance < 0 ? 'عجز نقدي' : 'زيادة نقدية'}
                </span>
              </div>
            </div>
          </div>

          <div className="text-xs">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              ملاحظات أمين الصندوق / المحاسب عند التقفيل:
            </label>
            <input
              type="text"
              value={closureNotes}
              onChange={(e) => setClosureNotes(e.target.value)}
              placeholder="مثال: تسليم عهدة الوردية الصباحية بالكامل دون عجز..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-99 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
          >
            <CheckCircle2 className="w-5 h-5" />
            <span>اعتماد وإغلاق الوردية الآن وإصدار تقرير Z-Report</span>
          </button>
        </form>

        {/* Right Column (5 cols): Closures Archive */}
        <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-3">
            <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <History className="w-4 h-4 text-sky-600" />
              <span>سجل تقفيلات الورديات السابقة ({dailyClosures.length})</span>
            </h3>
          </div>

          {/* #39 ملخص تدقيق العجز والزيادة عبر التقفيلات التاريخية */}
          {dailyClosures.length > 0 && (() => {
            const totalShortage = dailyClosures
              .filter((c) => c.variance < 0)
              .reduce((s, c) => s + Math.abs(c.variance), 0);
            const totalSurplus = dailyClosures
              .filter((c) => c.variance > 0)
              .reduce((s, c) => s + c.variance, 0);
            const netVar = totalSurplus - totalShortage;
            return (
              <div className="grid grid-cols-3 gap-2 mb-3 text-[11px]">
                <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800">
                  <span className="text-rose-700 dark:text-rose-300 block">إجمالي العجز</span>
                  <strong className="font-mono font-black text-rose-700 dark:text-rose-300 tabular-nums">
                    -{totalShortage.toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800">
                  <span className="text-amber-700 dark:text-amber-300 block">إجمالي الزيادة</span>
                  <strong className="font-mono font-black text-amber-700 dark:text-amber-300 tabular-nums">
                    +{totalSurplus.toLocaleString('en-US')}
                  </strong>
                </div>
                <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-slate-500 block">صافي الفوارق</span>
                  <strong className={`font-mono font-black tabular-nums ${netVar < 0 ? 'text-rose-600' : netVar > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                    {netVar > 0 ? `+${netVar.toLocaleString('en-US')}` : netVar.toLocaleString('en-US')}
                  </strong>
                </div>
              </div>
            );
          })()}

          <div className="space-y-3 overflow-y-auto max-h-[460px]">
            {dailyClosures.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500">
                لا توجد سجلات تقفيل سابقة بعد
              </div>
            ) : (
              dailyClosures.map((cls) => (
                <div
                  key={cls.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <span className="font-mono font-black text-slate-900 dark:text-white">
                        {cls.closureNumber}
                      </span>
                      <span className="text-[11px] text-slate-500 mr-2">
                        {cls.drawerName}
                      </span>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        cls.variance === 0
                          ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                          : cls.variance < 0
                          ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                          : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      {cls.variance === 0
                        ? 'مطابق'
                        : cls.variance < 0
                        ? `عجز ${cls.variance.toLocaleString('en-US')}`
                        : `زيادة +${cls.variance.toLocaleString('en-US')}`}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-slate-400">المفترض: </span>
                      <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {cls.expectedBalance.toLocaleString('en-US')}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400">الفعلي: </span>
                      <strong className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {cls.actualCountedBalance.toLocaleString('en-US')} {cls.currencySymbol}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/70 text-[11px]">
                    <span className="text-slate-400">
                      {cls.date} · {cls.closedByName}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <a
                        href={buildClosureWhatsappHref(cls)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-1"
                      >
                        <Send className="w-3 h-3" />
                        <span>واتساب</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => setPreviewClosure(cls)}
                        className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-white font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        <span>طباعة</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      )}

      {/* Z-Report Printable Modal */}
      {previewClosure && (
        <div className="print-modal-root fixed inset-0 z-60 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
          <div className="print-modal-card bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between print:hidden">
              <span className="font-bold text-xs text-slate-900 dark:text-white">
                تقرير إغلاق الوردية ({previewClosure.closureNumber})
              </span>
              <div className="flex items-center gap-1.5">
                <a
                  href={buildClosureWhatsappHref(previewClosure)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>واتساب</span>
                </a>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewClosure(null)}
                  className="p-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 bg-white text-slate-950 space-y-3 text-xs font-sans">
              <div className="text-center border-b-2 border-dashed border-slate-800 pb-3 space-y-1">
                <div className="font-black text-base">
                  {storeSettings.storeName || 'تاجر سوفت ERP'}
                </div>
                <div className="inline-block border-2 border-slate-900 px-4 py-1 rounded font-black text-xs bg-slate-50">
                  تقرير إغلاق الوردية (Z-Report)
                </div>
                <div className="font-mono text-[11px] text-slate-600">
                  {previewClosure.closureNumber} · {previewClosure.date} {previewClosure.closedAt}
                </div>
              </div>

              <div className="space-y-1.5 border-b border-dashed border-slate-400 pb-2.5">
                <div className="flex justify-between">
                  <span className="font-bold">الصندوق / الخزينة:</span>
                  <span>{previewClosure.drawerName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-bold">أمين الصندوق المسؤول:</span>
                  <span>{previewClosure.closedByName}</span>
                </div>
              </div>

              <div className="space-y-1.5 font-mono border-b border-dashed border-slate-400 pb-2.5 tabular-nums">
                <div className="flex justify-between">
                  <span className="font-sans font-bold">رصيد الصباح:</span>
                  <span>{previewClosure.openingBalance.toLocaleString('en-US')}</span>
                </div>
                <div className="flex justify-between text-emerald-700">
                  <span className="font-sans font-bold">+ المبيعات النقدية:</span>
                  <span>{previewClosure.cashSalesTotal.toLocaleString('en-US')}</span>
                </div>
                <div className="flex justify-between text-sky-700">
                  <span className="font-sans font-bold">+ سندات القبض:</span>
                  <span>{previewClosure.cashReceiptsTotal.toLocaleString('en-US')}</span>
                </div>
                <div className="flex justify-between text-rose-700">
                  <span className="font-sans font-bold">- سندات الصرف:</span>
                  <span>{previewClosure.cashPaymentsTotal.toLocaleString('en-US')}</span>
                </div>
              </div>

              <div className="p-3 bg-slate-100 rounded-lg space-y-1.5 font-mono tabular-nums border border-slate-300">
                <div className="flex justify-between">
                  <span className="font-sans font-bold">المبلغ المفترض:</span>
                  <span className="font-bold">
                    {previewClosure.expectedBalance.toLocaleString('en-US')} {previewClosure.currencySymbol}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-black">
                  <span className="font-sans">الجرد النقدي الفعلي:</span>
                  <span>
                    {previewClosure.actualCountedBalance.toLocaleString('en-US')} {previewClosure.currencySymbol}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-1 font-black">
                  <span className="font-sans">الفارق (عجز / زيادة):</span>
                  <span>
                    {previewClosure.variance > 0
                      ? `+${previewClosure.variance.toLocaleString('en-US')}`
                      : previewClosure.variance.toLocaleString('en-US')}{' '}
                    {previewClosure.currencySymbol}
                  </span>
                </div>
              </div>

              {previewClosure.notes && (
                <div className="text-[11px] text-slate-600">
                  <strong>ملاحظات:</strong> {previewClosure.notes}
                </div>
              )}

              <div className="pt-5 grid grid-cols-2 gap-4 text-center text-[11px] font-bold">
                <div className="border-t border-slate-400 pt-1">توقيع الكاشير</div>
                <div className="border-t border-slate-400 pt-1">اعتماد المدير</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
