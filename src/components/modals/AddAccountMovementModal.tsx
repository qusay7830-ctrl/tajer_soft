import React, { useState } from 'react';
import {
  X,
  Plus,
  Check,
  Building2,
  Calendar,
  DollarSign,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';

export interface AccountLedgerItem {
  id: string;
  code: string;
  name: string;
  parentCategory: string; // e.g. "عام#الصناديق"
  currency: string;
  type: 'debit' | 'credit' | 'treasury' | 'inventory' | 'revenue' | 'expense';
  movementType?: string; // e.g. "حركة توريد", "سند قبض", "فاتورة بيع", "رصيد افتتاحي"
  referenceNo?: string;
  date?: string;
  debit: number; // مدين / لك
  credit: number; // دائن / عليك
  balance: number; // الرصيد الصافي
  notes?: string;
}

interface AddAccountMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (movement: Omit<AccountLedgerItem, 'id'>) => void;
  accountCategory: string;
  currencyName: string;
}

export const AddAccountMovementModal: React.FC<AddAccountMovementModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  accountCategory,
  currencyName,
}) => {
  const [name, setName] = useState('');
  const [movementType, setMovementType] = useState('سند قبض نقدي');
  const [movementSide, setMovementSide] = useState<'debit' | 'credit'>('debit'); // لك (مدين) أو عليك (دائن)
  const [amount, setAmount] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [errorMsg, setErrorMsg] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('الرجاء كتابة اسم الصندوق / الحساب / البيان');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setErrorMsg('الرجاء إدخال مبلغ صحيح');
      return;
    }
    setErrorMsg('');

    const debitVal = movementSide === 'debit' ? numAmount : 0;
    const creditVal = movementSide === 'credit' ? numAmount : 0;

    onAdd({
      code: `AC-${Math.floor(1000 + Math.random() * 9000)}`,
      name: name.trim(),
      parentCategory: accountCategory,
      currency: currencyName,
      type: movementSide,
      movementType,
      referenceNo: `TRX-${Date.now().toString().slice(-4)}`,
      date,
      debit: debitVal,
      credit: creditVal,
      balance: debitVal - creditVal,
      notes: notes.trim(),
    });

    setName('');
    setAmount('');
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-sm">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                إضافة حركة / حساب جديد
              </h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {accountCategory}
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
          
          {/* اسم الحساب / الصندوق */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              اسم الحساب / الصندوق / الطرف *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: الصندوق الرئيسي - الفرع أو حساب المبيعات..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-500 focus:outline-none font-semibold"
              required
            />
          </div>

          {/* نوع الحركة والجهة: لك (مدين) أو عليك (دائن) */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              طبيعة الحركة المالية (لك / عليك) *
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMovementSide('debit')}
                className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  movementSide === 'debit'
                    ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>لك (مدين +)</span>
              </button>

              <button
                type="button"
                onClick={() => setMovementSide('credit')}
                className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  movementSide === 'credit'
                    ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 ring-1 ring-rose-600'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>عليك (دائن -)</span>
              </button>
            </div>
          </div>

          {/* وصف الحركة وتاريخها */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نوع الحركة
              </label>
              <select
                value={movementType}
                onChange={(e) => setMovementType(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
              >
                <option value="سند قبض نقدي">سند قبض نقدي</option>
                <option value="سند صرف نقدي">سند صرف نقدي</option>
                <option value="قيد يومي افتتاحي">قيد يومي افتتاحي</option>
                <option value="إيراد مبيعات">إيراد مبيعات</option>
                <option value="حركة استلام بضاعة">حركة استلام بضاعة</option>
                <option value="تسوية حساب">تسوية حساب</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تاريخ الحركة
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:outline-none"
              />
            </div>
          </div>

          {/* المبلغ */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              المبلغ ({currencyName}) *
            </label>
            <input
              type="number"
              min="1"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
              placeholder="0"
              className="w-full text-sm font-bold font-mono px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:ring-2 focus:ring-emerald-500 focus:outline-none"
              required
            />
          </div>

          {/* ملاحظات */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              ملاحظات
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب تفاصيل إضافية..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none"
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
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>إضافة الحركة</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
