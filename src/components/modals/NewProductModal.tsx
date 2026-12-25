import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  X,
  ArrowRight,
  Search,
  Plus,
  Camera,
  Calendar,
  ChevronDown,
  Trash2,
  Check,
  AlertTriangle,
  Loader2,
  ImagePlus,
  Barcode as BarcodeIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem, ProductUnitOption } from '../../types';
import { compressImageFile } from '../../utils/mediaPermissions';

const PRESET_CATEGORIES = [
  'عام',
  'مواد غذائية ومشروبات',
  'ألبان وأجبان',
  'منظفات',
  'إلكترونيات',
  'مستلزمات مكتبية',
  'قطع غيار',
  'أخرى',
];

const PRESET_UNITS = [
  { name: 'كرتون', defaultFactor: 24 },
  { name: 'نص', defaultFactor: 12 },
  { name: 'درزن', defaultFactor: 12 },
  { name: 'باكت', defaultFactor: 10 },
  { name: 'شدة', defaultFactor: 6 },
  { name: 'علبة', defaultFactor: 1 },
  { name: 'حبة', defaultFactor: 1 },
];

const generateBarcode = (prefix = '628') => {
  const cleanPrefix = prefix.replace(/\D/g, '') || '628';
  return `${cleanPrefix}${Math.floor(100000000 + Math.random() * 900000000)}`;
};

