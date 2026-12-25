import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Search,
  MoreVertical,
  Plus,
  X,
  Coins,
  History,
  Barcode,
  Layers,
  ChevronDown,
  Printer,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem } from '../../types';

interface OnyxProductsViewProps {
  onBack?: () => void;
  onOpenAdvancedWarehouse?: () => void;
  onOpenSalePrices?: () => void;
}

export const OnyxProductsView: React.FC<OnyxProductsViewProps> = ({
  onBack,
  onOpenAdvancedWarehouse,
  onOpenSalePrices,
}) => {
  const {
    products,
    warehouses,
    openModal,
    setActiveTab,
    activeAccountId,
    storeSettings,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [showCategoryMenu, setShowCategoryMenu] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const optionsMenuRef = useRef<HTMLDivElement>(null);
  const categoryMenuRef = useRef<HTMLTableCellElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(e.target as Node)) {
        setShowOptionsMenu(false);
      }
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(e.target as Node)) {
        setShowCategoryMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter products by accountId, category, and search query
  const scopedProducts = useMemo(() => {
    return products.filter((p) => !p.accountId || p.accountId === activeAccountId);
  }, [products, activeAccountId]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    scopedProducts.forEach((p) => {
      if (p.category && p.category.trim()) {
        set.add(p.category.trim());
      }
    });
    return ['all', ...Array.from(set)];
  }, [scopedProducts]);

  const filteredProducts = useMemo(() => {
    return scopedProducts.filter((p) => {
      const matchCategory = selectedCategory === 'all' || p.category === selectedCategory;
      const query = searchTerm.trim().toLowerCase();
      const matchSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.barcode.includes(query) ||
        (p.code && p.code.toLowerCase().includes(query)) ||
        (p.category && p.category.toLowerCase().includes(query));
      return matchCategory && matchSearch;
    });
  }, [scopedProducts, selectedCategory, searchTerm]);

  // Excel / CSV Export
  const handleExportExcel = () => {
    const headers = [
      'إسم الصنف',
      'كود الصنف',
      'الباركود',
      'مجموعة الصنف',
      'ك/الإفتتاحية',
      'الرصيد الفعلي',
      'الوحدة الأساسية',
      'تكلفة الوحدة',
      'سعر البيع',
      'المخزن',
      'ملاحظات',
    ];

    const rows = filteredProducts.map((p) => {
      const whName = warehouses.find((w) => w.id === p.warehouseId)?.name || 'مخزن الإنتاج التام';
      return [
        `"${p.name.replace(/"/g, '""')}"`,
        `"${p.code || ''}"`,
        `"${p.barcode || ''}"`,
        `"${(p.category || 'عام').replace(/"/g, '""')}"`,
        p.quantity || 0,
        p.quantity || 0,
        `"${p.unit || 'حبة'}"`,
        p.costPrice || 0,
        p.salePrice || 0,
        `"${whName}"`,
        `"${(p.notes || '').replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `tajer-items-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // PDF Export / Printable sheet
  const handleExportPdf = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>كشف الأصناف - ${storeSettings.storeName || 'تاجر سوفت'}</title>
        <style>
          body { font-family: 'Tajawal', sans-serif, system-ui; margin: 20px; color: #1e293b; }
          .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #00796B; padding-bottom: 10px; }
          .store-name { font-size: 20px; font-weight: bold; color: #00796B; }
          .title { font-size: 16px; font-weight: bold; margin-top: 4px; }
          .date { font-size: 12px; color: #64748b; margin-top: 4px; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
          th { background-color: #004d40; color: white; padding: 10px 8px; text-align: right; border: 1px solid #cbd5e1; }
          td { padding: 8px; border: 1px solid #e2e8f0; text-align: right; }
          tr:nth-child(even) { background-color: #f8fafc; }
          .num { font-family: monospace; font-weight: bold; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="store-name">${storeSettings.storeName || 'تاجر سوفت'}</div>
          <div class="title">كشف الأصناف والأسعار</div>
          <div class="date">تاريخ التقرير: ${new Date().toLocaleDateString('ar-YE')} | إجمالي الأصناف: ${filteredProducts.length}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 40px; text-align: center;">#</th>
              <th>إسم الصنف</th>
              <th>مجموعة الصنف</th>
              <th style="text-align: center;">ك/الإفتتاحية</th>
              <th style="text-align: center;">الوحدة</th>
              <th style="text-align: left;">تكلفة الوحدة</th>
              <th style="text-align: left;">سعر البيع</th>
            </tr>
          </thead>
          <tbody>
            ${filteredProducts
              .map(
                (p, idx) => `
              <tr>
                <td style="text-align: center;">${idx + 1}</td>
                <td><strong>${p.name}</strong></td>
                <td>${p.category || 'عام'}</td>
                <td style="text-align: center;" class="num">${p.quantity || 0}</td>
                <td style="text-align: center;">${p.unit || 'حبة'}</td>
                <td style="text-align: left;" class="num">${(p.costPrice || 0).toLocaleString()}</td>
                <td style="text-align: left;" class="num">${(p.salePrice || 0).toLocaleString()}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
        <script>
          window.onload = function() { window.print(); }
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  const handleRowClick = (product: ProductItem) => {
    openModal('newProduct', product);
  };

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else {
      setActiveTab('home');
    }
  };

  return (
    <div className="w-full min-h-[100dvh] bg-slate-100 dark:bg-slate-950 flex flex-col justify-between text-right overflow-x-hidden select-none">
      {/* 1. TOP HEADER (Teal #00796B exactly as Screenshot 1) */}
      <div className="sticky top-0 z-40 bg-[#00796B] text-white shadow-md">
        <div className="flex items-center justify-between px-3.5 py-3">
          {/* Back arrow + Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="رجوع"
              className="p-1 rounded-full hover:bg-black/10 active:scale-95 transition-colors cursor-pointer"
            >
              <ArrowRight className="w-6 h-6" />
            </button>
            <h1 className="text-xl font-bold tracking-wide">الأصناف</h1>
          </div>

          {/* Right Action Icons: Search, PDF, 3-dots */}
          <div className="flex items-center gap-2.5">
            {/* Search Icon */}
            <button
              type="button"
              onClick={() => setShowSearchInput((prev) => !prev)}
              aria-label="بحث في الأصناف"
              className="p-1.5 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
              title="بحث في الأصناف"
            >
              <Search className="w-5 h-5 text-white/90" />
            </button>

            {/* Red PDF Icon (Acrobat-style as in Screenshot 1) */}
            <button
              type="button"
              onClick={handleExportPdf}
              aria-label="تصدير كشف PDF"
              className="w-7 h-7 rounded-full bg-[#e53935] hover:bg-[#d32f2f] text-white flex items-center justify-center font-black text-[10px] shadow-sm transition-transform active:scale-90 cursor-pointer"
              title="طباعة وتصدير PDF"
            >
              <span className="font-sans font-black tracking-tighter">PDF</span>
            </button>

            {/* 3-dots Menu (⋮) */}
            <div className="relative" ref={optionsMenuRef}>
              <button
                type="button"
                onClick={() => setShowOptionsMenu((prev) => !prev)}
                aria-label="خيارات إضافية"
                className="p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
              >
                <MoreVertical className="w-6 h-6 text-white" />
              </button>

              {showOptionsMenu && (
                <div className="absolute left-0 top-full mt-2 w-56 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 text-right animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      setShowOptionsMenu(false);
                      openModal('newProduct', null);
                    }}
                    className="w-full px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer font-bold"
                  >
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>إضافة صنف جديد</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowOptionsMenu(false);
                      onOpenSalePrices?.();
                    }}
                    className="w-full px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer font-bold"
                  >
                    <Coins className="w-4 h-4 text-amber-500" />
                    <span>أسعار البيع</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowOptionsMenu(false);
                      if (scopedProducts[0]) {
                        openModal('barcodeLabel', scopedProducts[0]);
                      }
                    }}
                    className="w-full px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer font-bold"
                  >
                    <Barcode className="w-4 h-4 text-indigo-600" />
                    <span>طباعة باركود الصنف</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowOptionsMenu(false);
                      handleExportExcel();
                    }}
                    className="w-full px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer font-bold"
                  >
                    <div className="w-4 h-4 rounded bg-[#2e7d32] text-white flex items-center justify-center text-[9px] font-bold">X</div>
                    <span>تصدير إلى Excel / CSV</span>
                  </button>

                  {onOpenAdvancedWarehouse && (
                    <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setShowOptionsMenu(false);
                          onOpenAdvancedWarehouse();
                        }}
                        className="w-full px-4 py-2 text-xs text-[#00796B] dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer font-bold"
                      >
                        <Layers className="w-4 h-4" />
                        <span>أدوات المخازن المتقدمة</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline Search Bar (Expands smoothly when search icon clicked) */}
        {showSearchInput && (
          <div className="px-3.5 pb-2.5 pt-0 animate-in fade-in">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث بالاسم أو الباركود أو المجموعة..."
                className="w-full px-3.5 py-1.5 pl-8 rounded-lg bg-white/15 text-white placeholder-white/70 text-xs focus:outline-none focus:bg-white focus:text-slate-900 border border-white/20 transition-all"
                autoFocus
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-white/80 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. MAIN 4-COLUMN TABLE (Screenshot 1: إسم الصنف | مجموعة الصنف | ك/الإفتتاحية | تكلفة الوحدة) */}
      <div className="flex-1 overflow-x-hidden overflow-y-auto">
        <table className="w-full text-right border-collapse select-none">
          {/* Table Header: Darker Teal #004d40 */}
          <thead className="sticky top-0 z-20 bg-[#004d40] text-white text-xs sm:text-sm font-bold shadow-xs">
            <tr>
              {/* إسم الصنف */}
              <th className="py-3 px-3 w-[40%] text-right font-bold truncate">
                إسم الصنف
              </th>

              {/* مجموعة الصنف with dropdown filter arrow */}
              <th className="py-3 px-2 w-[28%] text-right relative" ref={categoryMenuRef}>
                <button
                  type="button"
                  onClick={() => setShowCategoryMenu((prev) => !prev)}
                  className="inline-flex items-center gap-1 font-bold hover:text-teal-200 transition-colors cursor-pointer"
                  title="فلترة حسب المجموعة"
                >
                  <span className="truncate">
                    {selectedCategory === 'all' ? 'مجموعة الصنف' : selectedCategory}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-80" />
                </button>

                {/* Category filter dropdown */}
                {showCategoryMenu && (
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-slate-900 rounded-xl shadow-xl border border-slate-200 dark:border-slate-800 py-1 z-30 text-right text-xs text-slate-800 dark:text-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory('all');
                        setShowCategoryMenu(false);
                      }}
                      className={`w-full px-3 py-2 text-right hover:bg-teal-50 dark:hover:bg-slate-800 font-bold ${
                        selectedCategory === 'all' ? 'text-[#00796B] dark:text-teal-400 bg-teal-50/50' : ''
                      }`}
                    >
                      كافة المجموعات (الكل)
                    </button>
                    {categories
                      .filter((c) => c !== 'all')
                      .map((cat) => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat);
                            setShowCategoryMenu(false);
                          }}
                          className={`w-full px-3 py-2 text-right hover:bg-teal-50 dark:hover:bg-slate-800 truncate ${
                            selectedCategory === cat ? 'text-[#00796B] dark:text-teal-400 font-bold bg-teal-50/50' : ''
                          }`}
                        >
                          {cat}
                        </button>
                      ))}
                  </div>
                )}
              </th>

              {/* ك/الإفتتاحية */}
              <th className="py-3 px-2 w-[16%] text-center font-bold truncate">
                ك/الإفتتاحية
              </th>

              {/* تكلفة الوحدة */}
              <th className="py-3 px-3 w-[16%] text-center font-bold truncate">
                تكلفة الوحدة
              </th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
            {filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-14 text-center text-slate-400 dark:text-slate-500">
                  <div className="space-y-2">
                    <p className="font-bold text-sm text-slate-600 dark:text-slate-400">
                      {products.length === 0
                        ? 'دليل الأصناف فارغ حالياً'
                        : 'لا توجد أصناف مطابقة للبحث'}
                    </p>
                    <p className="text-xs text-slate-400">
                      اضغط على زر (+) في الأسفل لإضافة صنف جديد
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredProducts.map((p, idx) => (
                <tr
                  key={p.id}
                  onClick={() => handleRowClick(p)}
                  className={`hover:bg-teal-50/50 dark:hover:bg-slate-800/60 active:bg-teal-100/60 transition-colors cursor-pointer ${
                    idx % 2 === 1 ? 'bg-slate-50/40 dark:bg-slate-850/40' : ''
                  }`}
                >
                  {/* إسم الصنف */}
                  <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {p.name}
                  </td>

                  {/* مجموعة الصنف */}
                  <td className="py-3 px-2 text-slate-600 dark:text-slate-300 truncate">
                    {p.category || 'عام'}
                  </td>

                  {/* ك/الإفتتاحية */}
                  <td className="py-3 px-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {p.quantity ?? 0}
                  </td>

                  {/* تكلفة الوحدة */}
                  <td className="py-3 px-3 text-center font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {p.costPrice ?? 0}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* 3. FIXED BOTTOM BAR (Screenshot 1: Teal Bar with Excel icon and Circular (+) Button) */}
      <div className="sticky bottom-0 z-30 bg-[#00796B] px-4 py-2.5 shadow-lg border-t border-teal-700/40">
        <div className="max-w-md mx-auto flex items-center justify-between relative min-h-[48px]">
          {/* Green Excel Icon Button (Left side as in Screenshot 1) */}
          <button
            type="button"
            onClick={handleExportExcel}
            aria-label="تصدير إلى ملف Excel"
            className="w-10 h-10 rounded-full bg-[#2e7d32] hover:bg-[#1b5e20] active:scale-90 text-white flex items-center justify-center shadow-md transition-transform cursor-pointer"
            title="تصدير إكسل (Excel / CSV)"
          >
            <div className="flex items-center justify-center font-sans font-black text-sm">
              X
            </div>
          </button>

          {/* Prominent Circular (+) Button in Center (Screenshot 1) */}
          <button
            type="button"
            onClick={() => openModal('newProduct', null)}
            aria-label="إضافة صنف جديد"
            className="w-12 h-12 rounded-full bg-white hover:bg-slate-100 active:scale-95 text-[#00796B] flex items-center justify-center shadow-xl transition-transform cursor-pointer border-2 border-[#004d40]"
            title="إضافة صنف جديد"
          >
            <Plus className="w-7 h-7 stroke-[3]" />
          </button>

          {/* Empty spacer on right for balanced flex alignment */}
          <div className="w-10" />
        </div>
      </div>
    </div>
  );
};
