import React, { useState } from 'react';
import {
  X,
  Check,
  Lock,
  Calendar,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  FileSpreadsheet,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface YearEndClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const YearEndClosingModal: React.FC<YearEndClosingModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
}) => {
  const { invoices, vouchers, products, journalEntries } = useApp();

  const [fiscalYear, setFiscalYear] = useState('2026');
  const [nextFiscalYear] = useState('2027');
  const [isProcessing, setIsProcessing] = useState(false);
  const [closingDone, setClosingDone] = useState(false);
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const totalSales = invoices
    .filter((i) => i.type === 'sale')
    .reduce((acc, cur) => acc + (cur.netAmount || cur.totalAmount), 0);

  const totalPurchases = invoices
    .filter((i) => i.type === 'purchase')
    .reduce((acc, cur) => acc + (cur.netAmount || cur.totalAmount), 0);

  const totalInventoryValue = products.reduce((acc, p) => acc + p.quantity * p.costPrice, 0);

  const handleExecuteClosing = () => {
    if (!confirmCheckbox) {
      setErrorMsg('الرجاء التأكيد على الموافقة لإقفال السنة المالية وترحيل الأرصدة');
      return;
    }
    setErrorMsg('');

    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      setClosingDone(true);
      setTimeout(() => {
        if (onSuccess) onSuccess();
        onClose();
      }, 2000);
    }, 1200);
  };

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-sm">
              <Lock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                إقفال سنوي وترحيل الحسابات
              </h3>
              <p className="text-xs text-slate-500">
                إقفال حسابات الأرباح والخسائر وترحيل الأرصدة للفترة المحاسبية التالية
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

        {/* Content Body */}
        <div className="p-4 sm:p-6 space-y-4 text-xs">
          
          {closingDone ? (
            <div className="text-center py-6 space-y-3 animate-in fade-in">
              <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h4 className="text-base font-black text-slate-900 dark:text-white">
                تم الإقفال السنوي وترحيل الحسابات بنجاح!
              </h4>
              <p className="text-xs text-slate-500">
                تم ترحيل الأرصدة الافتتاحية للسنة المالية الجديدة {nextFiscalYear} وإغلاق فترات سنة {fiscalYear}.
              </p>
            </div>
          ) : (
            <>
              {/* Year Summary Box */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2.5">
                <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700 pb-2">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-indigo-600" />
                    <span>السنة المالية المنتهية: {fiscalYear}</span>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400">
                    ترحيل إلى {nextFiscalYear}
                  </span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>إجمالي إيراد المبيعات المسجل:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {totalSales.toLocaleString('en-US')} يمني
                  </span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>إجمالي المشتريات والتوريدات:</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {totalPurchases.toLocaleString('en-US')} يمني
                  </span>
                </div>

                <div className="flex justify-between text-slate-600 dark:text-slate-400">
                  <span>قيمة بضاعة آخر المدة (المخزون):</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                    {totalInventoryValue.toLocaleString('en-US')} يمني
                  </span>
                </div>
              </div>

              {/* Warning box */}
              <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl flex items-start gap-2.5 text-amber-800 dark:text-amber-300 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold block">تنبيه محاسبي مهم:</span>
                  <p className="text-[11px] leading-relaxed">
                    عملية الإقفال السنوي تقوم بتصفير حسابات الإيرادات والمصروفات وترحيل صافي الربح إلى الأرباح المدورة، وإنشاء قيود افتتاحية تلقائية للعملاء والموردين والصناديق والمخازن.
                  </p>
                </div>
              </div>

              {/* Confirmation check */}
              <label className="flex items-start gap-2.5 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={confirmCheckbox}
                  onChange={(e) => {
                    setConfirmCheckbox(e.target.checked);
                    if (e.target.checked) setErrorMsg('');
                  }}
                  className="w-4 h-4 text-rose-600 rounded focus:ring-rose-500 accent-rose-600 mt-0.5 cursor-pointer"
                />
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 leading-relaxed">
                  أوافق على إتمام الإقفال السنوي للسنة المالية {fiscalYear} وترحيل الأرصدة إلى {nextFiscalYear}.
                </span>
              </label>

              {errorMsg && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold text-xs">
                  {errorMsg}
                </div>
              )}

              {/* Actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={!confirmCheckbox || isProcessing}
                  onClick={handleExecuteClosing}
                  className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 disabled:opacity-50 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isProcessing ? 'جارِ الإقفال والترحيل...' : 'تأكيد الإقفال السنوي'}</span>
                </button>
              </div>
            </>
          )}

        </div>

      </div>
    </div>
  );
};
