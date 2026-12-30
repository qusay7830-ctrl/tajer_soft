import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Plus,
  Trash2,
  Printer,
  RotateCcw,
  Warehouse as WarehouseIcon,
  DollarSign,
  Calendar,
  User,
  Hash,
  X,
  CreditCard,
  Banknote,
  Check,
  Truck,
  PackagePlus,
  Search,
  AlertTriangle,
  Share2,
  Send,
  Award,
  ImageDown,
  Landmark,
  Clock,
  Edit3,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  FileText,
  Layers,
  Tag,
  CalendarClock,
  MapPin,
  Eye,
  Lock,
  ShieldCheck,
  CheckCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { InvoiceLineItem, CurrencyCode, ProductItem, Invoice, PostingStatus } from '../../types';
import { BarcodeScannerModal } from '../modals/BarcodeScannerModal';
import { QuickProductSearchModal } from '../modals/QuickProductSearchModal';
import { SmartProductPicker } from '../SmartProductPicker';
import { OfficialTaxInvoiceSheet, ReadingModeButton } from '../OfficialTaxDocument';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { DocumentViewButton } from '../DocumentViewButton';
import { shareProfessionalDocument, buildWhatsappShareHref } from '../../utils/pdfShare';
import { tafqeet } from '../../utils/tafqeet';

interface PurchasesScreenProps {
  isModal?: boolean;
  onClose?: () => void;
  onSuccess?: () => void;
}

