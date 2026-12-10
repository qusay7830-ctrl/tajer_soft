import React, { useMemo } from 'react';
import { Flame, ShoppingCart, ArrowLeft } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FastPullHomeStrip: React.FC = () => {
  const {
    products,
    invoices,
    storeSettings,
    formatCurrency,
    setSalesSubView,
    setActiveTab,
    saveInvoiceDraft,
    setResumingDraft,
    warehouses,
  } = useApp();

  const topProducts = useMemo(() => {
    const soldCounts: Record<string, number> = {};
    invoices.forEach((inv) => {
      if (inv.type === 'sale' && !inv.isReturn) {
        inv.items.forEach((it) => {
          soldCounts[it.productId] = (soldCounts[it.productId] || 0) + (it.baseQuantity ?? it.quantity);
        });
      }
    });

    return products
      .filter((p) => p.isActive !== false && (storeSettings.allowNegativeStock || p.quantity > 0))
      .map((p) => ({
        product: p,
        score: (soldCounts[p.id] || 0) + (p.outboundQty || 0),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [products, invoices, storeSettings.allowNegativeStock]);

  if (storeSettings.enableFastPullHome === false || topProducts.length === 0) {
    return null;
  }

  const handleQuickStartSale = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    const draft = saveInvoiceDraft({
      type: 'sale',
      partyName: 'عميل نقدي',
      warehouseId: prod.warehouseId || storeSettings.defaultWarehouseId || warehouses[0]?.id || '',
      currencyCode: 'YER',
      items: [
        {
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          unitFactor: 1,
          baseQuantity: 1,
          quantity: 1,
          unitPrice: prod.salePrice,
          discount: 0,
          costPrice: prod.costPrice,
          subtotal: prod.salePrice,
        },
      ],
      discountAmount: 0,
      otherFees: 0,
      notes: 'سحب سريع من الشاشة الرئيسية',
    });
    setResumingDraft(draft);
    setSalesSubView('new');
    setActiveTab('sales');
  };

  return (
    <section
      aria-label="السحب السريع للأصناف الأكثر مبيعاً"
      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 flex items-center justify-center">
            <Flame className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              السحب السريع للأصناف الأكثر مبيعاً
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              أضف أي صنف عالي الدوران مباشرةً إلى فاتورة بيع جديدة بضغطة واحدة
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setSalesSubView('new');
            setActiveTab('sales');
          }}
          className="inline-flex items-center gap-1 text-xs font-bold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>فتح شاشة المبيعات</span>
          <ArrowLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {topProducts.map(({ product, score }) => (
          <button
            key={product.id}
            type="button"
            onClick={() => handleQuickStartSale(product.id)}
            className="group text-right p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/60 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 transition-all cursor-pointer flex flex-col justify-between gap-2"
          >
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                {product.name}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                متاح: {product.quantity} {product.unit} · مبيع: {score}
              </div>
            </div>
            <div className="flex items-center justify-between pt-1.5 border-t border-slate-200/70 dark:border-slate-700/70">
              <span className="text-xs font-mono font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatCurrency(product.salePrice)}
              </span>
              <ShoppingCart className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600 transition-colors" />
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
