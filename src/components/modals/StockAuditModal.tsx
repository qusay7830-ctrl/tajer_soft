import React, { useState } from 'react';
import {
  X,
  Check,
  ClipboardList,
  Search,
  Printer,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface StockAuditModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StockAuditModal: React.FC<StockAuditModalProps> = ({ isOpen, onClose }) => {
  const { products, warehouses, applyStockAuditAdjustments } = useApp();

  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string>(warehouses[0]?.id || '');
  const [actualCounts, setActualCounts] = useState<{ [id: string]: number }>({});
  const [auditDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [isBlindMode, setIsBlindMode] = useState(true);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  React.useEffect(() => {
    if (isOpen) {
      const map: { [id: string]: number } = {};
      products.forEach((p) => {
        map[p.id] = p.quantity;
      });
      setActualCounts(map);
      setSaveNotice(null);
    }
  }, [isOpen, products]);

  if (!isOpen) return null;

  const filteredProducts = products.filter(
    (p) => !selectedWarehouseId || p.warehouseId === selectedWarehouseId
  );

  const handleCountChange = (productId: string, val: number) => {
    setActualCounts((prev) => ({
      ...prev,
      [productId]: Math.max(0, val),
    }));
  };

  const handleApplyAudit = () => {
    const entries = filteredProducts.map((prod) => ({
      productId: prod.id,
      actualQty: actualCounts[prod.id] !== undefined ? actualCounts[prod.id] : prod.quantity,
    }));

    const result = applyStockAuditAdjustments(entries, `جرد مخزني بتاريخ ${auditDate}`);
    setSaveNotice(result.message);
    setTimeout(() => {
      setSaveNotice(null);
      onClose();
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
              <ClipboardList className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                محضر جرد مخزني (مطابقة الرصيد الفعلي مع النظام)
              </h3>
              <p className="text-xs text-slate-500">
                تسجيل الكميات الفعلية ومطابقة العجز والزيادة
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

        {/* Filter bar */}
        <div className="p-4 bg-slate-50/50 dark:bg-slate-850 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-bold text-slate-700 dark:text-slate-300">مخزن الجرد:</span>
            <select
              value={selectedWarehouseId}
              onChange={(e) => setSelectedWarehouseId(e.target.value)}
              className="text-xs px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none"
            >
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name} {w.isReadyGoods ? '(الإنتاج التام)' : ''}
                </option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={isBlindMode}
              onChange={(e) => setIsBlindMode(e.target.checked)}
              className="w-3.5 h-3.5 accent-amber-600 cursor-pointer"
            />
            <span>وضع الجرد العمياء — إخفاء الرصيد الدفتري (#21)</span>
          </label>

          <div className="text-slate-500 font-mono">
            تاريخ الجرد: <strong className="text-slate-900 dark:text-white">{auditDate}</strong>
          </div>
        </div>

        {/* Notice */}
        {saveNotice && (
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-b border-emerald-200 text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{saveNotice}</span>
          </div>
        )}

        {/* Audit Table */}
        <div className="p-4 overflow-y-auto flex-1">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-3">اسم الصنف</th>
                <th className="p-3 w-28 text-center font-mono">الباركود</th>
                {!isBlindMode && <th className="p-3 w-24 text-center">الرصيد الدفتري</th>}
                <th className="p-3 w-28 text-center">الرصيد الفعلي (المجرود)</th>
                {!isBlindMode && <th className="p-3 w-24 text-center">الفارق</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
              {filteredProducts.map((prod) => {
                const bookQty = prod.quantity;
                const actualQty = actualCounts[prod.id] !== undefined ? actualCounts[prod.id] : bookQty;
                const diff = actualQty - bookQty;

                return (
                  <tr key={prod.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                    <td className="p-3 font-bold text-slate-900 dark:text-white">
                      {prod.name}
                    </td>
                    <td className="p-3 text-center font-mono text-slate-500">
                      {prod.barcode}
                    </td>
                    {!isBlindMode && (
                      <td className="p-3 text-center font-bold font-mono text-slate-700 dark:text-slate-300 tabular-nums">
                        {bookQty} {prod.unit}
                      </td>
                    )}
                    <td className="p-3 text-center">
                      <input
                        type="number"
                        min="0"
                        value={actualQty}
                        onChange={(e) => handleCountChange(prod.id, parseInt(e.target.value) || 0)}
                        className="w-20 text-center font-bold font-mono text-xs py-1 rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </td>
                    {!isBlindMode && (
                      <td className="p-3 text-center font-mono font-bold text-xs tabular-nums">
                        {diff === 0 ? (
                          <span className="text-slate-400">0</span>
                        ) : diff > 0 ? (
                          <span className="text-emerald-600 dark:text-emerald-400">+{diff} (زيادة)</span>
                        ) : (
                          <span className="text-rose-600 dark:text-rose-400">{diff} (عجز)</span>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Footer actions */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            إغلاق
          </button>

          <button
            type="button"
            onClick={handleApplyAudit}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Check className="w-4 h-4" />
            <span>اعتماد وتثبيت الجرد المخزني</span>
          </button>
        </div>

      </div>
    </div>
  );
};
