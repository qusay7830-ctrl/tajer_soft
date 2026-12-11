import React, { useState } from 'react';
import {
  X,
  Calculator,
  Paperclip,
  Check,
  BookOpen,
  Image as ImageIcon,
  Calendar,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  compressImageFile,
  formatPermissionOrFileError,
} from '../../utils/mediaPermissions';

interface OpeningBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const OpeningBalanceModal: React.FC<OpeningBalanceModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { accounts, addJournalEntry } = useApp();

  // 1. البيانات: اختيار الحساب (مثل حساب رأس المال)
  const [selectedAccountId, setSelectedAccountId] = useState<string>(
    accounts[0]?.id || 'acc-capital'
  );
  const [customAccountName, setCustomAccountName] = useState('رأس مال المؤسسة المعتمد');

  // 2. حقل إدخال المبلغ (مع آلة حاسبة)
  const [amount, setAmount] = useState<number | ''>('');
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcInput, setCalcInput] = useState('');

  // 3. التاريخ
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  // 4. ملاحظات
  const [notes, setNotes] = useState('');

  // 5. إمكانية إرفاق صورة
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentData, setAttachmentData] = useState<string>('');

  // 6. العملة: تحديد العملة (يمني، دولار، سعودي)
  const [currency, setCurrency] = useState<'يمني' | 'دولار' | 'سعودي'>('يمني');

  // 7. طبيعة الحركة: تحديد نوع الرصيد (أزرار مدين / دائن)
  const [balanceNature, setBalanceNature] = useState<'debit' | 'credit'>('credit'); // رأس المال دائن عادة

  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  // File upload handler
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError(null);
    if (file.type.startsWith('image/')) {
      const res = await compressImageFile(file, {
        maxSide: 640,
        quality: 0.78,
        maxFileSizeMB: 8,
        maxOutputKB: 65,
      });
      if (!res.ok || !res.dataUrl) {
        setFormError(res.errorMessage || formatPermissionOrFileError(null, 'media'));
        return;
      }
      setAttachmentName(file.name);
      setAttachmentData(res.dataUrl);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('حجم المرفق يتجاوز 5 ميجابايت — يرجى اختيار ملف أصغر.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => {
      setFormError(formatPermissionOrFileError(reader.error, 'files'));
    };
    reader.onloadend = () => {
      if (reader.result) {
        setAttachmentName(file.name);
        setAttachmentData(String(reader.result));
      }
    };
    try {
      reader.readAsDataURL(file);
    } catch (err) {
      setFormError(formatPermissionOrFileError(err, 'files'));
    }
  };

  // Calculator logic
  const handleCalcButton = (val: string) => {
    if (val === 'C') {
      setCalcInput('');
    } else if (val === '=') {
      try {
        // Safe evaluation of mathematical characters
        const sanitized = calcInput.replace(/[^0-9+\-*/.]/g, '');
        // eslint-disable-next-line no-eval
        const result = Function(`'use strict'; return (${sanitized})`)();
        if (typeof result === 'number' && !isNaN(result)) {
          setAmount(result);
          setCalcInput(String(result));
        }
      } catch (err) {
        setCalcInput('خطأ');
      }
    } else {
      setCalcInput((prev) => prev + val);
    }
  };

  const handleApplyCalc = () => {
    try {
      const sanitized = calcInput.replace(/[^0-9+\-*/.]/g, '');
      const result = Function(`'use strict'; return (${sanitized})`)();
      if (typeof result === 'number' && !isNaN(result)) {
        setAmount(result);
      }
    } catch {
      // ignore
    }
    setShowCalculator(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setFormError('الرجاء إدخال مبلغ صحيح للرصيد الافتتاحي.');
      return;
    }
    setFormError(null);

    const selectedAcc = accounts.find((a) => a.id === selectedAccountId);
    const targetName = selectedAcc ? selectedAcc.name : customAccountName;

    // Record as an opening balance journal entry
    addJournalEntry({
      date,
      description: `[قيد افتتاحي - ${currency}] ${notes} (${targetName})`,
      lines: [
        {
          accountId: selectedAccountId,
          accountName: targetName,
          debit: balanceNature === 'debit' ? numAmount : 0,
          credit: balanceNature === 'credit' ? numAmount : 0,
          description: `رصيد افتتاحي ${balanceNature === 'debit' ? 'مدين' : 'دائن'} - ${currency}`,
        },
        {
          accountId: 'acc-contra',
          accountName: 'الأرصدة الافتتاحية المدورة (حساب موازي)',
          debit: balanceNature === 'credit' ? numAmount : 0,
          credit: balanceNature === 'debit' ? numAmount : 0,
          description: 'طرف موازي للقيد الافتتاحي',
        },
      ],
      totalDebit: numAmount,
      totalCredit: numAmount,
    });

    setToastMessage(`تم تسجيل الرصيد الافتتاحي بمبلغ ${numAmount.toLocaleString()} ${currency} بنجاح`);
    setTimeout(() => {
      setToastMessage(null);
      onClose();
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  شاشة إضافة رصيد افتتاحي (Opening Balance)
                </h3>
                <span className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-0.5 rounded-md">
                  قيد افتتاحي
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                تسجيل الأرصدة الافتتاحية لرأس المال أو الصناديق والمخازن في بداية الدورة
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          {/* سطر العملة وطبيعة الحركة (مدين / دائن) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
            {/* العملة: أزرار اختيار لـ (يمني، دولار، سعودي) */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                تحديد العملة:
              </label>
              <div className="flex items-center gap-1.5 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-300 dark:border-slate-700">
                {(['يمني', 'دولار', 'سعودي'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    className={`flex-1 py-1.5 rounded-lg font-bold text-xs transition-all cursor-pointer ${
                      currency === curr
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>

            {/* طبيعة الحركة: أزرار مدين / دائن */}
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                تحديد طبيعة الرصيد (مدين / دائن):
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setBalanceNature('debit')}
                  className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    balanceNature === 'debit'
                      ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 ring-1 ring-emerald-600 shadow-xs'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>مدين (+)</span>
                  <span className="text-[10px] text-slate-400 font-normal">(أصول/نقد)</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBalanceNature('credit')}
                  className={`py-2 px-3 rounded-xl border font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    balanceNature === 'credit'
                      ? 'border-rose-600 bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 ring-1 ring-rose-600 shadow-xs'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>دائن (-)</span>
                  <span className="text-[10px] text-slate-400 font-normal">(رأس مال/خصوم)</span>
                </button>
              </div>
            </div>
          </div>

          {/* اختيار الحساب */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              اختيار الحساب (مثل حساب رأس المال، الصناديق، البنوك): *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                value={selectedAccountId}
                onChange={(e) => {
                  setSelectedAccountId(e.target.value);
                  const acc = accounts.find((a) => a.id === e.target.value);
                  if (acc) setCustomAccountName(acc.name);
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
              >
                <option value="acc-capital">رأس مال المؤسسة المعتمد (حقوق الملكية)</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.type === 'customer' ? 'عميل' : acc.type === 'supplier' ? 'مورد' : 'صندوق/بنك'})
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={customAccountName}
                onChange={(e) => setCustomAccountName(e.target.value)}
                placeholder="أو اكتب اسم الحساب المخصص..."
                className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* حقل إدخال المبلغ مع آلة حاسبة منبثقة تفاعلية */}
          <div className="relative">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              المبلغ الافتتاحي ({currency}) *
            </label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                step="any"
                value={amount === '' ? '' : amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
                placeholder="0"
                className="flex-1 text-base font-black font-mono px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white tabular-nums focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
                required
              />

              {/* زر الآلة الحاسبة */}
              <button
                type="button"
                onClick={() => {
                  setShowCalculator(!showCalculator);
                  if (!calcInput && amount) setCalcInput(String(amount));
                }}
                className={`p-2.5 rounded-xl border font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showCalculator
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                }`}
                title="فتح الآلة الحاسبة"
              >
                <Calculator className="w-5 h-5" />
                <span className="hidden sm:inline">آلة حاسبة</span>
              </button>
            </div>

            {/* الآلة الحاسبة المنبثقة التفاعلية */}
            {showCalculator && (
              <div className="mt-2 p-3 bg-slate-900 text-white rounded-2xl shadow-xl border border-slate-700 w-full sm:w-72 animate-in fade-in zoom-in-95">
                <div className="flex items-center justify-between pb-2 border-b border-slate-800 mb-2">
                  <span className="text-[11px] font-bold text-slate-400">آلة حاسبة مدمجة</span>
                  <button
                    type="button"
                    onClick={() => setShowCalculator(false)}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-slate-800 p-2 rounded-xl mb-3 text-left font-mono text-base font-bold text-emerald-400 h-9 overflow-x-auto tabular-nums flex items-center justify-end">
                  {calcInput || '0'}
                </div>

                <div className="grid grid-cols-4 gap-1.5 text-xs font-mono font-bold">
                  {['7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', 'C', '0', '.', '+'].map(
                    (btn) => (
                      <button
                        key={btn}
                        type="button"
                        onClick={() => handleCalcButton(btn)}
                        className={`p-2 rounded-lg text-center active:scale-95 transition-all cursor-pointer ${
                          btn === 'C'
                            ? 'bg-rose-900/80 text-rose-300 hover:bg-rose-800'
                            : ['/', '*', '-', '+'].includes(btn)
                            ? 'bg-slate-800 text-amber-400 hover:bg-slate-750'
                            : 'bg-slate-800 text-white hover:bg-slate-700'
                        }`}
                      >
                        {btn}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => handleCalcButton('=')}
                    className="col-span-2 p-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg active:scale-95"
                  >
                    = (احسب)
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCalc}
                    className="col-span-2 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg active:scale-95 font-sans"
                  >
                    اعتماد الناتج ✓
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* التاريخ والملاحظات */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                تاريخ الرصيد الافتتاحي *
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tabular-nums"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                البيان والملاحظات:
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="بيان القيد الافتتاحي..."
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
          </div>

          {/* إمكانية إرفاق صورة (سند يدوي أو محضر جرد) */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 flex items-center justify-center">
                  <Paperclip className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-slate-800 dark:text-slate-200 block text-xs">
                    إرفاق مستند أو صورة (سند يدوي / محضر جرد)
                  </span>
                  <span className="text-[11px] text-slate-400">
                    يمكن إرفاق وثائق الرصيد الافتتاحي (PNG, JPG, PDF)
                  </span>
                </div>
              </div>

              <label className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 font-bold text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-50 cursor-pointer flex items-center gap-1.5 justify-center">
                <ImageIcon className="w-4 h-4 text-emerald-600" />
                <span>اختر ملف الصورة</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>

            {/* Preview of attached file */}
            {attachmentName && (
              <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-600 font-bold">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>المرفق: {attachmentName}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentName('');
                    setAttachmentData('');
                  }}
                  className="text-rose-600 hover:underline text-[11px] flex items-center gap-0.5"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>حذف المرفق</span>
                </button>
              </div>
            )}
          </div>

          {/* Submit */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-6 py-2.5 font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-md transition-all cursor-pointer text-xs"
            >
              <Check className="w-4 h-4" />
              <span>تسجيل وترحيل الرصيد الافتتاحي</span>
            </button>
          </div>
        </form>

        {/* Toast */}
        {toastMessage && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xl animate-in fade-in">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};
