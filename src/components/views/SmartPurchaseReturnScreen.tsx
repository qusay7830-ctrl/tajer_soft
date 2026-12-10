import React, { useEffect, useMemo, useState } from 'react';
import {
  RotateCcw,
  Plus,
  Save,
  Search,
  Share2,
  Printer,
  Warehouse as WarehouseIcon,
  User,
  AlertTriangle,
  CheckCircle2,
  Trash2,
  Calendar,
  Hash,
  FileText,
  Package,
  X,
  Copy,
  Check,
  MessageCircle,
  Edit3,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  MapPin,
  Layers,
  Tag,
  CalendarClock,
  DollarSign,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CashDrawer,
  CurrencyCode,
  Invoice,
  InvoiceLineItem,
  ProductItem,
  ProductUnitOption,
  ReturnReasonType,
} from '../../types';
import { SmartProductPicker } from '../SmartProductPicker';
import { BarcodeScannerModal } from '../modals/BarcodeScannerModal';
import { QuickProductSearchModal } from '../modals/QuickProductSearchModal';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { DocumentViewButton } from '../DocumentViewButton';

interface SmartPurchaseReturnScreenProps {
  onSuccess?: () => void;
}

const normalizeDrwCurr = (drw?: CashDrawer): CurrencyCode => {
  if (!drw) return 'YER';
  if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س')
    return 'SAR';
  if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$')
    return 'USD';
  return (drw.currencyCode as CurrencyCode) || 'YER';
};

const PURCHASE_RETURN_REASONS: ReturnReasonType[] = [
  'تالف عند الاستلام',
  'خطأ بالتوريد',
  'قريب أو منتهي الصلاحية',
  'أخرى',
];

