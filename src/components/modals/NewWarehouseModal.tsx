import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  Building2,
  MapPin,
  AlertTriangle,
} from 'lucide-react';
import { Warehouse } from '../../types';

interface NewWarehouseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddWarehouse: (warehouse: Warehouse) => void;
  editingWarehouse?: Warehouse | null;
  onUpdateWarehouse?: (warehouse: Warehouse) => void;
}

export const NewWarehouseModal: React.FC<NewWarehouseModalProps> = ({
  isOpen,
  onClose,
  onAddWarehouse,
  editingWarehouse = null,
  onUpdateWarehouse,
}) => {
  const [name, setName] = useState('');
  const [location, setLocation] = useState('');
  const [isReadyGoods, setIsReadyGoods] = useState(false);
  const [isSamplesWarehouse, setIsSamplesWarehouse] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormError(null);
      if (editingWarehouse) {
        setName(editingWarehouse.name);
        setLocation(editingWarehouse.location || '');
        setIsReadyGoods(Boolean(editingWarehouse.isReadyGoods));
        setIsSamplesWarehouse(Boolean(editingWarehouse.isSamplesWarehouse));
      } else {
        setName('');
        setLocation('');
        setIsReadyGoods(false);
        setIsSamplesWarehouse(false);
      }
    }
  }, [isOpen, editingWarehouse]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('الرجاء كتابة اسم المخزن أو المستودع.');
      return;
    }

    setFormError(null);

    if (editingWarehouse && onUpdateWarehouse) {
      onUpdateWarehouse({
        ...editingWarehouse,
        name: name.trim(),
        location: location.trim(),
        isReadyGoods,
        isSamplesWarehouse,
      });
    } else {
      const newWarehouse: Warehouse = {
        id: `wh-${Date.now()}`,
        name: name.trim(),
        location: location.trim(),
        isReadyGoods,
        isSamplesWarehouse,
        itemCount: 0,
        totalValue: 0,
      };
      onAddWarehouse(newWarehouse);
    }

    setName('');
    setLocation('');
    setIsReadyGoods(false);
    setIsSamplesWarehouse(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-sm">
              <Building2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                {editingWarehouse ? `تعديل بيانات المخزن (${editingWarehouse.name})` : 'تعريف مخزن جديد في النظام'}
              </h3>
              <p className="text-[11px] text-slate-500">
                {editingWarehouse ? 'تحديث اسم وموقع وتصنيف المخزن' : 'إضافة مستودع أو مخزن إلى شجرة المخازن'}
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
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              اسم المخزن / المستودع *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: المخزن الرئيسي، مخزن الإنتاج التام، مخزن التوزيع..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none font-semibold"
              required
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              الموقع الجغرافي / العنوان
            </label>
            <div className="relative">
              <MapPin className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="مثال: الشارع العام - الدور الأرضي (اختياري)"
                className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={isReadyGoods}
                onChange={(e) => setIsReadyGoods(e.target.checked)}
                className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 accent-amber-600 cursor-pointer"
              />
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                  مخزن الإنتاج التام (بضائع جاهزة للبيع)
                </span>
                <span className="text-[10px] text-slate-500 block">
                  سيتم تمييز هذا المخزن كمستودع رئيسي للصرف والبيع المباشر
                </span>
              </div>
            </label>

            <label className="flex items-center gap-2.5 p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 cursor-pointer">
              <input
                type="checkbox"
                checked={isSamplesWarehouse}
                onChange={(e) => setIsSamplesWarehouse(e.target.checked)}
                className="w-4 h-4 text-emerald-600 rounded accent-emerald-600 cursor-pointer"
              />
              <div>
                <span className="font-bold text-emerald-900 dark:text-emerald-200 block text-xs">
                  مخزن العينات المجانية والهدايا الترويجية (#16)
                </span>
                <span className="text-[10px] text-slate-500 block">
                  تُوجَّه إليه تلقائياً فواتير العينات المجانية الواردة من الموردين
                </span>
              </div>
            </label>
          </div>

          {/* Action buttons */}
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
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>{editingWarehouse ? 'حفظ التعديلات' : 'إضافة المخزن'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

