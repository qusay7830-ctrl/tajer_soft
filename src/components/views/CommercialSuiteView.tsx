import React, { useState, useMemo } from 'react';
import {
  ShoppingBag,
  FileCheck2,
  CalendarClock,
  ShieldAlert,
  TicketPercent,
  Search,
  ScanLine,
  Plus,
  Minus,
  Trash2,
  Printer,
  CheckCircle2,
  ArrowRightLeft,
  MessageCircle,
  Wallet,
  CreditCard,
  Clock,
  ReceiptText,
  Award,
  X,
  ArrowRight,
  AlertTriangle,
  Lock,
  PackagePlus,
  Share2,
} from 'lucide-react';
import { useApp, CommercialSection } from '../../context/AppContext';
import { InvoiceLineItem, ProductItem, Invoice } from '../../types';
import { BarcodeScannerModal } from '../modals/BarcodeScannerModal';
import { shareProfessionalDocument, buildWhatsappShareHref } from '../../utils/pdfShare';

export const CommercialSuiteView: React.FC = () => {
  const {
    commercialSection,
    setCommercialSection,
    setActiveTab,
    products,
    accounts,
    invoices,
    vouchers,
    quotes,
    installments,
    coupons,
    batches,
    addInvoice,
    addQuote,
    updateQuoteStatus,
    convertQuoteToInvoice,
    addInstallment,
    payInstallment,
    addCoupon,
    toggleCouponStatus,
    incrementCouponUsage,
    addProductBatch,
    removeProductBatch,
    openModal,
    formatCurrency,
    storeSettings,
    addAuditLog,
    currentRolePermissions,
  } = useApp();

  // ---------------- POS STATE ----------------
  const [posSearch, setPosSearch] = useState('');
  const [posCategory, setPosCategory] = useState('الكل');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [cart, setCart] = useState<InvoiceLineItem[]>([]);
  const [posCustomer, setPosCustomer] = useState('عميل نقدي مباشر');
  const [posPaymentMethod, setPosPaymentMethod] = useState<'cash' | 'card' | 'credit'>('cash');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<string | null>(null);
  const [cashTendered, setCashTendered] = useState<number>(0);
  const [belowCostConfirmed, setBelowCostConfirmed] = useState<boolean>(false);
  const [lastPosInvoice, setLastPosInvoice] = useState<Invoice | null>(null);
  const [showShiftReport, setShowShiftReport] = useState(false);
  const [posNotice, setPosNotice] = useState<string | null>(null);
  const [posSalesRep, setPosSalesRep] = useState('');
  const [posCommissionPercent, setPosCommissionPercent] = useState(0);

  // ---------------- QUOTES STATE ----------------
  const [showNewQuoteForm, setShowNewQuoteForm] = useState(false);
  const [quoteCustomer, setQuoteCustomer] = useState(
    () => accounts.find((a) => a.type === 'customer')?.name || 'عميل نقدي مباشر'
  );
  const [quoteValidDays, setQuoteValidDays] = useState(14);
  const [quoteDiscount, setQuoteDiscount] = useState(0);
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteProductToAdd, setQuoteProductToAdd] = useState(products[0]?.id || '');
  const [quoteQtyToAdd, setQuoteQtyToAdd] = useState(1);
  const [quoteDraftItems, setQuoteDraftItems] = useState<InvoiceLineItem[]>([]);
  const [quoteNotice, setQuoteNotice] = useState<string | null>(null);

  // ---------------- INSTALLMENTS STATE ----------------
  const [instFilter, setInstFilter] = useState<'all' | 'receivable' | 'payable' | 'overdue' | 'paid'>('all');
  const [showNewInstForm, setShowNewInstForm] = useState(false);
  const [instParty, setInstParty] = useState(
    () => accounts.find((a) => a.type === 'customer' || a.type === 'supplier')?.name || ''
  );
  const [instDirection, setInstDirection] = useState<'receivable' | 'payable'>('receivable');
  const [instDueDate, setInstDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [instAmount, setInstAmount] = useState(1000);
  const [instNotes, setInstNotes] = useState('');

  // ---------------- BATCHES STATE ----------------
  const [batchFilter, setBatchFilter] = useState<'all' | 'expiring' | 'warranty'>('all');
  const [showNewBatchForm, setShowNewBatchForm] = useState(false);
  const [batchProductId, setBatchProductId] = useState(products[0]?.id || '');
  const [batchNumber, setBatchNumber] = useState('');
  const [batchExpiryDate, setBatchExpiryDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().split('T')[0];
  });
  const [batchWarrantyMonths, setBatchWarrantyMonths] = useState(12);
  const [batchQty, setBatchQty] = useState(10);
  const [batchNotes, setBatchNotes] = useState('');

  // ---------------- COUPONS STATE ----------------
  const [showNewCouponForm, setShowNewCouponForm] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponTitle, setNewCouponTitle] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'fixed'>('percent');
  const [newCouponValue, setNewCouponValue] = useState(10);
  const [newCouponMin, setNewCouponMin] = useState(200);
  const [newCouponExpiry, setNewCouponExpiry] = useState('2026-12-31');

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['الكل', ...unique];
  }, [products]);

  const filteredPosProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return products.filter((p) => {
      if (p.isActive === false) return false;
      const catOk = posCategory === 'الكل' || p.category === posCategory;
      const searchOk =
        !q || p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [products, posCategory, posSearch]);

  // Add product to POS cart with Zero-Stock Lock, Blocked Product Check (#5) & Multi-Unit awareness
  const addToCart = (prod: ProductItem) => {
    if (prod.isActive === false) {
      setPosNotice(`تم إيقاف بيع "${prod.name}" مؤقتاً من إدارة المخازن ولا يمكن إضافته لسلة البيع.`);
      return;
    }
    const custForBlockCheck = accounts.find((a) => a.name === posCustomer);
    if (custForBlockCheck?.blockedProductIds?.includes(prod.id)) {
      setPosNotice(`تحذير: الصنف "${prod.name}" محظور بيعه للعميل (${custForBlockCheck.name}) حسب إعدادات الحساب.`);
      return;
    }
    setPosNotice(null);
    const existing = cart.find((i) => i.productId === prod.id);
    const currentBaseQty = existing
      ? existing.baseQuantity ?? existing.quantity * (existing.unitFactor || 1)
      : 0;
    const nextFactor = existing?.unitFactor || prod.units?.[0]?.conversionFactor || 1;

    if (prod.quantity - (currentBaseQty + nextFactor) < 0) {
      const msg = `تحذير: الكمية المطلوبة غير متوفرة في المخزن! المتاح من "${prod.name}" هو (${prod.quantity} ${prod.unit}).`;
      setPosNotice(msg);
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    }

    setCart((prev) => {
      const found = prev.find((i) => i.productId === prod.id);
      if (found) {
        const f = found.unitFactor || 1;
        const nq = found.quantity + 1;
        return prev.map((i) =>
          i.productId === prod.id
            ? { ...i, quantity: nq, baseQuantity: nq * f, subtotal: nq * i.unitPrice }
            : i
        );
      }
      const firstUnit = prod.units?.[0];
      const uName = firstUnit?.name || prod.unit;
      const uFactor = firstUnit?.conversionFactor || 1;
      const posCustObj = accounts.find((a) => a.name === posCustomer);
      const tier = posCustObj?.priceTier || 'retail';
      const baseRetail = prod.salePrice || 1;
      const tierBase =
        tier === 'wholesale'
          ? prod.wholesalePrice || baseRetail
          : tier === 'half_wholesale'
          ? prod.halfWholesalePrice || Math.round((baseRetail + (prod.wholesalePrice || baseRetail)) / 2)
          : baseRetail;
      const tierRatio = baseRetail > 0 ? tierBase / baseRetail : 1;
      const uPrice = firstUnit?.price ? Math.round(firstUnit.price * tierRatio) : tierBase * uFactor;
      return [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          unit: uName,
          unitFactor: uFactor,
          baseQuantity: uFactor,
          quantity: 1,
          unitPrice: uPrice,
          costPrice: prod.costPrice,
          subtotal: uPrice,
        },
      ];
    });
  };

  const updateCartQty = (productId: string, delta: number) => {
    const prod = products.find((p) => p.id === productId);
    const currentItem = cart.find((i) => i.productId === productId);
    if (
      delta > 0 &&
      prod &&
      currentItem &&
      (currentItem.quantity + delta) * (currentItem.unitFactor || 1) > prod.quantity
    ) {
      setPosNotice(
        `تحذير: الكمية المطلوبة غير متوفرة في المخزن! المتاح من "${prod.name}" هو ${prod.quantity} ${prod.unit} فقط.`
      );
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    }

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId !== productId) return item;
          const nextQty = item.quantity + delta;
          if (nextQty <= 0) return null;
          const f = item.unitFactor || 1;
          return { ...item, quantity: nextQty, baseQuantity: nextQty * f, subtotal: nextQty * item.unitPrice };
        })
        .filter((x): x is InvoiceLineItem => Boolean(x))
    );
  };

  const changeCartItemUnit = (productId: string, unitName: string) => {
    const prod = products.find((p) => p.id === productId);
    const opt = prod?.units?.find((u) => u.name === unitName);
    const item = cart.find((i) => i.productId === productId);
    if (!prod || !opt || !item) return;

    if (item.quantity * opt.conversionFactor > prod.quantity) {
      setPosNotice(
        `تحذير: الكمية المطلوبة غير متوفرة في المخزن! ${item.quantity} ${opt.name} تعادل ${item.quantity * opt.conversionFactor} ${prod.unit} والمتاح ${prod.quantity} فقط.`
      );
      if (!storeSettings.allowNegativeStock) {
        return;
      }
    }

    setPosNotice(null);
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? {
              ...i,
              unit: opt.name,
              unitFactor: opt.conversionFactor,
              baseQuantity: i.quantity * opt.conversionFactor,
              unitPrice: opt.price,
              subtotal: i.quantity * opt.price,
            }
          : i
      )
    );
  };

  const updateCartItemPrice = (productId: string, newPrice: number) => {
    const safePrice = Math.max(0, newPrice);
    setBelowCostConfirmed(false);
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId
          ? { ...i, unitPrice: safePrice, subtotal: i.quantity * safePrice }
          : i
      )
    );
  };

  const posSubtotal = cart.reduce((sum, item) => sum + item.subtotal, 0);

  const activeCoupon = useMemo(
    () => coupons.find((c) => c.code === appliedCouponCode && c.isActive),
    [coupons, appliedCouponCode]
  );

  const posDiscount = useMemo(() => {
    if (!activeCoupon || posSubtotal < activeCoupon.minInvoiceAmount) return 0;
    if (activeCoupon.discountType === 'percent') {
      return Math.round((posSubtotal * activeCoupon.discountValue) / 100);
    }
    return Math.min(posSubtotal, activeCoupon.discountValue);
  }, [activeCoupon, posSubtotal]);

  const posNetTotal = Math.max(0, posSubtotal - posDiscount);
  const posChangeDue = posPaymentMethod === 'cash' ? Math.max(0, cashTendered - posNetTotal) : 0;

  const belowCostPosItems = useMemo(() => {
    return cart.filter((item) => {
      const prod = products.find((p) => p.id === item.productId);
      const effCost = (item.costPrice ?? prod?.costPrice ?? 0) * (item.unitFactor || 1);
      return effCost > 0 && item.unitPrice < effCost;
    });
  }, [cart, products]);

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) return;
    const found = coupons.find((c) => c.code === clean);
    if (!found) {
      setCouponFeedback('كود الخصم غير موجود.');
      setAppliedCouponCode(null);
      return;
    }
    if (!found.isActive) {
      setCouponFeedback('هذا الكوبون موقوف حالياً.');
      setAppliedCouponCode(null);
      return;
    }
    if (posSubtotal < found.minInvoiceAmount) {
      setCouponFeedback(`الحد الأدنى لتطبيق الكوبون ${found.minInvoiceAmount.toLocaleString()}.`);
      setAppliedCouponCode(null);
      return;
    }
    setAppliedCouponCode(found.code);
    setCouponFeedback(`تم تطبيق خصم ${found.title}`);
  };

  const handleCompletePosSale = () => {
    if (cart.length === 0) {
      setPosNotice('أضف صنفاً واحداً على الأقل لإتمام عملية البيع.');
      return;
    }
    const stoppedItem = cart.find((item) => products.find((p) => p.id === item.productId)?.isActive === false);
    if (stoppedItem) {
      setPosNotice(
        `تم إيقاف بيع "${stoppedItem.productName}" مؤقتاً من إدارة المخازن ولا يمكن إتمام الفاتورة.`
      );
      return;
    }
    if (!storeSettings.allowNegativeStock) {
      const insufficient = cart.find((item) => {
        const prod = products.find((p) => p.id === item.productId);
        const needed = item.baseQuantity ?? item.quantity * (item.unitFactor || 1);
        return prod && prod.quantity - needed < 0;
      });
      if (insufficient) {
        setPosNotice(
          `تحذير: الكمية المطلوبة غير متوفرة في المخزن! رصيد "${insufficient.productName}" غير كافٍ لإتمام الفاتورة.`
        );
        return;
      }
    }
    if (belowCostPosItems.length > 0 && !belowCostConfirmed) {
      setPosNotice(
        `تحذير: سعر البيع أقل من التكلفة الأصلية للأصناف (${belowCostPosItems.map((i) => i.productName).join('، ')}). راجع السعر أو اضغط "تأكيد البيع رغم التكلفة" للمتابعة.`
      );
      return;
    }
    if (posPaymentMethod === 'credit') {
      const cust = accounts.find((a) => a.name === posCustomer);
      const limit = cust?.creditLimit || 0;
      const currentDebt = cust && cust.balance < 0 ? Math.abs(cust.balance) : 0;
      if (limit > 0 && currentDebt + posNetTotal > limit) {
        const msg = `تم إيقاف البيع الآجل: العميل "${posCustomer}" تجاوز سقف الدين المسموح (${limit.toLocaleString('en-US')} ر.ي). الدين بعد الفاتورة سيصبح ${(currentDebt + posNetTotal).toLocaleString('en-US')} ر.ي.`;
        setPosNotice(msg);
        addAuditLog({
          actionType: 'credit_limit_block',
          entityType: 'invoice',
          entityRef: 'POS',
          description: msg,
          severity: 'critical',
          amount: currentDebt + posNetTotal,
        });
        return;
      }
    }

    const currCode = storeSettings.defaultCurrency || 'YER';
    const sym = currCode === 'SAR' ? 'ر.س' : currCode === 'USD' ? '$' : 'يمني';
    const custForSaleCheck = accounts.find((a) => a.name === posCustomer);
    if (custForSaleCheck?.blockedProductIds?.length) {
      const blockedFound = cart.find((it) => custForSaleCheck.blockedProductIds!.includes(it.productId));
      if (blockedFound) {
        setPosNotice(`تحذير: الصنف "${blockedFound.productName}" محظور بيعه للعميل (${custForSaleCheck.name}).`);
        return;
      }
    }
    const commAmount = posCommissionPercent > 0 ? Math.round(((posNetTotal * posCommissionPercent) / 100) * 100) / 100 : 0;
    const created = addInvoice({
      type: 'sale',
      saleType: posPaymentMethod === 'credit' ? 'credit' : 'cash',
      partyName: posCustomer,
      currencyCode: currCode,
      currencySymbol: sym,
      exchangeRate: 1,
      date: new Date().toISOString().split('T')[0],
      items: cart,
      subtotal: posSubtotal,
      taxAmount: 0,
      discountAmount: posDiscount,
      salesRep: posSalesRep.trim() || undefined,
      salesRepCommissionPercent: posCommissionPercent || undefined,
      salesRepCommissionAmount: commAmount || undefined,
      netAmount: posNetTotal,
      paidAmount: posPaymentMethod === 'credit' ? 0 : posNetTotal,
      remainingAmount: posPaymentMethod === 'credit' ? posNetTotal : 0,
      totalAmount: posNetTotal,
      paymentMethod: posPaymentMethod,
      status: posPaymentMethod === 'credit' ? 'pending' : 'paid',
      notes: appliedCouponCode ? `كاشير POS · كوبون خصم: ${appliedCouponCode}` : 'بيع فوري عبر شاشة الكاشير POS',
    });

    if (appliedCouponCode) {
      incrementCouponUsage(appliedCouponCode);
    }

    setLastPosInvoice(created);
    setCart([]);
    setAppliedCouponCode(null);
    setCouponInput('');
    setCouponFeedback(null);
    setCashTendered(0);
    setBelowCostConfirmed(false);
    setPosNotice(`تم اعتماد الفاتورة ${created.invoiceNumber} وإغلاقها محاسبياً بنجاح.`);
  };

  // Shift / Z-Report metrics
  const shiftStats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const salesToday = invoices.filter((i) => i.type === 'sale' && i.date === today && !i.isReturn);
    const cashSales = invoices
      .filter((i) => i.type === 'sale' && i.paymentMethod === 'cash' && !i.isReturn)
      .reduce((acc, i) => acc + (i.netAmount || i.totalAmount), 0);
    const cardSales = invoices
      .filter((i) => i.type === 'sale' && (i.paymentMethod === 'card' || i.paymentMethod === 'bank_transfer') && !i.isReturn)
      .reduce((acc, i) => acc + (i.netAmount || i.totalAmount), 0);
    const creditSales = invoices
      .filter((i) => i.type === 'sale' && i.paymentMethod === 'credit' && !i.isReturn)
      .reduce((acc, i) => acc + (i.netAmount || i.totalAmount), 0);
    const cashInVouchers = vouchers
      .filter((v) => v.type === 'receipt')
      .reduce((acc, v) => acc + v.amount, 0);
    const cashOutVouchers = vouchers
      .filter((v) => v.type === 'payment')
      .reduce((acc, v) => acc + v.amount, 0);

    return {
      todayCount: salesToday.length,
      cashSales,
      cardSales,
      creditSales,
      cashInVouchers,
      cashOutVouchers,
      expectedDrawer: cashSales + cashInVouchers - cashOutVouchers,
    };
  }, [invoices, vouchers]);

  // Quotes Helpers
  const handleAddItemToQuoteDraft = () => {
    const prod = products.find((p) => p.id === quoteProductToAdd);
    if (!prod || quoteQtyToAdd <= 0) return;
    setQuoteDraftItems((prev) => [
      ...prev,
      {
        productId: prod.id,
        productName: prod.name,
        unit: prod.unit,
        quantity: quoteQtyToAdd,
        unitPrice: prod.salePrice,
        costPrice: prod.costPrice,
        subtotal: quoteQtyToAdd * prod.salePrice,
      },
    ]);
  };

  const handleSaveNewQuote = (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteDraftItems.length === 0) return;
    const sub = quoteDraftItems.reduce((s, i) => s + i.subtotal, 0);
    const tax = Math.round(Math.max(0, sub - quoteDiscount) * 0.15);
    const total = Math.max(0, sub - quoteDiscount) + tax;
    const today = new Date();
    const valid = new Date(today);
    valid.setDate(valid.getDate() + quoteValidDays);
    const customerObj = accounts.find((a) => a.name === quoteCustomer);

    addQuote({
      customerName: quoteCustomer,
      customerPhone: customerObj?.phone,
      date: today.toISOString().split('T')[0],
      validUntil: valid.toISOString().split('T')[0],
      currencyCode: 'SAR',
      currencySymbol: 'ر.س',
      items: quoteDraftItems,
      subtotal: sub,
      discountAmount: quoteDiscount,
      taxAmount: tax,
      totalAmount: total,
      status: 'approved',
      notes: quoteNotes || undefined,
    });

    setQuoteDraftItems([]);
    setQuoteDiscount(0);
    setQuoteNotes('');
    setShowNewQuoteForm(false);
    setQuoteNotice('تم حفظ عرض السعر بنجاح.');
  };

  // Installments filtering & summary
  const filteredInstallments = useMemo(() => {
    return installments.filter((inst) => {
      if (instFilter === 'all') return true;
      if (instFilter === 'receivable') return inst.direction === 'receivable' && inst.status !== 'paid';
      if (instFilter === 'payable') return inst.direction === 'payable' && inst.status !== 'paid';
      return inst.status === instFilter;
    });
  }, [installments, instFilter]);

  const instSummary = useMemo(() => {
    const rec = installments
      .filter((i) => i.direction === 'receivable' && i.status !== 'paid')
      .reduce((s, i) => s + i.amount, 0);
    const pay = installments
      .filter((i) => i.direction === 'payable' && i.status !== 'paid')
      .reduce((s, i) => s + i.amount, 0);
    const overdueCount = installments.filter((i) => i.status === 'overdue').length;
    return { rec, pay, overdueCount };
  }, [installments]);

  // Batch days remaining helper
  const getDaysUntilExpiry = (dateStr: string) => {
    const today = new Date();
    const target = new Date(dateStr);
    const diffMs = target.getTime() - today.getTime();
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  };

  const filteredBatches = useMemo(() => {
    return batches.filter((b) => {
      if (batchFilter === 'expiring') return getDaysUntilExpiry(b.expiryDate) <= 45;
      if (batchFilter === 'warranty') return b.warrantyMonths > 0;
      return true;
    });
  }, [batches, batchFilter]);

  // Customer Loyalty leaderboard
  const loyaltyCustomers = useMemo(() => {
    const customers = accounts.filter((a) => a.type === 'customer');
    return customers
      .map((c) => {
        const customerInvoices = invoices.filter(
          (inv) => inv.type === 'sale' && inv.partyName.includes(c.name)
        );
        const totalSpent = customerInvoices.reduce((s, i) => s + (i.netAmount || i.totalAmount), 0);
        const points = Math.floor(totalSpent / 100);
        const tier = points >= 100 ? 'ذهبي' : points >= 30 ? 'فضي' : 'برونزي';
        return {
          ...c,
          invoiceCount: customerInvoices.length,
          totalSpent,
          points,
          tier,
        };
      })
      .sort((a, b) => b.totalSpent - a.totalSpent);
  }, [accounts, invoices]);

  const sectionTabs: { id: CommercialSection; label: string; icon: React.ElementType }[] = [
    { id: 'pos', label: 'كاشير POS والوردية', icon: ShoppingBag },
    { id: 'quotes', label: 'عروض الأسعار', icon: FileCheck2 },
    { id: 'installments', label: 'الأقساط والتحصيل', icon: CalendarClock },
    { id: 'batches', label: 'الصلاحية والضمان', icon: ShieldAlert },
    { id: 'coupons', label: 'الكوبونات والولاء', icon: TicketPercent },
  ];

  return (
    <div className="space-y-6">
      {/* Top Workspace Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="العودة للرئيسية"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              الإضافات التجارية المتقدمة
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              نقطة البيع السريع · عروض الأسعار · جدولة الأقساط · الصلاحية والضمان · الكوبونات والولاء
            </p>
          </div>
        </div>

        {/* Section Segmented Controls */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
          {sectionTabs.map((tab) => {
            const Icon = tab.icon;
            const active = commercialSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setCommercialSection(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ==================== 1. POS & SHIFT Z-REPORT ==================== */}
      {commercialSection === 'pos' && (
        <div className="space-y-4">
          {/* Shift Summary Bar */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <span className="text-slate-400 block">فواتير اليوم</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {shiftStats.todayCount} فاتورة
                </span>
              </div>
              <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
              <div>
                <span className="text-slate-400 block">مبيعات نقدية</span>
                <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {formatCurrency(shiftStats.cashSales)}
                </span>
              </div>
              <div className="h-7 w-px bg-slate-200 dark:bg-slate-800" />
              <div>
                <span className="text-slate-400 block">صافي نقدية الدرج</span>
                <span className="text-sm font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatCurrency(shiftStats.expectedDrawer)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowShiftReport((v) => !v)}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ReceiptText className="w-4 h-4 text-emerald-600" />
              <span>{showShiftReport ? 'إخفاء تقرير الوردية' : 'عرض تقرير إغلاق الوردية (Z-Report)'}</span>
            </button>
          </div>

          {showShiftReport && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    ملخص إغلاق الوردية والمطابقة النقدية (Z-Report)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    مطابقة فورية للمبيعات النقدية والبطاقات وسندات الصندوق
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white rounded-lg cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة ملخص الوردية</span>
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500 block">مبيعات الكاش</span>
                  <span className="text-sm font-bold text-emerald-600 tabular-nums mt-1 block">
                    {formatCurrency(shiftStats.cashSales)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500 block">مبيعات الشبكة/تحويل</span>
                  <span className="text-sm font-bold text-sky-600 tabular-nums mt-1 block">
                    {formatCurrency(shiftStats.cardSales)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500 block">المبيعات الآجلة</span>
                  <span className="text-sm font-bold text-amber-600 tabular-nums mt-1 block">
                    {formatCurrency(shiftStats.creditSales)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500 block">مقبوضات الصندوق (+)</span>
                  <span className="text-sm font-bold text-emerald-700 tabular-nums mt-1 block">
                    {formatCurrency(shiftStats.cashInVouchers)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500 block">مصروفات الصندوق (-)</span>
                  <span className="text-sm font-bold text-rose-600 tabular-nums mt-1 block">
                    {formatCurrency(shiftStats.cashOutVouchers)}
                  </span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900">
                  <span className="text-emerald-700 dark:text-emerald-300 block font-semibold">
                    المتوقع في الدرج
                  </span>
                  <span className="text-sm font-bold text-emerald-800 dark:text-emerald-200 tabular-nums mt-1 block">
                    {formatCurrency(shiftStats.expectedDrawer)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {posNotice && (() => {
            const isWarn =
              posNotice.includes('تحذير:') ||
              posNotice.includes('قفل المخزون') ||
              posNotice.includes('متوقف') ||
              posNotice.includes('إيقاف بيع');
            return (
              <div
                role="alert"
                className={`p-3.5 rounded-xl border flex flex-wrap items-center justify-between gap-3 text-xs ${
                  isWarn
                    ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800'
                    : 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800'
                }`}
              >
                <div
                  className={`flex items-center gap-2 font-bold ${
                    isWarn
                      ? 'text-rose-800 dark:text-rose-200'
                      : 'text-emerald-800 dark:text-emerald-200'
                  }`}
                >
                  {isWarn ? (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  )}
                  <span>{posNotice}</span>
                </div>
                <div className="flex items-center gap-2">
                  {!isWarn && lastPosInvoice && (
                    <button
                      type="button"
                      onClick={() => openModal('invoicePreview', lastPosInvoice)}
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white font-bold rounded-lg hover:bg-emerald-700 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>طباعة الفاتورة</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPosNotice(null)}
                    className={isWarn ? 'p-1 text-rose-700 hover:text-rose-900' : 'p-1 text-emerald-700 hover:text-emerald-900'}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Catalog Panel (7 cols) */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={posSearch}
                    onChange={(e) => setPosSearch(e.target.value)}
                    placeholder="ابحث باسم الصنف أو امسح الباركود..."
                    className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setIsScannerOpen(true)}
                  className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-slate-900 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                >
                  <ScanLine className="w-4 h-4" />
                  <span>مسح بالكاميرا</span>
                </button>
                <button
                  type="button"
                  onClick={() => openModal('newProduct')}
                  className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-700 dark:text-teal-300 rounded-xl hover:bg-teal-100 transition-colors cursor-pointer"
                  title="تأسيس صنف جديد في الدليل"
                >
                  <PackagePlus className="w-4 h-4" />
                  <span>تأسيس صنف</span>
                </button>
              </div>

              {/* Categories */}
              <div className="flex flex-wrap items-center gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setPosCategory(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      posCategory === cat
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Products Grid */}
              {filteredPosProducts.length === 0 ? (
                <div className="p-8 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center space-y-2">
                  <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    لا توجد أصناف متاحة للعرض حالياً
                  </p>
                  <button
                    type="button"
                    onClick={() => openModal('newProduct')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white rounded-lg cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>إضافة صنف جديد</span>
                  </button>
                </div>
              ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[540px] overflow-y-auto pl-1">
                {filteredPosProducts.map((prod) => (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => addToCart(prod)}
                    className="text-right p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 bg-slate-50/50 dark:bg-slate-800/40 transition-colors flex flex-col justify-between gap-2 cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">
                        {prod.name}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5">
                        <span>{prod.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{prod.barcode}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {formatCurrency(prod.salePrice)}
                      </span>
                      <span
                        className={`text-[11px] font-medium tabular-nums ${
                          prod.quantity <= prod.minAlertQuantity
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        متاح: {prod.quantity}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
              )}
            </div>

            {/* Cart & Checkout Panel (5 cols) */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    سلة البيع السريع
                  </h3>
                  {!storeSettings.allowNegativeStock && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[10px] font-bold border border-rose-200 dark:border-rose-800">
                      <Lock className="w-3 h-3" />
                      <span>قفل الصفر مفعل</span>
                    </span>
                  )}
                </div>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs text-rose-600 hover:underline cursor-pointer"
                  >
                    إفراغ السلة
                  </button>
                )}
              </div>

              {belowCostPosItems.length > 0 && (
                <div
                  role="alert"
                  className="p-2.5 rounded-xl bg-rose-600 text-white text-[11px] font-bold flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      تحذير: سعر البيع أقل من التكلفة! ({belowCostPosItems.map((i) => i.productName).join('، ')})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBelowCostConfirmed((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-black cursor-pointer ${
                      belowCostConfirmed
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white text-rose-700 hover:bg-rose-50'
                    }`}
                  >
                    {belowCostConfirmed ? 'تم تأكيد التجاوز ✓' : 'تأكيد البيع رغم التكلفة'}
                  </button>
                </div>
              )}

              {/* Customer & Sales Rep Selector (#1) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">العميل</label>
                  <select
                    value={posCustomer}
                    onChange={(e) => setPosCustomer(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="عميل نقدي مباشر">عميل نقدي مباشر (افتراضي)</option>
                    {accounts
                      .filter((a) => a.type === 'customer')
                      .map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] text-slate-500 mb-1">البائع / الكاشير وعمولته (%)</label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={posSalesRep}
                      onChange={(e) => setPosSalesRep(e.target.value)}
                      placeholder="اسم البائع..."
                      className="flex-1 min-w-0 px-2.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step="0.5"
                      value={posCommissionPercent || ''}
                      onChange={(e) => setPosCommissionPercent(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                      placeholder="0%"
                      className="w-16 text-center px-1.5 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono tabular-nums"
                      title="نسبة العمولة %"
                    />
                  </div>
                </div>
              </div>

              {/* Cart Items */}
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {cart.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                    اضغط على أي صنف من القائمة لإضافته للسلة فوراً
                  </div>
                ) : (
                  cart.map((item) => {
                    const prod = products.find((p) => p.id === item.productId);
                    const effCost = (item.costPrice ?? prod?.costPrice ?? 0) * (item.unitFactor || 1);
                    const isBelowCost = effCost > 0 && item.unitPrice < effCost;
                    return (
                      <div
                        key={item.productId}
                        className={`p-2.5 rounded-xl space-y-2 text-xs border ${
                          isBelowCost
                            ? 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                            : 'bg-slate-50 dark:bg-slate-800/60 border-transparent'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="font-bold text-slate-900 dark:text-white truncate">
                              {item.productName}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums flex items-center gap-2 flex-wrap mt-0.5">
                              <span>{formatCurrency(item.unitPrice)} × {item.quantity}</span>
                              <span>=</span>
                              <strong className="text-slate-800 dark:text-slate-200">
                                {formatCurrency(item.subtotal)}
                              </strong>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.productId, -1)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center font-bold tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.productId, 1)}
                              className="w-7 h-7 rounded-lg bg-white dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateCartQty(item.productId, -item.quantity)}
                              className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-200/70 dark:border-slate-700/60">
                          {prod?.units && prod.units.length > 0 ? (
                            <select
                              value={item.unit}
                              onChange={(e) => changeCartItemUnit(item.productId, e.target.value)}
                              className="px-2 py-1 text-[11px] font-bold rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 cursor-pointer"
                            >
                              {prod.units.map((u) => (
                                <option key={u.id} value={u.name}>
                                  {u.name} (×{u.conversionFactor})
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[11px] text-slate-400">الوحدة: {item.unit}</span>
                          )}

                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-400">السعر:</span>
                            <input
                              type="number"
                              min={0}
                              value={item.unitPrice}
                              onChange={(e) =>
                                updateCartItemPrice(item.productId, parseFloat(e.target.value) || 0)
                              }
                              className={`w-20 px-2 py-0.5 text-[11px] text-center font-mono font-bold rounded-md border tabular-nums ${
                                isBelowCost
                                  ? 'border-rose-500 bg-white text-rose-600'
                                  : 'border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900'
                              }`}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Coupon Input */}
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="كود خصم (مثلاً: TAJER10 أو CASH50)"
                    className="flex-1 px-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono uppercase"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="px-3 py-1.5 text-xs font-bold bg-slate-800 dark:bg-slate-700 text-white rounded-xl hover:bg-slate-900 cursor-pointer"
                  >
                    تطبيق
                  </button>
                </div>
                {couponFeedback && (
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    {couponFeedback}
                  </p>
                )}
              </div>

              {/* Payment Method */}
              <div className="grid grid-cols-3 gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setPosPaymentMethod('cash')}
                  className={`py-2 rounded-xl border font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    posPaymentMethod === 'cash'
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Wallet className="w-3.5 h-3.5" />
                  <span>نقدي</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPosPaymentMethod('card')}
                  className={`py-2 rounded-xl border font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    posPaymentMethod === 'card'
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>شبكة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPosPaymentMethod('credit')}
                  className={`py-2 rounded-xl border font-bold flex items-center justify-center gap-1 cursor-pointer ${
                    posPaymentMethod === 'credit'
                      ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>آجل</span>
                </button>
              </div>

              {/* Totals & Cash Change */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 space-y-2 text-xs">
                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums font-medium">{formatCurrency(posSubtotal)}</span>
                </div>
                {posDiscount > 0 && (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                    <span>خصم الكوبون ({appliedCouponCode})</span>
                    <span className="tabular-nums font-bold">-{formatCurrency(posDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-white pt-2 border-t border-slate-200 dark:border-slate-700">
                  <span>الصافي المطلوب</span>
                  <span className="tabular-nums text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(posNetTotal)}
                  </span>
                </div>

                {posPaymentMethod === 'cash' && (
                  <div className="pt-2 space-y-2 border-t border-slate-200/70 dark:border-slate-700/70">
                    <div className="grid grid-cols-2 gap-2 items-center">
                      <div>
                        <label className="block text-[10px] text-slate-500 mb-1">
                          المبلغ المستلم من العميل
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={cashTendered || ''}
                          onChange={(e) => setCashTendered(Number(e.target.value) || 0)}
                          placeholder={String(posNetTotal)}
                          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                        />
                      </div>
                      <div className="text-left p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800">
                        <span className="block text-[10px] text-emerald-700 dark:text-emerald-300 font-bold">
                          الباقي / الصرف للزبون
                        </span>
                        <span className="text-sm font-black text-emerald-700 dark:text-emerald-300 font-mono tabular-nums">
                          {formatCurrency(posChangeDue)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1">
                      {[
                        { label: 'المطابق', val: posNetTotal },
                        { label: '5,000', val: 5000 },
                        { label: '10,000', val: 10000 },
                        { label: '20,000', val: 20000 },
                        { label: '50,000', val: 50000 },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => setCashTendered(chip.val)}
                          className="px-2 py-1 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-bold hover:border-emerald-500 cursor-pointer tabular-nums"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleCompletePosSale}
                disabled={cart.length === 0}
                className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                إتمام البيع وإصدار الفاتورة الفورية
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== 2. QUOTATIONS (عروض الأسعار) ==================== */}
      {commercialSection === 'quotes' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                عروض الأسعار والفواتير المبدئية
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                إصدار عروض أسعار رسمية للعملاء وتحويلها إلى فاتورة بيع معتمدة بضغطة واحدة
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  const res = await shareProfessionalDocument({
                    title: 'أرشيف عروض أسعار العملاء',
                    subtitle: `إجمالي العروض المسجلة: ${quotes.length}`,
                    storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                    storePhone: storeSettings.phone,
                    storeAddress: storeSettings.address,
                    summaryRows: [
                      { label: 'إجمالي عروض الأسعار', value: String(quotes.length) },
                      {
                        label: 'المحولة إلى فواتير',
                        value: String(quotes.filter((q) => q.status === 'converted').length),
                      },
                    ],
                    tableHeaders: ['رقم العرض', 'العميل', 'التاريخ', 'صالح حتى', 'الإجمالي', 'الحالة'],
                    tableRows: quotes.map((qt) => [
                      qt.quoteNumber,
                      qt.customerName,
                      qt.date,
                      qt.validUntil,
                      `${qt.totalAmount.toLocaleString('en-US')} ${qt.currencySymbol}`,
                      qt.status === 'converted' ? `محول (${qt.convertedInvoiceNumber || ''})` : qt.status === 'approved' ? 'معتمد' : 'مسودة',
                    ]),
                    fileName: 'customer-quotes-archive',
                  });
                  setQuoteNotice(res.message);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-xl cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>مشاركة الأرشيف (PDF)</span>
              </button>
              <button
                type="button"
                onClick={() => setShowNewQuoteForm((v) => !v)}
                className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{showNewQuoteForm ? 'إلغاء' : 'إنشاء عرض سعر جديد'}</span>
              </button>
            </div>
          </div>

          {quoteNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between">
              <span>{quoteNotice}</span>
              <button type="button" onClick={() => setQuoteNotice(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {showNewQuoteForm && (
            <form
              onSubmit={handleSaveNewQuote}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-500 mb-1">اسم العميل</label>
                  <select
                    value={quoteCustomer}
                    onChange={(e) => setQuoteCustomer(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="عميل نقدي مباشر">عميل نقدي مباشر</option>
                    {accounts
                      .filter((a) => a.type === 'customer')
                      .map((c) => (
                        <option key={c.id} value={c.name}>
                          {c.name}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">صلاحية العرض (بالأيام)</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={quoteValidDays}
                    onChange={(e) => setQuoteValidDays(Number(e.target.value) || 7)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">الخصم المقترح</label>
                  <input
                    type="number"
                    min={0}
                    value={quoteDiscount}
                    onChange={(e) => setQuoteDiscount(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2">
                <div className="flex-1 min-w-[200px]">
                  <label className="block text-slate-500 mb-1">إضافة صنف للعرض</label>
                  <select
                    value={quoteProductToAdd}
                    onChange={(e) => setQuoteProductToAdd(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="">-- اختر صنفاً --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ({p.salePrice.toLocaleString()})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="w-24">
                  <label className="block text-slate-500 mb-1">الكمية</label>
                  <input
                    type="number"
                    min={1}
                    value={quoteQtyToAdd}
                    onChange={(e) => setQuoteQtyToAdd(Number(e.target.value) || 1)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddItemToQuoteDraft}
                  className="px-4 py-2 bg-slate-900 dark:bg-slate-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  إضافة +
                </button>
              </div>

              {quoteDraftItems.length > 0 && (
                <div className="rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden bg-white dark:bg-slate-900">
                  <table className="w-full text-right">
                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-500">
                      <tr>
                        <th className="p-2">الصنف</th>
                        <th className="p-2">الكمية</th>
                        <th className="p-2">السعر</th>
                        <th className="p-2">الإجمالي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {quoteDraftItems.map((it, idx) => (
                        <tr key={`${it.productId}-${idx}`}>
                          <td className="p-2 font-medium">{it.productName}</td>
                          <td className="p-2 tabular-nums">{it.quantity}</td>
                          <td className="p-2 tabular-nums">{it.unitPrice.toLocaleString()}</td>
                          <td className="p-2 tabular-nums font-bold">{it.subtotal.toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <input
                  type="text"
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  placeholder="ملاحظات وشروط التوريد..."
                  className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <button
                  type="submit"
                  disabled={quoteDraftItems.length === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-bold rounded-xl cursor-pointer"
                >
                  حفظ عرض السعر
                </button>
              </div>
            </form>
          )}

          {/* Quotes Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">رقم العرض</th>
                  <th className="p-3">العميل</th>
                  <th className="p-3">تاريخ الإصدار / الانتهاء</th>
                  <th className="p-3">الأصناف</th>
                  <th className="p-3">الإجمالي</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3">إجراءات تجارية</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {quotes.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400">
                      لا توجد عروض أسعار صادرة للعملاء بعد. اضغط على «إنشاء عرض سعر جديد» للبدء.
                    </td>
                  </tr>
                ) : null}
                {quotes.map((qt) => {
                  const statusMap: Record<string, { text: string; cls: string }> = {
                    draft: { text: 'مسودة', cls: 'text-slate-600 dark:text-slate-300' },
                    approved: { text: 'معتمد للتنفيذ', cls: 'text-emerald-600 dark:text-emerald-400' },
                    converted: {
                      text: `محول (${qt.convertedInvoiceNumber || 'فاتورة'})`,
                      cls: 'text-sky-600 dark:text-sky-400',
                    },
                    expired: { text: 'منتهي', cls: 'text-rose-600 dark:text-rose-400' },
                  };
                  const st = statusMap[qt.status];
                  const waText = encodeURIComponent(
                    `عرض سعر رقم ${qt.quoteNumber}\nالعميل: ${qt.customerName}\nالإجمالي: ${qt.totalAmount.toLocaleString()} ${qt.currencySymbol}\nصالح حتى: ${qt.validUntil}\n${qt.notes || ''}`
                  );

                  return (
                    <tr key={qt.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">
                        {qt.quoteNumber}
                      </td>
                      <td className="p-3 font-medium text-slate-800 dark:text-slate-200">
                        {qt.customerName}
                      </td>
                      <td className="p-3 tabular-nums text-slate-500">
                        <span>{qt.date}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>حتى {qt.validUntil}</span>
                      </td>
                      <td className="p-3 tabular-nums text-slate-600 dark:text-slate-300">
                        {qt.items.length} أصناف
                      </td>
                      <td className="p-3 font-bold tabular-nums text-slate-900 dark:text-white">
                        {qt.totalAmount.toLocaleString()} {qt.currencySymbol}
                      </td>
                      <td className={`p-3 font-bold ${st.cls}`}>{st.text}</td>
                      <td className="p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          {qt.status !== 'converted' && (
                            <button
                              type="button"
                              onClick={() => {
                                const inv = convertQuoteToInvoice(qt.id);
                                if (inv) {
                                  setQuoteNotice(
                                    `تم تحويل عرض السعر ${qt.quoteNumber} إلى فاتورة بيع معتمدة ${inv.invoiceNumber}.`
                                  );
                                  openModal('invoicePreview', inv);
                                }
                              }}
                              className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                            >
                              <ArrowRightLeft className="w-3 h-3" />
                              <span>تحويل لفاتورة</span>
                            </button>
                          )}
                          {qt.status === 'draft' && (
                            <button
                              type="button"
                              onClick={() => updateQuoteStatus(qt.id, 'approved')}
                              className="px-2.5 py-1 border border-slate-200 dark:border-slate-700 rounded-lg font-medium hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              اعتماد
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={async () => {
                              const res = await shareProfessionalDocument({
                                title: `عرض سعر رقم ${qt.quoteNumber}`,
                                subtitle: `العميل: ${qt.customerName} · صالح حتى: ${qt.validUntil}`,
                                storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                                storePhone: storeSettings.phone,
                                storeAddress: storeSettings.address,
                                dateLabel: qt.date,
                                summaryRows: [
                                  { label: 'الإجمالي الفرعي', value: `${qt.subtotal.toLocaleString('en-US')} ${qt.currencySymbol}` },
                                  { label: 'الخصم', value: `${qt.discountAmount.toLocaleString('en-US')} ${qt.currencySymbol}` },
                                  { label: 'الإجمالي النهائي', value: `${qt.totalAmount.toLocaleString('en-US')} ${qt.currencySymbol}` },
                                ],
                                tableHeaders: ['الصنف', 'الوحدة', 'الكمية', 'السعر', 'الإجمالي'],
                                tableRows: qt.items.map((it) => [
                                  it.productName,
                                  it.unit || '-',
                                  String(it.quantity),
                                  `${it.unitPrice.toLocaleString('en-US')} ${qt.currencySymbol}`,
                                  `${it.subtotal.toLocaleString('en-US')} ${qt.currencySymbol}`,
                                ]),
                                footerNote: qt.notes || 'عرض سعر صادر من نظام تاجر سوفت ERP',
                                fileName: `quote-${qt.quoteNumber}`,
                              });
                              setQuoteNotice(res.message);
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 rounded-lg font-medium hover:bg-indigo-50 dark:hover:bg-indigo-950/30 cursor-pointer"
                          >
                            <Share2 className="w-3 h-3" />
                            <span>مشاركة PDF</span>
                          </button>
                          <a
                            href={buildWhatsappShareHref(
                              {
                                title: `عرض سعر ${qt.quoteNumber}`,
                                subtitle: `العميل: ${qt.customerName}`,
                                storeName: storeSettings.storeName || 'تاجر سوفت ERP',
                                dateLabel: qt.date,
                                summaryRows: [
                                  { label: 'الإجمالي', value: `${qt.totalAmount.toLocaleString('en-US')} ${qt.currencySymbol}` },
                                  { label: 'صالح حتى', value: qt.validUntil },
                                ],
                                footerNote: qt.notes,
                              },
                              qt.customerPhone
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 px-2.5 py-1 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 rounded-lg font-medium hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                          >
                            <MessageCircle className="w-3 h-3" />
                            <span>واتساب</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 3. INSTALLMENTS & DUE DEBTS ==================== */}
      {commercialSection === 'installments' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                جدولة الأقساط والديون ومواعيد التحصيل
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                متابعة الدفعات الآجلة المستحقة من العملاء أو للموردين وإصدار سند القبض/الصرف مباشرة
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewInstForm((v) => !v)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showNewInstForm ? 'إغلاق' : 'جدولة قسط جديد'}</span>
            </button>
          </div>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 block">أقساط مستحقة لنا (عملاء)</span>
              <span className="text-base font-bold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1 block">
                {instSummary.rec.toLocaleString()} ر.س
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 block">دفعات مستحقة علينا (موردون)</span>
              <span className="text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums mt-1 block">
                {instSummary.pay.toLocaleString()} ر.س
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
              <span className="text-slate-500 block">أقساط متأخرة عن الموعد</span>
              <span className="text-base font-bold text-rose-600 dark:text-rose-400 tabular-nums mt-1 block">
                {instSummary.overdueCount} أقساط
              </span>
            </div>
          </div>

          {showNewInstForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!instParty.trim() || instAmount <= 0) return;
                addInstallment({
                  partyName: instParty,
                  direction: instDirection,
                  dueDate: instDueDate,
                  amount: instAmount,
                  currencySymbol: 'ر.س',
                  status: 'pending',
                  notes: instNotes || undefined,
                });
                setInstNotes('');
                setShowNewInstForm(false);
              }}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs items-end"
            >
              <div>
                <label className="block text-slate-500 mb-1">العميل / المورد</label>
                <select
                  value={instParty}
                  onChange={(e) => setInstParty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="">-- اختر عميلاً أو مورداً --</option>
                  {accounts
                    .filter((a) => a.type === 'customer' || a.type === 'supplier')
                    .map((a) => (
                      <option key={a.id} value={a.name}>
                        {a.name}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">النوع</label>
                <select
                  value={instDirection}
                  onChange={(e) => setInstDirection(e.target.value as 'receivable' | 'payable')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="receivable">تحصيل من عميل</option>
                  <option value="payable">سداد لمورد</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-500 mb-1">تاريخ الاستحقاق</label>
                <input
                  type="date"
                  value={instDueDate}
                  onChange={(e) => setInstDueDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">المبلغ</label>
                <input
                  type="number"
                  min={1}
                  value={instAmount}
                  onChange={(e) => setInstAmount(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
              >
                حفظ الموعد
              </button>
            </form>
          )}

          {/* Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'all', label: 'الكل' },
              { id: 'receivable', label: 'مستحقات العملاء' },
              { id: 'payable', label: 'دفعات الموردين' },
              { id: 'overdue', label: 'المتأخرة' },
              { id: 'paid', label: 'المسددة' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setInstFilter(f.id as typeof instFilter)}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                  instFilter === f.id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">المرجع</th>
                  <th className="p-3">الطرف (عميل / مورد)</th>
                  <th className="p-3">الطبيعة</th>
                  <th className="p-3">تاريخ الاستحقاق</th>
                  <th className="p-3">المبلغ</th>
                  <th className="p-3">الحالة</th>
                  <th className="p-3">إجراء السداد</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredInstallments.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400">
                      لا توجد أقساط مجدولة مطابقة للتصفية الحالية.
                    </td>
                  </tr>
                ) : null}
                {filteredInstallments.map((inst) => (
                  <tr key={inst.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-bold">{inst.referenceNumber}</td>
                    <td className="p-3 font-medium">
                      <div>{inst.partyName}</div>
                      {inst.notes && <div className="text-[11px] text-slate-400">{inst.notes}</div>}
                    </td>
                    <td className="p-3">
                      {inst.direction === 'receivable' ? 'تحصيل عميل' : 'سداد مورد'}
                    </td>
                    <td className="p-3 tabular-nums">{inst.dueDate}</td>
                    <td className="p-3 font-bold tabular-nums">
                      {inst.amount.toLocaleString()} {inst.currencySymbol}
                    </td>
                    <td className="p-3 font-bold">
                      {inst.status === 'paid' ? (
                        <span className="text-emerald-600">مسدد ({inst.paidDate})</span>
                      ) : inst.status === 'overdue' ? (
                        <span className="text-rose-600">متأخر السداد</span>
                      ) : (
                        <span className="text-amber-600">بانتظار الاستحقاق</span>
                      )}
                    </td>
                    <td className="p-3">
                      {inst.status !== 'paid' ? (
                        <button
                          type="button"
                          onClick={() => payInstallment(inst.id)}
                          className={`px-3 py-1.5 rounded-lg text-white font-bold cursor-pointer ${
                            inst.direction === 'receivable'
                              ? 'bg-emerald-600 hover:bg-emerald-700'
                              : 'bg-sky-600 hover:bg-sky-700'
                          }`}
                        >
                          {inst.direction === 'receivable' ? 'تحصيل وإصدار سند قبض' : 'سداد وإصدار سند صرف'}
                        </button>
                      ) : (
                        <span className="text-slate-400">مؤرشف بالسندات</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 4. BATCHES, EXPIRY & WARRANTY ==================== */}
      {commercialSection === 'batches' && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                تتبع تواريخ الصلاحية والدفعات والضمان
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                مراقبة أرقام التشغيلات وتواريخ انتهاء الصلاحية ومدة ضمان الأجهزة لتجنب الخسائر
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewBatchForm((v) => !v)}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{showNewBatchForm ? 'إغلاق' : 'تسجيل تشغيلة / ضمان'}</span>
            </button>
          </div>

          {showNewBatchForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const prod = products.find((p) => p.id === batchProductId);
                if (!prod || !batchNumber.trim()) return;
                addProductBatch({
                  productId: prod.id,
                  productName: prod.name,
                  batchNumber: batchNumber.trim(),
                  expiryDate: batchExpiryDate,
                  warrantyMonths: batchWarrantyMonths,
                  quantity: batchQty,
                  notes: batchNotes || undefined,
                });
                setBatchNumber('');
                setBatchNotes('');
                setShowNewBatchForm(false);
              }}
              className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end"
            >
              <div className="lg:col-span-2">
                <label className="block text-slate-500 mb-1">الصنف</label>
                <select
                  value={batchProductId}
                  onChange={(e) => setBatchProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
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
                <label className="block text-slate-500 mb-1">رقم التشغيلة / السيريال</label>
                <input
                  type="text"
                  required
                  value={batchNumber}
                  onChange={(e) => setBatchNumber(e.target.value)}
                  placeholder="LOT-2026-01"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">تاريخ الانتهاء</label>
                <input
                  type="date"
                  value={batchExpiryDate}
                  onChange={(e) => setBatchExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block text-slate-500 mb-1">الضمان (شهر)</label>
                <input
                  type="number"
                  min={0}
                  value={batchWarrantyMonths}
                  onChange={(e) => setBatchWarrantyMonths(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
              >
                حفظ السجل
              </button>
            </form>
          )}

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {[
              { id: 'all', label: 'كل الدفعات' },
              { id: 'expiring', label: 'قريبة الانتهاء (خلال 45 يوماً)' },
              { id: 'warranty', label: 'الأصناف المشمولة بضمان' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBatchFilter(f.id as typeof batchFilter)}
                className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                  batchFilter === f.id
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">الصنف</th>
                  <th className="p-3">رقم التشغيلة / السيريال</th>
                  <th className="p-3">الكمية</th>
                  <th className="p-3">تاريخ الانتهاء</th>
                  <th className="p-3">الضمان</th>
                  <th className="p-3">تنبيه الصلاحية</th>
                  <th className="p-3">حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBatches.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-slate-400">
                      لا توجد دفعات صلاحية أو سجلات ضمان مسجلة حالياً.
                    </td>
                  </tr>
                ) : null}
                {filteredBatches.map((bat) => {
                  const days = getDaysUntilExpiry(bat.expiryDate);
                  return (
                    <tr key={bat.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-slate-900 dark:text-white">
                        <div>{bat.productName}</div>
                        {bat.notes && <div className="text-[11px] font-normal text-slate-400">{bat.notes}</div>}
                      </td>
                      <td className="p-3 font-mono">{bat.batchNumber}</td>
                      <td className="p-3 tabular-nums font-bold">{bat.quantity}</td>
                      <td className="p-3 tabular-nums">{bat.expiryDate}</td>
                      <td className="p-3 tabular-nums">
                        {bat.warrantyMonths > 0 ? `${bat.warrantyMonths} شهر` : 'بدون ضمان'}
                      </td>
                      <td className="p-3 font-bold tabular-nums">
                        {days < 0 ? (
                          <span className="text-rose-600">منتهي الصلاحية</span>
                        ) : days <= 30 ? (
                          <span className="text-amber-600">ينتهي خلال {days} يوم — تصفية عاجلة</span>
                        ) : (
                          <span className="text-emerald-600">ساري ({days} يوم)</span>
                        )}
                      </td>
                      <td className="p-3">
                        <button
                          type="button"
                          onClick={() => removeProductBatch(bat.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                          title="إزالة السجل"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== 5. PROMO COUPONS & LOYALTY ==================== */}
      {commercialSection === 'coupons' && (
        <div className="space-y-5">
          {/* Coupons Manager */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  أكواد الخصم والعروض الترويجية
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  تُستخدم مباشرة في شاشة الكاشير POS لتطبيق خصومات تلقائية للعملاء
                </p>
              </div>
              {currentRolePermissions.isAdmin ? (
                <button
                  type="button"
                  onClick={() => setShowNewCouponForm((v) => !v)}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{showNewCouponForm ? 'إغلاق' : 'إضافة كود خصم جديد'}</span>
                </button>
              ) : (
                <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">
                  <Lock className="w-3.5 h-3.5" />
                  <span>إنشاء الأكواد الترويجية مخصص للمدير فقط (#3)</span>
                </span>
              )}
            </div>

            {showNewCouponForm && currentRolePermissions.isAdmin && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newCouponCode.trim() || !newCouponTitle.trim()) return;
                  addCoupon({
                    code: newCouponCode,
                    title: newCouponTitle,
                    discountType: newCouponType,
                    discountValue: newCouponValue,
                    minInvoiceAmount: newCouponMin,
                    expiryDate: newCouponExpiry,
                    isActive: true,
                  });
                  setNewCouponCode('');
                  setNewCouponTitle('');
                  setShowNewCouponForm(false);
                }}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 text-xs items-end"
              >
                <div>
                  <label className="block text-slate-500 mb-1">الكود (إنجليزي)</label>
                  <input
                    type="text"
                    required
                    value={newCouponCode}
                    onChange={(e) => setNewCouponCode(e.target.value)}
                    placeholder="SAVE20"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono uppercase"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="block text-slate-500 mb-1">وصف العرض</label>
                  <input
                    type="text"
                    required
                    value={newCouponTitle}
                    onChange={(e) => setNewCouponTitle(e.target.value)}
                    placeholder="عرض نهاية الأسبوع 20%"
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">النوع والقيمة</label>
                  <div className="flex gap-1">
                    <select
                      value={newCouponType}
                      onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'fixed')}
                      className="px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="percent">%</option>
                      <option value="fixed">ثابت</option>
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={newCouponValue}
                      onChange={(e) => setNewCouponValue(Number(e.target.value) || 0)}
                      className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-500 mb-1">الحد الأدنى للفاتورة</label>
                  <input
                    type="number"
                    min={0}
                    value={newCouponMin}
                    onChange={(e) => setNewCouponMin(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg cursor-pointer"
                >
                  تفعيل الكود
                </button>
              </form>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {coupons.length === 0 ? (
                <div className="md:col-span-3 p-6 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-slate-400">
                  لا توجد أكواد خصم مفعلة حالياً. اضغط «إضافة كود خصم جديد» لإنشاء عرض ترويجي.
                </div>
              ) : null}
              {coupons.map((cp) => (
                <div
                  key={cp.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                        {cp.code}
                      </span>
                      <span
                        className={`font-bold ${
                          cp.isActive ? 'text-emerald-600' : 'text-slate-400'
                        }`}
                      >
                        {cp.isActive ? 'فعّال' : 'متوقف'}
                      </span>
                    </div>
                    <p className="font-medium text-slate-700 dark:text-slate-300 mt-1">
                      {cp.title}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-1 tabular-nums">
                      الخصم: {cp.discountValue}
                      {cp.discountType === 'percent' ? '%' : ' ر.س'} · الحد الأدنى:{' '}
                      {cp.minInvoiceAmount.toLocaleString()} · استخدم {cp.usageCount} مرة
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-slate-700">
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      ينتهي: {cp.expiryDate}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleCouponStatus(cp.id)}
                      className="text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-600 cursor-pointer"
                    >
                      {cp.isActive ? 'إيقاف مؤقت' : 'إعادة تفعيل'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Customer Loyalty Leaderboard */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-500" />
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  نقاط ولاء العملاء ومستويات التميّز
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  تُحتسب تلقائياً من إجمالي مشتريات كل عميل (نقطة واحدة لكل 100 ر.س)
                </p>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800/70 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="p-3">اسم العميل</th>
                    <th className="p-3">عدد الفواتير</th>
                    <th className="p-3">إجمالي المبيعات</th>
                    <th className="p-3">نقاط الولاء</th>
                    <th className="p-3">المستوى التجاري</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loyaltyCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-slate-400">
                        ستظهر قائمة تصنيف ولاء العملاء تلقائياً بمجرد إضافة العملاء وتسجيل المبيعات.
                      </td>
                    </tr>
                  ) : null}
                  {loyaltyCustomers.map((cust) => (
                    <tr key={cust.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{cust.name}</td>
                      <td className="p-3 tabular-nums">{cust.invoiceCount}</td>
                      <td className="p-3 font-bold tabular-nums">{formatCurrency(cust.totalSpent)}</td>
                      <td className="p-3 font-bold text-emerald-600 tabular-nums">
                        {cust.points.toLocaleString()} نقطة
                      </td>
                      <td className="p-3 font-bold text-amber-600 dark:text-amber-400">
                        عميل {cust.tier}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Barcode Scanner Modal for POS */}
      <BarcodeScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScan={(code) => {
          const matched = products.find(
            (p) => p.barcode === code.trim() || p.name.toLowerCase().includes(code.trim().toLowerCase())
          );
          if (matched) {
            if (matched.isActive === false) {
              setPosNotice(`تم إيقاف بيع "${matched.name}" مؤقتاً من إدارة المخازن.`);
            } else {
              addToCart(matched);
              setPosNotice(`تمت إضافة (${matched.name}) للسلة عبر الباركود.`);
            }
          } else {
            setPosSearch(code);
          }
          setIsScannerOpen(false);
        }}
      />
    </div>
  );
};
