import React, { useState } from 'react';
import {
  X,
  Check,
  ArrowRightLeft,
  AlertTriangle,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const StockTransferModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    warehouses,
    products,
    addWarehouseTransfer,
    securitySettings,
  } = useApp();

  const [fromWarehouseId, setFromWarehouseId] = useState('');
  const [toWarehouseId, setToWarehouseId] = useState('');
  const [productId, setProductId] = useState('');
  const [quantity, setQuantity] = useState<number>(1);
  const [performedBy, setPerformedBy] = useState(securitySettings.activeUserName || 'مدير النظام');
  const [notes, setNotes] = useState('');
  const [requireApproval, setRequireApproval] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  React.useEffect(() => {
    if (modalState.stockTransfer) {
      setFormError(null);
      if (!fromWarehouseId && warehouses[0]?.id) {
        setFromWarehouseId(warehouses.find((w) => w.isReadyGoods)?.id || warehouses[0].id);
      }
      if (!toWarehouseId && warehouses.length > 1) {
        setToWarehouseId(warehouses.find((w) => !w.isReadyGoods)?.id || warehouses[1]?.id || '');
      }
      if (!productId && products[0]?.id) {
        setProductId(products[0].id);
      }
    }
  }, [modalState.stockTransfer, warehouses, products, fromWarehouseId, toWarehouseId, productId]);

  if (!modalState.stockTransfer) return null;

  const selectedProduct = products.find((p) => p.id === productId);
  const fromWh = warehouses.find((w) => w.id === fromWarehouseId);
  const toWh = warehouses.find((w) => w.id === toWarehouseId);

  const handleSubmit = () => {
    if (warehouses.length < 2) {
      setFormError('يجب تعريف مخزنين على الأقل لإجراء تحويل مخزني بينهما.');
      return;
    }
    if (!fromWarehouseId || !toWarehouseId || fromWarehouseId === toWarehouseId) {
      setFormError('الرجاء اختيار مخزنين مختلفين لإتمام التحويل.');
      return;
    }
    if (!selectedProduct) {
      setFormError('الرجاء اختيار الصنف المراد تحويله.');
      return;
    }
    if (quantity <= 0) {
      setFormError('الرجاء كتابة كمية صحيحة أكبر من الصفر.');
      return;
    }
    if (quantity > selectedProduct.quantity) {
      setFormError(
        `الكمية المطلوبة (${quantity}) أكبر من المتوفر في المستودع (${selectedProduct.quantity} ${selectedProduct.unit}).`
      );
      return;
    }

    setFormError(null);
    addWarehouseTransfer({
      fromWarehouseId,
      toWarehouseId,
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      quantity,
      performedBy: performedBy.trim() || securitySettings.activeUserName,
      notes: notes.trim() || `تحويل بضاعة من ${fromWh?.name} إلى ${toWh?.name}`,
      requireApproval,
    });

    setRequireApproval(false);
    closeModal('stockTransfer');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-amber-50/50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-sm">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                إذن تحويل بين المخازن
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                نقل كميات البضائع بين المستودعات والمعارض ومخزن الإنتاج التام
              </p>
            </div>
          </div>
          <button
            onClick={() => closeModal('stockTransfer')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                من مستودع (المصدر) *
              </label>
              <select
                value={fromWarehouseId}
                onChange={(e) => setFromWarehouseId(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.isReadyGoods ? '(الإنتاج التام)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                إلى مستودع (الوجهة) *
              </label>
              <select
                value={toWarehouseId}
                onChange={(e) => setToWarehouseId(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} {w.isReadyGoods ? '(الإنتاج التام)' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              الصنف المراد تحويله *
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (المتوفر الحالي: {p.quantity} {p.unit})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                الكمية المحولة *
              </label>
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                className="w-full text-sm font-bold text-center px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none tabular-nums"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                الموظف المسؤول عن التحويل
              </label>
              <div className="relative">
                <UserCheck className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={performedBy}
                  onChange={(e) => setPerformedBy(e.target.value)}
                  placeholder="اسم الموظف..."
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              ملاحظات أو سبب التحويل
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="مثال: تغذية صالة العرض بالبضائع الجاهزة أو طلب فرع..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
            />
          </div>

          <label className="flex items-center gap-2.5 p-3 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/50 dark:bg-amber-950/20 cursor-pointer text-xs">
            <input
              type="checkbox"
              checked={requireApproval}
              onChange={(e) => setRequireApproval(e.target.checked)}
              className="w-4 h-4 accent-amber-600 cursor-pointer"
            />
            <div>
              <span className="font-bold text-slate-800 dark:text-slate-200 block">
                حفظ كطلب تحويل معلق بانتظار موافقة المدير (#27)
              </span>
              <span className="text-[11px] text-slate-500">
                لن تُخصم الكمية من المستودع إلا بعد اعتماد مدير المخازن
              </span>
            </div>
          </label>

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <button
            type="button"
            onClick={() => closeModal('stockTransfer')}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            إلغاء
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>تنفيذ التحويل المخزني</span>
          </button>
        </div>

      </div>
    </div>
  );
};
