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
  Eye,
  X,
  CreditCard,
  Banknote,
  Check,
  QrCode,
  Smartphone,
  AlertTriangle,
  PackagePlus,
  CalendarClock,
  Search,
  ImageDown,
  FileDown,
  Send,
  CheckCircle2,
  Loader2,
  PauseCircle,
  PlayCircle,
  Barcode,
  History,
  Truck,
  Percent,
  EyeOff,
  BookmarkCheck,
  Tag,
  Clock,
  Landmark,
  Edit3,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  MapPin,
  FileText,
  Layers,
  Lock,
  ShieldCheck,
  CheckCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Invoice, InvoiceLineItem, CurrencyCode, ProductItem, InvoiceDraftRecord, ReturnReasonType, StockReservation, CustomerPriceTier, PostingStatus } from '../../types';
import { tafqeet, formatDateWithDay } from '../../utils/tafqeet';
import {
  downloadElementAsPng,
  downloadElementAsPdf,
  shareInvoicePngViaWhatsapp,
} from '../../utils/invoiceExport';
import { playSystemTone } from '../../utils/settingsTools';
import { BarcodeScannerModal } from '../modals/BarcodeScannerModal';
import { QuickProductSearchModal } from '../modals/QuickProductSearchModal';
import { SmartProductPicker } from '../SmartProductPicker';
import { OfficialTaxInvoiceSheet, ReadingModeButton } from '../OfficialTaxDocument';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { DocumentViewButton } from '../DocumentViewButton';

interface SalesScreenProps {
  isModal?: boolean;
  onClose?: () => void;
  onOpenSalesList?: () => void;
}

