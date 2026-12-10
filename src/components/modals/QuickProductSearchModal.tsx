import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Search,
  X,
  ScanLine,
  PackagePlus,
  Check,
  AlertTriangle,
  Layers,
  ListChecks,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem } from '../../types';

interface QuickProductSearchModalProps {
  isOpen: boolean;
  mode: 'sale' | 'purchase';
  isReturn?: boolean;
  currencyLabel: string;
  exchangeRate?: number;
  allowNegativeStock?: boolean;
  onClose: () => void;
  onSelect: (product: ProductItem) => void;
  onOpenScanner?: () => void;
}

export const QuickProductSearchModal: React.FC<QuickProductSearchModalProps> = ({
  isOpen,
  mode,
  isReturn = false,
  currencyLabel,
  exchangeRate = 1,
  allowNegativeStock = false,
  onClose,
  onSelect,
  onOpenScanner,
}) => {
  const { products, openModal } = useApp();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('الكل');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [selectedIndex, setSelectedIndex] = useState<number>(0);
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedCategory('الكل');
      setOnlyAvailable(false);
      setSelectedIndex(0);
      setBlockedMsg(null);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [isOpen]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ['الكل', ...unique];
  }, [products]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (mode === 'sale' && !isReturn && p.isActive === false) return false;
      if (selectedCategory !== 'الكل' && p.category !== selectedCategory) return false;
      if (onlyAvailable && p.quantity <= 0) return false;
      if (!q) return true;
      const unitMatch = p.units?.some(
        (u) => u.barcode && u.barcode.toLowerCase().includes(q)
      );
      const extraMatch = p.additionalBarcodes?.some((b) =>
        b.toLowerCase().includes(q)
      );
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        Boolean(unitMatch) ||
        Boolean(extraMatch)
      );
    });
  }, [products, query, selectedCategory, onlyAvailable, mode, isReturn]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, selectedCategory, onlyAvailable]);

  if (!isOpen) return null;

  const selectedProduct = filtered[selectedIndex] || null;
  const safeRate = Math.max(0.01, exchangeRate || 1);

  const confirmPick = (prod: ProductItem | null) => {
    if (!prod) return;
    const isOut = prod.quantity <= 0;
    const isLocked = mode === 'sale' && !isReturn && !allowNegativeStock && isOut;
    if (isLocked) {
      setBlockedMsg(
        `حماية المخزن بالسالب مفعلة: لا يمكن اختيار "${prod.name}" لأن الكمية المتوفرة (${prod.quantity} ${prod.unit}) غير كافية.`
      );
      return;
    }
    setBlockedMsg(null);
    onSelect(prod);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(filtered.length - 1, prev + 1));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(0, prev - 1));
      return;
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const q = query.trim();
      if (q) {
        const exactBarcodeMatch = products.find(
          (p) =>
            p.barcode === q ||
            p.additionalBarcodes?.some((b) => b === q) ||
            p.units?.some((u) => u.barcode && u.barcode === q)
        );
        if (exactBarcodeMatch) {
          confirmPick(exactBarcodeMatch);
          return;
        }
      }
      if (selectedProduct) {
        confirmPick(selectedProduct);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
      >
        {/* Classic Onyx Lookup Title Bar */}
        <div className="px-3 py-2 bg-slate-800 dark:bg-slate-950 text-white flex items-center justify-between gap-2 border-b border-slate-700">
          <div className="flex items-center gap-2 text-xs font-extrabold">
            <ListChecks className="w-4 h-4 text-teal-400 shrink-0" />
            <span>قائمة الأصناف — البحث والاختيار</span>
            <span className="text-[10px] font-mono font-semibold text-slate-300 bg-slate-700/80 px-1.5 py-0.5 rounded tabular-nums">
              {filtered.length} صنف
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 cursor-pointer"
            aria-label="إغلاق قائمة الأصناف"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter Toolbar */}
        <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="relative flex-1 min-w-[180px]">
              <Search className="w-3.5 h-3.5 text-teal-600 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setBlockedMsg(null);
                }}
                onKeyDown={handleKeyDown}
                placeholder="ابحث برقم الصنف / الباركود أو الاسم..."
                className="w-full min-h-[38px] pr-8 pl-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="min-h-[38px] px-2.5 py-1.5 text-[11px] font-bold rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200"
              aria-label="تصنيف الصنف"
            >
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'الكل' ? 'كل التصنيفات' : cat}
                </option>
              ))}
            </select>

            {mode === 'sale' && (
              <label className="min-h-[38px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 dark:text-slate-300 cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="w-3.5 h-3.5 accent-teal-600 rounded"
                />
                <span>المتوفر فقط</span>
              </label>
            )}

            {onOpenScanner && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenScanner();
                }}
                className="min-h-[38px] px-2.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5 text-emerald-400" />
                <span className="hidden sm:inline">باركود</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose();
                openModal('newProduct');
              }}
              className="min-h-[38px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              title="تأسيس صنف جديد"
            >
              <PackagePlus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">صنف جديد</span>
            </button>
          </div>

          {blockedMsg && (
            <div
              role="alert"
              className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-[11px] font-bold flex items-center gap-2"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
              <span>{blockedMsg}</span>
            </div>
          )}
        </div>

        {/* Classic Onyx Grid Table: رقم الصنف | اسم الصنف | وحدة القياس | الكمية المتوفرة | السعر */}
        <div className="flex-1 overflow-auto max-h-[52vh]">
          {filtered.length === 0 ? (
            <div className="py-10 text-center space-y-2.5 px-4">
              <p className="text-xs font-bold text-slate-700 dark:text-slate-200">
                لا يوجد صنف يطابق "{query}" في دليل الأصناف.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  openModal('newProduct');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
              >
                <PackagePlus className="w-4 h-4" />
                <span>تأسيس صنف جديد الآن</span>
              </button>
            </div>
          ) : (
            <table className="w-full min-w-[540px] text-[11px] sm:text-xs text-right border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold border-b border-slate-300 dark:border-slate-700">
                <tr>
                  <th className="py-2 px-2.5 border-l border-slate-200 dark:border-slate-700 w-28 whitespace-nowrap">
                    رقم الصنف
                  </th>
                  <th className="py-2 px-2.5 border-l border-slate-200 dark:border-slate-700">
                    اسم الصنف
                  </th>
                  <th className="py-2 px-2.5 border-l border-slate-200 dark:border-slate-700 text-center w-24 whitespace-nowrap">
                    وحدة القياس
                  </th>
                  <th className="py-2 px-2.5 border-l border-slate-200 dark:border-slate-700 text-center w-28 whitespace-nowrap">
                    الكمية المتوفرة
                  </th>
                  <th className="py-2 px-2.5 border-l border-slate-200 dark:border-slate-700 text-center w-24 whitespace-nowrap">
                    {mode === 'sale' ? `تجزئة (${currencyLabel})` : `تكلفة (${currencyLabel})`}
                  </th>
                  <th className="py-2 px-2.5 text-center w-24 whitespace-nowrap">
                    جملة ({currencyLabel})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
                {filtered.map((prod, idx) => {
                  const isHighlighted = idx === selectedIndex;
                  const isOut = prod.quantity <= 0;
                  const isLocked = mode === 'sale' && !isReturn && !allowNegativeStock && isOut;
                  const basePriceYER = mode === 'sale' ? prod.salePrice : prod.costPrice;
                  const convertedPrice =
                    safeRate === 1
                      ? basePriceYER
                      : Math.round((basePriceYER / safeRate) * 100) / 100;
                  const wholesaleYER = prod.wholesalePrice || prod.salePrice;
                  const convertedWholesale =
                    safeRate === 1
                      ? wholesaleYER
                      : Math.round((wholesaleYER / safeRate) * 100) / 100;
                  const defaultUnitName = prod.units?.[0]?.name || prod.unit || 'حبة';

                  return (
                    <tr
                      key={prod.id}
                      onClick={() => {
                        setSelectedIndex(idx);
                        setBlockedMsg(null);
                      }}
                      onDoubleClick={() => {
                        setSelectedIndex(idx);
                        confirmPick(prod);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isHighlighted
                          ? 'bg-teal-100/80 dark:bg-teal-900/50 text-slate-950 dark:text-white font-bold'
                          : isLocked
                          ? 'bg-rose-50/40 dark:bg-rose-950/20 text-slate-500'
                          : 'odd:bg-white even:bg-slate-50/70 dark:odd:bg-slate-900 dark:even:bg-slate-800/35 hover:bg-teal-50/60 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <td className="py-2 px-2.5 border-l border-slate-200/70 dark:border-slate-800 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                        {prod.barcode || prod.id.slice(-6)}
                      </td>
                      <td className="py-2 px-2.5 border-l border-slate-200/70 dark:border-slate-800">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900 dark:text-white">
                            {prod.name}
                          </span>
                          {prod.units && prod.units.length > 1 && (
                            <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 px-1.5 py-0.5 rounded">
                              <Layers className="w-2.5 h-2.5" />
                              <span>{prod.units.length} وحدات</span>
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-2.5 border-l border-slate-200/70 dark:border-slate-800 text-center font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {defaultUnitName}
                      </td>
                      <td
                        className={`py-2 px-2.5 border-l border-slate-200/70 dark:border-slate-800 text-center font-mono font-bold tabular-nums whitespace-nowrap ${
                          isOut
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-teal-700 dark:text-teal-400'
                        }`}
                      >
                        {prod.quantity.toLocaleString('en-US')} {prod.unit}
                      </td>
                      <td className="py-2 px-2.5 border-l border-slate-200/70 dark:border-slate-800 text-center font-mono font-black tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {convertedPrice.toLocaleString('en-US')}
                      </td>
                      <td className="py-2 px-2.5 text-center font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400 whitespace-nowrap">
                        {convertedWholesale.toLocaleString('en-US')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* Classic Onyx Confirm / Cancel Footer Bar */}
        <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-semibold text-slate-600 dark:text-slate-300 truncate max-w-full sm:max-w-[55%]">
            {selectedProduct ? (
              <span>
                المحدد:{' '}
                <strong className="text-slate-900 dark:text-white">
                  {selectedProduct.name}
                </strong>{' '}
                <span className="font-mono text-[10px] text-slate-500">
                  ({selectedProduct.barcode})
                </span>
              </span>
            ) : (
              <span>اضغط على صف الصنف لتحديده ثم تأكيد الاختيار (أو نقر مزدوج)</span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={!selectedProduct}
              onClick={() => confirmPick(selectedProduct)}
              className="min-h-[40px] px-4 rounded-lg bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="w-4 h-4 shrink-0" />
              <span>تأكيد الاختيار</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
