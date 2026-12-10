import React, { useMemo, useState } from 'react';
import {
  X,
  Printer,
  FileDown,
  Send,
  Mail,
  Boxes,
  ClipboardCheck,
  ArrowRightLeft,
  AlertCircle,
  TrendingUp,
  Share2,
} from 'lucide-react';
import { ProductItem, StockTransfer, Warehouse } from '../../types';
import { useApp } from '../../context/AppContext';
import { shareProfessionalDocument, buildWhatsappShareHref } from '../../utils/pdfShare';

export type InventoryPrintMode = 'inventory' | 'countSheet' | 'transfers' | 'valuation' | 'zeroSales';

interface InventoryPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: InventoryPrintMode;
  initialWarehouseId?: string | null;
  initialCategory?: string;
  initialSearchTerm?: string;
}

export const InventoryPrintModal: React.FC<InventoryPrintModalProps> = ({
  isOpen,
  onClose,
  initialMode = 'inventory',
  initialWarehouseId = null,
  initialCategory = 'all',
  initialSearchTerm = '',
}) => {
  const { products, warehouses, transfers, invoices, storeSettings, formatCurrency } = useApp();

  const [mode, setMode] = useState<InventoryPrintMode>(initialMode);
  const [warehouseFilter, setWarehouseFilter] = useState<string>(initialWarehouseId || 'all');
  const [categoryFilter, setCategoryFilter] = useState<string>(initialCategory);
  const [onlyLowStock, setOnlyLowStock] = useState<boolean>(false);
  const [showCostAndWholesale, setShowCostAndWholesale] = useState<boolean>(true);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setWarehouseFilter(initialWarehouseId || 'all');
      setCategoryFilter(initialCategory || 'all');
    }
  }, [isOpen, initialMode, initialWarehouseId, initialCategory]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products]
  );

  const soldProductIds = useMemo(() => {
    const set = new Set<string>();
    invoices.forEach((inv) => {
      if (inv.type === 'sale' && !inv.isReturn) {
        inv.items.forEach((it) => set.add(it.productId));
      }
    });
    return set;
  }, [invoices]);

  const filteredProducts: ProductItem[] = useMemo(() => {
    return products.filter((p) => {
      const matchWh = warehouseFilter === 'all' || p.warehouseId === warehouseFilter;
      const matchCat = categoryFilter === 'all' || p.category === categoryFilter;
      const matchLow = !onlyLowStock || p.quantity <= p.minAlertQuantity;
      const matchZeroSales = mode !== 'zeroSales' || (!soldProductIds.has(p.id) && (p.outboundQty ?? 0) === 0);
      const term = initialSearchTerm.trim().toLowerCase();
      const matchSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.barcode.toLowerCase().includes(term) ||
        p.category.toLowerCase().includes(term);
      return matchWh && matchCat && matchLow && matchZeroSales && matchSearch;
    });
  }, [products, warehouseFilter, categoryFilter, onlyLowStock, mode, soldProductIds, initialSearchTerm]);

  const filteredTransfers: StockTransfer[] = useMemo(() => {
    if (warehouseFilter === 'all') return transfers;
    return transfers.filter(
      (t) => t.fromWarehouseId === warehouseFilter || t.toWarehouseId === warehouseFilter
    );
  }, [transfers, warehouseFilter]);

  const metrics = useMemo(() => {
    let totalQty = 0;
    let totalCostVal = 0;
    let totalRetailVal = 0;
    let totalInbound = 0;
    let totalOutbound = 0;
    let lowCount = 0;

    filteredProducts.forEach((p) => {
      totalQty += p.quantity;
      totalCostVal += p.quantity * p.costPrice;
      totalRetailVal += p.quantity * p.salePrice;
      totalInbound += p.inboundQty ?? p.quantity;
      totalOutbound += p.outboundQty ?? 0;
      if (p.quantity <= p.minAlertQuantity) lowCount += 1;
    });

    const totalTransferredQty = filteredTransfers.reduce((acc, t) => acc + t.quantity, 0);

    return {
      totalQty,
      totalCostVal,
      totalRetailVal,
      totalInbound,
      totalOutbound,
      lowCount,
      totalTransferredQty,
    };
  }, [filteredProducts, filteredTransfers]);

  if (!isOpen) return null;

  const storeName = storeSettings.storeName || 'تاجر سوفت ERP';
  const activeWhObj: Warehouse | undefined =
    warehouseFilter === 'all' ? undefined : warehouses.find((w) => w.id === warehouseFilter);
  const scopeTitle = activeWhObj ? activeWhObj.name : 'كافة المستودعات والمخازن';

  const modeTitle =
    mode === 'transfers'
      ? 'تقرير التحويلات بين المخازن'
      : mode === 'countSheet'
      ? 'استمارة الجرد الفعلي للمخزون'
      : mode === 'valuation'
      ? 'تقرير جرد المخزون التسعيوي (التكلفة والقيمة البيعية)'
      : mode === 'zeroSales'
      ? 'كشف الأصناف الراكدة التي لم تُبع نهائياً (Zero-Sales #29)'
      : onlyLowStock
      ? 'كشف النواقص وحد إعادة الطلب'
      : 'تقرير جرد وأرصدة المخزون';

  const expectedProfit = metrics.totalRetailVal - metrics.totalCostVal;

  const sharePayload = {
    title: modeTitle,
    subtitle: `النطاق: ${scopeTitle}${categoryFilter !== 'all' ? ` · التصنيف: ${categoryFilter}` : ''}`,
    storeName,
    storePhone: storeSettings.phone,
    storeAddress: storeSettings.address,
    summaryRows:
      mode === 'transfers'
        ? [
            { label: 'عدد أذونات التحويل', value: String(filteredTransfers.length) },
            { label: 'إجمالي القطع المحولة', value: metrics.totalTransferredQty.toLocaleString('en-US') },
          ]
        : [
            { label: 'عدد الأصناف', value: `${filteredProducts.length} صنف` },
            { label: 'إجمالي الكميات', value: metrics.totalQty.toLocaleString('en-US') },
            { label: 'رأس المال بالتكلفة', value: formatCurrency(metrics.totalCostVal) },
            { label: 'القيمة البيعية المتوقعة', value: formatCurrency(metrics.totalRetailVal) },
            { label: 'الربح التقديري المتوقع', value: formatCurrency(expectedProfit) },
          ],
    tableHeaders:
      mode === 'valuation'
        ? ['الصنف', 'المستودع', 'الكمية', 'سعر التكلفة', 'إجمالي التكلفة', 'سعر البيع', 'القيمة البيعية', 'الربح المتوقع']
        : mode === 'transfers'
        ? ['التاريخ', 'من مستودع', 'إلى مستودع', 'الصنف', 'الكمية']
        : ['الصنف', 'الباركود', 'المستودع', 'التكلفة', 'البيع', 'الرصيد', 'القيمة البيعية'],
    tableRows:
      mode === 'valuation'
        ? filteredProducts.map((p) => {
            const wh = warehouses.find((w) => w.id === p.warehouseId);
            const cTot = p.quantity * p.costPrice;
            const sTot = p.quantity * p.salePrice;
            return [
              p.name,
              wh?.name || '-',
              `${p.quantity} ${p.unit}`,
              formatCurrency(p.costPrice),
              formatCurrency(cTot),
              formatCurrency(p.salePrice),
              formatCurrency(sTot),
              formatCurrency(sTot - cTot),
            ];
          })
        : mode === 'transfers'
        ? filteredTransfers.map((tr) => [
            tr.date,
            warehouses.find((w) => w.id === tr.fromWarehouseId)?.name || '-',
            warehouses.find((w) => w.id === tr.toWarehouseId)?.name || '-',
            tr.productName,
            String(tr.quantity),
          ])
        : filteredProducts.map((p) => [
            p.name,
            p.barcode,
            warehouses.find((w) => w.id === p.warehouseId)?.name || '-',
            formatCurrency(p.costPrice),
            formatCurrency(p.salePrice),
            `${p.quantity} ${p.unit}`,
            formatCurrency(p.quantity * p.salePrice),
          ]),
    fileName: mode === 'valuation' ? 'inventory-valuation' : 'inventory-report',
  };

  const whatsappHref = buildWhatsappShareHref(sharePayload);
  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `${modeTitle} - ${storeName}`
  )}&body=${encodeURIComponent(
    `${modeTitle} - ${storeName}\nالنطاق: ${scopeTitle}\nرأس المال بالتكلفة: ${formatCurrency(
      metrics.totalCostVal
    )}\nالقيمة البيعية المتوقعة: ${formatCurrency(metrics.totalRetailVal)}`
  )}`;

  const handlePrint = () => {
    window.print();
  };

  const handleProfessionalShare = async () => {
    const res = await shareProfessionalDocument(sharePayload);
    setPrintNotice(res.message);
    setTimeout(() => setPrintNotice(null), 4000);
  };

  const handleExportPdf = () => {
    setPrintNotice('اختر "حفظ بتنسيق PDF / Save as PDF" من نافذة الطباعة لحفظ تقرير المخزون.');
    setTimeout(() => {
      setPrintNotice(null);
      window.print();
    }, 300);
  };

  return (
    <div className="print-modal-root fixed inset-0 z-60 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 animate-in fade-in">
      <div className="print-modal-card bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-6xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Top Toolbar (Hidden when printing) */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2.5 no-print print:hidden">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Boxes className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                معاينة وطباعة المخزون
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {scopeTitle} · {mode === 'transfers' ? `${filteredTransfers.length} حركة نقل` : `${filteredProducts.length} صنف`}
              </p>
            </div>

            {/* Print Mode Tabs */}
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-700 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setMode('inventory')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  mode === 'inventory'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Boxes className="w-3.5 h-3.5" />
                <span>أرصدة المخزون</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('valuation')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  mode === 'valuation'
                    ? 'bg-white dark:bg-slate-900 text-indigo-700 dark:text-indigo-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
                <span>جرد تسعيوي</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('countSheet')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  mode === 'countSheet'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>ورقة جرد يدوي</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('transfers')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  mode === 'transfers'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>سجل التحويلات</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('zeroSales')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  mode === 'zeroSales'
                    ? 'bg-white dark:bg-slate-900 text-amber-700 dark:text-amber-300 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <AlertCircle className="w-3.5 h-3.5" />
                <span>أصناف لم تُبع (راكد)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={handleProfessionalShare}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/60 hover:bg-indigo-200 rounded-lg transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة احترافية (PDF)</span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 rounded-lg transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </a>

            <a
              href={mailtoHref}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 rounded-lg transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>بريد</span>
            </a>

            <button
              type="button"
              onClick={handleExportPdf}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 rounded-lg transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>طباعة PDF</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-colors shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المعاينة"
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Sub-filters Bar inside Preview (Hidden on print) */}
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center gap-3 text-xs no-print print:hidden">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-slate-500">المستودع:</span>
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
            >
              <option value="all">كافة المستودعات</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>

          {mode !== 'transfers' && (
            <>
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-slate-500">التصنيف:</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                >
                  <option value="all">كافة التصنيفات</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-1.5 font-semibold text-rose-700 dark:text-rose-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={onlyLowStock}
                  onChange={(e) => setOnlyLowStock(e.target.checked)}
                  className="rounded border-slate-300 text-rose-600 focus:ring-rose-500"
                />
                <span>النواقص والسالب فقط</span>
              </label>

              {mode === 'inventory' && (
                <label className="flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showCostAndWholesale}
                    onChange={(e) => setShowCostAndWholesale(e.target.checked)}
                    className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>إظهار التكلفة وسعر الجملة</span>
                </label>
              )}
            </>
          )}
        </div>

        {printNotice && (
          <div className="bg-emerald-600 text-white text-xs font-bold p-2 text-center no-print print:hidden">
            {printNotice}
          </div>
        )}

        {/* Printable Sheet */}
        <div className="print-modal-scroll p-4 sm:p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 print:p-0 print:bg-white">
          <div className="max-w-5xl mx-auto bg-white text-slate-900 border-2 border-slate-800 rounded-xl p-5 sm:p-7 space-y-5 shadow-sm print:border-none print:shadow-none print:p-0 print:max-w-none">
            {/* Document Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                {storeSettings.logoUrl && (
                  <img
                    src={storeSettings.logoUrl}
                    alt={storeName}
                    className="w-12 h-12 object-contain rounded border border-slate-200 shrink-0"
                  />
                )}
                <div>
                  <h2 className="text-xl font-black text-slate-900">{storeName}</h2>
                  {storeSettings.address && (
                    <p className="text-xs text-slate-600">{storeSettings.address}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    {storeSettings.phone && <span>هاتف: {storeSettings.phone}</span>}
                    {storeSettings.vatNumber && (
                      <span className="font-mono">الرقم الضريبي: {storeSettings.vatNumber}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-center">
                <div className="border-2 border-slate-900 bg-slate-100 px-5 py-1.5 rounded-lg text-base font-black">
                  {modeTitle}
                </div>
                <p className="text-xs text-slate-700 font-bold mt-1">{scopeTitle}</p>
                {categoryFilter !== 'all' && mode !== 'transfers' && (
                  <p className="text-[11px] text-slate-500">التصنيف: {categoryFilter}</p>
                )}
              </div>

              <div className="text-left text-xs space-y-1">
                <div className="font-mono font-bold text-slate-800">
                  التاريخ: {new Date().toLocaleDateString('ar-SA')}
                </div>
                <div className="text-slate-600 font-semibold">
                  عدد السجلات:{' '}
                  <span className="font-mono font-black">
                    {mode === 'transfers' ? filteredTransfers.length : filteredProducts.length}
                  </span>
                </div>
              </div>
            </div>

            {/* KPI Summary Row */}
            {mode !== 'transfers' ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-avoid-break">
                <div className="p-3 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[11px] text-slate-500 font-bold">إجمالي الأصناف</div>
                  <div className="text-lg font-black font-mono tabular-nums text-slate-900 mt-0.5">
                    {filteredProducts.length} صنف
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[11px] text-slate-500 font-bold">إجمالي الكميات المتوفرة</div>
                  <div className="text-lg font-black font-mono tabular-nums text-slate-900 mt-0.5">
                    {metrics.totalQty.toLocaleString('en-US')}
                  </div>
                </div>
                {(showCostAndWholesale && mode === 'inventory') || mode === 'valuation' ? (
                  <div className="p-3 rounded-lg border border-sky-300 bg-sky-50/70">
                    <div className="text-[11px] text-sky-700 font-bold">رأس المال بالتكلفة</div>
                    <div className="text-base font-black font-mono tabular-nums text-sky-900 mt-0.5">
                      {formatCurrency(metrics.totalCostVal)}
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-lg border border-amber-300 bg-amber-50/70">
                    <div className="text-[11px] text-amber-800 font-bold">تنبيهات النواقص</div>
                    <div className="text-lg font-black font-mono tabular-nums text-amber-900 mt-0.5">
                      {metrics.lowCount} صنف
                    </div>
                  </div>
                )}
                <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50/70">
                  <div className="text-[11px] text-emerald-700 font-bold">
                    {mode === 'valuation'
                      ? `القيمة البيعية (ربح متوقع ${formatCurrency(expectedProfit)})`
                      : 'القيمة البيعية التقديرية'}
                  </div>
                  <div className="text-base font-black font-mono tabular-nums text-emerald-900 mt-0.5">
                    {formatCurrency(metrics.totalRetailVal)}
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 print-avoid-break">
                <div className="p-3 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[11px] text-slate-500 font-bold">عدد أذونات التحويل</div>
                  <div className="text-lg font-black font-mono tabular-nums text-slate-900 mt-0.5">
                    {filteredTransfers.length}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-sky-300 bg-sky-50/70">
                  <div className="text-[11px] text-sky-700 font-bold">إجمالي القطع المحولة</div>
                  <div className="text-lg font-black font-mono tabular-nums text-sky-900 mt-0.5">
                    {metrics.totalTransferredQty.toLocaleString('en-US')}
                  </div>
                </div>
                <div className="p-3 rounded-lg border border-slate-300 bg-slate-50">
                  <div className="text-[11px] text-slate-500 font-bold">المستودعات النشطة</div>
                  <div className="text-lg font-black font-mono tabular-nums text-slate-900 mt-0.5">
                    {warehouses.length}
                  </div>
                </div>
              </div>
            )}

            {/* Main Printable Table */}
            {(mode === 'inventory' || mode === 'zeroSales') && (
              <div className="border border-slate-400 rounded-lg overflow-hidden">
                <table className="w-full text-[11px] text-right border-collapse">
                  <thead className="bg-slate-100 text-slate-900 font-black border-b-2 border-slate-700">
                    <tr>
                      <th className="p-2 border-l border-slate-300 text-center w-8">#</th>
                      <th className="p-2 border-l border-slate-300">الصنف التجاري</th>
                      <th className="p-2 border-l border-slate-300">الباركود</th>
                      <th className="p-2 border-l border-slate-300">المستودع</th>
                      {showCostAndWholesale && (
                        <>
                          <th className="p-2 border-l border-slate-300 text-center">التكلفة</th>
                          <th className="p-2 border-l border-slate-300 text-center">الجملة</th>
                        </>
                      )}
                      <th className="p-2 border-l border-slate-300 text-center">التجزئة</th>
                      <th className="p-2 border-l border-slate-300 text-center">وارد (+)</th>
                      <th className="p-2 border-l border-slate-300 text-center">صادر (-)</th>
                      <th className="p-2 border-l border-slate-300 text-center">الرصيد</th>
                      <th className="p-2 border-l border-slate-300 text-center">إجمالي البيع</th>
                      <th className="p-2 text-center">الحالة</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td
                          colSpan={showCostAndWholesale ? 12 : 10}
                          className="p-8 text-center text-slate-500 font-semibold"
                        >
                          لا توجد أصناف مطابقة للطباعة ضمن النطاق المحدد.
                        </td>
                      </tr>
                    ) : (
                      filteredProducts.map((p, idx) => {
                        const wh = warehouses.find((w) => w.id === p.warehouseId);
                        const isNegative = p.quantity < 0;
                        const isLow = p.quantity <= p.minAlertQuantity;
                        return (
                          <tr key={p.id}>
                            <td className="p-2 border-l border-slate-200 text-center font-mono text-slate-500 tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="p-2 border-l border-slate-200 font-bold text-slate-900">
                              <div>{p.name}</div>
                              <div className="text-[10px] text-slate-500 font-normal">{p.category}</div>
                            </td>
                            <td className="p-2 border-l border-slate-200 font-mono text-slate-600 tabular-nums">
                              {p.barcode}
                            </td>
                            <td className="p-2 border-l border-slate-200 text-slate-700">
                              {wh?.name || '-'}
                            </td>
                            {showCostAndWholesale && (
                              <>
                                <td className="p-2 border-l border-slate-200 text-center font-mono tabular-nums">
                                  {p.costPrice.toLocaleString('en-US')}
                                </td>
                                <td className="p-2 border-l border-slate-200 text-center font-mono tabular-nums">
                                  {p.wholesalePrice.toLocaleString('en-US')}
                                </td>
                              </>
                            )}
                            <td className="p-2 border-l border-slate-200 text-center font-mono font-bold tabular-nums">
                              {p.salePrice.toLocaleString('en-US')}
                            </td>
                            <td className="p-2 border-l border-slate-200 text-center font-mono text-emerald-700 tabular-nums">
                              +{(p.inboundQty ?? p.quantity).toLocaleString('en-US')}
                            </td>
                            <td className="p-2 border-l border-slate-200 text-center font-mono text-rose-700 tabular-nums">
                              -{(p.outboundQty ?? 0).toLocaleString('en-US')}
                            </td>
                            <td className="p-2 border-l border-slate-200 text-center font-mono font-black tabular-nums">
                              <span className={isLow ? 'text-rose-700' : 'text-slate-900'}>
                                {p.quantity} {p.unit}
                              </span>
                            </td>
                            <td className="p-2 border-l border-slate-200 text-center font-mono font-bold tabular-nums">
                              {(p.quantity * p.salePrice).toLocaleString('en-US')}
                            </td>
                            <td className="p-2 text-center font-bold">
                              {isNegative ? (
                                <span className="inline-flex items-center gap-0.5 text-rose-700">
                                  <AlertCircle className="w-3 h-3" />
                                  <span>سالب</span>
                                </span>
                              ) : isLow ? (
                                <span className="text-amber-700">نقص ({p.minAlertQuantity})</span>
                              ) : (
                                <span className="text-emerald-700">متوفر</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                  {filteredProducts.length > 0 && (
                    <tfoot className="bg-slate-100 border-t-2 border-slate-700 font-black text-slate-900">
                      <tr>
                        <td
                          colSpan={showCostAndWholesale ? 7 : 5}
                          className="p-2.5 border-l border-slate-300 text-left"
                        >
                          الإجمالي الكلي:
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums text-emerald-700">
                          +{metrics.totalInbound.toLocaleString('en-US')}
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums text-rose-700">
                          -{metrics.totalOutbound.toLocaleString('en-US')}
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums">
                          {metrics.totalQty.toLocaleString('en-US')}
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums">
                          {metrics.totalRetailVal.toLocaleString('en-US')}
                        </td>
                        <td className="p-2.5 text-center">-</td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}

            {/* Valuation Mode Table */}
            {mode === 'valuation' && (
              <div className="border border-slate-400 rounded-lg overflow-hidden">
                <table className="w-full text-[11px] text-right border-collapse">
                  <thead className="bg-slate-100 text-slate-900 font-black border-b-2 border-slate-700">
                    <tr>
                      <th className="p-2 border-l border-slate-300 text-center w-8">#</th>
                      <th className="p-2 border-l border-slate-300">الصنف</th>
                      <th className="p-2 border-l border-slate-300">المستودع</th>
                      <th className="p-2 border-l border-slate-300 text-center">الكمية</th>
                      <th className="p-2 border-l border-slate-300 text-center">سعر التكلفة</th>
                      <th className="p-2 border-l border-slate-300 text-center">إجمالي بالتكلفة</th>
                      <th className="p-2 border-l border-slate-300 text-center">سعر البيع</th>
                      <th className="p-2 border-l border-slate-300 text-center">القيمة البيعية</th>
                      <th className="p-2 text-center">الربح التقديري</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredProducts.map((p, idx) => {
                      const wh = warehouses.find((w) => w.id === p.warehouseId);
                      const rowCost = p.quantity * p.costPrice;
                      const rowRetail = p.quantity * p.salePrice;
                      const rowProfit = rowRetail - rowCost;
                      return (
                        <tr key={p.id}>
                          <td className="p-2 border-l border-slate-200 text-center font-mono text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="p-2 border-l border-slate-200 font-bold text-slate-900">
                            {p.name}
                            {p.isActive === false && (
                              <span className="mr-1 text-[10px] text-rose-700">(متوقف)</span>
                            )}
                          </td>
                          <td className="p-2 border-l border-slate-200 text-slate-700">{wh?.name || '-'}</td>
                          <td className="p-2 border-l border-slate-200 text-center font-mono font-bold tabular-nums">
                            {p.quantity} {p.unit}
                          </td>
                          <td className="p-2 border-l border-slate-200 text-center font-mono tabular-nums">
                            {p.costPrice.toLocaleString('en-US')}
                          </td>
                          <td className="p-2 border-l border-slate-200 text-center font-mono font-bold tabular-nums text-sky-800">
                            {rowCost.toLocaleString('en-US')}
                          </td>
                          <td className="p-2 border-l border-slate-200 text-center font-mono tabular-nums">
                            {p.salePrice.toLocaleString('en-US')}
                          </td>
                          <td className="p-2 border-l border-slate-200 text-center font-mono font-bold tabular-nums text-emerald-800">
                            {rowRetail.toLocaleString('en-US')}
                          </td>
                          <td className="p-2 text-center font-mono font-black tabular-nums text-indigo-800">
                            {rowProfit.toLocaleString('en-US')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  {filteredProducts.length > 0 && (
                    <tfoot className="bg-slate-100 border-t-2 border-slate-700 font-black text-slate-900">
                      <tr>
                        <td colSpan={3} className="p-2.5 border-l border-slate-300 text-left">
                          الإجمالي التسعيوي الكلي:
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums">
                          {metrics.totalQty.toLocaleString('en-US')}
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center">-</td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums text-sky-800">
                          {formatCurrency(metrics.totalCostVal)}
                        </td>
                        <td className="p-2.5 border-l border-slate-300 text-center">-</td>
                        <td className="p-2.5 border-l border-slate-300 text-center font-mono tabular-nums text-emerald-800">
                          {formatCurrency(metrics.totalRetailVal)}
                        </td>
                        <td className="p-2.5 text-center font-mono tabular-nums text-indigo-800">
                          {formatCurrency(expectedProfit)}
                        </td>
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            )}

            {/* Physical Stock-Taking Manual Sheet */}
            {mode === 'countSheet' && (
              <div className="border border-slate-400 rounded-lg overflow-hidden">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-100 text-slate-900 font-black border-b-2 border-slate-700">
                    <tr>
                      <th className="p-2.5 border-l border-slate-300 text-center w-10">#</th>
                      <th className="p-2.5 border-l border-slate-300">الصنف التجاري</th>
                      <th className="p-2.5 border-l border-slate-300 w-32">الباركود</th>
                      <th className="p-2.5 border-l border-slate-300">المستودع</th>
                      <th className="p-2.5 border-l border-slate-300 text-center w-24">الرصيد الدفتري</th>
                      <th className="p-2.5 border-l border-slate-300 text-center w-28">العد الفعلي (يدوي)</th>
                      <th className="p-2.5 border-l border-slate-300 text-center w-24">الفارق</th>
                      <th className="p-2.5 w-44">ملاحظات لجنة الجرد</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-300">
                    {filteredProducts.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="p-8 text-center text-slate-500 font-semibold">
                          لا توجد أصناف في النطاق المحدد لإعداد ورقة الجرد.
                        </td>
                      </tr>
                    ) : (
                      filteredProducts.map((p, idx) => {
                        const wh = warehouses.find((w) => w.id === p.warehouseId);
                        return (
                          <tr key={p.id}>
                            <td className="p-3 border-l border-slate-300 text-center font-mono text-slate-500 tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="p-3 border-l border-slate-300 font-bold text-slate-900">
                              {p.name} <span className="text-[10px] font-normal text-slate-500">({p.unit})</span>
                            </td>
                            <td className="p-3 border-l border-slate-300 font-mono text-slate-600 tabular-nums">
                              {p.barcode}
                            </td>
                            <td className="p-3 border-l border-slate-300 text-slate-700">
                              {wh?.name || '-'}
                            </td>
                            <td className="p-3 border-l border-slate-300 text-center font-mono font-bold tabular-nums">
                              {p.quantity}
                            </td>
                            <td className="p-3 border-l border-slate-300 bg-slate-50/70" />
                            <td className="p-3 border-l border-slate-300 bg-slate-50/70" />
                            <td className="p-3 bg-slate-50/40" />
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Transfers Table */}
            {mode === 'transfers' && (
              <div className="border border-slate-400 rounded-lg overflow-hidden">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-100 text-slate-900 font-black border-b-2 border-slate-700">
                    <tr>
                      <th className="p-2.5 border-l border-slate-300 text-center w-10">#</th>
                      <th className="p-2.5 border-l border-slate-300 w-28">التاريخ</th>
                      <th className="p-2.5 border-l border-slate-300">من مستودع</th>
                      <th className="p-2.5 border-l border-slate-300">إلى مستودع</th>
                      <th className="p-2.5 border-l border-slate-300">الصنف</th>
                      <th className="p-2.5 border-l border-slate-300 text-center w-24">الكمية</th>
                      <th className="p-2.5">ملاحظات</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {filteredTransfers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-8 text-center text-slate-500 font-semibold">
                          لا توجد عمليات تحويل مسجلة بين المخازن ضمن النطاق المختار.
                        </td>
                      </tr>
                    ) : (
                      filteredTransfers.map((tr, idx) => {
                        const fromWh = warehouses.find((w) => w.id === tr.fromWarehouseId);
                        const toWh = warehouses.find((w) => w.id === tr.toWarehouseId);
                        return (
                          <tr key={tr.id}>
                            <td className="p-2.5 border-l border-slate-200 text-center font-mono text-slate-500 tabular-nums">
                              {idx + 1}
                            </td>
                            <td className="p-2.5 border-l border-slate-200 font-mono text-slate-700 tabular-nums">
                              {tr.date}
                            </td>
                            <td className="p-2.5 border-l border-slate-200 font-semibold text-slate-800">
                              {fromWh?.name || '-'}
                            </td>
                            <td className="p-2.5 border-l border-slate-200 font-semibold text-slate-800">
                              {toWh?.name || '-'}
                            </td>
                            <td className="p-2.5 border-l border-slate-200 font-bold text-slate-900">
                              {tr.productName}
                            </td>
                            <td className="p-2.5 border-l border-slate-200 text-center font-mono font-black tabular-nums text-sky-700">
                              {tr.quantity}
                            </td>
                            <td className="p-2.5 text-slate-600">{tr.notes || '-'}</td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Signatures */}
            <div className="pt-8 grid grid-cols-3 gap-6 text-center text-xs print-avoid-break">
              <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                أمين المخزن
              </div>
              <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                المراجع والمحاسب
              </div>
              <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                اعتماد المدير العام
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
              * {storeName} · تقرير نظام المخازن المعتمد · {new Date().toLocaleString('ar-SA')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
