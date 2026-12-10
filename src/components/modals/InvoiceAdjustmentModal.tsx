import React, { useState } from 'react';
import { X, Scale, Lock, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Invoice } from '../../types';
import { useApp } from '../../context/AppContext';

interface InvoiceAdjustmentModalProps {
  invoice: Invoice | null;
  onClose: () => void;
}

export const InvoiceAdjustmentModal: React.FC<InvoiceAdjustmentModalProps> = ({
  invoice,
  onClose,
}) => {
  const { createInvoiceAdjustment } = useApp();
  const [adjType, setAdjType] = useState<'credit_note' | 'debit_note'>('credit_note');
  const [amount, setAmount] = useState<string>('1000');
  const [reason, setReason] = useState<string>('');
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  if (!invoice) return null;

  const currencyLabel =
    invoice.currencyCode === 'YER' ? 'يمني' : invoice.currencySymbol || 'يمني';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount) || 0;
    if (numericAmount <= 0 || !reason.trim()) return;

    const entry = createInvoiceAdjustment(invoice, reason.trim(), numericAmount, adjType);
    setDoneMessage(`تم اعتماد قيد التسوية (${entry.entryNumber}) وتحديث أرصدة الحسابات دون المساس بالفاتورة الأصلية.`);
    setTimeout(() => {
      setDoneMessage(null);
      onClose();
    }, 1100);
  };

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden animate-in zoom-in-95"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 bg-amber-50/70 dark:bg-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>قيد تسوية محاسبي للفاتورة المقفلة</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                حماية سلامة البيانات (منع التعديل المزدوج)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs">
          {/* Lock explanation notice */}
          <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-start gap-2.5">
            <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">
                الفاتورة ({invoice.invoiceNumber}) مقفلة نهائياً ولا يمكن تعديلها أو حذفها
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                للحفاظ على توازن الحسابات والقيود، تُسجَّل أي فروقات عبر قيد تسوية مستقل مرتبط برقم الفاتورة.
              </p>
            </div>
          </div>

          {/* Invoice Info Summary */}
          <div className="grid grid-cols-2 gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px]">
            <div>
              <span className="text-slate-400 block">العميل / المورد:</span>
              <span className="font-bold text-slate-900 dark:text-white">{invoice.partyName}</span>
            </div>
            <div>
              <span className="text-slate-400 block">صافي الفاتورة الأصلي:</span>
              <span className="font-bold font-mono text-slate-900 dark:text-white tabular-nums">
                {(invoice.netAmount ?? invoice.totalAmount).toLocaleString('en-US')} {currencyLabel}
              </span>
            </div>
          </div>

          {/* Adjustment Type */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              نوع التسوية المحاسبية:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setAdjType('credit_note')}
                className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                  adjType === 'credit_note'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                إشعار دائن (خصم / تخفيض مبلغ)
              </button>
              <button
                type="button"
                onClick={() => setAdjType('debit_note')}
                className={`p-2.5 rounded-xl border text-center font-bold transition-all cursor-pointer ${
                  adjType === 'debit_note'
                    ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                إشعار مدين (إضافة فرق سعر)
              </button>
            </div>
          </div>

          {/* Amount */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              مبلغ التسوية ({currencyLabel}) *
            </label>
            <input
              type="number"
              min="1"
              step="any"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold tabular-nums"
            />
          </div>

          {/* Reason */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              سبب التسوية والبيان المحاسبي *
            </label>
            <textarea
              rows={2}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: فرق تسعيرة متفق عليه بعد الاعتماد، أو خصم تالف جزء من البضاعة..."
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          {doneMessage && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{doneMessage}</span>
            </div>
          )}

          {/* Footer */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Scale className="w-4 h-4" />
              <span>اعتماد قيد التسوية</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
