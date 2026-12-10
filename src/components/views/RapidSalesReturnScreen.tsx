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
  CalendarClock,
  Tag,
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

interface RapidSalesReturnScreenProps {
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

const RETURN_REASONS: ReturnReasonType[] = ['خطأ بالطلب', 'تالف', 'عيب مصنعي', 'أخرى'];

export const RapidSalesReturnScreen: React.FC<RapidSalesReturnScreenProps> = ({ onSuccess }) => {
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

  const saleInvoices = useMemo(
    () => invoices.filter((i) => i.type === 'sale' && !i.isReturn),
    [invoices]
  );

  const pastReturnInvoices = useMemo(
    () => invoices.filter((i) => i.type === 'sale' && i.isReturn),
    [invoices]
  );

  const nextReturnNumber = useMemo(() => {
    const saleCount = invoices.filter((i) => i.type === 'sale').length + 1;
    return `رقم #${saleCount}`;
  }, [invoices]);

  // Onyx 5 tabs & Edit state
  const [onyxTab, setOnyxTab] = useState<'main' | 'other' | 'additional' | 'installments' | 'geo'>('main');
  const [editingReturnInvoice, setEditingReturnInvoice] = useState<Invoice | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  // Header & financial state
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
  const [operationMode, setOperationMode] = useState<'cash' | 'credit' | 'bank_transfer'>('cash');
  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [manualOriginalRef, setManualOriginalRef] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>(
    () => accounts.find((a) => a.type === 'customer')?.name || 'عميل نقدي'
  );
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [salesRep, setSalesRep] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [geoRegion, setGeoRegion] = useState<string>('');
  const [geoAddress, setGeoAddress] = useState<string>('');
  const [installmentPartsCount, setInstallmentPartsCount] = useState<number>(2);
  const [warehouseId, setWarehouseId] = useState<string>(() => getBranchDefaultWarehouseId() || warehouses[0]?.id || '');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [selectedDrawerId, setSelectedDrawerId] = useState<string>(() => pickMatchingDrawerId('YER'));
  const [returnReason, setReturnReason] = useState<ReturnReasonType>('خطأ بالطلب');
  const [notes, setNotes] = useState<string>('');
  const [discountAmount, setDiscountAmount] = useState<number>(0);

  // Items & Modals state
  const [lines, setLines] = useState<InvoiceLineItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [savedReturnInvoice, setSavedReturnInvoice] = useState<Invoice | null>(null);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [isQueryModalOpen, setIsQueryModalOpen] = useState(false);
  const [querySearch, setQuerySearch] = useState('');
  const [copiedSummary, setCopiedSummary] = useState(false);

  const customers = useMemo(() => accounts.filter((a) => a.type === 'customer'), [accounts]);
  const matchedCustomer = useMemo(
    () => customers.find((c) => c.name === customerName.trim()),
    [customers, customerName]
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
    : savedReturnInvoice
    ? savedReturnInvoice.invoiceNumber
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

  const computeSaleReturnUnitPrice = (
    prod: ProductItem,
    factor: number,
    unitRetailPriceYER?: number,
    codeOverride?: CurrencyCode,
    rateOverride?: number
  ) => {
    const code = codeOverride ?? currencyCode;
    const rate = Math.max(0.01, rateOverride ?? exchangeRate ?? 1);
    const targetYER =
      typeof unitRetailPriceYER === 'number' && unitRetailPriceYER > 0
        ? unitRetailPriceYER
        : Math.round((prod.salePrice || 0) * factor * 100) / 100;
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
    setCustomerName(customers[0]?.name || 'عميل نقدي');
    setCustomerPhone(customers[0]?.phone || '');
    setSalesRep('');
    setDueDate(new Date().toISOString().split('T')[0]);
    setGeoRegion('');
    setGeoAddress('');
    setWarehouseId(getBranchDefaultWarehouseId() || warehouses[0]?.id || '');
    setCurrencyCode('YER');
    setExchangeRate(1);
    setOperationMode('cash');
    setSelectedDrawerId(pickMatchingDrawerId('YER'));
    setReturnDate(new Date().toISOString().split('T')[0]);
    setReturnReason('خطأ بالطلب');
    setNotes('');
    setDiscountAmount(0);
    setLines([]);
    setErrorMsg(null);
    setActionNotice(null);
    setSavedReturnInvoice(null);
    setOnyxTab('main');
  };

  const loadReturnRecordForEdit = (inv: Invoice) => {
    setEditingReturnInvoice(inv);
    setSavedReturnInvoice(null);
    setConfirmDeleteOpen(false);
    setErrorMsg(null);
    setBranchName(
      inv.branchName || storeSettings.defaultBranchName || (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
    );
    setFiscalYear(inv.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setReturnDate(inv.date || new Date().toISOString().split('T')[0]);
    setSelectedInvoiceId(inv.relatedInvoiceId || '');
    setManualOriginalRef(inv.relatedInvoiceNumber || '');
    setCustomerName(inv.partyName || 'عميل نقدي');
    setCustomerPhone(inv.partyPhone || '');
    setSalesRep(inv.salesRep || '');
    setDueDate(inv.dueDate || inv.date || new Date().toISOString().split('T')[0]);
    setGeoRegion(inv.geoRegion || '');
    setGeoAddress(inv.geoAddress || '');
    setWarehouseId(inv.warehouseId || warehouses[0]?.id || '');
    const code = inv.currencyCode || 'YER';
    setCurrencyCode(code);
    setExchangeRate(inv.exchangeRate || getCurrencyRateInYER(code));
    setSelectedDrawerId(inv.cashDrawerId || pickMatchingDrawerId(code));
    if (inv.paymentMethod === 'bank_transfer') {
      setOperationMode('bank_transfer');
    } else if (inv.saleType === 'credit' || inv.paymentMethod === 'credit') {
      setOperationMode('credit');
    } else {
      setOperationMode('cash');
    }
    setReturnReason(inv.returnReason || 'خطأ بالطلب');
    setNotes(inv.notes || '');
    setDiscountAmount(inv.discountAmount || 0);
    setLines(inv.items || []);
    setActionNotice(`تم تحميل المردود (${inv.invoiceNumber}) — يمكنك المعاينة أو التعديل والحفظ.`);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const currentRecordIndex = editingReturnInvoice
    ? pastReturnInvoices.findIndex((i) => i.id === editingReturnInvoice.id)
    : -1;

  const navigateToReturnRecord = (idx: number) => {
    if (pastReturnInvoices.length === 0) return;
    const clamped = Math.max(0, Math.min(pastReturnInvoices.length - 1, idx));
    const target = pastReturnInvoices[clamped];
    if (target) {
      loadReturnRecordForEdit(target);
    }
  };

  const handleDeleteLoadedReturn = () => {
    if (!editingReturnInvoice) return;
    const invNo = editingReturnInvoice.invoiceNumber;
    const ok = deleteInvoice(editingReturnInvoice.id);
    if (ok) {
      handleResetNew();
      setActionNotice(`تم حذف المردود (${invNo}) وعكس أثره المخزني والمالي.`);
      setTimeout(() => setActionNotice(null), 3500);
    }
  };

  const handlePickOriginalInvoice = (invId: string) => {
    setSelectedInvoiceId(invId);
    setErrorMsg(null);
    setSavedReturnInvoice(null);
    if (!invId) {
      setManualOriginalRef('');
      return;
    }
    const found = saleInvoices.find((i) => i.id === invId);
    if (!found) return;
    setManualOriginalRef(found.invoiceNumber);
    setCustomerName(found.partyName);
    setCustomerPhone(found.partyPhone || '');
    setSalesRep(found.salesRep || '');
    setGeoRegion(found.geoRegion || '');
    setGeoAddress(found.geoAddress || '');
    setWarehouseId(found.warehouseId || warehouses[0]?.id || '');
    const code = found.currencyCode || 'YER';
    setCurrencyCode(code);
    setExchangeRate(found.exchangeRate || getCurrencyRateInYER(code));
    if (found.cashDrawerId) {
      setSelectedDrawerId(found.cashDrawerId);
    } else {
      setSelectedDrawerId(pickMatchingDrawerId(code));
    }
    if (found.paymentMethod === 'bank_transfer') {
      setOperationMode('bank_transfer');
    } else if (found.saleType === 'cash' || found.paymentMethod === 'cash') {
      setOperationMode('cash');
    } else {
      setOperationMode('credit');
    }
    setLines(
      found.items.map((it) => ({
        ...it,
        quantity: it.quantity,
        freeQuantity: it.freeQuantity || 0,
        discount: it.discount || 0,
        baseQuantity: it.baseQuantity ?? it.quantity * (it.unitFactor || 1),
        subtotal: Math.max(0, Math.round((it.quantity * it.unitPrice - (it.discount || 0)) * 100) / 100),
      }))
    );
  };

  const handleCurrencyChange = (nextCode: CurrencyCode) => {
    const oldRate = Math.max(0.01, exchangeRate || 1);
    const nextRate = nextCode === 'YER' ? 1 : getCurrencyRateInYER(nextCode);
    setCurrencyCode(nextCode);
    setExchangeRate(nextRate);
    setSelectedDrawerId(pickMatchingDrawerId(nextCode));
    if (lines.length > 0 && nextRate > 0) {
      const conversionRatio = oldRate / nextRate;
      setLines((prev) =>
        prev.map((l) => {
          const convertedPrice = Math.round(l.unitPrice * conversionRatio * 100) / 100;
          const convertedDisc = Math.round((l.discount || 0) * conversionRatio * 100) / 100;
          return {
            ...l,
            unitPrice: convertedPrice,
            discount: convertedDisc,
            subtotal: Math.max(0, Math.round((l.quantity * convertedPrice - convertedDisc) * 100) / 100),
          };
        })
      );
      if (discountAmount > 0) {
        setDiscountAmount((prev) => Math.round(prev * conversionRatio * 100) / 100);
      }
    }
  };

  const handleAddCatalogItem = (prod: ProductItem, forcedUnit?: ProductUnitOption) => {
    setErrorMsg(null);
    setSavedReturnInvoice(null);
    const baseOpt = forcedUnit || prod.units?.[0];
    const targetUnit = baseOpt?.name || prod.unit || 'حبة';
    const targetFactor = baseOpt?.conversionFactor || 1;
    const priceInCurr = computeSaleReturnUnitPrice(prod, targetFactor, baseOpt?.price);

    setLines((prev) => {
      const idx = prev.findIndex((l) => l.productId === prod.id && (l.unit || prod.unit) === targetUnit);
      if (idx > -1) {
        const copy = [...prev];
        const nextQ = copy[idx].quantity + 1;
        const f = copy[idx].unitFactor || 1;
        const disc = copy[idx].discount || 0;
        copy[idx] = {
          ...copy[idx],
          quantity: nextQ,
          baseQuantity: nextQ * f,
          subtotal: Math.max(0, Math.round((nextQ * copy[idx].unitPrice - disc) * 100) / 100),
        };
        return copy;
      }
      return [
        ...prev,
        {
          productId: prod.id,
          productCode: prod.barcode,
          productName: prod.name,
          unit: targetUnit,
          unitFactor: targetFactor,
          baseQuantity: targetFactor,
          quantity: 1,
          freeQuantity: 0,
          unitPrice: priceInCurr,
          discount: 0,
          costPrice: prod.costPrice,
          subtotal: priceInCurr,
        },
      ];
    });
  };

  const handleChangeLineUnit = (idx: number, unitName: string) => {
    const line = lines[idx];
    const prod = products.find((p) => p.id === line?.productId);
    if (!prod) return;
    const matchedOpt = prod.units?.find((u) => u.name === unitName);
    const nextFactor = matchedOpt ? matchedOpt.conversionFactor : 1;
    const nextPrice = computeSaleReturnUnitPrice(prod, nextFactor, matchedOpt?.price);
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

  const updateLineQty = (idx: number, qty: number) => {
    const safeQty = Math.max(1, qty);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              quantity: safeQty,
              baseQuantity: safeQty * (l.unitFactor || 1),
              subtotal: Math.max(0, Math.round((safeQty * l.unitPrice - (l.discount || 0)) * 100) / 100),
            }
          : l
      )
    );
  };

  const updateLineFreeQty = (idx: number, freeQty: number) => {
    const safeFree = Math.max(0, freeQty);
    setLines((prev) =>
      prev.map((l, i) => (i === idx ? { ...l, freeQuantity: safeFree } : l))
    );
  };

  const updateLinePrice = (idx: number, nextPrice: number) => {
    const safePrice = Math.max(0, nextPrice);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              unitPrice: safePrice,
              subtotal: Math.max(0, Math.round((l.quantity * safePrice - (l.discount || 0)) * 100) / 100),
            }
          : l
      )
    );
  };

