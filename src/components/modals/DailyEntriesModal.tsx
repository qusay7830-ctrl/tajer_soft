import React, { useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  Check,
  Scale,
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Calendar,
  Hash,
  FileText,
  Sparkles,
  ListChecks,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { JournalEntryLine } from '../../types';

interface DailyEntriesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyEntriesModal: React.FC<DailyEntriesModalProps> = ({
  isOpen,
  onClose,
}) => {
  const { accounts, journalEntries, addJournalEntry, storeSettings } = useApp();

  // 1. خيارات العملة: أزرار اختيار (Radio Buttons) للعملات: يمني، دولار، سعودي
  const [currency, setCurrency] = useState<'يمني' | 'دولار' | 'سعودي'>('يمني');

  // 2. البيانات الأساسية: التاريخ الحالي، رقم القيد (مثلاً: رقم #1)، وحقل "البيان" لوصف القيد
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const defaultEntryNo = `رقم #${journalEntries.length + 1}`;
  const [entryNumber, setEntryNumber] = useState(defaultEntryNo);
  const [description, setDescription] = useState('');

  // 3. جدول القيود: أعمدة تتضمن (الحساب، مدين، دائن، ملاحظات) مع أزرار تبديل وإضافة سريعة (+)
  const [lines, setLines] = useState<JournalEntryLine[]>([
    {
      accountId: accounts[0]?.id || 'acc-1',
      accountName: accounts[0]?.name || 'الصندوق النقدي الرئيسي (الخزينة)',
      debit: 50000,
      credit: 0,
      description: 'إيداع نقدي بالصندوق',
    },
    {
      accountId: accounts[1]?.id || 'acc-2',
      accountName: accounts[1]?.name || 'إيرادات المبيعات العامة',
      debit: 0,
      credit: 50000,
      description: 'مبيعات نقدية معتمدة',
    },
  ]);

  const [activeTabMode, setActiveTabMode] = useState<'new' | 'archive'>('new');
  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const autoPostedCount = journalEntries.filter(
    (j) => j.isAutoPosted || j.entryNumber.startsWith('JE-AUTO') || j.entryNumber.startsWith('REC-')
  ).length;

  // الحسابات والتوازن
  const totalDebit = lines.reduce((acc, cur) => acc + (cur.debit || 0), 0);
  const totalCredit = lines.reduce((acc, cur) => acc + (cur.credit || 0), 0);
  const difference = Math.abs(totalDebit - totalCredit);
  const isBalanced = difference < 0.001 && totalDebit > 0;

  const handleAccountChange = (index: number, accId: string) => {
    const acc = accounts.find((a) => a.id === accId);
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        accountId: accId,
        accountName: acc?.name || 'حساب',
      };
      return copy;
    });
  };

  const handleDebitChange = (index: number, val: number) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        debit: Math.max(0, val),
        credit: val > 0 ? 0 : copy[index].credit, // تصفير الدائن إذا تم إدخال مدين
      };
      return copy;
    });
  };

  const handleCreditChange = (index: number, val: number) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = {
        ...copy[index],
        credit: Math.max(0, val),
        debit: val > 0 ? 0 : copy[index].debit, // تصفير المدين إذا تم إدخال دائن
      };
      return copy;
    });
  };

  // زر التبديل بين المدين والدائن للسطر
  const handleSwapDebitCredit = (index: number) => {
    setLines((prev) => {
      const copy = [...prev];
      const cur = copy[index];
      copy[index] = {
        ...cur,
        debit: cur.credit,
        credit: cur.debit,
      };
      return copy;
    });
  };

  const handleLineDescChange = (index: number, desc: string) => {
    setLines((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], description: desc };
      return copy;
    });
  };

  const addLine = () => {
    // اقتراح المبلغ المتبقي لوزن القيد تلقائياً
    const suggestedDebit = totalCredit > totalDebit ? totalCredit - totalDebit : 0;
    const suggestedCredit = totalDebit > totalCredit ? totalDebit - totalCredit : 0;

    setLines((prev) => [
      ...prev,
      {
        accountId: accounts[0]?.id || '',
        accountName: accounts[0]?.name || '',
        debit: suggestedDebit,
        credit: suggestedCredit,
        description: description || 'طرف قيد محاسبي',
      },
    ]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) {
      setFormError('يجب أن يحتوي القيد المحاسبي على طرفين على الأقل (مدين ودائن).');
      return;
    }
    setFormError(null);
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBalanced) {
      setFormError('القيد غير متوازن! يجب أن يتساوى إجمالي المدين مع إجمالي الدائن تماماً.');
      return;
    }
    if (!description.trim()) {
      setFormError('الرجاء إدخال البيان العام لوصف القيد.');
      return;
    }
    setFormError(null);

    addJournalEntry({
      date,
      description: `[${currency}] ${description.trim()} (${entryNumber})`,
      lines: lines.map((l) => ({
        accountId: l.accountId,
        accountName: l.accountName,
        debit: Number(l.debit) || 0,
        credit: Number(l.credit) || 0,
        description: l.description || description,
      })),
      totalDebit,
      totalCredit,
    });

    setToastMessage(`تم حفظ القيد المحاسبي (${entryNumber}) بنجاح`);
    setTimeout(() => {
      setToastMessage(null);
      onClose();
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  شاشة القيود اليومية (Daily Entries)
                </h3>
                <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 px-2.5 py-0.5 rounded-md font-mono">
                  {entryNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                إدخال القيود اليومية المزدوجة المتوازنة بالعملة المحددة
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

        {/* Sub-mode switcher: Manual Entry vs Auto-Posted Ledger */}
        <div className="px-4 sm:px-6 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 shrink-0 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTabMode('new')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                activeTabMode === 'new'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إدخال قيد يومي جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTabMode('archive')}
              className={`px-3 py-1.5 rounded-lg font-bold transition-colors cursor-pointer flex items-center gap-1.5 tabular-nums ${
                activeTabMode === 'archive'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              <span>القيود المرحلة تلقائياً والسجل ({journalEntries.length})</span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
            <Sparkles className="w-3.5 h-3.5" />
            <span>ترحيل آلي فوري للفواتير والسندات ({autoPostedCount} قيد تلقائي)</span>
          </div>
        </div>

        {activeTabMode === 'archive' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 text-xs">
            {journalEntries.length === 0 ? (
              <div className="p-8 text-center text-slate-400">لا توجد قيود يومية مسجلة حتى الآن.</div>
            ) : (
              journalEntries.map((je) => {
                const isAuto = Boolean(je.isAutoPosted || je.entryNumber.startsWith('JE-AUTO') || je.entryNumber.startsWith('REC-'));
                return (
                  <div
                    key={je.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 overflow-hidden"
                  >
                    <div className="px-3.5 py-2.5 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-black text-indigo-700 dark:text-indigo-400">
                          {je.entryNumber}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 tabular-nums">{je.date}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            isAuto
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}
                        >
                          {isAuto ? 'ترحيل تلقائي فوري' : 'قيد يدوي'}
                        </span>
                        {je.sourceRef && (
                          <span className="text-[10px] font-mono text-slate-500">
                            المستند: {je.sourceRef}
                          </span>
                        )}
                      </div>
                      <div className="font-mono font-black text-slate-900 dark:text-white tabular-nums">
                        {je.totalDebit.toLocaleString('en-US')} ر.ي
                      </div>
                    </div>
                    <div className="px-3.5 py-2 text-slate-700 dark:text-slate-300 font-semibold border-b border-slate-100 dark:border-slate-800">
                      {je.description}
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] text-right">
                        <thead className="bg-slate-100/70 dark:bg-slate-800/60 text-slate-500">
                          <tr>
                            <th className="py-1.5 px-3">الحساب</th>
                            <th className="py-1.5 px-3">البيان</th>
                            <th className="py-1.5 px-3 text-left">مدين</th>
                            <th className="py-1.5 px-3 text-left">دائن</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {je.lines.map((ln, lIdx) => (
                            <tr key={lIdx}>
                              <td className="py-1.5 px-3 font-bold text-slate-800 dark:text-slate-200">
                                {ln.accountName}
                              </td>
                              <td className="py-1.5 px-3 text-slate-500">{ln.description}</td>
                              <td className="py-1.5 px-3 text-left font-mono font-bold text-emerald-600 tabular-nums">
                                {ln.debit > 0 ? ln.debit.toLocaleString('en-US') : '-'}
                              </td>
                              <td className="py-1.5 px-3 text-left font-mono font-bold text-rose-600 tabular-nums">
                                {ln.credit > 0 ? ln.credit.toLocaleString('en-US') : '-'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : (
        /* Form Body */
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-xs">
          {formError && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 font-bold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{formError}</span>
            </div>
          )}
          {/* Top Configuration Strip */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
            {/* 1. خيارات العملة: أزرار اختيار (Radio Buttons) للعملات: يمني، دولار، سعودي */}
            <div className="md:col-span-4">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                عملة القيد المحاسبي:
              </label>
              <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-xl border border-slate-300 dark:border-slate-700">
                {(['يمني', 'دولار', 'سعودي'] as const).map((curr) => (
                  <label
                    key={curr}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg font-bold text-xs cursor-pointer transition-all ${
                      currency === curr
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <input
                      type="radio"
                      name="journal-currency"
                      value={curr}
                      checked={currency === curr}
                      onChange={() => setCurrency(curr)}
                      className="sr-only"
                    />
                    <span>{curr}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* 2. رقم القيد */}
            <div className="md:col-span-3">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                رقم القيد:
              </label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={entryNumber}
                  onChange={(e) => setEntryNumber(e.target.value)}
                  placeholder="مثلاً: رقم #1"
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>

            {/* 3. التاريخ الحالي */}
            <div className="md:col-span-5">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                تاريخ القيد:
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="date"
                  disabled={storeSettings.allowEditVoucherDate === false}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  title={storeSettings.allowEditVoucherDate === false ? 'تعديل تاريخ القيد مقفل من الإعدادات (خيارات أخرى)' : undefined}
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:white font-mono tabular-nums focus:outline-hidden focus:ring-2 focus:ring-indigo-500 disabled:opacity-60"
                  required
                />
              </div>
            </div>

            {/* 4. حقل "البيان" لوصف القيد */}
            <div className="md:col-span-12">
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                البيان العام للقيد (شرح العملية):
              </label>
              <div className="relative">
                <FileText className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="مثال: إثبات مبيعات نقدية أو تسوية مصاريف مكتبية..."
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-medium focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
                  required
                />
              </div>
            </div>
          </div>

          {/* جدول القيود المحاسبية */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="p-3 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold flex items-center justify-between border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-2">
                <span>أطراف القيد المزدوج:</span>
                <span className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                  (العملة: {currency})
                </span>
              </div>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1 px-3 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-lg shadow-xs transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة سطر (+)</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2.5 px-3 w-48">الحساب المحاسبي</th>
                    <th className="py-2.5 px-3 w-32 text-left text-emerald-600 dark:text-emerald-400">
                      مدين ({currency})
                    </th>
                    <th className="py-2.5 px-3 w-32 text-left text-rose-600 dark:text-rose-400">
                      دائن ({currency})
                    </th>
                    <th className="py-2.5 px-3 text-center w-12">تبديل</th>
                    <th className="py-2.5 px-3">ملاحظات الطرف</th>
                    <th className="py-2.5 px-3 w-10 text-center">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      {/* 1. الحساب */}
                      <td className="py-2 px-3">
                        <select
                          value={line.accountId}
                          onChange={(e) => handleAccountChange(idx, e.target.value)}
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 dark:text-white focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                        >
                          {accounts.map((acc) => (
                            <option key={acc.id} value={acc.id}>
                              {acc.name} ({acc.type === 'customer' ? 'عميل' : acc.type === 'supplier' ? 'مورد' : 'حساب عام'})
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* 2. مدين */}
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={line.debit === 0 ? '' : line.debit}
                          onChange={(e) => handleDebitChange(idx, parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 text-left tabular-nums focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                        />
                      </td>

                      {/* 3. دائن */}
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={line.credit === 0 ? '' : line.credit}
                          onChange={(e) => handleCreditChange(idx, parseFloat(e.target.value) || 0)}
                          placeholder="0"
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono font-bold text-rose-600 dark:text-rose-400 text-left tabular-nums focus:outline-hidden focus:ring-1 focus:ring-rose-500"
                        />
                      </td>

                      {/* زر تبديل سريع بين مدين ودائن */}
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => handleSwapDebitCredit(idx)}
                          className="p-1 rounded-md text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          title="تبديل بين المدين والدائن"
                        >
                          <ArrowRightLeft className="w-3.5 h-3.5" />
                        </button>
                      </td>

                      {/* 4. ملاحظات */}
                      <td className="py-2 px-3">
                        <input
                          type="text"
                          value={line.description}
                          onChange={(e) => handleLineDescChange(idx, e.target.value)}
                          placeholder="بيان خاص بالسطر..."
                          className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                        />
                      </td>

                      {/* حذف السطر */}
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-slate-700 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* مجموع الحركات في الأسفل للتأكد من توازن القيد */}
            <div className="bg-slate-900 text-white p-3 sm:p-4 flex flex-wrap items-center justify-between gap-3 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span className="text-slate-400 text-[10px] block font-sans">
                    إجمالي المدين:
                  </span>
                  <span className="font-bold text-emerald-400 text-sm tabular-nums">
                    {totalDebit.toLocaleString('en-US')} {currency}
                  </span>
                </div>

                <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span className="text-slate-400 text-[10px] block font-sans">
                    إجمالي الدائن:
                  </span>
                  <span className="font-bold text-rose-400 text-sm tabular-nums">
                    {totalCredit.toLocaleString('en-US')} {currency}
                  </span>
                </div>

                <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                  <span className="text-slate-400 text-[10px] block font-sans">
                    الفارق:
                  </span>
                  <span
                    className={`font-black text-sm tabular-nums ${
                      isBalanced ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {difference.toLocaleString('en-US')} {currency}
                  </span>
                </div>
              </div>

              {/* Balance State Badge */}
              <div className="flex items-center gap-1.5">
                {isBalanced ? (
                  <span className="flex items-center gap-1 text-emerald-400 font-sans font-bold text-xs bg-emerald-950/70 border border-emerald-800 px-3 py-1.5 rounded-lg">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>القيد متوازن وجاهز للترحيل</span>
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-rose-400 font-sans font-bold text-xs bg-rose-950/70 border border-rose-800 px-3 py-1.5 rounded-lg">
                    <AlertCircle className="w-4 h-4" />
                    <span>القيد غير متوازن! الفارق: {difference.toLocaleString()}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Footer Submit */}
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
              disabled={!isBalanced}
              className="flex items-center gap-1.5 px-6 py-2.5 font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed active:scale-95 rounded-xl shadow-md transition-all cursor-pointer text-xs"
            >
              <Check className="w-4 h-4" />
              <span>حفظ وترحيل القيد اليومي</span>
            </button>
          </div>
        </form>
        )}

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
