import React, { useState, useMemo, useEffect } from 'react';
import {
  ClipboardCheck,
  PackageX,
  CalendarX2,
  Plus,
  Save,
  CheckCheck,
  ShieldCheck,
  Trash2,
  Search,
  Printer,
  Share2,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  BookOpen,
  Lock,
  AlertCircle,
  CheckCircle2,
  ScanLine,
  X,
  MessageCircle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CurrencyCode,
  ProductItem,
  StockAdjustmentMode,
  StockAdjustmentVoucher,
  StockAdjustmentVoucherLine,
} from '../../types';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { QuickProductSearchModal } from '../modals/QuickProductSearchModal';
import { BarcodeScannerModal } from '../modals/BarcodeScannerModal';
import {
  buildPrintableHtmlDocument,
  buildWhatsappShareHref,
  shareProfessionalDocument,
} from '../../utils/pdfShare';
import { tafqeet } from '../../utils/tafqeet';

export const StockAdjustmentScreen: React.FC = () => {
  const {
    products,
    warehouses,
    currencies,
    stockAdjustmentVouchers,
    saveStockAdjustmentVoucher,
    postOrApproveStockAdjustment,
    deleteStockAdjustmentVoucher,
    getCurrencyRateInYER,
    storeSettings,
    securitySettings,
    stockAdjustmentInitialMode,
    setStockAdjustmentInitialMode,
    openModal,
    branches,
    activeBranch,
    getBranchDefaultWarehouseId,
  } = useApp();

  const [selectedVoucherId, setSelectedVoucherId] = useState<string | null>(null);
  const selectedVoucher = useMemo(
    () => stockAdjustmentVouchers.find((v) => v.id === selectedVoucherId) || null,
    [stockAdjustmentVouchers, selectedVoucherId]
  );
  const isLocked = Boolean(
    selectedVoucher && (selectedVoucher.isLocked || selectedVoucher.postingStatus === 'approved')
  );

  // Header fields
  const [mode, setMode] = useState<StockAdjustmentMode>(
    () => stockAdjustmentInitialMode || 'audit_variance'
  );
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [warehouseId, setWarehouseId] = useState<string>(() => getBranchDefaultWarehouseId() || warehouses[0]?.id || 'wh-main');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');
  const [branchName, setBranchName] = useState<string>(
    () =>
      activeBranch?.name ||
      storeSettings.defaultBranchName ||
      (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );

  useEffect(() => {
    if (selectedVoucherId) return;
    setBranchName(activeBranch.name);
    setWarehouseId(getBranchDefaultWarehouseId(activeBranch.id));
  }, [activeBranch.id, activeBranch.name, selectedVoucherId]);

  // Lines
  const [lines, setLines] = useState<StockAdjustmentVoucherLine[]>([]);

  // Modals & UI feedback
  const [isProductLookupOpen, setIsProductLookupOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const [searchFilterQuery, setSearchFilterQuery] = useState('');
  const [searchModeFilter, setSearchModeFilter] = useState<'all' | StockAdjustmentMode>('all');
  const [printPreviewVoucher, setPrintPreviewVoucher] = useState<StockAdjustmentVoucher | null>(null);
  const [paperSize, setPaperSize] = useState<'A4' | '80mm'>('A4');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (stockAdjustmentInitialMode) {
      setSelectedVoucherId(null);
      setMode(stockAdjustmentInitialMode);
      setLines([]);
      setNotes('');
      setReferenceNumber('');
      setConfirmDelete(false);
      setStockAdjustmentInitialMode(null);
    }
  }, [stockAdjustmentInitialMode, setStockAdjustmentInitialMode]);

  const loadVoucherIntoForm = (v: StockAdjustmentVoucher) => {
    setSelectedVoucherId(v.id);
    setMode(v.mode);
    setDate(v.date);
    setWarehouseId(v.warehouseId);
    setReferenceNumber(v.referenceNumber || '');
    setCurrencyCode(v.currencyCode || 'YER');
    setExchangeRate(v.exchangeRate || 1);
    setNotes(v.notes || '');
    setBranchName(
      v.branchName ||
        storeSettings.defaultBranchName ||
        (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
    );
    setFiscalYear(
      v.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString()
    );
    setLines(v.lines.map((l) => ({ ...l })));
    setConfirmDelete(false);
    setFeedback(null);
  };

  const handleResetNew = () => {
    setSelectedVoucherId(null);
    setDate(new Date().toISOString().split('T')[0]);
    setBranchName(activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي');
    setWarehouseId(getBranchDefaultWarehouseId() || warehouses[0]?.id || 'wh-main');
    setReferenceNumber('');
    setCurrencyCode('YER');
    setExchangeRate(1);
    setNotes('');
    setLines([]);
    setConfirmDelete(false);
    setFeedback(null);
  };

  const currSymbol =
    currencyCode === 'SAR' ? 'ر.س' : currencyCode === 'USD' ? '$' : 'ر.ي';
  const effectiveRate =
    currencyCode === 'YER' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrencyCode(next);
    setExchangeRate(next === 'YER' ? 1 : getCurrencyRateInYER(next));
  };

  const nextDocNumberPreview = useMemo(() => {
    if (selectedVoucher) return selectedVoucher.docNumber;
    const prefix = mode === 'audit_variance' ? 'ADJ' : 'DMG';
    return `${prefix}-${fiscalYear}-${String(stockAdjustmentVouchers.length + 101).padStart(4, '0')}`;
  }, [selectedVoucher, mode, fiscalYear, stockAdjustmentVouchers.length]);

  const computeLineValues = (
    line: StockAdjustmentVoucherLine,
    targetMode: StockAdjustmentMode
  ): StockAdjustmentVoucherLine => {
    const factor = Math.max(1, line.unitFactor || 1);
    const varianceQty =
      targetMode === 'audit_variance'
        ? Math.round((line.actualQty - line.bookQty) * 1000) / 1000
        : -Math.abs(line.actualQty);
    const varianceBaseQty = Math.round(varianceQty * factor * 1000) / 1000;
    const totalValueYER = Math.round(Math.abs(varianceBaseQty) * line.unitCostYER * 100) / 100;
    return {
      ...line,
      varianceQty,
      varianceBaseQty,
      totalValueYER,
    };
  };

  const handleModeChange = (nextMode: StockAdjustmentMode) => {
    setMode(nextMode);
    setLines((prev) => prev.map((l) => computeLineValues(l, nextMode)));
  };

  const handleAddProduct = (prod: ProductItem) => {
    if (selectedVoucher) {
      setFeedback({ ok: false, text: 'اضغط "جديد" أولاً لإنشاء سند تسوية جديد أو أضف قبل الحفظ.' });
      return;
    }
    const alreadyIdx = lines.findIndex((l) => l.productId === prod.id);
    if (alreadyIdx !== -1) {
      setLines((prev) =>
        prev.map((l, idx) => {
          if (idx !== alreadyIdx) return l;
          const updated = { ...l, actualQty: l.actualQty + 1 };
          return computeLineValues(updated, mode);
        })
      );
      return;
    }

    const baseUnit = prod.units?.[0]?.name || prod.unit || 'حبة';
    const baseFactor = prod.units?.[0]?.conversionFactor || 1;
    const bookInUnit = Math.round((prod.quantity / baseFactor) * 1000) / 1000;
    const defaultActual = mode === 'audit_variance' ? bookInUnit : 1;

    const newLine = computeLineValues(
      {
        productId: prod.id,
        productName: prod.name,
        barcode: prod.barcode,
        unit: baseUnit,
        unitFactor: baseFactor,
        bookQty: bookInUnit,
        actualQty: defaultActual,
        varianceQty: 0,
        varianceBaseQty: 0,
        unitCostYER: prod.costPrice || 0,
        totalValueYER: 0,
        reason:
          mode === 'waste_damage'
            ? 'تلف / كسر مخزني'
            : mode === 'expiry_writeoff'
            ? 'انتهاء الصلاحية'
            : 'فارق جرد مخزني',
      },
      mode
    );
    setLines((prev) => [...prev, newLine]);
  };

  const handleScanBarcode = (code: string) => {
    const q = code.trim().toLowerCase();
    const match = products.find(
      (p) =>
        p.barcode.toLowerCase() === q ||
        p.additionalBarcodes?.some((b) => b.toLowerCase() === q) ||
        p.units?.some((u) => u.barcode?.toLowerCase() === q)
    );
    if (match) {
      handleAddProduct(match);
      setIsScannerOpen(false);
    } else {
      setFeedback({ ok: false, text: `لم يتم العثور على صنف بالباركود (${code}).` });
    }
  };

  const handleUpdateLineUnit = (index: number, unitName: string) => {
    setLines((prev) =>
      prev.map((l, idx) => {
        if (idx !== index) return l;
        const prod = products.find((p) => p.id === l.productId);
        const unitObj = prod?.units?.find((u) => u.name === unitName);
        const factor = unitObj?.conversionFactor || 1;
        const bookInUnit = prod ? Math.round((prod.quantity / factor) * 1000) / 1000 : l.bookQty;
        return computeLineValues(
          { ...l, unit: unitName, unitFactor: factor, bookQty: bookInUnit },
          mode
        );
      })
    );
  };

  const handleUpdateLineField = (
    index: number,
    patch: Partial<Pick<StockAdjustmentVoucherLine, 'actualQty' | 'reason' | 'unitCostYER'>>
  ) => {
    setLines((prev) =>
      prev.map((l, idx) => {
        if (idx !== index) return l;
        return computeLineValues({ ...l, ...patch }, mode);
      })
    );
  };

  const handleRemoveLine = (index: number) => {
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  };

  const summary = useMemo(() => {
    let totalPlusBase = 0;
    let totalMinusBase = 0;
    let totalValYER = 0;
    lines.forEach((l) => {
      if (l.varianceBaseQty > 0) totalPlusBase += l.varianceBaseQty;
      if (l.varianceBaseQty < 0) totalMinusBase += Math.abs(l.varianceBaseQty);
      totalValYER += Math.abs(l.totalValueYER);
    });
    totalValYER = Math.round(totalValYER * 100) / 100;
    const totalValCurr = Math.round((totalValYER / effectiveRate) * 100) / 100;
    return {
      totalPlusBase: Math.round(totalPlusBase * 1000) / 1000,
      totalMinusBase: Math.round(totalMinusBase * 1000) / 1000,
      totalValYER,
      totalValCurr,
    };
  }, [lines, effectiveRate]);

  const handleSave = (postingStatus: 'draft' | 'posted' | 'approved') => {
    if (selectedVoucher) {
      if (selectedVoucher.postingStatus === 'draft' && postingStatus !== 'draft') {
        const res = postOrApproveStockAdjustment(selectedVoucher.id, postingStatus);
        setFeedback({ ok: res.ok, text: res.message });
        return;
      }
      if (selectedVoucher.postingStatus === 'posted' && postingStatus === 'approved') {
        const res = postOrApproveStockAdjustment(selectedVoucher.id, 'approved');
        setFeedback({ ok: res.ok, text: res.message });
        return;
      }
      setFeedback({ ok: false, text: 'لإنشاء سند تسوية جديد اضغط زر "جديد".' });
      return;
    }

    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    const res = saveStockAdjustmentVoucher({
      mode,
      date,
      warehouseId,
      referenceNumber: referenceNumber.trim() || undefined,
      currencyCode,
      exchangeRate: effectiveRate,
      notes: notes.trim() || undefined,
      postingStatus,
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name,
      fiscalYear,
      lines,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && res.voucher) {
      setSelectedVoucherId(res.voucher.id);
    }
  };

  const handleDelete = () => {
    if (!selectedVoucher) return;
    const res = deleteStockAdjustmentVoucher(selectedVoucher.id);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      handleResetNew();
    }
    setConfirmDelete(false);
  };

  // Onyx Record Navigation
  const currentIdx = selectedVoucherId
    ? stockAdjustmentVouchers.findIndex((v) => v.id === selectedVoucherId)
    : -1;
  const goFirst = () => {
    if (stockAdjustmentVouchers.length > 0) loadVoucherIntoForm(stockAdjustmentVouchers[0]);
  };
  const goLast = () => {
    if (stockAdjustmentVouchers.length > 0)
      loadVoucherIntoForm(stockAdjustmentVouchers[stockAdjustmentVouchers.length - 1]);
  };
  const goPrev = () => {
    if (stockAdjustmentVouchers.length === 0) return;
    const nextI = currentIdx === -1 ? 0 : Math.min(stockAdjustmentVouchers.length - 1, currentIdx + 1);
    loadVoucherIntoForm(stockAdjustmentVouchers[nextI]);
  };
  const goNext = () => {
    if (stockAdjustmentVouchers.length === 0) return;
    const nextI = currentIdx <= 0 ? 0 : currentIdx - 1;
    loadVoucherIntoForm(stockAdjustmentVouchers[nextI]);
  };

  const filteredSearchList = useMemo(() => {
    const q = searchFilterQuery.trim().toLowerCase();
    return stockAdjustmentVouchers.filter((v) => {
      if (searchModeFilter !== 'all' && v.mode !== searchModeFilter) return false;
      if (!q) return true;
      return (
        v.docNumber.toLowerCase().includes(q) ||
        v.warehouseName.toLowerCase().includes(q) ||
        (v.referenceNumber || '').toLowerCase().includes(q) ||
        v.createdBy.toLowerCase().includes(q) ||
        (v.branchName || '').toLowerCase().includes(q) ||
        v.lines.some((l) => l.productName.toLowerCase().includes(q))
      );
    });
  }, [stockAdjustmentVouchers, searchFilterQuery, searchModeFilter]);

  const getModeTitle = (m: StockAdjustmentMode) => {
    if (m === 'waste_damage') return 'سند إتلاف وهالك مخزني';
    if (m === 'expiry_writeoff') return 'سند شطب منتهي الصلاحية';
    return 'سند تسوية جردية (زيادة / عجز)';
  };

  const buildPrintPayload = (v: StockAdjustmentVoucher) => ({
    title: getModeTitle(v.mode),
    subtitle: `رقم السند: ${v.docNumber} · الفرع: ${v.branchName || '01 - المركز الرئيسي'} · السنة المالية: ${v.fiscalYear || '2026'} · المستخدم: ${v.createdBy}`,
    storeName: storeSettings.storeName,
    storePhone: storeSettings.phone,
    storeAddress: storeSettings.address,
    warehouseName: v.warehouseName,
    currencyLabel: v.currencyCode === 'SAR' ? 'ريال سعودي' : v.currencyCode === 'USD' ? 'دولار' : 'ريال يمني',
    dateLabel: v.date,
    tableHeaders: ['#', 'الصنف', 'الوحدة', 'الرصيد الدفتري', 'الفعلي / الهالك', 'الفرق', 'القيمة (ر.ي)', 'السبب'],
    tableRows: v.lines.map((l, idx) => [
      String(idx + 1),
      l.productName,
      l.unit,
      String(l.bookQty),
      String(l.actualQty),
      l.varianceQty > 0 ? `+${l.varianceQty}` : String(l.varianceQty),
      l.totalValueYER.toLocaleString('en-US'),
      l.reason || '—',
    ]),
    summaryRows: [
      { label: 'عدد الأصناف', value: String(v.lines.length) },
      { label: 'الإجمالي المحاسبي (ر.ي)', value: `${v.totalValueYER.toLocaleString('en-US')} ر.ي` },
      { label: 'التفقيط', value: tafqeet(v.totalValueYER, 'ريال يمني') },
      { label: 'حالة السند', value: v.postingStatus === 'draft' ? 'مسودة' : v.postingStatus === 'approved' ? 'معتمد ومقفل' : 'مرحل' },
    ],
    footerNote: v.notes || `مستند مخزني رسمي — ${storeSettings.storeName}`,
    fileName: `stock-adj-${v.docNumber}`,
  });

  const handlePrintFromModal = (v: StockAdjustmentVoucher) => {
    if (paperSize === 'A4') {
      const html = buildPrintableHtmlDocument(buildPrintPayload(v));
      const w = window.open('', '_blank', 'width=920,height=720');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.focus();
        setTimeout(() => w.print(), 250);
      }
      return;
    }

    const thermalHtml = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><style>
      body{font-family:Tahoma,Arial,sans-serif;width:76mm;margin:0 auto;padding:8px;font-size:11px;color:#000}
      .center{text-align:center}.bold{font-weight:700}.line{border-top:1px dashed #000;margin:6px 0}
      table{width:100%;border-collapse:collapse;font-size:10px}th,td{padding:3px 2px;text-align:right;border-bottom:1px dotted #999}
    </style></head><body>
      <div class="center bold">${storeSettings.storeName}</div>
      <div class="center">${getModeTitle(v.mode)}</div>
      <div class="center bold">${v.docNumber}</div>
      <div class="line"></div>
      <div>التاريخ: ${v.date} | المخزن: ${v.warehouseName}</div>
      <div>الفرع: ${v.branchName || '01'} | السنة: ${v.fiscalYear || '2026'}</div>
      <div>المستخدم: ${v.createdBy}</div>
      <div class="line"></div>
      <table><thead><tr><th>الصنف</th><th>الفرق</th><th>القيمة</th></tr></thead><tbody>
      ${v.lines.map((l) => `<tr><td>${l.productName} (${l.unit})</td><td>${l.varianceQty}</td><td>${l.totalValueYER.toLocaleString('en-US')}</td></tr>`).join('')}
      </tbody></table>
      <div class="line"></div>
      <div class="bold">الإجمالي: ${v.totalValueYER.toLocaleString('en-US')} ر.ي</div>
      <div>${tafqeet(v.totalValueYER, 'ريال يمني')}</div>
    </body></html>`;
    const w = window.open('', '_blank', 'width=380,height=640');
    if (w) {
      w.document.open();
      w.document.write(thermalHtml);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 250);
    }
  };

  return (
    <div className="space-y-3 pb-10">
      {/* Classic Onyx Document Command Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-2.5 sm:p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            {mode === 'audit_variance' ? (
              <ClipboardCheck className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            ) : mode === 'waste_damage' ? (
              <PackageX className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0" />
            ) : (
              <CalendarX2 className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <div>
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>{getModeTitle(mode)}</span>
                <span className="font-mono text-xs text-teal-700 dark:text-teal-400 tabular-nums">
                  {nextDocNumberPreview}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedVoucher
                  ? selectedVoucher.postingStatus === 'draft'
                    ? 'مسودة غير مرحلة للمخزون'
                    : selectedVoucher.postingStatus === 'approved'
                    ? 'سند معتمد ومقفل نهائياً'
                    : 'سند مرحل للمخزون والقيود المحاسبية'
                  : 'سند جديد — يدعم تعدد الوحدات والترحيل المحاسبي التلقائي'}
              </div>
            </div>
          </div>

          {/* Record Navigator + Action Buttons */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={goFirst}
                disabled={stockAdjustmentVouchers.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="الأول"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goPrev}
                disabled={stockAdjustmentVouchers.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="السابق"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={stockAdjustmentVouchers.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="التالي"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goLast}
                disabled={stockAdjustmentVouchers.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="الأخير"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetNew}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchModalOpen(true)}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-sky-600" />
              <span>بحث ({stockAdjustmentVouchers.length})</span>
            </button>

            {(!selectedVoucher || selectedVoucher.postingStatus === 'draft') && (
              <>
                {!selectedVoucher && (
                  <button
                    type="button"
                    onClick={() => handleSave('draft')}
                    className="min-h-[40px] px-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>مسودة</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSave('posted')}
                  className="min-h-[40px] px-3.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-extrabold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>حفظ وترحيل</span>
                </button>
              </>
            )}

            {selectedVoucher && selectedVoucher.postingStatus !== 'approved' && (
              <button
                type="button"
                onClick={() => handleSave('approved')}
                className="min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-extrabold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>اعتماد نهائي</span>
              </button>
            )}

            {selectedVoucher && selectedVoucher.postingStatus !== 'draft' && (
              <button
                type="button"
                onClick={() => openModal('transactionJournal', { sourceRef: selectedVoucher.docNumber })}
                className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                <span>القيد</span>
              </button>
            )}

            {selectedVoucher && (
              <button
                type="button"
                onClick={() => setPrintPreviewVoucher(selectedVoucher)}
                className="min-h-[40px] px-3 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-xs font-bold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة / مشاركة</span>
              </button>
            )}

            {selectedVoucher && !isLocked && (
              <button
                type="button"
                onClick={() => (confirmDelete ? handleDelete() : setConfirmDelete(true))}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  confirmDelete
                    ? 'bg-rose-600 text-white'
                    : 'border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmDelete ? 'تأكيد الحذف؟' : 'حذف'}</span>
              </button>
            )}

            {isLocked && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 px-2">
                <Lock className="w-3.5 h-3.5" />
                <span>مقفل</span>
              </span>
            )}
          </div>
        </div>

        {/* Mode Selector Switch */}
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'audit_variance' as const, label: 'تسوية جردية (زيادة / عجز)', icon: ClipboardCheck },
            { id: 'waste_damage' as const, label: 'سند هالك وإتلاف بضاعة', icon: PackageX },
            { id: 'expiry_writeoff' as const, label: 'شطب أصناف منتهية الصلاحية', icon: CalendarX2 },
          ].map((m) => {
            const Icon = m.icon;
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                disabled={Boolean(selectedVoucher)}
                onClick={() => handleModeChange(m.id)}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
                  active
                    ? 'bg-slate-900 dark:bg-teal-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Document Header Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              التاريخ
            </label>
            <input
              type="date"
              disabled={Boolean(selectedVoucher)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              المخزن المستهدف
            </label>
            <select
              disabled={Boolean(selectedVoucher)}
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              العملة
            </label>
            <div className="flex gap-1.5">
              <select
                disabled={Boolean(selectedVoucher)}
                value={currencyCode}
                onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                className="flex-1 min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
              {currencyCode !== 'YER' && (
                <input
                  type="number"
                  step="0.01"
                  disabled={Boolean(selectedVoucher)}
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1)}
                  className="w-20 min-h-[42px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-center text-slate-900 dark:text-white"
                  aria-label="سعر الصرف"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              رقم المرجع / المحضر
            </label>
            <input
              type="text"
              disabled={Boolean(selectedVoucher)}
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="مثال: INV-CHK-102"
              className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              البيان العام للسند
            </label>
            <input
              type="text"
              disabled={Boolean(selectedVoucher)}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="سبب التسوية أو الإتلاف..."
              className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
            />
          </div>
        </div>

        <RecordMetadataBar
          editable={!selectedVoucher}
          branchName={branchName}
          fiscalYear={fiscalYear}
          createdBy={selectedVoucher?.createdBy || securitySettings.activeUserName}
          createdAt={selectedVoucher?.createdAt}
          onBranchChange={(nextName) => {
            setBranchName(nextName);
            const matched = branches.find((b) => b.name === nextName);
            if (matched && !selectedVoucher) {
              setWarehouseId(getBranchDefaultWarehouseId(matched.id));
            }
          }}
          onFiscalYearChange={setFiscalYear}
        />
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Items Picker & Lines Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {!selectedVoucher && (
              <>
                <button
                  type="button"
                  onClick={() => setIsProductLookupOpen(true)}
                  className="min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>إدراج صنف من الدليل</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="min-h-[44px] px-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ScanLine className="w-4 h-4 text-teal-600 shrink-0" />
                  <span>مسح باركود</span>
                </button>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
            <span>الأصناف: {lines.length}</span>
            {mode === 'audit_variance' && (
              <>
                <span>·</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  زيادة: +{summary.totalPlusBase}
                </span>
                <span>·</span>
                <span className="text-rose-600 dark:text-rose-400">
                  عجز: -{summary.totalMinusBase}
                </span>
              </>
            )}
            <span>·</span>
            <span className="text-slate-900 dark:text-white font-black">
              الأثر المالي: {summary.totalValYER.toLocaleString('en-US')} ر.ي
              {currencyCode !== 'YER' && ` (${summary.totalValCurr.toLocaleString('en-US')} ${currSymbol})`}
            </span>
          </div>
        </div>

        {lines.length === 0 ? (
          <div className="py-10 text-center text-slate-500 dark:text-slate-400 space-y-2 border border-dashed border-slate-300 dark:border-slate-700 rounded-xl">
            <ClipboardCheck className="w-8 h-8 mx-auto text-slate-400" />
            <p className="text-xs font-bold">
              أضف الأصناف عبر زر "إدراج صنف من الدليل" أو ماسح الباركود لتسجيل التسوية أو الهالك.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
              <table className="w-full text-xs text-right border-collapse">
                <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2.5 px-2.5">#</th>
                    <th className="py-2.5 px-2.5">الصنف</th>
                    <th className="py-2.5 px-2.5 text-center">الوحدة</th>
                    <th className="py-2.5 px-2.5 text-center">الدفتري</th>
                    <th className="py-2.5 px-2.5 text-center w-32">
                      {mode === 'audit_variance' ? 'الرصيد الفعلي' : 'الكمية الهالكة'}
                    </th>
                    <th className="py-2.5 px-2.5 text-center">الفرق</th>
                    <th className="py-2.5 px-2.5 text-center">التكلفة (ر.ي)</th>
                    <th className="py-2.5 px-2.5 text-center">القيمة (ر.ي)</th>
                    <th className="py-2.5 px-2.5">السبب</th>
                    {!selectedVoucher && <th className="py-2.5 px-2 text-center">إجراء</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {lines.map((line, idx) => {
                    const prod = products.find((p) => p.id === line.productId);
                    const availableUnits =
                      prod?.units && prod.units.length > 0
                        ? prod.units.map((u) => u.name)
                        : [line.unit];

                    return (
                      <tr key={`${line.productId}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="py-2 px-2.5 font-mono text-slate-500">{idx + 1}</td>
                        <td className="py-2 px-2.5">
                          <div className="font-bold text-slate-900 dark:text-white">{line.productName}</div>
                          {line.barcode && (
                            <div className="text-[10px] font-mono text-slate-500">{line.barcode}</div>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-center">
                          <select
                            disabled={Boolean(selectedVoucher)}
                            value={line.unit}
                            onChange={(e) => handleUpdateLineUnit(idx, e.target.value)}
                            className="min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold"
                          >
                            {availableUnits.map((u) => (
                              <option key={u} value={u}>
                                {u}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300">
                          {line.bookQty}
                        </td>
                        <td className="py-2 px-2.5">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            disabled={Boolean(selectedVoucher)}
                            value={line.actualQty}
                            onChange={(e) =>
                              handleUpdateLineField(idx, {
                                actualQty: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-full min-h-[36px] px-2 text-center font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                          />
                        </td>
                        <td
                          className={`py-2 px-2.5 text-center font-mono font-black tabular-nums ${
                            line.varianceQty > 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : line.varianceQty < 0
                              ? 'text-rose-600 dark:text-rose-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {line.varianceQty > 0 ? `+${line.varianceQty}` : line.varianceQty}
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {line.unitCostYER.toLocaleString('en-US')}
                        </td>
                        <td className="py-2 px-2.5 text-center font-mono font-black tabular-nums text-slate-900 dark:text-white">
                          {line.totalValueYER.toLocaleString('en-US')}
                        </td>
                        <td className="py-2 px-2.5">
                          <input
                            type="text"
                            disabled={Boolean(selectedVoucher)}
                            value={line.reason}
                            onChange={(e) => handleUpdateLineField(idx, { reason: e.target.value })}
                            className="w-full min-h-[36px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                          />
                        </td>
                        {!selectedVoucher && (
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(idx)}
                              className="p-2 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden space-y-2.5">
              {lines.map((line, idx) => {
                const prod = products.find((p) => p.id === line.productId);
                const availableUnits =
                  prod?.units && prod.units.length > 0
                    ? prod.units.map((u) => u.name)
                    : [line.unit];

                return (
                  <div
                    key={`${line.productId}-${idx}`}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                          {idx + 1}. {line.productName}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                          الدفتري: {line.bookQty} {line.unit} · القيمة: {line.totalValueYER.toLocaleString('en-US')} ر.ي
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-mono font-black tabular-nums ${
                            line.varianceQty > 0
                              ? 'text-emerald-600'
                              : line.varianceQty < 0
                              ? 'text-rose-600'
                              : 'text-slate-500'
                          }`}
                        >
                          {line.varianceQty > 0 ? `+${line.varianceQty}` : line.varianceQty}
                        </span>
                        {!selectedVoucher && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="p-2 text-rose-600 rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">الوحدة</label>
                        <select
                          disabled={Boolean(selectedVoucher)}
                          value={line.unit}
                          onChange={(e) => handleUpdateLineUnit(idx, e.target.value)}
                          className="w-full min-h-[44px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold"
                        >
                          {availableUnits.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">
                          {mode === 'audit_variance' ? 'الكمية الفعلية' : 'الكمية الهالكة'}
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          disabled={Boolean(selectedVoucher)}
                          value={line.actualQty}
                          onChange={(e) =>
                            handleUpdateLineField(idx, {
                              actualQty: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-full min-h-[44px] px-2.5 text-center font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                        />
                      </div>
                    </div>

                    <input
                      type="text"
                      disabled={Boolean(selectedVoucher)}
                      value={line.reason}
                      onChange={(e) => handleUpdateLineField(idx, { reason: e.target.value })}
                      placeholder="سبب التسوية / الإتلاف..."
                      className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Product Picker & Scanner Modals */}
      <QuickProductSearchModal
        isOpen={isProductLookupOpen}
        mode="purchase"
        currencyLabel={currSymbol}
        exchangeRate={effectiveRate}
        allowNegativeStock
        onClose={() => setIsProductLookupOpen(false)}
        onSelect={handleAddProduct}
        onOpenScanner={() => setIsScannerOpen(true)}
      />

      {isScannerOpen && (
        <BarcodeScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onScan={handleScanBarcode}
        />
      )}

      {/* Search Archive Modal */}
      {isSearchModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsSearchModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-sm font-extrabold">البحث في سندات التسوية والهالك</span>
              <button type="button" onClick={() => setIsSearchModalOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
              <input
                type="text"
                value={searchFilterQuery}
                onChange={(e) => setSearchFilterQuery(e.target.value)}
                placeholder="بحث برقم السند، المخزن، الصنف، الفرع، المستخدم..."
                className="flex-1 min-w-[180px] min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              />
              <select
                value={searchModeFilter}
                onChange={(e) => setSearchModeFilter(e.target.value as 'all' | StockAdjustmentMode)}
                className="min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                <option value="all">الكل</option>
                <option value="audit_variance">تسوية جردية</option>
                <option value="waste_damage">هالك وإتلاف</option>
                <option value="expiry_writeoff">منتهي الصلاحية</option>
              </select>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredSearchList.length === 0 ? (
                <p className="py-10 text-center text-xs font-bold text-slate-500">
                  لا توجد سندات تسوية مطابقة للبحث.
                </p>
              ) : (
                filteredSearchList.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      loadVoucherIntoForm(v);
                      setIsSearchModalOpen(false);
                    }}
                    className="w-full text-right p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                      <span className="font-mono text-teal-700 dark:text-teal-400">
                        {v.docNumber} · {getModeTitle(v.mode)}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {v.totalValueYER.toLocaleString('en-US')} ر.ي ({v.lines.length} أصناف)
                      </span>
                    </div>
                    <RecordMetadataBar
                      compact
                      branchName={v.branchName}
                      fiscalYear={v.fiscalYear}
                      createdBy={v.createdBy}
                      createdAt={v.createdAt}
                    />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Print / Share Preview Modal */}
      {printPreviewVoucher && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setPrintPreviewVoucher(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-sm font-extrabold">
                معاينة وطباعة السند ({printPreviewVoucher.docNumber})
              </span>
              <button type="button" onClick={() => setPrintPreviewVoucher(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaperSize('A4')}
                  className={`flex-1 min-h-[40px] rounded-lg font-bold border cursor-pointer ${
                    paperSize === 'A4'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  طباعة رسمية A4
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize('80mm')}
                  className={`flex-1 min-h-[40px] rounded-lg font-bold border cursor-pointer ${
                    paperSize === '80mm'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  حراري 80mm
                </button>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  {getModeTitle(printPreviewVoucher.mode)} — {printPreviewVoucher.warehouseName}
                </div>
                <div className="font-mono font-bold text-teal-700 dark:text-teal-400">
                  الإجمالي: {printPreviewVoucher.totalValueYER.toLocaleString('en-US')} ر.ي
                </div>
                <div className="text-[11px] text-slate-500">
                  {tafqeet(printPreviewVoucher.totalValueYER, 'ريال يمني')}
                </div>
                <RecordMetadataBar
                  compact
                  branchName={printPreviewVoucher.branchName}
                  fiscalYear={printPreviewVoucher.fiscalYear}
                  createdBy={printPreviewVoucher.createdBy}
                  createdAt={printPreviewVoucher.createdAt}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintFromModal(printPreviewVoucher)}
                  className="min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareProfessionalDocument(buildPrintPayload(printPreviewVoucher)).then((r) =>
                      setFeedback({ ok: true, text: r.message })
                    )
                  }
                  className="min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>تصدير / PDF</span>
                </button>
                <a
                  href={buildWhatsappShareHref(buildPrintPayload(printPreviewVoucher))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>واتساب</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