export const PurchasesScreen: React.FC<PurchasesScreenProps> = ({
  isModal = false,
  onClose,
  onSuccess,
}) => {
  const {
    products,
    accounts,
    warehouses,
    currencies,
    invoices,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    editingInvoice,
    setEditingInvoice,
    openModal,
    setActiveTab,
    getCurrencyRateInYER,
    convertToBaseYER,
    draftPurchaseFromQuote,
    setDraftPurchaseFromQuote,
    storeSettings,
    updateStoreSettings,
    supplierQuotes,
    draftPurchaseFromPO,
    setDraftPurchaseFromPO,
    saveInvoiceDraft,
    isReadingMode,
    setIsReadingMode,
    cashDrawers,
    installments,
    addInstallment,
    securitySettings,
    firebaseUser,
    costCenters,
    branches,
    activeBranch,
    getBranchDefaultWarehouseId,
    getBranchDefaultDrawerId,
  } = useApp();

  const [modalLocalReadingMode, setModalLocalReadingMode] = useState(false);
  const activeReadingMode = isModal ? modalLocalReadingMode : isReadingMode;
  const toggleActiveReadingMode = () => {
    if (isModal) {
      setModalLocalReadingMode((prev) => !prev);
    } else {
      setIsReadingMode(!isReadingMode);
    }
  };

  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isQuickSearchOpen, setIsQuickSearchOpen] = useState(false);
  const [isInvoiceSearchOpen, setIsInvoiceSearchOpen] = useState(false);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [onyxTab, setOnyxTab] = useState<'main' | 'other' | 'additional' | 'installments' | 'geo'>('main');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [quoteLoadedNotice, setQuoteLoadedNotice] = useState<string | null>(null);
  const [linkedPoId, setLinkedPoId] = useState<string>('');
  const [matchedQuoteId, setMatchedQuoteId] = useState<string>('');
  const [isFreeSamples, setIsFreeSamples] = useState<boolean>(false);
  const [earlyPaymentDiscount, setEarlyPaymentDiscount] = useState<number>(0);
  const [latePaymentPenalty, setLatePaymentPenalty] = useState<number>(0);
  const [recoverableDraft, setRecoverableDraft] = useState<{
    supplierName: string;
    supplierPhone?: string;
    purchaseType?: 'credit' | 'cash';
    warehouseId?: string;
    currencyCode?: CurrencyCode;
    lines: InvoiceLineItem[];
    discountAmount?: number;
    shippingFee?: number;
    unloadingFee?: number;
    customsFee?: number;
    notes?: string;
    savedAt: string;
  } | null>(null);

  const editingPurchaseInvoice = editingInvoice?.type === 'purchase' ? editingInvoice : null;
  const isEditing = Boolean(editingPurchaseInvoice);
  const isLockedRecord = Boolean(
    editingPurchaseInvoice && (editingPurchaseInvoice.isLocked || editingPurchaseInvoice.postingStatus === 'approved')
  );
  const skipNextPaidSyncRef = React.useRef(false);
  const [postingStatus, setPostingStatus] = useState<PostingStatus>('posted');
  const EMERGENCY_PURCHASE_DRAFT_KEY = 'tajer_emergency_purchase_draft_v1';

  const normalizeDrwCurr = (drw?: { currencyCode?: CurrencyCode; currencySymbol?: string }): CurrencyCode => {
    if (!drw) return 'YER';
    if (drw.currencyCode === 'SAR' || drw.currencySymbol?.includes('سعودي') || drw.currencySymbol === 'ر.س') return 'SAR';
    if (drw.currencyCode === 'USD' || drw.currencySymbol?.includes('دولار') || drw.currencySymbol === '$') return 'USD';
    return (drw.currencyCode as CurrencyCode) || 'YER';
  };
  const pickMatchingDrawerId = (code: CurrencyCode, branchOverrideId?: string): string => {
    const bId = branchOverrideId || activeBranch.id;
    const branchDefaultId = getBranchDefaultDrawerId(bId);
    const branchDefaultDrw = cashDrawers.find((d) => d.id === branchDefaultId);
    if (branchDefaultDrw && normalizeDrwCurr(branchDefaultDrw) === code) {
      return branchDefaultDrw.id;
    }
    const branchCurrDrw = cashDrawers.find(
      (d) => (d.branchId === bId || d.id === branchDefaultId) && normalizeDrwCurr(d) === code
    );
    if (branchCurrDrw) return branchCurrDrw.id;
    if (code === 'YER' && branchDefaultDrw) return branchDefaultDrw.id;
    return cashDrawers.find((d) => normalizeDrwCurr(d) === code)?.id || branchDefaultId || cashDrawers[0]?.id || '';
  };

  // 1. Header & Onyx Fields
  const [branchName, setBranchName] = useState<string>(
    () =>
      activeBranch?.name ||
      storeSettings.defaultBranchName ||
      (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );
  const [geoRegion, setGeoRegion] = useState<string>('');
  const [geoAddress, setGeoAddress] = useState<string>('');
  const [installmentPartsCount, setInstallmentPartsCount] = useState<number>(3);
  const [purchasePayMode, setPurchasePayMode] = useState<'credit' | 'cash' | 'bank_transfer' | 'partial'>('credit');
  const purchaseType: 'credit' | 'cash' =
    purchasePayMode === 'credit' || purchasePayMode === 'partial' ? 'credit' : 'cash';
  const [selectedDrawerId, setSelectedDrawerId] = useState<string>(() => pickMatchingDrawerId('YER'));
  const [isReturn, setIsReturn] = useState<boolean>(false);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(() => {
    const rawWh = warehouses.find((w) => w.name.includes('المواد الأولية')) || warehouses[0];
    return getBranchDefaultWarehouseId() || storeSettings.defaultWarehouseId || storeSettings.mainWarehouseId || rawWh?.id || '';
  });
  const [invoiceCurrencyCode, setInvoiceCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [shippingMethod, setShippingMethod] = useState<'by_value' | 'by_qty' | 'invoice_only'>('by_value');
  const [costCenterId, setCostCenterId] = useState<string>('');
  const activeCostCenters = useMemo(
    () => costCenters.filter((c) => c.isActive),
    [costCenters]
  );

  // 2. Supplier & Documentation
  const [supplierName, setSupplierName] = useState<string>('');
  const [supplierPhone, setSupplierPhone] = useState<string>('');
  const [externalRef, setExternalRef] = useState<string>('');
  const [shipmentNumber, setShipmentNumber] = useState<string>('');
  const [shipmentCarrier, setShipmentCarrier] = useState<string>('');
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });
  const [qualityStatus, setQualityStatus] = useState<'accepted' | 'rejected' | 'partial_damage'>('accepted');
  const [qualityNotes, setQualityNotes] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>(() => new Date().toISOString().split('T')[0]);

  const purchaseCount = invoices.filter((i) => i.type === 'purchase').length;
  const generatedInvoiceNumber = editingPurchaseInvoice
    ? editingPurchaseInvoice.invoiceNumber
    : `رقم #${purchaseCount + 1}`;
  const [manualInvoiceNumber, setManualInvoiceNumber] = useState<string>('');
  const autoInvoiceNumber =
    storeSettings.invoiceNumberingMode === 'manual' && manualInvoiceNumber.trim()
      ? manualInvoiceNumber.trim()
      : generatedInvoiceNumber;

  // 3. Lines
  const [lines, setLines] = useState<InvoiceLineItem[]>([]);

  // Staging line
  const [draftProduct, setDraftProduct] = useState<ProductItem | null>(null);
  const [draftUnit, setDraftUnit] = useState<string>('حبة');
  const [draftUnitFactor, setDraftUnitFactor] = useState<number>(1);
  const [draftQty, setDraftQty] = useState<number>(1);
  const [draftPrice, setDraftPrice] = useState<number>(0);
  const [draftDiscount, setDraftDiscount] = useState<number>(0);

  // 4. Financial Summary
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [shippingFee, setShippingFee] = useState<number>(0);
  const [unloadingFee, setUnloadingFee] = useState<number>(0);
  const [customsFee, setCustomsFee] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const otherFees = (Number(shippingFee) || 0) + (Number(unloadingFee) || 0) + (Number(customsFee) || 0);

  const resetFormToClean = () => {
    setBranchName(
      activeBranch?.name ||
        storeSettings.defaultBranchName ||
        (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
    );
    setFiscalYear(storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setGeoRegion('');
    setGeoAddress('');
    setConfirmDeleteOpen(false);
    setPurchasePayMode('credit');
    setSelectedDrawerId(pickMatchingDrawerId('YER'));
    setIsReturn(false);
    setSelectedWarehouseId(getBranchDefaultWarehouseId() || storeSettings.defaultWarehouseId || storeSettings.mainWarehouseId || warehouses[0]?.id || '');
    setInvoiceCurrencyCode('YER');
    setExchangeRate(1);
    setShippingMethod('by_value');
    setSupplierName('');
    setSupplierPhone('');
    setExternalRef('');
    setShipmentNumber('');
    setShipmentCarrier('');
    const d = new Date();
    d.setDate(d.getDate() + 30);
    setDueDate(d.toISOString().split('T')[0]);
    setQualityStatus('accepted');
    setQualityNotes('');
    setManualInvoiceNumber('');
    setNotes('');
    setInvoiceDate(new Date().toISOString().split('T')[0]);
    setLines([]);
    setDiscountAmount(0);
    setShippingFee(0);
    setUnloadingFee(0);
    setCustomsFee(0);
    setPaidAmount(0);
    setLinkedPoId('');
    setMatchedQuoteId('');
    setIsFreeSamples(false);
    setEarlyPaymentDiscount(0);
    setLatePaymentPenalty(0);
    setPostingStatus('posted');
    setCostCenterId('');
    setValidationError(null);
    setOnyxTab('main');
    try {
      localStorage.removeItem(EMERGENCY_PURCHASE_DRAFT_KEY);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!selectedWarehouseId && warehouses[0]) {
      setSelectedWarehouseId(getBranchDefaultWarehouseId() || warehouses[0].id);
    }
  }, [selectedWarehouseId, warehouses, getBranchDefaultWarehouseId]);

  useEffect(() => {
    if (isEditing) return;
    setBranchName(activeBranch.name);
    setSelectedWarehouseId(getBranchDefaultWarehouseId(activeBranch.id));
    setSelectedDrawerId(pickMatchingDrawerId(invoiceCurrencyCode, activeBranch.id));
  }, [activeBranch.id, activeBranch.name, isEditing]);

  useEffect(() => {
    if (editingPurchaseInvoice) {
      skipNextPaidSyncRef.current = true;
      const isPartialHydrated =
        editingPurchaseInvoice.status === 'partial' ||
        (editingPurchaseInvoice.purchaseType === 'credit' &&
          (editingPurchaseInvoice.paidAmount || 0) > 0 &&
          (editingPurchaseInvoice.remainingAmount || 0) > 0);
      const hydratedMode: 'credit' | 'cash' | 'bank_transfer' | 'partial' =
        editingPurchaseInvoice.paymentMethod === 'bank_transfer'
          ? 'bank_transfer'
          : isPartialHydrated
          ? 'partial'
          : editingPurchaseInvoice.purchaseType === 'cash' || editingPurchaseInvoice.paymentMethod === 'cash'
          ? 'cash'
          : 'credit';
      setBranchName(
        editingPurchaseInvoice.branchName ||
          storeSettings.defaultBranchName ||
          (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
      );
      setFiscalYear(
        editingPurchaseInvoice.fiscalYear ||
          storeSettings.activeFiscalYear ||
          new Date().getFullYear().toString()
      );
      setGeoRegion(editingPurchaseInvoice.geoRegion || '');
      setGeoAddress(editingPurchaseInvoice.geoAddress || '');
      setExternalRef(editingPurchaseInvoice.relatedInvoiceNumber || '');
      setPurchasePayMode(hydratedMode);
      setIsReturn(Boolean(editingPurchaseInvoice.isReturn));
      setSelectedWarehouseId(editingPurchaseInvoice.warehouseId || warehouses[0]?.id || '');
      const curr = editingPurchaseInvoice.currencyCode || 'YER';
      setInvoiceCurrencyCode(curr);
      setExchangeRate(editingPurchaseInvoice.exchangeRate || getCurrencyRateInYER(curr));
      setSelectedDrawerId(
        editingPurchaseInvoice.cashDrawerId ||
          cashDrawers.find((d) => normalizeDrwCurr(d) === curr)?.id ||
          cashDrawers[0]?.id ||
          ''
      );
      setShippingMethod(
        editingPurchaseInvoice.allocateShippingToCost
          ? editingPurchaseInvoice.shippingAllocationMethod || 'by_value'
          : 'invoice_only'
      );
      setSupplierName(editingPurchaseInvoice.partyName || '');
      setSupplierPhone(editingPurchaseInvoice.partyPhone || '');
      setShipmentNumber(editingPurchaseInvoice.shipmentNumber || '');
      setShipmentCarrier(editingPurchaseInvoice.shipmentCarrier || '');
      if (editingPurchaseInvoice.dueDate) setDueDate(editingPurchaseInvoice.dueDate);
      setQualityStatus(editingPurchaseInvoice.qualityStatus || 'accepted');
      setQualityNotes(editingPurchaseInvoice.qualityNotes || '');
      setNotes(editingPurchaseInvoice.notes || '');
      setInvoiceDate(editingPurchaseInvoice.date || new Date().toISOString().split('T')[0]);
      setLines(editingPurchaseInvoice.items || []);
      setDiscountAmount(editingPurchaseInvoice.discountAmount || 0);
      setCustomsFee(editingPurchaseInvoice.customsFee || 0);
      setShippingFee(Math.max(0, (editingPurchaseInvoice.otherFees || 0) - (editingPurchaseInvoice.customsFee || 0)));
      setUnloadingFee(0);
      setPaidAmount(editingPurchaseInvoice.paidAmount || 0);
      setLinkedPoId(editingPurchaseInvoice.purchaseOrderId || '');
      setMatchedQuoteId(editingPurchaseInvoice.matchedQuoteId || '');
      setIsFreeSamples(Boolean(editingPurchaseInvoice.isFreeSamples));
      setEarlyPaymentDiscount(editingPurchaseInvoice.earlyPaymentDiscount || 0);
      setLatePaymentPenalty(editingPurchaseInvoice.latePaymentPenalty || 0);
      setPostingStatus(
        editingPurchaseInvoice.postingStatus || (editingPurchaseInvoice.isLocked ? 'approved' : 'posted')
      );
      setCostCenterId(editingPurchaseInvoice.costCenterId || '');
      setValidationError(null);
    }
  }, [editingPurchaseInvoice, warehouses, getCurrencyRateInYER, cashDrawers, storeSettings.storeName]);

  const currencyLabel =
    invoiceCurrencyCode === 'YER'
      ? 'يمني'
      : invoiceCurrencyCode === 'SAR'
      ? 'سعودي'
      : invoiceCurrencyCode === 'USD'
      ? 'دولار'
      : invoiceCurrencyCode;
  const activeWarehouse = warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];
  const suppliersList = useMemo(() => accounts.filter((a) => a.type === 'supplier'), [accounts]);
  const matchedSupplier = suppliersList.find((a) => a.name === supplierName.trim());

  const totalQuantity = lines.reduce((acc, cur) => acc + (Number(cur.quantity) || 0) + (Number(cur.freeQuantity) || 0), 0);
  const subtotal = lines.reduce((acc, cur) => acc + cur.subtotal, 0);
  const totalBaseUnits = lines.reduce(
    (acc, cur) => acc + Math.max(1, cur.baseQuantity ?? cur.quantity * (cur.unitFactor || 1)),
    0
  );
  const totalLineDiscounts = lines.reduce((acc, cur) => acc + (cur.discount || 0), 0);
  const totalCombinedDiscount = totalLineDiscounts + (Number(discountAmount) || 0);
  const taxableBase = Math.max(0, subtotal - (Number(discountAmount) || 0));
  const vatAmount =
    storeSettings.enableVatTax && !isFreeSamples && !storeSettings.hideTaxInPurchases
      ? Math.round(taxableBase * ((storeSettings.vatRatePercent ?? 15) / 100) * 100) / 100
      : 0;
  const rawNetAmount = isFreeSamples ? 0 : Math.max(0, taxableBase + vatAmount + otherFees);
  const netAmount = storeSettings.autoRoundTotals ? Math.round(rawNetAmount) : rawNetAmount;
  const remainingAmount = isFreeSamples ? 0 : Math.max(0, netAmount - (Number(paidAmount) || 0));
  const baseNetAmountYER = convertToBaseYER(netAmount, invoiceCurrencyCode, exchangeRate);
  const tafqeetText = tafqeet(netAmount, currencyLabel);

  const buildPreviewInvoiceObject = (): Invoice => ({
    id: editingPurchaseInvoice?.id || `preview-pur-${Date.now()}`,
    invoiceNumber: autoInvoiceNumber,
    type: 'purchase',
    purchaseType,
    isReturn,
    partyName: supplierName.trim() || 'مورد نقدي',
    partyPhone: supplierPhone.trim(),
    branchName: branchName.trim() || undefined,
    warehouseId: selectedWarehouseId,
    warehouseName: activeWarehouse?.name,
    geoRegion: geoRegion.trim() || undefined,
    geoAddress: geoAddress.trim() || undefined,
    relatedInvoiceNumber: externalRef.trim() || undefined,
    currencyCode: invoiceCurrencyCode,
    currencySymbol: currencyLabel,
    exchangeRate,
    date: invoiceDate,
    items: lines,
    subtotal,
    discountAmount: totalCombinedDiscount,
    otherFees,
    taxAmount: vatAmount,
    netAmount,
    paidAmount: Number(paidAmount) || 0,
    remainingAmount,
    totalAmount: netAmount,
    paymentMethod: (purchasePayMode === 'partial' ? 'credit' : purchasePayMode) as 'cash' | 'credit' | 'bank_transfer',
    cashDrawerId: selectedDrawerId || undefined,
    cashDrawerName: cashDrawers.find((d) => d.id === selectedDrawerId)?.name,
    costCenterId: costCenterId || undefined,
    costCenterName: costCenters.find((c) => c.id === costCenterId)?.name,
    notes: notes.trim() || undefined,
    status: remainingAmount === 0 ? 'paid' : (Number(paidAmount) || 0) > 0 ? 'partial' : 'pending',
    isLocked: false,
  });

  const upcomingSupplierDues = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return invoices.filter((inv) => {
      if (inv.type !== 'purchase' || inv.isReturn || (inv.remainingAmount ?? 0) <= 0 || !inv.dueDate) return false;
      const due = new Date(inv.dueDate);
      const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      return diffDays <= 3;
    });
  }, [invoices]);

  const draftProductQuotes = useMemo(() => {
    if (!draftProduct) return [];
    return supplierQuotes
      .filter((q) => q.items.some((it) => it.productId === draftProduct.id))
      .map((q) => {
        const it = q.items.find((x) => x.productId === draftProduct.id)!;
        const unitYER = convertToBaseYER(it.unitPrice, q.currencyCode, q.exchangeRate);
        return { quote: q, item: it, unitYER };
      })
      .sort((a, b) => a.unitYER - b.unitYER);
  }, [draftProduct, supplierQuotes, convertToBaseYER]);

  const handleInvoiceCurrencyChange = (nextCode: CurrencyCode) => {
    const oldRate = Math.max(0.01, exchangeRate || 1);
    const nextRate = getCurrencyRateInYER(nextCode);
    setInvoiceCurrencyCode(nextCode);
    setExchangeRate(nextRate);
    const matchingDrw = cashDrawers.find((d) => normalizeDrwCurr(d) === nextCode);
    if (matchingDrw) setSelectedDrawerId(matchingDrw.id);
    if (nextRate > 0) {
      const ratio = oldRate / nextRate;
      if (draftProduct) {
        setDraftPrice((prev) => Math.round(prev * ratio * 100) / 100);
      }
      if (lines.length > 0) {
        setLines((prev) =>
          prev.map((l) => {
            const convertedPrice = Math.round(l.unitPrice * ratio * 100) / 100;
            return {
              ...l,
              unitPrice: convertedPrice,
              subtotal: Math.max(0, Math.round((l.quantity * convertedPrice - (l.discount || 0)) * 100) / 100),
            };
          })
        );
      }
    }
  };

  useEffect(() => {
    if (draftPurchaseFromQuote) {
      setSupplierName(draftPurchaseFromQuote.supplierName);
      setSupplierPhone(draftPurchaseFromQuote.supplierPhone || '');
      setInvoiceCurrencyCode(draftPurchaseFromQuote.currencyCode);
      setExchangeRate(draftPurchaseFromQuote.exchangeRate || getCurrencyRateInYER(draftPurchaseFromQuote.currencyCode));
      setLines(draftPurchaseFromQuote.items);
      setShippingFee(draftPurchaseFromQuote.shippingCost || 0);
      setUnloadingFee(0);
      setShippingMethod((draftPurchaseFromQuote.shippingCost || 0) > 0 ? 'by_value' : 'invoice_only');
      setMatchedQuoteId(draftPurchaseFromQuote.id);
      setNotes(`محولة من عرض سعر المورد (${draftPurchaseFromQuote.quoteNumber})${draftPurchaseFromQuote.notes ? ` · ${draftPurchaseFromQuote.notes}` : ''}`);
      setQuoteLoadedNotice(`تم استيراد بيانات عرض السعر ${draftPurchaseFromQuote.quoteNumber} بنجاح — راجع الكميات والتكلفة ثم اعتمد الفاتورة.`);
      setDraftPurchaseFromQuote(null);
    }
  }, [draftPurchaseFromQuote, setDraftPurchaseFromQuote, getCurrencyRateInYER]);

  useEffect(() => {
    if (draftPurchaseFromPO) {
      setSupplierName(draftPurchaseFromPO.supplierName);
      setSupplierPhone(draftPurchaseFromPO.supplierPhone || '');
      if (draftPurchaseFromPO.warehouseId) setSelectedWarehouseId(draftPurchaseFromPO.warehouseId);
      setInvoiceCurrencyCode(draftPurchaseFromPO.currencyCode);
      setExchangeRate(draftPurchaseFromPO.exchangeRate || getCurrencyRateInYER(draftPurchaseFromPO.currencyCode));
      setLines(draftPurchaseFromPO.items);
      setShippingFee(draftPurchaseFromPO.shippingCost || 0);
      setUnloadingFee(0);
      setShippingMethod((draftPurchaseFromPO.shippingCost || 0) > 0 ? 'by_value' : 'invoice_only');
      setLinkedPoId(draftPurchaseFromPO.id);
      setNotes(`مطابقة وتنفيذ أمر الشراء الرسمي (${draftPurchaseFromPO.poNumber})${draftPurchaseFromPO.notes ? ` · ${draftPurchaseFromPO.notes}` : ''}`);
      setQuoteLoadedNotice(`تم تحميل بيانات أمر الشراء ${draftPurchaseFromPO.poNumber} بنجاح — يمكنك مطابقة الكميات والأسعار قبل الاعتماد.`);
      setDraftPurchaseFromPO(null);
    }
  }, [draftPurchaseFromPO, setDraftPurchaseFromPO, getCurrencyRateInYER]);

  useEffect(() => {
    if (isEditing) return;
    try {
      const raw = localStorage.getItem(EMERGENCY_PURCHASE_DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.lines) && parsed.lines.length > 0) {
          setRecoverableDraft(parsed);
        }
      }
    } catch {
      // ignore
    }
  }, [isEditing]);

  useEffect(() => {
    if (isEditing) return;
    if (lines.length === 0 && !supplierName.trim()) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          EMERGENCY_PURCHASE_DRAFT_KEY,
          JSON.stringify({
            supplierName,
            supplierPhone,
            purchaseType,
            warehouseId: selectedWarehouseId,
            currencyCode: invoiceCurrencyCode,
            lines,
            discountAmount,
            shippingFee,
            unloadingFee,
            customsFee,
            notes,
            savedAt: new Date().toLocaleTimeString('ar-YE', { hour: '2-digit', minute: '2-digit' }),
          })
        );
      } catch {
        // ignore
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [
    isEditing,
    supplierName,
    supplierPhone,
    purchaseType,
    selectedWarehouseId,
    invoiceCurrencyCode,
    lines,
    discountAmount,
    shippingFee,
    unloadingFee,
    customsFee,
    notes,
  ]);

  useEffect(() => {
    if (skipNextPaidSyncRef.current) {
      skipNextPaidSyncRef.current = false;
      return;
    }
    if (purchasePayMode === 'cash' || purchasePayMode === 'bank_transfer') {
      setPaidAmount(netAmount);
    } else if (purchasePayMode === 'credit') {
      setPaidAmount(0);
    } else if (purchasePayMode === 'partial') {
      setPaidAmount((prev) => {
        if (netAmount <= 0) return 0;
        if (prev <= 0 || prev >= netAmount) {
          return Math.round(netAmount * 0.5 * 100) / 100;
        }
        return prev;
      });
    }
  }, [purchasePayMode, netAmount]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2' && !isScannerOpen) {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isScannerOpen]);

  const computePurchaseUnitPrice = (
    prod: ProductItem,
    factor: number,
    unitCostPriceYER?: number
  ) => {
    const safeRate = Math.max(0.01, exchangeRate || 1);
    const baseCostYER = prod.costPrice || Math.round(prod.salePrice * 0.8);
    const targetYER =
      typeof unitCostPriceYER === 'number' && unitCostPriceYER > 0
        ? unitCostPriceYER
        : baseCostYER * factor;
    return invoiceCurrencyCode === 'YER'
      ? Math.round(targetYER * 100) / 100
      : Math.round((targetYER / safeRate) * 100) / 100;
  };

  const handleSelectCatalogProduct = (targetProduct: ProductItem) => {
    setValidationError(null);
    const baseUnitOpt = targetProduct.units?.[0];
    const initUnit = baseUnitOpt?.name || targetProduct.unit || 'حبة';
    const initFactor = baseUnitOpt?.conversionFactor || 1;

    setDraftProduct(targetProduct);
    setDraftUnit(initUnit);
    setDraftUnitFactor(initFactor);
    setDraftQty(10);
    setDraftPrice(computePurchaseUnitPrice(targetProduct, initFactor, baseUnitOpt?.costPrice));
    setDraftDiscount(0);
  };

  const handleDraftUnitChange = (unitName: string) => {
    setDraftUnit(unitName);
    if (!draftProduct) return;
    const matchedOpt = draftProduct.units?.find((u) => u.name === unitName);
    const nextFactor = matchedOpt ? matchedOpt.conversionFactor : 1;
    setDraftUnitFactor(nextFactor);
    setDraftPrice(computePurchaseUnitPrice(draftProduct, nextFactor, matchedOpt?.costPrice));
  };

  const handleConfirmAddDraftLine = () => {
    if (!draftProduct) {
      setValidationError('الرجاء البحث واختيار صنف مسجل من القائمة أعلاه أولاً ثم الضغط على (+)');
      return;
    }

    const qty = Math.max(1, Number(draftQty) || 1);
    const price = Math.max(0, Number(draftPrice) || 0);
    const lineDiscount = Math.max(0, Number(draftDiscount) || 0);
    const factor = draftUnitFactor || 1;
    const unitCostBase = Math.round((price / factor) * 100) / 100;

    setValidationError(null);

    const existingIndex = lines.findIndex(
      (l) => l.productId === draftProduct.id && l.unit === draftUnit
    );
    if (existingIndex > -1) {
      setLines((prev) => {
        const copy = [...prev];
        const line = copy[existingIndex];
        const newQty = line.quantity + qty;
        const mergedDiscount = (line.discount || 0) + lineDiscount;
        copy[existingIndex] = {
          ...line,
          quantity: newQty,
          unitPrice: price,
          costPrice: unitCostBase,
          discount: mergedDiscount,
          baseQuantity: newQty * factor,
          subtotal: Math.max(0, newQty * price - mergedDiscount),
        };
        return copy;
      });
    } else {
      setLines((prev) => [
        ...prev,
        {
          productId: draftProduct.id,
          productCode: draftProduct.barcode || draftProduct.id.slice(-5),
          productName: draftProduct.name,
          unit: draftUnit,
          unitFactor: factor,
          baseQuantity: qty * factor,
          quantity: qty,
          freeQuantity: 0,
          unitPrice: price,
          discount: lineDiscount,
          costPrice: unitCostBase,
          subtotal: Math.max(0, qty * price - lineDiscount),
        },
      ]);
    }

    setDraftProduct(null);
    setDraftUnit('حبة');
    setDraftUnitFactor(1);
    setDraftQty(10);
    setDraftPrice(0);
    setDraftDiscount(0);
  };

  const handleBarcodeScanned = (code: string, matchedProduct?: ProductItem) => {
    if (matchedProduct) {
      handleSelectCatalogProduct(matchedProduct);
      const unitByBarcode = matchedProduct.units?.find((u) => u.barcode && u.barcode.trim() === code.trim());
      if (unitByBarcode) {
        setDraftUnit(unitByBarcode.name);
        setDraftUnitFactor(unitByBarcode.conversionFactor);
        setDraftPrice(computePurchaseUnitPrice(matchedProduct, unitByBarcode.conversionFactor, unitByBarcode.costPrice));
      }
    } else {
      setValidationError(
        `قاعدة التأسيس أولاً: الباركود "${code}" غير معرف في دليل الأصناف والوحدات. يجب تأسيسه في الدليل قبل الشراء.`
      );
    }
  };

  const handleUpdateQuantity = (index: number, newQty: number) => {
    const val = Math.max(1, newQty);
    setLines((prev) => {
      const copy = [...prev];
      const item = copy[index];
      const disc = item.discount || 0;
      copy[index] = {
        ...item,
        quantity: val,
        baseQuantity: val * (item.unitFactor || 1),
        subtotal: Math.max(0, val * item.unitPrice - disc),
      };
      return copy;
    });
  };

  const handleUpdateFreeQuantity = (index: number, newFreeQty: number) => {
    const val = Math.max(0, newFreeQty);
    setLines((prev) => prev.map((item, i) => (i === index ? { ...item, freeQuantity: val } : item)));
  };

  const handleChangeLineUnit = (index: number, unitName: string) => {
    const item = lines[index];
    const prod = products.find((p) => p.id === item?.productId);
    const matchedOpt = prod?.units?.find((u) => u.name === unitName);
    const nextFactor = matchedOpt ? matchedOpt.conversionFactor : 1;
    const baseCost = prod?.costPrice ?? item.costPrice ?? 0;
    const nextPrice = prod
      ? computePurchaseUnitPrice(prod, nextFactor, matchedOpt?.costPrice)
      : baseCost > 0
      ? baseCost * nextFactor
      : item.unitPrice;
    const baseCostUnit = Math.round(((nextPrice * Math.max(0.01, exchangeRate || 1)) / nextFactor) * 100) / 100;
    setLines((prev) => {
      const copy = [...prev];
      const disc = copy[index].discount || 0;
      copy[index] = {
        ...copy[index],
        unit: unitName,
        unitFactor: nextFactor,
        baseQuantity: copy[index].quantity * nextFactor,
        unitPrice: nextPrice,
        costPrice: baseCostUnit,
        subtotal: Math.max(0, copy[index].quantity * nextPrice - disc),
      };
      return copy;
    });
  };

  const handleUpdatePrice = (index: number, newPrice: number) => {
    const val = Math.max(0, newPrice);
    setLines((prev) => {
      const copy = [...prev];
      const item = copy[index];
      const factor = item.unitFactor || 1;
      const disc = item.discount || 0;
      copy[index] = {
        ...item,
        unitPrice: val,
        costPrice: Math.round((val / factor) * 100) / 100,
        subtotal: Math.max(0, item.quantity * val - disc),
      };
      return copy;
    });
  };

  const handleUpdateLineDiscount = (index: number, newDiscount: number) => {
    const val = Math.max(0, newDiscount);
    setLines((prev) => {
      const copy = [...prev];
      const item = copy[index];
      copy[index] = {
        ...item,
        discount: val,
        subtotal: Math.max(0, item.quantity * item.unitPrice - val),
      };
      return copy;
    });
  };

  const handleRemoveLine = (index: number) => {
    setValidationError(null);
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  // Submit / Save Purchase Invoice
  const handleSaveInvoice = (openPrintImmediately = false, overrideStatus?: PostingStatus) => {
    const targetPostingStatus: PostingStatus = overrideStatus || postingStatus || 'posted';
    if (isLockedRecord) {
      setValidationError(
        'فاتورة الشراء هذه معتمدة ومقفلة نهائياً ولا يمكن تعديلها مباشرة — يمكنك إنشاء مردود مشتريات أو قيد تسوية.'
      );
      return;
    }
    if (!supplierName.trim()) {
      setValidationError('الرجاء إدخال أو اختيار اسم المورد');
      return;
    }
    if (
      purchasePayMode === 'partial' &&
      !isReturn &&
      !isFreeSamples &&
      remainingAmount > 0 &&
      supplierName.trim() === 'مورد نقدي'
    ) {
      setValidationError('في الدفع الجزئي (نقد + آجل) مع وجود متبقي آجل، يرجى تحديد اسم المورد لترحيل المتبقي لحسابه.');
      return;
    }
    if (lines.length === 0) {
      setValidationError('الرجاء إضافة أصناف مشتراة إلى الفاتورة');
      return;
    }
    const unregisteredLines = lines.filter((l) => !products.some((p) => p.id === l.productId));
    if (unregisteredLines.length > 0) {
      setValidationError(
        'قاعدة التأسيس أولاً: توجد أصناف غير مسجلة في دليل الأصناف. يجب تأسيس الصنف قبل إدخاله في فاتورة المشتريات.'
      );
      return;
    }
    setValidationError(null);

    const finalNotes = [
      notes.trim(),
      externalRef.trim() ? `مرجع المورد: ${externalRef.trim()}` : '',
    ]
      .filter(Boolean)
      .join(' · ');

    const activeDrawerObj = cashDrawers.find((d) => d.id === selectedDrawerId);
    const nowIso = new Date().toISOString();
    const resolvedCostCenter = costCenters.find((c) => c.id === costCenterId);
    const resolvedCostCenterName = resolvedCostCenter
      ? `${resolvedCostCenter.code} — ${resolvedCostCenter.name}`
      : undefined;

    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    if (editingPurchaseInvoice) {
      const updatedPayload: Invoice = {
        ...editingPurchaseInvoice,
        purchaseType,
        isReturn,
        partyName: supplierName.trim(),
        partyPhone: supplierPhone.trim(),
        branchId: resolvedBranchObj?.id || editingPurchaseInvoice.branchId,
        branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
        fiscalYear: fiscalYear.trim() || undefined,
        warehouseId: selectedWarehouseId,
        warehouseName: activeWarehouse?.name,
        geoRegion: geoRegion.trim() || undefined,
        geoAddress: geoAddress.trim() || undefined,
        relatedInvoiceNumber: externalRef.trim() || editingPurchaseInvoice.relatedInvoiceNumber,
        currencyCode: invoiceCurrencyCode,
        currencySymbol: currencyLabel,
        exchangeRate,
        allocateShippingToCost: !isReturn && shippingMethod !== 'invoice_only' && otherFees > 0,
        shippingAllocationMethod: (shippingMethod === 'by_qty' ? 'by_qty' : 'by_value') as 'by_qty' | 'by_value',
        date: invoiceDate,
        items: lines,
        subtotal,
        discountAmount,
        otherFees,
        customsFee: Number(customsFee) || 0,
        shipmentNumber: shipmentNumber.trim() || undefined,
        shipmentCarrier: shipmentCarrier.trim() || undefined,
        dueDate: purchaseType === 'credit' && !isReturn ? dueDate : undefined,
        qualityStatus,
        qualityNotes: qualityNotes.trim() || undefined,
        netAmount,
        paidAmount,
        remainingAmount,
        taxAmount: vatAmount,
        totalAmount: netAmount,
        paymentMethod: (purchasePayMode === 'partial' ? 'credit' : purchasePayMode) as 'cash' | 'credit' | 'bank_transfer',
        cashDrawerId: activeDrawerObj?.id || undefined,
        cashDrawerName: activeDrawerObj?.name || undefined,
        costCenterId: resolvedCostCenter?.id || undefined,
        costCenterName: resolvedCostCenterName,
        notes: finalNotes,
        purchaseOrderId: linkedPoId || undefined,
        matchedQuoteId: matchedQuoteId || undefined,
        isFreeSamples,
        earlyPaymentDiscount: Number(earlyPaymentDiscount) || undefined,
        latePaymentPenalty: Number(latePaymentPenalty) || undefined,
        postingStatus: targetPostingStatus,
        isLocked: targetPostingStatus === 'approved' ? true : editingPurchaseInvoice.isLocked,
        postedAt: targetPostingStatus !== 'draft' ? editingPurchaseInvoice.postedAt || nowIso : undefined,
        approvedAt: targetPostingStatus === 'approved' ? nowIso : editingPurchaseInvoice.approvedAt,
        approvedBy: targetPostingStatus === 'approved' ? activeUserName : editingPurchaseInvoice.approvedBy,
        status: (remainingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'pending') as 'paid' | 'partial' | 'pending',
      };
      updateInvoice(updatedPayload);
      setEditingInvoice(null);
      resetFormToClean();
      if (targetPostingStatus === 'draft') {
        setQuoteLoadedNotice(`تم تحديث مسودة الشراء (${updatedPayload.invoiceNumber}) دون ترحيل للمخزون أو الصندوق.`);
        setTimeout(() => setQuoteLoadedNotice(null), 3500);
      } else if (openPrintImmediately) {
        openModal('invoicePreview', updatedPayload);
      } else if (onSuccess) {
        onSuccess();
      }
      if (isModal && onClose) {
        onClose();
      }
      return;
    }

    const created = addInvoice({
      invoiceNumber: autoInvoiceNumber,
      type: 'purchase',
      purchaseType,
      isReturn,
      partyName: supplierName.trim(),
      partyPhone: supplierPhone.trim(),
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
      fiscalYear: fiscalYear.trim() || undefined,
      warehouseId: selectedWarehouseId,
      warehouseName: activeWarehouse?.name,
      geoRegion: geoRegion.trim() || undefined,
      geoAddress: geoAddress.trim() || undefined,
      relatedInvoiceNumber: externalRef.trim() || undefined,
      currencyCode: invoiceCurrencyCode,
      currencySymbol: currencyLabel,
      exchangeRate,
      allocateShippingToCost: !isReturn && !isFreeSamples && shippingMethod !== 'invoice_only' && otherFees > 0,
      shippingAllocationMethod: shippingMethod === 'by_qty' ? 'by_qty' : 'by_value',
      date: invoiceDate,
      items: lines,
      subtotal,
      discountAmount,
      otherFees,
      customsFee: Number(customsFee) || 0,
      shipmentNumber: shipmentNumber.trim() || undefined,
      shipmentCarrier: shipmentCarrier.trim() || undefined,
      dueDate: purchaseType === 'credit' && !isReturn && !isFreeSamples ? dueDate : undefined,
      qualityStatus,
      qualityNotes: qualityNotes.trim() || undefined,
      netAmount,
      paidAmount: isFreeSamples ? 0 : paidAmount,
      remainingAmount,
      taxAmount: vatAmount,
      totalAmount: netAmount,
      paymentMethod: (purchasePayMode === 'partial' ? 'credit' : purchasePayMode) as 'cash' | 'credit' | 'bank_transfer',
      cashDrawerId: activeDrawerObj?.id || undefined,
      cashDrawerName: activeDrawerObj?.name || undefined,
      costCenterId: resolvedCostCenter?.id || undefined,
      costCenterName: resolvedCostCenterName,
      notes: finalNotes,
      purchaseOrderId: linkedPoId || undefined,
      matchedQuoteId: matchedQuoteId || undefined,
      isFreeSamples,
      earlyPaymentDiscount: Number(earlyPaymentDiscount) || undefined,
      latePaymentPenalty: Number(latePaymentPenalty) || undefined,
      postingStatus: targetPostingStatus,
      isLocked: targetPostingStatus === 'approved',
      postedAt: targetPostingStatus !== 'draft' ? nowIso : undefined,
      approvedAt: targetPostingStatus === 'approved' ? nowIso : undefined,
      approvedBy: targetPostingStatus === 'approved' ? activeUserName : undefined,
      status: remainingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'pending',
    });

    resetFormToClean();
    if (targetPostingStatus === 'draft') {
      setQuoteLoadedNotice(`تم حفظ فاتورة الشراء (${created.invoiceNumber}) كمسودة غير مرحلة — يمكنك ترحيلها أو اعتمادها لاحقاً.`);
      setTimeout(() => setQuoteLoadedNotice(null), 4000);
    } else {
      openModal('invoicePreview', created);
    }

    if (isModal && onClose) {
      onClose();
    }
  };

  // Onyx Record Navigation & Search
  const savedPurchaseRecords = useMemo(
    () =>
      [...invoices]
        .filter((i) => i.type === 'purchase' && !i.isReturn)
        .reverse(),
    [invoices]
  );
  const currentRecordIndex = editingPurchaseInvoice
    ? savedPurchaseRecords.findIndex((i) => i.id === editingPurchaseInvoice.id)
    : -1;
  const activeUserName =
    securitySettings?.activeUserName || firebaseUser?.displayName || 'مستخدم محلي';

  const navigateToRecord = (targetIndex: number) => {
    if (savedPurchaseRecords.length === 0) return;
    const clamped = Math.max(0, Math.min(savedPurchaseRecords.length - 1, targetIndex));
    const target = savedPurchaseRecords[clamped];
    if (target) {
      setConfirmDeleteOpen(false);
      setEditingInvoice(target);
      setQuoteLoadedNotice(`تم تحميل فاتورة الشراء (${target.invoiceNumber}) — يمكنك المعاينة أو التعديل والحفظ.`);
      setTimeout(() => setQuoteLoadedNotice(null), 2600);
    }
  };

  const handleDeleteLoadedRecord = () => {
    if (!editingPurchaseInvoice) return;
    const deletedNo = editingPurchaseInvoice.invoiceNumber;
    const ok = deleteInvoice(editingPurchaseInvoice.id);
    if (ok) {
      setEditingInvoice(null);
      resetFormToClean();
      setConfirmDeleteOpen(false);
      setQuoteLoadedNotice(`تم حذف فاتورة الشراء (${deletedNo}) وعكس أثرها المخزني والمالي.`);
      setTimeout(() => setQuoteLoadedNotice(null), 3500);
    }
  };

  const filteredSearchInvoices = useMemo(() => {
    const q = invoiceSearchQuery.trim().toLowerCase();
    const list = [...invoices].filter((i) => i.type === 'purchase');
    if (!q) return list.slice(0, 30);
    return list
      .filter(
        (inv) =>
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.partyName.toLowerCase().includes(q) ||
          inv.items.some((it) => it.productName.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [invoices, invoiceSearchQuery]);

  const supplierInstallments = useMemo(() => {
    const name = supplierName.trim();
    return installments.filter(
      (ins) =>
        ins.direction === 'payable' &&
        (!name || ins.partyName === name || ins.relatedInvoiceNumber === autoInvoiceNumber)
    );
  }, [installments, supplierName, autoInvoiceNumber]);

  const handleCreateInstallmentPlan = () => {
    const baseAmt = remainingAmount > 0 ? remainingAmount : netAmount;
    const party = supplierName.trim();
    if (!party || party === 'مورد نقدي') {
      setValidationError('يرجى تحديد اسم المورد أولاً لجدولة دفعاته.');
      return;
    }
    if (baseAmt <= 0) {
      setValidationError('المبلغ المتبقي يساوي صفر — لا توجد ذمة لجدولتها كدفعات.');
      return;
    }
    const parts = Math.max(1, Math.min(24, installmentPartsCount || 1));
    const perPart = Math.round((baseAmt / parts) * 100) / 100;
    const startDate = new Date(dueDate || invoiceDate);
    for (let i = 0; i < parts; i++) {
      const d = new Date(startDate);
      d.setMonth(d.getMonth() + i);
      const amt = i === parts - 1 ? Math.round((baseAmt - perPart * (parts - 1)) * 100) / 100 : perPart;
      addInstallment({
        partyName: party,
        partyPhone: supplierPhone.trim() || undefined,
        direction: 'payable',
        relatedInvoiceNumber: autoInvoiceNumber,
        dueDate: d.toISOString().split('T')[0],
        amount: amt,
        currencySymbol: currencyLabel,
        status: 'pending',
        notes: `دفعة مورد ${i + 1} من ${parts} لفاتورة ${autoInvoiceNumber}`,
      });
    }
    setQuoteLoadedNotice(
      `تمت جدولة ${parts} دفعات بقيمة إجمالية ${baseAmt.toLocaleString('en-US')} ${currencyLabel} للمورد (${party}).`
    );
    setTimeout(() => setQuoteLoadedNotice(null), 4000);
  };

  if (activeReadingMode) {
    return (
      <div className="space-y-4 pb-10">
        <OfficialTaxInvoiceSheet
          storeSettings={storeSettings}
          onExitReadingMode={isModal ? () => setModalLocalReadingMode(false) : undefined}
          data={{
            invoiceNumber: autoInvoiceNumber,
            invoiceType: 'purchase',
            isReturn,
            paymentKind: purchaseType,
            date: invoiceDate,
            partyName: supplierName || 'مورد نقدي',
            partyPhone: supplierPhone,
            partyVatNumber: matchedSupplier?.vatNumber,
            warehouseName: activeWarehouse?.name,
            currencyCode: invoiceCurrencyCode,
            currencyLabel,
            exchangeRate,
            items: lines,
            subtotal,
            discountAmount: Number(discountAmount) || 0,
            otherFees: Number(otherFees) || 0,
            taxAmount: 0,
            netAmount,
            paidAmount: Number(paidAmount) || 0,
            remainingAmount,
            currentPartyBalance: matchedSupplier ? Math.abs(matchedSupplier.balance) : 0,
            notes,
            isLocked: false,
          }}
        />
      </div>
    );
  }

  return (
    <div className={`space-y-2.5 max-w-6xl mx-auto pb-10 ${isModal ? 'p-1.5' : ''}`}>
      {/* ======================================================== */}
      {/* 1. شريط نافذة أونكس + شريط العمليات الكلاسيكي للمشتريات  */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-l from-slate-800 via-slate-800 to-blue-950 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                isReturn
                  ? 'bg-amber-500 text-white'
                  : purchasePayMode === 'cash'
                  ? 'bg-emerald-500 text-white'
                  : purchasePayMode === 'partial'
                  ? 'bg-indigo-500 text-white'
                  : purchasePayMode === 'bank_transfer'
                  ? 'bg-teal-500 text-white'
                  : 'bg-sky-500 text-white'
              }`}
            >
              {isReturn ? (
                <RotateCcw className="w-3.5 h-3.5" />
              ) : purchasePayMode === 'cash' ? (
                <Banknote className="w-3.5 h-3.5" />
              ) : purchasePayMode === 'partial' ? (
                <Clock className="w-3.5 h-3.5" />
              ) : purchasePayMode === 'bank_transfer' ? (
                <Landmark className="w-3.5 h-3.5" />
              ) : (
                <Truck className="w-3.5 h-3.5" />
              )}
            </div>
            <h1 className="font-black text-xs sm:text-sm truncate">
              {isReturn ? 'فاتورة مردود مشتريات — أونكس' : 'فاتورة المشتريات — نظام أونكس'}
            </h1>
            <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold tabular-nums">
              {autoInvoiceNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                isEditing ? 'bg-sky-500/30 text-sky-200' : 'bg-blue-500/30 text-blue-100'
              }`}
            >
              {isEditing ? 'وضع التعديل' : 'سجل جديد'}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-extrabold inline-flex items-center gap-1 ${
                isLockedRecord || postingStatus === 'approved'
                  ? 'bg-indigo-500/40 text-indigo-100 border border-indigo-300/40'
                  : postingStatus === 'draft'
                  ? 'bg-amber-500/35 text-amber-100 border border-amber-300/40'
                  : 'bg-emerald-500/35 text-emerald-100 border border-emerald-300/40'
              }`}
            >
              {isLockedRecord || postingStatus === 'approved' ? (
                <>
                  <Lock className="w-3 h-3" />
                  <span>معتمد ومقفل</span>
                </>
              ) : postingStatus === 'draft' ? (
                <span>مسودة غير مرحلة</span>
              ) : (
                <>
                  <CheckCheck className="w-3 h-3" />
                  <span>مرحل</span>
                </>
              )}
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
            <span className="font-mono tabular-nums text-sky-200">{invoiceDate}</span>
            {onSuccess && (
              <button
                type="button"
                onClick={onSuccess}
                className="px-2 py-0.5 rounded bg-white/15 hover:bg-white/25 text-white font-bold cursor-pointer"
              >
                السجلات
              </button>
            )}
            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Classic Operations Toolbar + Record Navigation */}
        <div className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setEditingInvoice(null);
                resetFormToClean();
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-blue-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'draft')}
              className="min-h-[34px] px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 disabled:opacity-45 disabled:cursor-not-allowed text-amber-900 dark:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="حفظ كمسودة دون إضافة كميات للمخزن أو خصم نقدي"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>مسودة</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'posted')}
              className="min-h-[34px] px-3 py-1 rounded border border-blue-700 bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="حفظ وترحيل التوريد للمخزون والحسابات"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ وترحيل</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'approved')}
              className="min-h-[34px] px-2.5 py-1 rounded border border-indigo-700 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="اعتماد نهائي وقفل الفاتورة"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>اعتماد</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isEditing && savedPurchaseRecords.length > 0) {
                  navigateToRecord(savedPurchaseRecords.length - 1);
                } else if (!isEditing) {
                  setIsInvoiceSearchOpen(true);
                }
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs ${
                isEditing
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100'
              }`}
              title="تحميل آخر فاتورة شراء للتعديل"
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>تعديل</span>
            </button>

            <button
              type="button"
              disabled={!editingPurchaseInvoice || isLockedRecord}
              onClick={() => setConfirmDeleteOpen((prev) => !prev)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title={isLockedRecord ? 'لا يمكن حذف فاتورة معتمدة ومقفلة' : 'حذف الفاتورة المحملة وعكس أثرها'}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>

            <button
              type="button"
              onClick={() => setIsInvoiceSearchOpen(true)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>بحث</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (lines.length === 0 && !editingPurchaseInvoice) {
                  setValidationError('أضف صنفاً واحداً على الأقل لمعاينة وطباعة الفاتورة.');
                  return;
                }
                openModal('invoicePreview', editingPurchaseInvoice || buildPreviewInvoiceObject());
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>طباعة</span>
            </button>

            <DocumentViewButton
              variant="onyx"
              onBeforeOpen={() => {
                if (lines.length === 0 && !editingPurchaseInvoice) {
                  setValidationError('أضف صنفاً واحداً على الأقل لعرض ومعاينة الفاتورة.');
                  return false;
                }
                return true;
              }}
              getPayload={() => ({
                title: isReturn ? 'مردود مشتريات' : 'فاتورة مشتريات',
                subtitle: `رقم الفاتورة: ${autoInvoiceNumber} · المورد: ${supplierName || 'مورد نقدي'}`,
                storeName: storeSettings.storeName || 'تاجر سوفت',
                storePhone: storeSettings.phone,
                storeAddress: storeSettings.address,
                vatNumber: storeSettings.vatNumber,
                warehouseName: activeWarehouse?.name,
                currencyLabel,
                dateLabel: invoiceDate,
                branchName: activeBranch.name,
                fiscalYear: fiscalYear || storeSettings.activeFiscalYear,
                createdBy: activeUserName,
                amountInYER: convertToBaseYER(netAmount, invoiceCurrencyCode, exchangeRate),
                summaryRows: [
                  { label: 'نوع الشراء', value: isReturn ? 'مردود مشتريات' : purchaseType === 'cash' ? 'نقدي' : 'آجل' },
                  { label: 'إجمالي الأصناف', value: `${subtotal.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'المصاريف المضافة', value: `${otherFees.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'الصافي النهائي', value: `${netAmount.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'المدفوع', value: `${paidAmount.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'المتبقي', value: `${remainingAmount.toLocaleString('en-US')} ${currencyLabel}` },
                ],
                tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'سعر الشراء', 'الخصم', 'الإجمالي'],
                tableRows: lines.map((l) => [
                  l.productName,
                  l.unit || 'حبة',
                  String(l.quantity),
                  l.unitPrice.toLocaleString('en-US'),
                  (l.discount || 0).toLocaleString('en-US'),
                  l.subtotal.toLocaleString('en-US'),
                ]),
                fileName: `purchase-${autoInvoiceNumber}`,
              })}
              onOpenOfficialPreview={() => {
                if (lines.length === 0 && !editingPurchaseInvoice) {
                  setValidationError('أضف صنفاً واحداً على الأقل لمعاينة وطباعة الفاتورة.');
                  return;
                }
                openModal('invoicePreview', editingPurchaseInvoice || buildPreviewInvoiceObject());
              }}
              officialPreviewLabel="فتح قالب الطباعة الرسمي"
              onToggleReadingMode={toggleActiveReadingMode}
              isReadingMode={activeReadingMode}
              title="عرض ومعاينة الفاتورة وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() =>
                openModal('transactionJournal', {
                  sourceRef: editingPurchaseInvoice?.invoiceNumber || '__LATEST__',
                  title: editingPurchaseInvoice
                    ? `القيد المحاسبي لفاتورة المشتريات (${editingPurchaseInvoice.invoiceNumber})`
                    : 'سجل القيود المحاسبية التلقائية',
                  txDate: editingPurchaseInvoice?.date || invoiceDate,
                  partyName: editingPurchaseInvoice?.partyName || supplierName,
                  amount: editingPurchaseInvoice
                    ? editingPurchaseInvoice.netAmount ?? editingPurchaseInvoice.totalAmount
                    : netAmount,
                  currencySymbol: editingPurchaseInvoice?.currencySymbol || currencyLabel,
                })
              }
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="عرض القيد المحاسبي لفاتورة الشراء"
            >
              <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>القيد</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openModal('newProduct')}
              className="min-h-[32px] px-2 py-1 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span>+ صنف</span>
            </button>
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
            <ReadingModeButton
              active={activeReadingMode}
              onToggle={toggleActiveReadingMode}
              compact
            />

            {/* Onyx Record Navigation |< < > >| */}
            <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={savedPurchaseRecords.length === 0}
                onClick={() => navigateToRecord(0)}
                aria-label="أول فاتورة"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={savedPurchaseRecords.length === 0}
                onClick={() =>
                  navigateToRecord(currentRecordIndex <= 0 ? 0 : currentRecordIndex - 1)
                }
                aria-label="الفاتورة السابقة"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {currentRecordIndex >= 0
                  ? `${currentRecordIndex + 1}/${savedPurchaseRecords.length}`
                  : `${savedPurchaseRecords.length}`}
              </span>
              <button
                type="button"
                disabled={savedPurchaseRecords.length === 0}
                onClick={() =>
                  navigateToRecord(
                    currentRecordIndex < 0 ? savedPurchaseRecords.length - 1 : currentRecordIndex + 1
                  )
                }
                aria-label="الفاتورة التالية"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={savedPurchaseRecords.length === 0}
                onClick={() => navigateToRecord(savedPurchaseRecords.length - 1)}
                aria-label="آخر فاتورة"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Delete Confirmation */}
        {confirmDeleteOpen && editingPurchaseInvoice && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              تأكيد حذف فاتورة المشتريات ({editingPurchaseInvoice.invoiceNumber})؟ سيتم عكس الكميات من المخزن والأرصدة المالية تلقائياً.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLoadedRecord}
                className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                تأكيد الحذف النهائي
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {/* Emergency Draft / Alerts */}
        {recoverableDraft && !isEditing && (
          <div className="px-3 py-2 bg-indigo-50 dark:bg-indigo-950/50 border-b border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-indigo-900 dark:text-indigo-200">
              مسودة شراء غير محفوظة ({recoverableDraft.lines.length} أصناف · المورد:{' '}
              {recoverableDraft.supplierName || 'غير محدد'} · {recoverableDraft.savedAt}).
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setSupplierName(recoverableDraft.supplierName || '');
                  setSupplierPhone(recoverableDraft.supplierPhone || '');
                  if (recoverableDraft.purchaseType) {
                    setPurchasePayMode(recoverableDraft.purchaseType === 'cash' ? 'cash' : 'credit');
                  }
                  if (recoverableDraft.warehouseId) setSelectedWarehouseId(recoverableDraft.warehouseId);
                  if (recoverableDraft.currencyCode) {
                    setInvoiceCurrencyCode(recoverableDraft.currencyCode);
                    setExchangeRate(getCurrencyRateInYER(recoverableDraft.currencyCode));
                  }
                  setLines(recoverableDraft.lines || []);
                  setDiscountAmount(recoverableDraft.discountAmount || 0);
                  setShippingFee(recoverableDraft.shippingFee || 0);
                  setUnloadingFee(recoverableDraft.unloadingFee || 0);
                  setCustomsFee(recoverableDraft.customsFee || 0);
                  setNotes(recoverableDraft.notes || '');
                  setRecoverableDraft(null);
                }}
                className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
              >
                استعادة
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecoverableDraft(null);
                  try {
                    localStorage.removeItem(EMERGENCY_PURCHASE_DRAFT_KEY);
                  } catch {
                    // ignore
                  }
                }}
                className="px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
              >
                تجاهل
              </button>
            </div>
          </div>
        )}

        {(warehouses.length === 0 || products.length === 0) && (
          <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-amber-900 dark:text-amber-200">
              {warehouses.length === 0
                ? 'يرجى إنشاء مخزن أولاً لتوجيه البضاعة المشتراة إليه.'
                : 'دليل الأصناف فارغ حالياً — أضف أصنافاً أولاً لتتمكن من شرائها.'}
            </span>
            <div className="flex items-center gap-1.5">
              {warehouses.length === 0 && (
                <button
                  type="button"
                  onClick={() => setActiveTab('warehouse')}
                  className="px-2.5 py-1 rounded bg-amber-600 text-white font-bold cursor-pointer"
                >
                  المخازن
                </button>
              )}
              <button
                type="button"
                onClick={() => openModal('newProduct')}
                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
              >
                + صنف جديد
              </button>
            </div>
          </div>
        )}

        {quoteLoadedNotice && (
          <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/40 border-b border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
            <span>{quoteLoadedNotice}</span>
            <button type="button" onClick={() => setQuoteLoadedNotice(null)} className="cursor-pointer">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. تبويبات شاشة أونكس الخمسة + حقول رأس المشتريات        */}
        {/* ======================================================== */}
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
                className={`min-h-[34px] px-3 py-1 rounded-t-lg text-[11px] font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 border-t border-x transition-colors cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-blue-800 dark:text-blue-300 border-slate-300 dark:border-slate-700 -mb-px pb-1.5'
                    : 'bg-slate-100/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-transparent hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: البيانات الرئيسية (10 حقول أونكس للمشتريات) */}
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
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                />
              </div>

              {/* 2. المخزن المستلم */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المخزن المستلم *
                </label>
                <div className="relative">
                  <WarehouseIcon className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <select
                    value={selectedWarehouseId}
                    onChange={(e) => setSelectedWarehouseId(e.target.value)}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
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
                  طريقة الدفع
                </label>
                <select
                  value={purchasePayMode}
                  onChange={(e) =>
                    setPurchasePayMode(e.target.value as 'credit' | 'cash' | 'bank_transfer' | 'partial')
                  }
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  <option value="credit">آجل (ذمم موردين)</option>
                  <option value="cash">نقدي (من الصندوق)</option>
                  <option value="partial">دفع جزئي (نقد + آجل)</option>
                  <option value="bank_transfer">تحويل صرافة / بنك</option>
                </select>
              </div>

              {/* 4. رقم الفاتورة */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  رقم الفاتورة
                </label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  {storeSettings.invoiceNumberingMode === 'manual' && !editingPurchaseInvoice ? (
                    <input
                      type="text"
                      value={manualInvoiceNumber}
                      onChange={(e) => setManualInvoiceNumber(e.target.value)}
                      placeholder={generatedInvoiceNumber}
                      className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                    />
                  ) : (
                    <input
                      type="text"
                      value={autoInvoiceNumber}
                      readOnly
                      className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 font-mono font-bold tabular-nums cursor-not-allowed"
                    />
                  )}
                </div>
              </div>

              {/* 5. التاريخ */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  التاريخ
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <input
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                  />
                </div>
              </div>

              {/* 6. رقم واسم المورد */}
              <div className="col-span-2 sm:col-span-2">
                <div className="flex items-center justify-between mb-0.5">
                  <label className="font-bold text-slate-600 dark:text-slate-400">
                    رقم واسم المورد *
                  </label>
                  {matchedSupplier && (
                    <span className="font-mono text-[10px] text-blue-700 dark:text-blue-300 font-bold tabular-nums">
                      S-{matchedSupplier.id.slice(-4)} · رصيد: {Math.abs(matchedSupplier.balance).toLocaleString('en-US')} ر.ي
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <div className="relative flex-1">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      list="suppliers-list-onyx"
                      value={supplierName}
                      onChange={(e) => {
                        setSupplierName(e.target.value);
                        const matched = suppliersList.find((s) => s.name === e.target.value);
                        if (matched) setSupplierPhone(matched.phone || '');
                      }}
                      placeholder="رقم أو اسم المورد (مورد نقدي)..."
                      className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                    />
                    <datalist id="suppliers-list-onyx">
                      {suppliersList.map((s) => (
                        <option key={s.id} value={s.name}>
                          {s.name} ({s.phone})
                        </option>
                      ))}
                      <option value="مورد نقدي" />
                    </datalist>
                  </div>
                  {matchedSupplier && (
                    <button
                      type="button"
                      onClick={() => openModal('customerStatement', matchedSupplier)}
                      className="min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-bold text-blue-700 dark:text-blue-300 cursor-pointer shrink-0"
                    >
                      كشف
                    </button>
                  )}
                </div>
              </div>

              {/* 7. مرجع فاتورة المورد */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المرجع / رقم المورد
                </label>
                <input
                  type="text"
                  value={externalRef}
                  onChange={(e) => setExternalRef(e.target.value)}
                  placeholder="مرجع فاتورة المورد..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              {/* 8. رقم الشحنة */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  رقم الشحنة
                </label>
                <input
                  type="text"
                  value={shipmentNumber}
                  onChange={(e) => setShipmentNumber(e.target.value)}
                  placeholder="رقم الشحنة أو الحاوية..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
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
                      value={invoiceCurrencyCode}
                      onChange={(e) => handleInvoiceCurrencyChange(e.target.value as CurrencyCode)}
                      className="w-full min-h-[34px] pr-6 pl-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                    >
                      {currencies.map((curr) => (
                        <option key={curr.code} value={curr.code}>
                          {curr.code === 'YER' ? 'يمني' : curr.code === 'SAR' ? 'سعودي' : 'دولار'}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    readOnly={invoiceCurrencyCode === 'YER'}
                    value={invoiceCurrencyCode === 'YER' ? 1 : exchangeRate}
                    onChange={(e) => setExchangeRate(Math.max(0.01, parseFloat(e.target.value) || 1))}
                    className={`w-16 min-h-[34px] text-center px-1 rounded border font-mono font-bold tabular-nums ${
                      invoiceCurrencyCode === 'YER'
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500'
                        : 'border-blue-400 bg-blue-50/70 dark:bg-blue-950/30 text-blue-800 dark:text-blue-200'
                    }`}
                  />
                </div>
              </div>

              {/* 10. البيان + الصندوق الصارف */}
              <div className="col-span-2 sm:col-span-3 lg:col-span-3">
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  البيان والملاحظات
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="البيان والملاحظات المحاسبية لفاتورة المشتريات..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                <div className="flex items-center justify-between mb-0.5">
                  <label className="font-bold text-slate-600 dark:text-slate-400">
                    {purchasePayMode === 'bank_transfer' ? 'حساب الصرافة / البنك الصارف' : 'الصندوق / الخزينة الصارفة'}
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="inline-flex items-center gap-1 cursor-pointer font-bold text-amber-700 dark:text-amber-300">
                      <input
                        type="checkbox"
                        checked={isReturn}
                        onChange={(e) => setIsReturn(e.target.checked)}
                        className="w-3.5 h-3.5 accent-amber-600"
                      />
                      <span>مرتجع</span>
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer font-bold text-emerald-700 dark:text-emerald-300">
                      <input
                        type="checkbox"
                        checked={isFreeSamples}
                        onChange={(e) => setIsFreeSamples(e.target.checked)}
                        className="w-3.5 h-3.5 accent-emerald-600"
                      />
                      <span>عينات</span>
                    </label>
                  </div>
                </div>
                <select
                  value={selectedDrawerId}
                  onChange={(e) => setSelectedDrawerId(e.target.value)}
                  disabled={purchasePayMode === 'credit' && (Number(paidAmount) || 0) === 0}
                  className="w-full min-h-[34px] px-2 rounded border border-blue-300 dark:border-blue-700 bg-blue-50/40 dark:bg-slate-800 font-bold disabled:opacity-55"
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

              {/* مركز التكلفة (أونكس) */}
              <div className="col-span-2 sm:col-span-1">
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  مركز التكلفة (اختياري)
                </label>
                <select
                  value={costCenterId}
                  onChange={(e) => setCostCenterId(e.target.value)}
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  <option value="">-- بدون مركز تكلفة --</option>
                  {activeCostCenters.map((cc) => (
                    <option key={cc.id} value={cc.id}>
                      {cc.code} — {cc.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {isLockedRecord && editingPurchaseInvoice && (
              <div className="p-2 rounded bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-300 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2 text-indigo-900 dark:text-indigo-200 font-bold">
                <div className="flex items-center gap-1.5">
                  <Lock className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    هذه الفاتورة معتمدة ومقفلة نهائياً
                    {editingPurchaseInvoice.approvedBy ? ` بواسطة (${editingPurchaseInvoice.approvedBy})` : ''} ولا يمكن تعديلها أو حذفها.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingInvoice(null);
                    resetFormToClean();
                  }}
                  className="px-2.5 py-1 rounded bg-indigo-600 text-white text-[10px] font-bold cursor-pointer"
                >
                  فاتورة جديدة
                </button>
              </div>
            )}

            {!isReturn && !isFreeSamples && (
              <div className="p-2 rounded bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-blue-900 dark:text-blue-200">
                    مصاريف الشراء وتوزيعها على التكلفة:
                  </span>
                  <div className="inline-flex items-center gap-1">
                    <span className="text-[10px] text-slate-600 dark:text-slate-400">شحن:</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={shippingFee || ''}
                      onChange={(e) => setShippingFee(parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-20 min-h-[30px] px-1.5 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                    />
                  </div>
                  <div className="inline-flex items-center gap-1">
                    <span className="text-[10px] text-slate-600 dark:text-slate-400">جمارك:</span>
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={customsFee || ''}
                      onChange={(e) => setCustomsFee(parseFloat(e.target.value) || 0)}
                      placeholder="0"
                      className="w-20 min-h-[30px] px-1.5 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <select
                    value={shippingMethod}
                    onChange={(e) =>
                      setShippingMethod(e.target.value as 'by_value' | 'by_qty' | 'invoice_only')
                    }
                    className="min-h-[30px] px-2 rounded border border-blue-300 dark:border-blue-700 bg-white dark:bg-slate-900 font-bold"
                  >
                    <option value="by_value">توزيع على التكلفة حسب القيمة</option>
                    <option value="by_qty">توزيع على التكلفة حسب الكمية</option>
                    <option value="invoice_only">إضافة لصافي الفاتورة فقط</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => setOnyxTab('additional')}
                    className="min-h-[30px] px-2 rounded bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300 text-[10px] font-bold cursor-pointer"
                  >
                    تفصيل المصاريف
                  </button>
                </div>
              </div>
            )}

            {upcomingSupplierDues.length > 0 && (
              <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  تنبيه استحقاق موردين: {upcomingSupplierDues.length} فاتورة مستحقة السداد خلال 3 أيام (أقربها:{' '}
                  {upcomingSupplierDues[0].partyName} — {upcomingSupplierDues[0].dueDate}).
                </span>
              </div>
            )}

            <RecordMetadataBar
              compact
              editable
              branchName={branchName}
              fiscalYear={fiscalYear}
              createdBy={editingPurchaseInvoice?.createdBy || activeUserName}
              createdAt={editingPurchaseInvoice?.createdAt}
              onBranchChange={(nextName) => {
                setBranchName(nextName);
                const matched = branches.find((b) => b.name === nextName);
                if (matched && !isEditing) {
                  setSelectedWarehouseId(getBranchDefaultWarehouseId(matched.id));
                  setSelectedDrawerId(pickMatchingDrawerId(invoiceCurrencyCode, matched.id));
                }
              }}
              onFiscalYearChange={setFiscalYear}
            />
          </div>
        )}

        {/* Tab 2: بيانات أخرى */}
        {onyxTab === 'other' && (
          <div className="p-3 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  تاريخ استحقاق السداد الآجل
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  شركة الشحن / الناقل
                </label>
                <input
                  type="text"
                  value={shipmentCarrier}
                  onChange={(e) => setShipmentCarrier(e.target.value)}
                  placeholder="اسم الناقل أو شركة التوصيل..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  حالة فحص الجودة عند الاستلام
                </label>
                <select
                  value={qualityStatus}
                  onChange={(e) =>
                    setQualityStatus(e.target.value as 'accepted' | 'rejected' | 'partial_damage')
                  }
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  <option value="accepted">سليم ومطابق للمواصفات</option>
                  <option value="partial_damage">تلف جزئي / نقص بسيط</option>
                  <option value="rejected">مرفوض — جودة غير مطابقة</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  ملاحظات فحص الجودة
                </label>
                <input
                  type="text"
                  value={qualityNotes}
                  onChange={(e) => setQualityNotes(e.target.value)}
                  placeholder="تفاصيل الفحص والاستلام..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  خصم السداد المبكر ({currencyLabel})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={earlyPaymentDiscount || ''}
                  onChange={(e) => setEarlyPaymentDiscount(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  غرامة تأخير السداد ({currencyLabel})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={latePaymentPenalty || ''}
                  onChange={(e) => setLatePaymentPenalty(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                />
              </div>
            </div>

            <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={storeSettings.autoUpdateCostOnPurchase !== false}
                onChange={(e) => updateStoreSettings({ autoUpdateCostOnPurchase: e.target.checked })}
                className="w-4 h-4 text-blue-600 rounded"
              />
              <span>تحديث تكلفة الشراء في بطاقة الصنف تلقائياً عند تغير سعر الشراء</span>
            </label>
          </div>
        )}

        {/* Tab 3: بيانات إضافية (رسوم الشحن والتنزيل والجمارك وتوزيعها) */}
        {onyxTab === 'additional' && (
          <div className="p-3 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  رسوم الشحن والتوصيل ({currencyLabel})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={shippingFee || ''}
                  onChange={(e) => setShippingFee(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  رسوم التنزيل والتحميل ({currencyLabel})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={unloadingFee || ''}
                  onChange={(e) => setUnloadingFee(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  الجمارك والتخليص ({currencyLabel})
                </label>
                <input
                  type="number"
                  min={0}
                  step="any"
                  value={customsFee || ''}
                  onChange={(e) => setCustomsFee(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                />
              </div>
            </div>

            {!isReturn && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-slate-600 dark:text-slate-400">طريقة توزيع الشحن على التكلفة:</span>
                  {[
                    { id: 'by_value' as const, label: 'توزيع حسب القيمة' },
                    { id: 'by_qty' as const, label: 'توزيع حسب الكمية' },
                    { id: 'invoice_only' as const, label: 'إضافة للصافي فقط' },
                  ].map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setShippingMethod(m.id)}
                      className={`min-h-[32px] px-3 rounded border font-bold cursor-pointer ${
                        shippingMethod === m.id
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <span className="font-mono font-bold text-blue-700 dark:text-blue-300 tabular-nums">
                  إجمالي المصاريف الإضافية: {otherFees.toLocaleString('en-US')} {currencyLabel}
                </span>
              </div>
            )}

            {!isReturn && shippingMethod !== 'invoice_only' && otherFees > 0 && subtotal > 0 && (
              <div className="p-2.5 rounded-lg bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[11px] space-y-1 max-h-36 overflow-y-auto tabular-nums">
                <div className="font-bold text-blue-800 dark:text-blue-200">
                  التكلفة الحقيقية الواصلة للوحدة الأساسية (ر.ي):
                </div>
                {lines.map((l, idx) => {
                  const rate = exchangeRate || 1;
                  const baseQty = Math.max(1, l.baseQuantity ?? l.quantity * (l.unitFactor || 1));
                  const lineBaseYER = l.subtotal * rate;
                  const totalShippingYER = otherFees * rate;
                  const shareYER =
                    shippingMethod === 'by_qty'
                      ? (baseQty / Math.max(1, totalBaseUnits)) * totalShippingYER
                      : (l.subtotal / Math.max(1, subtotal)) * totalShippingYER;
                  const landedUnitCost = Math.round(((lineBaseYER + shareYER) / baseQty) * 100) / 100;
                  return (
                    <div key={idx} className="flex items-center justify-between gap-2 border-t border-blue-100 dark:border-blue-900 pt-1">
                      <span className="font-semibold truncate">{l.productName}</span>
                      <span className="font-mono font-bold text-blue-700 dark:text-blue-300 shrink-0">
                        {landedUnitCost.toLocaleString('en-US')} ر.ي / وحدة
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: بيانات الأقساط والدفعات الآجلة للمورد */}
        {onyxTab === 'installments' && (
          <div className="p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-end gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  عدد الدفعات الشهرية
                </label>
                <input
                  type="number"
                  min={1}
                  max={24}
                  value={installmentPartsCount}
                  onChange={(e) =>
                    setInstallmentPartsCount(Math.max(1, Math.min(24, parseInt(e.target.value) || 1)))
                  }
                  className="w-24 min-h-[34px] text-center rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  تاريخ أول دفعة
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
              <button
                type="button"
                onClick={handleCreateInstallmentPlan}
                className="min-h-[34px] px-3.5 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
              >
                جدولة دفعات المورد ({(remainingAmount > 0 ? remainingAmount : netAmount).toLocaleString('en-US')} {currencyLabel})
              </button>
            </div>

            {supplierInstallments.length === 0 ? (
              <div className="text-center py-3 text-slate-500">
                لا توجد دفعات مجدولة لهذا المورد حالياً.
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                {supplierInstallments.slice(0, 12).map((ins) => (
                  <div key={ins.id} className="px-3 py-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-bold">
                      {ins.partyName} · <span className="font-mono text-slate-500">{ins.dueDate}</span>
                    </span>
                    <div className="flex items-center gap-2 font-mono tabular-nums">
                      <span className="font-bold">
                        {ins.amount.toLocaleString('en-US')} {ins.currencySymbol}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                          ins.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {ins.status === 'paid' ? 'مسدد' : 'مستحق'}
                      </span>
                    </div>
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
                بلد / منطقة التوريد
              </label>
              <input
                type="text"
                value={geoRegion}
                onChange={(e) => setGeoRegion(e.target.value)}
                placeholder="مثال: الحديدة — الميناء التجاري..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                عنوان المورد / مستودع التحميل
              </label>
              <input
                type="text"
                value={geoAddress}
                onChange={(e) => setGeoAddress(e.target.value)}
                placeholder="العنوان التفصيلي..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                رقم جوال المورد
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
      </div>

      {/* ======================================================== */}
      {/* 3. جدول الأصناف المركزي للمشتريات (Onyx Items Table)     */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm p-2.5 sm:p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              جدول أصناف المشتريات
            </span>
            <button
              type="button"
              onClick={() => setIsQuickSearchOpen(true)}
              className="min-h-[30px] px-2.5 py-1 rounded border border-blue-700 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Search className="w-3 h-3" />
              <span>قائمة الأصناف (F2)</span>
            </button>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {lines.length} أصناف · {totalQuantity} وحدة
          </span>
        </div>

        {validationError && (
          <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-rose-800 dark:text-rose-200 text-xs font-bold flex flex-wrap items-center justify-between gap-2">
            <span>{validationError}</span>
            {validationError.includes('قاعدة التأسيس أولاً') && (
              <button
                type="button"
                onClick={() => openModal('newProduct')}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
              >
                <PackagePlus className="w-3.5 h-3.5" />
                <span>تأسيس صنف جديد</span>
              </button>
            )}
          </div>
        )}

        <SmartProductPicker
          mode="purchase"
          currencyLabel={currencyLabel}
          placeholder="ابحث بالاسم أو الباركود لاختيار الصنف المسجل للمشتريات..."
          actionButtonLabel="اختيار"
          onSelectProduct={handleSelectCatalogProduct}
          onOpenScanner={() => setIsScannerOpen(true)}
          onOpenOnyxLookup={() => setIsQuickSearchOpen(true)}
        />

        {/* سطر الإدخال السريع للصنف المشتراة + مقارنة أفضل عرض مورد */}
        <div className="p-2.5 rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20">
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-end text-[11px]">
            <div className="col-span-2 sm:col-span-4">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                الصنف المحدد للإدراج
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="text"
                  readOnly
                  onClick={() => setIsQuickSearchOpen(true)}
                  value={draftProduct ? draftProduct.name : ''}
                  placeholder="اختر صنفاً أو اضغط F2..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer"
                />
                {draftProduct?.units && draftProduct.units.length > 1 && (
                  <select
                    value={draftUnit}
                    onChange={(e) => handleDraftUnitChange(e.target.value)}
                    className="min-h-[34px] px-2 rounded border border-blue-300 bg-white dark:bg-slate-800 font-bold"
                  >
                    {draftProduct.units.map((u) => (
                      <option key={u.id} value={u.name}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                الكمية
              </label>
              <input
                type="number"
                min={1}
                value={draftQty}
                onChange={(e) => setDraftQty(Math.max(1, parseInt(e.target.value) || 1))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmAddDraftLine();
                  }
                }}
                disabled={!draftProduct}
                className="w-full min-h-[34px] text-center px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums disabled:opacity-60"
              />
            </div>

            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                سعر الشراء ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={draftPrice || ''}
                placeholder="0"
                onChange={(e) => setDraftPrice(parseFloat(e.target.value) || 0)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleConfirmAddDraftLine();
                  }
                }}
                disabled={!draftProduct}
                className="w-full min-h-[34px] text-center px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums disabled:opacity-60"
              />
            </div>

            <div className="col-span-1 sm:col-span-2">
              <label className="block text-[10px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                الخصم ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={draftDiscount || ''}
                placeholder="0"
                onChange={(e) => setDraftDiscount(parseFloat(e.target.value) || 0)}
                disabled={!draftProduct}
                className="w-full min-h-[34px] text-center px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums disabled:opacity-60"
              />
            </div>

            <div className="col-span-1 sm:col-span-2">
              <button
                type="button"
                onClick={handleConfirmAddDraftLine}
                className="w-full min-h-[34px] flex items-center justify-center gap-1 px-3 rounded bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>إدراج</span>
              </button>
            </div>
          </div>

          {draftProduct && draftProductQuotes.length > 0 && (
            <div className="mt-2 p-2 rounded bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex items-center gap-1.5 font-bold text-emerald-800 dark:text-emerald-200 tabular-nums">
                <Award className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>
                  أفضل عرض مورد: {draftProductQuotes[0].quote.supplierName} بسعر{' '}
                  {draftProductQuotes[0].item.unitPrice.toLocaleString('en-US')}{' '}
                  {draftProductQuotes[0].quote.currencySymbol} ({draftProductQuotes[0].unitYER.toLocaleString('en-US')} ر.ي)
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  const best = draftProductQuotes[0];
                  const rate = exchangeRate || 1;
                  setDraftPrice(Math.round((best.unitYER / rate) * draftUnitFactor * 100) / 100);
                  if (!supplierName.trim()) {
                    setSupplierName(best.quote.supplierName);
                  }
                }}
                className="px-2.5 py-1 rounded bg-emerald-600 text-white font-bold cursor-pointer"
              >
                اعتماد أقل سعر ({draftProductQuotes.length})
              </button>
            </div>
          )}
        </div>

        {/* جدول أونكس الكلاسيكي 10 أعمدة + حذف */}
        <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-auto max-h-[360px]">
          <table className="w-full min-w-[820px] text-[11px] text-right border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700">
              <tr>
                <th className="p-2 w-8 text-center border-l border-slate-300 dark:border-slate-700">#</th>
                <th className="p-2 w-24 border-l border-slate-300 dark:border-slate-700">رقم الصنف</th>
                <th className="p-2 min-w-[170px] border-l border-slate-300 dark:border-slate-700">اسم الصنف</th>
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
                  <td colSpan={11} className="p-8 text-center text-slate-500">
                    لا توجد أصناف مشتراة في الجدول بعد — ابحث أعلاه أو اضغط (قائمة الأصناف F2) للاختيار.
                  </td>
                </tr>
              ) : (
                lines.map((line, idx) => {
                  const prod = products.find((p) => p.id === line.productId);
                  const factor = line.unitFactor || 1;
                  const showLanded = !isReturn && shippingMethod !== 'invoice_only' && otherFees > 0 && subtotal > 0;
                  const baseQty = Math.max(1, line.baseQuantity ?? line.quantity * factor);
                  const rate = exchangeRate || 1;
                  const shareYER = showLanded
                    ? shippingMethod === 'by_qty'
                      ? (baseQty / Math.max(1, totalBaseUnits)) * otherFees * rate
                      : (line.subtotal / Math.max(1, subtotal)) * otherFees * rate
                    : 0;
                  const landedPerBaseUnitYER = showLanded
                    ? Math.round(((line.subtotal * rate + shareYER) / baseQty) * 100) / 100
                    : 0;
                  const lineGross = Math.round(line.quantity * line.unitPrice * 100) / 100;

                  return (
                    <tr
                      key={`${line.productId}-${idx}`}
                      className="odd:bg-white even:bg-slate-50/85 dark:odd:bg-slate-900 dark:even:bg-slate-800/40 hover:bg-blue-50/50 dark:hover:bg-slate-800"
                    >
                      <td className="p-1.5 text-center font-mono text-slate-500 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {idx + 1}
                      </td>
                      <td className="p-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {line.productCode || prod?.barcode || prod?.id.slice(-5) || '-'}
                      </td>
                      <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {line.productName}
                        </div>
                        {factor > 1 && (
                          <div className="text-[9px] text-blue-600 dark:text-blue-400 font-semibold tabular-nums">
                            +{((line.quantity + (line.freeQuantity || 0)) * factor).toLocaleString('en-US')} {prod?.unit || 'حبة'}
                          </div>
                        )}
                        {showLanded && (
                          <div className="text-[9px] text-indigo-700 dark:text-indigo-300 font-mono font-bold tabular-nums">
                            واصلة/وحدة: {landedPerBaseUnitYER.toLocaleString('en-US')} ر.ي
                          </div>
                        )}
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        {prod?.units && prod.units.length > 0 ? (
                          <select
                            value={line.unit || prod.unit}
                            onChange={(e) => handleChangeLineUnit(idx, e.target.value)}
                            className="w-full py-1 px-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-[11px] font-bold cursor-pointer"
                          >
                            {prod.units.map((u) => (
                              <option key={u.id} value={u.name}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span>{line.unit || 'حبة'}</span>
                        )}
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <div className="flex items-center justify-center gap-0.5">
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(idx, line.quantity - 1)}
                            className="w-5 h-6 rounded bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <input
                            type="number"
                            min={1}
                            value={line.quantity}
                            onChange={(e) => handleUpdateQuantity(idx, parseInt(e.target.value) || 1)}
                            className="w-12 text-center font-mono font-bold py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(idx, line.quantity + 1)}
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
                          value={line.freeQuantity || ''}
                          placeholder="0"
                          onChange={(e) => handleUpdateFreeQuantity(idx, parseInt(e.target.value) || 0)}
                          className="w-14 text-center font-mono font-semibold py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={line.unitPrice}
                          onChange={(e) => handleUpdatePrice(idx, parseFloat(e.target.value) || 0)}
                          className="w-20 text-center font-mono font-bold py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 tabular-nums"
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
                          value={line.discount || ''}
                          placeholder="0"
                          onChange={(e) => handleUpdateLineDiscount(idx, parseFloat(e.target.value) || 0)}
                          className="w-16 text-center font-mono py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono font-black text-blue-700 dark:text-blue-400 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {line.subtotal.toLocaleString('en-US')}
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="text-slate-400 hover:text-rose-600 p-1 rounded cursor-pointer"
                          title="حذف الصنف"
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
      </div>

      {/* ======================================================== */}
      {/* 4. الملخص المالي والتفقيط والسداد (Onyx Bottom Panel)    */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm p-3 grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
        <div className="space-y-2.5 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                خصم إضافي من المورد ({currencyLabel})
              </label>
              <input
                type="number"
                min={0}
                step="any"
                value={discountAmount || ''}
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-0.5">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  {purchasePayMode === 'partial'
                    ? `الدفعة المقدمة (${currencyLabel})`
                    : `المدفوع للمورد (${currencyLabel})`}
                </label>
                <div className="flex items-center gap-1 text-[10px]">
                  <button
                    type="button"
                    onClick={() => setPaidAmount(netAmount)}
                    className="font-bold text-blue-600 hover:underline cursor-pointer"
                  >
                    كامل
                  </button>
                  <span className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() => setPaidAmount(0)}
                    className="font-bold text-slate-500 hover:underline cursor-pointer"
                  >
                    صفر
                  </button>
                </div>
              </div>
              <input
                type="number"
                min={0}
                step="any"
                value={paidAmount || ''}
                onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
              />
            </div>
          </div>

          {purchasePayMode === 'partial' && netAmount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold px-2.5 py-1.5 rounded bg-white dark:bg-slate-900 border border-indigo-200 dark:border-indigo-800 tabular-nums">
              <span className="text-emerald-700 dark:text-emerald-400">
                نقدي من الصندوق: {(Number(paidAmount) || 0).toLocaleString('en-US')} {currencyLabel}
              </span>
              <span className="text-rose-700 dark:text-rose-400">
                متبقي آجل للمورد: {remainingAmount.toLocaleString('en-US')} {currencyLabel}
              </span>
            </div>
          )}

          {/* Share & Draft Quick Actions */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {storeSettings.enableInvoiceDrafts !== false && lines.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  saveInvoiceDraft({
                    type: 'purchase',
                    partyName: supplierName.trim() || 'مسودة مورد',
                    partyPhone: supplierPhone.trim(),
                    warehouseId: selectedWarehouseId,
                    currencyCode: invoiceCurrencyCode,
                    items: lines,
                    discountAmount,
                    otherFees,
                    notes,
                  });
                  setQuoteLoadedNotice('تم حفظ فاتورة الشراء كمسودة معلقة.');
                  setTimeout(() => setQuoteLoadedNotice(null), 3500);
                }}
                className="min-h-[32px] px-2.5 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold text-[11px] cursor-pointer"
              >
                حفظ كمسودة
              </button>
            )}
            {lines.length > 0 && (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await shareProfessionalDocument({
                      title: `${isReturn ? 'مرتجع مشتريات' : 'فاتورة شراء'} ${autoInvoiceNumber}`,
                      subtitle: `المورد: ${supplierName || 'غير محدد'} · المخزن: ${activeWarehouse?.name || ''}`,
                      storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                      storePhone: storeSettings.phone,
                      storeAddress: storeSettings.address,
                      dateLabel: invoiceDate,
                      summaryRows: [
                        { label: 'الصافي النهائي', value: `${netAmount.toLocaleString('en-US')} ${currencyLabel}` },
                        { label: 'المدفوع', value: `${paidAmount.toLocaleString('en-US')} ${currencyLabel}` },
                        { label: 'المتبقي', value: `${remainingAmount.toLocaleString('en-US')} ${currencyLabel}` },
                      ],
                      tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'التكلفة', 'الإجمالي'],
                      tableRows: lines.map((l) => [
                        l.productName,
                        l.unit || 'حبة',
                        String(l.quantity),
                        l.unitPrice.toLocaleString('en-US'),
                        l.subtotal.toLocaleString('en-US'),
                      ]),
                      fileName: `purchase-${autoInvoiceNumber.replace(/[^\w\d]/g, '')}`,
                    });
                    setQuoteLoadedNotice(res.message);
                    setTimeout(() => setQuoteLoadedNotice(null), 3500);
                  }}
                  className="min-h-[32px] px-2.5 rounded border border-indigo-200 bg-indigo-50 text-indigo-700 font-bold text-[11px] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <a
                  href={buildWhatsappShareHref(
                    {
                      title: `${isReturn ? 'إشعار مرتجع مشتريات' : 'فاتورة شراء'} ${autoInvoiceNumber}`,
                      subtitle: `المورد: ${supplierName || 'مورد'}`,
                      storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                      dateLabel: invoiceDate,
                      summaryRows: [
                        { label: 'الأصناف', value: `${lines.length} صنف` },
                        { label: 'الصافي', value: `${netAmount.toLocaleString('en-US')} ${currencyLabel}` },
                      ],
                    },
                    supplierPhone
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[32px] px-2.5 rounded border border-emerald-200 bg-emerald-50 text-emerald-700 font-bold text-[11px] inline-flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>واتساب</span>
                </a>
              </>
            )}
          </div>
        </div>

        {/* Summary & Tafqeet Box */}
        <div className="bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-200 dark:border-slate-700 flex flex-col justify-between space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] tabular-nums">
            <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block">إجمالي الكمية</span>
              <strong className="font-mono">{totalQuantity.toLocaleString('en-US')}</strong>
            </div>
            <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block">المجموع الأولي</span>
              <strong className="font-mono">{subtotal.toLocaleString('en-US')}</strong>
            </div>
            <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
              <span className="text-slate-500 block">الخصم والمصاريف</span>
              <strong className="font-mono text-blue-600">
                -{totalCombinedDiscount.toLocaleString('en-US')} / +{otherFees.toLocaleString('en-US')}
              </strong>
            </div>
            <div className="p-2 rounded bg-blue-600 text-white">
              <span className="text-blue-100 block text-[10px]">الصافي النهائي ({currencyLabel})</span>
              <strong className="font-mono text-sm font-black">{netAmount.toLocaleString('en-US')}</strong>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-2 tabular-nums">
            <span>
              المدفوع: <strong className="font-mono text-blue-700 dark:text-blue-300">{paidAmount.toLocaleString('en-US')} {currencyLabel}</strong>
            </span>
            <span>
              المتبقي للمورد:{' '}
              <strong className={`font-mono ${remainingAmount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {remainingAmount.toLocaleString('en-US')} {currencyLabel}
              </strong>
            </span>
            {invoiceCurrencyCode !== 'YER' && (
              <span className="font-mono text-slate-500">
                المكافئ: {baseNetAmountYER.toLocaleString('en-US')} ر.ي
              </span>
            )}
          </div>

          <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold">
            <span className="text-slate-500">التفقيط: </span>
            <span className="text-slate-900 dark:text-white">{tafqeetText}</span>
          </div>

          {!isReturn && !isFreeSamples && shippingMethod !== 'invoice_only' && otherFees > 0 && (
            <div className="px-2.5 py-1.5 rounded bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 text-[11px] font-bold text-blue-800 dark:text-blue-200">
              يتم توزيع {otherFees.toLocaleString('en-US')} {currencyLabel} (شحن/تنزيل/جمارك){' '}
              {shippingMethod === 'by_qty' ? 'حسب الكمية' : 'حسب القيمة'} تلقائياً على تكلفة الأصناف عند الترحيل.
            </div>
          )}

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'draft')}
              className="min-h-[40px] px-3 py-2 rounded-lg border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 disabled:opacity-45 disabled:cursor-not-allowed text-amber-900 dark:text-amber-200 font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Clock className="w-4 h-4" />
              <span>مسودة</span>
            </button>
            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'posted')}
              className="flex-1 min-h-[40px] px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{isEditing ? 'حفظ وترحيل التعديل' : 'حفظ وترحيل التوريد'}</span>
            </button>
            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'approved')}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>اعتماد نهائي</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (lines.length === 0) {
                  setValidationError('أضف صنفاً واحداً على الأقل لمعاينة الفاتورة.');
                  return;
                }
                openModal('invoicePreview', buildPreviewInvoiceObject());
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <ImageDown className="w-4 h-4" />
              <span>معاينة / PNG</span>
            </button>
            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(true, 'posted')}
              className="min-h-[40px] px-3.5 py-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 disabled:opacity-45 font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-indigo-600" />
              <span>حفظ وطباعة</span>
            </button>
          </div>
        </div>
      </div>

      {/* Purchase Invoice Search Modal */}
      {isInvoiceSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsInvoiceSearchOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800 text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
              <span>بحث واستعلام فواتير المشتريات</span>
              <button
                type="button"
                onClick={() => setIsInvoiceSearchOpen(false)}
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
                  value={invoiceSearchQuery}
                  onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                  placeholder="ابحث برقم الفاتورة أو اسم المورد أو اسم الصنف..."
                  className="w-full min-h-[36px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredSearchInvoices.length === 0 ? (
                <div className="p-8 text-center text-slate-500">لا توجد فواتير مشتريات مطابقة.</div>
              ) : (
                filteredSearchInvoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {inv.invoiceNumber} — {inv.partyName}{' '}
                        {inv.isReturn && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                            مرتجع
                          </span>
                        )}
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
                          setEditingInvoice(inv);
                          setIsInvoiceSearchOpen(false);
                        }}
                        className="px-3 py-1.5 rounded bg-blue-600 text-white font-bold cursor-pointer"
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
        title="مسح باركود الصنف للمشتريات"
      />

      <QuickProductSearchModal
        isOpen={isQuickSearchOpen}
        mode="purchase"
        isReturn={isReturn}
        currencyLabel={currencyLabel}
        exchangeRate={exchangeRate}
        allowNegativeStock={true}
        onClose={() => setIsQuickSearchOpen(false)}
        onSelect={handleSelectCatalogProduct}
        onOpenScanner={() => {
          setIsQuickSearchOpen(false);
          setIsScannerOpen(true);
        }}
      />
    </div>
  );
};
