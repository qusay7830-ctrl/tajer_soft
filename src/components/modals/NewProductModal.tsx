import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Tag,
  Layers,
  AlertTriangle,
  CalendarClock,
  RefreshCw,
  ShieldCheck,
  Plus,
  Trash2,
  ImagePlus,
  Camera,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductUnitOption } from '../../types';
import { compressImageFile, formatBytesArabic } from '../../utils/mediaPermissions';

const PRESET_CATEGORIES = [
  'مواد غذائية ومشروبات',
  'إلكترونيات',
  'أجهزة منزلية',
  'مستلزمات مكتبية',
  'شبكات واتصالات',
  'قطع غيار',
  'ملابس وأحذية',
  'مواد بناء وسباكة',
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
    addProductBatch,
  } = useApp();
  const editingProduct = modalState.editingProduct;
  const barcodePrefix = storeSettings.barcodePrefix || '628';

  const [name, setName] = useState('');
  const [barcode, setBarcode] = useState(() => generateBarcode(barcodePrefix));
  const [category, setCategory] = useState('مواد غذائية ومشروبات');
  const [customCategory, setCustomCategory] = useState('');
  const [unit, setUnit] = useState('حبة');
  const [costPrice, setCostPrice] = useState<number>(0);
  const [wholesalePrice, setWholesalePrice] = useState<number>(0);
  const [halfWholesalePrice, setHalfWholesalePrice] = useState<number>(0);
  const [salePrice, setSalePrice] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(0);
  const [minAlertQuantity, setMinAlertQuantity] = useState<number>(5);
  const [maxStockQuantity, setMaxStockQuantity] = useState<number>(0);
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id || '');
  const [aisleNumber, setAisleNumber] = useState('');
  const [shelfNumber, setShelfNumber] = useState('');
  const [zoneName, setZoneName] = useState('');
  const [costMethod, setCostMethod] = useState<'AVG' | 'FIFO' | 'LIFO'>('AVG');
  const [serialTrackingEnabled, setSerialTrackingEnabled] = useState(false);
  const [additionalBarcodes, setAdditionalBarcodes] = useState<string[]>([]);
  const [extraBarcodeInput, setExtraBarcodeInput] = useState('');

  // Multi-Unit Config (supports unlimited extra units: باكت، شدة، كرتون...)
  type ExtraUnitDraft = {
    id: string;
    name: string;
    conversionFactor: number;
    costPrice: number;
    price: number;
    wholesalePrice: number;
    barcode: string;
  };
  const createDefaultExtraUnit = (idx = 1): ExtraUnitDraft => ({
    id: `u-${Date.now()}-${idx}-${Math.floor(Math.random() * 1000)}`,
    name: idx === 1 ? 'باكت' : 'كرتون',
    conversionFactor: idx === 1 ? 6 : 24,
    costPrice: 0,
    price: 0,
    wholesalePrice: 0,
    barcode: '',
  });
  const [enableMultiUnit, setEnableMultiUnit] = useState(false);
  const [extraUnits, setExtraUnits] = useState<ExtraUnitDraft[]>([]);

  // Optional Production & Expiry Tracking (For food/sensitive items)
  const [enableExpiryTracking, setEnableExpiryTracking] = useState(false);
  const [productionDate, setProductionDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expiryDate, setExpiryDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 6);
    return d.toISOString().split('T')[0];
  });
  const [batchNumber, setBatchNumber] = useState(() => `LOT-${new Date().getFullYear().toString().slice(-2)}-${Math.floor(100 + Math.random() * 900)}`);

  const [formError, setFormError] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState<string>('');
  const [imageCompressInfo, setImageCompressInfo] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  useEffect(() => {
    if (modalState.newProduct) {
      setFormError(null);
      setImageError(null);
      setImageCompressInfo(null);
      if (editingProduct) {
        setImageUrl(editingProduct.imageUrl || '');
        setName(editingProduct.name);
        setBarcode(editingProduct.barcode || generateBarcode(barcodePrefix));
        if (PRESET_CATEGORIES.includes(editingProduct.category)) {
          setCategory(editingProduct.category);
          setCustomCategory('');
        } else {
          setCategory('__custom__');
          setCustomCategory(editingProduct.category || '');
        }
        setUnit(editingProduct.unit || 'حبة');
        setCostPrice(editingProduct.costPrice || 0);
        setWholesalePrice(editingProduct.wholesalePrice || 0);
        setHalfWholesalePrice(editingProduct.halfWholesalePrice || 0);
        setSalePrice(editingProduct.salePrice || 0);
        setQuantity(editingProduct.quantity || 0);
        setMinAlertQuantity(editingProduct.minAlertQuantity ?? 5);
        setMaxStockQuantity(editingProduct.maxStockQuantity ?? 0);
        setWarehouseId(editingProduct.warehouseId || warehouses[0]?.id || '');
        setAisleNumber(editingProduct.aisleNumber || '');
        setShelfNumber(editingProduct.shelfNumber || '');
        setZoneName(editingProduct.zoneName || '');
        setCostMethod(editingProduct.costMethod || 'AVG');
        setSerialTrackingEnabled(Boolean(editingProduct.serialTrackingEnabled));
        setAdditionalBarcodes(editingProduct.additionalBarcodes || []);
        setExtraBarcodeInput('');

        const secUnits = (editingProduct.units || []).filter((u) => !u.isDefault && u.conversionFactor > 1);
        if (secUnits.length > 0) {
          setEnableMultiUnit(true);
          setExtraUnits(
            secUnits.map((u) => ({
              id: u.id,
              name: u.name,
              conversionFactor: u.conversionFactor,
              costPrice: u.costPrice ?? Math.round((editingProduct.costPrice || 0) * u.conversionFactor * 100) / 100,
              price: u.price,
              wholesalePrice:
                u.wholesalePrice ?? Math.round((u.price || (editingProduct.salePrice || 0) * u.conversionFactor) * 0.9),
              barcode: u.barcode || '',
            }))
          );
        } else {
          setEnableMultiUnit(false);
          setExtraUnits([]);
        }

        if (editingProduct.trackExpiry) {
          setEnableExpiryTracking(true);
          if (editingProduct.productionDate) setProductionDate(editingProduct.productionDate);
          if (editingProduct.expiryDate) setExpiryDate(editingProduct.expiryDate);
          if (editingProduct.batchNumber) setBatchNumber(editingProduct.batchNumber);
        } else {
          setEnableExpiryTracking(false);
        }
      } else {
        setName('');
        setBarcode(generateBarcode(barcodePrefix));
        setCategory('مواد غذائية ومشروبات');
        setCustomCategory('');
        setUnit('حبة');
        setCostPrice(0);
        setWholesalePrice(0);
        setHalfWholesalePrice(0);
        setSalePrice(0);
        setQuantity(0);
        setMinAlertQuantity(5);
        setMaxStockQuantity(0);
        setWarehouseId(warehouses[0]?.id || '');
        setAisleNumber('');
        setShelfNumber('');
        setZoneName('');
        setCostMethod('AVG');
        setSerialTrackingEnabled(false);
        setAdditionalBarcodes([]);
        setExtraBarcodeInput('');
        setEnableMultiUnit(false);
        setExtraUnits([]);
        setEnableExpiryTracking(false);
        setImageUrl('');
      }
    }
  }, [modalState.newProduct, editingProduct, warehouses]);

  if (!modalState.newProduct) return null;

  const profitAmount = salePrice - costPrice;
  const profitMarginPct = costPrice > 0 ? Math.round((profitAmount / costPrice) * 100) : 0;
  const effectiveCategory = category === '__custom__' ? customCategory.trim() || 'عام' : category;

  const resetForm = () => {
    setName('');
    setBarcode(generateBarcode(barcodePrefix));
    setCostPrice(0);
    setWholesalePrice(0);
    setHalfWholesalePrice(0);
    setSalePrice(0);
    setQuantity(0);
    setMinAlertQuantity(5);
    setMaxStockQuantity(0);
    setAisleNumber('');
    setShelfNumber('');
    setZoneName('');
    setCostMethod('AVG');
    setSerialTrackingEnabled(false);
    setAdditionalBarcodes([]);
    setExtraBarcodeInput('');
    setEnableMultiUnit(false);
    setExtraUnits([]);
    setEnableExpiryTracking(false);
    setImageUrl('');
    setImageCompressInfo(null);
    setImageError(null);
    setFormError(null);
  };

  const handleSelectProductImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImageError(null);
    setImageCompressInfo(null);
    setIsProcessingImage(true);
    const result = await compressImageFile(file, {
      maxSide: 280,
      quality: 0.78,
      maxFileSizeMB: 8,
      maxOutputKB: 36,
    });
    setIsProcessingImage(false);
    if (!result.ok || !result.dataUrl) {
      setImageError(result.errorMessage || 'تعذر قراءة أو ضغط صورة الصنف.');
      return;
    }
    setImageUrl(result.dataUrl);
    if (result.compressedBytes) {
      setImageCompressInfo(
        `تم ضغط الصورة تلقائياً من ${formatBytesArabic(result.originalBytes)} إلى ${formatBytesArabic(result.compressedBytes)}`
      );
    }
  };

  const handleClose = () => {
    setFormError(null);
    closeModal('newProduct');
  };

  const handleSubmit = () => {
    if (!name.trim()) {
      setFormError('الرجاء كتابة اسم الصنف التجاري أولاً.');
      return;
    }
    if (storeSettings.preventDuplicateProduct !== false) {
      const normalizedName = name.trim().toLowerCase();
      const normalizedBarcode = barcode.trim();
      const duplicate = products.find(
        (p) =>
          p.id !== editingProduct?.id &&
          (p.name.trim().toLowerCase() === normalizedName ||
            (normalizedBarcode &&
              (p.barcode === normalizedBarcode ||
                p.additionalBarcodes?.includes(normalizedBarcode))))
      );
      if (duplicate) {
        setFormError(
          `تنبيه منع التكرار: الصنف أو الباركود مسجل مسبقاً باسم ("${duplicate.name}").`
        );
        return;
      }
    }
    if (salePrice <= 0) {
      setFormError('الرجاء تحديد سعر البيع الافتتاحي للوحدة الأساسية.');
      return;
    }
    if (costPrice > 0 && salePrice < costPrice) {
      setFormError('تنبيه: سعر البيع أقل من سعر التكلفة! يرجى مراجعة الأسعار قبل التأسيس.');
      return;
    }
    if (enableMultiUnit) {
      if (extraUnits.length === 0) {
        setFormError('الرجاء إضافة وحدة قياس إضافية واحدة على الأقل أو إلغاء تفعيل تعدد الوحدات.');
        return;
      }
      const seenNames = new Set<string>([unit.trim()]);
      for (const u of extraUnits) {
        const cleanUName = u.name.trim();
        if (!cleanUName || u.conversionFactor <= 1) {
          setFormError('الرجاء إدخال اسم كل وحدة إضافية ومعامل تحويل أكبر من 1.');
          return;
        }
        if (seenNames.has(cleanUName)) {
          setFormError(`اسم الوحدة "${cleanUName}" مكرر؛ يجب أن يكون لكل وحدة اسم مختلف.`);
          return;
        }
        seenNames.add(cleanUName);
      }
    }
    if (enableExpiryTracking && !expiryDate) {
      setFormError('الرجاء تحديد تاريخ انتهاء الصلاحية أو إيقاف خيار تتبع الصلاحية.');
      return;
    }
    if (enableExpiryTracking && productionDate && expiryDate && expiryDate <= productionDate) {
      setFormError('يجب أن يكون تاريخ الانتهاء بعد تاريخ الإنتاج.');
      return;
    }

    setFormError(null);

    let units: ProductUnitOption[] | undefined;
    if (enableMultiUnit && extraUnits.length > 0) {
      units = [
        {
          id: editingProduct?.units?.find((u) => u.isDefault)?.id || `u-${Date.now()}-1`,
          name: unit.trim(),
          conversionFactor: 1,
          costPrice,
          price: salePrice,
          wholesalePrice: wholesalePrice || Math.round(salePrice * 0.88),
          barcode: barcode.trim(),
          isDefault: true,
        },
        ...extraUnits.map((u, idx) => {
          const factor = Math.max(2, Number(u.conversionFactor) || 2);
          const resolvedRetail = u.price > 0 ? u.price : Math.round(salePrice * factor * 0.95);
          return {
            id: u.id || `u-${Date.now()}-${idx + 2}`,
            name: u.name.trim(),
            conversionFactor: factor,
            costPrice:
              u.costPrice > 0
                ? u.costPrice
                : Math.round(costPrice * factor * 100) / 100,
            price: resolvedRetail,
            wholesalePrice:
              u.wholesalePrice > 0
                ? u.wholesalePrice
                : Math.round(resolvedRetail * 0.9),
            barcode: u.barcode.trim() || undefined,
          };
        }),
      ];
    }

    const payloadData = {
      name: name.trim(),
      barcode: barcode.trim() || generateBarcode(barcodePrefix),
      category: effectiveCategory,
      unit,
      units,
      costPrice,
      wholesalePrice: wholesalePrice || Math.round(salePrice * 0.88),
      halfWholesalePrice:
        halfWholesalePrice ||
        Math.round((salePrice + (wholesalePrice || Math.round(salePrice * 0.88))) / 2),
      salePrice,
      quantity: Math.max(0, quantity),
      minAlertQuantity: Math.max(0, minAlertQuantity),
      maxStockQuantity: maxStockQuantity > 0 ? maxStockQuantity : undefined,
      aisleNumber: aisleNumber.trim() || undefined,
      shelfNumber: shelfNumber.trim() || undefined,
      zoneName: zoneName.trim() || undefined,
      costMethod,
      serialTrackingEnabled,
      additionalBarcodes: additionalBarcodes.length > 0 ? additionalBarcodes : undefined,
      imageUrl: imageUrl || undefined,
      warehouseId: warehouseId || warehouses[0]?.id || '',
      ...(enableExpiryTracking
        ? {
            trackExpiry: true,
            productionDate,
            expiryDate,
            batchNumber: batchNumber.trim() || undefined,
          }
        : {
            trackExpiry: false,
            productionDate: undefined,
            expiryDate: undefined,
            batchNumber: undefined,
          }),
    };

    if (editingProduct) {
      updateProduct({
        ...editingProduct,
        ...payloadData,
      });
    } else {
      const createdProduct = addProduct(payloadData);

      if (enableExpiryTracking && expiryDate) {
        addProductBatch({
          productId: createdProduct.id,
          productName: createdProduct.name,
          batchNumber: batchNumber.trim() || `LOT-${Date.now().toString().slice(-4)}`,
          expiryDate,
          warrantyMonths: 0,
          quantity: Math.max(0, quantity),
          notes: productionDate ? `تاريخ الإنتاج: ${productionDate}` : 'دفعة تأسيس أولية',
        });
      }
    }

    resetForm();
    closeModal('newProduct');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-emerald-50/60 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
              <Tag className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                {editingProduct ? `تعديل بيانات الصنف (${editingProduct.name})` : 'تأسيس وإضافة صنف جديد في الدليل'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {editingProduct
                  ? 'تعديل الاسم والأسعار والوحدات والرصيد الافتتاحي بكل مرونة'
                  : 'الخطوة الإلزامية قبل اختيار الصنف في فواتير المشتريات والمبيعات وحركة المخازن'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {/* Workflow info notice */}
          <div className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200/80 dark:border-teal-800/70 text-[11px] text-teal-800 dark:text-teal-200 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>
              بمجرد حفظ الصنف هنا يصبح متاحاً ومنظماً للاختيار الفوري في فواتير المشتريات والمبيعات ونقطة البيع.
            </span>
          </div>

          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Section 1: Identity & Basic Unit */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                اسم الصنف التجاري *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: مشروب غازي 250مل أو شاشة سامسونج..."
                className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-semibold"
                required
              />
            </div>

            {/* Product Image Upload + Instant Preview + Auto Compression */}
            <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="block text-xs font-bold text-slate-800 dark:text-slate-100">
                    صورة الصنف / المنتج (اختياري)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    تُضغط تلقائياً بحجم فائق الخفة لسرعة التصفح والمزامنة على الجوال
                  </span>
                </div>
                {imageCompressInfo && (
                  <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 rounded-md">
                    {imageCompressInfo}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="w-20 h-20 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0">
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt={name || 'صورة الصنف'}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImagePlus className="w-7 h-7 text-slate-300 dark:text-slate-600" />
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[200px]">
                  <label className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.99] text-white text-xs font-bold cursor-pointer transition-colors">
                    {isProcessingImage ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <ImagePlus className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {isProcessingImage
                        ? 'جارٍ ضغط الصورة...'
                        : imageUrl
                        ? 'تغيير الصورة'
                        : 'اختيار صورة من المعرض'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      disabled={isProcessingImage}
                      onChange={handleSelectProductImage}
                      className="sr-only"
                    />
                  </label>

                  <label className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold cursor-pointer transition-colors">
                    <Camera className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                    <span>التقاط بالكاميرا</span>
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={isProcessingImage}
                      onChange={handleSelectProductImage}
                      className="sr-only"
                    />
                  </label>

                  {imageUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl('');
                        setImageCompressInfo(null);
                        setImageError(null);
                      }}
                      className="min-h-[44px] inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                      <span>إزالة الصورة</span>
                    </button>
                  )}
                </div>
              </div>

              {imageError && (
                <div
                  role="alert"
                  className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-start gap-2 leading-relaxed"
                >
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{imageError}</span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  رمز الباركود / SKU
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setBarcode(generateBarcode(barcodePrefix))}
                    title="توليد باركود عشوائي"
                    className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-500 hover:text-emerald-600 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  التصنيف الرئيسي *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {PRESET_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__custom__">+ تصنيف مخصص...</option>
                </select>
                {category === '__custom__' && (
                  <input
                    type="text"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    placeholder="اكتب اسم التصنيف..."
                    className="mt-1.5 w-full text-xs px-2.5 py-1.5 rounded-lg border border-emerald-400 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
                  />
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  وحدة القياس الأساسية *
                </label>
                <select
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  <option value="حبة">حبة / قطعة</option>
                  <option value="كرتون">كرتون</option>
                  <option value="كيلو">كيلوغرام (كيلو)</option>
                  <option value="علبة">علبة</option>
                  <option value="رزمة">رزمة</option>
                  <option value="طقم">طقم</option>
                  <option value="متر">متر</option>
                  <option value="لتر">لتر</option>
                </select>
              </div>
            </div>

            {/* باركودات إضافية لنفس الصنف (#19) */}
            <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  تعدد الباركود لنفس الصنف (باركودات بديلة أو لموردين مختلفين)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={extraBarcodeInput}
                    onChange={(e) => setExtraBarcodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const clean = extraBarcodeInput.trim();
                        if (clean && clean !== barcode.trim() && !additionalBarcodes.includes(clean)) {
                          setAdditionalBarcodes((prev) => [...prev, clean]);
                          setExtraBarcodeInput('');
                        }
                      }
                    }}
                    placeholder="أدخل باركود إضافي واضغط +"
                    className="w-44 text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const clean = extraBarcodeInput.trim();
                      if (clean && clean !== barcode.trim() && !additionalBarcodes.includes(clean)) {
                        setAdditionalBarcodes((prev) => [...prev, clean]);
                        setExtraBarcodeInput('');
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    + إضافة
                  </button>
                </div>
              </div>
              {additionalBarcodes.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {additionalBarcodes.map((bc) => (
                    <span
                      key={bc}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-200"
                    >
                      <span>{bc}</span>
                      <button
                        type="button"
                        onClick={() => setAdditionalBarcodes((prev) => prev.filter((x) => x !== bc))}
                        className="text-rose-500 hover:text-rose-700 font-bold cursor-pointer"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Section 2: Pricing & Inventory Link */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                ربط أسعار التكلفة والبيع والرصيد الافتتاحي (للوحدة: {unit})
              </span>
              {salePrice > 0 && costPrice > 0 && (
                <span
                  className={`text-[11px] font-bold tabular-nums px-2 py-0.5 rounded-md ${
                    profitAmount >= 0
                      ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  }`}
                >
                  الهامش: {profitAmount >= 0 ? `+${profitMarginPct}%` : `${profitMarginPct}%`}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  سعر التكلفة (الشراء)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={costPrice || ''}
                  onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  سعر الجملة
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={wholesalePrice || ''}
                  onChange={(e) => setWholesalePrice(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  سعر نصف الجملة
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={halfWholesalePrice || ''}
                  onChange={(e) => setHalfWholesalePrice(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  سعر البيع (تجزئة) *
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={salePrice || ''}
                  onChange={(e) => setSalePrice(parseFloat(e.target.value) || 0)}
                  placeholder="0.00"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-emerald-500 dark:border-emerald-600 bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 font-bold font-mono tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  الرصيد الافتتاحي ({unit})
                </label>
                <input
                  type="number"
                  min="0"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  حد التنبيه الأدنى ({unit})
                </label>
                <input
                  type="number"
                  min="0"
                  value={minAlertQuantity}
                  onChange={(e) => setMinAlertQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  المستودع الأساسي
                </label>
                <select
                  value={warehouseId}
                  onChange={(e) => setWarehouseId(e.target.value)}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                >
                  {warehouses.length === 0 ? (
                    <option value="">-- لم يتم إنشاء مخزن بعد --</option>
                  ) : (
                    warehouses.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* الحد الأقصى للمخزون + موقع التموضع الفعلي (الممر / الرف) (#20, #26) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  الحد الأقصى للتخزين ({unit}) — اختياري
                </label>
                <input
                  type="number"
                  min="0"
                  value={maxStockQuantity || ''}
                  onChange={(e) => setMaxStockQuantity(Math.max(0, parseInt(e.target.value) || 0))}
                  placeholder="بدون حد أقصى"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  رقم الممر بالمخزن (Aisle)
                </label>
                <input
                  type="text"
                  value={aisleNumber}
                  onChange={(e) => setAisleNumber(e.target.value)}
                  placeholder="مثال: A2"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  رقم الرف / القاطع (Shelf)
                </label>
                <input
                  type="text"
                  value={shelfNumber}
                  onChange={(e) => setShelfNumber(e.target.value)}
                  placeholder="مثال: S04"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                />
              </div>
            </div>

            {/* المنطقة داخل المخزن (#26) + سياسة التكلفة (#30) + تتبع السيريال (#24) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  المنطقة / القسم الداخلي (Zone #26)
                </label>
                <input
                  type="text"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.target.value)}
                  placeholder="مثال: قسم المبردات / الدور 1"
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                  سياسة تقييم التكلفة (#30)
                </label>
                <select
                  value={costMethod}
                  onChange={(e) => setCostMethod(e.target.value as 'AVG' | 'FIFO' | 'LIFO')}
                  className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                >
                  <option value="AVG">المتوسط المرجح (AVG)</option>
                  <option value="FIFO">الوارد أولاً يصرف أولاً (FIFO)</option>
                  <option value="LIFO">الوارد أخيراً يصرف أولاً (LIFO)</option>
                </select>
              </div>
              <div className="flex items-end">
                <label className="w-full flex items-center gap-2 px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/50 dark:bg-indigo-950/30 cursor-pointer text-[11px] font-bold text-indigo-800 dark:text-indigo-200">
                  <input
                    type="checkbox"
                    checked={serialTrackingEnabled}
                    onChange={(e) => setSerialTrackingEnabled(e.target.checked)}
                    className="w-4 h-4 accent-indigo-600 cursor-pointer"
                  />
                  <span>تتبع السيريال / IMEI (#24)</span>
                </label>
              </div>
            </div>
          </div>

          {/* Section 3: Multi-Unit Conversion Engine */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-600" />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">
                    تعدد وحدات القياس للصنف (حبة / باكت / شدة / كرتون)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    أضف أكثر من وحدة لنفس الصنف مع معامل التحويل وسعر الشراء والبيع لكل وحدة ليتم الخصم من المخزون بدقة
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={enableMultiUnit}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setEnableMultiUnit(checked);
                  if (checked && extraUnits.length === 0) {
                    setExtraUnits([createDefaultExtraUnit(1)]);
                  }
                }}
                className="w-4 h-4 text-emerald-600 rounded cursor-pointer accent-emerald-600"
              />
            </label>

            {enableMultiUnit && (
              <div className="space-y-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700">
                <datalist id="extra-unit-presets">
                  <option value="باكت" />
                  <option value="شدة" />
                  <option value="درزن" />
                  <option value="كرتون" />
                  <option value="علبة" />
                  <option value="رزمة" />
                  <option value="صندوق" />
                  <option value="شوال" />
                </datalist>

                {extraUnits.map((eu, uIdx) => (
                  <div
                    key={eu.id}
                    className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
                        وحدة إضافية #{uIdx + 1}: 1 {eu.name || 'وحدة'} = {eu.conversionFactor} {unit}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setExtraUnits((prev) => prev.filter((_, idx) => idx !== uIdx))
                        }
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="حذف هذه الوحدة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          اسم الوحدة
                        </label>
                        <input
                          type="text"
                          list="extra-unit-presets"
                          value={eu.name}
                          onChange={(e) =>
                            setExtraUnits((prev) =>
                              prev.map((row, idx) =>
                                idx === uIdx ? { ...row, name: e.target.value } : row
                              )
                            )
                          }
                          placeholder="باكت / كرتون..."
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          معامل التحويل ({unit})
                        </label>
                        <input
                          type="number"
                          min={2}
                          value={eu.conversionFactor}
                          onChange={(e) =>
                            setExtraUnits((prev) =>
                              prev.map((row, idx) =>
                                idx === uIdx
                                  ? {
                                      ...row,
                                      conversionFactor: Math.max(2, parseInt(e.target.value) || 2),
                                    }
                                  : row
                              )
                            )
                          }
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono tabular-nums"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          سعر الشراء للوحدة
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={eu.costPrice || ''}
                          onChange={(e) =>
                            setExtraUnits((prev) =>
                              prev.map((row, idx) =>
                                idx === uIdx
                                  ? { ...row, costPrice: parseFloat(e.target.value) || 0 }
                                  : row
                              )
                            )
                          }
                          placeholder={String(Math.round((costPrice || 0) * eu.conversionFactor * 100) / 100)}
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-sky-300 dark:border-sky-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold tabular-nums text-sky-700 dark:text-sky-300"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          سعر التجزئة للوحدة *
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={eu.price || ''}
                          onChange={(e) =>
                            setExtraUnits((prev) =>
                              prev.map((row, idx) =>
                                idx === uIdx
                                  ? { ...row, price: parseFloat(e.target.value) || 0 }
                                  : row
                              )
                            )
                          }
                          placeholder={String(Math.round((salePrice || 0) * eu.conversionFactor * 0.95))}
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-emerald-400 bg-slate-50 dark:bg-slate-800 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          سعر الجملة للوحدة
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="any"
                          value={eu.wholesalePrice || ''}
                          onChange={(e) =>
                            setExtraUnits((prev) =>
                              prev.map((row, idx) =>
                                idx === uIdx
                                  ? { ...row, wholesalePrice: parseFloat(e.target.value) || 0 }
                                  : row
                              )
                            )
                          }
                          placeholder={String(Math.round((wholesalePrice || salePrice * 0.88) * eu.conversionFactor))}
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-indigo-300 dark:border-indigo-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold tabular-nums text-indigo-700 dark:text-indigo-300"
                        />
                      </div>

                      <div>
                        <label className="block text-[10px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                          باركود الوحدة (اختياري)
                        </label>
                        <input
                          type="text"
                          value={eu.barcode}
                          onChange={(e) =>
                            setExtraUnits((prev) =>
                              prev.map((row, idx) =>
                                idx === uIdx ? { ...row, barcode: e.target.value } : row
                              )
                            )
                          }
                          placeholder="باركود خاص"
                          className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-mono tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setExtraUnits((prev) => [...prev, createDefaultExtraUnit(prev.length + 1)])
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>+ إضافة وحدة قياس أخرى (باكت / كرتون...)</span>
                  </button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    إجمالي الوحدات: {1 + extraUnits.length}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Section 4: Production & Expiry Date (Optional for Food/Sensitive items) */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-amber-600" />
                <div>
                  <span className="text-xs font-bold text-slate-900 dark:text-white block">
                    تاريخ الإنتاج والصلاحية (اختياري للأصناف الغذائية والحساسة)
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    يرتبط تلقائياً بسجل التشغيلات لتنبيهك قبل انتهاء الصلاحية
                  </span>
                </div>
              </div>
              <input
                type="checkbox"
                checked={enableExpiryTracking}
                onChange={(e) => setEnableExpiryTracking(e.target.checked)}
                className="w-4 h-4 text-amber-600 rounded cursor-pointer accent-amber-600"
              />
            </label>

            {enableExpiryTracking && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    تاريخ الإنتاج
                  </label>
                  <input
                    type="date"
                    value={productionDate}
                    onChange={(e) => setProductionDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    تاريخ انتهاء الصلاحية *
                  </label>
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-amber-400 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold tabular-nums"
                    required={enableExpiryTracking}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-300 mb-1">
                    رقم التشغيلة (Batch)
                  </label>
                  <input
                    type="text"
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    placeholder="LOT-26-001"
                    className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-5 py-2.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>{editingProduct ? 'حفظ تعديلات الصنف' : 'حفظ وتأسيس الصنف في الدليل'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