export const SmartPurchaseReturnScreen: React.FC<SmartPurchaseReturnScreenProps> = ({ onSuccess }) => {
  const {
    invoices,
    products,
    accounts,
    warehouses,
    currencies,
    cashDrawers,
    storeSettings,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    installments,
    addInstallment,
    securitySettings,
    firebaseUser,
    openModal,
    setActiveTab,
    getCurrencyRateInYER,
    convertToBaseYER,
    branches,
    activeBranch,
    getBranchDefaultWarehouseId,
    getBranchDefaultDrawerId,
  } = useApp();

  const pickMatchingDrawerId = (code: CurrencyCode, branchOverrideId?: string) => {
    const bId = branchOverrideId || activeBranch.id;
    const branchDefaultId = getBranchDefaultDrawerId(bId);
    const branchDefaultDrw = cashDrawers.find((d) => d.id === branchDefaultId);
    if (branchDefaultDrw && normalizeDrwCurr(branchDefaultDrw) === code) {
      return branchDefaultDrw.id;
    }
    const branchCurrMatch = cashDrawers.find(
      (d) => (d.branchId === bId || d.id === branchDefaultId) && normalizeDrwCurr(d) === code
    );
    if (branchCurrMatch) return branchCurrMatch.id;
    if (code === 'YER' && branchDefaultDrw) return branchDefaultDrw.id;
    const match = cashDrawers.find((d) => normalizeDrwCurr(d) === code);
    return match?.id || branchDefaultId || cashDrawers[0]?.id || '';
  };

  const purchaseInvoices = useMemo(
    () => invoices.filter((i) => i.type === 'purchase' && !i.isReturn),
    [invoices]
  );

  const pastPurchaseReturns = useMemo(
    () => invoices.filter((i) => i.type === 'purchase' && i.isReturn),
    [invoices]
  );

  const nextReturnNumber = useMemo(() => {
    const purchaseCount = invoices.filter((i) => i.type === 'purchase').length + 1;
    return `رقم #${purchaseCount}`;
  }, [invoices]);

  // Onyx 5 tabs & Edit/Delete state
  const [onyxTab, setOnyxTab] = useState<'main' | 'other' | 'additional' | 'installments' | 'geo'>('main');
  const [editingReturnInvoice, setEditingReturnInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Header & Financial state
  const [branchName, setBranchName] = useState<string>(
    () =>
      activeBranch?.name ||
      storeSettings.defaultBranchName ||
      (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );
  const [returnDate, setReturnDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [manualOriginalRef, setManualOriginalRef] = useState<string>('');
  const [supplierName, setSupplierName] = useState<string>(
    () => accounts.find((a) => a.type === 'supplier')?.name || 'مورد نقدي'
  );
  const [supplierPhone, setSupplierPhone] = useState<string>('');
  const [responsibleRep, setResponsibleRep] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [geoRegion, setGeoRegion] = useState<string>('');
  const [geoAddress, setGeoAddress] = useState<string>('');
  const [installmentPartsCount, setInstallmentPartsCount] = useState<number>(2);
  const [warehouseId, setWarehouseId] = useState<string>(() => getBranchDefaultWarehouseId() || warehouses[0]?.id || '');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [settlementMode, setSettlementMode] = useState<'supplier_credit' | 'cash_refund' | 'bank_refund'>('supplier_credit');
  const [selectedDrawerId, setSelectedDrawerId] = useState<string>(() => pickMatchingDrawerId('YER'));
  const [creditNoteStatus, setCreditNoteStatus] = useState<'pending' | 'received'>('received');
  const [creditNoteRef, setCreditNoteRef] = useState<string>('');
  const [returnReason, setReturnReason] = useState<ReturnReasonType>('تالف عند الاستلام');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');

  // Items & Modals state
  const [lines, setLines] = useState<InvoiceLineItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [savedInvoice, setSavedInvoice] = useState<Invoice | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [isQueryModalOpen, setIsQueryModalOpen] = useState(false);
  const [querySearch, setQuerySearch] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const suppliers = useMemo(() => accounts.filter((a) => a.type === 'supplier'), [accounts]);
  const matchedSupplier = useMemo(
    () => suppliers.find((s) => s.name === supplierName.trim()),
    [suppliers, supplierName]
  );

  const activeCurrency = currencies.find((c) => c.code === currencyCode);
  const currLabel =
    currencyCode === 'YER'
      ? 'يمني'
      : currencyCode === 'SAR'
      ? 'سعودي'
      : currencyCode === 'USD'
      ? 'دولار'
      : activeCurrency?.symbol || currencyCode;

  const activeUserName =
    securitySettings?.activeUserName || firebaseUser?.displayName || 'مستخدم محلي';
  const activeRecordNumber = editingReturnInvoice
    ? editingReturnInvoice.invoiceNumber
    : savedInvoice
    ? savedInvoice.invoiceNumber
    : nextReturnNumber;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        setIsQuickSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (editingReturnInvoice) return;
    setBranchName(activeBranch.name);
    setWarehouseId(getBranchDefaultWarehouseId(activeBranch.id));
    setSelectedDrawerId(pickMatchingDrawerId(currencyCode, activeBranch.id));
  }, [activeBranch.id, activeBranch.name, editingReturnInvoice]);

  const computePurchaseReturnUnitCost = (
    prod: ProductItem,
    factor: number,
    unitCostPriceYER?: number,
    codeOverride?: CurrencyCode,
    rateOverride?: number
  ) => {
    const code = codeOverride ?? currencyCode;
    const rate = Math.max(0.01, rateOverride ?? exchangeRate ?? 1);
    const targetYER =
      typeof unitCostPriceYER === 'number' && unitCostPriceYER > 0
        ? unitCostPriceYER
        : Math.round((prod.costPrice || Math.round(prod.salePrice * 0.8)) * factor * 100) / 100;
    return code === 'YER'
      ? Math.round(targetYER * 100) / 100
      : Math.round((targetYER / rate) * 100) / 100;
  };

  const handleResetNew = () => {
    setEditingReturnInvoice(null);
    setConfirmDeleteOpen(false);
    setBranchName(
      activeBranch?.name ||
        storeSettings.defaultBranchName ||
        (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
    );
    setFiscalYear(storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setSelectedInvoiceId('');
    setManualOriginalRef('');
    setSupplierName(suppliers[0]?.name || 'مورد نقدي');
    setSupplierPhone(suppliers[0]?.phone || '');
    setResponsibleRep('');
    setDueDate(new Date().toISOString().split('T')[0]);
    setGeoRegion('');
    setGeoAddress('');
    setWarehouseId(getBranchDefaultWarehouseId() || warehouses[0]?.id || '');
    setCurrencyCode('YER');
    setExchangeRate(1);
    setSettlementMode('supplier_credit');
    setSelectedDrawerId(pickMatchingDrawerId('YER'));
    setReturnDate(new Date().toISOString().split('T')[0]);
    setCreditNoteStatus('received');
    setCreditNoteRef('');
    setReturnReason('تالف عند الاستلام');
    setDiscountAmount(0);
    setNotes('');
    setLines([]);
    setErrorMsg(null);
    setActionNotice(null);
    setSavedInvoice(null);
    setOnyxTab('main');
  };

  const loadReturnRecordForEdit = (inv: Invoice) => {
    setEditingReturnInvoice(inv);
    setSavedInvoice(null);
    setConfirmDeleteOpen(false);
    setErrorMsg(null);
    setBranchName(
      inv.branchName || storeSettings.defaultBranchName || (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
    );
    setFiscalYear(inv.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setReturnDate(inv.date || new Date().toISOString().split('T')[0]);
    setSelectedInvoiceId(inv.relatedInvoiceId || '');
    setManualOriginalRef(inv.relatedInvoiceNumber || '');
    setSupplierName(inv.partyName || 'مورد نقدي');
    setSupplierPhone(inv.partyPhone || '');
    setResponsibleRep(inv.salesRep || '');
    setDueDate(inv.dueDate || inv.date || new Date().toISOString().split('T')[0]);
    setGeoRegion(inv.geoRegion || '');
    setGeoAddress(inv.geoAddress || '');
    setWarehouseId(inv.warehouseId || warehouses[0]?.id || '');
    const code = inv.currencyCode || 'YER';
    setCurrencyCode(code);
    setExchangeRate(inv.exchangeRate || getCurrencyRateInYER(code));
    setSelectedDrawerId(inv.cashDrawerId || pickMatchingDrawerId(code));
    if (inv.paymentMethod === 'bank_transfer') {
      setSettlementMode('bank_refund');
    } else if (inv.purchaseType === 'cash' || inv.paymentMethod === 'cash') {
      setSettlementMode('cash_refund');
    } else {
      setSettlementMode('supplier_credit');
    }
    setCreditNoteStatus(inv.creditNoteStatus || 'received');
    setCreditNoteRef(inv.creditNoteRef || '');
    setReturnReason(inv.returnReason || 'تالف عند الاستلام');
    setDiscountAmount(inv.discountAmount || 0);
    setNotes(inv.notes || '');
    setLines(inv.items || []);
    setActionNotice(`تم تحميل مردود المشتريات (${inv.invoiceNumber}) — يمكنك المعاينة أو التعديل والحفظ.`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const currentRecordIndex = editingReturnInvoice
    ? pastPurchaseReturns.findIndex((i) => i.id === editingReturnInvoice.id)
    : -1;

  const navigateToReturnRecord = (targetIdx: number) => {
    if (pastPurchaseReturns.length === 0) return;
    const clamped = Math.max(0, Math.min(pastPurchaseReturns.length - 1, targetIdx));
    const target = pastPurchaseReturns[clamped];
    if (target) loadReturnRecordForEdit(target);
  };

  const handleDeleteLoadedReturn = () => {
    if (!editingReturnInvoice) return;
    const deletedNo = editingReturnInvoice.invoiceNumber;
    const ok = deleteInvoice(editingReturnInvoice.id);
    if (ok) {
      handleResetNew();
      setActionNotice(`تم حذف مردود المشتريات (${deletedNo}) وعكس أثره المخزني والمالي.`);
      setTimeout(() => setActionNotice(null), 3500);
    }
  };

  const handleCurrencyChange = (nextCode: CurrencyCode) => {
    const oldRate = Math.max(0.01, exchangeRate || 1);
    const nextRate = getCurrencyRateInYER(nextCode);
    setCurrencyCode(nextCode);
    setExchangeRate(nextRate);
    setSelectedDrawerId(pickMatchingDrawerId(nextCode));
    if (nextRate > 0 && lines.length > 0) {
      const ratio = oldRate / nextRate;
      setLines((prev) =>
        prev.map((l) => {
          const unitPrice = Math.round(l.unitPrice * ratio * 100) / 100;
          return {
            ...l,
            unitPrice,
            subtotal: Math.max(0, Math.round((l.quantity * unitPrice - (l.discount || 0)) * 100) / 100),
          };
        })
      );
    }
  };

  const handlePickPurchaseInvoice = (invId: string) => {
    setSelectedInvoiceId(invId);
    setErrorMsg(null);
    const inv = purchaseInvoices.find((i) => i.id === invId);
    if (!inv) return;
    setManualOriginalRef(inv.invoiceNumber);
    setSupplierName(inv.partyName);
    setSupplierPhone(inv.partyPhone || '');
    if (inv.warehouseId) setWarehouseId(inv.warehouseId);
    const code = inv.currencyCode || 'YER';
    setCurrencyCode(code);
    setExchangeRate(inv.exchangeRate || getCurrencyRateInYER(code));
    setSelectedDrawerId(inv.cashDrawerId || pickMatchingDrawerId(code));
    setSettlementMode(inv.purchaseType === 'cash' ? 'cash_refund' : 'supplier_credit');
    setLines(
      inv.items.map((it) => {
        const prod = products.find((p) => p.id === it.productId);
        return {
          ...it,
          productCode: it.productCode || prod?.barcode || it.productId.slice(-5),
          freeQuantity: it.freeQuantity || 0,
          discount: it.discount || 0,
          subtotal: Math.max(0, it.quantity * it.unitPrice - (it.discount || 0)),
        };
      })
    );
  };

  const handleAddCatalogItem = (product: ProductItem, unitOverride?: ProductUnitOption) => {
    setErrorMsg(null);
    const unitOpt = unitOverride || product.units?.[0];
    const unitName = unitOpt?.name || product.unit || 'حبة';
    const factor = unitOpt?.conversionFactor || 1;
    const unitPrice = computePurchaseReturnUnitCost(product, factor, unitOpt?.costPrice);

    setLines((prev) => {
      const idx = prev.findIndex((l) => l.productId === product.id && l.unit === unitName);
      if (idx > -1) {
        const next = [...prev];
        const newQty = next[idx].quantity + 1;
        const disc = next[idx].discount || 0;
        next[idx] = {
          ...next[idx],
          quantity: newQty,
          baseQuantity: newQty * factor,
          subtotal: Math.max(0, Math.round((newQty * next[idx].unitPrice - disc) * 100) / 100),
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          productCode: product.barcode || product.id.slice(-5),
          productName: product.name,
          unit: unitName,
          unitFactor: factor,
          baseQuantity: factor,
          quantity: 1,
          freeQuantity: 0,
          unitPrice,
          discount: 0,
          costPrice: product.costPrice || Math.round(unitPrice / factor),
          subtotal: unitPrice,
        },
      ];
    });
  };

  const updateLineQty = (idx: number, qty: number) => {
    const safeQty = Math.max(1, qty);
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        const factor = l.unitFactor || 1;
        const disc = l.discount || 0;
        return {
          ...l,
          quantity: safeQty,
          baseQuantity: safeQty * factor,
          subtotal: Math.max(0, Math.round((safeQty * l.unitPrice - disc) * 100) / 100),
        };
      })
    );
  };

  const updateLineFreeQty = (idx: number, freeQty: number) => {
    const val = Math.max(0, freeQty);
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, freeQuantity: val } : l)));
  };

  const updateLinePrice = (idx: number, price: number) => {
    const val = Math.max(0, price);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              unitPrice: val,
              subtotal: Math.max(0, Math.round((l.quantity * val - (l.discount || 0)) * 100) / 100),
            }
          : l
      )
    );
  };

  const updateLineDiscount = (idx: number, disc: number) => {
    const val = Math.max(0, disc);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              discount: val,
              subtotal: Math.max(0, Math.round((l.quantity * l.unitPrice - val) * 100) / 100),
            }
          : l
      )
    );
  };

  const handleChangeLineUnit = (idx: number, unitName: string) => {
    const line = lines[idx];
    const prod = products.find((p) => p.id === line?.productId);
    const matchedOpt = prod?.units?.find((u) => u.name === unitName);
    const nextFactor = matchedOpt ? matchedOpt.conversionFactor : 1;
    const nextPrice = prod
      ? computePurchaseReturnUnitCost(prod, nextFactor, matchedOpt?.costPrice)
      : line.unitPrice;
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              unit: unitName,
              unitFactor: nextFactor,
              baseQuantity: l.quantity * nextFactor,
              unitPrice: nextPrice,
              subtotal: Math.max(0, Math.round((l.quantity * nextPrice - (l.discount || 0)) * 100) / 100),
            }
          : l
      )
    );
  };

  const handleBarcodeScanned = (code: string, matched?: ProductItem) => {
    if (!matched) {
      setErrorMsg(`الباركود "${code}" غير مسجل في دليل الأصناف.`);
      return;
    }
    const unitOpt = matched.units?.find((u) => u.barcode && u.barcode.trim() === code.trim());
    handleAddCatalogItem(matched, unitOpt);
  };

  const subtotalReturn = lines.reduce((sum, l) => sum + l.subtotal, 0);
  const safeDiscount = Math.min(subtotalReturn, Math.max(0, Number(discountAmount) || 0));
  const totalReturn = Math.max(0, Math.round((subtotalReturn - safeDiscount) * 100) / 100);
  const totalReturnYER = convertToBaseYER(totalReturn, currencyCode, exchangeRate);
  const totalReturnedUnits = lines.reduce(
    (sum, l) => sum + l.quantity + (l.freeQuantity || 0),
    0
  );

  const supplierInstallments = useMemo(() => {
    const name = supplierName.trim();
    return installments.filter(
      (ins) =>
        ins.direction === 'payable' &&
        (!name || ins.partyName === name || ins.relatedInvoiceNumber === activeRecordNumber)
    );
  }, [installments, supplierName, activeRecordNumber]);

  const handleScheduleReturnInstallment = () => {
    const party = supplierName.trim();
    if (!party || party === 'مورد نقدي' || totalReturn <= 0) {
      setErrorMsg('يرجى تحديد المورد وأصناف المردود أولاً لربطها بجدول الدفعات.');
      return;
    }
    addInstallment({
      partyName: party,
      partyPhone: supplierPhone.trim() || undefined,
      direction: 'payable',
      relatedInvoiceNumber: activeRecordNumber,
      dueDate: dueDate || returnDate,
      amount: totalReturn,
      currencySymbol: currLabel,
      status: 'paid',
      notes: `تسوية مردود مشتريات (${activeRecordNumber})`,
    });
    setActionNotice(`تم تسجيل قيد تسوية بقيمة ${totalReturn.toLocaleString('en-US')} ${currLabel} في جدول دفعات المورد.`);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleSubmit = () => {
    if (!supplierName.trim()) {
      setErrorMsg('يرجى تحديد اسم المورد.');
      return;
    }
    if (lines.length === 0) {
      setErrorMsg('يرجى اختيار فاتورة شراء أو إضافة صنف واحد على الأقل للإرجاع.');
      return;
    }
    if (!storeSettings.allowNegativeStock) {
      const overStock = lines.find((l) => {
        const p = products.find((x) => x.id === l.productId);
        const needed = l.baseQuantity ?? l.quantity * (l.unitFactor || 1);
        return p && needed > p.quantity;
      });
      if (overStock) {
        setErrorMsg(
          `الكمية المراد إرجاعها من "${overStock.productName}" أكبر من الرصيد المتاح بالمستودع.`
        );
        return;
      }
    }

    setErrorMsg(null);
    const linked = purchaseInvoices.find((i) => i.id === selectedInvoiceId);
    const activeWh = warehouses.find((w) => w.id === warehouseId);
    const activeDrawer = cashDrawers.find((d) => d.id === selectedDrawerId);
    const isCreditMode = settlementMode === 'supplier_credit';
    const paymentMethod =
      settlementMode === 'bank_refund'
        ? 'bank_transfer'
        : settlementMode === 'cash_refund'
        ? 'cash'
        : 'credit';

    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    const payload = {
      type: 'purchase' as const,
      purchaseType: (isCreditMode ? 'credit' : 'cash') as 'credit' | 'cash',
      isReturn: true,
      relatedInvoiceId: linked?.id,
      relatedInvoiceNumber: linked?.invoiceNumber || manualOriginalRef.trim() || undefined,
      partyName: supplierName.trim(),
      partyPhone: supplierPhone.trim() || undefined,
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
      fiscalYear: fiscalYear.trim() || storeSettings.activeFiscalYear || new Date().getFullYear().toString(),
      warehouseId,
      warehouseName: activeWh?.name,
      geoRegion: geoRegion.trim() || undefined,
      geoAddress: geoAddress.trim() || undefined,
      salesRep: responsibleRep.trim() || undefined,
      dueDate: isCreditMode ? dueDate : undefined,
      returnReason,
      currencyCode,
      currencySymbol: currLabel,
      exchangeRate,
      date: returnDate || new Date().toISOString().split('T')[0],
      items: lines,
      subtotal: subtotalReturn,
      discountAmount: safeDiscount,
      otherFees: 0,
      netAmount: totalReturn,
      paidAmount: isCreditMode ? 0 : totalReturn,
      remainingAmount: isCreditMode ? totalReturn : 0,
      taxAmount: 0,
      totalAmount: totalReturn,
      paymentMethod: paymentMethod as 'cash' | 'credit' | 'bank_transfer',
      cashDrawerId: isCreditMode ? undefined : activeDrawer?.id,
      cashDrawerName: isCreditMode ? undefined : activeDrawer?.name,
      creditNoteStatus,
      creditNoteRef: creditNoteRef.trim() || undefined,
      notes:
        notes.trim() ||
        `مرتجع مشتريات (${returnReason})${
          linked ? ` للفاتورة ${linked.invoiceNumber}` : manualOriginalRef.trim() ? ` مرجع ${manualOriginalRef.trim()}` : ''
        } — خصم من المخزون وتسوية حساب المورد`,
      status: 'paid' as const,
    };

    if (editingReturnInvoice) {
      const updatedRecord: Invoice = { ...editingReturnInvoice, ...payload };
      updateInvoice(updatedRecord);
      setSavedInvoice(updatedRecord);
      setEditingReturnInvoice(null);
      setActionNotice(`تم تعديل وترحيل مردود المشتريات (${updatedRecord.invoiceNumber}) بنجاح.`);
    } else {
      const created = addInvoice(payload);
      setSavedInvoice(created);
      setLines([]);
      setSelectedInvoiceId('');
      setManualOriginalRef('');
      setCreditNoteRef('');
      setDiscountAmount(0);
      setNotes('');
    }
  };

  const buildShareText = (inv?: Invoice | null) => {
    const target = inv ?? savedInvoice ?? editingReturnInvoice;
    if (target) {
      const itemsLines = target.items
        .map(
          (it, idx) =>
            `${idx + 1}. ${it.productName} (${it.quantity} ${it.unit || 'حبة'} × ${it.unitPrice.toLocaleString('en-US')}) = ${it.subtotal.toLocaleString('en-US')}`
        )
        .join('\n');
      return [
        `إشعار مردود مشتريات — ${storeSettings.storeName || 'تاجر سوفت'}`,
        `رقم المردود: ${target.invoiceNumber} | التاريخ: ${target.date}`,
        `المورد: ${target.partyName}`,
        `المخزن المخصوم منه: ${target.warehouseName || 'المخزن الرئيسي'}`,
        `--- الأصناف المرتجعة ---`,
        itemsLines,
        `الصافي: ${(target.netAmount ?? target.totalAmount).toLocaleString('en-US')} ${target.currencySymbol || 'يمني'}`,
      ]
        .filter(Boolean)
        .join('\n');
    }
    return `مسودة مردود مشتريات — ${supplierName} — الصافي ${totalReturn.toLocaleString('en-US')} ${currLabel}`;
  };

  const handleMobileShare = async (targetInv?: Invoice | null) => {
    const text = buildShareText(targetInv);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({ title: `مردود مشتريات ${activeRecordNumber}`, text });
        return;
      } catch {
        // fallback below
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // ignore
    }
  };

  const filteredPastReturns = useMemo(() => {
    const q = querySearch.trim().toLowerCase();
    if (!q) return pastPurchaseReturns;
    return pastPurchaseReturns.filter(
      (inv) =>
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.partyName.toLowerCase().includes(q) ||
        (inv.relatedInvoiceNumber && inv.relatedInvoiceNumber.toLowerCase().includes(q)) ||
        inv.items.some((it) => it.productName.toLowerCase().includes(q))
    );
  }, [pastPurchaseReturns, querySearch]);

  const activeCashDrawerObj = cashDrawers.find((d) => d.id === selectedDrawerId);
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(buildShareText())}`;

  return (
    <div className="max-w-6xl mx-auto space-y-2.5 pb-24 lg:pb-10">
      {/* 1. شريط نافذة أونكس + شريط العمليات الكلاسيكي */}
      <section
        aria-label="شريط عمليات مردود المشتريات"
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden"
      >
        <div className="bg-gradient-to-l from-slate-800 via-slate-800 to-rose-950 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-amber-500 text-white flex items-center justify-center shrink-0">
              <RotateCcw className="w-3.5 h-3.5" />
            </div>
            <h1 className="font-black text-xs sm:text-sm truncate">مردود المشتريات — نظام أونكس</h1>
            <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold tabular-nums">
              {activeRecordNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                editingReturnInvoice ? 'bg-sky-500/30 text-sky-200' : 'bg-amber-500/30 text-amber-100'
              }`}
            >
              {editingReturnInvoice ? 'وضع التعديل' : 'سجل جديد'}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[10px] sm:text-[11px] text-slate-200">
            <span className="hidden md:inline">
              المستخدم: <strong className="text-white">{activeUserName}</strong>
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="hidden sm:inline truncate max-w-[160px]">
              الفرع: <strong className="text-white">{branchName}</strong>
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="font-mono tabular-nums text-amber-200">{returnDate}</span>
            {onSuccess && (
              <button
                type="button"
                onClick={onSuccess}
                className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
              >
                السجلات
              </button>
            )}
          </div>
        </div>

        {/* Classic Operations Toolbar + Record Navigation */}
        <div className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={handleResetNew}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-amber-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-amber-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              onClick={handleSubmit}
              className="min-h-[34px] px-3 py-1 rounded border border-amber-700 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!editingReturnInvoice && pastPurchaseReturns.length > 0) {
                  navigateToReturnRecord(pastPurchaseReturns.length - 1);
                } else if (!editingReturnInvoice) {
                  setIsQueryModalOpen(true);
                }
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs ${
                editingReturnInvoice
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-600" />
              <span>تعديل</span>
            </button>

            <button
              type="button"
              disabled={!editingReturnInvoice}
              onClick={() => setConfirmDeleteOpen((p) => !p)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>

            <button
              type="button"
              onClick={() => setIsQueryModalOpen(true)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-amber-600" />
              <span>بحث</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const target = savedInvoice ?? editingReturnInvoice ?? pastPurchaseReturns[0];
                if (target) {
                  openModal('invoicePreview', target);
                } else {
                  void handleMobileShare();
                }
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span>طباعة</span>
            </button>

            <DocumentViewButton
              variant="onyx"
              getPayload={() => {
                const activeDoc = editingReturnInvoice || savedInvoice;
                const activeLines = activeDoc && lines.length === 0 ? activeDoc.items : lines;
                const docTotal = activeDoc && lines.length === 0 ? (activeDoc.netAmount ?? activeDoc.totalAmount) : totalReturn;
                const docCurrCode = activeDoc && lines.length === 0 ? (activeDoc.currencyCode || 'YER') : currencyCode;
                const docCurrSym = activeDoc && lines.length === 0 ? (activeDoc.currencySymbol || 'يمني') : currLabel;
                const docRate = activeDoc && lines.length === 0 ? (activeDoc.exchangeRate || getCurrencyRateInYER(docCurrCode)) : exchangeRate;
                return {
                  title: 'إشعار مردود مشتريات',
                  subtitle: `رقم المردود: ${activeRecordNumber} · المورد: ${supplierName || 'مورد نقدي'}`,
                  storeName: storeSettings.storeName || 'تاجر سوفت',
                  storePhone: storeSettings.phone,
                  storeAddress: storeSettings.address,
                  vatNumber: storeSettings.vatNumber,
                  warehouseName: warehouses.find((w) => w.id === warehouseId)?.name,
                  currencyLabel: docCurrSym,
                  dateLabel: returnDate,
                  branchName: activeBranch.name,
                  fiscalYear: fiscalYear || storeSettings.activeFiscalYear,
                  createdBy: activeUserName,
                  amountInYER: convertToBaseYER(docTotal, docCurrCode, docRate),
                  summaryRows: [
                    { label: 'سبب الإرجاع', value: returnReason },
                    { label: 'صافي المردود', value: `${docTotal.toLocaleString('en-US')} ${docCurrSym}` },
                  ],
                  tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'سعر الإرجاع', 'الخصم', 'الإجمالي'],
                  tableRows: activeLines.map((l) => [
                    l.productName,
                    l.unit || 'حبة',
                    String(l.quantity),
                    l.unitPrice.toLocaleString('en-US'),
                    (l.discount || 0).toLocaleString('en-US'),
                    l.subtotal.toLocaleString('en-US'),
                  ]),
                  fileName: `purchase-return-${activeRecordNumber}`,
                };
              }}
              onOpenOfficialPreview={() => {
                const target = savedInvoice ?? editingReturnInvoice ?? pastPurchaseReturns[0];
                if (target) {
                  openModal('invoicePreview', target);
                } else {
                  void handleMobileShare();
                }
              }}
              officialPreviewLabel="فتح قالب إشعار المردود الرسمي"
              title="عرض ومعاينة مردود المشتريات وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() => {
                const target = savedInvoice ?? editingReturnInvoice;
                openModal('transactionJournal', {
                  sourceRef: target?.invoiceNumber || '__LATEST__',
                  title: target
                    ? `القيد المحاسبي لمردود المشتريات (${target.invoiceNumber})`
                    : 'سجل القيود المحاسبية التلقائية',
                  txDate: target?.date || returnDate,
                  partyName: target?.partyName || supplierName,
                  amount: target ? target.netAmount ?? target.totalAmount : totalReturn,
                  currencySymbol: target?.currencySymbol || currLabel,
                });
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="عرض القيد المحاسبي لمردود المشتريات"
            >
              <FileText className="w-3.5 h-3.5 text-teal-600" />
              <span>القيد</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {matchedSupplier && (
              <button
                type="button"
                onClick={() => openModal('customerStatement', matchedSupplier)}
                className="min-h-[32px] px-2 py-1 rounded border border-blue-300 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/50 text-blue-800 dark:text-blue-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>كشف المورد</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void handleMobileShare()}
              className="min-h-[32px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-teal-600" />
              <span>مشاركة</span>
            </button>

            <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={pastPurchaseReturns.length === 0}
                onClick={() => navigateToReturnRecord(0)}
                aria-label="أول مردود"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={pastPurchaseReturns.length === 0}
                onClick={() =>
                  navigateToReturnRecord(currentRecordIndex <= 0 ? 0 : currentRecordIndex - 1)
                }
                aria-label="المردود السابق"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {currentRecordIndex >= 0
                  ? `${currentRecordIndex + 1}/${pastPurchaseReturns.length}`
                  : `${pastPurchaseReturns.length}`}
              </span>
              <button
                type="button"
                disabled={pastPurchaseReturns.length === 0}
                onClick={() =>
                  navigateToReturnRecord(
                    currentRecordIndex < 0 ? pastPurchaseReturns.length - 1 : currentRecordIndex + 1
                  )
                }
                aria-label="المردود التالي"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={pastPurchaseReturns.length === 0}
                onClick={() => navigateToReturnRecord(pastPurchaseReturns.length - 1)}
                aria-label="آخر مردود"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Delete Confirmation */}
        {confirmDeleteOpen && editingReturnInvoice && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              تأكيد حذف مردود المشتريات ({editingReturnInvoice.invoiceNumber})؟ سيتم عكس أثره المخزني والمالي فوراً.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLoadedReturn}
                className="px-3 py-1 rounded bg-rose-600 text-white font-bold cursor-pointer"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {savedInvoice && (
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                تم ترحيل مردود المشتريات ({savedInvoice.invoiceNumber}) بنجاح — خُصمت الكميات من{' '}
                {savedInvoice.warehouseName || 'المخزن'} وتحدث{' '}
                {savedInvoice.paymentMethod === 'credit'
                  ? `حساب ${savedInvoice.partyName}`
                  : `رصيد ${savedInvoice.cashDrawerName || 'الصندوق'}`}.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openModal('invoicePreview', savedInvoice)}
                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة</span>
              </button>
              <button
                type="button"
                onClick={() => void handleMobileShare(savedInvoice)}
                className="px-2.5 py-1 rounded border border-emerald-300 bg-white dark:bg-slate-900 text-emerald-700 font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                {copiedSummary ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                <span>{copiedSummary ? 'تم النسخ' : 'مشاركة'}</span>
              </button>
              <a
                href={whatsappShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded border border-emerald-300 bg-white dark:bg-slate-900 text-emerald-700 font-bold inline-flex items-center gap-1"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          </div>
        )}

        {actionNotice && (
          <div className="px-3 py-2 bg-teal-50 dark:bg-teal-950/40 border-b border-teal-200 text-teal-800 dark:text-teal-200 text-xs font-bold">
            {actionNotice}
          </div>
        )}

        {copiedSummary && !savedInvoice && (
          <div className="px-3 py-2 bg-teal-50 dark:bg-teal-950/40 border-b border-teal-200 text-teal-800 text-xs font-bold flex items-center gap-2">
            <Copy className="w-4 h-4 shrink-0" />
            <span>تم نسخ ملخص مردود المشتريات — يمكنك لصقه ومشاركته الآن.</span>
          </div>
        )}

        {errorMsg && (
          <div
            role="alert"
            className="px-3 py-2 bg-rose-50 dark:bg-rose-950/40 border-b border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2"
          >
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* 2. تبويبات شاشة أونكس الخمسة */}
        <div className="bg-slate-200/70 dark:bg-slate-800/70 border-b border-slate-300 dark:border-slate-700 px-2 pt-1.5 flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'main' as const, label: 'البيانات الرئيسية', icon: FileText },
            { id: 'other' as const, label: 'بيانات أخرى', icon: Layers },
            { id: 'additional' as const, label: 'بيانات إضافية', icon: Tag },
            { id: 'installments' as const, label: 'بيانات الأقساط', icon: CalendarClock },
            { id: 'geo' as const, label: 'البيانات الجغرافية', icon: MapPin },
          ].map((t) => {
            const Icon = t.icon;
            const active = onyxTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setOnyxTab(t.id)}
                className={`min-h-[34px] px-3 py-1 rounded-t-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border-t border-x cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-amber-800 dark:text-amber-300 border-slate-300 dark:border-slate-700 -mb-px pb-1.5'
                    : 'bg-slate-100/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-transparent'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: البيانات الرئيسية */}
        {onyxTab === 'main' && (
          <div className="p-2.5 sm:p-3 space-y-2 text-[11px]">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  رقم الفرع
                </label>
                <input
                  type="text"
                  value={branchName}
                  onChange={(e) => setBranchName(e.target.value)}
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المخزن المخصوم منه *
                </label>
                <div className="relative">
                  <WarehouseIcon className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <select
                    value={warehouseId}
                    onChange={(e) => setWarehouseId(e.target.value)}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {warehouses.length === 0 ? (
                      <option value="">-- لا توجد مخازن --</option>
                    ) : (
                      warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  طريقة التسوية
                </label>
                <select
                  value={settlementMode}
                  onChange={(e) =>
                    setSettlementMode(e.target.value as 'supplier_credit' | 'cash_refund' | 'bank_refund')
                  }
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  <option value="supplier_credit">تخفيض مديونية المورد</option>
                  <option value="cash_refund">استرداد نقدي للصندوق</option>
                  <option value="bank_refund">استرداد صرافة / بنك</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  رقم المردود
                </label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    readOnly
                    value={activeRecordNumber}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono font-bold tabular-nums cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  التاريخ
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <input
                    type="date"
                    value={returnDate}
                    onChange={(e) => setReturnDate(e.target.value)}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                  />
                </div>
              </div>

              <div className="col-span-2 sm:col-span-2">
                <div className="flex items-center justify-between mb-0.5">
                  <label className="font-bold text-slate-600 dark:text-slate-400">
                    رقم واسم المورد *
                  </label>
                  {matchedSupplier && (
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300 font-bold">
                      S-{matchedSupplier.id.slice(-4)}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <select
                    value={supplierName}
                    onChange={(e) => {
                      setSupplierName(e.target.value);
                      const ms = suppliers.find((s) => s.name === e.target.value);
                      if (ms) setSupplierPhone(ms.phone || '');
                    }}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    <option value="مورد نقدي">0001 — مورد نقدي</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.name}>
                        S-{s.id.slice(-4)} — {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المرجع (الشراء الأصلية)
                </label>
                <input
                  type="text"
                  value={manualOriginalRef}
                  onChange={(e) => setManualOriginalRef(e.target.value)}
                  placeholder="رقم فاتورة الشراء..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المسؤول / المندوب
                </label>
                <input
                  type="text"
                  value={responsibleRep}
                  onChange={(e) => setResponsibleRep(e.target.value)}
                  placeholder="اسم المسؤول..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  العملة (الصرف)
                </label>
                <div className="flex items-center gap-1">
                  <div className="relative flex-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 top-2.5 pointer-events-none" />
                    <select
                      value={currencyCode}
                      onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                      className="w-full min-h-[34px] pr-6 pl-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                    >
                      <option value="YER">يمني</option>
                      <option value="SAR">سعودي</option>
                      <option value="USD">دولار</option>
                    </select>
                  </div>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    readOnly={currencyCode === 'YER'}
                    value={currencyCode === 'YER' ? 1 : exchangeRate}
                    onChange={(e) => setExchangeRate(Math.max(0.01, parseFloat(e.target.value) || 1))}
                    className={`w-16 min-h-[34px] text-center px-1 rounded border font-mono font-bold tabular-nums ${
                      currencyCode === 'YER'
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-100 text-slate-500'
                        : 'border-amber-400 bg-amber-50/70 text-amber-900 dark:text-amber-200'
                    }`}
                  />
                </div>
              </div>

              <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  البيان
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="وصف مردود المشتريات..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  سبب الإرجاع *
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value as ReturnReasonType)}
                  className="w-full min-h-[34px] px-2 rounded border border-amber-400 bg-amber-50/60 dark:bg-slate-800 font-bold"
                >
                  {PURCHASE_RETURN_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {settlementMode !== 'supplier_credit' && (
                <div className="col-span-2 sm:col-span-2">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="font-bold text-slate-600 dark:text-slate-400">
                      {settlementMode === 'bank_refund' ? 'حساب الصرافة المسترد إليه' : 'الصندوق المسترد إليه'}
                    </label>
                    <button
                      type="button"
                      onClick={() => setActiveTab('cash_closure')}
                      className="text-[10px] font-bold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
                    >
                      الصناديق
                    </button>
                  </div>
                  <select
                    value={selectedDrawerId}
                    onChange={(e) => setSelectedDrawerId(e.target.value)}
                    className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {cashDrawers.length === 0 ? (
                      <option value="">-- الصندوق الرئيسي --</option>
                    ) : (
                      cashDrawers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.currencySymbol} · {d.currentBalance.toLocaleString('en-US')})
                        </option>
                      ))
                    )}
                  </select>
                </div>
              )}
            </div>
            <RecordMetadataBar
              compact
              editable
              branchName={branchName}
              fiscalYear={fiscalYear}
              createdBy={editingReturnInvoice?.createdBy || activeUserName}
              createdAt={editingReturnInvoice?.createdAt}
              onBranchChange={(nextName) => {
                setBranchName(nextName);
                const matched = branches.find((b) => b.name === nextName);
                if (matched && !editingReturnInvoice) {
                  setWarehouseId(getBranchDefaultWarehouseId(matched.id));
                  setSelectedDrawerId(pickMatchingDrawerId(currencyCode, matched.id));
                }
              }}
              onFiscalYearChange={setFiscalYear}
            />
          </div>
        )}

        {/* Tab 2: بيانات أخرى */}
        {onyxTab === 'other' && (
          <div className="p-3 grid grid-cols-1 sm:grid-cols-4 gap-2.5 text-xs">
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                استيراد من فاتورة شراء أصلية
              </label>
              <select
                value={selectedInvoiceId}
                onChange={(e) => handlePickPurchaseInvoice(e.target.value)}
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="">-- إرجاع حر أو اختر فاتورة شراء --</option>
                {purchaseInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} · {inv.partyName} ({(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')}{' '}
                    {inv.currencySymbol || 'يمني'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                حالة الإشعار الدائن (Credit Note)
              </label>
              <select
                value={creditNoteStatus}
                onChange={(e) => setCreditNoteStatus(e.target.value as 'pending' | 'received')}
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                <option value="received">مستلم ومعتمد من المورد</option>
                <option value="pending">بانتظار إشعار المورد</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                رقم إشعار المورد الدائن
              </label>
              <input
                type="text"
                value={creditNoteRef}
                onChange={(e) => setCreditNoteRef(e.target.value)}
                placeholder="CN-001..."
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>
        )}

        {/* Tab 3: بيانات إضافية */}
        {onyxTab === 'additional' && (
          <div className="p-3 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                خصم إضافي على المردود ({currLabel})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={discountAmount === 0 ? '' : discountAmount}
                placeholder="0"
                onChange={(e) => setDiscountAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                سبب الإرجاع السريع
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1">
                {PURCHASE_RETURN_REASONS.map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setReturnReason(reason)}
                    className={`min-h-[34px] px-2 rounded border text-[11px] font-bold cursor-pointer ${
                      returnReason === reason
                        ? 'bg-amber-600 text-white border-amber-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: بيانات الأقساط */}
        {onyxTab === 'installments' && (
          <div className="p-3 space-y-2 text-xs">
            <div className="flex flex-wrap items-end gap-2 p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  عدد الدفعات
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={installmentPartsCount}
                  onChange={(e) =>
                    setInstallmentPartsCount(Math.max(1, Math.min(12, parseInt(e.target.value) || 1)))
                  }
                  className="w-20 min-h-[34px] text-center rounded border border-slate-300 bg-white dark:bg-slate-900 font-mono font-bold"
                />
              </div>
              <button
                type="button"
                onClick={handleScheduleReturnInstallment}
                className="min-h-[34px] px-3 rounded bg-indigo-600 text-white font-bold cursor-pointer"
              >
                ربط التسوية بدفعات المورد ({totalReturn.toLocaleString('en-US')} {currLabel})
              </button>
            </div>
            {supplierInstallments.length === 0 ? (
              <div className="text-center py-2 text-slate-500">لا توجد دفعات مرتبطة بالمورد حالياً.</div>
            ) : (
              <div className="max-h-32 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded divide-y divide-slate-100">
                {supplierInstallments.slice(0, 8).map((ins) => (
                  <div key={ins.id} className="px-2.5 py-1 flex items-center justify-between text-[11px]">
                    <span className="font-bold">
                      {ins.partyName} · {ins.dueDate}
                    </span>
                    <span className="font-mono font-bold tabular-nums">
                      {ins.amount.toLocaleString('en-US')} {ins.currencySymbol}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 5: البيانات الجغرافية */}
        {onyxTab === 'geo' && (
          <div className="p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                منطقة / خط النقل
              </label>
              <input
                type="text"
                value={geoRegion}
                onChange={(e) => setGeoRegion(e.target.value)}
                placeholder="المنطقة أو خط التوريد..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                عنوان مستودع المورد
              </label>
              <input
                type="text"
                value={geoAddress}
                onChange={(e) => setGeoAddress(e.target.value)}
                placeholder="العنوان..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                هاتف التواصل
              </label>
              <input
                type="text"
                value={supplierPhone}
                onChange={(e) => setSupplierPhone(e.target.value)}
                placeholder="77xxxxxxx"
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>
        )}
      </section>

      {/* 3. جدول الأصناف المرتجعة (10 أعمدة بنمط أونكس) */}
      <section
        aria-label="أصناف مردود المشتريات"
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 sm:p-3 shadow-sm space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white">
              جدول الأصناف المرتجعة للمورد
            </h2>
            <button
              type="button"
              onClick={() => setIsQuickSearchOpen(true)}
              className="min-h-[30px] px-2.5 py-1 rounded border border-amber-700 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Search className="w-3 h-3" />
              <span>قائمة الأصناف (F2)</span>
            </button>
          </div>
          <span className="text-[11px] font-bold text-slate-500 tabular-nums">
            {lines.length} أصناف · {totalReturnedUnits} وحدة
          </span>
        </div>

        <SmartProductPicker
          mode="purchase"
          currencyLabel={currLabel}
          placeholder="ابحث بالاسم أو الباركود لإضافة صنف للمرتجع..."
          actionButtonLabel="إضافة للمرتجع"
          onSelectProduct={(p) => handleAddCatalogItem(p)}
          onOpenScanner={() => setIsScannerOpen(true)}
          onOpenOnyxLookup={() => setIsQuickSearchOpen(true)}
        />

        <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-auto max-h-[340px]">
          <table className="w-full min-w-[820px] text-[11px] text-right border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700">
              <tr>
                <th className="p-2 w-8 text-center border-l border-slate-300 dark:border-slate-700">#</th>
                <th className="p-2 w-24 border-l border-slate-300 dark:border-slate-700">رقم الصنف</th>
                <th className="p-2 min-w-[160px] border-l border-slate-300 dark:border-slate-700">اسم الصنف</th>
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">الوحدة</th>
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">الكمية</th>
                <th className="p-2 w-20 text-center border-l border-slate-300 dark:border-slate-700">الكمية المجانية</th>
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">التكلفة</th>
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">الإجمالي</th>
                <th className="p-2 w-20 text-center border-l border-slate-300 dark:border-slate-700">الخصم</th>
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">الصافي</th>
                <th className="p-2 w-10 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={11} className="p-7 text-center text-slate-400">
                    لا توجد أصناف مرتجعة بعد — اختر من البحث أعلاه أو اضغط (قائمة الأصناف F2) أو استورد فاتورة شراء.
                  </td>
                </tr>
              ) : (
                lines.map((l, idx) => {
                  const prod = products.find((p) => p.id === l.productId);
                  const unitOptions = prod?.units && prod.units.length > 0 ? prod.units : null;
                  const lineGross = Math.round(l.quantity * l.unitPrice * 100) / 100;
                  return (
                    <tr
                      key={`${l.productId}-${idx}`}
                      className="odd:bg-white even:bg-slate-50/85 dark:odd:bg-slate-900 dark:even:bg-slate-800/40 hover:bg-amber-50/50 dark:hover:bg-slate-800"
                    >
                      <td className="p-1.5 text-center font-mono text-slate-400 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {idx + 1}
                      </td>
                      <td className="p-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {l.productCode || prod?.barcode || prod?.id.slice(-5) || '-'}
                      </td>
                      <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                        <div className="font-bold text-slate-900 dark:text-white">{l.productName}</div>
                        {prod && (
                          <span className="text-[9px] text-slate-500 font-semibold tabular-nums">
                            متاح: {prod.quantity} {prod.unit}
                          </span>
                        )}
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        {unitOptions ? (
                          <select
                            value={l.unit || prod?.unit || 'حبة'}
                            onChange={(e) => handleChangeLineUnit(idx, e.target.value)}
                            className="w-full py-1 px-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold"
                          >
                            {unitOptions.map((u) => (
                              <option key={u.id} value={u.name}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span>{l.unit || 'حبة'}</span>
                        )}
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => updateLineQty(idx, Math.max(1, l.quantity - 1))}
                            className="w-5 h-6 rounded bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={l.quantity}
                            onChange={(e) => updateLineQty(idx, parseInt(e.target.value, 10) || 1)}
                            className="w-12 text-center font-bold font-mono tabular-nums py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                          />
                          <button
                            type="button"
                            onClick={() => updateLineQty(idx, l.quantity + 1)}
                            className="w-5 h-6 rounded bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min={0}
                          value={l.freeQuantity || ''}
                          placeholder="0"
                          onChange={(e) => updateLineFreeQty(idx, parseInt(e.target.value, 10) || 0)}
                          className="w-14 text-center font-mono py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={l.unitPrice}
                          onChange={(e) => updateLinePrice(idx, parseFloat(e.target.value) || 0)}
                          className="w-20 text-center font-mono font-bold tabular-nums py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono text-slate-600 dark:text-slate-300 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {lineGross.toLocaleString('en-US')}
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={l.discount || ''}
                          placeholder="0"
                          onChange={(e) => updateLineDiscount(idx, parseFloat(e.target.value) || 0)}
                          className="w-16 text-center font-mono py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono font-black text-amber-700 dark:text-amber-300 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {l.subtotal.toLocaleString('en-US')}
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => setLines((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. الملخص المالي والاعتماد */}
      <section className="bg-slate-900 dark:bg-slate-800 text-white rounded-xl p-3.5 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
            <span>
              المورد: <strong className="text-white">{supplierName}</strong>
            </span>
            <span>·</span>
            <span>
              الأثر المالي:{' '}
              <strong className="text-amber-300">
                {settlementMode === 'supplier_credit'
                  ? 'تخفيض مديونية المورد'
                  : `استرداد في ${activeCashDrawerObj?.name || 'الصندوق'}`}
              </strong>
            </span>
            {safeDiscount > 0 && (
              <>
                <span>·</span>
                <span className="font-mono text-amber-200">
                  خصم إضافي: {safeDiscount.toLocaleString('en-US')}
                </span>
              </>
            )}
          </div>
          <div className="text-xl sm:text-2xl font-black font-mono tabular-nums mt-1">
            {totalReturn.toLocaleString('en-US')}{' '}
            <span className="text-sm font-bold text-amber-400">{currLabel}</span>
            {currencyCode !== 'YER' && (
              <span className="text-xs font-semibold text-teal-300 mr-2">
                (≈ {totalReturnYER.toLocaleString('en-US')} ر.ي)
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow"
        >
          <Save className="w-4 h-4" />
          <span>{editingReturnInvoice ? 'حفظ تعديل المردود' : 'اعتماد وترحيل مردود المشتريات'}</span>
        </button>
      </section>

      {/* Purchase Return Search Modal */}
      {isQueryModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsQueryModalOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800 text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
              <span>بحث واستعلام في مرتجعات المشتريات</span>
              <button
                type="button"
                onClick={() => setIsQueryModalOpen(false)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={querySearch}
                  onChange={(e) => setQuerySearch(e.target.value)}
                  placeholder="ابحث برقم المردود، اسم المورد، المرجع، أو الصنف..."
                  className="w-full min-h-[36px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredPastReturns.length === 0 ? (
                <div className="p-8 text-center text-slate-500">لا توجد مرتجعات مشتريات مطابقة.</div>
              ) : (
                filteredPastReturns.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {inv.invoiceNumber} — {inv.partyName}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {inv.date} · {inv.items.length} أصناف ·{' '}
                        {(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')} {inv.currencySymbol || 'يمني'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          loadReturnRecordForEdit(inv);
                          setIsQueryModalOpen(false);
                        }}
                        className="px-3 py-1.5 rounded bg-amber-600 text-white font-bold cursor-pointer"
                      >
                        فتح / تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal('invoicePreview', inv)}
                        className="px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
                      >
                        معاينة
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleBarcodeScanned}
        title="مسح باركود الصنف لمردود المشتريات"
      />

      <QuickProductSearchModal
        isOpen={isQuickSearchOpen}
        mode="purchase"
        isReturn={true}
        currencyLabel={currLabel}
        exchangeRate={exchangeRate}
        allowNegativeStock={true}
        onClose={() => setIsQuickSearchOpen(false)}
        onSelect={(p) => handleAddCatalogItem(p)}
        onOpenScanner={() => {
          setIsQuickSearchOpen(false);
          setIsScannerOpen(true);
        }}
      />
    </div>
  );
};
