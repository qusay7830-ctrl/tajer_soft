import React, { useMemo, useRef, useState } from 'react';
import {
  Layers,
  Plus,
  Trash2,
  ShoppingBag,
  Tag,
  ImageDown,
  FileDown,
  Percent,
  Check,
  Search,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode, ProductBundleItem } from '../../types';
import { downloadElementAsPng, downloadElementAsPdf } from '../../utils/invoiceExport';

/* -------------------------------------------------------------------------- */
/* 3. نظام الباقات المجمعة وعروض التوفير (Product Bundles)                    */
/* -------------------------------------------------------------------------- */
export const ProductBundlesPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const {
    products,
    productBundles,
    addProductBundle,
    deleteProductBundle,
    sellProductBundle,
    accounts,
    currencies,
    selectedCurrency,
    warehouses,
    formatCurrency,
    openModal,
  } = useApp();

  const [bundleName, setBundleName] = useState('');
  const [bundlePriceYER, setBundlePriceYER] = useState('');
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id || '');
  const [compQty, setCompQty] = useState('1');
  const [draftItems, setDraftItems] = useState<ProductBundleItem[]>([]);

  const [sellCustomer, setSellCustomer] = useState('عميل نقدي مباشر');
  const [sellCurr, setSellCurr] = useState<CurrencyCode>(selectedCurrency || 'YER');
  const [sellMethod, setSellMethod] = useState<'cash' | 'credit'>('cash');

  const draftSumCost = useMemo(
    () => draftItems.reduce((s, i) => s + i.unitCostYER * i.quantity, 0),
    [draftItems]
  );
  const draftSumRetail = useMemo(
    () => draftItems.reduce((s, i) => s + i.unitSaleYER * i.quantity, 0),
    [draftItems]
  );

  const handleAddComponent = () => {
    const prod = products.find((p) => p.id === (selectedProdId || products[0]?.id));
    if (!prod) return;
    const qty = Math.max(1, parseFloat(compQty) || 1);
    setDraftItems((prev) => {
      const exists = prev.find((i) => i.productId === prod.id);
      if (exists) {
        return prev.map((i) =>
          i.productId === prod.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [
        ...prev,
        {
          productId: prod.id,
          productName: prod.name,
          quantity: qty,
          unitCostYER: prod.costPrice,
          unitSaleYER: prod.salePrice,
        },
      ];
    });
    setCompQty('1');
  };

  const handleSaveBundle = (e: React.FormEvent) => {
    e.preventDefault();
    const price = parseFloat(bundlePriceYER) || 0;
    if (!bundleName.trim() || draftItems.length === 0 || price <= 0) {
      onNotify('يرجى كتابة اسم الباقة وإضافة صنف واحد على الأقل وتحديد سعر الباقة.');
      return;
    }
    addProductBundle({
      name: bundleName.trim(),
      items: draftItems,
      bundlePriceYER: price,
      isActive: true,
    });
    setBundleName('');
    setBundlePriceYER('');
    setDraftItems([]);
    onNotify('تم إنشاء الباقة المجمعة بنجاح وهي جاهزة للبيع الفوري.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>نظام الباقات المجمعة وعروض التوفير (Combo Bundles)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تجميع عدة أصناف بسعر عرض موحد وإصدار فاتورة بيع تخصم كل المكونات من المخزون بضغطة زر
          </p>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <p className="text-xs text-slate-500">
            أضف أصنافاً في المخزون أولاً لتتمكن من تكوين باقات مجمعة وعروض توفير.
          </p>
          <button
            type="button"
            onClick={() => openModal('newProduct')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة أول صنف</span>
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSaveBundle}
          className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-3 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                اسم الباقة / العرض *
              </label>
              <input
                type="text"
                value={bundleName}
                onChange={(e) => setBundleName(e.target.value)}
                placeholder="مثلاً: سلة التوفير العائلية..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                إضافة صنف للمكونات
              </label>
              <div className="flex gap-1.5">
                <select
                  value={selectedProdId || products[0]?.id || ''}
                  onChange={(e) => setSelectedProdId(e.target.value)}
                  className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.quantity})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  value={compQty}
                  onChange={(e) => setCompQty(e.target.value)}
                  className="w-16 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center tabular-nums"
                />
                <button
                  type="button"
                  onClick={handleAddComponent}
                  className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 text-white font-bold cursor-pointer shrink-0"
                >
                  +
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                سعر بيع الباقة الموحد (ر.ي) *
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={bundlePriceYER}
                onChange={(e) => setBundlePriceYER(e.target.value)}
                placeholder={draftSumRetail > 0 ? String(draftSumRetail) : '0'}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold tabular-nums"
              />
            </div>
          </div>

          {draftItems.length > 0 && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold">
                <span className="text-slate-500">
                  التكلفة الإجمالية للمكونات: {formatCurrency(draftSumCost)} · السعر الفردي المجمع: {formatCurrency(draftSumRetail)}
                </span>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>حفظ الباقة</span>
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {draftItems.map((di) => (
                  <span
                    key={di.productId}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold"
                  >
                    <span>
                      {di.productName} × {di.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setDraftItems((p) => p.filter((x) => x.productId !== di.productId))
                      }
                      className="text-rose-500 cursor-pointer"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>
          )}
        </form>
      )}

      {/* Existing Bundles + Quick Sell Controls */}
      {productBundles.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs">
            <span className="font-bold text-slate-700 dark:text-slate-300">إعدادات البيع السريع للباقة:</span>
            <select
              value={sellCustomer}
              onChange={(e) => setSellCustomer(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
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
            <select
              value={sellMethod}
              onChange={(e) => setSellMethod(e.target.value as 'cash' | 'credit')}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
            >
              <option value="cash">بيع نقدي</option>
              <option value="credit">بيع آجل</option>
            </select>
            <select
              value={sellCurr}
              onChange={(e) => setSellCurr(e.target.value as CurrencyCode)}
              className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {productBundles.map((b) => {
              const compCost = b.items.reduce((s, i) => s + i.unitCostYER * i.quantity, 0);
              const compRetail = b.items.reduce((s, i) => s + i.unitSaleYER * i.quantity, 0);
              const netProfit = b.bundlePriceYER - compCost;

              return (
                <div
                  key={b.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-black text-slate-900 dark:text-white">
                        {b.name}
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {b.items.map((i) => `${i.productName} (×${i.quantity})`).join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        deleteProductBundle(b.id);
                        onNotify('تم حذف الباقة.');
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                    <div className="space-y-0.5 tabular-nums">
                      <div className="font-black text-emerald-600 dark:text-emerald-400">
                        سعر الباقة: {formatCurrency(b.bundlePriceYER)}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        توفير عن التجزئة: {formatCurrency(Math.max(0, compRetail - b.bundlePriceYER))} · صافي الربح: {formatCurrency(netProfit)}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        const res = sellProductBundle({
                          bundleId: b.id,
                          customerName: sellCustomer,
                          paymentMethod: sellMethod,
                          currencyCode: sellCurr,
                          warehouseId: warehouses[0]?.id,
                        });
                        onNotify(res.message);
                        if (res.ok && res.invoice) {
                          openModal('invoicePreview', res.invoice);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>بيع وإصدار فاتورة</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. كتالوج الأسعار وملصقات الرفوف الجماعية (PNG / PDF)                      */
/* -------------------------------------------------------------------------- */
export const PriceCatalogAndTagsPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const { products, currencies, selectedCurrency, getCurrencyRateInYER, storeSettings, openModal } =
    useApp();

  const [mode, setMode] = useState<'tags' | 'catalog'>('tags');
  const [displayCurr, setDisplayCurr] = useState<CurrencyCode>(selectedCurrency || 'YER');
  const [search, setSearch] = useState('');
  const [showWholesale, setShowWholesale] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    products.slice(0, 12).map((p) => p.id)
  );
  const [exporting, setExporting] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  const rate = getCurrencyRateInYER(displayCurr);
  const currSymbol = currencies.find((c) => c.code === displayCurr)?.symbol || displayCurr;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) => p.name.toLowerCase().includes(q) || p.barcode.toLowerCase().includes(q)
    );
  }, [products, search]);

  const activeProducts = useMemo(() => {
    if (selectedIds.length === 0) return filteredProducts.slice(0, 20);
    return products.filter((p) => selectedIds.includes(p.id));
  }, [filteredProducts, products, selectedIds]);

  const toggleId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const formatConverted = (yerVal: number) => {
    const converted = rate > 0 ? yerVal / rate : yerVal;
    return `${converted.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${currSymbol}`;
  };

  const handleExport = async (type: 'png' | 'pdf') => {
    if (!sheetRef.current) return;
    setExporting(true);
    const fileBase = `${storeSettings.storeName || 'تاجر-سوفت'}-${mode === 'tags' ? 'ملصقات-الأسعار' : 'كتالوج-الأسعار'}`;
    const res =
      type === 'png'
        ? await downloadElementAsPng(sheetRef.current, fileBase)
        : await downloadElementAsPdf(sheetRef.current, fileBase);
    setExporting(false);
    onNotify(res.message);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <span>استوديو ملصقات الأسعار والكتالوج (PNG / PDF)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تجهيز بطاقات تسعير الرفوف أو قائمة أسعار للعملاء بالعملات الثلاث وتصديرها فوراً كصورة أو PDF
          </p>
        </div>

        {products.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExport('png')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <ImageDown className="w-4 h-4" />
              <span>تصدير PNG</span>
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => handleExport('pdf')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <FileDown className="w-4 h-4" />
              <span>تصدير PDF</span>
            </button>
          </div>
        )}
      </div>

      {products.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <p className="text-xs text-slate-500">
            لا توجد أصناف لتوليد ملصقات الأسعار أو الكتالوج.
          </p>
          <button
            type="button"
            onClick={() => openModal('newProduct')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة صنف</span>
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMode('tags')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  mode === 'tags'
                    ? 'bg-teal-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                ملصقات رفوف
              </button>
              <button
                type="button"
                onClick={() => setMode('catalog')}
                className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                  mode === 'catalog'
                    ? 'bg-teal-600 text-white'
                    : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                كتالوج أسعار للعملاء
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={displayCurr}
                onChange={(e) => setDisplayCurr(e.target.value as CurrencyCode)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    عملة العرض: {c.name} ({c.code})
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1.5 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={showWholesale}
                  onChange={(e) => setShowWholesale(e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>إظهار سعر الجملة</span>
              </label>

              <button
                type="button"
                onClick={() =>
                  setSelectedIds(
                    selectedIds.length === products.length ? [] : products.map((p) => p.id)
                  )
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold cursor-pointer"
              >
                {selectedIds.length === products.length ? 'إلغاء تحديد الكل' : 'تحديد الكل'}
              </button>
            </div>
          </div>

          {/* Quick selector */}
          <div className="space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="فلترة الأصناف لإضافتها للطباعة..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
              />
            </div>
            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
              {filteredProducts.map((p) => {
                const picked = selectedIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleId(p.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      picked
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {picked ? '✓ ' : ''}
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Printable Preview Sheet (White paper surface for clean PNG/PDF export) */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950 p-4">
            <div
              ref={sheetRef}
              dir="rtl"
              className="bg-white text-slate-900 p-6 rounded-xl shadow-xs max-w-3xl mx-auto space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-black text-slate-900">
                    {storeSettings.storeName || 'تاجر سوفت'} —{' '}
                    {mode === 'tags' ? 'ملصقات أسعار الرفوف' : 'قائمة الأسعار المعتمدة'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    العملة: {displayCurr} · تاريخ الإصدار: {new Date().toLocaleDateString('ar-YE')}
                  </p>
                </div>
                {storeSettings.logoUrl && (
                  <img
                    src={storeSettings.logoUrl}
                    alt={storeSettings.storeName}
                    className="w-12 h-12 object-contain rounded-lg"
                  />
                )}
              </div>

              {mode === 'tags' ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {activeProducts.map((p) => (
                    <div
                      key={p.id}
                      className="border-2 border-slate-800 rounded-xl p-3 flex flex-col justify-between gap-2 bg-white"
                    >
                      <div>
                        <div className="text-xs font-black text-slate-900 line-clamp-2">
                          {p.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {p.barcode} · {p.unit}
                        </div>
                      </div>
                      <div className="pt-2 border-t border-dashed border-slate-300 flex items-baseline justify-between">
                        <span className="text-base font-black text-emerald-700 tabular-nums">
                          {formatConverted(p.salePrice)}
                        </span>
                        {showWholesale && p.wholesalePrice > 0 && (
                          <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                            جملة: {formatConverted(p.wholesalePrice)}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <table className="w-full text-right text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="p-2.5 font-bold">الصنف</th>
                      <th className="p-2.5 font-bold">الوحدة</th>
                      <th className="p-2.5 font-bold">الباركود</th>
                      <th className="p-2.5 font-bold">سعر التجزئة</th>
                      {showWholesale && <th className="p-2.5 font-bold">سعر الجملة</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {activeProducts.map((p) => (
                      <tr key={p.id}>
                        <td className="p-2.5 font-bold text-slate-900">{p.name}</td>
                        <td className="p-2.5 text-slate-600">{p.unit}</td>
                        <td className="p-2.5 font-mono text-slate-500">{p.barcode}</td>
                        <td className="p-2.5 font-mono font-black text-emerald-700 tabular-nums">
                          {formatConverted(p.salePrice)}
                        </td>
                        {showWholesale && (
                          <td className="p-2.5 font-mono font-bold text-slate-700 tabular-nums">
                            {formatConverted(p.wholesalePrice)}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 6. مساعد التسعير الذكي وهوامش الربح                                         */
/* -------------------------------------------------------------------------- */
export const SmartMarginPricingPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const { products, updateProduct, formatCurrency, openModal } = useApp();
  const [filterMode, setFilterMode] = useState<'all' | 'low_margin' | 'below_cost'>('all');
  const [targetMargin, setTargetMargin] = useState('20');
  const [draftPrices, setDraftPrices] = useState<Record<string, string>>({});

  const analyzed = useMemo(() => {
    return products
      .map((p) => {
        const profit = p.salePrice - p.costPrice;
        const marginPct = p.costPrice > 0 ? (profit / p.costPrice) * 100 : p.salePrice > 0 ? 100 : 0;
        return { product: p, profit, marginPct };
      })
      .filter((row) => {
        if (filterMode === 'below_cost') return row.profit < 0;
        if (filterMode === 'low_margin') return row.marginPct < 10;
        return true;
      })
      .sort((a, b) => a.marginPct - b.marginPct);
  }, [filterMode, products]);

  const handleApplyTargetMarginAll = () => {
    const pct = parseFloat(targetMargin) || 0;
    if (pct <= 0) {
      onNotify('يرجى إدخال نسبة هامش ربح أكبر من 0.');
      return;
    }
    let updated = 0;
    analyzed.forEach(({ product }) => {
      if (product.costPrice > 0) {
        const nextPrice = Math.round(product.costPrice * (1 + pct / 100) * 100) / 100;
        updateProduct({ ...product, salePrice: nextPrice });
        updated += 1;
      }
    });
    setDraftPrices({});
    onNotify(`تم تحديث أسعار (${updated}) صنف بهامش ربح ${pct}% فوق التكلفة.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Percent className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
            <span>مساعد التسعير الذكي وفحص هوامش الربح</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            كشف الأصناف ذات الهامش الضعيف أو الخاسرة وضبط الأسعار بنسبة ربح مستهدفة مباشرة
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-bold text-slate-600 dark:text-slate-300">هامش مستهدف %:</span>
          <input
            type="number"
            min="1"
            max="500"
            value={targetMargin}
            onChange={(e) => setTargetMargin(e.target.value)}
            className="w-20 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold tabular-nums"
          />
          <button
            type="button"
            onClick={handleApplyTargetMarginAll}
            disabled={analyzed.length === 0}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold cursor-pointer whitespace-nowrap"
          >
            تطبيق على القائمة ({analyzed.length})
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs font-bold">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`px-3 py-1.5 rounded-xl cursor-pointer ${
            filterMode === 'all'
              ? 'bg-slate-900 dark:bg-teal-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          جميع الأصناف ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('low_margin')}
          className={`px-3 py-1.5 rounded-xl cursor-pointer ${
            filterMode === 'low_margin'
              ? 'bg-amber-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          هامش منخفض (&lt; 10%)
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('below_cost')}
          className={`px-3 py-1.5 rounded-xl cursor-pointer ${
            filterMode === 'below_cost'
              ? 'bg-rose-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          أقل من التكلفة
        </button>
      </div>

      {products.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
          <p className="text-xs text-slate-500">أضف أصنافاً لتحليل التكلفة والربحية وتعديل أسعارها.</p>
          <button
            type="button"
            onClick={() => openModal('newProduct')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة صنف</span>
          </button>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 font-bold">الصنف</th>
                <th className="p-3 font-bold">التكلفة</th>
                <th className="p-3 font-bold">سعر البيع الحالي</th>
                <th className="p-3 font-bold">الربح والهامش</th>
                <th className="p-3 font-bold">تعديل السعر فوراً</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {analyzed.map(({ product, profit, marginPct }) => (
                <tr key={product.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="p-3 font-bold text-slate-900 dark:text-white">{product.name}</td>
                  <td className="p-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {formatCurrency(product.costPrice)}
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {formatCurrency(product.salePrice)}
                  </td>
                  <td className="p-3 tabular-nums font-bold">
                    {profit < 0 ? (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        {formatCurrency(profit)} ({marginPct.toFixed(1)}%)
                      </span>
                    ) : (
                      <span
                        className={
                          marginPct < 10
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        }
                      >
                        {formatCurrency(profit)} ({marginPct.toFixed(1)}%)
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min="0"
                        step="any"
                        value={draftPrices[product.id] ?? String(product.salePrice)}
                        onChange={(e) =>
                          setDraftPrices((p) => ({ ...p, [product.id]: e.target.value }))
                        }
                        className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = parseFloat(draftPrices[product.id] ?? '');
                          if (Number.isNaN(next) || next < 0) return;
                          updateProduct({ ...product, salePrice: next });
                          onNotify(`تم تحديث سعر بيع "${product.name}" إلى ${formatCurrency(next)}.`);
                        }}
                        className="p-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                        title="حفظ السعر"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
