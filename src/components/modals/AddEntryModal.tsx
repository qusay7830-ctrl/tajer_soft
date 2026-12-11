import React, { useState } from 'react';
import {
  X,
  Plus,
  Calculator,
  Paperclip,
  Check,
  Image as ImageIcon,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VoucherEntryLine } from '../../types';
import {
  compressImageFile,
  formatPermissionOrFileError,
} from '../../utils/mediaPermissions';

interface AddEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (entry: VoucherEntryLine) => void;
  defaultCurrency?: 'يمني' | 'دولار' | 'سعودي';
}

export const AddEntryModal: React.FC<AddEntryModalProps> = ({
  isOpen,
  onClose,
  onAdd,
  defaultCurrency = 'يمني',
}) => {
  const { accounts } = useApp();

  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [accountName, setAccountName] = useState('');
  const [amount, setAmount] = useState<number | ''>('');
  const [notes, setNotes] = useState('');
  const [currency, setCurrency] = useState<'يمني' | 'دولار' | 'سعودي'>(defaultCurrency);
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentData, setAttachmentData] = useState<string>('');
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcInput, setCalcInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleAccountSelect = (id: string) => {
    setSelectedAccountId(id);
    const acc = accounts.find((a) => a.id === id);
    if (acc) {
      setAccountName(acc.name);
    }
  };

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

  const handleCalcEval = () => {
    try {
      // Evaluate basic arithmetic safely
      const clean = calcInput.replace(/[^0-9+\-*/.]/g, '');
      // eslint-disable-next-line no-eval
      const result = Function(`'use strict'; return (${clean})`)();
      if (!isNaN(result) && result > 0) {
        setAmount(result);
        setShowCalculator(false);
        setFormError(null);
      }
    } catch {
      setFormError('الرجاء التأكد من صحة العملية الحسابية.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountName.trim()) {
      setFormError('الرجاء اختيار أو كتابة اسم الحساب.');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      setFormError('الرجاء إدخال مبلغ صحيح أكبر من الصفر.');
      return;
    }
    setFormError(null);

    onAdd({
      id: `ve-${Date.now()}`,
      accountId: selectedAccountId || `acc-custom-${Date.now()}`,
      accountName: accountName.trim(),
      amount: numAmount,
      currency,
      notes: notes.trim(),
      attachmentName: attachmentName || undefined,
      attachmentData: attachmentData || undefined,
    });

    // Reset and close
    setAccountName('');
    setSelectedAccountId('');
    setAmount('');
    setNotes('');
    setAttachmentName('');
    setAttachmentData('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-md overflow-hidden">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center font-bold text-sm">
              <Plus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                إضافة قيد لحساب
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                إدراج حساب ومبلغ القيد ضمن السند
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

        {/* Dialog Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          
          {/* اسم الحساب (حقل اختيار الحساب) */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              اسم الحساب *
            </label>
            <div className="space-y-1.5">
              <select
                value={selectedAccountId}
                onChange={(e) => handleAccountSelect(e.target.value)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
              >
                <option value="">-- اختر من قائمة الحسابات والعملاء والموردين --</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.name} ({acc.type === 'customer' ? 'عميل' : acc.type === 'supplier' ? 'مورد' : 'حساب صندوق/بنك'})
                  </option>
                ))}
              </select>

              {/* Or manual custom account input */}
              <input
                type="text"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="أو اكتب اسم الحساب يدوياً..."
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-850 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                required
              />
            </div>
          </div>

          {/* المبلغ (مع أيقونة الآلة الحاسبة) */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-bold text-slate-700 dark:text-slate-300">
                المبلغ *
              </label>
              <button
                type="button"
                onClick={() => setShowCalculator(!showCalculator)}
                className="flex items-center gap-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline cursor-pointer"
                title="فتح الآلة الحاسبة"
              >
                <Calculator className="w-3.5 h-3.5" />
                <span>آلة حاسبة</span>
              </button>
            </div>

            {/* Quick mini-calculator dropdown */}
            {showCalculator && (
              <div className="mb-2 p-2.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl space-y-2 animate-in fade-in">
                <span className="text-[10px] text-amber-800 dark:text-amber-300 block font-semibold">
                  اكتب العملية الرياضية (مثلاً: 50000 + 2500 * 2) ثم اضغط تطبيق:
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={calcInput}
                    onChange={(e) => setCalcInput(e.target.value)}
                    placeholder="مثال: 150000 + 25000"
                    className="flex-1 text-xs px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 font-mono text-slate-900 dark:text-white focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleCalcEval}
                    className="px-3 py-1.5 bg-amber-600 text-white rounded-lg font-bold hover:bg-amber-700 cursor-pointer"
                  >
                    تطبيق =
                  </button>
                </div>
              </div>
            )}

            <div className="relative">
              <input
                type="number"
                min="0"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value === '' ? '' : parseFloat(e.target.value))}
                placeholder="0"
                className="w-full text-sm font-bold font-mono px-3 py-2 pl-10 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none tabular-nums"
                required
              />
              <button
                type="button"
                onClick={() => setShowCalculator(!showCalculator)}
                className="absolute left-2.5 top-2.5 text-slate-400 hover:text-amber-600 transition-colors cursor-pointer"
                title="آلة حاسبة"
              >
                <Calculator className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* خيارات العملة (أزرار اختيار Radio Buttons): يمني، دولار، سعودي */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              خيارات العملة *
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'يمني', label: 'يمني (YER)' },
                { id: 'دولار', label: 'دولار (USD)' },
                { id: 'سعودي', label: 'سعودي (SAR)' },
              ].map((c) => (
                <label
                  key={c.id}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl border font-bold cursor-pointer transition-all text-center ${
                    currency === c.id
                      ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 ring-1 ring-amber-600'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="voucherCurrency"
                    value={c.id}
                    checked={currency === c.id}
                    onChange={() => setCurrency(c.id as any)}
                    className="w-3.5 h-3.5 text-amber-600 accent-amber-600 cursor-pointer"
                  />
                  <span>{c.label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* ملاحظات (مع خيار إرفاق صورة أو مستند) */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              ملاحظات
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="اكتب ملاحظات خاصة بالقيد أو رقم الشيك/الحوالة..."
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-amber-500 focus:outline-none mb-2"
            />

            {/* إرفاق صورة أو مستند */}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer transition-colors text-[11px] font-semibold">
                <Paperclip className="w-3.5 h-3.5 text-amber-600" />
                <span>إرفاق صورة أو مستند الإيصال</span>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {attachmentName && (
                <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-bold bg-emerald-50 dark:bg-emerald-950/40 px-2 py-1 rounded-lg">
                  <ImageIcon className="w-3 h-3" />
                  <span className="truncate max-w-[140px]">{attachmentName}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentName('');
                      setAttachmentData('');
                    }}
                    className="text-rose-500 hover:text-rose-700 p-0.5 cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* أزرار التحكم بالنافذة: إضافة (لتثبيت القيد) أو إغلاق */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              إغلاق
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>إضافة (تثبيت القيد)</span>
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