export const NewProductModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    warehouses,
    products,
    storeSettings,
    addProduct,
    updateProduct,
    activeAccountId,
  } = useApp();

  const editingProduct = modalState.editingProduct;
  const barcodePrefix = storeSettings.barcodePrefix || '628';

  // Mode: 'product' = The Quick Product Modal (Screenshot 1 & 2), 'units' = The Item Units Screen (Screenshot 3)
  const [modalMode, setModalMode] = useState<'product' | 'units'>('product');

  // Form State: Product
  const [name, setName] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState('عام');
  const [quantity, setQuantity] = useState<string>('0');
  const [costPrice, setCostPrice] = useState<string>('0');
  const [warehouseId, setWarehouseId] = useState(() => warehouses[0]?.id || 'wh-main');
  const [notes, setNotes] = useState('');
  const [unit, setUnit] = useState('حبة');
  const [salePrice, setSalePrice] = useState<number>(0);

  // Expiry & Camera
  const [showExpiryPicker, setShowExpiryPicker] = useState(false);
  const [expiryDate, setExpiryDate] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [isProcessingImage, setIsProcessingImage] = useState(false);
  const [imageError, setImageError] = useState<string | null>(null);

  // Sub-Units State (for «وحدة الصنف» screen)
  const [extraUnits, setExtraUnits] = useState<ProductUnitOption[]>([]);
  const [unitsSearchQuery, setUnitsSearchQuery] = useState('');
  const [showUnitsSearch, setShowUnitsSearch] = useState(false);

  // Add/Edit Sub-Unit Dialog
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [unitDraftName, setUnitDraftName] = useState('');
  const [unitDraftFactor, setUnitDraftFactor] = useState('');
  const [unitDraftPrice, setUnitDraftPrice] = useState('');
  const [unitDraftCost, setUnitDraftCost] = useState('');
  const [unitDraftBarcode, setUnitDraftBarcode] = useState('');
  const [unitDraftError, setUnitDraftError] = useState<string | null>(null);

  // Dropdown menus
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showUnitDropdown, setShowUnitDropdown] = useState(false);
  const [showWarehouseDropdown, setShowWarehouseDropdown] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize form state
  useEffect(() => {
    if (modalState.newProduct) {
      setModalMode('product');
      setFormError(null);
      setImageError(null);
      setShowExpiryPicker(false);
      setUnitDialogOpen(false);
      setEditingUnitId(null);
      setUnitDraftError(null);

      if (editingProduct) {
        setName(editingProduct.name || '');
        setDate(editingProduct.productionDate || new Date().toISOString().split('T')[0]);
        setCategory(editingProduct.category || 'عام');
        setQuantity(String(editingProduct.quantity ?? 0));
        setCostPrice(String(editingProduct.costPrice ?? 0));
        setSalePrice(editingProduct.salePrice || 0);
        setWarehouseId(editingProduct.warehouseId || warehouses[0]?.id || 'wh-main');
        setNotes(editingProduct.notes || '');
        setUnit(editingProduct.unit || 'حبة');
        setExpiryDate(editingProduct.expiryDate || '');
        setShowExpiryPicker(Boolean(editingProduct.expiryDate));
        setImageUrl(editingProduct.imageUrl || '');

        const subs = (editingProduct.units || []).filter((u) => !u.isDefault && u.conversionFactor > 1);
        setExtraUnits(subs);
      } else {
        setName('');
        setDate(new Date().toISOString().split('T')[0]);
        setCategory('عام');
        setQuantity('0');
        setCostPrice('0');
        setSalePrice(0);
        setWarehouseId(warehouses[0]?.id || 'wh-main');
        setNotes('');
        setUnit('حبة');
        setExpiryDate('');
        setShowExpiryPicker(false);
        setImageUrl('');
        // No forced extra units - empty by default unless user adds them via «وحدات أخرى»
        setExtraUnits([]);
      }
    }
  }, [modalState.newProduct, editingProduct, warehouses, barcodePrefix]);

  // Image handling
  const handleSelectImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageError(null);
    setIsProcessingImage(true);
    const result = await compressImageFile(file, {
      maxSide: 300,
      quality: 0.8,
      maxFileSizeMB: 8,
      maxOutputKB: 40,
    });
    setIsProcessingImage(false);
    if (!result.ok || !result.dataUrl) {
      setImageError(result.errorMessage || 'تعذر معالجة صورة الصنف.');
      return;
    }
    setImageUrl(result.dataUrl);
  };

  // Close modal
  const handleClose = () => {
    setModalMode('product');
    closeModal('newProduct');
  };

  // Save product
  const handleSaveProduct = () => {
    if (!name.trim()) {
      setFormError('يرجى إدخال إسم الصنف');
      return;
    }

    const numQty = Math.max(0, parseFloat(quantity) || 0);
    const numCost = Math.max(0, parseFloat(costPrice) || 0);
    const resolvedSale = salePrice > 0 ? salePrice : Math.round(numCost * 1.25);

    const currentBaseUnit = unit.trim() || 'حبة';

    // Build base unit option
    const baseUnitOption: ProductUnitOption = {
      id: editingProduct?.units?.find((u) => u.isDefault)?.id || `u-${Date.now()}-base`,
      name: currentBaseUnit,
      conversionFactor: 1,
      costPrice: numCost,
      price: resolvedSale,
      isDefault: true,
      barcode: editingProduct?.barcode || generateBarcode(barcodePrefix),
    };

    // Ensure all extra units are distinct from the base unit and have valid conversion factors
    const validExtraUnits = extraUnits
      .filter((u) => u.name.trim().toLowerCase() !== currentBaseUnit.toLowerCase())
      .map((u, idx) => {
        const factor = Math.max(2, u.conversionFactor || 2);
        return {
          ...u,
          name: u.name.trim(),
          id: u.id || `u-${Date.now()}-${idx + 1}`,
          conversionFactor: factor,
          costPrice: u.costPrice && u.costPrice > 0 ? u.costPrice : Math.round(numCost * factor * 100) / 100,
          price: u.price && u.price > 0 ? u.price : Math.round(resolvedSale * factor * 0.96),
          barcode: u.barcode || generateBarcode(barcodePrefix),
          isDefault: false,
        };
      });

    const resolvedWarehouseId = warehouseId || warehouses[0]?.id || 'wh-main';

    const payload = {
      name: name.trim(),
      category: category.trim() || 'عام',
      quantity: numQty,
      costPrice: numCost,
      salePrice: resolvedSale,
      wholesalePrice: Math.round(resolvedSale * 0.9),
      warehouseId: resolvedWarehouseId,
      unit: currentBaseUnit,
      units: [baseUnitOption, ...validExtraUnits],
      notes: notes.trim() || undefined,
      productionDate: date,
      expiryDate: showExpiryPicker && expiryDate ? expiryDate : undefined,
      trackExpiry: Boolean(showExpiryPicker && expiryDate),
      imageUrl: imageUrl || undefined,
      barcode: editingProduct?.barcode || generateBarcode(barcodePrefix),
      code: editingProduct?.code || undefined,
      accountId: activeAccountId,
      minAlertQuantity: editingProduct?.minAlertQuantity ?? 5,
    };

    if (editingProduct) {
      updateProduct({
        ...editingProduct,
        ...payload,
      });
    } else {
      addProduct(payload);
    }

    handleClose();
  };

  // UNIT DIALOG ACTIONS
  const handleOpenAddUnitDialog = () => {
    setEditingUnitId(null);
    setUnitDraftName('');
    setUnitDraftFactor('');
    setUnitDraftCost('');
    setUnitDraftPrice('');
    setUnitDraftBarcode(generateBarcode(barcodePrefix));
    setUnitDraftError(null);
    setUnitDialogOpen(true);
  };

  const handleOpenEditUnitDialog = (unitOption: ProductUnitOption) => {
    setEditingUnitId(unitOption.id);
    setUnitDraftName(unitOption.name);
    setUnitDraftFactor(String(unitOption.conversionFactor));
    setUnitDraftCost(unitOption.costPrice ? String(unitOption.costPrice) : '');
    setUnitDraftPrice(unitOption.price ? String(unitOption.price) : '');
    setUnitDraftBarcode(unitOption.barcode || generateBarcode(barcodePrefix));
    setUnitDraftError(null);
    setUnitDialogOpen(true);
  };

  const handleSelectPresetUnit = (presetName: string, presetFactor: number) => {
    setUnitDraftName(presetName);
    setUnitDraftFactor(String(presetFactor));
    setUnitDraftError(null);
    const baseCostNum = parseFloat(costPrice) || 0;
    const baseSaleNum = salePrice || baseCostNum * 1.25;
    if (baseCostNum > 0) {
      setUnitDraftCost(String(Math.round(baseCostNum * presetFactor * 100) / 100));
    }
    if (baseSaleNum > 0) {
      setUnitDraftPrice(String(Math.round(baseSaleNum * presetFactor * 0.96)));
    }
  };

  const handleSaveUnitDraft = () => {
    const cleanName = unitDraftName.trim();
    if (!cleanName) {
      setUnitDraftError('يرجى إدخال اسم الوحدة');
      return;
    }
    const currentBase = unit.trim() || 'حبة';
    if (cleanName.toLowerCase() === currentBase.toLowerCase()) {
      setUnitDraftError(`لا يمكن إضافة "${cleanName}" كوحدة إضافية لأنها الوحدة الأساسية للصنف`);
      return;
    }
    const factor = Math.max(1, parseFloat(unitDraftFactor) || 0);
    if (factor <= 1) {
      setUnitDraftError(`يجب أن تكون العبوة أكبر من 1 (${currentBase})`);
      return;
    }
    setUnitDraftError(null);
    const parsedPrice = parseFloat(unitDraftPrice) || 0;
    const parsedCost = parseFloat(unitDraftCost) || 0;

    if (editingUnitId) {
      setExtraUnits((prev) =>
        prev.map((u) =>
          u.id === editingUnitId
            ? {
                ...u,
                name: cleanName,
                conversionFactor: factor,
                price: parsedPrice,
                costPrice: parsedCost,
                barcode: unitDraftBarcode.trim() || u.barcode,
              }
            : u
        )
      );
    } else {
      const newOption: ProductUnitOption = {
        id: `u-${Date.now()}-${extraUnits.length + 1}`,
        name: cleanName,
        conversionFactor: factor,
        price: parsedPrice,
        costPrice: parsedCost,
        barcode: unitDraftBarcode.trim() || generateBarcode(barcodePrefix),
      };
      setExtraUnits((prev) => [...prev, newOption]);
    }

    setUnitDialogOpen(false);
  };

  const handleDeleteUnit = (id: string) => {
    setExtraUnits((prev) => prev.filter((u) => u.id !== id));
    setUnitDialogOpen(false);
  };

  // Filtered units for «وحدة الصنف» screen
  const filteredUnits = useMemo(() => {
    if (!unitsSearchQuery.trim()) return extraUnits;
    const q = unitsSearchQuery.trim().toLowerCase();
    return extraUnits.filter((u) => u.name.toLowerCase().includes(q) || (name && name.toLowerCase().includes(q)));
  }, [extraUnits, unitsSearchQuery, name]);

  // Export Units to PDF
  const handleExportUnitsPdf = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const html = `
      <!DOCTYPE html>
      <html dir="rtl" lang="ar">
      <head>
        <meta charset="UTF-8">
        <title>وحدات الصنف - ${name || 'صنف'}</title>
        <style>
          body { font-family: 'Tajawal', sans-serif, system-ui; margin: 20px; color: #1e293b; }
          .header { text-align: center; margin-bottom: 20px; border-bottom: 2px solid #00796B; padding-bottom: 10px; }
          .title { font-size: 18px; font-weight: bold; color: #00796B; }
          table { width: 100%; border-collapse: collapse; margin-top: 15px; font-size: 13px; }
          th { background-color: #004d40; color: white; padding: 10px 8px; text-align: right; }
          td { padding: 8px; border: 1px solid #e2e8f0; text-align: right; }
          tr:nth-child(even) { background-color: #f8fafc; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">كشف وحدات القياس والتحويل للصنف: ${name || '---'}</div>
          <div>الوحدة الأساسية: ${unit}</div>
        </div>
        <table>
          <thead>
            <tr>
              <th>إسم الصنف</th>
              <th>اسم الوحدة</th>
              <th>العبوة</th>
              <th>الوحدة الاساسية</th>
            </tr>
          </thead>
          <tbody>
            ${extraUnits
              .map(
                (u) => `
              <tr>
                <td>${name || '---'}</td>
                <td><strong>${u.name}</strong></td>
                <td>${u.conversionFactor}</td>
                <td>${unit}</td>
              </tr>
            `
              )
              .join('')}
          </tbody>
        </table>
        <script>window.onload = function() { window.print(); }</script>
      </body>
      </html>
    `;
    printWindow.document.write(html);
    printWindow.document.close();
  };

  const selectedWarehouseName =
    warehouses.find((w) => w.id === warehouseId)?.name || warehouses[0]?.name || 'مخزن الإنتاج التام';

  if (!modalState.newProduct) return null;

  // -------------------------------------------------------------
  // VIEW 2: SCREEN «وحدة الصنف» (Screenshot 3)
  // -------------------------------------------------------------
  if (modalMode === 'units') {
    return (
      <div className="fixed inset-0 z-50 bg-slate-100 dark:bg-slate-950 flex flex-col justify-between text-right overflow-x-hidden select-none animate-in fade-in">
        {/* Top Header: Teal #00796B */}
        <div className="sticky top-0 z-40 bg-[#00796B] text-white shadow-md">
          <div className="flex items-center justify-between px-3.5 py-3">
            {/* Back arrow + Title */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setModalMode('product')}
                aria-label="رجوع إلى بطاقة الصنف"
                className="p-1 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
              >
                <ArrowRight className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold tracking-wide">وحدة الصنف</h1>
            </div>

            {/* Right icons: Search & PDF */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setShowUnitsSearch((prev) => !prev)}
                className="p-1.5 rounded-full hover:bg-black/10 transition-colors cursor-pointer"
                title="بحث"
              >
                <Search className="w-5 h-5 text-white/90" />
              </button>

              <button
                type="button"
                onClick={handleExportUnitsPdf}
                className="w-7 h-7 rounded-full bg-[#e53935] hover:bg-[#d32f2f] text-white flex items-center justify-center font-black text-[10px] shadow-sm transition-transform active:scale-90 cursor-pointer"
                title="تصدير PDF"
              >
                <span className="font-sans font-black tracking-tighter">PDF</span>
              </button>
            </div>
          </div>

          {/* Search bar inside units screen */}
          {showUnitsSearch && (
            <div className="px-3.5 pb-2.5 pt-0 animate-in fade-in">
              <input
                type="text"
                value={unitsSearchQuery}
                onChange={(e) => setUnitsSearchQuery(e.target.value)}
                placeholder="ابحث باسم الوحدة..."
                className="w-full px-3 py-1.5 rounded-lg bg-white/15 text-white placeholder-white/70 text-xs focus:outline-none focus:bg-white focus:text-slate-900 border border-white/20"
                autoFocus
              />
            </div>
          )}
        </div>

        {/* Table: 4 Columns (إسم الصنف | اسم الوحدة | العبوة | الوحدة الاساسية) */}
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-right border-collapse select-none">
            {/* Header: Darker Teal #004d40 */}
            <thead className="sticky top-0 z-20 bg-[#004d40] text-white text-xs sm:text-sm font-bold shadow-xs">
              <tr>
                <th className="py-3 px-3 w-[40%] text-right font-bold truncate">إسم الصنف</th>
                <th className="py-3 px-2 w-[25%] text-right font-bold truncate">اسم الوحدة</th>
                <th className="py-3 px-2 w-[18%] text-center font-bold truncate">العبوة</th>
                <th className="py-3 px-3 w-[17%] text-center font-bold truncate">الوحدة الاساسية</th>
              </tr>
            </thead>

            {/* Body */}
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
              {filteredUnits.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-16 text-center text-slate-400">
                    <p className="font-bold text-sm text-slate-600 dark:text-slate-400">
                      لا توجد وحدات فرعية مضافة بعد
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      اضغط على زر (+) في الأسفل لإضافة وحدة كرتون أو نص
                    </p>
                  </td>
                </tr>
              ) : (
                filteredUnits.map((u, idx) => (
                  <tr
                    key={u.id}
                    onClick={() => handleOpenEditUnitDialog(u)}
                    className={`hover:bg-teal-50/50 dark:hover:bg-slate-800/60 active:bg-teal-100/60 transition-colors cursor-pointer ${
                      idx % 2 === 1 ? 'bg-slate-50/40 dark:bg-slate-850/40' : ''
                    }`}
                  >
                    <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {name || 'صنف بدون اسم'}
                    </td>
                    <td className="py-3 px-2 font-bold text-slate-800 dark:text-slate-200 truncate">
                      {u.name}
                    </td>
                    <td className="py-3 px-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                      {u.conversionFactor}
                    </td>
                    <td className="py-3 px-3 text-center text-slate-700 dark:text-slate-300 truncate">
                      {unit || 'حبة'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Bottom Bar: Teal #00796B with Center Circular (+) Button */}
        <div className="sticky bottom-0 z-30 bg-[#00796B] px-4 py-2.5 shadow-lg border-t border-teal-700/40">
          <div className="max-w-md mx-auto flex items-center justify-center min-h-[48px]">
            <button
              type="button"
              onClick={handleOpenAddUnitDialog}
              aria-label="إضافة وحدة جديدة"
              className="w-12 h-12 rounded-full bg-white hover:bg-slate-100 active:scale-95 text-[#00796B] flex items-center justify-center shadow-xl transition-transform cursor-pointer border-2 border-[#004d40]"
              title="إضافة وحدة جديدة"
            >
              <Plus className="w-7 h-7 stroke-[3]" />
            </button>
          </div>
        </div>

        {/* DIALOG: إضافة / تعديل وحدة */}
        {unitDialogOpen && (
          <div className="fixed inset-0 z-60 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm p-4 text-right space-y-3.5">
              <div className="flex items-center justify-between border-b border-slate-150 dark:border-slate-800 pb-2">
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  {editingUnitId ? 'تعديل وحدة الصنف' : 'إضافة وحدة جديدة'}
                </h3>
                <button
                  type="button"
                  onClick={() => setUnitDialogOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* اسم الصنف (Read-only) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  إسم الصنف
                </label>
                <div className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200">
                  {name || '---'}
                </div>
              </div>

              {/* اسم الوحدة */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  اسم الوحدة (مثال: كرتون، نص، درزن، باكت) *
                </label>
                <input
                  type="text"
                  value={unitDraftName}
                  onChange={(e) => {
                    setUnitDraftName(e.target.value);
                    if (unitDraftError) setUnitDraftError(null);
                  }}
                  placeholder="اكتب اسم الوحدة الإضافية..."
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold focus:outline-none focus:border-[#00796B]"
                />
                
                {/* Presets excluding base unit */}
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {PRESET_UNITS.filter((p) => p.name.trim().toLowerCase() !== (unit.trim() || 'حبة').toLowerCase()).map((p) => (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => handleSelectPresetUnit(p.name, p.defaultFactor)}
                      className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 hover:text-[#00796B] dark:hover:bg-slate-700 text-[10px] font-bold text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                    >
                      {p.name} ({p.defaultFactor})
                    </button>
                  ))}
                </div>

                {unitDraftError && (
                  <p className="text-[11px] text-rose-500 font-bold mt-1.5 animate-in fade-in">
                    {unitDraftError}
                  </p>
                )}
              </div>

              {/* العبوة (معامل التحويل) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  العبوة (كمية {unit.trim() || 'الوحدة الأساسية'} في هذه الوحدة) *
                </label>
                <input
                  type="number"
                  min="2"
                  value={unitDraftFactor}
                  onChange={(e) => {
                    setUnitDraftFactor(e.target.value);
                    if (unitDraftError) setUnitDraftError(null);
                    const f = parseFloat(e.target.value) || 0;
                    const baseCostNum = parseFloat(costPrice) || 0;
                    const baseSaleNum = salePrice || baseCostNum * 1.25;
                    if (f > 1) {
                      if (baseCostNum > 0 && !unitDraftCost) {
                        setUnitDraftCost(String(Math.round(baseCostNum * f * 100) / 100));
                      }
                      if (baseSaleNum > 0 && !unitDraftPrice) {
                        setUnitDraftPrice(String(Math.round(baseSaleNum * f * 0.96)));
                      }
                    }
                  }}
                  placeholder="مثال: 24"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold focus:outline-none focus:border-[#00796B]"
                />
              </div>

              {/* الوحدة الأساسية (عرض فقط) */}
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  الوحدة الأساسية المقابلة للصنف
                </label>
                <div className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span>{unit.trim() || 'حبة'}</span>
                  <span className="text-[10px] text-teal-600 font-normal">معامل 1</span>
                </div>
              </div>

              {/* Actions: Save / Cancel / Delete */}
              <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-150 dark:border-slate-800">
                {editingUnitId ? (
                  <button
                    type="button"
                    onClick={() => handleDeleteUnit(editingUnitId)}
                    className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>حذف</span>
                  </button>
                ) : (
                  <div />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setUnitDialogOpen(false)}
                    className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveUnitDraft}
                    className="px-5 py-1.5 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white text-xs font-bold cursor-pointer shadow-sm"
                  >
                    موافق
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // -------------------------------------------------------------
  // VIEW 1: QUICK PRODUCT MODAL (Screenshot 1 & 2)
  // -------------------------------------------------------------
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 select-none animate-in fade-in overflow-y-auto">
      <div className="bg-white dark:bg-slate-900 rounded-lg shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-sm sm:max-w-md p-4 text-right space-y-3 relative max-h-[92dvh] overflow-y-auto">
        
        {formError && (
          <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/40 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-1.5 animate-in fade-in">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{formError}</span>
          </div>
        )}

        {/* 1. إسم الصنف (Input with (x) clear button on the left - Screenshot 1 & 2) */}
        <div>
          <div className="relative">
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setFormError(null);
              }}
              placeholder="إسم الصنف"
              className="w-full text-sm sm:text-base font-bold text-center px-8 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-pink-400 focus:bg-pink-50/40 dark:focus:bg-slate-800 transition-colors"
              autoFocus
            />
            {/* Circular (x) clear button on left */}
            {name.length > 0 && (
              <button
                type="button"
                onClick={() => setName('')}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center text-xs font-bold hover:bg-slate-300 cursor-pointer"
                title="مسح"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* 2. Row: Date with downward circle arrow (left) + مجموعة الصنف (right) */}
        <div className="flex items-center justify-between gap-3">
          {/* Left: Date with dark circle arrow */}
          <div className="flex items-center gap-1.5 shrink-0">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 bg-transparent border-none focus:outline-none cursor-pointer"
            />
            <div className="w-5 h-5 rounded-full bg-slate-700 text-white flex items-center justify-center shrink-0">
              <ChevronDown className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Right: مجموعة الصنف (Underlined text input / dropdown) */}
          <div className="flex-1 relative">
            <div className="relative">
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                onFocus={() => setShowCategoryDropdown(true)}
                placeholder="مجموعة الصنف"
                className="w-full text-xs font-bold text-right py-1 border-b-2 border-slate-300 dark:border-slate-700 bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00796B]"
              />
              <button
                type="button"
                onClick={() => setShowCategoryDropdown((prev) => !prev)}
                className="absolute left-0 top-1/2 -translate-y-1/2 text-slate-500"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>

            {showCategoryDropdown && (
              <div className="absolute right-0 top-full mt-1 w-full bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-30 text-xs">
                {PRESET_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setCategory(c);
                      setShowCategoryDropdown(false);
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-teal-50 dark:hover:bg-slate-700 font-semibold"
                  >
                    {c}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 3. Row of 2 Rounded Inputs: الكمية الإفتتاحية (right) + تكلفة الوحدة (left) */}
        <div className="grid grid-cols-2 gap-3">
          {/* Left: تكلفة الوحدة */}
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              placeholder="تكلفة الوحدة"
              className="w-full text-xs font-mono font-bold text-center px-7 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#00796B]"
            />
            {costPrice !== '' && costPrice !== '0' && (
              <button
                type="button"
                onClick={() => setCostPrice('0')}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 flex items-center justify-center text-xs hover:bg-slate-300 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {/* Right: الكمية الإفتتاحية */}
          <div className="relative">
            <input
              type="number"
              min="0"
              step="any"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="الكمية الإفتتاحية"
              className="w-full text-xs font-mono font-bold text-center px-7 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-[#00796B]"
            />
            {quantity !== '' && quantity !== '0' && (
              <button
                type="button"
                onClick={() => setQuantity('0')}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-500 flex items-center justify-center text-xs hover:bg-slate-300 cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* 4. Row: المخزن (Dropdown centered / right aligned with down triangle) */}
        <div className="relative text-center">
          <button
            type="button"
            onClick={() => setShowWarehouseDropdown((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 underline decoration-slate-300 hover:text-[#00796B] transition-colors cursor-pointer"
          >
            <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-70" />
            <span>{selectedWarehouseName}</span>
          </button>

          {showWarehouseDropdown && (
            <div className="absolute right-1/2 translate-x-1/2 top-full mt-1 w-52 bg-white dark:bg-slate-800 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 py-1 z-30 text-xs">
              {warehouses.map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => {
                    setWarehouseId(w.id);
                    setShowWarehouseDropdown(false);
                  }}
                  className={`w-full px-3 py-1.5 text-right hover:bg-teal-50 dark:hover:bg-slate-700 font-bold ${
                    warehouseId === w.id ? 'text-[#00796B] bg-teal-50/50' : ''
                  }`}
                >
                  {w.name}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 5. Row: ملاحظات on right + Camera & Expiry Date on left */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {/* Left: Camera 📷 + Expiry 📅 */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Camera */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-300 text-sm cursor-pointer relative"
              title="إرفاق صورة الصنف"
            >
              {isProcessingImage ? (
                <Loader2 className="w-5 h-5 animate-spin text-[#00796B]" />
              ) : imageUrl ? (
                <div className="w-6 h-6 rounded border border-emerald-500 overflow-hidden">
                  <img src={imageUrl} alt="preview" className="w-full h-full object-cover" />
                </div>
              ) : (
                <span className="text-base">📷</span>
              )}
            </button>
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              onChange={handleSelectImage}
              className="sr-only"
            />

            {/* Expiry Calendar */}
            <button
              type="button"
              onClick={() => setShowExpiryPicker((prev) => !prev)}
              className="inline-flex items-center gap-1 text-xs text-slate-700 dark:text-slate-300 hover:text-[#00796B] transition-colors cursor-pointer"
              title="تاريخ الإنتهاء"
            >
              <span className="text-base">📅</span>
              <span className="font-semibold">تاريخ الإنتهاء</span>
            </button>
          </div>

          {/* Right: ملاحظات (Underlined) */}
          <div className="flex-1">
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات"
              className="w-full text-xs font-semibold text-right py-1 border-b-2 border-slate-300 dark:border-slate-700 bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00796B]"
            />
          </div>
        </div>

        {/* Optional Expiry Picker Dropdown */}
        {showExpiryPicker && (
          <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex items-center justify-between text-xs animate-in fade-in">
            <span className="font-bold text-amber-800 dark:text-amber-300">تاريخ انتهاء الصلاحية:</span>
            <input
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="text-xs font-mono font-bold px-2 py-1 rounded border border-amber-300 bg-white dark:bg-slate-900"
            />
          </div>
        )}

        {/* 6. Row: الوحدة الاساسية (right) + وحدات أخرى link (left) */}
        <div className="flex items-center justify-between gap-3 pt-1">
          {/* Left: وحدات أخرى (Clickable Link to Screenshot 3) */}
          <button
            type="button"
            onClick={() => setModalMode('units')}
            className="text-xs font-bold text-[#00796B] dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>وحدات أخرى</span>
            {extraUnits.length > 0 && (
              <span className="w-4 h-4 rounded-full bg-[#00796B] text-white text-[10px] flex items-center justify-center font-mono">
                {extraUnits.length}
              </span>
            )}
          </button>

          {/* Right: الوحدة الأساسية with dropdown arrow and clear button */}
          <div className="flex-1 max-w-[170px] relative">
            <div className="relative">
              <input
                type="text"
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                placeholder="الوحدة الاساسية"
                className="w-full text-xs font-bold text-right py-1 pl-8 border-b-2 border-slate-300 dark:border-slate-700 bg-transparent text-slate-800 dark:text-slate-200 focus:outline-none focus:border-[#00796B]"
              />
              <div className="absolute left-0 top-1/2 -translate-y-1/2 flex items-center gap-1">
                {unit && (
                  <button
                    type="button"
                    onClick={() => setUnit('')}
                    className="w-4 h-4 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center text-[10px]"
                  >
                    ×
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowUnitDropdown((prev) => !prev)}
                  className="w-4 h-4 rounded-full bg-slate-700 text-white flex items-center justify-center text-[10px]"
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>
            </div>

            {showUnitDropdown && (
              <div className="absolute left-0 top-full mt-1 w-32 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-30 text-xs">
                {['حبة', 'قطعة', 'كيلو', 'لتر', 'متر', 'علبة'].map((uName) => (
                  <button
                    key={uName}
                    type="button"
                    onClick={() => {
                      setUnit(uName);
                      setShowUnitDropdown(false);
                    }}
                    className="w-full px-3 py-1.5 text-right hover:bg-teal-50 dark:hover:bg-slate-700 font-bold"
                  >
                    {uName}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 7. Bottom Actions: موافق (right) + إلغاء (left) */}
        <div className="flex items-center justify-between pt-3 border-t border-slate-150 dark:border-slate-800">
          {/* Right: موافق */}
          <button
            type="button"
            onClick={handleSaveProduct}
            className="px-6 py-2 rounded-lg bg-[#00796B] hover:bg-[#00695c] active:scale-95 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            موافق
          </button>

          {/* Left: إلغاء */}
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 rounded-lg text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      </div>
    </div>
  );
};
