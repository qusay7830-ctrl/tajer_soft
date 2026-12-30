import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  ScanLine,
  Plus,
  AlertTriangle,
  PackagePlus,
  CheckCircle2,
  XCircle,
  CalendarClock,
  Layers,
  Filter,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ProductItem } from '../types';

interface SmartProductPickerProps {
  mode: 'sale' | 'purchase';
  currencyLabel: string;
  allowNegativeStock?: boolean;
  isReturn?: boolean;
  placeholder?: string;
  actionButtonLabel?: string;
  onSelectProduct: (product: ProductItem) => void;
  onOpenScanner: () => void;
  onOpenOnyxLookup?: () => void;
}

export const SmartProductPicker: React.FC<SmartProductPickerProps> = ({
  mode,
  currencyLabel,
  allowNegativeStock = false,
  isReturn = false,
  placeholder,
  actionButtonLabel = 'اختيار الصنف',
  onSelectProduct,
  onOpenScanner,
  onOpenOnyxLookup,
}) => {
  const { products, openModal, storeSettings } = useApp();

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [blockedSearchError, setBlockedSearchError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['الكل', ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const clean = query.trim().toLowerCase();
    return products.filter((p) => {
      if (mode === 'sale' && !isReturn && p.isActive === false) {
        return false;
      }
      const catOk = selectedCategory === 'الكل' || p.category === selectedCategory;
      const stockOk = !onlyAvailable || p.quantity > 0;
      const unitBarcodeMatch = p.units?.some((u) => u.barcode?.toLowerCase().includes(clean));
      const extraBarcodeMatch = p.additionalBarcodes?.some((b) => b.toLowerCase().includes(clean));
      const searchOk =
        !clean ||
        p.name.toLowerCase().includes(clean) ||
        p.barcode.toLowerCase().includes(clean) ||
        p.category.toLowerCase().includes(clean) ||
        Boolean(unitBarcodeMatch) ||
        Boolean(extraBarcodeMatch);
      return catOk && stockOk && searchOk;
    });
  }, [products, query, selectedCategory, onlyAvailable, mode, isReturn]);

  const getExpiryBadge = (expiryDate?: string) => {
    if (!expiryDate) return null;
    const today = new Date();
    const exp = new Date(expiryDate);
    const diffDays = Math.ceil((exp.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays <= 0) {
      return { label: `منتهي الصلاحية (${expiryDate})`, tone: 'rose' as const };
    }
    if (diffDays <= 30) {
      return { label: `ينتهي خلال ${diffDays} يوم`, tone: 'amber' as const };
    }
    return null;
  };

  const handlePickProduct = (prod: ProductItem) => {
    if (mode === 'sale' && !isReturn && prod.isActive === false) {
      setBlockedSearchError(`الصنف "${prod.name}" متوقف عن البيع مؤقتاً من إدارة المخازن ولا يمكن بيعه حالياً.`);
      return;
    }
    if (mode === 'sale' && !isReturn && !allowNegativeStock && prod.quantity <= 0) {
      setBlockedSearchError(
        `حماية المخزن بالسالب مفعلة: لا يمكن بيع "${prod.name}" لأن الكمية في المخزن (${prod.quantity} ${prod.unit}) قد نفدت.`
      );
      return;
    }
    setBlockedSearchError(null);
    onSelectProduct(prod);
    setQuery('');
    setIsOpen(false);
  };

  const handleTryQuickAdd = () => {
    const clean = query.trim().toLowerCase();
    if (!clean) {
      setIsOpen(true);
      return;
    }

    const exactCatalogMatch = products.find(
      (p) =>
        p.name.toLowerCase() === clean ||
        p.barcode.toLowerCase() === clean ||
        p.additionalBarcodes?.some((b) => b.toLowerCase() === clean) ||
        p.units?.some((u) => u.barcode?.toLowerCase() === clean)
    );

    if (exactCatalogMatch && mode === 'sale' && !isReturn && exactCatalogMatch.isActive === false) {
      setBlockedSearchError(
        `حظر بيع صنف متوقف: "${exactCatalogMatch.name}" متوقف عن البيع مؤقتاً من إدارة المخازن.`
      );
      setIsOpen(true);
      return;
    }

    const exactOrFirstMatch = exactCatalogMatch || filteredProducts[0];

    if (exactOrFirstMatch) {
      handlePickProduct(exactOrFirstMatch);
      return;
    }

    // Workflow Control Guard: block unregistered free-text products
    setBlockedSearchError(
      `قاعدة التأسيس أولاً: الصنف "${query.trim()}" غير مسجل في دليل الأصناف والوحدات. يجب تأسيسه أولاً قبل إدراجه في الفاتورة.`
    );
    setIsOpen(true);
  };

  const accentBtn =
    mode === 'sale'
      ? 'bg-emerald-600 hover:bg-emerald-700'
      : 'bg-blue-600 hover:bg-blue-700';

  const focusRing =
    mode === 'sale' ? 'focus:ring-emerald-500' : 'focus:ring-blue-500';

  return (
    <div ref={containerRef} className="relative space-y-2.5 mb-4">
      {/* Top Search & Action Bar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setBlockedSearchError(null);
              setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleTryQuickAdd();
              }
            }}
            placeholder={placeholder || 'بحث لاختيار الصنف المسجل مسبقاً (الاسم أو الباركود)...'}
            className={`w-full text-xs pr-9 pl-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:ring-2 ${focusRing} focus:outline-none shadow-xs`}
          />
        </div>

        <button
          type="button"
          onClick={() => {
            if (onOpenOnyxLookup) {
              onOpenOnyxLookup();
            } else {
              setIsOpen((v) => !v);
            }
          }}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
          title="فتح نافذة قائمة الأصناف (أونكس)"
        >
          <Filter className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>قائمة الأصناف ({products.length})</span>
        </button>

        {storeSettings.enableBarcodeScanning && (
          <button
            type="button"
            onClick={onOpenScanner}
            className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
            title="قراءة الباركود"
          >
            <ScanLine
              className={`w-4 h-4 ${
                mode === 'sale'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-blue-600 dark:text-blue-400'
              }`}
            />
            <span className="hidden sm:inline">باركود</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleTryQuickAdd}
          className={`flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold text-white ${accentBtn} active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer shrink-0`}
        >
          <Plus className="w-4 h-4" />
          <span>{actionButtonLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => openModal('newProduct')}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 dark:hover:bg-teal-900/60 rounded-xl transition-all cursor-pointer shrink-0"
          title="تأسيس صنف جديد في الدليل قبل الفوترة"
        >
          <PackagePlus className="w-4 h-4" />
          <span className="hidden md:inline">تأسيس صنف</span>
        </button>
      </div>

      {/* Workflow Control Alert Banner when unregistered item attempted */}
      {blockedSearchError && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{blockedSearchError}</span>
          </div>
          <button
            type="button"
            onClick={() => openModal('newProduct')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer shrink-0"
          >
            <PackagePlus className="w-3.5 h-3.5" />
            <span>+ تأسيس الصنف الآن في الدليل</span>
          </button>
        </div>
      )}

      {/* Smart Quick-Search & Filter Popover Panel */}
      {isOpen && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg p-3 space-y-3 z-30">
          {/* Category Filter Chips + Stock Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {mode === 'sale' && (
              <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-emerald-600 accent-emerald-600"
                />
                <span>إظهار المتوفر فقط</span>
              </label>
            )}
          </div>

          {/* Filtered Catalog Items */}
          {filteredProducts.length === 0 ? (
            <div className="py-6 text-center space-y-2.5">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                لا يوجد صنف مسجل في الدليل يطابق "{query || selectedCategory}"
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                قاعدة التأسيس أولاً: يجب إضافة الصنف في قسم الأصناف والوحدات ليصبح متاحاً للفوترة.
              </p>
              <button
                type="button"
                onClick={() => openModal('newProduct')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs cursor-pointer"
              >
                <PackagePlus className="w-4 h-4" />
                <span>+ تأسيس صنف جديد في الدليل</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-64 overflow-y-auto pl-1">
              {filteredProducts.map((prod) => {
                const isOutOrNeg = prod.quantity <= 0;
                const isLow = prod.quantity > 0 && prod.quantity <= prod.minAlertQuantity;
                const isLockedOut = mode === 'sale' && !isReturn && !allowNegativeStock && isOutOrNeg;
                const expBadge = getExpiryBadge(prod.expiryDate);
                const priceToShow = mode === 'sale' ? prod.salePrice : prod.costPrice;

                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => handlePickProduct(prod)}
                    className={`text-right p-2.5 rounded-xl border transition-all flex items-start justify-between gap-2 cursor-pointer ${
                      isLockedOut
                        ? 'border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 hover:border-rose-400'
                        : isOutOrNeg
                        ? 'border-rose-200 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/10 hover:border-teal-500'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 hover:border-teal-500 dark:hover:border-teal-500'
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {prod.name}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                        <span>{prod.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{prod.barcode}</span>
                        {prod.units && prod.units.length > 1 && (
                          <span className="inline-flex items-center gap-0.5 text-sky-700 dark:text-sky-400 font-semibold">
                            <Layers className="w-3 h-3" />
                            <span>
                              {prod.units
                                .filter((u) => u.conversionFactor > 1)
                                .map((u) => `${u.name}×${u.conversionFactor}`)
                                .join('، ')}
                            </span>
                          </span>
                        )}
                      </div>
                      {expBadge && (
                        <div
                          className={`inline-flex items-center gap-1 text-[10px] font-bold px-1.5 py-0.5 rounded ${
                            expBadge.tone === 'rose'
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          <CalendarClock className="w-3 h-3" />
                          <span>{expBadge.label}</span>
                        </div>
                      )}
                    </div>

                    <div className="text-left shrink-0 space-y-1">
                      <div
                        className={`text-xs font-bold font-mono tabular-nums ${
                          mode === 'sale'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {priceToShow.toLocaleString('en-US')} {currencyLabel}
                      </div>
                      <div>
                        {isOutOrNeg ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-rose-700 dark:text-rose-400 bg-rose-100/80 dark:bg-rose-950/60 px-1.5 py-0.5 rounded tabular-nums">
                            <XCircle className="w-3 h-3" />
                            <span>نفذ ({prod.quantity})</span>
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 px-1.5 py-0.5 rounded tabular-nums">
                            <AlertTriangle className="w-3 h-3" />
                            <span>منخفض ({prod.quantity})</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-teal-700 dark:text-teal-300 bg-teal-100/70 dark:bg-teal-950/50 px-1.5 py-0.5 rounded tabular-nums">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>متوفر ({prod.quantity})</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-400">
            <span>انقر على أي صنف لإدراجه مباشرة في الفاتورة</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 font-semibold cursor-pointer"
            >
              إغلاق القائمة
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