export const SalesScreen: React.FC<SalesScreenProps> = ({
  isModal = false,
  onClose,
  onOpenSalesList,
}) => {
  const {
    products,
    updateProduct,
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
    storeSettings,
    updateStoreSettings,
    getCurrencyRateInYER,
    convertToBaseYER,
    addAuditLog,
    saveInvoiceDraft,
    invoiceDrafts,
    deleteInvoiceDraft,
    findDraftByHoldBarcode,
    resumingDraft,
    setResumingDraft,
    isReadingMode,
    setIsReadingMode,
    coupons,
    incrementCouponUsage,
    stockReservations,
    addStockReservation,
    cancelStockReservation,
    resumingReservation,
    setResumingReservation,
    getReservedQtyForProduct,
    serialRecords,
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
  const [belowCostConfirmed, setBelowCostConfirmed] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [quoteAppliedNotice, setQuoteAppliedNotice] = useState<string | null>(null);

  const editingSaleInvoice = editingInvoice?.type === 'sale' ? editingInvoice : null;
  const isEditing = Boolean(editingSaleInvoice);
  const isLockedRecord = Boolean(
    editingSaleInvoice && (editingSaleInvoice.isLocked || editingSaleInvoice.postingStatus === 'approved')
  );
  const skipNextPaidSyncRef = React.useRef(false);
  const [postingStatus, setPostingStatus] = useState<PostingStatus>('posted');
  const [creditLimitOverride, setCreditLimitOverride] = useState<boolean>(false);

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

  // 1. Header & Options State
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
  const [salePayMode, setSalePayMode] = useState<'credit' | 'cash' | 'bank_transfer' | 'partial'>('cash');
  const saleType: 'credit' | 'cash' = salePayMode === 'credit' || salePayMode === 'partial' ? 'credit' : 'cash';
  const [selectedDrawerId, setSelectedDrawerId] = useState<string>(() => pickMatchingDrawerId('YER'));
  const [isReturn, setIsReturn] = useState<boolean>(false);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(() => {
    return getBranchDefaultWarehouseId() || storeSettings.defaultWarehouseId || storeSettings.mainWarehouseId || warehouses[0]?.id || '';
  });
  const [invoiceCurrencyCode, setInvoiceCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [invoicePriceTier, setInvoicePriceTier] = useState<'auto' | CustomerPriceTier>('auto');
  const [costCenterId, setCostCenterId] = useState<string>('');
  const activeCostCenters = useMemo(
    () => costCenters.filter((c) => c.isActive),
    [costCenters]
  );

  // 2. Customer & Documentation State
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [externalRef, setExternalRef] = useState<string>('');
  const [salesRep, setSalesRep] = useState<string>('');
  const [salesRepCommissionPercent, setSalesRepCommissionPercent] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');
  const [invoiceDate, setInvoiceDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().split('T')[0];
  });

  // Held/Suspended Invoices & Temp Barcode State (#1, #3)
  const [showHeldDrawer, setShowHeldDrawer] = useState(false);
  const [holdBarcodeInput, setHoldBarcodeInput] = useState('');
  const [suspendedTicketCode, setSuspendedTicketCode] = useState<string | null>(null);

  // Stock Reservations (#2), Coupon (#3), Delivery (#4), Secret Cost (#6), Return Reason (#8), Emergency Recovery (#45)
  const [showReservationsDrawer, setShowReservationsDrawer] = useState(false);
  const [reserveHours, setReserveHours] = useState<number>(24);
  const [activeReservationId, setActiveReservationId] = useState<string | null>(null);
  const [couponCodeInput, setCouponCodeInput] = useState<string>('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponStatusMsg, setCouponStatusMsg] = useState<string | null>(null);
  const [deliveryDriverName, setDeliveryDriverName] = useState<string>('');
  const [deliveryDriverPhone, setDeliveryDriverPhone] = useState<string>('');
  const [deliveryStatus, setDeliveryStatus] = useState<'pending' | 'dispatched' | 'delivered'>('pending');
  const [showSecretCost, setShowSecretCost] = useState<boolean>(false);
  const [returnReason, setReturnReason] = useState<ReturnReasonType | ''>('');
  const [emergencyDraftFound, setEmergencyDraftFound] = useState<{
    savedAt: string;
    partyName: string;
    partyPhone: string;
    items: InvoiceLineItem[];
    notes: string;
    discountAmount: number;
    otherFees: number;
    deliveryFee: number;
  } | null>(null);

  // Auto or manual invoice sequential number
  const salesCount = invoices.filter((i) => i.type === 'sale').length;
  const generatedInvoiceNumber = editingSaleInvoice
    ? editingSaleInvoice.invoiceNumber
    : `رقم #${salesCount + 1}`;
  const [manualInvoiceNumber, setManualInvoiceNumber] = useState<string>('');
  const autoInvoiceNumber =
    storeSettings.invoiceNumberingMode === 'manual' && manualInvoiceNumber.trim()
      ? manualInvoiceNumber.trim()
      : generatedInvoiceNumber;
  const cleanInvoiceNo = autoInvoiceNumber.replace(/[^\d]/g, '') || String(salesCount + 1);

  // 3. Items Section State (Clean Slate - empty until merchant adds items)
  const [lines, setLines] = useState<InvoiceLineItem[]>([]);

  // Item entry staging line
  const [draftProduct, setDraftProduct] = useState<ProductItem | null>(null);
  const [draftUnit, setDraftUnit] = useState<string>('حبة');
  const [draftUnitFactor, setDraftUnitFactor] = useState<number>(1);
  const [draftQty, setDraftQty] = useState<number>(1);
  const [draftPrice, setDraftPrice] = useState<number>(0);
  const [draftDiscount, setDraftDiscount] = useState<number>(0);

  // 4. Totals & Summary State
  const [discountMode, setDiscountMode] = useState<'amount' | 'percent'>(
    storeSettings.discountInputMode === 'percent' ? 'percent' : 'amount'
  );
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [otherFees, setOtherFees] = useState<number>(0);
  const [deliveryFee, setDeliveryFee] = useState<number>(0);
  const [paidAmount, setPaidAmount] = useState<number>(0);
  const [printPaperWidth, setPrintPaperWidth] = useState<'A4' | '80mm' | '58mm'>(
    storeSettings.customPrintPaperWidth || storeSettings.defaultPrintSize || 'A4'
  );

  // Print & Preview Modal State
  const [showPreviewModal, setShowPreviewModal] = useState<boolean>(false);
  const [printSuccessAlert, setPrintSuccessAlert] = useState<string | null>(null);
  const [exportingType, setExportingType] = useState<'png' | 'pdf' | 'whatsapp' | null>(null);
  const previewSheetRef = React.useRef<HTMLDivElement | null>(null);
  const pendingAutoExportRef = React.useRef<'png' | 'pdf' | null>(null);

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
    setSalePayMode('cash');
    setSelectedDrawerId(pickMatchingDrawerId('YER'));
    setIsReturn(false);
    setSelectedWarehouseId(getBranchDefaultWarehouseId() || storeSettings.defaultWarehouseId || storeSettings.mainWarehouseId || warehouses[0]?.id || '');
    setInvoiceCurrencyCode('YER');
    setExchangeRate(1);
    setCustomerName('');
    setCustomerPhone('');
    setExternalRef('');
    setSalesRep('');
    setSalesRepCommissionPercent(0);
    setManualInvoiceNumber('');
    setNotes('');
    setInvoiceDate(new Date().toISOString().split('T')[0]);
    const nextDue = new Date();
    nextDue.setDate(nextDue.getDate() + 30);
    setDueDate(nextDue.toISOString().split('T')[0]);
    setLines([]);
    setDiscountAmount(0);
    setDiscountPercent(0);
    setOtherFees(0);
    setDeliveryFee(0);
    setPaidAmount(0);
    setBelowCostConfirmed(false);
    setValidationError(null);
    setActiveReservationId(null);
    setCouponCodeInput('');
    setAppliedCouponCode(null);
    setCouponStatusMsg(null);
    setDeliveryDriverName('');
    setDeliveryDriverPhone('');
    setDeliveryStatus('pending');
    setReturnReason('');
    setDraftProduct(null);
    setPostingStatus('posted');
    setInvoicePriceTier('auto');
    setCostCenterId('');
    setCreditLimitOverride(false);
    try {
      localStorage.removeItem('tajer_emergency_sale_draft_v1');
    } catch {
      // ignore storage error
    }
  };

  useEffect(() => {
    if (!selectedWarehouseId && warehouses[0]) {
      setSelectedWarehouseId(getBranchDefaultWarehouseId() || storeSettings.defaultWarehouseId || storeSettings.mainWarehouseId || warehouses[0].id);
    }
  }, [selectedWarehouseId, warehouses, storeSettings.defaultWarehouseId, storeSettings.mainWarehouseId, getBranchDefaultWarehouseId]);

  useEffect(() => {
    if (isEditing) return;
    setBranchName(activeBranch.name);
    setSelectedWarehouseId(getBranchDefaultWarehouseId(activeBranch.id));
    setSelectedDrawerId(pickMatchingDrawerId(invoiceCurrencyCode, activeBranch.id));
  }, [activeBranch.id, activeBranch.name, isEditing]);

  useEffect(() => {
    if (resumingDraft && resumingDraft.type === 'sale') {
      skipNextPaidSyncRef.current = true;
      setCustomerName(resumingDraft.partyName || '');
      setCustomerPhone(resumingDraft.partyPhone || '');
      if (resumingDraft.warehouseId) setSelectedWarehouseId(resumingDraft.warehouseId);
      const curr = resumingDraft.currencyCode || 'YER';
      setInvoiceCurrencyCode(curr);
      setExchangeRate(getCurrencyRateInYER(curr));
      setLines(resumingDraft.items || []);
      setDiscountMode('amount');
      setDiscountAmount(resumingDraft.discountAmount || 0);
      setOtherFees(resumingDraft.otherFees || 0);
      setDeliveryFee(resumingDraft.deliveryFee || 0);
      setSalesRep(resumingDraft.salesRep || '');
      setSalesRepCommissionPercent(resumingDraft.salesRepCommissionPercent || 0);
      setNotes(resumingDraft.notes || '');
      deleteInvoiceDraft(resumingDraft.id);
      setResumingDraft(null);
      setQuoteAppliedNotice(`تم استئناف الفاتورة المعلقة (${resumingDraft.holdBarcode || resumingDraft.partyName}) بنجاح.`);
      setTimeout(() => setQuoteAppliedNotice(null), 3500);
    }
  }, [resumingDraft, deleteInvoiceDraft, setResumingDraft, getCurrencyRateInYER]);

  useEffect(() => {
    if (editingSaleInvoice) {
      skipNextPaidSyncRef.current = true;
      const isPartialHydrated =
        editingSaleInvoice.status === 'partial' ||
        (editingSaleInvoice.saleType === 'credit' &&
          (editingSaleInvoice.paidAmount || 0) > 0 &&
          (editingSaleInvoice.remainingAmount || 0) > 0);
      const hydratedMode: 'credit' | 'cash' | 'bank_transfer' | 'partial' =
        editingSaleInvoice.paymentMethod === 'bank_transfer'
          ? 'bank_transfer'
          : isPartialHydrated
          ? 'partial'
          : editingSaleInvoice.saleType === 'cash' || editingSaleInvoice.paymentMethod === 'cash'
          ? 'cash'
          : 'credit';
      setSalePayMode(hydratedMode);
      setIsReturn(Boolean(editingSaleInvoice.isReturn));
      setSelectedWarehouseId(editingSaleInvoice.warehouseId || warehouses[0]?.id || '');
      const curr = editingSaleInvoice.currencyCode || 'YER';
      setInvoiceCurrencyCode(curr);
      setExchangeRate(editingSaleInvoice.exchangeRate || getCurrencyRateInYER(curr));
      setSelectedDrawerId(
        editingSaleInvoice.cashDrawerId ||
          cashDrawers.find((d) => normalizeDrwCurr(d) === curr)?.id ||
          cashDrawers[0]?.id ||
          ''
      );
      setCustomerName(editingSaleInvoice.partyName || '');
      setCustomerPhone(editingSaleInvoice.partyPhone || '');
      setSalesRep(editingSaleInvoice.salesRep || '');
      setSalesRepCommissionPercent(editingSaleInvoice.salesRepCommissionPercent || 0);
      setNotes(editingSaleInvoice.notes || '');
      setInvoiceDate(editingSaleInvoice.date || new Date().toISOString().split('T')[0]);
      if (editingSaleInvoice.dueDate) {
        setDueDate(editingSaleInvoice.dueDate);
      }
      setLines(editingSaleInvoice.items || []);
      setDiscountMode('amount');
      setDiscountAmount(editingSaleInvoice.discountAmount || 0);
      setOtherFees(editingSaleInvoice.otherFees || 0);
      setDeliveryFee(editingSaleInvoice.deliveryFee || 0);
      setPaidAmount(editingSaleInvoice.paidAmount || 0);
      setDeliveryDriverName(editingSaleInvoice.deliveryDriverName || '');
      setDeliveryDriverPhone(editingSaleInvoice.deliveryDriverPhone || '');
      setDeliveryStatus(editingSaleInvoice.deliveryStatus || 'pending');
      setAppliedCouponCode(editingSaleInvoice.couponCode || null);
      setCouponCodeInput(editingSaleInvoice.couponCode || '');
      setReturnReason(editingSaleInvoice.returnReason || '');
      setBranchName(
        editingSaleInvoice.branchName ||
          storeSettings.defaultBranchName ||
          (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
      );
      setFiscalYear(
        editingSaleInvoice.fiscalYear ||
          storeSettings.activeFiscalYear ||
          new Date().getFullYear().toString()
      );
      setGeoRegion(editingSaleInvoice.geoRegion || '');
      setGeoAddress(editingSaleInvoice.geoAddress || '');
      setExternalRef(editingSaleInvoice.relatedInvoiceNumber || '');
      setPostingStatus(
        editingSaleInvoice.postingStatus || (editingSaleInvoice.isLocked ? 'approved' : 'posted')
      );
      setInvoicePriceTier(editingSaleInvoice.priceTier || 'auto');
      setCostCenterId(editingSaleInvoice.costCenterId || '');
      setCreditLimitOverride(false);
      setConfirmDeleteOpen(false);
      setValidationError(null);
    }
  }, [editingSaleInvoice, warehouses, getCurrencyRateInYER, storeSettings.storeName]);

  // Hydrate resuming Stock Reservation (#2)
  useEffect(() => {
    if (resumingReservation) {
      skipNextPaidSyncRef.current = true;
      setCustomerName(resumingReservation.customerName || '');
      setCustomerPhone(resumingReservation.customerPhone || '');
      if (resumingReservation.warehouseId) setSelectedWarehouseId(resumingReservation.warehouseId);
      setLines(resumingReservation.items || []);
      setActiveReservationId(resumingReservation.id);
      if (resumingReservation.notes) setNotes(resumingReservation.notes);
      setResumingReservation(null);
      setQuoteAppliedNotice(`تم تحميل الحجز (${resumingReservation.reservationNumber}) لتحويله إلى فاتورة بيع.`);
      setTimeout(() => setQuoteAppliedNotice(null), 4000);
    }
  }, [resumingReservation, setResumingReservation]);

  // Emergency Crash Recovery Auto-Draft (#45)
  useEffect(() => {
    if (isEditing) return;
    try {
      const raw = localStorage.getItem('tajer_emergency_sale_draft_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.items) && parsed.items.length > 0) {
          setEmergencyDraftFound(parsed);
        }
      }
    } catch {
      // ignore parse errors
    }
  }, [isEditing]);

  useEffect(() => {
    if (isEditing || lines.length === 0) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(
          'tajer_emergency_sale_draft_v1',
          JSON.stringify({
            savedAt: new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }),
            partyName: customerName,
            partyPhone: customerPhone,
            items: lines,
            notes,
            discountAmount,
            otherFees,
            deliveryFee,
          })
        );
      } catch {
        // ignore quota error
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [isEditing, lines, customerName, customerPhone, notes, discountAmount, otherFees, deliveryFee]);

  // Currency label
  const currencyLabel =
    invoiceCurrencyCode === 'YER'
      ? 'يمني'
      : invoiceCurrencyCode === 'SAR'
      ? 'سعودي'
      : invoiceCurrencyCode === 'USD'
      ? 'دولار'
      : invoiceCurrencyCode;

  const activeWarehouse = warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0];
  const customersList = accounts.filter((a) => a.type === 'customer');

  // Customer balance, price tier & credit limit lookup
  const matchedCustomer = accounts.find((a) => a.name === customerName);
  const currentCustomerBalance = matchedCustomer ? Math.abs(matchedCustomer.balance) : 0;
  const currentDebtYER = matchedCustomer && matchedCustomer.balance < 0 ? Math.abs(matchedCustomer.balance) : 0;
  const customerPriceTier: CustomerPriceTier = matchedCustomer?.priceTier || 'retail';
  const effectivePriceTier: CustomerPriceTier =
    invoicePriceTier === 'auto' ? customerPriceTier : invoicePriceTier;
  const customerCreditLimit = matchedCustomer?.creditLimit || 0;

  // Compute tier-aware unit price in the currently selected invoice currency (respecting per-unit wholesalePrice)
  const computeTierUnitPrice = (
    prod: ProductItem,
    factor: number,
    unitRetailPrice?: number,
    rateOverride?: number,
    unitWholesalePrice?: number,
    tierOverride?: CustomerPriceTier,
    currOverride?: CurrencyCode
  ) => {
    const activeCode = currOverride ?? invoiceCurrencyCode;
    const rate = Math.max(0.01, rateOverride ?? exchangeRate ?? 1);
    const tier = tierOverride ?? effectivePriceTier;
    const retailBase = prod.salePrice || 1;
    let baseYER = retailBase;
    if (tier === 'wholesale') {
      baseYER = prod.wholesalePrice || retailBase;
    } else if (tier === 'half_wholesale') {
      baseYER = prod.halfWholesalePrice || Math.round((retailBase + (prod.wholesalePrice || retailBase)) / 2);
    }

    let targetYER: number;
    if (tier === 'wholesale' && typeof unitWholesalePrice === 'number' && unitWholesalePrice > 0) {
      targetYER = unitWholesalePrice;
    } else if (
      tier === 'half_wholesale' &&
      typeof unitRetailPrice === 'number' &&
      unitRetailPrice > 0 &&
      typeof unitWholesalePrice === 'number' &&
      unitWholesalePrice > 0
    ) {
      targetYER = Math.round((unitRetailPrice + unitWholesalePrice) / 2);
    } else if (typeof unitRetailPrice === 'number' && unitRetailPrice > 0) {
      const tierRatio = retailBase > 0 ? baseYER / retailBase : 1;
      targetYER = Math.round(unitRetailPrice * tierRatio);
    } else {
      targetYER = Math.round(baseYER * factor);
    }

    return activeCode === 'YER'
      ? Math.round(targetYER * 100) / 100
      : Math.round((targetYER / rate) * 100) / 100;
  };

  // Financial Calculations (#2 commission, #3 promo coupon, #5 percent/amount discount, #8 deliveryFee)
  const totalQuantity = lines.reduce((acc, cur) => acc + (Number(cur.quantity) || 0), 0);
  const subtotal = lines.reduce((acc, cur) => acc + cur.subtotal, 0);
  const totalLineDiscounts = lines.reduce((acc, cur) => acc + (cur.discount || 0), 0);
  const matchedCoupon = React.useMemo(
    () => (appliedCouponCode ? coupons.find((c) => c.code === appliedCouponCode && c.isActive) : undefined),
    [coupons, appliedCouponCode]
  );
  const couponDiscountAmount = React.useMemo(() => {
    if (!matchedCoupon || subtotal < matchedCoupon.minInvoiceAmount) return 0;
    if (matchedCoupon.discountType === 'percent') {
      return Math.round(((subtotal * matchedCoupon.discountValue) / 100) * 100) / 100;
    }
    return Math.min(subtotal, matchedCoupon.discountValue);
  }, [matchedCoupon, subtotal]);
  const baseInvoiceDiscount =
    discountMode === 'percent'
      ? Math.round(((subtotal * Math.max(0, Math.min(100, Number(discountPercent) || 0))) / 100) * 100) / 100
      : Math.max(0, Number(discountAmount) || 0);
  const effectiveInvoiceDiscount = baseInvoiceDiscount + couponDiscountAmount;
  const totalCombinedDiscount = totalLineDiscounts + effectiveInvoiceDiscount;
  const taxableBase = Math.max(0, subtotal - effectiveInvoiceDiscount);
  const vatAmount = storeSettings.enableVatTax && !storeSettings.hideTaxInSales
    ? Math.round(taxableBase * ((storeSettings.vatRatePercent ?? 15) / 100) * 100) / 100
    : 0;
  const salesRepCommissionAmount =
    Math.round(((taxableBase * Math.max(0, Number(salesRepCommissionPercent) || 0)) / 100) * 100) / 100;
  const rawNetAmount = Math.max(
    0,
    taxableBase + vatAmount + (Number(otherFees) || 0) + (Number(deliveryFee) || 0)
  );
  const netAmount = storeSettings.autoRoundTotals ? Math.round(rawNetAmount) : rawNetAmount;
  const rawPaidAmount = Math.max(0, Number(paidAmount) || 0);
  const collectedPaidAmount = Math.min(rawPaidAmount, netAmount);
  const remainingAmount = Math.max(0, netAmount - collectedPaidAmount);
  const changeDue = Math.max(0, rawPaidAmount - netAmount);
  const changeDueYER = convertToBaseYER(changeDue, invoiceCurrencyCode, exchangeRate);
  const baseNetAmountYER = convertToBaseYER(netAmount, invoiceCurrencyCode, exchangeRate);
  const remainingYER = convertToBaseYER(remainingAmount, invoiceCurrencyCode, exchangeRate);
  const projectedDebtYER = currentDebtYER + (saleType === 'credit' && !isReturn ? remainingYER : 0);
  const isCreditLimitExceeded =
    storeSettings.enableCreditLimitAlerts !== false &&
    saleType === 'credit' &&
    !isReturn &&
    customerCreditLimit > 0 &&
    projectedDebtYER > customerCreditLimit;

  const upcomingCustomerDues = React.useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return invoices
      .filter((inv) => {
        if (inv.type !== 'sale' || inv.isReturn || (inv.remainingAmount ?? 0) <= 0 || !inv.dueDate) return false;
        const due = new Date(inv.dueDate);
        const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
        return diffDays <= 3;
      })
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
  }, [invoices]);

  const roundingSteps = invoiceCurrencyCode === 'YER' ? [50, 100, 500] : [1, 5];
  const quickTenderDenominations =
    invoiceCurrencyCode === 'YER' ? [1000, 5000, 10000, 20000, 50000] : [50, 100, 200, 500];

  const handleRoundNetAmount = (step: number) => {
    const rounded = Math.floor(netAmount / step) * step;
    const diff = Math.round((netAmount - rounded) * 100) / 100;
    if (diff > 0) {
      setDiscountAmount((prev) => Math.round(((Number(prev) || 0) + diff) * 100) / 100);
    }
  };

  // Instant Item & Invoice Profit Calculation in Unified YER Base
  const instantInvoiceCostYER = lines.reduce((acc, cur) => {
    const prod = products.find((p) => p.id === cur.productId);
    const unitBaseCost = cur.costPrice ?? prod?.costPrice ?? 0;
    const factor = cur.unitFactor || 1;
    const baseQty = (cur.baseQuantity ?? cur.quantity * factor) + (cur.freeQuantity || 0) * factor;
    return acc + unitBaseCost * baseQty;
  }, 0);
  const instantSalesRevenueYER = convertToBaseYER(
    Math.max(0, subtotal - effectiveInvoiceDiscount),
    invoiceCurrencyCode,
    exchangeRate
  );
  const instantProfitYER = isReturn
    ? 0
    : Math.round(instantSalesRevenueYER - instantInvoiceCostYER);
  const safeProfitRate = Math.max(0.01, exchangeRate || 1);
  const instantProfitInCurr = isReturn
    ? 0
    : invoiceCurrencyCode === 'YER'
    ? instantProfitYER
    : Math.round((instantProfitYER / safeProfitRate) * 100) / 100;

  // Last 5 selling prices for this customer & draftProduct (#6)
  const customerLast5Prices = React.useMemo(() => {
    if (!draftProduct || !customerName.trim()) return [];
    const targetName = customerName.trim();
    const matches: Array<{ date: string; invoiceNumber: string; unitPrice: number; currencySymbol: string }> = [];
    for (const inv of invoices) {
      if (inv.type !== 'sale' || inv.isReturn) continue;
      if ((inv.partyName || '').trim() !== targetName) continue;
      const line = inv.items.find((it) => it.productId === draftProduct.id);
      if (line) {
        matches.push({
          date: inv.date,
          invoiceNumber: inv.invoiceNumber,
          unitPrice: line.unitPrice,
          currencySymbol: inv.currencySymbol || currencyLabel,
        });
      }
      if (matches.length >= 5) break;
    }
    return matches;
  }, [draftProduct, customerName, invoices, currencyLabel]);

  const saleDrafts = invoiceDrafts.filter((d) => d.type === 'sale');

  const handleHoldCurrentInvoice = () => {
    if (lines.length === 0) {
      setValidationError('أضف صنفاً واحداً على الأقل لتعليق الفاتورة.');
      return;
    }
    const created = saveInvoiceDraft({
      type: 'sale',
      partyName: customerName.trim() || 'عميل معلق',
      partyPhone: customerPhone.trim(),
      warehouseId: selectedWarehouseId,
      currencyCode: invoiceCurrencyCode,
      items: lines,
      discountAmount: effectiveInvoiceDiscount,
      otherFees,
      deliveryFee,
      salesRep,
      salesRepCommissionPercent,
      notes,
    });
    setSuspendedTicketCode(created.holdBarcode || created.id);
    resetFormToClean();
    setQuoteAppliedNotice(`تم تعليق الفاتورة برقم باركود مؤقت: ${created.holdBarcode}`);
    setTimeout(() => setQuoteAppliedNotice(null), 6000);
  };

  const handleResumeHeldDraft = (draft: InvoiceDraftRecord) => {
    skipNextPaidSyncRef.current = true;
    setCustomerName(draft.partyName || '');
    setCustomerPhone(draft.partyPhone || '');
    if (draft.warehouseId) setSelectedWarehouseId(draft.warehouseId);
    const curr = draft.currencyCode || 'YER';
    setInvoiceCurrencyCode(curr);
    setExchangeRate(getCurrencyRateInYER(curr));
    setLines(draft.items || []);
    setDiscountMode('amount');
    setDiscountAmount(draft.discountAmount || 0);
    setOtherFees(draft.otherFees || 0);
    setDeliveryFee(draft.deliveryFee || 0);
    setSalesRep(draft.salesRep || '');
    setSalesRepCommissionPercent(draft.salesRepCommissionPercent || 0);
    setNotes(draft.notes || '');
    deleteInvoiceDraft(draft.id);
    setShowHeldDrawer(false);
    setSuspendedTicketCode(null);
    setQuoteAppliedNotice(`تم استرجاع الفاتورة المعلقة (${draft.holdBarcode || draft.partyName}) بنجاح.`);
    setTimeout(() => setQuoteAppliedNotice(null), 4000);
  };

  const handleRecallByBarcode = () => {
    const found = findDraftByHoldBarcode(holdBarcodeInput);
    if (!found) {
      setValidationError(`لم يتم العثور على فاتورة معلقة بالباركود المؤقت (${holdBarcodeInput}).`);
      return;
    }
    setHoldBarcodeInput('');
    handleResumeHeldDraft(found);
  };

  const activeReservations = stockReservations.filter((r) => r.status === 'active');

  const handleReserveCurrentLines = () => {
    if (lines.length === 0) {
      setValidationError('أضف صنفاً واحداً على الأقل لإنشاء حجز بضاعة مؤقت.');
      return;
    }
    const created = addStockReservation({
      customerName: customerName.trim() || 'عميل حجز مؤقت',
      customerPhone: customerPhone.trim() || undefined,
      warehouseId: selectedWarehouseId,
      items: lines,
      holdHours: Math.max(1, Number(reserveHours) || 24),
      currencyCode: invoiceCurrencyCode,
      currencySymbol: currencyLabel,
      totalAmount: netAmount,
      notes: notes.trim() || undefined,
    });
    resetFormToClean();
    setQuoteAppliedNotice(
      `تم حجز الأصناف مؤقتاً برقم (${created.reservationNumber}) لمدة ${created.holdHours} ساعة دون خصم فعلي من المخزن.`
    );
    setTimeout(() => setQuoteAppliedNotice(null), 5000);
  };

  const handleResumeReservation = (res: StockReservation) => {
    skipNextPaidSyncRef.current = true;
    setCustomerName(res.customerName || '');
    setCustomerPhone(res.customerPhone || '');
    if (res.warehouseId) setSelectedWarehouseId(res.warehouseId);
    setLines(res.items || []);
    setActiveReservationId(res.id);
    if (res.notes) setNotes(res.notes);
    setShowReservationsDrawer(false);
    setQuoteAppliedNotice(`تم تحميل الحجز (${res.reservationNumber}) في الفاتورة للاعتماد.`);
    setTimeout(() => setQuoteAppliedNotice(null), 4000);
  };

  const handleApplyPromoCoupon = () => {
    const clean = couponCodeInput.trim().toUpperCase();
    if (!clean) {
      setAppliedCouponCode(null);
      setCouponStatusMsg(null);
      return;
    }
    const found = coupons.find((c) => c.code === clean);
    if (!found) {
      setAppliedCouponCode(null);
      setCouponStatusMsg('كود الخصم غير موجود في النظام.');
      return;
    }
    if (!found.isActive) {
      setAppliedCouponCode(null);
      setCouponStatusMsg('هذا الكود موقوف حالياً.');
      return;
    }
    if (found.expiryDate && new Date(found.expiryDate).getTime() < Date.now() - 86400000) {
      setAppliedCouponCode(null);
      setCouponStatusMsg('انتهت صلاحية هذا الكوبون.');
      return;
    }
    if (subtotal < found.minInvoiceAmount) {
      setAppliedCouponCode(null);
      setCouponStatusMsg(`الحد الأدنى لتفعيل الكوبون ${found.minInvoiceAmount.toLocaleString('en-US')} ${currencyLabel}.`);
      return;
    }
    setAppliedCouponCode(found.code);
    setCouponStatusMsg(`تم تفعيل خصم "${found.title}" (${found.discountValue}${found.discountType === 'percent' ? '%' : ` ${currencyLabel}`})`);
  };

  const handleInvoiceCurrencyChange = (nextCode: CurrencyCode) => {
    const oldRate = Math.max(0.01, exchangeRate || 1);
    const nextRate = getCurrencyRateInYER(nextCode);
    setInvoiceCurrencyCode(nextCode);
    setExchangeRate(nextRate);
    const matchingDrw = cashDrawers.find((d) => normalizeDrwCurr(d) === nextCode);
    if (matchingDrw) {
      setSelectedDrawerId(matchingDrw.id);
    }
    if (draftProduct) {
      const matchedOpt = draftProduct.units?.find((u) => u.name === draftUnit);
      const f = draftUnitFactor || matchedOpt?.conversionFactor || 1;
      setDraftPrice(
        computeTierUnitPrice(
          draftProduct,
          f,
          matchedOpt?.price,
          nextRate,
          matchedOpt?.wholesalePrice,
          effectivePriceTier,
          nextCode
        )
      );
    }
    if (lines.length > 0 && nextRate > 0) {
      const ratio = oldRate / nextRate;
      setLines((prev) =>
        prev.map((l) => {
          const nextPrice = Math.round(l.unitPrice * ratio * 100) / 100;
          return {
            ...l,
            unitPrice: nextPrice,
            subtotal: Math.max(0, Math.round((l.quantity * nextPrice - (l.discount || 0)) * 100) / 100),
          };
        })
      );
    }
  };

  const applyTierPricingToAllLines = (tierOverride?: CustomerPriceTier) => {
    const targetTier = tierOverride ?? effectivePriceTier;
    if (draftProduct) {
      const matchedOpt = draftProduct.units?.find((u) => u.name === draftUnit);
      const f = draftUnitFactor || matchedOpt?.conversionFactor || 1;
      setDraftPrice(
        computeTierUnitPrice(
          draftProduct,
          f,
          matchedOpt?.price,
          exchangeRate,
          matchedOpt?.wholesalePrice,
          targetTier
        )
      );
    }
    setLines((prev) =>
      prev.map((l) => {
        const prod = products.find((p) => p.id === l.productId);
        if (!prod) return l;
        const matchedOpt = prod.units?.find((u) => u.name === l.unit);
        const factor = l.unitFactor || matchedOpt?.conversionFactor || 1;
        const nextPrice = computeTierUnitPrice(
          prod,
          factor,
          matchedOpt?.price,
          exchangeRate,
          matchedOpt?.wholesalePrice,
          targetTier
        );
        return {
          ...l,
          unitPrice: nextPrice,
          subtotal: Math.max(0, Math.round((l.quantity * nextPrice - (l.discount || 0)) * 100) / 100),
        };
      })
    );
    setQuoteAppliedNotice(
      `تم تحديث أسعار الأصناف وفق تسعيرة (${
        targetTier === 'wholesale'
          ? 'الجملة'
          : targetTier === 'half_wholesale'
          ? 'نصف الجملة'
          : 'التجزئة'
      }) وبسعر صرف ${exchangeRate.toLocaleString('en-US')}.`
    );
    setTimeout(() => setQuoteAppliedNotice(null), 3500);
  };

  // Sync paid amount when switching to cash / bank transfer / partial vs credit (preserve hydrated value when editing)
  useEffect(() => {
    if (skipNextPaidSyncRef.current) {
      skipNextPaidSyncRef.current = false;
      return;
    }
    if (salePayMode === 'cash' || salePayMode === 'bank_transfer') {
      setPaidAmount(netAmount);
    } else if (salePayMode === 'credit') {
      setPaidAmount(0);
    } else if (salePayMode === 'partial') {
      setPaidAmount((prev) => {
        if (netAmount <= 0) return 0;
        if (prev <= 0 || prev >= netAmount) {
          return Math.round(netAmount * 0.5 * 100) / 100;
        }
        return prev;
      });
    }
  }, [salePayMode, netAmount]);

  // Reset below-cost confirmation when invoice lines or exchange rate change
  useEffect(() => {
    setBelowCostConfirmed(false);
  }, [lines, exchangeRate, discountAmount]);

  // Global F2 shortcut for Quick Product Search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2' && !isScannerOpen && !showPreviewModal) {
        e.preventDefault();
        setIsQuickSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isScannerOpen, showPreviewModal]);

  // Direct insert product into Onyx table when picked from QuickProductSearchModal / SmartProductPicker / Scanner
  const handleSelectCatalogProduct = (targetProduct: ProductItem) => {
    if (!isReturn && targetProduct.isActive === false) {
      setValidationError(
        `تم إيقاف بيع هذا الصنف مؤقتاً من إدارة المخازن ("${targetProduct.name}") ولا يمكن إضافته لفواتير البيع.`
      );
      return;
    }
    if (!isReturn && matchedCustomer?.blockedProductIds?.includes(targetProduct.id)) {
      setValidationError(
        `بيع محظور (#10): الصنف ("${targetProduct.name}") محظور بيعه للعميل (${matchedCustomer.name}) حسب إعدادات الحساب.`
      );
      return;
    }
    const baseUnitOpt = targetProduct.units?.[0];
    const initUnit = baseUnitOpt?.name || targetProduct.unit || 'حبة';
    const initFactor = baseUnitOpt?.conversionFactor || 1;
    const shouldAutoFillPrice = storeSettings.autoFillSalePriceOnSelect !== false;
    const computedPrice = computeTierUnitPrice(
      targetProduct,
      initFactor,
      baseUnitOpt?.price,
      exchangeRate,
      baseUnitOpt?.wholesalePrice
    );
    const initPrice = shouldAutoFillPrice ? computedPrice : 0;

    setDraftProduct(targetProduct);
    setDraftUnit(initUnit);
    setDraftUnitFactor(initFactor);
    setDraftQty(1);
    setDraftPrice(initPrice);
    setDraftDiscount(0);

    const existingIndex = lines.findIndex(
      (l) => l.productId === targetProduct.id && (l.unit || targetProduct.unit) === initUnit
    );
    const nextQty = existingIndex > -1 ? lines[existingIndex].quantity + 1 : 1;
    const existingFree = existingIndex > -1 ? lines[existingIndex].freeQuantity || 0 : 0;
    if (!isReturn && (nextQty + existingFree) * initFactor > targetProduct.quantity) {
      const msg = `تحذير: الكمية المطلوبة غير متوفرة في المخزن! الرصيد الحالي من "${targetProduct.name}" هو (${targetProduct.quantity} ${targetProduct.unit}).`;
      setValidationError(msg);
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    } else {
      setValidationError(null);
    }

    if (existingIndex > -1) {
      setLines((prev) =>
        prev.map((line, i) => {
          if (i !== existingIndex) return line;
          const disc = line.discount || 0;
          return {
            ...line,
            quantity: nextQty,
            baseQuantity: nextQty * (line.unitFactor || 1),
            subtotal: Math.max(0, nextQty * line.unitPrice - disc),
          };
        })
      );
    } else {
      setLines((prev) => [
        ...prev,
        {
          productId: targetProduct.id,
          productCode: targetProduct.barcode,
          productName: targetProduct.name,
          unit: initUnit,
          unitFactor: initFactor,
          baseQuantity: initFactor,
          quantity: 1,
          freeQuantity: 0,
          unitPrice: initPrice,
          discount: 0,
          costPrice: targetProduct.costPrice,
          subtotal: initPrice,
        },
      ]);
    }
    if (storeSettings.enableBarcodeSound) {
      playSystemTone(storeSettings.alertSoundTone || 'chime');
    }
  };

  const handleDraftUnitChange = (unitName: string) => {
    setDraftUnit(unitName);
    if (!draftProduct) return;
    const matchedOpt = draftProduct.units?.find((u) => u.name === unitName);
    if (matchedOpt) {
      setDraftUnitFactor(matchedOpt.conversionFactor);
      setDraftPrice(
        computeTierUnitPrice(
          draftProduct,
          matchedOpt.conversionFactor,
          matchedOpt.price,
          exchangeRate,
          matchedOpt.wholesalePrice
        )
      );
    } else {
      setDraftUnitFactor(1);
      setDraftPrice(computeTierUnitPrice(draftProduct, 1));
    }
  };

  // Confirm adding staged item (+) to invoice table
  const handleConfirmAddDraftLine = () => {
    if (!draftProduct) {
      setValidationError('الرجاء البحث واختيار صنف مسجل من القائمة أعلاه أولاً ثم الضغط على (+)');
      return;
    }
    if (!isReturn && draftProduct.isActive === false) {
      setValidationError(
        `تم إيقاف بيع هذا الصنف مؤقتاً من إدارة المخازن ("${draftProduct.name}") ولا يمكن إضافته لفواتير البيع.`
      );
      return;
    }
    if (!isReturn && matchedCustomer?.blockedProductIds?.includes(draftProduct.id)) {
      setValidationError(
        `بيع محظور (#10): الصنف ("${draftProduct.name}") محظور بيعه للعميل (${matchedCustomer.name}).`
      );
      return;
    }

    const qty = Math.max(1, Number(draftQty) || 1);
    const price = Math.max(0, Number(draftPrice) || 0);
    const lineDiscount = Math.max(0, Number(draftDiscount) || 0);
    const factor = draftUnitFactor || 1;

    if (!isReturn && qty * factor > draftProduct.quantity) {
      const msg = `تحذير: الكمية المطلوبة غير متوفرة في المخزن! المطلوب (${qty * factor} ${draftProduct.unit}) والمتاح (${draftProduct.quantity} ${draftProduct.unit}) من "${draftProduct.name}".`;
      setValidationError(msg);
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    }

    setValidationError(null);

    const existingIndex = lines.findIndex(
      (l) => l.productId === draftProduct.id && l.unit === draftUnit
    );
    if (existingIndex > -1) {
      const existingLine = lines[existingIndex];
      const nextQty = existingLine.quantity + qty;
      if (!isReturn && nextQty * factor > draftProduct.quantity) {
        const msg = `تحذير: الكمية المطلوبة غير متوفرة في المخزن! المطلوب (${nextQty * factor} ${draftProduct.unit}) والمتاح (${draftProduct.quantity} ${draftProduct.unit}) من "${draftProduct.name}".`;
        setValidationError(msg);
        if (!storeSettings.allowNegativeStock) {
          return;
        }
      }
      setLines((prev) => {
        const copy = [...prev];
        const line = copy[existingIndex];
        const mergedDiscount = (line.discount || 0) + lineDiscount;
        copy[existingIndex] = {
          ...line,
          quantity: nextQty,
          unitPrice: price,
          discount: mergedDiscount,
          baseQuantity: nextQty * factor,
          subtotal: Math.max(0, nextQty * price - mergedDiscount),
        };
        return copy;
      });
    } else {
      setLines((prev) => [
        ...prev,
        {
          productId: draftProduct.id,
          productName: draftProduct.name,
          unit: draftUnit,
          unitFactor: factor,
          baseQuantity: qty * factor,
          quantity: qty,
          unitPrice: price,
          discount: lineDiscount,
          costPrice: draftProduct.costPrice,
          subtotal: Math.max(0, qty * price - lineDiscount),
        },
      ]);
    }

    if (storeSettings.enableBarcodeSound) {
      playSystemTone(storeSettings.alertSoundTone || 'chime');
    }

    // Reset staging line for next fast entry
    setDraftProduct(null);
    setDraftUnit('حبة');
    setDraftUnitFactor(1);
    setDraftQty(1);
    setDraftPrice(0);
    setDraftDiscount(0);
  };

  const handleBarcodeScanned = (code: string, matchedProduct?: ProductItem) => {
    if (matchedProduct) {
      if (!isReturn && matchedProduct.isActive === false) {
        setValidationError(
          `تم إيقاف بيع هذا الصنف مؤقتاً من إدارة المخازن ("${matchedProduct.name}") ولا يمكن بيعه حالياً.`
        );
        return;
      }
      handleSelectCatalogProduct(matchedProduct);
      const unitByBarcode = matchedProduct.units?.find((u) => u.barcode && u.barcode.trim() === code.trim());
      if (unitByBarcode) {
        setDraftUnit(unitByBarcode.name);
        setDraftUnitFactor(unitByBarcode.conversionFactor);
        setDraftPrice(
          computeTierUnitPrice(
            matchedProduct,
            unitByBarcode.conversionFactor,
            unitByBarcode.price,
            exchangeRate,
            unitByBarcode.wholesalePrice
          )
        );
      }
    } else {
      setValidationError(
        `قاعدة التأسيس أولاً: الباركود "${code}" غير معرف في دليل الأصناف. يرجى تأسيس الصنف أولاً قبل البيع.`
      );
    }
  };

  const negativeLines = !isReturn
    ? lines.filter((line) => {
        const p = products.find((prod) => prod.id === line.productId);
        const factor = line.unitFactor || 1;
        const totalBase = (line.baseQuantity ?? line.quantity * factor) + (line.freeQuantity || 0) * factor;
        return p && p.quantity - totalBase < 0;
      })
    : [];

  const belowCostLines = !isReturn
    ? lines.filter((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const unitBaseCost = line.costPrice ?? prod?.costPrice ?? 0;
        const effectiveCostYER = unitBaseCost * (line.unitFactor || 1);
        const netUnitPrice = line.quantity > 0 ? line.subtotal / line.quantity : line.unitPrice;
        const sellingPriceYER = netUnitPrice * (exchangeRate || 1);
        return effectiveCostYER > 0 && sellingPriceYER < effectiveCostYER;
      })
    : [];

  const lowStockWarningLines = !isReturn
    ? lines.filter((line) => {
        const p = products.find((prod) => prod.id === line.productId);
        if (!p) return false;
        const totalBase = line.baseQuantity ?? line.quantity * (line.unitFactor || 1);
        const remainingAfter = p.quantity - totalBase;
        return remainingAfter >= 0 && remainingAfter <= p.minAlertQuantity;
      })
    : [];

  const handleUpdateQuantity = (index: number, newQty: number) => {
    const val = Math.max(1, newQty);
    const targetLine = lines[index];
    const prod = products.find((p) => p.id === targetLine?.productId);
    const factor = targetLine?.unitFactor || 1;
    const freeBase = (targetLine?.freeQuantity || 0) * factor;
    if (!isReturn && prod && val * factor + freeBase > prod.quantity) {
      const msg = `تحذير: الكمية المطلوبة غير متوفرة في المخزن! المطلوب من "${prod.name}" (${val * factor + freeBase} ${prod.unit}) والمتاح (${prod.quantity} ${prod.unit}) فقط.`;
      setValidationError(msg);
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    } else {
      setValidationError(null);
    }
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
    const targetLine = lines[index];
    const prod = products.find((p) => p.id === targetLine?.productId);
    const factor = targetLine?.unitFactor || 1;
    const paidBase = (targetLine?.quantity || 0) * factor;
    if (!isReturn && prod && paidBase + val * factor > prod.quantity) {
      const msg = `تحذير: إجمالي الكمية (المدفوعة + المجانية) يتجاوز المتاح في المخزن لـ "${prod.name}".`;
      setValidationError(msg);
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    } else {
      setValidationError(null);
    }
    setLines((prev) =>
      prev.map((item, i) => (i === index ? { ...item, freeQuantity: val } : item))
    );
  };

  const handleChangeLineUnit = (index: number, unitName: string) => {
    const item = lines[index];
    const prod = products.find((p) => p.id === item?.productId);
    const matchedOpt = prod?.units?.find((u) => u.name === unitName);
    const nextFactor = matchedOpt ? matchedOpt.conversionFactor : 1;
    const nextPrice = prod
      ? computeTierUnitPrice(
          prod,
          nextFactor,
          matchedOpt?.price,
          exchangeRate,
          matchedOpt?.wholesalePrice
        )
      : matchedOpt
      ? matchedOpt.price
      : item.unitPrice;

    if (!isReturn && !storeSettings.allowNegativeStock && prod && item.quantity * nextFactor > prod.quantity) {
      setValidationError(
        `قفل المخزون مفعل: ${item.quantity} ${unitName} تعادل ${item.quantity * nextFactor} ${prod.unit} والمتاح ${prod.quantity} فقط.`
      );
      return;
    }

    setValidationError(null);
    setLines((prev) => {
      const copy = [...prev];
      const disc = copy[index].discount || 0;
      copy[index] = {
        ...copy[index],
        unit: unitName,
        unitFactor: nextFactor,
        baseQuantity: copy[index].quantity * nextFactor,
        unitPrice: nextPrice,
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
      const disc = item.discount || 0;
      copy[index] = {
        ...item,
        unitPrice: val,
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

  // Submit / Save & Approve invoice
  const handleSaveInvoice = (openPrintImmediately = false, overrideStatus?: PostingStatus) => {
    const targetPostingStatus: PostingStatus = overrideStatus || postingStatus || 'posted';
    if (isLockedRecord) {
      setValidationError(
        'هذه الفاتورة معتمدة ومقفلة نهائياً ولا يمكن تعديلها مباشرة — يمكنك إنشاء فاتورة مرتجع مبيعات أو قيد تسوية بدلاً من ذلك.'
      );
      return;
    }
    const resolvedPartyName = customerName.trim() || (storeSettings.requireCustomerName === false ? 'عميل نقدي' : '');
    if (!resolvedPartyName) {
      setValidationError('الرجاء إدخال أو اختيار اسم العميل');
      return;
    }
    if (
      salePayMode === 'partial' &&
      !isReturn &&
      remainingAmount > 0 &&
      (!customerName.trim() || customerName.trim() === 'عميل نقدي')
    ) {
      setValidationError('في الدفع الجزئي (نقد + آجل) مع وجود متبقي آجل، يرجى اختيار أو كتابة اسم العميل لترحيل المتبقي إلى حسابه.');
      return;
    }
    if (lines.length === 0) {
      setValidationError('الرجاء إضافة أصناف للفاتورة');
      return;
    }
    const unregisteredLines = lines.filter((l) => !products.some((p) => p.id === l.productId));
    if (unregisteredLines.length > 0) {
      setValidationError(
        'قاعدة التأسيس أولاً: توجد أصناف غير مسجلة في دليل الأصناف. يرجى تأسيسها أو إزالتها قبل الاعتماد.'
      );
      return;
    }
    if (!isReturn) {
      const stoppedLine = lines.find((l) => products.find((p) => p.id === l.productId)?.isActive === false);
      if (stoppedLine) {
        setValidationError(
          `تم إيقاف بيع هذا الصنف مؤقتاً من إدارة المخازن ("${stoppedLine.productName}") ولا يمكن اعتماده في فاتورة بيع.`
        );
        return;
      }
    }
    if (!isReturn && matchedCustomer?.blockedProductIds?.length) {
      const blockedLine = lines.find((l) => matchedCustomer.blockedProductIds!.includes(l.productId));
      if (blockedLine) {
        setValidationError(
          `بيع محظور (#10): الصنف ("${blockedLine.productName}") محظور بيعه للعميل (${matchedCustomer.name}). يرجى إزالته أولاً.`
        );
        return;
      }
    }
    if (negativeLines.length > 0 && !storeSettings.allowNegativeStock && targetPostingStatus !== 'draft') {
      setValidationError(
        'تحذير: الكمية المطلوبة غير متوفرة في المخزن! قفل البيع في المخزون الصفر مفعل ولا يمكن بيع كمية تتجاوز الرصيد المتاح.'
      );
      return;
    }
    if (isCreditLimitExceeded && targetPostingStatus !== 'draft') {
      const canOverride = securitySettings?.activeRole === 'admin' && creditLimitOverride;
      const msg = canOverride
        ? `تجاوز استثنائي لسقف الدين بموافقة المدير للعميل "${resolvedPartyName}": الحد ${customerCreditLimit.toLocaleString('en-US')} ر.ي — الدين المتوقع ${projectedDebtYER.toLocaleString('en-US')} ر.ي.`
        : `تم إيقاف البيع الآجل: العميل "${resolvedPartyName}" تجاوز سقف الدين المسموح (${customerCreditLimit.toLocaleString('en-US')} ر.ي). إجمالي الدين سيصبح ${projectedDebtYER.toLocaleString('en-US')} ر.ي. يرجى التحصيل أولاً أو البيع نقداً.`;
      addAuditLog({
        actionType: 'credit_limit_block',
        entityType: 'invoice',
        entityRef: autoInvoiceNumber,
        description: msg,
        severity: 'critical',
        amount: projectedDebtYER,
      });
      if (!canOverride) {
        setValidationError(msg);
        return;
      }
    }
    if (isReturn && !returnReason) {
      setValidationError('سبب المرتجع إجباري (#8): يرجى اختيار سبب إرجاع البضاعة (تالف / خطأ بالطلب / عيب مصنعي / أخرى) قبل الحفظ.');
      return;
    }
    if (storeSettings.warnBelowCostSale !== false && belowCostLines.length > 0 && !belowCostConfirmed) {
      setValidationError(
        `تنبيه أحمر: سعر البيع أقل من التكلفة الأصلية (${belowCostLines.map((l) => l.productName).join('، ')}). راجع الأسعار أو اضغط زر التأكيد للمتابعة.`
      );
      return;
    }
    setValidationError(null);

    const changeNote =
      changeDue > 0
        ? `المدفوع من العميل ${rawPaidAmount.toLocaleString('en-US')} والباقي المرتجع له ${changeDue.toLocaleString('en-US')} ${currencyLabel}`
        : '';
    const refNote = externalRef.trim() ? `مرجع: ${externalRef.trim()}` : '';
    const repNote = salesRep.trim()
      ? `المندوب: ${salesRep.trim()}${salesRepCommissionPercent > 0 ? ` (عمولة ${salesRepCommissionPercent}% = ${salesRepCommissionAmount.toLocaleString('en-US')} ${currencyLabel})` : ''}`
      : '';
    const finalNotes = [notes.trim(), refNote, repNote, changeNote].filter(Boolean).join(' · ');

    const activeDrawerObj = cashDrawers.find((d) => d.id === selectedDrawerId);
    const nowIso = new Date().toISOString();
    const resolvedCostCenter = costCenters.find((c) => c.id === costCenterId);
    const resolvedCostCenterName = resolvedCostCenter
      ? `${resolvedCostCenter.code} — ${resolvedCostCenter.name}`
      : undefined;

    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    if (editingSaleInvoice) {
      const updatedPayload: Invoice = {
        ...editingSaleInvoice,
        saleType,
        isReturn,
        partyName: resolvedPartyName,
        partyPhone: customerPhone.trim(),
        branchId: resolvedBranchObj?.id || editingSaleInvoice.branchId,
        branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
        fiscalYear: fiscalYear.trim() || undefined,
        warehouseId: selectedWarehouseId,
        warehouseName: activeWarehouse?.name,
        geoRegion: geoRegion.trim() || undefined,
        geoAddress: geoAddress.trim() || undefined,
        relatedInvoiceNumber: externalRef.trim() || editingSaleInvoice.relatedInvoiceNumber,
        currencyCode: invoiceCurrencyCode,
        currencySymbol: currencyLabel,
        exchangeRate,
        priceTier: effectivePriceTier,
        date: invoiceDate,
        dueDate: saleType === 'credit' && !isReturn ? dueDate : undefined,
        items: lines,
        subtotal,
        discountAmount: effectiveInvoiceDiscount,
        otherFees,
        deliveryFee,
        salesRep: salesRep.trim() || undefined,
        salesRepCommissionPercent: salesRepCommissionPercent || undefined,
        salesRepCommissionAmount: salesRepCommissionAmount || undefined,
        couponCode: appliedCouponCode || undefined,
        deliveryDriverName: deliveryDriverName.trim() || undefined,
        deliveryDriverPhone: deliveryDriverPhone.trim() || undefined,
        deliveryStatus: deliveryDriverName.trim() ? deliveryStatus : undefined,
        returnReason: isReturn && returnReason ? returnReason : undefined,
        netAmount,
        paidAmount: collectedPaidAmount,
        remainingAmount,
        taxAmount: vatAmount,
        totalAmount: netAmount,
        paymentMethod: (salePayMode === 'partial' ? 'credit' : salePayMode) as 'cash' | 'credit' | 'bank_transfer',
        cashDrawerId: activeDrawerObj?.id || undefined,
        cashDrawerName: activeDrawerObj?.name || undefined,
        costCenterId: resolvedCostCenter?.id || undefined,
        costCenterName: resolvedCostCenterName,
        netProfitAmount: instantProfitInCurr,
        baseNetProfitYER: instantProfitYER,
        notes: finalNotes,
        postingStatus: targetPostingStatus,
        isLocked: targetPostingStatus === 'approved' ? true : editingSaleInvoice.isLocked,
        postedAt: targetPostingStatus !== 'draft' ? editingSaleInvoice.postedAt || nowIso : undefined,
        approvedAt: targetPostingStatus === 'approved' ? nowIso : editingSaleInvoice.approvedAt,
        approvedBy: targetPostingStatus === 'approved' ? activeUserName : editingSaleInvoice.approvedBy,
        status: (remainingAmount === 0 ? 'paid' : collectedPaidAmount > 0 ? 'partial' : 'pending') as 'paid' | 'partial' | 'pending',
      };
      updateInvoice(updatedPayload);
      if (storeSettings.alertSoundTone !== 'silent') {
        playSystemTone('sale_success');
      }
      setEditingInvoice(null);
      resetFormToClean();
      if (targetPostingStatus === 'draft') {
        setQuoteAppliedNotice(`تم تحديث المسودة (${updatedPayload.invoiceNumber}) دون ترحيل مخزني أو مالي.`);
        setTimeout(() => setQuoteAppliedNotice(null), 3500);
      } else if (openPrintImmediately) {
        openModal('invoicePreview', updatedPayload);
      } else if (onOpenSalesList) {
        onOpenSalesList();
      }
      if (isModal && onClose) {
        onClose();
      }
      return;
    }

    const created = addInvoice({
      invoiceNumber: autoInvoiceNumber,
      type: 'sale',
      saleType,
      isReturn,
      partyName: resolvedPartyName,
      partyPhone: customerPhone.trim(),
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
      priceTier: effectivePriceTier,
      date: invoiceDate,
      dueDate: saleType === 'credit' && !isReturn ? dueDate : undefined,
      items: lines,
      subtotal,
      discountAmount: effectiveInvoiceDiscount,
      otherFees,
      deliveryFee,
      salesRep: salesRep.trim() || undefined,
      salesRepCommissionPercent: salesRepCommissionPercent || undefined,
      salesRepCommissionAmount: salesRepCommissionAmount || undefined,
      couponCode: appliedCouponCode || undefined,
      deliveryDriverName: deliveryDriverName.trim() || undefined,
      deliveryDriverPhone: deliveryDriverPhone.trim() || undefined,
      deliveryStatus: deliveryDriverName.trim() ? deliveryStatus : undefined,
      returnReason: isReturn && returnReason ? returnReason : undefined,
      netAmount,
      paidAmount: collectedPaidAmount,
      remainingAmount,
      taxAmount: vatAmount,
      totalAmount: netAmount,
      paymentMethod: (salePayMode === 'partial' ? 'credit' : salePayMode) as 'cash' | 'credit' | 'bank_transfer',
      cashDrawerId: activeDrawerObj?.id || undefined,
      cashDrawerName: activeDrawerObj?.name || undefined,
      costCenterId: resolvedCostCenter?.id || undefined,
      costCenterName: resolvedCostCenterName,
      netProfitAmount: instantProfitInCurr,
      baseNetProfitYER: instantProfitYER,
      notes: finalNotes,
      postingStatus: targetPostingStatus,
      isLocked: targetPostingStatus === 'approved',
      postedAt: targetPostingStatus !== 'draft' ? nowIso : undefined,
      approvedAt: targetPostingStatus === 'approved' ? nowIso : undefined,
      approvedBy: targetPostingStatus === 'approved' ? activeUserName : undefined,
      status: remainingAmount === 0 ? 'paid' : collectedPaidAmount > 0 ? 'partial' : 'pending',
    });

    if (appliedCouponCode && targetPostingStatus !== 'draft') {
      incrementCouponUsage(appliedCouponCode);
    }
    if (activeReservationId && targetPostingStatus !== 'draft') {
      cancelStockReservation(activeReservationId);
    }

    if (storeSettings.autoUpdateSalePriceOnInvoice !== false && !isReturn && targetPostingStatus !== 'draft') {
      lines.forEach((l) => {
        const prod = products.find((p) => p.id === l.productId);
        if (prod && l.unitPrice > 0 && prod.salePrice !== l.unitPrice) {
          updateProduct({
            ...prod,
            salePrice: l.unitPrice,
          });
        }
      });
    }

    if (!isReturn && storeSettings.alertSoundTone !== 'silent') {
      playSystemTone('sale_success');
    }

    resetFormToClean();
    if (targetPostingStatus === 'draft') {
      setQuoteAppliedNotice(`تم حفظ الفاتورة (${created.invoiceNumber}) كمسودة غير مرحلة — يمكنك ترحيلها أو اعتمادها لاحقاً من السجل.`);
      setTimeout(() => setQuoteAppliedNotice(null), 4000);
    } else if (openPrintImmediately || targetPostingStatus === 'posted' || targetPostingStatus === 'approved') {
      openModal('invoicePreview', created);
    }

    if (isModal && onClose) {
      onClose();
    }
  };

  const handleThermalPrint = () => {
    setPrintSuccessAlert('تم إرسال أمر الطباعة بنجاح إلى الطابعة الحرارية (80mm)!');
    setTimeout(() => {
      setPrintSuccessAlert(null);
      window.print();
    }, 500);
  };

  const handleDownloadPreviewPng = async () => {
    if (!previewSheetRef.current || exportingType) return;
    setExportingType('png');
    const res = await downloadElementAsPng(
      previewSheetRef.current,
      `فاتورة-${cleanInvoiceNo}-${customerName || 'تاجر-سوفت'}`
    );
    setExportingType(null);
    setPrintSuccessAlert(res.message);
  };

  const handleDownloadPreviewPdf = async () => {
    if (!previewSheetRef.current || exportingType) return;
    setExportingType('pdf');
    const res = await downloadElementAsPdf(
      previewSheetRef.current,
      `فاتورة-${cleanInvoiceNo}-${customerName || 'تاجر-سوفت'}`
    );
    setExportingType(null);
    setPrintSuccessAlert(res.message);
  };

  const handleSharePreviewWhatsapp = async () => {
    if (!previewSheetRef.current || exportingType) return;
    setExportingType('whatsapp');
    const summary = `🧾 فاتورة ${saleType === 'cash' ? 'بيع نقدي' : 'بيع آجل'} #${cleanInvoiceNo}\nالعميل: ${customerName || 'عميل نقدي'}\nالصافي: ${netAmount.toLocaleString('en-US')} ${currencyLabel}`;
    const res = await shareInvoicePngViaWhatsapp(
      previewSheetRef.current,
      `فاتورة-${cleanInvoiceNo}`,
      summary,
      customerPhone
    );
    setExportingType(null);
    setPrintSuccessAlert(res.message);
  };

  // Formatted date and Tafqeet
  const dateWithDay = formatDateWithDay(invoiceDate);
  const tafqeetText = tafqeet(netAmount, currencyLabel);

  useEffect(() => {
    if (!showPreviewModal || !pendingAutoExportRef.current || !previewSheetRef.current) return;
    const mode = pendingAutoExportRef.current;
    pendingAutoExportRef.current = null;
    const timer = setTimeout(() => {
      if (mode === 'png') {
        void handleDownloadPreviewPng();
      } else if (mode === 'pdf') {
        void handleDownloadPreviewPdf();
      }
    }, 150);
    return () => clearTimeout(timer);
  });

  const invoiceTypeTitle = isReturn
    ? 'مرتجع مبيعات'
    : saleType === 'credit'
    ? 'بيع آجل'
    : 'بيع نقدي';

  const branchOrPayment = saleType === 'cash' ? 'نقد' : 'آجل';

  // Onyx Record Navigation & Query helpers
  const savedSaleRecords = React.useMemo(
    () =>
      [...invoices]
        .filter((i) => i.type === 'sale' && !i.isReturn)
        .reverse(),
    [invoices]
  );
  const currentRecordIndex = editingSaleInvoice
    ? savedSaleRecords.findIndex((i) => i.id === editingSaleInvoice.id)
    : -1;
  const activeUserName =
    securitySettings?.activeUserName || firebaseUser?.displayName || 'مستخدم محلي';

  const navigateToRecord = (targetIndex: number) => {
    if (savedSaleRecords.length === 0) return;
    const clamped = Math.max(0, Math.min(savedSaleRecords.length - 1, targetIndex));
    const target = savedSaleRecords[clamped];
    if (target) {
      setConfirmDeleteOpen(false);
      setEditingInvoice(target);
      setQuoteAppliedNotice(`تم تحميل السجل (${target.invoiceNumber}) — يمكنك المعاينة أو التعديل ثم الحفظ.`);
      setTimeout(() => setQuoteAppliedNotice(null), 2500);
    }
  };

  const handleDeleteLoadedRecord = () => {
    if (!editingSaleInvoice) return;
    const deletedNo = editingSaleInvoice.invoiceNumber;
    const ok = deleteInvoice(editingSaleInvoice.id);
    if (ok) {
      setEditingInvoice(null);
      resetFormToClean();
      setConfirmDeleteOpen(false);
      setQuoteAppliedNotice(`تم حذف الفاتورة (${deletedNo}) وعكس أثرها المخزني والمالي.`);
      setTimeout(() => setQuoteAppliedNotice(null), 3500);
    }
  };

  const filteredSearchInvoices = React.useMemo(() => {
    const q = invoiceSearchQuery.trim().toLowerCase();
    const list = [...invoices].filter((i) => i.type === 'sale');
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

  const customerInstallments = React.useMemo(() => {
    const name = customerName.trim();
    return installments.filter(
      (ins) =>
        ins.direction === 'receivable' &&
        (!name || ins.partyName === name || ins.relatedInvoiceNumber === autoInvoiceNumber)
    );
  }, [installments, customerName, autoInvoiceNumber]);

  const handleCreateInstallmentPlan = () => {
    const baseAmt = remainingAmount > 0 ? remainingAmount : netAmount;
    const party = customerName.trim();
    if (!party || party === 'عميل نقدي') {
      setValidationError('يرجى تحديد اسم العميل أولاً لجدولة الأقساط.');
      return;
    }
    if (baseAmt <= 0) {
      setValidationError('المبلغ المتبقي يساوي صفر — لا توجد ذمة لجدولتها كأقساط.');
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
        partyPhone: customerPhone.trim() || undefined,
        direction: 'receivable',
        relatedInvoiceNumber: autoInvoiceNumber,
        dueDate: d.toISOString().split('T')[0],
        amount: amt,
        currencySymbol: currencyLabel,
        status: 'pending',
        notes: `قسط ${i + 1} من ${parts} لفاتورة ${autoInvoiceNumber}`,
      });
    }
    setQuoteAppliedNotice(`تمت جدولة ${parts} أقساط بقيمة إجمالية ${baseAmt.toLocaleString('en-US')} ${currencyLabel} للعميل (${party}).`);
    setTimeout(() => setQuoteAppliedNotice(null), 4000);
  };

  if (activeReadingMode) {
    return (
      <div className="space-y-4 pb-10">
        <OfficialTaxInvoiceSheet
          storeSettings={storeSettings}
          onExitReadingMode={isModal ? () => setModalLocalReadingMode(false) : undefined}
          data={{
            invoiceNumber: autoInvoiceNumber,
            invoiceType: 'sale',
            isReturn,
            paymentKind: saleType,
            date: invoiceDate,
            partyName: customerName || 'عميل نقدي',
            partyPhone: customerPhone,
            partyVatNumber: matchedCustomer?.vatNumber,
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
            currentPartyBalance: currentCustomerBalance,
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
      {/* 1. شريط نافذة أونكس + شريط العمليات الكلاسيكي وتنقل السجلات */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Onyx Window Title Bar */}
        <div className="bg-gradient-to-l from-slate-800 via-slate-800 to-teal-900 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                isReturn
                  ? 'bg-amber-500 text-white'
                  : salePayMode === 'credit'
                  ? 'bg-sky-500 text-white'
                  : salePayMode === 'partial'
                  ? 'bg-indigo-500 text-white'
                  : 'bg-emerald-500 text-white'
              }`}
            >
              {isReturn ? (
                <RotateCcw className="w-3.5 h-3.5" />
              ) : salePayMode === 'credit' ? (
                <CreditCard className="w-3.5 h-3.5" />
              ) : salePayMode === 'partial' ? (
                <Clock className="w-3.5 h-3.5" />
              ) : (
                <Banknote className="w-3.5 h-3.5" />
              )}
            </div>
            <h1 className="font-black text-xs sm:text-sm truncate">
              {isReturn ? 'فاتورة مردود مبيعات — أونكس' : 'فاتورة المبيعات — نظام أونكس'}
            </h1>
            <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold tabular-nums">
              {autoInvoiceNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                isEditing ? 'bg-sky-500/30 text-sky-200' : 'bg-emerald-500/25 text-emerald-200'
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
                  : 'bg-teal-500/35 text-teal-100 border border-teal-300/40'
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
            <span className="font-mono tabular-nums text-teal-200">{invoiceDate}</span>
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
          {/* Classic Action Buttons */}
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setEditingInvoice(null);
                resetFormToClean();
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'draft')}
              className="min-h-[34px] px-2.5 py-1 rounded border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 disabled:opacity-45 disabled:cursor-not-allowed text-amber-900 dark:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="حفظ كمسودة دون تأثير على المخزون أو الصندوق"
            >
              <Clock className="w-3.5 h-3.5" />
              <span>مسودة</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'posted')}
              className="min-h-[34px] px-3 py-1 rounded border border-emerald-700 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="حفظ وترحيل الفاتورة للمخزون والحسابات"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ وترحيل</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSaveInvoice(false, 'approved')}
              className="min-h-[34px] px-2.5 py-1 rounded border border-indigo-700 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="اعتماد نهائي وقفل الفاتورة ضد التعديل الصامت"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>اعتماد</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isEditing && savedSaleRecords.length > 0) {
                  navigateToRecord(savedSaleRecords.length - 1);
                } else if (!isEditing) {
                  setIsInvoiceSearchOpen(true);
                }
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs ${
                isEditing
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100'
              }`}
              title="تحميل آخر فاتورة للتعديل أو التعديل على السجل المفتوح"
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>تعديل</span>
            </button>

            <button
              type="button"
              disabled={!editingSaleInvoice || isLockedRecord}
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
              onClick={() => setShowPreviewModal(true)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>طباعة</span>
            </button>

            <DocumentViewButton
              variant="onyx"
              getPayload={() => ({
                title: isReturn ? 'مردود مبيعات' : 'فاتورة مبيعات',
                subtitle: `رقم الفاتورة: ${autoInvoiceNumber} · العميل: ${customerName || 'عميل نقدي'}`,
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
                amountInYER: baseNetAmountYER,
                summaryRows: [
                  { label: 'نوع العملية', value: isReturn ? 'مردود مبيعات' : saleType === 'cash' ? 'نقدي' : 'آجل' },
                  { label: 'إجمالي الفاتورة', value: `${subtotal.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'الخصم', value: `${totalCombinedDiscount.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'الصافي النهائي', value: `${netAmount.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'المدفوع', value: `${collectedPaidAmount.toLocaleString('en-US')} ${currencyLabel}` },
                  { label: 'المتبقي', value: `${remainingAmount.toLocaleString('en-US')} ${currencyLabel}` },
                ],
                tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'السعر', 'الخصم', 'الإجمالي'],
                tableRows: lines.map((l) => [
                  l.productName,
                  l.unit || 'حبة',
                  String(l.quantity),
                  l.unitPrice.toLocaleString('en-US'),
                  (l.discount || 0).toLocaleString('en-US'),
                  l.subtotal.toLocaleString('en-US'),
                ]),
                fileName: `sale-${autoInvoiceNumber}`,
              })}
              onOpenOfficialPreview={() => setShowPreviewModal(true)}
              officialPreviewLabel="فتح قالب الطباعة الرسمي / الحراري"
              onToggleReadingMode={toggleActiveReadingMode}
              isReadingMode={activeReadingMode}
              title="عرض ومعاينة الفاتورة وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() =>
                openModal('transactionJournal', {
                  sourceRef: editingSaleInvoice?.invoiceNumber || '__LATEST__',
                  title: editingSaleInvoice
                    ? `القيد المحاسبي لفاتورة المبيعات (${editingSaleInvoice.invoiceNumber})`
                    : 'سجل القيود المحاسبية التلقائية',
                  txDate: editingSaleInvoice?.date || invoiceDate,
                  partyName: editingSaleInvoice?.partyName || customerName,
                  amount: editingSaleInvoice ? editingSaleInvoice.netAmount ?? editingSaleInvoice.totalAmount : netAmount,
                  currencySymbol: editingSaleInvoice?.currencySymbol || currencyLabel,
                })
              }
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="عرض القيد المحاسبي للفاتورة"
            >
              <FileText className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>القيد</span>
            </button>
          </div>

          {/* Secondary Quick Actions & Classic Record Navigation (|< < > >|) */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={handleHoldCurrentInvoice}
              className="min-h-[32px] px-2 py-1 rounded border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-900 dark:text-amber-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
              title="تعليق الفاتورة وتوليد باركود مؤقت"
            >
              <PauseCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">تعليق</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHeldDrawer((p) => !p)}
              className="min-h-[32px] px-2 py-1 rounded border border-indigo-200 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-800 dark:text-indigo-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer tabular-nums"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>المعلقة ({saleDrafts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setShowReservationsDrawer((p) => !p)}
              className="min-h-[32px] px-2 py-1 rounded border border-teal-200 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer tabular-nums"
            >
              <BookmarkCheck className="w-3.5 h-3.5" />
              <span>حجز ({activeReservations.length})</span>
            </button>
            <ReadingModeButton
              active={activeReadingMode}
              onToggle={toggleActiveReadingMode}
              compact
            />

            {/* Onyx Record Navigation |< < > >| */}
            <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={savedSaleRecords.length === 0}
                onClick={() => navigateToRecord(0)}
                title="السجل الأول"
                aria-label="السجل الأول"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={savedSaleRecords.length === 0}
                onClick={() =>
                  navigateToRecord(currentRecordIndex <= 0 ? 0 : currentRecordIndex - 1)
                }
                title="السجل السابق"
                aria-label="السجل السابق"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {currentRecordIndex >= 0
                  ? `${currentRecordIndex + 1}/${savedSaleRecords.length}`
                  : `${savedSaleRecords.length}`}
              </span>
              <button
                type="button"
                disabled={savedSaleRecords.length === 0}
                onClick={() =>
                  navigateToRecord(
                    currentRecordIndex < 0 ? savedSaleRecords.length - 1 : currentRecordIndex + 1
                  )
                }
                title="السجل التالي"
                aria-label="السجل التالي"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={savedSaleRecords.length === 0}
                onClick={() => navigateToRecord(savedSaleRecords.length - 1)}
                title="السجل الأخير"
                aria-label="السجل الأخير"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Locked Invoice Protection Banner */}
        {isLockedRecord && editingSaleInvoice && (
          <div className="px-3 py-2 bg-indigo-50 dark:bg-indigo-950/60 border-b border-indigo-300 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 font-bold text-indigo-900 dark:text-indigo-200">
              <Lock className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
              <span>
                هذه الفاتورة معتمدة ومقفلة نهائياً
                {editingSaleInvoice.approvedBy ? ` بواسطة (${editingSaleInvoice.approvedBy})` : ''} ولا يمكن تعديلها أو حذفها. استخدم "جديد" لإنشاء فاتورة جديدة أو مرتجع.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingInvoice(null);
                resetFormToClean();
              }}
              className="px-3 py-1 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
            >
              فاتورة جديدة
            </button>
          </div>
        )}

        {/* Inline Delete Confirmation */}
        {confirmDeleteOpen && editingSaleInvoice && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              تأكيد حذف الفاتورة ({editingSaleInvoice.invoiceNumber})؟ سيتم عكس الكميات المخزنية والأرصدة المالية تلقائياً.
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

        {/* Contextual System Alerts */}
        {emergencyDraftFound && !isEditing && (
          <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
              <History className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                استرداد مسودة طوارئ ({emergencyDraftFound.items.length} أصناف · {emergencyDraftFound.savedAt})
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCustomerName(emergencyDraftFound.partyName || '');
                  setCustomerPhone(emergencyDraftFound.partyPhone || '');
                  setLines(emergencyDraftFound.items || []);
                  setNotes(emergencyDraftFound.notes || '');
                  setDiscountAmount(emergencyDraftFound.discountAmount || 0);
                  setOtherFees(emergencyDraftFound.otherFees || 0);
                  setDeliveryFee(emergencyDraftFound.deliveryFee || 0);
                  setEmergencyDraftFound(null);
                }}
                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
              >
                استرجاع
              </button>
              <button
                type="button"
                onClick={() => {
                  localStorage.removeItem('tajer_emergency_sale_draft_v1');
                  setEmergencyDraftFound(null);
                }}
                className="px-2.5 py-1 rounded bg-white dark:bg-slate-800 border border-amber-300 text-amber-800 dark:text-amber-200 font-bold cursor-pointer"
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
                ? 'يرجى إنشاء مخزن أولاً قبل اعتماد فاتورة المبيعات.'
                : 'دليل الأصناف فارغ حالياً — أضف أصنافاً أولاً.'}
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

        {quoteAppliedNotice && (
          <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
            {quoteAppliedNotice}
          </div>
        )}

        {/* Held Invoices & Stock Reservations Drawers */}
        {(showHeldDrawer || suspendedTicketCode) && (
          <div className="p-3 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-700 space-y-2 text-xs">
            {suspendedTicketCode && (
              <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 flex flex-wrap items-center justify-between gap-2 text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-1.5 font-bold">
                  <Barcode className="w-4 h-4 text-amber-600" />
                  <span>باركود التعليق:</span>
                  <span className="font-mono font-black px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-amber-300">
                    {suspendedTicketCode}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSuspendedTicketCode(null)}
                  className="font-bold text-amber-700 cursor-pointer"
                >
                  إخفاء
                </button>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">استرجاع فاتورة معلقة:</span>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={holdBarcodeInput}
                  onChange={(e) => setHoldBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleRecallByBarcode();
                    }
                  }}
                  placeholder="الباركود المؤقت..."
                  className="px-2.5 py-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={handleRecallByBarcode}
                  className="px-2.5 py-1 rounded bg-indigo-600 text-white font-bold cursor-pointer"
                >
                  استرجاع
                </button>
              </div>
            </div>
            {saleDrafts.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {saleDrafts.map((d) => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700"
                  >
                    <div className="min-w-0 truncate">
                      <span className="font-bold">{d.partyName}</span> ·{' '}
                      <span className="font-mono text-indigo-600">{d.holdBarcode || d.id.slice(-4)}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResumeHeldDraft(d)}
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                      >
                        استئناف
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInvoiceDraft(d.id)}
                        className="p-1 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {showReservationsDrawer && (
          <div className="p-3 bg-teal-50/60 dark:bg-teal-950/20 border-b border-teal-200 dark:border-teal-800 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-teal-900 dark:text-teal-200">
                حجز البضاعة مؤقتاً دون خصم نهائي:
              </span>
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1}
                  max={168}
                  value={reserveHours}
                  onChange={(e) => setReserveHours(Math.max(1, parseInt(e.target.value) || 24))}
                  className="w-14 text-center px-1.5 py-1 rounded border border-teal-300 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
                <span className="text-[10px]">ساعة</span>
                <button
                  type="button"
                  onClick={handleReserveCurrentLines}
                  className="px-2.5 py-1 rounded bg-teal-600 text-white font-bold cursor-pointer"
                >
                  حجز الأصناف
                </button>
              </div>
            </div>
            {activeReservations.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {activeReservations.map((res) => (
                  <div
                    key={res.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white dark:bg-slate-800 border border-teal-200 dark:border-teal-800"
                  >
                    <div className="truncate font-bold">
                      {res.customerName} · <span className="font-mono text-teal-600">{res.reservationNumber}</span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleResumeReservation(res)}
                        className="px-2 py-0.5 rounded bg-emerald-600 text-white font-bold text-[10px] cursor-pointer"
                      >
                        اعتماد
                      </button>
                      <button
                        type="button"
                        onClick={() => cancelStockReservation(res.id)}
                        className="p-1 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ======================================================== */}
        {/* 2. تبويبات شاشة أونكس الخمسة + حقول رأس الفاتورة المرتبة   */}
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
                    ? 'bg-white dark:bg-slate-900 text-teal-800 dark:text-teal-300 border-slate-300 dark:border-slate-700 -mb-px pb-1.5'
                    : 'bg-slate-100/70 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400 border-transparent hover:bg-white/60'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: البيانات الرئيسية — جميع الحقول العشرة المرتبة بأسلوب أونكس */}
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

              {/* 2. المخزن */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المخزن *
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
                  value={salePayMode}
                  onChange={(e) =>
                    setSalePayMode(e.target.value as 'credit' | 'cash' | 'bank_transfer' | 'partial')
                  }
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                >
                  <option value="cash">نقدي (صندوق)</option>
                  <option value="credit">آجل (ذمم عملاء)</option>
                  <option value="partial">دفع جزئي (نقد + آجل)</option>
                  <option value="bank_transfer">تحويل صرافة / بنك</option>
                </select>
              </div>

              {/* 5. رقم الفاتورة */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  رقم الفاتورة
                </label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  {storeSettings.invoiceNumberingMode === 'manual' && !editingSaleInvoice ? (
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
                      value={cleanInvoiceNo}
                      readOnly
                      className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 font-mono font-bold tabular-nums cursor-not-allowed"
                    />
                  )}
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
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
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
                    <span className="font-mono text-[10px] text-teal-700 dark:text-teal-300 font-bold tabular-nums">
                      رقم: C-{matchedCustomer.id.slice(-4)} · الدين: {currentDebtYER.toLocaleString('en-US')} ر.ي
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <div className="relative flex-1">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      list="customers-list-suggest"
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        const matched = customersList.find((c) => c.name === e.target.value);
                        if (matched) setCustomerPhone(matched.phone || '');
                      }}
                      placeholder="رقم أو اسم العميل (عميل نقدي)..."
                      className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                    />
                    <datalist id="customers-list-suggest">
                      {customersList.map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name} ({c.phone})
                        </option>
                      ))}
                      <option value="عميل نقدي" />
                    </datalist>
                  </div>
                  {matchedCustomer && (
                    <button
                      type="button"
                      onClick={() => openModal('customerStatement', matchedCustomer)}
                      className="min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-bold text-teal-700 dark:text-teal-300 cursor-pointer shrink-0"
                    >
                      كشف
                    </button>
                  )}
                </div>
              </div>

              {/* 7. المرجع */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  المرجع
                </label>
                <input
                  type="text"
                  value={externalRef}
                  onChange={(e) => setExternalRef(e.target.value)}
                  placeholder="رقم المرجع / الطلب..."
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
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
                    title="سعر الصرف مقابل اليمني"
                    className={`w-16 min-h-[34px] text-center px-1 rounded border font-mono font-bold tabular-nums ${
                      invoiceCurrencyCode === 'YER'
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500'
                        : 'border-teal-400 bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-200'
                    }`}
                  />
                </div>
              </div>

              {/* 10. البيان + قائمة الأسعار السريعة */}
              <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  البيان
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="البيان والملاحظات المحاسبية للفاتورة..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>

              {/* قائمة الأسعار السريعة (تجزئة / نصف جملة / جملة) */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  قائمة الأسعار
                </label>
                <select
                  value={invoicePriceTier}
                  onChange={(e) => {
                    const nextOpt = e.target.value as 'auto' | CustomerPriceTier;
                    setInvoicePriceTier(nextOpt);
                    const nextTier: CustomerPriceTier = nextOpt === 'auto' ? customerPriceTier : nextOpt;
                    applyTierPricingToAllLines(nextTier);
                  }}
                  className="w-full min-h-[34px] px-2 rounded border border-teal-400 dark:border-teal-700 bg-teal-50/70 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200 font-bold"
                >
                  <option value="auto">
                    {matchedCustomer
                      ? `تلقائي (${customerPriceTier === 'wholesale' ? 'جملة' : customerPriceTier === 'half_wholesale' ? 'نصف جملة' : 'تجزئة'})`
                      : 'تلقائي (تجزئة)'}
                  </option>
                  <option value="retail">تجزئة (Retail)</option>
                  <option value="half_wholesale">نصف جملة</option>
                  <option value="wholesale">جملة (Wholesale)</option>
                </select>
              </div>

              {(salePayMode === 'partial' || salePayMode !== 'credit' || rawPaidAmount > 0) && (
                <div className="col-span-2 sm:col-span-2 lg:col-span-2">
                  <div className="flex items-center justify-between mb-0.5">
                    <label className="font-bold text-slate-600 dark:text-slate-400">
                      {salePayMode === 'bank_transfer'
                        ? 'حساب الصرافة / البنك'
                        : 'الصندوق المستلم'}
                    </label>
                    <label className="inline-flex items-center gap-1 cursor-pointer font-bold text-amber-700 dark:text-amber-300">
                      <input
                        type="checkbox"
                        checked={isReturn}
                        onChange={(e) => setIsReturn(e.target.checked)}
                        className="w-3.5 h-3.5 accent-amber-600"
                      />
                      <span>مرتجع</span>
                    </label>
                  </div>
                  <select
                    value={selectedDrawerId}
                    onChange={(e) => setSelectedDrawerId(e.target.value)}
                    className="w-full min-h-[34px] px-2 rounded border border-emerald-400 dark:border-emerald-700 bg-emerald-50/50 dark:bg-slate-800 font-bold"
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

              {salePayMode === 'credit' && rawPaidAmount === 0 && (
                <div className="col-span-2 flex items-end gap-2">
                  <label className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex items-center gap-2 cursor-pointer font-bold text-amber-700 dark:text-amber-300">
                    <input
                      type="checkbox"
                      checked={isReturn}
                      onChange={(e) => setIsReturn(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-600"
                    />
                    <span>تحويل الفاتورة إلى مرتجع مبيعات</span>
                  </label>
                </div>
              )}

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

            {isReturn && (
              <div className="flex flex-wrap items-center gap-2 p-2 rounded border border-amber-300 bg-amber-50/70 dark:bg-amber-950/30">
                <span className="font-bold text-amber-900 dark:text-amber-200">سبب المرتجع *:</span>
                <select
                  value={returnReason}
                  onChange={(e) => setReturnReason(e.target.value as ReturnReasonType | '')}
                  className="min-h-[32px] px-2.5 rounded border border-amber-400 bg-white dark:bg-slate-900 font-bold"
                >
                  <option value="">-- حدد سبب المرتجع --</option>
                  <option value="تالف">تالف</option>
                  <option value="خطأ بالطلب">خطأ بالطلب</option>
                  <option value="عيب مصنعي">عيب مصنعي</option>
                  <option value="أخرى">أخرى</option>
                </select>
              </div>
            )}

            {isCreditLimitExceeded && (
              <div
                role="alert"
                className="p-2.5 rounded bg-rose-600 text-white font-bold flex flex-wrap items-center justify-between gap-2 tabular-nums"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>
                    تجاوز سقف الدين! الدين المتوقع ({projectedDebtYER.toLocaleString('en-US')} ر.ي) يتعدى الحد الائتماني ({customerCreditLimit.toLocaleString('en-US')} ر.ي).
                  </span>
                </div>
                {securitySettings?.activeRole === 'admin' && (
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 cursor-pointer text-[11px]">
                    <input
                      type="checkbox"
                      checked={creditLimitOverride}
                      onChange={(e) => setCreditLimitOverride(e.target.checked)}
                      className="w-3.5 h-3.5 accent-amber-400"
                    />
                    <span>تجاوز استثنائي (صلاحية المدير)</span>
                  </label>
                )}
              </div>
            )}

            {upcomingCustomerDues.length > 0 && (
              <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200 font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  تنبيه استحقاق: {upcomingCustomerDues.length} فاتورة مستحقة التحصيل (أقربها: {upcomingCustomerDues[0].partyName} — {upcomingCustomerDues[0].dueDate}).
                </span>
              </div>
            )}

            <RecordMetadataBar
              compact
              editable
              branchName={branchName}
              fiscalYear={fiscalYear}
              createdBy={editingSaleInvoice?.createdBy || activeUserName}
              createdAt={editingSaleInvoice?.createdAt}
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
              <div className="sm:col-span-2">
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  مستوى تسعيرة البيع للعميل
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  {[
                    {
                      id: 'auto' as const,
                      label: matchedCustomer
                        ? `تلقائي (${customerPriceTier === 'wholesale' ? 'جملة' : customerPriceTier === 'half_wholesale' ? 'نصف جملة' : 'تجزئة'})`
                        : 'تجزئة',
                    },
                    { id: 'retail' as const, label: 'تجزئة' },
                    { id: 'half_wholesale' as const, label: 'نصف جملة' },
                    { id: 'wholesale' as const, label: 'جملة' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setInvoicePriceTier(opt.id);
                        const nextTier: CustomerPriceTier = opt.id === 'auto' ? customerPriceTier : opt.id;
                        applyTierPricingToAllLines(nextTier);
                      }}
                      className={`min-h-[34px] px-3 rounded border font-bold cursor-pointer ${
                        invoicePriceTier === opt.id
                          ? 'bg-teal-700 text-white border-teal-700'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => applyTierPricingToAllLines()}
                    className="min-h-[34px] px-3 rounded bg-emerald-600 text-white font-bold cursor-pointer"
                  >
                    تطبيق على الأصناف
                  </button>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  نسبة عمولة المندوب (%)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.25"
                    value={salesRepCommissionPercent || ''}
                    onChange={(e) =>
                      setSalesRepCommissionPercent(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))
                    }
                    placeholder="0%"
                    className="w-24 min-h-[34px] text-center px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                  />
                  <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 tabular-nums">
                    {salesRepCommissionAmount > 0
                      ? `${salesRepCommissionAmount.toLocaleString('en-US')} ${currencyLabel}`
                      : '0'}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  تاريخ استحقاق السداد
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
                  هاتف العميل
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="77xxxxxxx"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="flex items-end">
                <button
                  type="button"
                  onClick={() => setActiveTab('cash_closure')}
                  className="w-full min-h-[34px] px-3 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-teal-700 dark:text-teal-300 cursor-pointer"
                >
                  إدارة الصناديق والبنوك
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: بيانات إضافية */}
        {onyxTab === 'additional' && (
          <div className="p-3 space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  كود الخصم / الكوبون الترويجي
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={couponCodeInput}
                    onChange={(e) => setCouponCodeInput(e.target.value)}
                    placeholder="مثال: SAVE20"
                    className="flex-1 min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromoCoupon}
                    className="min-h-[34px] px-3 rounded bg-indigo-600 text-white font-bold cursor-pointer"
                  >
                    تطبيق
                  </button>
                  {appliedCouponCode && (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCouponCode(null);
                        setCouponCodeInput('');
                        setCouponStatusMsg(null);
                      }}
                      className="min-h-[34px] px-2 rounded border border-rose-300 text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                {couponStatusMsg && (
                  <p className={`text-[10px] font-bold mt-1 ${appliedCouponCode ? 'text-emerald-600' : 'text-rose-600'}`}>
                    {couponStatusMsg}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  رسوم توصيل / شحن ({currencyLabel})
                </label>
                <div className="relative">
                  <Truck className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <input
                    type="number"
                    min="0"
                    step="1"
                    value={deliveryFee || ''}
                    onChange={(e) => setDeliveryFee(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  رسوم أخرى ({currencyLabel})
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={otherFees || ''}
                  onChange={(e) => setOtherFees(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  اسم السائق للتوصيل
                </label>
                <input
                  type="text"
                  value={deliveryDriverName}
                  onChange={(e) => setDeliveryDriverName(e.target.value)}
                  placeholder="اسم السائق..."
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  هاتف السائق
                </label>
                <input
                  type="text"
                  value={deliveryDriverPhone}
                  onChange={(e) => setDeliveryDriverPhone(e.target.value)}
                  placeholder="77xxxxxxx"
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                  حالة التسليم
                </label>
                <select
                  value={deliveryStatus}
                  onChange={(e) =>
                    setDeliveryStatus(e.target.value as 'pending' | 'dispatched' | 'delivered')
                  }
                  className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  <option value="pending">بانتظار التسليم</option>
                  <option value="dispatched">خرج للتوصيل</option>
                  <option value="delivered">تم التسليم</option>
                </select>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: بيانات الأقساط */}
        {onyxTab === 'installments' && (
          <div className="p-3 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-end gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  عدد الأقساط الشهرية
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
                  تاريخ بدء الأقساط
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
                className="min-h-[34px] px-3.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer"
              >
                جدولة الأقساط على الذمة ({(remainingAmount > 0 ? remainingAmount : netAmount).toLocaleString('en-US')} {currencyLabel})
              </button>
            </div>

            {customerInstallments.length === 0 ? (
              <div className="text-center py-3 text-slate-500">
                لا توجد أقساط مجدولة لهذا العميل أو هذه الفاتورة حالياً.
              </div>
            ) : (
              <div className="max-h-40 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg divide-y divide-slate-100 dark:divide-slate-800">
                {customerInstallments.slice(0, 12).map((ins) => (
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
                المحافظة / المنطقة / خط السير
              </label>
              <input
                type="text"
                value={geoRegion}
                onChange={(e) => setGeoRegion(e.target.value)}
                placeholder="مثال: أمانة العاصمة — شارع الستين..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                العنوان التفصيلي للتوصيل
              </label>
              <input
                type="text"
                value={geoAddress}
                onChange={(e) => setGeoAddress(e.target.value)}
                placeholder="أقرب معلم أو موقع المحل..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                رقم جوال التواصل الميداني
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
      </div>

      {/* ======================================================== */}
      {/* 3. جدول الأصناف المركزي (Onyx Items Table)               */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm p-2.5 sm:p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              جدول الأصناف
            </span>
            <button
              type="button"
              onClick={() => setIsQuickSearchOpen(true)}
              className="min-h-[30px] px-2.5 py-1 rounded border border-teal-700 bg-teal-700 hover:bg-teal-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Search className="w-3 h-3" />
              <span>قائمة الأصناف (F2)</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSecretCost((v) => !v)}
              className={`min-h-[30px] px-2 py-1 rounded border text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                showSecretCost
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-600 dark:border-amber-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
              }`}
            >
              {showSecretCost ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              <span>{showSecretCost ? 'إخفاء التكلفة' : 'كشف التكلفة'}</span>
            </button>
            <label className="min-h-[30px] inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[10px] font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={!storeSettings.allowNegativeStock}
                onChange={(e) => updateStoreSettings({ allowNegativeStock: !e.target.checked })}
                className="w-3 h-3 text-rose-600 rounded"
              />
              <span className={!storeSettings.allowNegativeStock ? 'text-rose-700 dark:text-rose-400' : ''}>
                قفل المخزون الصفر
              </span>
            </label>
          </div>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
            {lines.length} أصناف · {totalQuantity} وحدة
          </span>
        </div>

        {belowCostLines.length > 0 && (
          <div
            role="alert"
            className="p-2.5 rounded-lg bg-rose-600 text-white text-xs font-bold flex flex-wrap items-center justify-between gap-2"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>
                تنبيه بيع بأقل من التكلفة ({belowCostLines.map((l) => l.productName).join('، ')})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBelowCostConfirmed((prev) => !prev)}
              className={`px-2.5 py-1 rounded text-[11px] font-black cursor-pointer ${
                belowCostConfirmed ? 'bg-emerald-500 text-white' : 'bg-white text-rose-700'
              }`}
            >
              {belowCostConfirmed ? 'تم تأكيد التجاوز ✓' : 'تأكيد البيع بأقل من التكلفة'}
            </button>
          </div>
        )}

        {negativeLines.length > 0 && (
          <div
            role="alert"
            className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-300 text-rose-800 dark:text-rose-200 text-xs font-bold flex flex-wrap items-center justify-between gap-2"
          >
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>كمية غير متوفرة في المخزن: {negativeLines.map((l) => l.productName).join('، ')}</span>
            </span>
            <span className="text-[10px]">
              {!storeSettings.allowNegativeStock ? 'مقفل عند الرصيد الصفر' : 'سيصبح الرصيد سالباً'}
            </span>
          </div>
        )}

        {lowStockWarningLines.length > 0 && negativeLines.length === 0 && (
          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>
              وصل للحد الأدنى: {lowStockWarningLines.map((l) => l.productName).join('، ')}
            </span>
          </div>
        )}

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
          mode="sale"
          currencyLabel={currencyLabel}
          allowNegativeStock={storeSettings.allowNegativeStock}
          isReturn={isReturn}
          placeholder="ابحث بالاسم أو الباركود لإضافة صنف مباشرة للجدول..."
          actionButtonLabel="إضافة"
          onSelectProduct={handleSelectCatalogProduct}
          onOpenScanner={() => setIsScannerOpen(true)}
          onOpenOnyxLookup={() => setIsQuickSearchOpen(true)}
        />

        {customerLast5Prices.length > 0 && draftProduct && (
          <div className="p-2 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20 flex flex-wrap items-center gap-1.5 text-[11px]">
            <span className="inline-flex items-center gap-1 font-bold text-teal-900 dark:text-teal-200">
              <History className="w-3.5 h-3.5 text-teal-600" />
              آخر أسعار ({draftProduct.name}) لـ {customerName}:
            </span>
            {customerLast5Prices.map((hist, hIdx) => (
              <button
                key={`${hist.invoiceNumber}-${hIdx}`}
                type="button"
                onClick={() => {
                  const targetIdx = lines.findIndex((l) => l.productId === draftProduct.id);
                  if (targetIdx > -1) {
                    handleUpdatePrice(targetIdx, hist.unitPrice);
                  }
                }}
                className="px-2 py-0.5 rounded border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-800 font-mono font-bold text-teal-800 dark:text-teal-200 hover:bg-teal-100 cursor-pointer tabular-nums"
              >
                {hist.unitPrice.toLocaleString('en-US')} {hist.currencySymbol} · {hist.date}
              </button>
            ))}
          </div>
        )}

        {/* جدول أونكس الكلاسيكي للأصناف — 10 أعمدة + حذف مع تمرير أفقي ورأسي سلس */}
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
                  <td colSpan={11} className="p-8 text-center text-slate-500">
                    لا توجد أصناف في الجدول بعد — ابحث أعلاه أو اضغط (قائمة الأصناف F2) لاختيار الأصناف.
                  </td>
                </tr>
              ) : (
                lines.map((line, idx) => {
                  const prod = products.find((p) => p.id === line.productId);
                  const safeRate = Math.max(0.01, exchangeRate || 1);
                  const effectiveCostYER = (line.costPrice ?? prod?.costPrice ?? 0) * (line.unitFactor || 1);
                  const effectiveCostInCurrency =
                    invoiceCurrencyCode === 'YER'
                      ? effectiveCostYER
                      : Math.round((effectiveCostYER / safeRate) * 100) / 100;
                  const netUnitPrice = line.quantity > 0 ? line.subtotal / line.quantity : line.unitPrice;
                  const isBelowCost = !isReturn && effectiveCostYER > 0 && netUnitPrice * safeRate < effectiveCostYER;
                  const factor = line.unitFactor || 1;
                  const baseDeduct = (line.quantity + (line.freeQuantity || 0)) * factor;
                  const isInsufficient = !isReturn && prod ? baseDeduct > prod.quantity : false;
                  const isExpiring = Boolean(
                    prod?.expiryDate &&
                      Math.ceil((new Date(prod.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)) <= 30
                  );
                  const lineGross = Math.round(line.quantity * line.unitPrice * 100) / 100;

                  return (
                    <tr
                      key={`${line.productId}-${idx}`}
                      className={`transition-colors ${
                        isBelowCost || isInsufficient
                          ? 'bg-rose-50/75 dark:bg-rose-950/25'
                          : 'odd:bg-white even:bg-slate-50/85 dark:odd:bg-slate-900 dark:even:bg-slate-800/40 hover:bg-teal-50/50 dark:hover:bg-slate-800'
                      }`}
                    >
                      <td className="p-1.5 text-center font-mono text-slate-500 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {idx + 1}
                      </td>
                      <td className="p-1.5 font-mono text-[10px] text-slate-600 dark:text-slate-300 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {line.productCode || prod?.barcode || prod?.id.slice(-5) || '-'}
                      </td>
                      <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                        <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-1">
                          <span>{line.productName}</span>
                          {prod && (
                            <span
                              className={`text-[9px] font-bold px-1 py-0.5 rounded tabular-nums ${
                                isInsufficient
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                              }`}
                            >
                              متاح: {prod.quantity}
                            </span>
                          )}
                        </div>
                        {isExpiring && prod?.expiryDate && (
                          <div className="text-[9px] font-bold text-amber-700 dark:text-amber-400">
                            صلاحية: {prod.expiryDate}
                          </div>
                        )}
                        {showSecretCost && (
                          <div className="text-[9px] font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            التكلفة: {effectiveCostInCurrency.toLocaleString('en-US')} · ربح:{' '}
                            {((netUnitPrice - effectiveCostInCurrency) * line.quantity - (line.freeQuantity || 0) * effectiveCostInCurrency).toLocaleString('en-US')}
                          </div>
                        )}
                        {prod?.serialTrackingEnabled && (
                          <div className="mt-0.5 flex flex-wrap gap-1">
                            {serialRecords
                              .filter((s) => s.productId === prod.id && s.status === 'available')
                              .slice(0, 4)
                              .map((s) => {
                                const picked = (line.selectedSerials || []).includes(s.serialNumber);
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => {
                                      setLines((prev) =>
                                        prev.map((l, lIdx) => {
                                          if (lIdx !== idx) return l;
                                          const cur = l.selectedSerials || [];
                                          return {
                                            ...l,
                                            selectedSerials: picked
                                              ? cur.filter((x) => x !== s.serialNumber)
                                              : [...cur, s.serialNumber],
                                          };
                                        })
                                      );
                                    }}
                                    className={`px-1 rounded text-[9px] font-mono border cursor-pointer ${
                                      picked
                                        ? 'bg-emerald-600 text-white border-emerald-600'
                                        : 'bg-white dark:bg-slate-800 text-slate-600 border-slate-300'
                                    }`}
                                  >
                                    {s.serialNumber}
                                  </button>
                                );
                              })}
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
                            min="1"
                            value={line.quantity}
                            onChange={(e) => handleUpdateQuantity(idx, parseInt(e.target.value) || 1)}
                            className="w-12 text-center font-mono font-bold py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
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
                          min="0"
                          value={line.freeQuantity || 0}
                          onChange={(e) => handleUpdateFreeQuantity(idx, parseInt(e.target.value) || 0)}
                          className="w-14 text-center font-mono font-bold py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          readOnly={storeSettings.allowInlinePriceEdit === false}
                          value={line.unitPrice}
                          onChange={(e) => handleUpdatePrice(idx, parseFloat(e.target.value) || 0)}
                          className={`w-20 text-center font-mono font-bold py-1 rounded border tabular-nums ${
                            isBelowCost
                              ? 'border-rose-500 bg-rose-50 text-rose-700'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                          }`}
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono tabular-nums text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-700/70">
                        {lineGross.toLocaleString('en-US')}
                      </td>
                      <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={line.discount || ''}
                          placeholder="0"
                          onChange={(e) => handleUpdateLineDiscount(idx, parseFloat(e.target.value) || 0)}
                          className="w-16 text-center font-mono py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 tabular-nums"
                        />
                      </td>
                      <td className="p-1.5 text-center font-mono font-black text-emerald-700 dark:text-emerald-400 tabular-nums border-l border-slate-200 dark:border-slate-700/70">
                        {line.subtotal.toLocaleString('en-US')}
                      </td>
                      <td className="p-1.5 text-center">
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(idx)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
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
      {/* 4. تذييل الإجماليات وحالة الدفع + شريط بيانات السجل السفلي */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-2.5 sm:p-3 grid grid-cols-1 lg:grid-cols-12 gap-3">
          {/* مدخلات الخصم والمدفوع */}
          <div className="lg:col-span-5 space-y-2 text-[11px] bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="font-bold text-slate-600 dark:text-slate-400">
                    خصم الفاتورة ({discountMode === 'percent' ? '%' : currencyLabel})
                  </label>
                  <div className="inline-flex border border-slate-300 dark:border-slate-600 rounded overflow-hidden text-[10px] font-bold">
                    <button
                      type="button"
                      onClick={() => setDiscountMode('amount')}
                      className={`px-1.5 py-0.5 cursor-pointer ${
                        discountMode === 'amount' ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      مبلغ
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountMode('percent')}
                      className={`px-1.5 py-0.5 cursor-pointer inline-flex items-center ${
                        discountMode === 'percent' ? 'bg-teal-700 text-white' : 'bg-white dark:bg-slate-900'
                      }`}
                    >
                      <Percent className="w-2.5 h-2.5" />
                    </button>
                  </div>
                </div>
                {discountMode === 'percent' ? (
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={discountPercent || ''}
                    onChange={(e) =>
                      setDiscountPercent(Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)))
                    }
                    placeholder="0%"
                    className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                  />
                ) : (
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={discountAmount || ''}
                    onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                    placeholder="0"
                    className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                  />
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-0.5">
                  <label className="font-bold text-slate-600 dark:text-slate-400">
                    المدفوع ({currencyLabel})
                  </label>
                  <div className="flex items-center gap-1 text-[10px]">
                    <button
                      type="button"
                      onClick={() => setPaidAmount(netAmount)}
                      className="text-emerald-700 dark:text-emerald-400 font-bold hover:underline cursor-pointer"
                    >
                      كامل
                    </button>
                    <span>·</span>
                    <button
                      type="button"
                      onClick={() => setPaidAmount(0)}
                      className="text-slate-500 font-bold hover:underline cursor-pointer"
                    >
                      0
                    </button>
                  </div>
                </div>
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={paidAmount || ''}
                  onChange={(e) => setPaidAmount(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                />
              </div>
            </div>

            {/* فئات نقدية سريعة وتقريب */}
            <div className="flex flex-wrap items-center gap-1">
              {quickTenderDenominations.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setPaidAmount(amt)}
                  className="px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-[10px] font-mono font-bold tabular-nums cursor-pointer hover:border-teal-600"
                >
                  {amt.toLocaleString('en-US')}
                </button>
              ))}
              {roundingSteps.map((step) => (
                <button
                  key={step}
                  type="button"
                  onClick={() => handleRoundNetAmount(step)}
                  className="px-1.5 py-0.5 rounded bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-300 text-[10px] font-bold cursor-pointer"
                >
                  تقريب {step}
                </button>
              ))}
            </div>

            {changeDue > 0 && (
              <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/40 border border-amber-300 flex items-center justify-between text-amber-900 dark:text-amber-200 font-bold">
                <span>الصرف للزبون (الباقي):</span>
                <span className="font-mono tabular-nums">
                  {changeDue.toLocaleString('en-US')} {currencyLabel}
                  {invoiceCurrencyCode !== 'YER' ? ` (${changeDueYER.toLocaleString('en-US')} ر.ي)` : ''}
                </span>
              </div>
            )}

            <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold">
              <span className="text-slate-500">التفقيط: </span>
              <span className="text-slate-900 dark:text-white">{tafqeetText}</span>
            </div>
          </div>

          {/* خلاصة أونكس المالية (الإجمالي، الخصم، الضريبة/الرسوم، الصافي، المدفوع، المتبقي، حالة الدفع) + أزرار الطباعة والتصدير */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-2.5">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5 text-[11px]">
              <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                <span className="block text-[10px] text-slate-500">الإجمالي</span>
                <span className="font-mono font-bold tabular-nums">{subtotal.toLocaleString('en-US')}</span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                <span className="block text-[10px] text-slate-500">الخصم</span>
                <span className="font-mono font-bold text-rose-600 tabular-nums">
                  {totalCombinedDiscount.toLocaleString('en-US')}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                <span className="block text-[10px] text-slate-500">الضريبة/الرسوم</span>
                <span className="font-mono font-bold tabular-nums">
                  {(vatAmount + (Number(deliveryFee) || 0) + (Number(otherFees) || 0)).toLocaleString('en-US')}
                </span>
              </div>
              <div className="p-2 rounded border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/30">
                <span className="block text-[10px] font-bold text-emerald-800 dark:text-emerald-300">الصافي</span>
                <span className="font-mono font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                  {netAmount.toLocaleString('en-US')} {currencyLabel}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                <span className="block text-[10px] text-slate-500">المدفوع</span>
                <span className="font-mono font-bold text-teal-700 dark:text-teal-400 tabular-nums">
                  {collectedPaidAmount.toLocaleString('en-US')}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                <span className="block text-[10px] text-slate-500">المتبقي</span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    remainingAmount > 0 ? 'text-blue-600 dark:text-blue-400' : ''
                  }`}
                >
                  {remainingAmount.toLocaleString('en-US')}
                </span>
              </div>
              <div className="p-2 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                <span className="block text-[10px] text-slate-500">حالة الدفع</span>
                <span className="font-extrabold text-[10px] text-slate-900 dark:text-white">
                  {isReturn
                    ? 'مرتجع'
                    : salePayMode === 'bank_transfer'
                    ? 'تحويل بنكي'
                    : remainingAmount === 0 && netAmount > 0
                    ? 'مدفوع نقداً'
                    : collectedPaidAmount > 0 && remainingAmount > 0
                    ? 'مدفوع جزئياً'
                    : 'آجل'}
                </span>
              </div>
            </div>

            {/* الربح اللحظي + أزرار الحفظ والمعاينة والطباعة */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                {!isReturn && storeSettings.showLiveItemProfitOnSale !== false && (
                  <span
                    className={`px-2 py-1 rounded border font-mono font-bold tabular-nums ${
                      instantProfitInCurr >= 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    الربح: {instantProfitInCurr >= 0 ? '+' : ''}
                    {instantProfitInCurr.toLocaleString('en-US')} {currencyLabel}
                  </span>
                )}
                {invoiceCurrencyCode !== 'YER' && (
                  <span className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold tabular-nums">
                    المكافئ: {baseNetAmountYER.toLocaleString('en-US')} ر.ي
                  </span>
                )}
                <div className="inline-flex border border-slate-300 dark:border-slate-700 rounded overflow-hidden text-[10px] font-bold">
                  {(['A4', '80mm', '58mm'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => {
                        setPrintPaperWidth(sz);
                        updateStoreSettings({ customPrintPaperWidth: sz });
                      }}
                      className={`px-2 py-1 cursor-pointer ${
                        printPaperWidth === sz
                          ? 'bg-slate-800 text-white dark:bg-teal-600'
                          : 'bg-white dark:bg-slate-900 text-slate-600'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                {onOpenSalesList && (
                  <button
                    type="button"
                    onClick={onOpenSalesList}
                    className="px-2.5 py-1 rounded border border-teal-300 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 text-[10px] font-bold cursor-pointer"
                  >
                    السجلات
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isLockedRecord}
                  onClick={() => handleSaveInvoice(false, 'draft')}
                  className="min-h-[36px] px-2.5 py-1.5 rounded border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 disabled:opacity-45 disabled:cursor-not-allowed text-amber-900 dark:text-amber-200 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>حفظ مسودة</span>
                </button>
                <button
                  type="button"
                  disabled={isLockedRecord}
                  onClick={() => handleSaveInvoice(false, 'posted')}
                  className="min-h-[36px] px-3 py-1.5 rounded bg-emerald-600 hover:bg-emerald-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>حفظ وترحيل</span>
                </button>
                <button
                  type="button"
                  disabled={isLockedRecord}
                  onClick={() => handleSaveInvoice(false, 'approved')}
                  className="min-h-[36px] px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>اعتماد نهائي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPreviewModal(true)}
                  className="min-h-[36px] px-2.5 py-1.5 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-indigo-600" />
                  <span>معاينة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pendingAutoExportRef.current = 'png';
                    setShowPreviewModal(true);
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <ImageDown className="w-3.5 h-3.5" />
                  <span>PNG</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    pendingAutoExportRef.current = 'pdf';
                    setShowPreviewModal(true);
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>PDF</span>
                </button>
                <button
                  type="button"
                  disabled={isLockedRecord}
                  onClick={() => {
                    setPrintPaperWidth('80mm');
                    handleSaveInvoice(true, 'posted');
                  }}
                  className="min-h-[36px] px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-900 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>حرارية</span>
                </button>
                <button
                  type="button"
                  disabled={isLockedRecord}
                  onClick={() => {
                    setPrintPaperWidth('A4');
                    handleSaveInvoice(true, 'approved');
                  }}
                  className="min-h-[36px] px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-700 disabled:opacity-45 text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>اعتماد + A4</span>
                </button>
              </div>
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
              السجل: <strong className="font-mono text-teal-700 dark:text-teal-300">{autoInvoiceNumber}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
            <span>العملة: {currencyLabel} (1 = {exchangeRate})</span>
            <span>التاريخ: {dateWithDay}</span>
          </div>
        </div>
      </div>

      {/* نافذة البحث في الفواتير المحفوظة (زر بحث) */}
      {isInvoiceSearchOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]">
            <div className="bg-slate-800 text-white px-3.5 py-2.5 flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-black">البحث في فواتير المبيعات المحفوظة</h3>
              <button
                type="button"
                onClick={() => setIsInvoiceSearchOpen(false)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-2.5 border-b border-slate-200 dark:border-slate-700">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={invoiceSearchQuery}
                  onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                  placeholder="ابحث برقم الفاتورة، اسم العميل، أو الصنف..."
                  className="w-full min-h-[36px] pr-8 pl-3 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                />
              </div>
            </div>
            <div className="flex-1 overflow-auto">
              <table className="w-full text-[11px] text-right border-collapse">
                <thead className="sticky top-0 bg-slate-100 dark:bg-slate-800 border-b border-slate-300 dark:border-slate-700">
                  <tr>
                    <th className="p-2">رقم الفاتورة</th>
                    <th className="p-2">التاريخ</th>
                    <th className="p-2">العميل</th>
                    <th className="p-2 text-center">الدفع</th>
                    <th className="p-2 text-center">الصافي</th>
                    <th className="p-2 text-center">فتح</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {filteredSearchInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-slate-500">
                        لا توجد فواتير مطابقة للبحث.
                      </td>
                    </tr>
                  ) : (
                    filteredSearchInvoices.map((inv: Invoice) => (
                      <tr
                        key={inv.id}
                        onClick={() => {
                          setEditingInvoice(inv);
                          setIsInvoiceSearchOpen(false);
                        }}
                        className="hover:bg-teal-50/70 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        <td className="p-2 font-mono font-bold text-teal-700 dark:text-teal-300">
                          {inv.invoiceNumber}
                        </td>
                        <td className="p-2 font-mono tabular-nums">{inv.date}</td>
                        <td className="p-2 font-bold">{inv.partyName}</td>
                        <td className="p-2 text-center">
                          {inv.isReturn ? 'مرتجع' : inv.saleType === 'credit' ? 'آجل' : 'نقدي'}
                        </td>
                        <td className="p-2 text-center font-mono font-bold tabular-nums">
                          {(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')}{' '}
                          {inv.currencySymbol || 'يمني'}
                        </td>
                        <td className="p-2 text-center">
                          <span className="px-2 py-0.5 rounded bg-teal-600 text-white text-[10px] font-bold">
                            اختيار
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 5. تصميم الفاتورة عند الطباعة (Preview & Print Modal)     */}
      {/* ======================================================== */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[96vh]">
            
            {/* Top Modal Controls */}
            <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  معاينة الفاتورة قبل الطباعة (رقم #{cleanInvoiceNo})
                </span>
                <span className="text-[11px] font-bold text-slate-800 border border-slate-300 px-2 py-0.5 rounded">
                  {invoiceTypeTitle}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleDownloadPreviewPng}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {exportingType === 'png' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImageDown className="w-3.5 h-3.5" />
                  )}
                  <span>تنزيل كصورة (PNG)</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPreviewPdf}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {exportingType === 'pdf' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>تنزيل كـ PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleSharePreviewWhatsapp}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {exportingType === 'whatsapp' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>مشاركة عبر الواتساب</span>
                </button>

                <button
                  type="button"
                  onClick={handleThermalPrint}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors cursor-pointer"
                  title="طباعة حرارية إيصال 80mm"
                >
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                  <span>طابعة حرارية</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة A4</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPreviewModal(false)}
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {printSuccessAlert && (
              <div className="bg-emerald-500 text-white text-xs font-bold p-2.5 flex items-center justify-center gap-2 print:hidden animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{printSuccessAlert}</span>
              </div>
            )}

            {/* The Printed Invoice Output (Luxury commercial invoice format) */}
            <div className="overflow-y-auto bg-white print:overflow-visible">
              <div ref={previewSheetRef} className="p-6 sm:p-8 bg-white text-slate-950 space-y-4 print:p-0">
              
              {/* 1. رأس الفاتورة (Header) */}
              <div className="text-center space-y-3 pb-3 border-b-2 border-slate-900">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="text-right space-y-0.5">
                    <div className="text-sm font-black text-slate-950">
                      {storeSettings.storeName || 'تاجر سوفت'}
                    </div>
                    <div className="text-[11px] font-medium text-slate-600">
                      العنوان: {storeSettings.address || 'المركز الرئيسي'}
                    </div>
                    <div className="text-[10px] font-mono font-bold text-slate-700">
                      الرقم الضريبي: {storeSettings.vatNumber || '300123456700003'}
                    </div>
                  </div>
                  {/* نوع الفاتورة: مكتوب في الأعلى ببرواز واضح */}
                  <div className="inline-block border-2 border-slate-900 px-7 py-1.5 rounded-lg text-base sm:text-lg font-black tracking-wide bg-slate-50">
                    {invoiceTypeTitle}
                  </div>
                  <div className="text-xs font-bold text-slate-700 text-left space-y-0.5">
                    <div>هاتف: {storeSettings.phone || '777000000'}</div>
                    <div className="text-[11px] text-teal-800 font-black">
                      العملة: {currencyLabel}
                      {invoiceCurrencyCode !== 'YER' ? ` (صرف ${exchangeRate.toLocaleString('en-US')})` : ''}
                    </div>
                  </div>
                </div>

                {/* العميل / المخزن / التاريخ / رقم الفاتورة */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-xs text-right pt-2.5 border-t border-slate-200 bg-slate-50/60 p-2.5 rounded-lg">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">اسم العميل :</span>
                      <span className="font-black text-slate-950 text-sm">{customerName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">المخزن :</span>
                      <span className="font-bold text-slate-900">{activeWarehouse?.name || 'المخزن الرئيسي'}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">نوع الدفع :</span>
                      <span className="font-bold text-slate-900">{branchOrPayment}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:text-left">
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      <span className="font-bold text-slate-700">رقم الفاتورة :</span>
                      <span className="font-black font-mono text-slate-950 text-sm">#{cleanInvoiceNo}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      <span className="font-bold text-slate-700">التاريخ :</span>
                      <span className="font-semibold text-slate-900">{dateWithDay}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      <span className="font-bold text-slate-700">العملة المعتمدة :</span>
                      <span className="font-black text-slate-900">{currencyLabel}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. جدول الأصناف (لكل صنف سطر مستقل: م | اسم الصنف | الكمية | السعر | الخصم | الإجمالي) */}
              <div className="border-2 border-slate-900 rounded-md overflow-hidden">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-100 text-slate-950 font-black border-b-2 border-slate-900">
                    <tr>
                      <th className="p-2.5 w-10 text-center border-l border-slate-900">م</th>
                      <th className="p-2.5 border-l border-slate-900">اسم الصنف</th>
                      <th className="p-2.5 w-20 text-center border-l border-slate-900">الكمية</th>
                      <th className="p-2.5 w-24 text-center border-l border-slate-900">السعر</th>
                      <th className="p-2.5 w-20 text-center border-l border-slate-900">الخصم</th>
                      <th className="p-2.5 w-28 text-center">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((item, idx) => {
                      const itemDisc = item.discount || 0;
                      const itemTotal = Math.max(0, item.quantity * item.unitPrice - itemDisc);
                      return (
                        <tr key={idx} className="border-b border-slate-300 last:border-b-0 odd:bg-white even:bg-slate-50/40">
                          <td className="p-2.5 text-center font-mono font-bold text-slate-700 border-l border-slate-300">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 font-bold text-slate-950 border-l border-slate-300">
                            <span>{item.productName}</span>
                            {item.unit && (
                              <span className="text-[10px] font-semibold text-slate-500 mr-1.5">
                                ({item.unit})
                              </span>
                            )}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold tabular-nums text-slate-950 border-l border-slate-300">
                            {item.quantity.toLocaleString('en-US')}
                          </td>
                          <td className="p-2.5 text-center font-mono font-bold tabular-nums text-slate-950 border-l border-slate-300">
                            {item.unitPrice.toLocaleString('en-US')}
                          </td>
                          <td className="p-2.5 text-center font-mono font-semibold tabular-nums text-slate-700 border-l border-slate-300">
                            {itemDisc.toLocaleString('en-US')}
                          </td>
                          <td className="p-2.5 text-center font-mono font-black tabular-nums text-slate-950">
                            {itemTotal.toLocaleString('en-US')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* 3. تذييل الفاتورة والملخص المالي */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-4 pt-1">
                <div className="flex items-center gap-3 p-3 border border-slate-300 rounded-lg bg-slate-50/50 flex-1">
                  <div className="w-16 h-16 bg-white p-1 rounded border border-slate-300 flex items-center justify-center shrink-0">
                    <QrCode className="w-14 h-14 text-slate-900" />
                  </div>
                  <div className="text-[11px] text-slate-600 leading-tight">
                    <div className="font-bold text-slate-900 mb-0.5">رمز التحقق الإلكتروني</div>
                    <div>نظام تاجر سوفت للفوترة المتكاملة</div>
                  </div>
                </div>

                <div className="w-full sm:w-80 border-2 border-slate-900 rounded-md overflow-hidden text-xs">
                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">إجمالي الكمية :</span>
                    <span className="font-mono font-bold text-slate-950 tabular-nums">
                      {totalQuantity.toLocaleString('en-US')}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">إجمالي المبيعات :</span>
                    <span className="font-mono font-bold text-slate-950 tabular-nums">
                      {subtotal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">إجمالي الخصم :</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {totalCombinedDiscount.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">الرسوم الأخرى :</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {otherFees.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2.5 bg-slate-900 text-white font-black text-sm">
                    <span>الصافي النهائي :</span>
                    <span className="font-mono text-base font-black tabular-nums">
                      {netAmount.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 border-t border-slate-300 bg-white">
                    <span className="font-bold text-slate-700">المبلغ المدفوع :</span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums">
                      {paidAmount.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 bg-slate-50 text-slate-950 font-bold border-t border-slate-200">
                    <span>المبلغ المتبقي (الذمة) :</span>
                    <span className="font-mono font-black tabular-nums">
                      {remainingAmount.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* 4. التفقيط والتوقيع والختم وعبارة الشكر */}
              <div className="pt-3 border-t-2 border-slate-900 space-y-2.5 text-xs">
                
                <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-md font-bold text-slate-950 leading-relaxed">
                  <span className="text-slate-700">تفقيط المبلغ بالحروف : </span>
                  <span className="text-slate-950 font-black">{tafqeetText}</span>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-900 font-bold">
                  <div>
                    * رصيد الحساب الحالي : {currentCustomerBalance.toLocaleString('en-US')} {currencyLabel}
                  </div>
                  {notes && (
                    <div className="text-slate-600 font-normal">
                      * ملاحظات : {notes}
                    </div>
                  )}
                </div>

                {/* توقيع المحاسب وخاتم المحل */}
                <div className="pt-4 grid grid-cols-2 gap-6 text-xs text-slate-700 text-center">
                  <div>
                    <div className="h-7 border-b border-dashed border-slate-400 mx-6 mb-1.5" />
                    <span className="font-black text-slate-900">توقيع المحاسب</span>
                  </div>
                  <div>
                    <div className="h-7 border-b border-dashed border-slate-400 mx-6 mb-1.5" />
                    <span className="font-black text-slate-900">خاتم المحل</span>
                  </div>
                </div>

                {/* عبارة الشكر */}
                <div className="pt-2.5 text-center space-y-1 border-t border-dashed border-slate-400">
                  <div className="text-sm font-black text-slate-950">
                    * {storeSettings.storeName || 'تاجر سوفت'} *
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    {storeSettings.invoiceFooterNote || 'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم ونتمنى لكم يوماً سعيداً!'}
                  </div>
                </div>

              </div>

              </div>
            </div>

            {/* Modal Bottom Print Actions */}
            <div className="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
              >
                إغلاق
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPreviewPng}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {exportingType === 'png' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImageDown className="w-4 h-4" />
                  )}
                  <span>تنزيل كصورة (PNG)</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadPreviewPdf}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 bg-rose-100 hover:bg-rose-200 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {exportingType === 'pdf' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <FileDown className="w-4 h-4" />
                  )}
                  <span>تنزيل كـ PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleSharePreviewWhatsapp}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
                >
                  {exportingType === 'whatsapp' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>مشاركة عبر الواتساب</span>
                </button>
                <button
                  type="button"
                  onClick={handleThermalPrint}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl transition-colors cursor-pointer"
                >
                  <Smartphone className="w-4 h-4 text-emerald-400" />
                  <span>طابعة حرارية</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة A4</span>
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={handleBarcodeScanned}
        title="مسح باركود الصنف للمبيعات"
      />

      <QuickProductSearchModal
        isOpen={isQuickSearchOpen}
        mode="sale"
        isReturn={isReturn}
        currencyLabel={currencyLabel}
        exchangeRate={exchangeRate}
        allowNegativeStock={storeSettings.allowNegativeStock}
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
