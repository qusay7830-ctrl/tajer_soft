import React, { useState } from 'react';
import {
  Package,
  Plus,
  ArrowRightLeft,
  Warehouse as WarehouseIcon,
  Search,
  AlertCircle,
  Tag,
  CheckCircle2,
  ChevronRight,
  Printer,
  Eye,
  CalendarClock,
  QrCode,
  TrendingUp,
  Ban,
  Power,
  Lock,
  Unlock,
  ShieldCheck,
  Pencil,
  Trash2,
  Building2,
  Activity,
  SlidersHorizontal,
  GitMerge,
  X,
  Flame,
  Cpu,
  MapPin,
  Clock,
  Check,
  AlertTriangle,
  Layers,
  Bell,
  RefreshCw,
  CheckCheck,
  ClipboardCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Warehouse, ProductItem, ProductSerialRecord, WarehouseAlertCategory } from '../../types';
import { InventoryPrintModal, InventoryPrintMode } from '../modals/InventoryPrintModal';
import { NewWarehouseModal } from '../modals/NewWarehouseModal';
import { StockAdjustmentScreen } from './StockAdjustmentScreen';
import { DocumentViewButton } from '../DocumentViewButton';
import { PdfSharePayload } from '../../utils/pdfShare';
import { OnyxProductsView } from './OnyxProductsView';
import { OnyxSalePricesView } from './OnyxSalePricesView';
import { ArrowRight } from 'lucide-react';

