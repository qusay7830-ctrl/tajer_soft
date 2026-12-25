import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  ArrowRight,
  Search,
  MoreVertical,
  Plus,
  X,
  ChevronDown,
  ChevronUp,
  Coins,
  FileSpreadsheet,
  Layers,
  AlertTriangle,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem, SalePriceRecord, ProductUnitOption } from '../../types';

interface OnyxSalePricesViewProps {
  onBack?: () => void;
  onOpenAdvancedWarehouse?: () => void;
}

export const OnyxSalePricesView: React.FC<OnyxSalePricesViewProps> = ({
  onBack,
  onOpenAdvancedWarehouse,
}) => {
  const {
    products,
    updateProduct,
    activeAccountId,
    storeSettings,
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [showSearchInput, setShowSearchInput] = useState(false);
  const [showOptionsMenu, setShowOptionsMenu] = useState(false);
  const optionsMenuRef = useRef<HTMLDivElement>(null);

  // Expanded rows state (keyed by record id)
  const [expandedRows, setExpandedRows] = useState<Record<string, boolean>>({});

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<ProductItem | null>(null);
  const [selectedUnitName, setSelectedUnitName] = useState<string>('حبة');
  const [enteredSalePrice, setEnteredSalePrice] = useState<string>('');
  const [selectedCurrency, setSelectedCurrency] = useState<'YER' | 'USD' | 'SAR'>('YER');
  const [showProductDropdown, setShowProductDropdown] = useState(false);
  const [productSearchQuery, setProductSearchQuery] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const productDropdownRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (optionsMenuRef.current && !optionsMenuRef.current.contains(e.target as Node)) {
        setShowOptionsMenu(false);
      }
      if (productDropdownRef.current && !productDropdownRef.current.contains(e.target as Node)) {
        setShowProductDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter products scoped to current active account
  const scopedProducts = useMemo(() => {
    return products.filter((p) => !p.accountId || p.accountId === activeAccountId);
  }, [products, activeAccountId]);

  // Storage key for account-isolated sale price records
  const storageKey = `tajer_${activeAccountId}_sale_prices`;

  // Persistent sale price records state
  const [priceRecords, setPriceRecords] = useState<SalePriceRecord[]>(() => {
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.warn('Error reading stored sale prices', e);
    }

    // Seed initial price records from scoped products
    const initialList: SalePriceRecord[] = [];
    const today = new Date().toISOString().split('T')[0];

    scopedProducts.forEach((p) => {
      const baseCost = p.costPrice || 0;
      const baseSale = p.salePrice || 0;
      const baseUnit = p.unit || 'حبة';

      // 1. Base unit record
      initialList.push({
        id: `sp-${p.id}-base`,
        productId: p.id,
        productName: p.name,
        unitName: baseUnit,
        conversionFactor: 1,
        salePrice: baseSale,
        costPrice: baseCost,
        currency: 'YER',
        date: p.productionDate || today,
        accountId: activeAccountId,
        barcode: p.barcode,
      });

      // 2. Extra units records
      if (p.units && p.units.length > 0) {
        p.units
          .filter((u) => !u.isDefault && u.name !== baseUnit)
          .forEach((u) => {
            const factor = u.conversionFactor || 1;
            const uCost = u.costPrice && u.costPrice > 0 ? u.costPrice : Math.round(baseCost * factor * 100) / 100;
            const uSale = u.price && u.price > 0 ? u.price : Math.round(baseSale * factor);
            initialList.push({
              id: `sp-${p.id}-${u.name}`,
              productId: p.id,
              productName: p.name,
              unitName: u.name,
              conversionFactor: factor,
              salePrice: uSale,
              costPrice: uCost,
              currency: 'YER',
              date: p.productionDate || today,
              accountId: activeAccountId,
              barcode: u.barcode || p.barcode,
            });
          });
      }
    });

    return initialList;
  });

  // Sync to localStorage
  const savePriceRecords = (records: SalePriceRecord[]) => {
    setPriceRecords(records);
    try {
      localStorage.setItem(storageKey, JSON.stringify(records));
    } catch (e) {
      console.warn('Failed to save sale prices to localStorage', e);
    }
  };

  // Keep price records in sync with scopedProducts automatically
  useEffect(() => {
    if (scopedProducts.length === 0) return;
    setPriceRecords((prev) => {
      let changed = false;
      const copy = [...prev];
      const today = new Date().toISOString().split('T')[0];

      scopedProducts.forEach((p) => {
        const baseUnit = p.unit || 'حبة';
        const baseCost = p.costPrice || 0;
        const baseSale = p.salePrice || 0;
        const baseId = `sp-${p.id}-base`;

        const existingBase = copy.find((r) => r.productId === p.id && r.unitName === baseUnit);
        if (!existingBase) {
          copy.push({
            id: baseId,
            productId: p.id,
            productName: p.name,
            unitName: baseUnit,
            conversionFactor: 1,
            salePrice: baseSale,
            costPrice: baseCost,
            currency: 'YER',
            date: p.productionDate || today,
            accountId: activeAccountId,
            barcode: p.barcode,
          });
          changed = true;
        }

        if (p.units && p.units.length > 0) {
          p.units
            .filter((u) => !u.isDefault && u.name !== baseUnit)
            .forEach((u) => {
              const existingSub = copy.find((r) => r.productId === p.id && r.unitName === u.name);
              if (!existingSub) {
                const factor = u.conversionFactor || 1;
                const uCost = u.costPrice && u.costPrice > 0 ? u.costPrice : Math.round(baseCost * factor * 100) / 100;
                const uSale = u.price && u.price > 0 ? u.price : Math.round(baseSale * factor);
                copy.push({
                  id: `sp-${p.id}-${u.name}`,
                  productId: p.id,
                  productName: p.name,
                  unitName: u.name,
                  conversionFactor: factor,
                  salePrice: uSale,
                  costPrice: uCost,
                  currency: 'YER',
                  date: p.productionDate || today,
                  accountId: activeAccountId,
                  barcode: u.barcode || p.barcode,
                });
                changed = true;
              }
            });
        }
      });

      if (changed) {
        try {
          localStorage.setItem(storageKey, JSON.stringify(copy));
        } catch (e) {
          console.warn('Sync failed', e);
        }
        return copy;
      }
      return prev;
    });
  }, [scopedProducts, activeAccountId, storageKey]);

  // Filtered price records by search
  const filteredRecords = useMemo(() => {
    if (!searchTerm.trim()) return priceRecords;
    const q = searchTerm.trim().toLowerCase();
    return priceRecords.filter(
      (r) =>
        r.productName.toLowerCase().includes(q) ||
        r.unitName.toLowerCase().includes(q) ||
        (r.barcode && r.barcode.toLowerCase().includes(q))
    );
  }, [priceRecords, searchTerm]);

  // Toggle row expansion
  const toggleRow = (id: string) => {
    setExpandedRows((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  // Open Add Price Modal
  const handleOpenAddModal = (presetProduct?: ProductItem, presetUnitName?: string) => {
    const prod = presetProduct || scopedProducts[0] || null;
    setSelectedProduct(prod);

    const initialUnit = presetUnitName || prod?.unit || 'حبة';
    setSelectedUnitName(initialUnit);

    // Initial price & currency
    if (prod) {
      const matchedOpt = prod.units?.find((u) => u.name === initialUnit);
      if (matchedOpt && matchedOpt.price > 0) {
        setEnteredSalePrice(String(matchedOpt.price));
      } else if (prod.salePrice > 0) {
        setEnteredSalePrice(String(prod.salePrice));
      } else {
        setEnteredSalePrice('');
      }
    } else {
      setEnteredSalePrice('');
    }

    setSelectedCurrency('YER');
    setFormError(null);
    setShowProductDropdown(false);
    setIsModalOpen(true);
  };

  // When user selects a product in modal
  const handleSelectProduct = (prod: ProductItem) => {
    setSelectedProduct(prod);
    const defUnit = prod.unit || 'حبة';
    setSelectedUnitName(defUnit);

    const matchedOpt = prod.units?.find((u) => u.name === defUnit);
    if (matchedOpt && matchedOpt.price > 0) {
      setEnteredSalePrice(String(matchedOpt.price));
    } else {
      setEnteredSalePrice(prod.salePrice > 0 ? String(prod.salePrice) : '');
    }

    setShowProductDropdown(false);
    setFormError(null);
  };

  // Available units for the currently selected product (only actual defined units!)
  const availableUnitsForProduct = useMemo((): { name: string; conversionFactor: number }[] => {
    if (!selectedProduct) return [{ name: 'حبة', conversionFactor: 1 }];
    const list: { name: string; conversionFactor: number }[] = [];
    const baseUnit = selectedProduct.unit || 'حبة';
    list.push({ name: baseUnit, conversionFactor: 1 });

    if (selectedProduct.units && selectedProduct.units.length > 0) {
      selectedProduct.units.forEach((u) => {
        if (u.name && u.name !== baseUnit && !list.some((item) => item.name === u.name)) {
          list.push({ name: u.name, conversionFactor: u.conversionFactor || 1 });
        }
      });
    }

    return list;
  }, [selectedProduct]);

  // Cycle to next unit on clicking unit label
  const handleCycleUnit = () => {
    if (availableUnitsForProduct.length <= 1) return;
    const currentIndex = availableUnitsForProduct.findIndex((u) => u.name === selectedUnitName);
    const nextIndex = (currentIndex + 1) % availableUnitsForProduct.length;
    const nextUnit = availableUnitsForProduct[nextIndex];
    setSelectedUnitName(nextUnit.name);

    // Update suggested price for next unit
    if (selectedProduct) {
      const matchedOpt = selectedProduct.units?.find((u) => u.name === nextUnit.name);
      if (matchedOpt && matchedOpt.price > 0) {
        setEnteredSalePrice(String(matchedOpt.price));
      } else {
        const factor = nextUnit.conversionFactor || 1;
        setEnteredSalePrice(String(Math.round(selectedProduct.salePrice * factor)));
      }
    }
  };

  // Calculate dynamic unit cost
  const calculatedUnitCost = useMemo(() => {
    if (!selectedProduct) return 0;
    const baseCost = selectedProduct.costPrice || 0;
    const activeUnitObj = availableUnitsForProduct.find((u) => u.name === selectedUnitName);
    const factor = activeUnitObj ? activeUnitObj.conversionFactor : 1;

    // Check if the unit has custom costPrice
    const matchedOpt = selectedProduct.units?.find((u) => u.name === selectedUnitName);
    if (matchedOpt && matchedOpt.costPrice && matchedOpt.costPrice > 0) {
      return matchedOpt.costPrice;
    }

    return Math.round(baseCost * factor * 1000) / 1000;
  }, [selectedProduct, selectedUnitName, availableUnitsForProduct]);

  // Save Sale Price
  const handleSavePrice = () => {
    if (!selectedProduct) {
      setFormError('يرجى اختيار الصنف أولاً');
      return;
    }

    const priceNum = parseFloat(enteredSalePrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError('يرجى إدخال سعر بيع صحيح');
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    const activeUnitObj = availableUnitsForProduct.find((u) => u.name === selectedUnitName);
    const factor = activeUnitObj ? activeUnitObj.conversionFactor : 1;

    // 1. Update product in AppContext so POS immediately uses it
    const isBase = selectedUnitName === (selectedProduct.unit || 'حبة');
    let updatedUnits: ProductUnitOption[] = selectedProduct.units ? [...selectedProduct.units] : [];
    let updatedSalePrice = selectedProduct.salePrice;

    if (isBase) {
      // update base salePrice
      updatedSalePrice = priceNum;
      if (updatedUnits.length > 0) {
        updatedUnits = updatedUnits.map((u) => (u.isDefault ? { ...u, price: priceNum } : u));
      }
    } else {
      // update or insert extra unit price
      const existingIdx = updatedUnits.findIndex((u) => u.name === selectedUnitName);
      if (existingIdx >= 0) {
        updatedUnits[existingIdx] = {
          ...updatedUnits[existingIdx],
          price: priceNum,
        };
      } else {
        updatedUnits.push({
          id: `u-${Date.now()}-${updatedUnits.length + 1}`,
          name: selectedUnitName,
          conversionFactor: factor,
          costPrice: calculatedUnitCost,
          price: priceNum,
        });
      }
    }

    const updatedProduct: ProductItem = {
      ...selectedProduct,
      units: updatedUnits,
      salePrice: updatedSalePrice,
    };
    updateProduct(updatedProduct);

    // 2. Create or update sale price record
    const recordId = `sp-${selectedProduct.id}-${selectedUnitName}`;
    const newRecord: SalePriceRecord = {
      id: recordId,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      unitName: selectedUnitName,
      conversionFactor: factor,
      salePrice: priceNum,
      costPrice: calculatedUnitCost,
      currency: selectedCurrency,
      date: today,
      accountId: activeAccountId,
      barcode: selectedProduct.barcode,
    };

    const nextRecords = [newRecord, ...priceRecords.filter((r) => r.id !== recordId)];
    savePriceRecords(nextRecords);

    // 3. Feedback and close
    setIsModalOpen(false);
    setToastMessage(`تم حفظ سعر بيع (${selectedProduct.name} - ${selectedUnitName}) بنجاح.`);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // PDF Export
  const handleExportPdf = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
        <head>
          <meta charset="utf-8" />
          <title>قائمة أسعار البيع - تاجر سوفت</title>
          <style>
            body { font-family: system-ui, -apple-system, sans-serif; padding: 24px; direction: rtl; color: #1e293b; }
            .header { text-align: center; border-bottom: 2px solid #00796B; padding-bottom: 12px; margin-bottom: 20px; }
            h1 { font-size: 20px; color: #00796B; margin: 0 0 6px 0; }
            p { font-size: 12px; color: #64748b; margin: 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 14px; font-size: 12px; }
            th { background-color: #004d40; color: white; padding: 8px 10px; text-align: right; }
            td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; }
            tr:nth-child(even) { background-color: #f8fafc; }
            .cost { font-family: monospace; font-weight: bold; }
            .price { font-family: monospace; font-weight: bold; color: #00796B; }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>قائمة أسعار البيع الرسمية</h1>
            <p>تاريخ الكشف: ${new Date().toLocaleDateString('ar-EG')} | المتجر: ${storeSettings.storeName || 'تاجر سوفت'}</p>
          </div>
          <table>
            <thead>
              <tr>
                <th style="width: 40%;">إسم الصنف</th>
                <th style="width: 25%; text-align: center;">سعر البيع</th>
                <th style="width: 18%; text-align: center;">التكلفة</th>
                <th style="width: 17%; text-align: center;">تاريخ السعر</th>
              </tr>
            </thead>
            <tbody>
              ${filteredRecords
                .map(
                  (r) => `
                <tr>
                  <td><strong>${r.productName}</strong> - ${r.unitName}</td>
                  <td style="text-align: center;" class="price">${r.salePrice.toLocaleString('en-US')} ${r.currency || 'YER'}</td>
                  <td style="text-align: center;" class="cost">${Number(r.costPrice.toFixed(2)).toLocaleString('en-US')}</td>
                  <td style="text-align: center;">${r.date}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
          <script>
            window.onload = function() { window.print(); };
          </script>
        </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  // Excel / CSV Export
  const handleExportExcel = () => {
    const headers = ['إسم الصنف', 'الوحدة', 'سعر البيع', 'العملة', 'التكلفة', 'تاريخ السعر', 'الباركود'];
    const rows = filteredRecords.map((r) => [
      `"${r.productName.replace(/"/g, '""')}"`,
      `"${r.unitName}"`,
      r.salePrice,
      `"${r.currency || 'YER'}"`,
      r.costPrice,
      `"${r.date}"`,
      `"${r.barcode || ''}"`,
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `tajer-sale-prices-${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 select-none overflow-x-hidden">
      {/* Toast Notice */}
      {toastMessage && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-60 bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xl flex items-center gap-2 animate-in fade-in slide-in-from-top-3">
          <Check className="w-4 h-4 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. TOP HEADER (Teal #00796B - Screenshot 1, 2, 3, 4) */}
      <div className="sticky top-0 z-30 bg-[#00796B] text-white shadow-md">
        <div className="flex items-center justify-between px-3.5 py-3">
          {/* Right: Back Arrow + Title */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onBack}
              aria-label="الرجوع"
              className="p-1.5 -mr-1.5 rounded-full hover:bg-black/10 active:scale-95 transition-transform cursor-pointer"
              title="الرجوع"
            >
              <ArrowRight className="w-6 h-6 text-white" />
            </button>
            <h1 className="text-base sm:text-lg font-black tracking-tight text-white select-none">
              أسعار البيع
            </h1>
          </div>

          {/* Left: Search 🔍, Red PDF 📄, 3-dots ⋮ */}
          <div className="flex items-center gap-2">
            {/* Search Icon */}
            <button
              type="button"
              onClick={() => setShowSearchInput((prev) => !prev)}
              aria-label="بحث في الأسعار"
              className="p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
              title="بحث"
            >
              <Search className="w-5 h-5 text-white" />
            </button>

            {/* Red Circular PDF Icon */}
            <button
              type="button"
              onClick={handleExportPdf}
              aria-label="تصدير كشف الأسعار PDF"
              className="w-7 h-7 rounded-full bg-[#e53935] hover:bg-[#d32f2f] text-white flex items-center justify-center font-black text-[10px] shadow-xs transition-transform active:scale-90 cursor-pointer"
              title="تصدير وطباعة PDF"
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
                <div className="absolute left-0 top-full mt-2 w-52 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-50 text-right animate-in fade-in zoom-in-95">
                  <button
                    type="button"
                    onClick={() => {
                      setShowOptionsMenu(false);
                      handleOpenAddModal();
                    }}
                    className="w-full px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer font-bold"
                  >
                    <Plus className="w-4 h-4 text-emerald-600" />
                    <span>إضافة سعر بيع</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowOptionsMenu(false);
                      handleExportExcel();
                    }}
                    className="w-full px-4 py-2.5 text-xs text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2.5 cursor-pointer font-bold"
                  >
                    <FileSpreadsheet className="w-4 h-4 text-[#2e7d32]" />
                    <span>تصدير إلى Excel / CSV</span>
                  </button>

                  {onBack && (
                    <div className="pt-1 mt-1 border-t border-slate-100 dark:border-slate-800">
                      <button
                        type="button"
                        onClick={() => {
                          setShowOptionsMenu(false);
                          onBack();
                        }}
                        className="w-full px-4 py-2 text-xs text-[#00796B] dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer font-bold"
                      >
                        <Layers className="w-4 h-4" />
                        <span>شاشة الأصناف الرئيسية</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Inline Search Bar */}
        {showSearchInput && (
          <div className="px-3.5 pb-2.5 pt-0 animate-in fade-in">
            <div className="relative">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="ابحث باسم الصنف أو الوحدة..."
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

      {/* 2. TABLE HEADERS (Darker Teal #004d40 - Screenshot 1: إسم الصنف | سعر البيع | التكلفة | تاريخ السعر) */}
      <div className="flex-1 overflow-x-hidden overflow-y-auto">
        <table className="w-full text-right border-collapse select-none">
          {/* Header Row */}
          <thead className="sticky top-0 z-20 bg-[#004d40] text-white text-xs sm:text-sm font-bold shadow-xs">
            <tr>
              {/* إسم الصنف (Underlined in screenshot) */}
              <th className="py-3 px-3 w-[40%] text-right font-bold truncate">
                <span className="underline decoration-slate-300 underline-offset-2">إسم الصنف</span>
              </th>

              {/* سعر البيع */}
              <th className="py-3 px-2 w-[24%] text-center font-bold truncate border-r border-teal-800/60">
                سعر البيع
              </th>

              {/* التكلفة */}
              <th className="py-3 px-2 w-[18%] text-center font-bold truncate border-r border-teal-800/60">
                التكلفة
              </th>

              {/* تاريخ السعر */}
              <th className="py-3 px-3 w-[18%] text-center font-bold truncate border-r border-teal-800/60">
                تاريخ السعر
              </th>
            </tr>
          </thead>

          {/* Table Body */}
          <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-16 text-center text-slate-400">
                  <div className="space-y-2">
                    <p className="font-bold text-sm text-slate-600 dark:text-slate-400">
                      لا توجد أسعار بيع مسجلة بعد
                    </p>
                    <p className="text-xs text-slate-400">
                      اضغط على زر (+) في الأسفل لإضافة سعر بيع جديد
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              filteredRecords.map((r, idx) => {
                const isExpanded = Boolean(expandedRows[r.id]);
                const displayName = `${r.productName}-${r.unitName}`;

                return (
                  <React.Fragment key={r.id}>
                    {/* Main Row */}
                    <tr
                      className={`hover:bg-teal-50/50 dark:hover:bg-slate-800/60 transition-colors ${
                        idx % 2 === 1 ? 'bg-slate-50/40 dark:bg-slate-850/40' : ''
                      }`}
                    >
                      {/* 1. إسم الصنف + Circular (+) or (^) Expand Icon */}
                      <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="truncate">{displayName}</span>

                          {/* Blue circular (+) or (^) icon matching screenshot */}
                          <button
                            type="button"
                            onClick={() => toggleRow(r.id)}
                            className="w-5 h-5 rounded-full border-2 border-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 text-sky-600 flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
                            title={isExpanded ? 'طي التفاصيل' : 'عرض التفاصيل'}
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 stroke-[2.5]" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                            )}
                          </button>
                        </div>
                      </td>

                      {/* 2. سعر البيع (e.g. 4,880YER) */}
                      <td
                        onClick={() => {
                          const prod = scopedProducts.find((p) => p.id === r.productId);
                          handleOpenAddModal(prod, r.unitName);
                        }}
                        className="py-3 px-2 text-center font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums cursor-pointer hover:text-[#00796B]"
                        title="انقر لتعديل السعر"
                      >
                        {r.salePrice.toLocaleString('en-US')}{r.currency || 'YER'}
                      </td>

                      {/* 3. التكلفة (e.g. 4579.96) */}
                      <td className="py-3 px-2 text-center font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {Number(r.costPrice.toFixed(2)).toLocaleString('en-US')}
                      </td>

                      {/* 4. تاريخ السعر (e.g. 2026-12-21) */}
                      <td className="py-3 px-3 text-center font-mono text-[11px] text-slate-600 dark:text-slate-400">
                        {r.date}
                      </td>
                    </tr>

                    {/* Expanded Detail Row (Matching Screenshot 1 & 3: Light Blue/Grey Subrow) */}
                    {isExpanded && (
                      <tr className="bg-sky-50/70 dark:bg-slate-800/80 border-t border-sky-100 dark:border-slate-700 text-xs animate-in fade-in">
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300 font-medium">
                          <div className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" />
                            <span className="truncate">{displayName}</span>
                          </div>
                        </td>

                        <td className="py-2.5 px-2 text-center font-mono font-bold text-[#00796B] dark:text-teal-400">
                          {r.salePrice.toLocaleString('en-US')}{r.currency || 'YER'}
                        </td>

                        <td className="py-2.5 px-2 text-center text-slate-500 font-mono">
                          {r.conversionFactor > 1 ? `معامل: ${r.conversionFactor}` : 'وحدة أساسية'}
                        </td>

                        <td className="py-2.5 px-3 text-center">
                          <button
                            type="button"
                            onClick={() => {
                              const prod = scopedProducts.find((p) => p.id === r.productId);
                              handleOpenAddModal(prod, r.unitName);
                            }}
                            className="px-2 py-0.5 rounded-md bg-teal-600 hover:bg-teal-700 text-white font-bold text-[10px] cursor-pointer shadow-xs"
                          >
                            تعديل السعر
                          </button>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 3. STICKY BOTTOM BAR (Teal #00796B with Center Circular (+) Button - Screenshot 1, 2, 3, 4) */}
      <div className="sticky bottom-0 z-30 bg-[#00796B] px-4 py-2.5 shadow-lg border-t border-teal-700/40">
        <div className="max-w-md mx-auto flex items-center justify-center min-h-[48px]">
          <button
            type="button"
            onClick={() => handleOpenAddModal()}
            aria-label="إضافة سعر بيع جديد"
            className="w-12 h-12 rounded-full bg-white hover:bg-slate-100 active:scale-95 text-[#00796B] flex items-center justify-center shadow-xl transition-transform cursor-pointer border-2 border-[#004d40]"
            title="إضافة سعر بيع جديد"
          >
            <Plus className="w-7 h-7 stroke-[3]" />
          </button>
        </div>
      </div>

      {/* 4. MODAL «إضافة سعر بيع» (Matching Screenshot 1, 2, 3, 4 Exactly!) */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 select-none animate-in fade-in overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-[340px] sm:max-w-sm p-4 text-right space-y-3.5 relative max-h-[92dvh] overflow-y-auto">
            
            {formError && (
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* Field 1: حقل «إسم الصنف» مع زر مسح (×) وسهم قائمة منسدلة داخل دائرة داكنة (▼) */}
            <div className="relative" ref={productDropdownRef}>
              <div
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-2 py-1.5 flex items-center justify-between min-h-[42px] cursor-pointer"
                onClick={() => setShowProductDropdown((prev) => !prev)}
              >
                {/* Left: Dark Circle with down arrow (▼) */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowProductDropdown((prev) => !prev);
                  }}
                  className="w-6 h-6 rounded-full bg-slate-700 hover:bg-slate-800 text-white flex items-center justify-center text-[10px] shrink-0 cursor-pointer shadow-xs"
                  title="اختيار الصنف"
                >
                  <ChevronDown className="w-3.5 h-3.5 stroke-[3]" />
                </button>

                {/* Center / Right: Product Name or Placeholder + (x) Clear Button */}
                <div className="flex-1 flex items-center justify-center gap-1.5 px-2">
                  {selectedProduct && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedProduct(null);
                        setEnteredSalePrice('');
                      }}
                      className="w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 flex items-center justify-center text-[10px] hover:bg-slate-300 cursor-pointer"
                      title="مسح"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}

                  <span
                    className={`text-xs font-bold text-center truncate ${
                      selectedProduct
                        ? 'text-slate-900 dark:text-white'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {selectedProduct ? selectedProduct.name : 'إسم الصنف'}
                  </span>
                </div>
              </div>

              {/* Product Dropdown Menu */}
              {showProductDropdown && (
                <div className="absolute right-0 left-0 top-full mt-1 bg-white dark:bg-slate-900 rounded-xl shadow-2xl border border-slate-200 dark:border-slate-800 py-1.5 z-40 max-h-56 overflow-y-auto text-xs">
                  <div className="px-2 pb-1.5 border-b border-slate-100 dark:border-slate-800">
                    <input
                      type="text"
                      value={productSearchQuery}
                      onChange={(e) => setProductSearchQuery(e.target.value)}
                      placeholder="ابحث لاختيار صنف مسجل..."
                      className="w-full px-2.5 py-1 text-xs rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:border-[#00796B]"
                      autoFocus
                    />
                  </div>

                  {scopedProducts
                    .filter((p) =>
                      !productSearchQuery.trim()
                        ? true
                        : p.name.toLowerCase().includes(productSearchQuery.toLowerCase()) ||
                          p.barcode.includes(productSearchQuery)
                    )
                    .map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectProduct(p)}
                        className={`w-full px-3 py-2 text-right hover:bg-teal-50 dark:hover:bg-slate-800 flex items-center justify-between font-bold cursor-pointer ${
                          selectedProduct?.id === p.id ? 'text-[#00796B] bg-teal-50/50' : 'text-slate-800 dark:text-slate-200'
                        }`}
                      >
                        <span className="truncate">{p.name}</span>
                        <span className="text-[10px] text-slate-400 font-mono">{p.unit}</span>
                      </button>
                    ))}
                </div>
              )}
            </div>

            {/* Field 2: حقل «سعر البيع» وبجانبه على اليسار اسم الوحدة المختارة (حبة / نص / كرتون) */}
            <div>
              <div className="flex items-center gap-2">
                {/* Left: Unit Label / Toggle Button (Screenshots 1, 3, 4: نص / حبة / كرتون) */}
                <div className="w-12 shrink-0 text-center">
                  <button
                    type="button"
                    onClick={handleCycleUnit}
                    className="text-xs font-bold text-slate-800 dark:text-slate-200 hover:text-[#00796B] dark:hover:text-teal-400 transition-colors cursor-pointer select-none py-1 px-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800"
                    title={
                      availableUnitsForProduct.length > 1
                        ? 'انقر للتبديل بين وحدات الصنف'
                        : 'الوحدة الوحيدة للصنف'
                    }
                  >
                    <span>{selectedUnitName}</span>
                  </button>
                </div>

                {/* Right: Input Field for «سعر البيع» */}
                <div className="flex-1">
                  <input
                    type="number"
                    step="any"
                    value={enteredSalePrice}
                    onChange={(e) => {
                      setEnteredSalePrice(e.target.value);
                      setFormError(null);
                    }}
                    placeholder="سعر البيع"
                    className="w-full text-xs font-mono font-bold text-center px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#00796B]"
                  />
                </div>
              </div>

              {/* Field 3: أسفل حقل سعر البيع نص يعرض التكلفة تلقائياً حسب الوحدة المختارة */}
              {selectedProduct && (
                <div className="text-center pt-1.5 pb-0.5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-200 tracking-tight font-mono">
                    سعر التكلفة: {selectedCurrency} {calculatedUnitCost.toLocaleString('en-US')}
                  </p>
                </div>
              )}
            </div>

            {/* Field 4: صف أزرار اختيار العملة (Radio Buttons: يمني | دولار أمريكي | سعودي) */}
            <div className="pt-1">
              <div className="flex items-center justify-center gap-4 text-xs font-bold text-slate-800 dark:text-slate-200">
                {/* 1. يمني (Default) */}
                <label
                  onClick={() => setSelectedCurrency('YER')}
                  className="flex items-center gap-1.5 cursor-pointer select-none"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                      selectedCurrency === 'YER'
                        ? 'border-[#7cb342]'
                        : 'border-slate-400 dark:border-slate-600'
                    }`}
                  >
                    {selectedCurrency === 'YER' && (
                      <div className="w-2 h-2 rounded-full bg-[#7cb342]" />
                    )}
                  </div>
                  <span>يمني</span>
                </label>

                {/* 2. دولار أمريكي */}
                <label
                  onClick={() => setSelectedCurrency('USD')}
                  className="flex items-center gap-1.5 cursor-pointer select-none"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                      selectedCurrency === 'USD'
                        ? 'border-[#7cb342]'
                        : 'border-slate-400 dark:border-slate-600'
                    }`}
                  >
                    {selectedCurrency === 'USD' && (
                      <div className="w-2 h-2 rounded-full bg-[#7cb342]" />
                    )}
                  </div>
                  <span>دولار أمريكي</span>
                </label>

                {/* 3. سعودي */}
                <label
                  onClick={() => setSelectedCurrency('SAR')}
                  className="flex items-center gap-1.5 cursor-pointer select-none"
                >
                  <div
                    className={`w-4 h-4 rounded-full border-2 flex items-center justify-center transition-colors ${
                      selectedCurrency === 'SAR'
                        ? 'border-[#7cb342]'
                        : 'border-slate-400 dark:border-slate-600'
                    }`}
                  >
                    {selectedCurrency === 'SAR' && (
                      <div className="w-2 h-2 rounded-full bg-[#7cb342]" />
                    )}
                  </div>
                  <span>سعودي</span>
                </label>
              </div>
            </div>

            {/* Field 5: أسفل النافذة: زرا «موافق» و«إلغاء» */}
            <div className="flex items-center justify-between pt-3 border-t border-slate-150 dark:border-slate-800">
              {/* Right: موافق */}
              <button
                type="button"
                onClick={handleSavePrice}
                className="px-5 py-1.5 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-100 hover:text-[#00796B] dark:hover:text-teal-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                موافق
              </button>

              {/* Left: إلغاء */}
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-5 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-rose-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