  const updateLineDiscount = (idx: number, nextDisc: number) => {
    const safeDisc = Math.max(0, nextDisc);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? {
              ...l,
              discount: safeDisc,
              subtotal: Math.max(0, Math.round((l.quantity * l.unitPrice - safeDisc) * 100) / 100),
            }
          : l
      )
    );
  };

  const removeLine = (idx: number) => {
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotalReturn = useMemo(
    () => Math.round(lines.reduce((s, l) => s + l.subtotal, 0) * 100) / 100,
    [lines]
  );
  const totalLineDiscounts = useMemo(
    () => Math.round(lines.reduce((s, l) => s + (l.discount || 0), 0) * 100) / 100,
    [lines]
  );
  const safeDiscount = Math.min(subtotalReturn, Math.max(0, discountAmount || 0));
  const netReturn = Math.max(0, Math.round((subtotalReturn - safeDiscount) * 100) / 100);
  const netBaseYER = convertToBaseYER(netReturn, currencyCode, exchangeRate);
  const totalReturnedUnits = lines.reduce((s, l) => s + l.quantity, 0);

  const customerInstallments = useMemo(() => {
    const name = customerName.trim();
    return installments.filter(
      (ins) =>
        ins.direction === 'receivable' &&
        (!name || ins.partyName === name || ins.relatedInvoiceNumber === activeRecordNumber)
    );
  }, [installments, customerName, activeRecordNumber]);

  const handleScheduleReturnInstallment = () => {
    if (!customerName.trim() || customerName.trim() === 'عميل نقدي') {
      setErrorMsg('يرجى تحديد اسم العميل لجدولة التسوية.');
      return;
    }
    if (netReturn <= 0) {
      setErrorMsg('أضف أصنافاً للمردود أولاً لحساب قيمة التسوية.');
      return;
    }
    const parts = Math.max(1, Math.min(12, installmentPartsCount || 1));
    const perPart = Math.round((netReturn / parts) * 100) / 100;
    const baseDate = new Date(dueDate || returnDate);
    for (let i = 0; i < parts; i++) {
      const d = new Date(baseDate);
      d.setMonth(d.getMonth() + i);
      addInstallment({
        partyName: customerName.trim(),
        partyPhone: customerPhone.trim() || undefined,
        direction: 'receivable',
        relatedInvoiceNumber: activeRecordNumber,
        dueDate: d.toISOString().split('T')[0],
        amount: i === parts - 1 ? Math.round((netReturn - perPart * (parts - 1)) * 100) / 100 : perPart,
        currencySymbol: currLabel,
        status: 'pending',
        notes: `تسوية مردود ${activeRecordNumber} (${i + 1}/${parts})`,
      });
    }
    setActionNotice(`تمت إضافة ${parts} دفعات تسوية للعميل (${customerName}).`);
    setTimeout(() => setActionNotice(null), 3500);
  };

  const handleSubmitReturn = () => {
    if (!customerName.trim()) {
      setOnyxTab('main');
      setErrorMsg('يرجى تحديد اسم العميل أولاً.');
      return;
    }
    if (!warehouseId) {
      setOnyxTab('main');
      setErrorMsg('يرجى اختيار المخزن المستلم للبضاعة المرتجعة.');
      return;
    }
    if (lines.length === 0) {
      setErrorMsg('أضف صنفاً واحداً على الأقل أو استورد فاتورة بيع أصلية لإتمام المرتجع.');
      return;
    }
    if (!returnReason) {
      setOnyxTab('main');
      setErrorMsg('يرجى تحديد سبب المرتجع قبل الحفظ والترحيل.');
      return;
    }
    setErrorMsg(null);

    const linkedInv = saleInvoices.find((i) => i.id === selectedInvoiceId);
    const activeWh = warehouses.find((w) => w.id === warehouseId);
    const activeDrawer = cashDrawers.find((d) => d.id === selectedDrawerId);
    const isCredit = operationMode === 'credit';
    const paymentMethod =
      operationMode === 'bank_transfer' ? 'bank_transfer' : operationMode === 'cash' ? 'cash' : 'credit';

    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    const payload = {
      type: 'sale' as const,
      saleType: isCredit ? ('credit' as const) : ('cash' as const),
      isReturn: true,
      returnReason,
      relatedInvoiceId: linkedInv?.id,
      relatedInvoiceNumber: linkedInv?.invoiceNumber || manualOriginalRef.trim() || undefined,
      partyName: customerName.trim(),
      partyPhone: customerPhone.trim() || matchedCustomer?.phone || undefined,
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
      fiscalYear: fiscalYear.trim() || storeSettings.activeFiscalYear || new Date().getFullYear().toString(),
      salesRep: salesRep.trim() || undefined,
      dueDate: dueDate || undefined,
      geoRegion: geoRegion.trim() || undefined,
      geoAddress: geoAddress.trim() || undefined,
      warehouseId,
      warehouseName: activeWh?.name,
      currencyCode,
      currencySymbol: currLabel,
      exchangeRate,
      date: returnDate || new Date().toISOString().split('T')[0],
      items: lines,
      subtotal: subtotalReturn,
      discountAmount: safeDiscount,
      otherFees: 0,
      netAmount: netReturn,
      paidAmount: isCredit ? 0 : netReturn,
      remainingAmount: isCredit ? netReturn : 0,
      taxAmount: 0,
      totalAmount: netReturn,
      paymentMethod: paymentMethod as 'cash' | 'credit' | 'bank_transfer',
      cashDrawerId: isCredit ? undefined : activeDrawer?.id,
      cashDrawerName: isCredit ? undefined : activeDrawer?.name,
      notes:
        notes.trim() ||
        `مرتجع مبيعات (${returnReason})${
          linkedInv
            ? ` للفاتورة ${linkedInv.invoiceNumber}`
            : manualOriginalRef.trim()
            ? ` مرجع ${manualOriginalRef.trim()}`
            : ''
        } — ترحيل تلقائي للمخزون والحسابات`,
      status: 'paid' as const,
    };

    if (editingReturnInvoice) {
      const updatedRecord: Invoice = { ...editingReturnInvoice, ...payload };
      updateInvoice(updatedRecord);
      setSavedReturnInvoice(updatedRecord);
      setEditingReturnInvoice(null);
      setActionNotice(`تم تعديل وترحيل المردود (${updatedRecord.invoiceNumber}) بنجاح.`);
    } else {
      const created = addInvoice(payload);
      setSavedReturnInvoice(created);
      setLines([]);
      setSelectedInvoiceId('');
      setManualOriginalRef('');
      setDiscountAmount(0);
      setNotes('');
    }
  };

  const buildShareText = (inv?: Invoice | null) => {
    if (inv) {
      const itemsLines = inv.items
        .map(
          (it, idx) =>
            `${idx + 1}. ${it.productName} (${it.quantity} ${it.unit || 'حبة'} × ${it.unitPrice.toLocaleString('en-US')}) = ${it.subtotal.toLocaleString('en-US')}`
        )
        .join('\n');
      return [
        `إشعار مردود مبيعات — ${storeSettings.storeName || 'تاجر سوفت'}`,
        `رقم المردود: ${inv.invoiceNumber} | التاريخ: ${inv.date}`,
        `العميل: ${inv.partyName}`,
        inv.relatedInvoiceNumber ? `الفاتورة الأصلية: ${inv.relatedInvoiceNumber}` : '',
        `المخزن المستلم: ${inv.warehouseName || 'المخزن الرئيسي'}`,
        `طريقة التسوية: ${
          inv.paymentMethod === 'credit'
            ? 'آجل (تخفيض حساب العميل)'
            : inv.paymentMethod === 'bank_transfer'
            ? 'تحويل صرافة/بنك'
            : 'نقدي من الصندوق'
        }`,
        `--- الأصناف المرتجعة ---`,
        itemsLines,
        `الصافي النهائي: ${(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')} ${inv.currencySymbol || 'يمني'}`,
      ]
        .filter(Boolean)
        .join('\n');
    }

    const activeWh = warehouses.find((w) => w.id === warehouseId);
    const itemsLines = lines
      .map(
        (it, idx) =>
          `${idx + 1}. ${it.productName} (${it.quantity} ${it.unit || 'حبة'} × ${it.unitPrice.toLocaleString('en-US')}) = ${it.subtotal.toLocaleString('en-US')}`
      )
      .join('\n');

    return [
      `مسودة مردود مبيعات — ${storeSettings.storeName || 'تاجر سوفت'}`,
      `رقم المردود: ${activeRecordNumber} | التاريخ: ${returnDate}`,
      `العميل: ${customerName}`,
      `المخزن المستلم: ${activeWh?.name || 'المخزن الرئيسي'}`,
      itemsLines || 'لا توجد أصناف مضافة بعد',
      `الصافي: ${netReturn.toLocaleString('en-US')} ${currLabel}`,
    ]
      .filter(Boolean)
      .join('\n');
  };

  const handleMobileShare = async (targetInv?: Invoice | null) => {
    const text = buildShareText(targetInv ?? savedReturnInvoice ?? editingReturnInvoice);
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `مردود مبيعات ${(targetInv ?? savedReturnInvoice ?? editingReturnInvoice)?.invoiceNumber || activeRecordNumber}`,
          text,
        });
        return;
      } catch {
        // Fallback to clipboard copy below if dismissed or unsupported
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const activeShareTarget = savedReturnInvoice ?? editingReturnInvoice;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(buildShareText(activeShareTarget))}`;

  const filteredPastReturns = useMemo(() => {
    const q = querySearch.trim().toLowerCase();
    if (!q) return pastReturnInvoices;
    return pastReturnInvoices.filter(
      (inv) =>
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.partyName.toLowerCase().includes(q) ||
        (inv.relatedInvoiceNumber && inv.relatedInvoiceNumber.toLowerCase().includes(q)) ||
        inv.items.some((it) => it.productName.toLowerCase().includes(q))
    );
  }, [pastReturnInvoices, querySearch]);

  const activeCashDrawerObj = cashDrawers.find((d) => d.id === selectedDrawerId);

  return (
    <div className="max-w-6xl mx-auto space-y-2.5 pb-24 lg:pb-10">
      {/* 1. شريط نافذة أونكس + شريط العمليات الكلاسيكي */}
      <section
        aria-label="شريط عمليات مردود المبيعات"
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden"
      >
        <div className="bg-gradient-to-l from-slate-800 via-slate-800 to-amber-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-6 h-6 rounded-md bg-amber-500 text-white flex items-center justify-center shrink-0">
              <RotateCcw className="w-3.5 h-3.5" />
            </div>
            <h1 className="font-black text-xs sm:text-sm truncate">مردود المبيعات — نظام أونكس</h1>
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
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              onClick={handleSubmitReturn}
              className="min-h-[34px] px-3 py-1 rounded border border-amber-700 bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!editingReturnInvoice && pastReturnInvoices.length > 0) {
                  navigateToReturnRecord(pastReturnInvoices.length - 1);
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
                const target = savedReturnInvoice ?? editingReturnInvoice ?? pastReturnInvoices[0];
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
                const activeDoc = editingReturnInvoice || savedReturnInvoice;
                const activeLines = activeDoc && lines.length === 0 ? activeDoc.items : lines;
                const docTotal = activeDoc && lines.length === 0 ? (activeDoc.netAmount ?? activeDoc.totalAmount) : netReturn;
                const docCurrCode = activeDoc && lines.length === 0 ? (activeDoc.currencyCode || 'YER') : currencyCode;
                const docCurrSym = activeDoc && lines.length === 0 ? (activeDoc.currencySymbol || 'يمني') : currLabel;
                const docRate = activeDoc && lines.length === 0 ? (activeDoc.exchangeRate || getCurrencyRateInYER(docCurrCode)) : exchangeRate;
                return {
                  title: 'إشعار مردود مبيعات',
                  subtitle: `رقم المردود: ${activeRecordNumber} · العميل: ${customerName || 'عميل نقدي'}`,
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
                  tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'السعر', 'الخصم', 'الإجمالي'],
                  tableRows: activeLines.map((l) => [
                    l.productName,
                    l.unit || 'حبة',
                    String(l.quantity),
                    l.unitPrice.toLocaleString('en-US'),
                    (l.discount || 0).toLocaleString('en-US'),
                    l.subtotal.toLocaleString('en-US'),
                  ]),
                  fileName: `sales-return-${activeRecordNumber}`,
                };
              }}
              onOpenOfficialPreview={() => {
                const target = savedReturnInvoice ?? editingReturnInvoice ?? pastReturnInvoices[0];
                if (target) {
                  openModal('invoicePreview', target);
                } else {
                  void handleMobileShare();
                }
              }}
              officialPreviewLabel="فتح قالب إشعار المردود الرسمي"
              title="عرض ومعاينة مردود المبيعات وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() => {
                const target = savedReturnInvoice ?? editingReturnInvoice;
                openModal('transactionJournal', {
                  sourceRef: target?.invoiceNumber || '__LATEST__',
                  title: target
                    ? `القيد المحاسبي لمردود المبيعات (${target.invoiceNumber})`
                    : 'سجل القيود المحاسبية التلقائية',
                  txDate: target?.date || returnDate,
                  partyName: target?.partyName || customerName,
                  amount: target ? target.netAmount ?? target.totalAmount : netReturn,
                  currencySymbol: target?.currencySymbol || currLabel,
                });
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="عرض القيد المحاسبي للمردود"
            >
              <FileText className="w-3.5 h-3.5 text-teal-600" />
              <span>القيد</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => void handleMobileShare()}
              className="min-h-[32px] px-2 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-teal-600" />
              <span>مشاركة</span>
            </button>

            {/* Classic Record Navigation |< < > >| */}
            <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={pastReturnInvoices.length === 0}
                onClick={() => navigateToReturnRecord(0)}
                aria-label="أول مردود"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={pastReturnInvoices.length === 0}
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
                  ? `${currentRecordIndex + 1}/${pastReturnInvoices.length}`
                  : `${pastReturnInvoices.length}`}
              </span>
              <button
                type="button"
                disabled={pastReturnInvoices.length === 0}
                onClick={() =>
                  navigateToReturnRecord(
                    currentRecordIndex < 0 ? pastReturnInvoices.length - 1 : currentRecordIndex + 1
                  )
                }
                aria-label="المردود التالي"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={pastReturnInvoices.length === 0}
                onClick={() => navigateToReturnRecord(pastReturnInvoices.length - 1)}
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
              تأكيد حذف المردود ({editingReturnInvoice.invoiceNumber})؟ سيتم عكس أثره المخزني والمالي فوراً.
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

        {savedReturnInvoice && (
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                تم ترحيل المردود ({savedReturnInvoice.invoiceNumber}) بنجاح — زيدت الكميات في{' '}
                {savedReturnInvoice.warehouseName || 'المخزن'} وعُدّل{' '}
                {savedReturnInvoice.paymentMethod === 'credit'
                  ? `حساب ${savedReturnInvoice.partyName}`
                  : `رصيد ${savedReturnInvoice.cashDrawerName || 'الصندوق'}`}.
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => openModal('invoicePreview', savedReturnInvoice)}
                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة</span>
              </button>
              <button
                type="button"
                onClick={() => void handleMobileShare(savedReturnInvoice)}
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

        {copiedSummary && !savedReturnInvoice && (
          <div className="px-3 py-2 bg-teal-50 dark:bg-teal-950/40 border-b border-teal-200 text-teal-800 text-xs font-bold flex items-center gap-2">
            <Copy className="w-4 h-4 shrink-0" />
            <span>تم نسخ ملخص المردود — يمكنك لصقه ومشاركته الآن.</span>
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

        {/* 2. تبويبات شاشة أونكس الخمسة + حقول رأس المردود العشرة */}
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

        {/* Tab 1: البيانات الرئيسية (الحقول العشرة المرتبة) */}
        {onyxTab === 'main' && (
          <div className="p-2.5 sm:p-3 space-y-2 text-[11px]">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
              {/* 1. رقم الفرع */}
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

              {/* 2. المخزن */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المخزن المستلم *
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

              {/* 3. طريقة الدفع */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  طريقة الدفع / التسوية
                </label>
                <select
                  value={operationMode}
                  onChange={(e) =>
                    setOperationMode(e.target.value as 'cash' | 'credit' | 'bank_transfer')
                  }
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  <option value="cash">نقدي (من الصندوق)</option>
                  <option value="credit">آجل (تخفيض حساب العميل)</option>
                  <option value="bank_transfer">تحويل صرافة / بنك</option>
                </select>
              </div>

              {/* 5. رقم الفاتورة / المردود */}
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

              {/* 6. التاريخ */}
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

              {/* 4. رقم واسم العميل */}
              <div className="col-span-2 sm:col-span-2">
                <div className="flex items-center justify-between mb-0.5">
                  <label className="font-bold text-slate-600 dark:text-slate-400">
                    رقم واسم العميل *
                  </label>
                  {matchedCustomer && (
                    <span className="font-mono text-[10px] text-amber-700 dark:text-amber-300 font-bold">
                      C-{matchedCustomer.id.slice(-4)}
                    </span>
                  )}
                </div>
                <div className="relative">
                  <User className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <select
                    value={customerName}
                    onChange={(e) => {
                      setCustomerName(e.target.value);
                      const mc = customers.find((c) => c.name === e.target.value);
                      if (mc) setCustomerPhone(mc.phone || '');
                    }}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    <option value="عميل نقدي">0001 — عميل نقدي</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.name}>
                        C-{c.id.slice(-4)} — {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* 7. المرجع (استيراد أو يدوي) */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المرجع (الفاتورة الأصلية)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={manualOriginalRef}
                    onChange={(e) => setManualOriginalRef(e.target.value)}
                    placeholder="رقم المرجع..."
                    className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>

              {/* 8. المندوب */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المندوب
                </label>
                <input
                  type="text"
                  value={salesRep}
                  onChange={(e) => setSalesRep(e.target.value)}
                  placeholder="اسم المندوب..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              {/* 9. العملة وسعر الصرف */}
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

              {/* 10. البيان + الصندوق + سبب المرتجع */}
              <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  البيان
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="وصف عملية المرتجع..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  سبب المرتجع *
                </label>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value as ReturnReasonType)}
                  className="w-full min-h-[34px] px-2 rounded border border-amber-400 bg-amber-50/60 dark:bg-slate-800 font-bold"
                >
                  {RETURN_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              {operationMode !== 'credit' && (
                <div className="col-span-2 sm:col-span-2">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="font-bold text-slate-600 dark:text-slate-400">
                      {operationMode === 'bank_transfer' ? 'حساب الصرافة / البنك' : 'الصندوق الصارف'}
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
          <div className="p-3 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                استيراد من فاتورة مبيعات أصلية
              </label>
              <select
                value={selectedInvoiceId}
                onChange={(e) => handlePickOriginalInvoice(e.target.value)}
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
              >
                <option value="">-- إرجاع حر أو اختر فاتورة --</option>
                {saleInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} · {inv.partyName} (
                    {(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')}{' '}
                    {inv.currencySymbol || 'يمني'})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                تاريخ التسوية / الاستحقاق
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                هاتف العميل
              </label>
              <input
                type="text"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="77xxxxxxx"
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>
        )}

        {/* Tab 3: بيانات إضافية */}
        {onyxTab === 'additional' && (
          <div className="p-3 space-y-2.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                  سبب المرتجع المعتمد
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {RETURN_REASONS.map((reason) => (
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
                ربط التسوية بأقساط العميل ({netReturn.toLocaleString('en-US')} {currLabel})
              </button>
            </div>
            {customerInstallments.length === 0 ? (
              <div className="text-center py-2 text-slate-500">لا توجد أقساط مرتبطة حالياً.</div>
            ) : (
              <div className="max-h-32 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded divide-y divide-slate-100">
                {customerInstallments.slice(0, 8).map((ins) => (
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
                المحافظة / المنطقة
              </label>
              <input
                type="text"
                value={geoRegion}
                onChange={(e) => setGeoRegion(e.target.value)}
                placeholder="المنطقة أو خط السير..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                العنوان التفصيلي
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
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="77xxxxxxx"
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>
          </div>
        )}
      </section>

      {/* 3. جدول الأصناف المرتجعة المركزي (10 أعمدة بنمط أونكس) */}
      <section
        aria-label="الأصناف المرتجعة"
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 p-2.5 sm:p-3 shadow-sm space-y-2.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-amber-600 shrink-0" />
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white">
              جدول الأصناف المرتجعة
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
          mode="sale"
          currencyLabel={currLabel}
          allowNegativeStock={true}
          isReturn={true}
          placeholder="ابحث بالاسم أو الباركود لإضافة صنف مرتجع..."
          actionButtonLabel="إضافة للمردود"
          onSelectProduct={(p) => handleAddCatalogItem(p)}
          onOpenScanner={() => setIsScannerOpen(true)}
          onOpenOnyxLookup={() => setIsQuickSearchOpen(true)}
        />

        {/* جدول أونكس الكلاسيكي 10 أعمدة مع تمرير أفقي ورأسي سلس للجوال */}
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
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">السعر</th>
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
                    لا توجد أصناف مرتجعة بعد — اختر من البحث أعلاه أو افتح قائمة الأصناف (F2) أو استورد فاتورة أصلية.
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
                      <td className="p-1.5 font-bold text-slate-900 dark:text-white border-l border-slate-200 dark:border-slate-700/70">
                        {l.productName}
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
                          value={l.freeQuantity || 0}
                          onChange={(e) => updateLineFreeQty(idx, parseInt(e.target.value, 10) || 0)}
                          className="w-14 text-center font-mono font-bold tabular-nums py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={l.unitPrice}
                          onChange={(e) => updateLinePrice(idx, parseFloat(e.target.value) || 0)}
                          className="w-20 text-center font-mono tabular-nums font-bold py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-700/70">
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
                          className="w-16 text-center font-mono tabular-nums py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900"
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono font-black tabular-nums text-amber-700 dark:text-amber-400 border-l border-slate-200 dark:border-slate-700/70">
                        {l.subtotal.toLocaleString('en-US')}
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          aria-label={`حذف ${l.productName}`}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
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

      {/* 4. تذييل الإجماليات وحالة التسوية + شريط بيانات السجل السفلي */}
      <section
        aria-label="ملخص الإجماليات والترحيل"
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden"
      >
        <div className="p-2.5 sm:p-3 space-y-2.5">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5 text-[11px]">
            <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
              <span className="text-[10px] text-slate-500 block">الإجمالي</span>
              <span className="font-mono font-bold tabular-nums">
                {subtotalReturn.toLocaleString('en-US')}
              </span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
              <label className="text-[10px] text-slate-500 block">الخصم ({currLabel})</label>
              <input
                type="number"
                min={0}
                step="any"
                value={discountAmount === 0 ? '' : discountAmount}
                placeholder="0"
                onChange={(e) => setDiscountAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                className="w-full font-mono font-bold tabular-nums bg-transparent border-b border-slate-300 focus:border-amber-600 focus:outline-none"
              />
            </div>
            <div className="p-2 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/35">
              <span className="text-[10px] font-bold text-amber-800 dark:text-amber-300 block">الصافي</span>
              <span className="font-mono font-black text-amber-700 dark:text-amber-400 tabular-nums">
                {netReturn.toLocaleString('en-US')} {currLabel}
              </span>
              {currencyCode !== 'YER' && (
                <span className="block text-[9px] text-slate-500 tabular-nums">
                  {netBaseYER.toLocaleString('en-US')} ر.ي
                </span>
              )}
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
              <span className="text-[10px] text-slate-500 block">المدفوع / الصندوق</span>
              <span className="font-mono font-bold tabular-nums">
                {(operationMode === 'credit' ? 0 : netReturn).toLocaleString('en-US')}
              </span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
              <span className="text-[10px] text-slate-500 block">تخفيض ذمة العميل</span>
              <span className="font-mono font-bold text-blue-600 tabular-nums">
                {(operationMode === 'credit' ? netReturn : 0).toLocaleString('en-US')}
              </span>
            </div>
            <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
              <span className="text-[10px] text-slate-500 block">حالة التسوية</span>
              <span className="font-extrabold text-[10px] text-slate-900 dark:text-white">
                {operationMode === 'credit'
                  ? 'آجل (خصم ذمة)'
                  : operationMode === 'bank_transfer'
                  ? 'تحويل صرافة/بنك'
                  : 'نقدي (صرف صندوق)'}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              الترحيل: زيادة المخزون ({totalReturnedUnits} وحدة) · خصم الأصناف: {totalLineDiscounts.toLocaleString('en-US')} ·{' '}
              {operationMode === 'credit'
                ? `تخفيض حساب ${customerName}`
                : operationMode === 'bank_transfer'
                ? 'خصم تحويل صرافة/بنك'
                : `صرف نقدي من ${activeCashDrawerObj?.name || 'الصندوق'}`}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleMobileShare()}
                className="min-h-[38px] px-3 rounded border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5 text-teal-600" />
                <span>مشاركة</span>
              </button>
              <button
                type="button"
                onClick={handleSubmitReturn}
                className="flex-1 sm:flex-none min-h-[38px] px-4 rounded bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{editingReturnInvoice ? 'حفظ التعديلات' : 'حفظ وترحيل المردود'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* شريط بيانات السجل السفلي بنمط أونكس */}
        <div className="bg-slate-100 dark:bg-slate-800/90 border-t border-slate-300 dark:border-slate-700 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-600 dark:text-slate-300 font-semibold">
          <div className="flex flex-wrap items-center gap-3">
            <span>
              المستخدم: <strong className="text-slate-900 dark:text-white">{activeUserName}</strong>
            </span>
            <span>
              الفرع: <strong className="text-slate-900 dark:text-white">{branchName}</strong>
            </span>
            <span>
              السجل: <strong className="font-mono text-amber-700 dark:text-amber-300">{activeRecordNumber}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span>العملة: {currLabel} (1 = {exchangeRate})</span>
            <span>التاريخ: {returnDate}</span>
          </div>
        </div>
      </section>

      {/* Modal: البحث والاستعلام وتحميل سجل مردود للتعديل أو الطباعة */}
      {isQueryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full sm:max-w-2xl bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-3.5 py-2.5 bg-slate-800 text-white flex items-center justify-between gap-2">
              <div>
                <h3 className="text-xs sm:text-sm font-black">البحث والاستعلام في مردودات المبيعات</h3>
                <p className="text-[10px] text-slate-300 tabular-nums">
                  إجمالي السجلات: {pastReturnInvoices.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsQueryModalOpen(false)}
                aria-label="إغلاق الاستعلام"
                className="p-1.5 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 border-b border-slate-200 dark:border-slate-700">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={querySearch}
                  onChange={(e) => setQuerySearch(e.target.value)}
                  placeholder="ابحث برقم المردود، اسم العميل، أو الصنف..."
                  className="w-full min-h-[36px] pr-9 pl-3 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
              {filteredPastReturns.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  لا توجد فواتير مردود مبيعات مطابقة للبحث.
                </div>
              ) : (
                filteredPastReturns.map((ret) => (
                  <div
                    key={ret.id}
                    className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs font-extrabold tabular-nums">
                        <span className="font-mono text-amber-700 dark:text-amber-300">{ret.invoiceNumber}</span>
                        <span>·</span>
                        <span className="truncate">{ret.partyName}</span>
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {ret.date} · {ret.items.length} صنف ·{' '}
                        <strong className="font-mono text-amber-700">
                          {(ret.netAmount ?? ret.totalAmount).toLocaleString('en-US')} {ret.currencySymbol || 'يمني'}
                        </strong>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          loadReturnRecordForEdit(ret);
                          setIsQueryModalOpen(false);
                        }}
                        className="px-2.5 py-1.5 rounded bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>فتح للتعديل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsQueryModalOpen(false);
                          openModal('invoicePreview', ret);
                        }}
                        className="px-2.5 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" />
                        <span>طباعة</span>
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
        onScan={(code) => {
          const clean = code.trim();
          let matchedUnit: ProductUnitOption | undefined;
          const found = products.find((p) => {
            if (p.barcode === clean || p.additionalBarcodes?.includes(clean)) return true;
            const unitHit = p.units?.find((u) => u.barcode?.trim() === clean);
            if (unitHit) {
              matchedUnit = unitHit;
              return true;
            }
            return false;
          });
          if (found) {
            handleAddCatalogItem(found, matchedUnit);
          } else {
            setErrorMsg(`الباركود (${code}) غير مسجل في دليل الأصناف.`);
          }
          setIsScannerOpen(false);
        }}
        title="مسح باركود صنف المرتجع"
      />

      <QuickProductSearchModal
        isOpen={isQuickSearchOpen}
        mode="sale"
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