export const WarehouseView: React.FC = () => {
  const {
    warehouses,
    addWarehouse,
    updateWarehouse,
    deleteWarehouse,
    products,
    deleteProduct,
    transfers,
    invoices,
    selectedWarehouseId,
    setSelectedWarehouseId,
    openModal,
    formatCurrency,
    setActiveTab,
    toggleProductActive,
    urgentStockAdjustment,
    mergeProducts,
    openCommercialSection,
    storeSettings,
    updateStoreSettings,
    writeOffDamagedStock,
    serialRecords,
    addProductSerials,
    updateSerialStatus,
    deleteProductSerial,
    approveWarehouseTransfer,
    rejectWarehouseTransfer,
    warehouseAlerts,
    lastWarehouseScanAt,
    toggleWarehouseAlertRead,
    dismissWarehouseAlert,
    clearHandledWarehouseAlerts,
    clearAllWarehouseAlerts,
    rescanWarehouseAlerts,
    warehouseInitialSubTab,
    setWarehouseInitialSubTab,
    applyStockAuditAdjustments,
    updateProduct,
    stockAdjustmentVouchers,
  } = useApp();

  const [activeTabSub, setActiveTabSub] = useState<'inventory' | 'transfers' | 'alerts' | 'audit' | 'price_lists' | 'adjustments'>('inventory');
  const [priceDrafts, setPriceDrafts] = useState<
    Record<string, { salePrice?: string; halfWholesalePrice?: string; wholesalePrice?: string }>
  >({});
  const [priceSavedNotice, setPriceSavedNotice] = useState<string | null>(null);

  // الجرد الفعلي والمطابقة
  const [auditCounts, setAuditCounts] = useState<Record<string, string>>({});
  const [auditReason, setAuditReason] = useState('جرد فعلي ومطابقة المخزون');
  const [auditFeedback, setAuditFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  React.useEffect(() => {
    if (warehouseInitialSubTab) {
      setActiveTabSub(warehouseInitialSubTab);
      setWarehouseInitialSubTab(null);
    }
  }, [warehouseInitialSubTab, setWarehouseInitialSubTab]);
  const [alertCategoryFilter, setAlertCategoryFilter] = useState<'all' | WarehouseAlertCategory>('all');
  const [alertsFeedback, setAlertsFeedback] = useState<string | null>(null);
  const [confirmClearAllAlerts, setConfirmClearAllAlerts] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [zoneFilter, setZoneFilter] = useState('all'); // #26
  const [abcFilter, setAbcFilter] = useState<'all' | 'A' | 'B' | 'C'>('all'); // #22
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [onlyStopped, setOnlyStopped] = useState(false);
  const [printModalOpen, setPrintModalOpen] = useState(false);
  const [printMode, setPrintMode] = useState<InventoryPrintMode>('inventory');
  const [printWarehouseOverride, setPrintWarehouseOverride] = useState<string | null>(null);

  const [warehouseModalOpen, setWarehouseModalOpen] = useState(false);
  const [editingWarehouse, setEditingWarehouse] = useState<Warehouse | null>(null);
  const [confirmDeleteWarehouseId, setConfirmDeleteWarehouseId] = useState<string | null>(null);
  const [warehouseActionError, setWarehouseActionError] = useState<string | null>(null);
  const [confirmDeleteProductId, setConfirmDeleteProductId] = useState<string | null>(null);

  // Quick Item Movement Modal (#21 & #30)
  const [movementProduct, setMovementProduct] = useState<ProductItem | null>(null);

  // Urgent Stock Adjustment Modal (#25)
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustProductId, setAdjustProductId] = useState('');
  const [adjustType, setAdjustType] = useState<'increase' | 'decrease' | 'set_actual'>('set_actual');
  const [adjustQty, setAdjustQty] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState('');
  const [adjustFeedback, setAdjustFeedback] = useState<string | null>(null);

  // Write-off Damaged / Expired Stock Modal (#23)
  const [writeOffModalOpen, setWriteOffModalOpen] = useState(false);
  const [writeOffProductId, setWriteOffProductId] = useState('');
  const [writeOffQty, setWriteOffQty] = useState<number>(1);
  const [writeOffReason, setWriteOffReason] = useState('');
  const [writeOffError, setWriteOffError] = useState<string | null>(null);

  // Serial / Chassis / IMEI Registry Modal (#24)
  const [serialModalProduct, setSerialModalProduct] = useState<ProductItem | null>(null);
  const [serialBulkInput, setSerialBulkInput] = useState('');
  const [serialFeedback, setSerialFeedback] = useState<string | null>(null);

  // Merge Duplicate Products Modal (#27)
  const [mergeModalOpen, setMergeModalOpen] = useState(false);
  const [mergeSourceId, setMergeSourceId] = useState('');
  const [mergeTargetId, setMergeTargetId] = useState('');
  const [mergeError, setMergeError] = useState<string | null>(null);

  const handleOpenPrint = (mode: InventoryPrintMode, warehouseIdOverride?: string | null) => {
    setPrintMode(mode);
    setPrintWarehouseOverride(
      warehouseIdOverride !== undefined ? warehouseIdOverride : selectedWarehouseId
    );
    setPrintModalOpen(true);
  };

  const getExpiryDays = (expiryDate?: string) => {
    if (!expiryDate) return null;
    return Math.ceil((new Date(expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  };

  const readyGoodsWarehouse = warehouses.find((w) => w.isReadyGoods) || warehouses[0];

  const currentWarehouse = selectedWarehouseId
    ? warehouses.find((w) => w.id === selectedWarehouseId) || warehouses[0]
    : null;

  const expiryAlertDays = storeSettings.expiryAlertDays ?? 30;

  // #22 تصنيف الأصناف ABC تلقائياً حسب الأهمية الإيرادية/المالية (A=80%، B=15%، C=5%)
  const abcTierByProductId = React.useMemo(() => {
    const revMap: Record<string, number> = {};
    invoices
      .filter((inv) => inv.type === 'sale' && !inv.isReturn)
      .forEach((inv) => {
        inv.items.forEach((it) => {
          revMap[it.productId] = (revMap[it.productId] || 0) + (it.subtotal || 0);
        });
      });

    const scored = products.map((p) => {
      const score = (revMap[p.id] || 0) > 0 ? revMap[p.id] : Math.max(0, p.quantity * p.costPrice);
      return { id: p.id, score };
    });
    const totalScore = scored.reduce((s, r) => s + r.score, 0);
    scored.sort((a, b) => b.score - a.score);

    const tierMap: Record<string, 'A' | 'B' | 'C'> = {};
    if (totalScore <= 0) {
      products.forEach((p) => {
        tierMap[p.id] = 'C';
      });
      return tierMap;
    }

    let cumulative = 0;
    scored.forEach((row) => {
      const prevShare = cumulative / totalScore;
      cumulative += row.score;
      if (row.score <= 0) {
        tierMap[row.id] = 'C';
      } else if (prevShare < 0.8) {
        tierMap[row.id] = 'A';
      } else if (prevShare < 0.95) {
        tierMap[row.id] = 'B';
      } else {
        tierMap[row.id] = 'C';
      }
    });
    return tierMap;
  }, [products, invoices]);

  // #28 البضاعة الراكدة (> 180 يوم أو بدون مبيعات) وتكلفة الفرصة البديلة لرأس المال المعطل
  const stagnantSummary = React.useMemo(() => {
    const cutoffMs = Date.now() - 180 * 24 * 60 * 60 * 1000;
    const recentSoldIds = new Set<string>();
    invoices
      .filter((inv) => inv.type === 'sale' && !inv.isReturn)
      .forEach((inv) => {
        const invMs = Date.parse(inv.date);
        if (Number.isNaN(invMs) || invMs >= cutoffMs) {
          inv.items.forEach((it) => recentSoldIds.add(it.productId));
        }
      });

    const scoped = selectedWarehouseId
      ? products.filter((p) => p.warehouseId === selectedWarehouseId)
      : products;
    const stagnantList = scoped.filter(
      (p) => p.quantity > 0 && (p.outboundQty ?? 0) === 0 && !recentSoldIds.has(p.id)
    );
    const tiedCapital = stagnantList.reduce((s, p) => s + p.quantity * p.costPrice, 0);
    return { count: stagnantList.length, tiedCapital };
  }, [products, invoices, selectedWarehouseId]);

  const negativeStockProducts = React.useMemo(
    () => products.filter((p) => p.quantity < 0),
    [products]
  );

  const pendingTransfersCount = React.useMemo(
    () => transfers.filter((t) => t.status === 'pending').length,
    [transfers]
  );

  const scopedWarehouseAlerts = React.useMemo(() => {
    return warehouseAlerts.filter((a) => {
      if (selectedWarehouseId && a.warehouseId && a.warehouseId !== selectedWarehouseId) {
        return false;
      }
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        if (
          !a.title.toLowerCase().includes(q) &&
          !a.detail.toLowerCase().includes(q) &&
          !(a.warehouseName || '').toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [warehouseAlerts, selectedWarehouseId, searchTerm]);

  const filteredWarehouseAlerts = React.useMemo(() => {
    if (alertCategoryFilter === 'all') return scopedWarehouseAlerts;
    return scopedWarehouseAlerts.filter((a) => a.category === alertCategoryFilter);
  }, [scopedWarehouseAlerts, alertCategoryFilter]);

  const handledAlertsCount = React.useMemo(
    () => scopedWarehouseAlerts.filter((a) => a.isRead).length,
    [scopedWarehouseAlerts]
  );

  const criticalAlertsCount = React.useMemo(
    () => scopedWarehouseAlerts.filter((a) => a.severity === 'critical').length,
    [scopedWarehouseAlerts]
  );

  const zones = React.useMemo(
    () =>
      Array.from(
        new Set(
          products
            .map((p) => p.zoneName?.trim())
            .filter((z): z is string => Boolean(z))
        )
      ),
    [products]
  );

  const filteredProducts = products.filter((p) => {
    const matchesWarehouse = !selectedWarehouseId || p.warehouseId === selectedWarehouseId;
    const matchesSearch =
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.barcode.includes(searchTerm) ||
      Boolean(p.additionalBarcodes?.some((b) => b.includes(searchTerm))) ||
      (p.zoneName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.category.includes(searchTerm);
    const matchesCategory = categoryFilter === 'all' || p.category === categoryFilter;
    const matchesZone = zoneFilter === 'all' || (p.zoneName || '').trim() === zoneFilter;
    const matchesAbc = abcFilter === 'all' || (abcTierByProductId[p.id] || 'C') === abcFilter;
    const expDays = getExpiryDays(p.expiryDate);
    const isOverstock = Boolean(p.maxStockQuantity && p.maxStockQuantity > 0 && p.quantity > p.maxStockQuantity);
    const hasAlert =
      p.quantity <= p.minAlertQuantity ||
      isOverstock ||
      (expDays !== null && expDays <= expiryAlertDays);
    const matchesAlert = !onlyAlerts || hasAlert;
    const matchesStopped = !onlyStopped || p.isActive === false;
    return (
      matchesWarehouse &&
      matchesSearch &&
      matchesCategory &&
      matchesZone &&
      matchesAbc &&
      matchesAlert &&
      matchesStopped
    );
  });

  const categories = Array.from(new Set(products.map((p) => p.category)));

  const scopedProductsForValuation = selectedWarehouseId
    ? products.filter((p) => p.warehouseId === selectedWarehouseId)
    : products;
  const totalCostVal = scopedProductsForValuation.reduce((acc, p) => acc + p.quantity * p.costPrice, 0);
  const totalRetailVal = scopedProductsForValuation.reduce((acc, p) => acc + p.quantity * p.salePrice, 0);
  const expectedInventoryProfit = totalRetailVal - totalCostVal;
  const stoppedCount = products.filter((p) => p.isActive === false).length;

  // قيمة مخزون أول المدة التقديرية (#22) = (الرصيد الحالي - صافي حركات الفواتير) × التكلفة
  const openingInventoryVal = React.useMemo(() => {
    const netDeltaByProduct: Record<string, number> = {};
    invoices.forEach((inv) => {
      inv.items.forEach((it) => {
        const baseQ = it.baseQuantity ?? it.quantity * (it.unitFactor || 1);
        const sign = inv.type === 'purchase' ? (inv.isReturn ? -1 : 1) : inv.isReturn ? 1 : -1;
        netDeltaByProduct[it.productId] = (netDeltaByProduct[it.productId] || 0) + sign * baseQ;
      });
    });
    return scopedProductsForValuation.reduce((acc, p) => {
      const openingQty = Math.max(0, p.quantity - (netDeltaByProduct[p.id] || 0));
      return acc + openingQty * p.costPrice;
    }, 0);
  }, [scopedProductsForValuation, invoices]);

  const buildInventoryViewPayload = (): PdfSharePayload => {
    const activeWh = selectedWarehouseId ? warehouses.find((w) => w.id === selectedWarehouseId) : null;
    const scopeName = activeWh ? activeWh.name : 'كافة المخازن والمستودعات';
    return {
      title: 'كشف الأصناف وأرصدة المخزون',
      subtitle: `نطاق المخزون: ${scopeName}${categoryFilter !== 'all' ? ` · التصنيف: ${categoryFilter}` : ''}`,
      storeName: storeSettings.storeName || 'تاجر سوفت',
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
      vatNumber: storeSettings.vatNumber,
      warehouseName: scopeName,
      dateLabel: new Date().toISOString().split('T')[0],
      amountInYER: totalRetailVal,
      summaryRows: [
        { label: 'عدد الأصناف الظاهرة', value: `${filteredProducts.length} صنف` },
        { label: 'إجمالي الكميات', value: filteredProducts.reduce((s, p) => s + p.quantity, 0).toLocaleString('en-US') },
        { label: 'رأس المال بالتكلفة', value: formatCurrency(totalCostVal) },
        { label: 'القيمة البيعية المتوقعة', value: formatCurrency(totalRetailVal) },
        { label: 'الربح التقديري المتوقع', value: formatCurrency(expectedInventoryProfit) },
      ],
      tableHeaders: ['الصنف', 'الباركود', 'المستودع', 'التكلفة', 'الجملة', 'التجزئة', 'الرصيد', 'القيمة البيعية'],
      tableRows: filteredProducts.map((p) => [
        p.name,
        p.barcode || '-',
        warehouses.find((w) => w.id === p.warehouseId)?.name || '-',
        formatCurrency(p.costPrice),
        formatCurrency(p.wholesalePrice ?? p.salePrice),
        formatCurrency(p.salePrice),
        `${p.quantity} ${p.unit}`,
        formatCurrency(p.quantity * p.salePrice),
      ]),
      fileName: 'inventory-items-report',
    };
  };

  const isInventoryView = (activeTabSub as string) === 'inventory';
  if (isInventoryView) {
    return (
      <OnyxProductsView
        onBack={() => setActiveTab('home')}
        onOpenAdvancedWarehouse={() => setActiveTabSub('transfers')}
        onOpenSalePrices={() => setActiveTabSub('price_lists')}
      />
    );
  }

  const isPriceListsView = (activeTabSub as string) === 'price_lists';
  if (isPriceListsView) {
    return (
      <OnyxSalePricesView
        onBack={() => setActiveTabSub('inventory')}
        onOpenAdvancedWarehouse={() => setActiveTabSub('transfers')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="p-2.5 bg-teal-50 dark:bg-slate-800 rounded-xl border border-teal-200 dark:border-teal-800 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveTabSub('inventory')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#00796B] hover:bg-[#00695c] rounded-xl shadow-xs cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى شاشة الأصناف الرئيسية</span>
        </button>
        <span className="text-xs font-bold text-[#00796B] dark:text-teal-400">
          أدوات إدارة المخازن المتقدمة
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('home')}
              className="text-xs text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1"
            >
              <span>الرئيسية</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs text-slate-400">/</span>
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              إدارة المخازن
            </span>
          </div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
            مخزن الإنتاج التام والبضائع الجاهزة
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            متابعة حركة المخزون، الجرد الفعلي، التحويلات بين المستودعات، وتنبيهات النواقص
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => handleOpenPrint('valuation')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-indigo-800 dark:text-indigo-200 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span>جرد المخزون التسعيوي</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenPrint(activeTabSub === 'transfers' ? 'transfers' : 'inventory')}
            className="flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-bold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Printer className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>معاينة وطباعة المخزون</span>
          </button>
          <DocumentViewButton
            getPayload={buildInventoryViewPayload}
            onOpenOfficialPreview={() => handleOpenPrint(activeTabSub === 'transfers' ? 'transfers' : 'inventory')}
            officialPreviewLabel="فتح نافذة طباعة المخزون والجرد"
            variant="modern"
            title="عرض ومعاينة أصناف المخزون وتصدير/فتح PDF بالعملات الثلاث"
          />
          <button
            type="button"
            onClick={() => handleOpenPrint('zeroSales')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="طباعة تقرير الأصناف الراكدة التي لم تُبع (#29)"
          >
            <Clock className="w-4 h-4 text-amber-600" />
            <span>أصناف لم تُبع (راكدة)</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenPrint('countSheet')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="طباعة ورقة جرد فعلي فارغة لأمين المخزن"
          >
            <Eye className="w-4 h-4 text-amber-600" />
            <span>ورقة جرد يدوي</span>
          </button>
          <button
            type="button"
            onClick={() => openCommercialSection('batches')}
            className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="متابعة تواريخ الصلاحية وأرقام الوجبات"
          >
            <CalendarClock className="w-4 h-4 text-rose-600" />
            <span>الصلاحية والوجبات</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('stockTransfer')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-slate-800 dark:text-white bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowRightLeft className="w-4 h-4 text-sky-600" />
            <span>تحويل بين المخازن</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const first = filteredProducts.find((p) => p.quantity > 0) || products.find((p) => p.quantity > 0) || products[0];
              setWriteOffProductId(first?.id || '');
              setWriteOffQty(1);
              setWriteOffReason('');
              setWriteOffError(null);
              setWriteOffModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 hover:bg-rose-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
            title="إتلاف أو شطب بضاعة تالفة أو منتهية الصلاحية وترحيل قيد توالف (#23)"
          >
            <Flame className="w-4 h-4 text-rose-600 dark:text-rose-400" />
            <span>شطب تالف / منتهي</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const first = filteredProducts[0] || products[0];
              setAdjustProductId(first?.id || '');
              setAdjustQty(first?.quantity || 0);
              setAdjustType('set_actual');
              setAdjustReason('');
              setAdjustModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-violet-800 dark:text-violet-200 bg-violet-50 dark:bg-violet-950/60 border border-violet-300 dark:border-violet-800 hover:bg-violet-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <span>تسوية جرد عاجلة</span>
          </button>
          {products.length >= 2 && (
            <button
              type="button"
              onClick={() => {
                setMergeSourceId(products[1]?.id || '');
                setMergeTargetId(products[0]?.id || '');
                setMergeError(null);
                setMergeModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 border border-slate-300 dark:border-slate-600 hover:bg-slate-100 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap shrink-0"
              title="دمج صنفين مكررين في صنف واحد مع نقل الأرصدة والفواتير"
            >
              <GitMerge className="w-4 h-4 text-teal-600" />
              <span>دمج المكرر</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setEditingWarehouse(null);
              setWarehouseModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Building2 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span>إضافة مخزن (+)</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('newProduct')}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة صنف جديد (+)</span>
          </button>
        </div>
      </div>

      {adjustFeedback && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{adjustFeedback}</span>
          <button type="button" onClick={() => setAdjustFeedback(null)} className="underline cursor-pointer">إغلاق</button>
        </div>
      )}

      {warehouseActionError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center justify-between gap-2"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{warehouseActionError}</span>
          </div>
          <button
            type="button"
            onClick={() => setWarehouseActionError(null)}
            className="text-[11px] underline cursor-pointer"
          >
            إخفاء
          </button>
        </div>
      )}

      {/* Warehouse Selector Cards */}
      {warehouses.length === 0 ? (
        <div className="p-6 rounded-2xl border-2 border-dashed border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 text-center space-y-2">
          <WarehouseIcon className="w-9 h-9 text-amber-600 mx-auto" />
          <div className="text-sm font-bold text-slate-900 dark:text-white">
            لا توجد مخازن مسجلة في النظام بعد
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            ابدأ بإنشاء أول مخزن أو مستودع لمحلك لتتمكن من تسجيل الأصناف واستقبال المشتريات والمبيعات.
          </p>
          <button
            type="button"
            onClick={() => {
              setEditingWarehouse(null);
              setWarehouseModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة أول مخزن الآن</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {warehouses.map((wh) => {
            const isSelected = selectedWarehouseId === wh.id;
            const whProducts = products.filter((p) => p.warehouseId === wh.id);
            const whVal = whProducts.reduce((acc, p) => acc + p.quantity * p.costPrice, 0);
            const isConfirmingDelete = confirmDeleteWarehouseId === wh.id;

            return (
              <div
                key={wh.id}
                onClick={() => setSelectedWarehouseId(isSelected ? null : wh.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'border-emerald-600 bg-emerald-50/40 dark:bg-emerald-950/30 ring-2 ring-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                    <WarehouseIcon className="w-4 h-4" />
                  </div>
                  <div className="flex items-center gap-1">
                    {wh.isReadyGoods && (
                      <span className="text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-950 dark:text-amber-300 px-2 py-0.5 rounded-full">
                        مخزن الإنتاج التام
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenPrint('inventory', wh.id);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-300 hover:bg-emerald-100/70 dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
                      title={`معاينة وطباعة جرد ${wh.name}`}
                      aria-label={`طباعة ${wh.name}`}
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingWarehouse(wh);
                        setWarehouseModalOpen(true);
                      }}
                      className="p-1.5 rounded-lg text-slate-500 hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-300 hover:bg-sky-100/70 dark:hover:bg-sky-950/60 transition-colors cursor-pointer"
                      title={`تعديل ${wh.name}`}
                      aria-label={`تعديل ${wh.name}`}
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    {isConfirmingDelete ? (
                      <div
                        className="flex items-center gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            const res = deleteWarehouse(wh.id);
                            if (!res.ok) {
                              setWarehouseActionError(res.message);
                            } else {
                              setWarehouseActionError(null);
                              if (selectedWarehouseId === wh.id) {
                                setSelectedWarehouseId(null);
                              }
                            }
                            setConfirmDeleteWarehouseId(null);
                          }}
                          className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteWarehouseId(null)}
                          className="px-1.5 py-0.5 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setWarehouseActionError(null);
                          setConfirmDeleteWarehouseId(wh.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                        title={`حذف ${wh.name}`}
                        aria-label={`حذف ${wh.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {wh.name}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {wh.location || 'مستودع مسجل'}
                </p>

                <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-700 flex items-center justify-between text-xs">
                  <span className="text-slate-400">{whProducts.length} صنف مسجل</span>
                  <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100">
                    {formatCurrency(whVal)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inventory Valuation Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              رأس المال الحالي (بالتكلفة)
            </span>
            <span className="text-base font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
              {formatCurrency(totalCostVal)}
            </span>
          </div>
          <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/50 px-2.5 py-1 rounded-lg">
            {currentWarehouse ? currentWarehouse.name : 'كل المخازن'}
          </span>
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              مخزون أول المدة التقديري
            </span>
            <span className="text-base font-black font-mono tabular-nums text-slate-800 dark:text-slate-200 mt-1 block">
              {formatCurrency(openingInventoryVal)}
            </span>
          </div>
          <Package className="w-5 h-5 text-slate-400 shrink-0" />
        </div>

        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 block">
              القيمة البيعية المتوقعة للمخزون
            </span>
            <span className="text-base font-black font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1 block">
              {formatCurrency(totalRetailVal)}
            </span>
          </div>
          <TrendingUp className="w-5 h-5 text-emerald-600 shrink-0" />
        </div>

        <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-900/70 bg-indigo-50/40 dark:bg-indigo-950/20 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] font-semibold text-indigo-700 dark:text-indigo-300 block">
              الربح التقديري المتوقع عند التصريف
            </span>
            <span className="text-base font-black font-mono tabular-nums text-indigo-700 dark:text-indigo-300 mt-1 block">
              {expectedInventoryProfit >= 0 ? '+' : ''}
              {formatCurrency(expectedInventoryProfit)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleOpenPrint('valuation')}
            className="px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer shrink-0"
          >
            تقرير التسعير
          </button>
        </div>
      </div>

      {/* Negative Stock Protection Banner (حماية المخزن بالسالب) */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              !storeSettings.allowNegativeStock
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300'
            }`}
          >
            {!storeSettings.allowNegativeStock ? (
              <ShieldCheck className="w-5 h-5" />
            ) : (
              <Unlock className="w-5 h-5" />
            )}
          </div>
          <div>
            <div className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white flex items-center gap-2">
              <span>حماية المخزن بالسالب (منع البيع عند نفاد الكمية)</span>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                  !storeSettings.allowNegativeStock
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                }`}
              >
                {!storeSettings.allowNegativeStock ? 'مفعل (محمي)' : 'مرن (يسمح بالسالب مع التنبيه)'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              عند تفعيل الحماية، يمنع النظام الكاشير من إضافة أو اعتماد أي صنف كميته (0) أو أقل من الكمية المطلوبة في فواتير المبيعات.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() =>
            updateStoreSettings({ allowNegativeStock: !storeSettings.allowNegativeStock })
          }
          className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer shrink-0 ${
            !storeSettings.allowNegativeStock
              ? 'bg-slate-900 dark:bg-slate-700 text-white hover:bg-slate-800'
              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
          }`}
        >
          <Lock className="w-3.5 h-3.5" />
          <span>
            {!storeSettings.allowNegativeStock
              ? 'إلغاء المنع (السماح بالبيع مع التحذير)'
              : 'تفعيل المنع التام عند نفاد الكمية'}
          </span>
        </button>
      </div>

      {/* #25 تنبيه الانحراف المخزني المفاجئ (أرصدة سالبة) */}
      {negativeStockProducts.length > 0 && (
        <div
          role="alert"
          className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 text-xs"
        >
          <div className="flex items-center gap-2.5 text-rose-800 dark:text-rose-200 font-bold">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>
              جرس انحراف المخزون المفاجئ: يوجد ({negativeStockProducts.length}) صنف برصيد سالب حالياً — يرجى عمل تسوية جردية عاجلة أو مراجعة فواتير الشراء.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTabSub('alerts')}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-rose-300 dark:border-rose-700 text-rose-700 dark:text-rose-200 font-bold cursor-pointer whitespace-nowrap shrink-0 hover:bg-rose-100/70"
            >
              فتح تبويب التنبيهات ({scopedWarehouseAlerts.length})
            </button>
            <button
              type="button"
              onClick={() => {
                const firstNeg = negativeStockProducts[0];
                setAdjustProductId(firstNeg.id);
                setAdjustQty(0);
                setAdjustType('set_actual');
                setAdjustReason('تصحيح انحراف رصيد سالب');
                setAdjustModalOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              تسوية فورية الآن
            </button>
          </div>
        </div>
      )}

      {/* #28 تكلفة الفرصة البديلة للبضاعة الراكدة (>180 يوم أو بدون حركة بيع) */}
      {stagnantSummary.count > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5 text-amber-900 dark:text-amber-200 font-bold">
            <Clock className="w-5 h-5 text-amber-600 shrink-0" />
            <span>
              مؤشر البضاعة الراكدة (+180 يوم / بدون مبيعات): يوجد ({stagnantSummary.count}) صنف معطّل برأس مال مجمد قيمته{' '}
              <span className="font-mono font-black underline tabular-nums">
                {formatCurrency(stagnantSummary.tiedCapital)}
              </span>
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleOpenPrint('zeroSales')}
            className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            عرض تقرير الأصناف الراكدة
          </button>
        </div>
      )}

      {/* Warehouse View Tabs & Filter */}
      <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
        
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-700/60 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTabSub('inventory')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabSub === 'inventory'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            جرد وأرصدة البضائع ({filteredProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTabSub('transfers')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabSub === 'transfers'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <span>سجل التحويلات بين المخازن ({transfers.length})</span>
            {pendingTransfersCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-black tabular-nums">
                {pendingTransfersCount} معلق
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTabSub('alerts')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabSub === 'alerts'
                ? 'bg-white dark:bg-slate-800 text-rose-700 dark:text-rose-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Bell className={`w-3.5 h-3.5 ${scopedWarehouseAlerts.length > 0 ? 'text-rose-600 dark:text-rose-400' : ''}`} />
            <span>تنبيهات المخزون</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black tabular-nums ${
                scopedWarehouseAlerts.length > 0
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-200 dark:bg-slate-600 text-slate-700 dark:text-slate-200'
              }`}
            >
              {scopedWarehouseAlerts.length}
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAuditFeedback(null);
              setActiveTabSub('audit');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabSub === 'audit'
                ? 'bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>الجرد الفعلي والمطابقة</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setPriceSavedNotice(null);
              setActiveTabSub('price_lists');
            }}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabSub === 'price_lists'
                ? 'bg-white dark:bg-slate-800 text-teal-700 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>قوائم الأسعار (تجزئة/جملة)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTabSub('adjustments')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabSub === 'adjustments'
                ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>التسويات والهالك ({stockAdjustmentVouchers.length})</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 flex-1 max-w-3xl">
          {activeTabSub === 'inventory' && (
            <>
              {/* #22 فلتر تصنيف ABC */}
              <div className="inline-flex items-center gap-0.5 p-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-[11px] font-bold">
                {(['all', 'A', 'B', 'C'] as const).map((tier) => (
                  <button
                    key={tier}
                    type="button"
                    onClick={() => setAbcFilter(tier)}
                    className={`px-2 py-1 rounded-lg cursor-pointer transition-colors ${
                      abcFilter === tier
                        ? tier === 'A'
                          ? 'bg-emerald-600 text-white'
                          : tier === 'B'
                          ? 'bg-sky-600 text-white'
                          : tier === 'C'
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                    title="تصنيف ABC حسب الأهمية المالية"
                  >
                    {tier === 'all' ? 'الكل ABC' : `فئة ${tier}`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOnlyAlerts((v) => !v)}
                className={`text-xs px-2.5 py-2 rounded-xl border font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  onlyAlerts
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-rose-700 dark:text-rose-400 hover:bg-rose-50'
                }`}
              >
                تنبيهات المخزون والصلاحية
              </button>
            </>
          )}

          {(activeTabSub === 'inventory' || activeTabSub === 'alerts') && (
            <select
              value={expiryAlertDays}
              onChange={(e) => updateStoreSettings({ expiryAlertDays: Number(e.target.value) })}
              title="فترة التنبيه المسبق لانتهاء الصلاحية"
              className="text-xs px-2 py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 text-amber-800 dark:text-amber-300 font-semibold"
            >
              <option value={14}>تنبيه صلاحية: 14 يوم</option>
              <option value={30}>تنبيه صلاحية: 30 يوم</option>
              <option value={60}>تنبيه صلاحية: 60 يوم</option>
              <option value={90}>تنبيه صلاحية: 90 يوم</option>
              <option value={180}>تنبيه صلاحية: 180 يوم</option>
            </select>
          )}

          {activeTabSub === 'inventory' && (
            <>
              <button
                type="button"
                onClick={() => setOnlyStopped((v) => !v)}
                className={`text-xs px-2.5 py-2 rounded-xl border font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  onlyStopped
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                }`}
              >
                متوقفة عن البيع ({stoppedCount})
              </button>

              {/* Category Dropdown */}
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="text-xs px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              >
                <option value="all">كافة التصنيفات</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              {/* #26 Zone Dropdown */}
              {zones.length > 0 && (
                <select
                  value={zoneFilter}
                  onChange={(e) => setZoneFilter(e.target.value)}
                  className="text-xs px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200"
                >
                  <option value="all">كافة المناطق ({zones.length})</option>
                  {zones.map((z) => (
                    <option key={z} value={z}>
                      منطقة: {z}
                    </option>
                  ))}
                </select>
              )}
            </>
          )}

          {/* Search Input */}
          {activeTabSub !== 'adjustments' && (
            <div className="relative flex-1 min-w-[160px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  activeTabSub === 'alerts'
                    ? 'بحث في تنبيهات المخزون...'
                    : activeTabSub === 'audit'
                    ? 'بحث عن صنف أو باركود للجرد الفعلي...'
                    : 'بحث عن صنف أو باركود أو منطقة...'
                }
                className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          )}
        </div>

      </div>

      {/* Subtab 1: Inventory Table */}
      {activeTabSub === 'inventory' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right">
              <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-500 border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="p-3.5">الصنف التجاري</th>
                  <th className="p-3.5">الباركود</th>
                  <th className="p-3.5">التصنيف</th>
                  <th className="p-3.5">المستودع</th>
                  <th className="p-3.5">سعر التكلفة</th>
                  <th className="p-3.5">سعر الجملة</th>
                  <th className="p-3.5">سعر التجزئة</th>
                  <th className="p-3.5 text-center text-emerald-600">الوارد (+)</th>
                  <th className="p-3.5 text-center text-rose-600">الصادر (-)</th>
                  <th className="p-3.5">الرصيد الفعلي</th>
                  <th className="p-3.5 text-center">حالة المخزون</th>
                  <th className="p-3.5 text-center">حالة البيع</th>
                  <th className="p-3.5 text-center">الإجراءات والباركود</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {filteredProducts.length === 0 ? (
                  <tr>
                    <td colSpan={13} className="p-10 text-center">
                      <Package className="w-9 h-9 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                      <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                        {products.length === 0
                          ? 'دليل الأصناف والمخزون فارغ حالياً'
                          : 'لا توجد أصناف تطابق شروط البحث الحالية'}
                      </div>
                      <p className="text-xs text-slate-500 mt-1 mb-3">
                        {products.length === 0
                          ? 'أضف أول صنف تجاري لتبدأ باستخدام فواتير المبيعات والمشتريات وحركة المخازن.'
                          : 'جرّب تغيير فلتر البحث أو اختيار مخزن آخر.'}
                      </p>
                      {products.length === 0 && (
                        <button
                          type="button"
                          onClick={() => openModal('newProduct')}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                        >
                          <Plus className="w-4 h-4" />
                          <span>إضافة أول صنف جديد</span>
                        </button>
                      )}
                    </td>
                  </tr>
                ) : (
                  filteredProducts.map((p) => {
                  const wh = warehouses.find((w) => w.id === p.warehouseId);
                  const isNegative = p.quantity < 0;
                  const isZero = p.quantity === 0;
                  const isLow = p.quantity <= p.minAlertQuantity;
                  const isOverstock = Boolean(p.maxStockQuantity && p.maxStockQuantity > 0 && p.quantity > p.maxStockQuantity);
                  const isStopped = p.isActive === false;
                  const expDays = getExpiryDays(p.expiryDate);
                  const isConfirmingProductDelete = confirmDeleteProductId === p.id;
                  const abcTier = abcTierByProductId[p.id] || 'C';
                  const prodSerialsCount = serialRecords.filter((s) => s.productId === p.id && s.status === 'available').length;
                  const costPolicy = p.costMethod || 'AVG';
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-slate-50/60 dark:hover:bg-slate-750 transition-colors ${
                        isStopped ? 'opacity-60 bg-slate-50/80 dark:bg-slate-900/50' : ''
                      }`}
                    >
                      <td className="p-3.5">
                        <div className="flex items-start gap-2.5">
                          <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                            {p.imageUrl ? (
                              <img
                                src={p.imageUrl}
                                alt={p.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <Package className="w-4 h-4 text-slate-400" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                              <span>{p.name}</span>
                              <span
                                className={`text-[10px] font-black px-1.5 py-0.5 rounded ${
                                  abcTier === 'A'
                                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                    : abcTier === 'B'
                                    ? 'bg-sky-100 text-sky-800 dark:bg-sky-950/70 dark:text-sky-300'
                                    : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                                }`}
                                title="تصنيف الأهمية المالية ABC"
                              >
                                {abcTier}
                              </span>
                              <span
                                className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300"
                                title="سياسة تقييم تكلفة الصنف"
                              >
                                {costPolicy}
                              </span>
                              {isStopped && (
                                <span className="text-[10px] font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/70 px-1.5 py-0.5 rounded">
                                  موقوف عن البيع
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 mt-1">
                          {p.zoneName && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300">
                              <MapPin className="w-2.5 h-2.5" />
                              <span>منطقة {p.zoneName}</span>
                            </span>
                          )}
                          {(p.aisleNumber || p.shelfNumber) && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">
                              الموقع: {[p.aisleNumber && `ممر ${p.aisleNumber}`, p.shelfNumber && `رف ${p.shelfNumber}`].filter(Boolean).join(' · ')}
                            </span>
                          )}
                          {p.additionalBarcodes && p.additionalBarcodes.length > 0 && (
                            <span className="text-[10px] font-mono text-teal-700 dark:text-teal-300">
                              +{p.additionalBarcodes.length} باركود بديل
                            </span>
                          )}
                          {(p.damagedQty ?? 0) > 0 && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                              مشطوب تالف: {p.damagedQty}
                            </span>
                          )}
                          {p.batchNumber && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300">
                              وجبة: {p.batchNumber}
                            </span>
                          )}
                          {p.expiryDate && (
                            <div
                              className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                expDays !== null && expDays <= 0
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300'
                                  : expDays !== null && expDays <= expiryAlertDays
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <CalendarClock className="w-3 h-3" />
                              <span>
                                {expDays !== null && expDays <= 0
                                  ? `منتهي الصلاحية (${p.expiryDate})`
                                  : expDays !== null && expDays <= expiryAlertDays
                                  ? `ينتهي خلال ${expDays} يوم (${p.expiryDate})`
                                  : `صلاحية: ${p.expiryDate}`}
                              </span>
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="p-3.5 font-mono text-slate-500 dark:text-slate-400">
                        {p.barcode}
                      </td>
                      <td className="p-3.5">
                        <span className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 rounded">
                          {p.category}
                        </span>
                      </td>
                      <td className="p-3.5 text-slate-600 dark:text-slate-400">
                        {wh?.name}
                      </td>
                      <td className="p-3.5 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {formatCurrency(p.costPrice)}
                      </td>
                      <td className="p-3.5 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                        {formatCurrency(p.wholesalePrice)}
                      </td>
                      <td className="p-3.5 font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                        {formatCurrency(p.salePrice)}
                      </td>
                      <td className="p-3.5 text-center font-mono font-semibold tabular-nums text-emerald-600">
                        +{(p.inboundQty ?? p.quantity).toLocaleString('en-US')}
                      </td>
                      <td className="p-3.5 text-center font-mono font-semibold tabular-nums text-rose-600">
                        -{(p.outboundQty ?? 0).toLocaleString('en-US')}
                      </td>
                      <td className="p-3.5 font-bold tabular-nums">
                        <span className={isLow ? 'text-rose-600' : 'text-slate-900 dark:text-white'}>
                          {p.quantity} {p.unit}
                        </span>
                        {p.units && p.units.length > 1 && (
                          <div className="text-[10px] font-medium text-sky-700 dark:text-sky-400 mt-0.5">
                            {p.units
                              .filter((u) => u.conversionFactor > 1)
                              .slice(0, 1)
                              .map((u) => {
                                const whole = Math.floor(p.quantity / u.conversionFactor);
                                const rem = p.quantity % u.conversionFactor;
                                return `≈ ${whole} ${u.name}${rem > 0 ? ` + ${rem} ${p.unit}` : ''}`;
                              })}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        {isNegative ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-100 dark:bg-rose-950/80 dark:text-rose-300 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" />
                            <span>حركة بالسالب ({p.quantity})</span>
                          </span>
                        ) : isZero ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-800 bg-rose-100 dark:bg-rose-950/80 dark:text-rose-300 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" />
                            <span>منتهي المخزون (0)</span>
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 dark:bg-amber-950/60 dark:text-amber-300 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" />
                            <span>حد إعادة الطلب ({p.minAlertQuantity})</span>
                          </span>
                        ) : isOverstock ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-800 bg-indigo-100 dark:bg-indigo-950/70 dark:text-indigo-300 px-2 py-0.5 rounded-full">
                            <AlertCircle className="w-3 h-3" />
                            <span>تجاوز الحد الأقصى ({p.maxStockQuantity})</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>متوفر ومطابق</span>
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-center">
                        <button
                          type="button"
                          onClick={() => toggleProductActive(p.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                            isStopped
                              ? 'border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 hover:bg-rose-100'
                              : 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100'
                          }`}
                          title={isStopped ? 'إعادة تفعيل الصنف للبيع' : 'إيقاف بيع الصنف مؤقتاً (حظر من فواتير البيع)'}
                        >
                          {isStopped ? <Ban className="w-3.5 h-3.5" /> : <Power className="w-3.5 h-3.5" />}
                          <span>{isStopped ? 'متوقف عن البيع' : 'نشط للبيع'}</span>
                        </button>
                      </td>
                      <td className="p-3.5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => setMovementProduct(p)}
                            className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors cursor-pointer"
                            title="تقرير حركة الصنف السريع والطبقات"
                            aria-label={`حركة ${p.name}`}
                          >
                            <Activity className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setSerialBulkInput('');
                              setSerialFeedback(null);
                              setSerialModalProduct(p);
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-bold cursor-pointer transition-colors ${
                              p.serialTrackingEnabled || prodSerialsCount > 0
                                ? 'border-sky-300 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300'
                                : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100'
                            }`}
                            title="سجل الأرقام التسلسلية / الشاصيه / IMEI (#24)"
                          >
                            <Cpu className="w-3.5 h-3.5" />
                            <span>{prodSerialsCount > 0 ? prodSerialsCount : 'سيريال'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal('barcodeLabel', p)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/70 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 hover:bg-teal-100 text-[11px] font-bold cursor-pointer transition-colors"
                            title="طباعة ملصق باركود و QR وسعر الصنف"
                          >
                            <QrCode className="w-3.5 h-3.5" />
                            <span>ملصق</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal('newProduct', p)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50 transition-colors cursor-pointer"
                            title={`تعديل الصنف ${p.name}`}
                            aria-label={`تعديل ${p.name}`}
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {isConfirmingProductDelete ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteProduct(p.id);
                                  setConfirmDeleteProductId(null);
                                }}
                                className="px-2 py-1 rounded-md bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProductId(null)}
                                className="px-1.5 py-1 rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[10px] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteProductId(p.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer"
                              title={`حذف الصنف ${p.name}`}
                              aria-label={`حذف ${p.name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Subtab 2: Stock Transfers Log */}
      {activeTabSub === 'transfers' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-200 dark:border-slate-700 flex flex-wrap justify-between items-center gap-2">
            <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
              سجل التحويلات المنفذة بين المخازن
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleOpenPrint('transfers')}
                className="flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>معاينة وطباعة السجل</span>
              </button>
              <button
                onClick={() => openModal('stockTransfer')}
                className="flex items-center gap-1 text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إذن تحويل جديد</span>
              </button>
            </div>
          </div>

          {transfers.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              لم يتم تنفيذ أي عمليات تحويل حتى الآن. انقر على "تحويل بين المخازن" لبدء إذن نقل بضاعة.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-500 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3.5">التاريخ</th>
                    <th className="p-3.5">من مستودع</th>
                    <th className="p-3.5">إلى مستودع</th>
                    <th className="p-3.5">الصنف</th>
                    <th className="p-3.5">الكمية</th>
                    <th className="p-3.5">بواسطة (الموظف)</th>
                    <th className="p-3.5">ملاحظات</th>
                    <th className="p-3.5 text-center">حالة الاعتماد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {transfers.map((tr) => {
                    const fromWh = warehouses.find((w) => w.id === tr.fromWarehouseId);
                    const toWh = warehouses.find((w) => w.id === tr.toWarehouseId);
                    const status = tr.status || 'approved';
                    return (
                      <tr key={tr.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-750">
                        <td className="p-3.5 text-slate-500 tabular-nums">{tr.date}</td>
                        <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">
                          {fromWh?.name}
                        </td>
                        <td className="p-3.5 font-semibold text-slate-800 dark:text-slate-200">
                          {toWh?.name}
                        </td>
                        <td className="p-3.5 font-bold text-slate-900 dark:text-white">
                          {tr.productName}
                        </td>
                        <td className="p-3.5 font-bold tabular-nums text-sky-600 dark:text-sky-400">
                          {tr.quantity} قطعة
                        </td>
                        <td className="p-3.5 text-slate-700 dark:text-slate-300 font-semibold">
                          {tr.performedBy || 'إدارة النظام'}
                        </td>
                        <td className="p-3.5 text-slate-500">{tr.notes || '-'}</td>
                        <td className="p-3.5 text-center">
                          {status === 'pending' ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  const res = approveWarehouseTransfer(tr.id);
                                  setAdjustFeedback(res.message);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                <Check className="w-3 h-3" />
                                <span>اعتماد</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  rejectWarehouseTransfer(tr.id);
                                  setAdjustFeedback(`تم رفض طلب التحويل (${tr.productName}).`);
                                }}
                                className="px-2 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                              >
                                رفض
                              </button>
                            </div>
                          ) : status === 'rejected' ? (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-950/70 dark:text-rose-300 text-[10px] font-bold">
                              مرفوض
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300 text-[10px] font-bold">
                              معتمد ومنفذ
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Subtab 3: Warehouse Alerts Management (مسح وتصفية وإعادة فحص تنبيهات المخزون) */}
      {activeTabSub === 'alerts' && (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
          {/* Toolbar & Bulk Controls */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-700 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Bell className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                  <span>إدارة تنبيهات المخزون والصلاحية وفروقات الجرد</span>
                </h2>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  تنبيهات نشطة: <strong className="text-slate-800 dark:text-slate-200">{scopedWarehouseAlerts.length}</strong> · حرجة:{' '}
                  <strong className="text-rose-600 dark:text-rose-400">{criticalAlertsCount}</strong> · معالجة/مقروءة:{' '}
                  <strong className="text-emerald-600 dark:text-emerald-400">{handledAlertsCount}</strong>
                  {lastWarehouseScanAt ? ` · آخر فحص: ${lastWarehouseScanAt}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const res = rescanWarehouseAlerts();
                    setConfirmClearAllAlerts(false);
                    setAlertsFeedback(
                      `تم إعادة فحص المخزون وتوليد التنبيهات الحالية (${res.totalFound} تنبيه نشط، منها ${res.criticalCount} حرج) الساعة ${res.scannedAt}.`
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>إعادة فحص وتوليد التنبيهات من المخزون</span>
                </button>

                <button
                  type="button"
                  disabled={handledAlertsCount === 0}
                  onClick={() => {
                    const cleared = clearHandledWarehouseAlerts();
                    setAlertsFeedback(
                      cleared > 0
                        ? `تم مسح (${cleared}) تنبيه مقروء ومعالج دفعة واحدة.`
                        : 'لا توجد تنبيهات محددة كمقروءة/معالجة للمسح حالياً.'
                    );
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
                >
                  <CheckCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>مسح المقروءة/المعالجة ({handledAlertsCount})</span>
                </button>

                {scopedWarehouseAlerts.length > 0 && (
                  confirmClearAllAlerts ? (
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800">
                      <button
                        type="button"
                        onClick={() => {
                          const cleared = clearAllWarehouseAlerts();
                          setConfirmClearAllAlerts(false);
                          setAlertsFeedback(
                            `تم مسح جميع التنبيهات (${cleared}) بنجاح. يمكنك النقر على "إعادة فحص وتوليد التنبيهات" في أي وقت.`
                          );
                        }}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        تأكيد مسح الكل
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAllAlerts(false)}
                        className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                      >
                        إلغاء
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAllAlerts(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>مسح جميع التنبيهات</span>
                    </button>
                  )
                )}
              </div>
            </div>

            {alertsFeedback && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{alertsFeedback}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertsFeedback(null)}
                  className="p-1 text-emerald-700 dark:text-emerald-300 hover:opacity-75 cursor-pointer"
                  aria-label="إغلاق الإشعار"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Category Filter Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'الكل', count: scopedWarehouseAlerts.length },
                  {
                    id: 'low_stock',
                    label: 'الحد الأدنى والنفاد',
                    count: scopedWarehouseAlerts.filter((a) => a.category === 'low_stock').length,
                  },
                  {
                    id: 'expiry',
                    label: 'الصلاحية والدفعات',
                    count: scopedWarehouseAlerts.filter((a) => a.category === 'expiry').length,
                  },
                  {
                    id: 'variance',
                    label: 'فروقات الجرد والأرصدة',
                    count: scopedWarehouseAlerts.filter((a) => a.category === 'variance').length,
                  },
                  {
                    id: 'overstock',
                    label: 'تجاوز الحد الأقصى',
                    count: scopedWarehouseAlerts.filter((a) => a.category === 'overstock').length,
                  },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAlertCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                    alertCategoryFilter === cat.id
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white'
                      : 'bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cat.label} ({cat.count})
                </button>
              ))}
            </div>
          </div>

          {/* Alerts List */}
          {filteredWarehouseAlerts.length === 0 ? (
            <div className="p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {scopedWarehouseAlerts.length === 0
                  ? 'لا توجد تنبيهات مخزنية نشطة حالياً'
                  : 'لا توجد تنبيهات ضمن هذا التصنيف'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                تمت معالجة أو مسح التنبيهات السابقة، أو أن كافة أرصدة الأصناف وتواريخ الصلاحية ضمن الحدود الآمنة. يمكنك إعادة الفحص في أي لحظة.
              </p>
              <button
                type="button"
                onClick={() => {
                  const res = rescanWarehouseAlerts();
                  setAlertCategoryFilter('all');
                  setAlertsFeedback(
                    `تمت إعادة فحص المخزون: (${res.totalFound}) تنبيه نشط (${res.criticalCount} حرج).`
                  );
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>إعادة فحص وتوليد التنبيهات الآن</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredWarehouseAlerts.map((alert) => {
                const targetProduct = alert.productId
                  ? products.find((p) => p.id === alert.productId)
                  : undefined;
                const categoryLabel =
                  alert.category === 'low_stock'
                    ? 'حد الطلب / نفاد'
                    : alert.category === 'expiry'
                    ? 'صلاحية / دفعة'
                    : alert.category === 'variance'
                    ? 'فروقات جرد / رصيد'
                    : 'فائض تخزين';

                return (
                  <div
                    key={alert.alertKey}
                    className={`p-4 flex flex-wrap items-center justify-between gap-3 transition-colors ${
                      alert.isRead
                        ? 'bg-slate-50/70 dark:bg-slate-900/40 opacity-75'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          alert.severity === 'critical'
                            ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-600 dark:text-rose-300'
                            : alert.severity === 'warning'
                            ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300'
                            : 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                        }`}
                      >
                        {alert.category === 'expiry' ? (
                          <CalendarClock className="w-4 h-4" />
                        ) : alert.category === 'variance' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <AlertCircle className="w-4 h-4" />
                        )}
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                            {alert.title}
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200">
                            {categoryLabel}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-md tabular-nums ${
                              alert.severity === 'critical'
                                ? 'bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-300'
                                : alert.severity === 'warning'
                                ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                                : 'bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300'
                            }`}
                          >
                            {alert.metricLabel}
                          </span>
                          {alert.isRead && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                              معالج / مقروء
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {alert.detail}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {targetProduct && (
                        <button
                          type="button"
                          onClick={() => {
                            if (alert.category === 'variance') {
                              setAdjustProductId(targetProduct.id);
                              setAdjustQty(Math.max(0, targetProduct.quantity));
                              setAdjustType('set_actual');
                              setAdjustReason('معالجة تنبيه فرق جرد مخزني');
                              setAdjustModalOpen(true);
                            } else {
                              openModal('newProduct', targetProduct);
                            }
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <SlidersHorizontal className="w-3 h-3 text-indigo-600 dark:text-indigo-400" />
                          <span>{alert.category === 'variance' ? 'تسوية جردية' : 'معالجة الصنف'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => toggleWarehouseAlertRead(alert.alertKey)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                          alert.isRead
                            ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-emerald-50 hover:text-emerald-700'
                        }`}
                        title={alert.isRead ? 'إلغاء علامة المعالجة' : 'تحديد التنبيه كمقروء ومعالج'}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{alert.isRead ? 'معالج' : 'تحديد كمعالج'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          dismissWarehouseAlert(alert.alertKey);
                          setAlertsFeedback(`تم مسح التنبيه (${alert.title}) من القائمة.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                        title="حذف / مسح هذا التنبيه نهائياً"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>مسح</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Subtab 4: Interactive Physical Stock Audit & Variance Reconciliation */}
      {activeTabSub === 'audit' && (() => {
        const auditRows = products
          .filter((p) => {
            const matchesWarehouse = !selectedWarehouseId || p.warehouseId === selectedWarehouseId;
            if (!matchesWarehouse) return false;
            if (!searchTerm.trim()) return true;
            const q = searchTerm.toLowerCase();
            return (
              p.name.toLowerCase().includes(q) ||
              p.barcode.includes(searchTerm) ||
              p.category.toLowerCase().includes(q)
            );
          })
          .map((p) => {
            const rawVal = auditCounts[p.id];
            const actualQty =
              rawVal === undefined || rawVal === '' ? p.quantity : Math.max(0, Number(rawVal) || 0);
            const variance = actualQty - p.quantity;
            const financialImpact = variance * p.costPrice;
            const whName = warehouses.find((w) => w.id === p.warehouseId)?.name || 'المخزن الرئيسي';
            return { prod: p, whName, actualQty, variance, financialImpact, hasInput: rawVal !== undefined && rawVal !== '' };
          });

        const surplusCount = auditRows.filter((r) => r.variance > 0).length;
        const shortageCount = auditRows.filter((r) => r.variance < 0).length;
        const matchedCount = auditRows.filter((r) => r.variance === 0).length;
        const netFinancialVariance = auditRows.reduce((s, r) => s + r.financialImpact, 0);
        const varianceEntriesCount = surplusCount + shortageCount;

        return (
          <div className="space-y-4">
            {/* Summary KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800">
                <span className="text-slate-500 dark:text-slate-400 block text-[11px]">الأصناف قيد الجرد</span>
                <span className="font-mono font-black text-base text-slate-900 dark:text-white tabular-nums">
                  {auditRows.length} صنف ({matchedCount} مطابق)
                </span>
              </div>
              <div className="p-3.5 rounded-2xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-emerald-950/30">
                <span className="text-emerald-700 dark:text-emerald-300 block text-[11px]">أصناف بفائض (+)</span>
                <span className="font-mono font-black text-base text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {surplusCount} صنف
                </span>
              </div>
              <div className="p-3.5 rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/30">
                <span className="text-rose-700 dark:text-rose-300 block text-[11px]">أصناف بعجز (-)</span>
                <span className="font-mono font-black text-base text-rose-700 dark:text-rose-300 tabular-nums">
                  {shortageCount} صنف
                </span>
              </div>
              <div className="p-3.5 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30">
                <span className="text-indigo-700 dark:text-indigo-300 block text-[11px]">صافي قيمة الفروقات بالتكلفة</span>
                <span
                  className={`font-mono font-black text-base tabular-nums ${
                    netFinancialVariance > 0
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : netFinancialVariance < 0
                      ? 'text-rose-700 dark:text-rose-300'
                      : 'text-slate-900 dark:text-white'
                  }`}
                >
                  {netFinancialVariance > 0 ? '+' : ''}
                  {formatCurrency(netFinancialVariance)}
                </span>
              </div>
            </div>

            {auditFeedback && (
              <div
                className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
                  auditFeedback.ok
                    ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
                }`}
              >
                <span>{auditFeedback.text}</span>
                <button type="button" onClick={() => setAuditFeedback(null)} className="p-1 cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Audit Action Bar */}
            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
                <label className="font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  سبب الجرد / البيان:
                </label>
                <input
                  type="text"
                  value={auditReason}
                  onChange={(e) => setAuditReason(e.target.value)}
                  placeholder="مثال: جرد نهاية الشهر"
                  className="flex-1 min-w-[180px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setAuditCounts({});
                    setAuditFeedback({ ok: true, text: 'تمت إعادة تعبئة الكميات من الرصيد الدفتري (تصفير الفروقات).' });
                  }}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold hover:bg-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                >
                  تعبئة من الدفتري (تصفير)
                </button>

                <button
                  type="button"
                  disabled={varianceEntriesCount === 0}
                  onClick={() => {
                    const changed = auditRows
                      .filter((r) => r.variance !== 0)
                      .map((r) => ({ productId: r.prod.id, actualQty: r.actualQty }));
                    const res = applyStockAuditAdjustments(changed, auditReason.trim() || 'جرد فعلي ومطابقة المخزون');
                    setAuditFeedback({ ok: res.modifiedCount > 0, text: res.message });
                    if (res.modifiedCount > 0) {
                      setAuditCounts({});
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-bold text-white transition-colors whitespace-nowrap shrink-0 ${
                    varianceEntriesCount > 0
                      ? 'bg-emerald-600 hover:bg-emerald-700 cursor-pointer shadow-xs'
                      : 'bg-slate-300 dark:bg-slate-700 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <ClipboardCheck className="w-4 h-4" />
                  <span>اعتماد تسوية الفروقات ({varianceEntriesCount}) وترحيل القيد</span>
                </button>
              </div>
            </div>

            {/* Interactive Audit Table */}
            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-500 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3.5">الصنف والباركود</th>
                      <th className="p-3.5">المخزن</th>
                      <th className="p-3.5 text-center">الرصيد الدفتري</th>
                      <th className="p-3.5 text-center w-36">الكمية الفعلية (المعدودة)</th>
                      <th className="p-3.5 text-center">الفارق (زيادة / عجز)</th>
                      <th className="p-3.5 text-center">الأثر المالي بالتكلفة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {auditRows.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          لا توجد أصناف مطابقة لعرضها في جدول الجرد الفعلي.
                        </td>
                      </tr>
                    ) : (
                      auditRows.map(({ prod, whName, actualQty, variance, financialImpact }) => (
                        <tr key={prod.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                          <td className="p-3.5">
                            <p className="font-bold text-slate-900 dark:text-white">{prod.name}</p>
                            <span className="text-[11px] font-mono text-slate-400">
                              {prod.barcode || 'بدون باركود'} · {prod.unit}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 dark:text-slate-300">{whName}</td>
                          <td className="p-3.5 text-center font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                            {prod.quantity} {prod.unit}
                          </td>
                          <td className="p-3.5 text-center">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              value={auditCounts[prod.id] ?? String(prod.quantity)}
                              onChange={(e) =>
                                setAuditCounts((prev) => ({
                                  ...prev,
                                  [prod.id]: e.target.value,
                                }))
                              }
                              className={`w-28 text-center px-2.5 py-1.5 rounded-xl border font-mono font-bold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500 ${
                                variance === 0
                                  ? 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white'
                                  : variance > 0
                                  ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                                  : 'border-rose-400 bg-rose-50/60 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                              }`}
                            />
                          </td>
                          <td className="p-3.5 text-center">
                            {variance === 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold">
                                مطابق (0)
                              </span>
                            ) : variance > 0 ? (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-mono font-bold tabular-nums">
                                +{variance} زيادة
                              </span>
                            ) : (
                              <span className="inline-block px-2 py-0.5 rounded-md bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-mono font-bold tabular-nums">
                                {variance} عجز
                              </span>
                            )}
                          </td>
                          <td className="p-3.5 text-center font-mono font-bold tabular-nums">
                            {variance === 0 ? (
                              <span className="text-slate-400">0</span>
                            ) : (
                              <span
                                className={
                                  financialImpact > 0
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-rose-600 dark:text-rose-400'
                                }
                              >
                                {financialImpact > 0 ? '+' : ''}
                                {formatCurrency(financialImpact)}
                              </span>
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Subtab 5: قوائم الأسعار (تجزئة / نصف جملة / جملة) */}
      {activeTabSub === 'price_lists' && (() => {
        const priceListRows = products.filter((p) => {
          if (selectedWarehouseId && p.warehouseId !== selectedWarehouseId) return false;
          if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
          if (searchTerm.trim()) {
            const q = searchTerm.trim().toLowerCase();
            return (
              p.name.toLowerCase().includes(q) ||
              (p.barcode || '').toLowerCase().includes(q) ||
              p.category.toLowerCase().includes(q)
            );
          }
          return true;
        });

        const handleSaveRowPrices = (prod: ProductItem) => {
          const d = priceDrafts[prod.id];
          if (!d) return;
          const nextRetail = d.salePrice !== undefined ? Math.max(0, parseFloat(d.salePrice) || 0) : prod.salePrice;
          const nextHalf =
            d.halfWholesalePrice !== undefined
              ? Math.max(0, parseFloat(d.halfWholesalePrice) || 0)
              : prod.halfWholesalePrice ?? Math.round((nextRetail + prod.wholesalePrice) / 2);
          const nextWholesale =
            d.wholesalePrice !== undefined ? Math.max(0, parseFloat(d.wholesalePrice) || 0) : prod.wholesalePrice;

          updateProduct({
            ...prod,
            salePrice: nextRetail,
            halfWholesalePrice: nextHalf,
            wholesalePrice: nextWholesale,
          });
          setPriceDrafts((prev) => {
            const copy = { ...prev };
            delete copy[prod.id];
            return copy;
          });
          setPriceSavedNotice(`تم تحديث أسعار الصنف "${prod.name}" (تجزئة / نصف جملة / جملة) بنجاح.`);
          setTimeout(() => setPriceSavedNotice(null), 3000);
        };

        const handleExportPriceListCsv = () => {
          const rows = [
            'الباركود,اسم الصنف,التصنيف,الوحدة,التكلفة,سعر التجزئة,نصف جملة,سعر الجملة,هامش التجزئة %',
            ...priceListRows.map((p) => {
              const halfVal = p.halfWholesalePrice ?? Math.round((p.salePrice + p.wholesalePrice) / 2);
              const marginPct = p.costPrice > 0 ? Math.round(((p.salePrice - p.costPrice) / p.costPrice) * 1000) / 10 : 0;
              return `"${p.barcode}","${p.name}","${p.category}","${p.unit}",${p.costPrice},${p.salePrice},${halfVal},${p.wholesalePrice},${marginPct}%`;
            }),
          ].join('\n');
          const blob = new Blob(['\uFEFF' + rows], { type: 'text/csv;charset=utf-8;' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `price-lists-${new Date().toISOString().split('T')[0]}.csv`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        };

        return (
          <div className="space-y-4">
            <div className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <Tag className="w-4 h-4 text-teal-600" />
                  <span>إدارة قوائم الأسعار (التجزئة / نصف الجملة / الجملة)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  عدّل تسعيرات الأصناف مباشرة واضغط حفظ السطر لتنعكس فوراً في فواتير المبيعات ونقطة البيع.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-bold"
                >
                  <option value="all">كل التصنيفات</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleExportPriceListCsv}
                  className="px-3.5 py-2 rounded-xl border border-teal-300 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-bold cursor-pointer"
                >
                  تصدير CSV
                </button>
              </div>
            </div>

            {priceSavedNotice && (
              <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between">
                <span>{priceSavedNotice}</span>
                <button type="button" onClick={() => setPriceSavedNotice(null)} className="cursor-pointer">
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700 font-bold">
                    <tr>
                      <th className="p-3.5">الصنف والوحدات</th>
                      <th className="p-3.5 text-center">التكلفة</th>
                      <th className="p-3.5 text-center">سعر التجزئة</th>
                      <th className="p-3.5 text-center">نصف جملة</th>
                      <th className="p-3.5 text-center">سعر الجملة</th>
                      <th className="p-3.5 text-center">هامش الربح %</th>
                      <th className="p-3.5 text-center">تحديث</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {priceListRows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-400">
                          لا توجد أصناف مطابقة للبحث في قوائم الأسعار.
                        </td>
                      </tr>
                    ) : (
                      priceListRows.map((p) => {
                        const d = priceDrafts[p.id];
                        const hasEdits = Boolean(d);
                        const retailNum = d?.salePrice !== undefined ? parseFloat(d.salePrice) || 0 : p.salePrice;
                        const defaultHalf = p.halfWholesalePrice ?? Math.round((p.salePrice + p.wholesalePrice) / 2);
                        const halfNum = d?.halfWholesalePrice !== undefined ? parseFloat(d.halfWholesalePrice) || 0 : defaultHalf;
                        const wholesaleNum = d?.wholesalePrice !== undefined ? parseFloat(d.wholesalePrice) || 0 : p.wholesalePrice;
                        const marginPct = p.costPrice > 0 ? Math.round(((retailNum - p.costPrice) / p.costPrice) * 1000) / 10 : 0;
                        return (
                          <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-700/30">
                            <td className="p-3.5">
                              <div className="font-bold text-slate-900 dark:text-white">{p.name}</div>
                              <div className="text-[10px] text-slate-500 font-mono">
                                {p.barcode || p.id.slice(-5)} · {p.category} · {p.unit}
                              </div>
                              {p.units && p.units.length > 1 && (
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {p.units.map((u, ui) => (
                                    <span
                                      key={ui}
                                      className="text-[10px] px-1.5 py-0.5 rounded bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 font-mono"
                                    >
                                      {u.name}: تجزئة {u.price.toLocaleString('en-US')}
                                      {u.wholesalePrice ? ` / جملة ${u.wholesalePrice.toLocaleString('en-US')}` : ''}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="p-3.5 text-center font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                              {formatCurrency(p.costPrice)}
                            </td>
                            <td className="p-3.5 text-center">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={d?.salePrice ?? String(p.salePrice)}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: { ...(prev[p.id] || {}), salePrice: e.target.value },
                                  }))
                                }
                                className="w-24 text-center px-2 py-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 font-mono font-bold text-emerald-700 dark:text-emerald-300 tabular-nums"
                              />
                            </td>
                            <td className="p-3.5 text-center">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={d?.halfWholesalePrice ?? String(halfNum)}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: { ...(prev[p.id] || {}), halfWholesalePrice: e.target.value },
                                  }))
                                }
                                className="w-24 text-center px-2 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 font-mono font-bold text-indigo-700 dark:text-indigo-300 tabular-nums"
                              />
                            </td>
                            <td className="p-3.5 text-center">
                              <input
                                type="number"
                                min="0"
                                step="any"
                                value={d?.wholesalePrice ?? String(wholesaleNum)}
                                onChange={(e) =>
                                  setPriceDrafts((prev) => ({
                                    ...prev,
                                    [p.id]: { ...(prev[p.id] || {}), wholesalePrice: e.target.value },
                                  }))
                                }
                                className="w-24 text-center px-2 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 font-mono font-bold text-sky-700 dark:text-sky-300 tabular-nums"
                              />
                            </td>
                            <td className="p-3.5 text-center font-mono font-bold tabular-nums">
                              <span
                                className={
                                  marginPct >= 15
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : marginPct >= 0
                                    ? 'text-amber-600'
                                    : 'text-rose-600'
                                }
                              >
                                {marginPct}%
                              </span>
                            </td>
                            <td className="p-3.5 text-center">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={!hasEdits}
                                  onClick={() => handleSaveRowPrices(p)}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                    hasEdits
                                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer'
                                      : 'bg-slate-100 dark:bg-slate-700 text-slate-400 cursor-not-allowed'
                                  }`}
                                >
                                  حفظ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => openModal('newProduct', p)}
                                  className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/50 cursor-pointer"
                                  title="تعديل أسعار الوحدات المتعددة"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Subtab 6: التسويات المخزنية والهالك وإتلاف المنتهي */}
      {activeTabSub === 'adjustments' && <StockAdjustmentScreen />}

      {/* Inventory Preview & Print Modal */}
      <InventoryPrintModal
        isOpen={printModalOpen}
        onClose={() => setPrintModalOpen(false)}
        initialMode={printMode}
        initialWarehouseId={printWarehouseOverride}
        initialCategory={categoryFilter}
        initialSearchTerm={searchTerm}
      />

      {/* Add / Edit Warehouse Modal */}
      <NewWarehouseModal
        isOpen={warehouseModalOpen}
        onClose={() => {
          setWarehouseModalOpen(false);
          setEditingWarehouse(null);
        }}
        onAddWarehouse={(wh) => {
          addWarehouse(wh);
        }}
        editingWarehouse={editingWarehouse}
        onUpdateWarehouse={(wh) => {
          updateWarehouse(wh);
        }}
      />

      {/* Quick Item Movement Report Modal (#21) */}
      {movementProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/70">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600" />
                  <span>تقرير حركة الصنف السريع: {movementProduct.name}</span>
                </h3>
                <p className="text-[11px] text-slate-500 font-mono tabular-nums mt-0.5">
                  باركود: {movementProduct.barcode} · الرصيد الحالي: {movementProduct.quantity} {movementProduct.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMovementProduct(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 max-h-[70vh] overflow-y-auto text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-semibold block">إجمالي الوارد</span>
                  <strong className="font-mono text-sm text-emerald-700 dark:text-emerald-300 tabular-nums">
                    +{(movementProduct.inboundQty ?? movementProduct.quantity).toLocaleString('en-US')} {movementProduct.unit}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                  <span className="text-[10px] text-rose-700 dark:text-rose-300 font-semibold block">إجمالي الصادر</span>
                  <strong className="font-mono text-sm text-rose-700 dark:text-rose-300 tabular-nums">
                    -{(movementProduct.outboundQty ?? 0).toLocaleString('en-US')} {movementProduct.unit}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
                  <span className="text-[10px] text-slate-500 font-semibold block">الرصيد الفعلي الحالي</span>
                  <strong className="font-mono text-sm text-slate-900 dark:text-white tabular-nums">
                    {movementProduct.quantity.toLocaleString('en-US')} {movementProduct.unit}
                  </strong>
                </div>
              </div>

              {/* #30 طبقات التكلفة (FIFO / LIFO / AVG) */}
              <div className="p-3 rounded-xl border border-violet-200 dark:border-violet-800 bg-violet-50/40 dark:bg-violet-950/20 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-violet-900 dark:text-violet-200 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" />
                    <span>سياسة وطبقات تقييم التكلفة ({movementProduct.costMethod || 'AVG'})</span>
                  </span>
                  <span className="font-mono text-[11px] font-bold text-violet-700 dark:text-violet-300">
                    متوسط التكلفة الحالي: {formatCurrency(movementProduct.costPrice)}
                  </span>
                </div>
                {movementProduct.stockLayers && movementProduct.stockLayers.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {movementProduct.stockLayers.map((layer) => (
                      <div
                        key={layer.id}
                        className="p-2 rounded-lg bg-white dark:bg-slate-800 border border-violet-100 dark:border-slate-700 flex items-center justify-between text-[11px]"
                      >
                        <div>
                          <div className="font-bold">{layer.date} {layer.sourceRef ? `· ${layer.sourceRef}` : ''}</div>
                          <div className="text-slate-500">متبقي: {layer.qtyRemaining} {movementProduct.unit}</div>
                        </div>
                        <span className="font-mono font-bold text-violet-700 dark:text-violet-300 tabular-nums">
                          {formatCurrency(layer.unitCostYER)}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    تُنشأ طبقات التوريد تلقائياً عند الشراء لصرف التكلفة وفق سياسة {movementProduct.costMethod || 'AVG'}.
                  </p>
                )}
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2.5">التاريخ</th>
                      <th className="p-2.5">المستند</th>
                      <th className="p-2.5">النوع</th>
                      <th className="p-2.5">الطرف</th>
                      <th className="p-2.5 text-center">الكمية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {invoices
                      .filter((inv) => inv.items.some((it) => it.productId === movementProduct.id))
                      .map((inv) => {
                        const line = inv.items.find((it) => it.productId === movementProduct.id)!;
                        const isIn = (inv.type === 'purchase' && !inv.isReturn) || (inv.type === 'sale' && inv.isReturn);
                        return (
                          <tr key={inv.id}>
                            <td className="p-2.5 font-mono text-slate-500 tabular-nums">{inv.date}</td>
                            <td className="p-2.5 font-mono font-bold text-slate-800 dark:text-slate-200">{inv.invoiceNumber}</td>
                            <td className="p-2.5">
                              <span className={`font-bold ${isIn ? 'text-emerald-600' : 'text-rose-600'}`}>
                                {inv.isReturn
                                  ? inv.type === 'sale'
                                    ? 'مرتجع مبيعات (+)'
                                    : 'مرتجع مشتريات (-)'
                                  : inv.type === 'purchase'
                                  ? 'شراء وتوريد (+)'
                                  : 'بيع وصرف (-)'}
                              </span>
                            </td>
                            <td className="p-2.5 text-slate-700 dark:text-slate-300">{inv.partyName}</td>
                            <td className="p-2.5 text-center font-mono font-bold tabular-nums">
                              {line.quantity} {line.unit || movementProduct.unit}
                            </td>
                          </tr>
                        );
                      })}
                    {transfers
                      .filter((tr) => tr.productId === movementProduct.id)
                      .map((tr) => (
                        <tr key={tr.id}>
                          <td className="p-2.5 font-mono text-slate-500 tabular-nums">{tr.date}</td>
                          <td className="p-2.5 font-mono">إذن تحويل</td>
                          <td className="p-2.5 text-sky-600 font-bold">تحويل مخزني</td>
                          <td className="p-2.5 text-slate-700 dark:text-slate-300">{tr.notes || 'بين المخازن'}</td>
                          <td className="p-2.5 text-center font-mono font-bold tabular-nums">{tr.quantity}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Urgent Stock Adjustment Modal (#25) */}
      {adjustModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-violet-50/70 dark:bg-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-violet-600" />
                <span>مذكرة تسوية جردية عاجلة (تالف / عجز / فائض)</span>
              </h3>
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الصنف المراد تسويته</label>
                <select
                  value={adjustProductId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setAdjustProductId(id);
                    const p = products.find((x) => x.id === id);
                    if (p) setAdjustQty(p.quantity);
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (الحالي: {p.quantity} {p.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">نوع التسوية المخزنية</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: 'set_actual', label: 'تثبيت رصيد فعلي' },
                    { id: 'increase', label: 'فائض جرد (+)' },
                    { id: 'decrease', label: 'عجز / تلف (-)' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAdjustType(opt.id as 'increase' | 'decrease' | 'set_actual')}
                      className={`py-2 px-2 rounded-lg font-bold border cursor-pointer ${
                        adjustType === opt.id
                          ? 'bg-violet-600 text-white border-violet-600'
                          : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {adjustType === 'set_actual' ? 'الرصيد الفعلي المعدود' : 'الكمية المعدلة'}
                </label>
                <input
                  type="number"
                  min={0}
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">سبب التسوية (يُقيد محاسبياً)</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="مثال: جرد سنوي، بضاعة منتهية، تسوية عجز..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const curQty = products.find((p) => p.id === adjustProductId)?.quantity ?? 0;
                    const nextQty =
                      adjustType === 'set_actual'
                        ? adjustQty
                        : adjustType === 'increase'
                        ? curQty + adjustQty
                        : Math.max(0, curQty - adjustQty);
                    const res = urgentStockAdjustment(
                      adjustProductId,
                      nextQty,
                      adjustReason.trim() || 'تسوية مخزنية عاجلة'
                    );
                    setAdjustFeedback(res.message);
                    if (res.ok) setAdjustModalOpen(false);
                  }}
                  className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold cursor-pointer"
                >
                  اعتماد القيد والتسوية
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Merge Duplicate Products Modal (#27) */}
      {mergeModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-teal-50/70 dark:bg-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <GitMerge className="w-4 h-4 text-teal-600" />
                <span>دمج صنفين مكررين في الدليل</span>
              </h3>
              <button
                type="button"
                onClick={() => setMergeModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              {mergeError && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-bold border border-rose-200">
                  {mergeError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الصنف المكرر (سيُحذف وتُنقل كميته وباركوده)
                </label>
                <select
                  value={mergeSourceId}
                  onChange={(e) => setMergeSourceId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.quantity} {p.unit} · {p.barcode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الصنف الأساسي المعتمد (سيستقبل الكمية والحركات)
                </label>
                <select
                  value={mergeTargetId}
                  onChange={(e) => setMergeTargetId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.quantity} {p.unit} · {p.barcode})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setMergeModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = mergeProducts(mergeSourceId, mergeTargetId);
                    if (!res.ok) {
                      setMergeError(res.message);
                    } else {
                      setAdjustFeedback(res.message);
                      setMergeModalOpen(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  تنفيذ الدمج ونقل الأرصدة
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* #23 Write-off Damaged / Expired Stock Modal */}
      {writeOffModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-rose-50/70 dark:bg-slate-800">
              <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <Flame className="w-4 h-4 text-rose-600" />
                <span>إتلاف وشطب بضاعة تالفة أو منتهية الصلاحية (#23)</span>
              </h3>
              <button
                type="button"
                onClick={() => setWriteOffModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              {writeOffError && (
                <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 font-bold border border-rose-200">
                  {writeOffError}
                </div>
              )}
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الصنف التالف / المنتهي</label>
                <select
                  value={writeOffProductId}
                  onChange={(e) => setWriteOffProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (متوفر: {p.quantity} {p.unit})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الكمية المشطوبة</label>
                <input
                  type="number"
                  min={1}
                  value={writeOffQty}
                  onChange={(e) => setWriteOffQty(Math.max(1, parseInt(e.target.value) || 1))}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">سبب الإتلاف (يرحل لقيد عجز وتوالف)</label>
                <input
                  type="text"
                  value={writeOffReason}
                  onChange={(e) => setWriteOffReason(e.target.value)}
                  placeholder="مثال: انتهاء صلاحية، كسر أثناء النقل، تلف رطوبة..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setWriteOffModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold text-slate-600 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const res = writeOffDamagedStock({
                      productId: writeOffProductId,
                      quantity: writeOffQty,
                      reason: writeOffReason.trim() || 'شطب بضاعة تالفة / منتهية',
                    });
                    if (!res.ok) {
                      setWriteOffError(res.message);
                    } else {
                      setAdjustFeedback(res.message);
                      setWriteOffModalOpen(false);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  تأكيد الشطب والترحيل المالي
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* #24 Serial / Chassis / IMEI Registry Modal */}
      {serialModalProduct && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-sky-50/70 dark:bg-slate-800">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-sky-600" />
                  <span>سجل السيريال / الشاصيه / IMEI — {serialModalProduct.name}</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  متابعة أرقام الأجهزة الفردية وحالتها (متاح / مباع / تالف)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSerialModalProduct(null)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              <div className="space-y-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <label className="block font-bold text-slate-700 dark:text-slate-200">
                  إضافة أرقام سيريال جديدة (كل سيريال في سطر أو مفصول بفاصلة)
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <textarea
                    rows={2}
                    value={serialBulkInput}
                    onChange={(e) => setSerialBulkInput(e.target.value)}
                    placeholder="SN-10001, SN-10002..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const list = serialBulkInput
                        .split(/[\n,;]+/)
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const res = addProductSerials(serialModalProduct.id, list);
                      setSerialFeedback(res.message);
                      if (res.added > 0) setSerialBulkInput('');
                    }}
                    className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0 self-end"
                  >
                    + إضافة السيريالات
                  </button>
                </div>
                {serialFeedback && (
                  <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300">
                    {serialFeedback}
                  </div>
                )}
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2.5">الرقم التسلسلي / IMEI</th>
                      <th className="p-2.5">تاريخ التسجيل</th>
                      <th className="p-2.5 text-center">الحالة</th>
                      <th className="p-2.5 text-center">حذف</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {serialRecords.filter((s) => s.productId === serialModalProduct.id).length === 0 ? (
                      <tr>
                        <td colSpan={4} className="p-6 text-center text-slate-400">
                          لا توجد أرقام تسلسلية مسجلة لهذا الصنف حتى الآن.
                        </td>
                      </tr>
                    ) : (
                      serialRecords
                        .filter((s) => s.productId === serialModalProduct.id)
                        .map((sr) => (
                          <tr key={sr.id}>
                            <td className="p-2.5 font-mono font-bold text-slate-900 dark:text-white">
                              {sr.serialNumber}
                              {sr.invoiceNumber && (
                                <span className="text-[10px] text-slate-400 block">فاتورة: {sr.invoiceNumber}</span>
                              )}
                            </td>
                            <td className="p-2.5 font-mono text-slate-500">{sr.addedAt}</td>
                            <td className="p-2.5 text-center">
                              <select
                                value={sr.status}
                                onChange={(e) =>
                                  updateSerialStatus(sr.id, e.target.value as ProductSerialRecord['status'])
                                }
                                className={`px-2 py-1 rounded-lg text-[11px] font-bold border ${
                                  sr.status === 'available'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : sr.status === 'sold'
                                    ? 'bg-sky-50 text-sky-700 border-sky-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                <option value="available">متاح بالمخزن</option>
                                <option value="sold">مباع</option>
                                <option value="damaged">تالف</option>
                              </select>
                            </td>
                            <td className="p-2.5 text-center">
                              <button
                                type="button"
                                onClick={() => deleteProductSerial(sr.id)}
                                className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                title="حذف السيريال"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
