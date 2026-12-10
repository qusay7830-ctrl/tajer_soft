import React, { useState } from 'react';
import {
  X,
  Check,
  Scale,
  Package,
  Plus,
  Minus,
  Warehouse as WarehouseIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdjust: (adjustment: {
    productId: string;
    productName: string;
    warehouseId: string;
    adjustmentType: 'surplus' | 'deficit'; // زيادة أو عجز
    differenceQty: number;
    reason: string;
    date: string;
  }) => void;
}

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  isOpen,
  onClose,
  onAdjust,
}) => {
  const { products, warehouses } = useApp();

  const [productId, setProductId] = useState(products[0]?.id || '');
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id || '');
  const [adjustmentType, setAdjustmentType] = useState<'surplus' | 'deficit'>('deficit');
  const [differenceQty, setDifferenceQty] = useState<number | ''>(1);
  const [reason, setReason] = useState('تسوية جردية دورية (مطابقة مع الجرد الفعلي)');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const currentProduct = products.find((p) => p.id === productId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || !warehouseId) {
      setErrorMsg('يرجى تسجيل صنف ومخزن واحد على الأقل قبل تنفيذ التسوية.');
      return;
    }
    const qty = Number(differenceQty);
    if (!qty || qty <= 0) {
      setErrorMsg('الرجاء إدخال كمية فارق صحيحة أكبر من الصفر');
      return;
    }
    setErrorMsg('');

    onAdjust({
      productId,
      productName: currentProduct?.name || 'صنف',
      warehouseId,
      adjustmentType,
      differenceQty: qty,
      reason: reason.trim(),
      date,
    });

    onClose();
  };

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                تسوية مخزنية (معالجة الفروقات)
              </h3>
              <p className="text-[11px] text-slate-500">
                تعديل العجز والزيادة في أرصدة المخزون
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold text-xs">
              {errorMsg}
            </div>
          )}
          
          {/* نوع التسوية: عجز (نقص) أو زيادة (فائض) */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              نوع التسوية والفارق *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjustmentType('deficit')}
                className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  adjustmentType === 'deficit'
                    ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 ring-1 ring-rose-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Minus className="w-3.5 h-3.5" />
                <span>عجز ونقص (تخفيض الرصيد)</span>
              </button>

              <button
                type="button"
                onClick={() => setAdjustmentType('surplus')}
                className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  adjustmentType === 'surplus'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>زيادة وفائض (إضافة للرصيد)</span>
              </button>
            </div>
          </div>

          {/* اختيار الصنف */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              الصنف المراد تسويته *
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (الرصيد الدفتري الحالي: {p.quantity} {p.unit})
                </option>
              ))}
            </select>
          </div>

          {/* اختيار المخزن */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              المخزن المعني *
            </label>
            <select
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isReadyGoods ? '(الإنتاج التام)' : ''}
                </option>
              ))}
            </select>
          </div>

          {/* كمية الفارق وتاريخ التسوية */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                كمية الفارق (بالوحدة) *
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={differenceQty}
                onChange={(e) => setDifferenceQty(e.target.value === '' ? '' : parseInt(e.target.value))}
                placeholder="1"
                className="w-full text-sm font-bold font-mono px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تاريخ إذن التسوية
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {/* سبب التسوية */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              سبب التسوية المخزنية *
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: تلف أثناء النقل، بضاعة زائدة من المورد، تسوية جرد..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
              required
            />
          </div>

          {/* أزرار التحكم */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>اعتماد التسوية المخزنية</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
