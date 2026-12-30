import React, { useMemo, useState } from 'react';
import { X, Plus, Trash2, Check, Scale, AlertCircle } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode, JournalEntryLine, PostingStatus } from '../../types';

export const NewJournalModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    accounts,
    cashDrawers,
    currencies,
    addJournalEntry,
    getCurrencyRateInYER,
    formatCurrency,
    storeSettings,
  } = useApp();

  const selectableAccounts = useMemo(() => {
    const list: Array<{ id: string; name: string; label: string }> = [];
    const seen = new Set<string>();
    cashDrawers.forEach((d) => {
      seen.add(d.id);
      list.push({ id: d.id, name: d.name, label: `${d.name} (خزينة/صندوق)` });
    });
    accounts.forEach((a) => {
      if (seen.has(a.id)) return;
      seen.add(a.id);
      const kind = a.type === 'customer' ? 'عميل' : a.type === 'supplier' ? 'مورد' : 'حساب';
      list.push({ id: a.id, name: a.name, label: `${a.name} (${kind})` });
    });
    const extras = [
      { id: 'exp-general', name: 'حـ/ المصروفات العمومية والإدارية', label: 'حـ/ المصروفات العمومية والإدارية' },
      { id: 'exp-rent', name: 'حـ/ إيجار المعرض والمستودعات', label: 'حـ/ إيجار المعرض والمستودعات' },
      { id: 'rev-sales', name: 'حـ/ إيرادات مبيعات البضائع', label: 'حـ/ إيرادات مبيعات البضائع' },
    ];
    extras.forEach((ex) => {
      if (!seen.has(ex.id) && !list.some((x) => x.name === ex.name)) {
        list.push(ex);
      }
    });
    return list;
  }, [cashDrawers, accounts]);

  const [description, setDescription] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [referenceNumber, setReferenceNumber] = useState('');
  const [postingStatus, setPostingStatus] = useState<PostingStatus>('posted');

  const [lines, setLines] = useState<JournalEntryLine[]>([
    {
      accountId: selectableAccounts[0]?.id || 'exp-general',
      accountName: selectableAccounts[0]?.name || 'حـ/ المصروفات العمومية والإدارية',
      debit: 0,
      credit: 0,
      description: 'طرف مدين',
    },
    {
      accountId: selectableAccounts[1]?.id || 'rev-sales',
      accountName: selectableAccounts[1]?.name || 'حـ/ إيرادات مبيعات البضائع',
      debit: 0,
      credit: 0,
      description: 'طرف دائن',
    },
  ]);
  const [formError, setFormError] = useState<string | null>(null);

  if (!modalState.newJournal) return null;

  const effectiveRate =
    currencyCode === 'YER' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);
  const totalDebit = lines.reduce((acc, cur) => acc + (cur.debit || 0), 0);
  const totalCredit = lines.reduce((acc, cur) => acc + (cur.credit || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0;
  const totalDebitYER = Math.round(totalDebit * effectiveRate * 100) / 100;

  const handleAccountChange = (index: number, accId: string) => {
    const acc = selectableAccounts.find((a) => a.id === accId);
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
        credit: val > 0 ? 0 : copy[index].credit,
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
        debit: val > 0 ? 0 : copy[index].debit,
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
    setLines((prev) => [
      ...prev,
      {
        accountId: selectableAccounts[0]?.id || '',
        accountName: selectableAccounts[0]?.name || '',
        debit: 0,
        credit: 0,
        description: '',
      },
    ]);
  };

  const removeLine = (index: number) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = () => {
    if (!description.trim()) {
      setFormError('الرجاء كتابة بيان وشرح القيد اليومي.');
      return;
    }
    if (!isBalanced) {
      setFormError('القيد غير متوازن! يجب أن يتساوى إجمالي المدين مع إجمالي الدائن تماماً.');
      return;
    }
    setFormError(null);

    const baseLines = lines
      .filter((l) => (l.debit || 0) > 0 || (l.credit || 0) > 0)
      .map((l) => ({
        ...l,
        debit: currencyCode === 'YER' ? l.debit : Math.round(l.debit * effectiveRate * 100) / 100,
        credit: currencyCode === 'YER' ? l.credit : Math.round(l.credit * effectiveRate * 100) / 100,
      }));
    const baseDebit = Math.round(baseLines.reduce((s, l) => s + l.debit, 0) * 100) / 100;
    const baseCredit = Math.round(baseLines.reduce((s, l) => s + l.credit, 0) * 100) / 100;

    addJournalEntry({
      date,
      description: description.trim(),
      lines: baseLines,
      totalDebit: baseDebit,
      totalCredit: baseCredit,
      isAutoPosted: false,
      voucherType: 'daily',
      currencyCode,
      exchangeRate: effectiveRate,
      referenceNumber: referenceNumber.trim() || undefined,
      postingStatus,
    });

    closeModal('newJournal');
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-indigo-50/50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                إضافة قيد محاسبي يومي (قيد مزدوج)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                دعم العملات الثلاث (يمني / سعودي / دولار) وحالة الترحيل ورقم المرجع
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => closeModal('newJournal')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                البيان والشرح العام للقيد *
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="مثال: إثبات مصاريف كهرباء وصيانة المعرض لشهر نوفمبر..."
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                تاريخ القيد
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                disabled={storeSettings.allowEditVoucherDate === false}
                title={storeSettings.allowEditVoucherDate === false ? 'تعديل تاريخ القيد مقفل من الإعدادات (خيارات أخرى)' : undefined}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none tabular-nums disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                العملة وسعر الصرف
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={currencyCode}
                  onChange={(e) => {
                    const code = e.target.value as CurrencyCode;
                    setCurrencyCode(code);
                    setExchangeRate(code === 'YER' ? 1 : getCurrencyRateInYER(code));
                  }}
                  className="flex-1 text-xs px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code === 'YER' ? 'يمني' : c.code === 'SAR' ? 'سعودي' : 'دولار'}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min="1"
                  step="any"
                  readOnly={currencyCode === 'YER'}
                  value={currencyCode === 'YER' ? 1 : exchangeRate}
                  onChange={(e) => setExchangeRate(Math.max(0.01, parseFloat(e.target.value) || 1))}
                  className="w-20 text-xs px-2 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold read-only:bg-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                رقم المرجع / الحوالة
              </label>
              <input
                type="text"
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="رقم المرجع (اختياري)"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                حالة القيد
              </label>
              <select
                value={postingStatus}
                onChange={(e) => setPostingStatus(e.target.value as PostingStatus)}
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                <option value="draft">مسودة غير مرحلة</option>
                <option value="posted">مرحل للحسابات</option>
                <option value="approved">معتمد ومقفل</option>
              </select>
            </div>
          </div>

          {/* Lines Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                أطراف القيد (المدين والدائن)
              </label>
              <button
                type="button"
                onClick={addLine}
                className="flex items-center gap-1 text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة طرف آخر</span>
              </button>
            </div>

            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-2.5">اسم الحساب / الصندوق</th>
                    <th className="p-2.5 w-24">مدين ({currencyCode})</th>
                    <th className="p-2.5 w-24">دائن ({currencyCode})</th>
                    <th className="p-2.5">شرح الطرف</th>
                    <th className="p-2.5 w-10 text-center">حذف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {lines.map((line, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50">
                      <td className="p-2">
                        <select
                          value={line.accountId}
                          onChange={(e) => handleAccountChange(idx, e.target.value)}
                          className="w-full text-xs p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          {selectableAccounts.map((a) => (
                            <option key={a.id} value={a.id}>
                              {a.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.debit || ''}
                          onChange={(e) => handleDebitChange(idx, parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="w-full text-xs p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-center font-bold tabular-nums"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={line.credit || ''}
                          onChange={(e) => handleCreditChange(idx, parseFloat(e.target.value) || 0)}
                          placeholder="0.00"
                          className="w-full text-xs p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-center font-bold tabular-nums"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={line.description}
                          onChange={(e) => handleLineDescChange(idx, e.target.value)}
                          placeholder="شرح فرعي..."
                          className="w-full text-xs p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="p-2 text-center">
                        <button
                          type="button"
                          onClick={() => removeLine(idx)}
                          disabled={lines.length <= 2}
                          className="text-slate-400 hover:text-rose-600 disabled:opacity-30 p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Balancing Checker */}
          <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-6 text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">إجمالي المدين:</span>
                <span className="font-bold font-mono text-slate-900 dark:text-white text-sm tabular-nums">
                  {totalDebit.toLocaleString('en-US')} {currencyCode}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">إجمالي الدائن:</span>
                <span className="font-bold font-mono text-slate-900 dark:text-white text-sm tabular-nums">
                  {totalCredit.toLocaleString('en-US')} {currencyCode}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">الفرق:</span>
                <span
                  className={`font-bold font-mono text-sm tabular-nums ${
                    isBalanced ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {Math.abs(totalDebit - totalCredit).toLocaleString('en-US')}
                </span>
              </div>
              {currencyCode !== 'YER' && (
                <div>
                  <span className="text-slate-400 block text-[10px]">المعادل بالأساس:</span>
                  <span className="font-bold font-mono text-teal-600 text-xs tabular-nums">
                    {formatCurrency(totalDebitYER)}
                  </span>
                </div>
              )}
            </div>

            <div>
              {isBalanced ? (
                <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 px-3 py-1 rounded-full flex items-center gap-1.5">
                  <Check className="w-4 h-4" />
                  <span>القيد متوازن وجاهز</span>
                </span>
              ) : (
                <span className="text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 px-3 py-1 rounded-full flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  <span>القيد غير متوازن</span>
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex items-center justify-between">
          <button
            type="button"
            onClick={() => closeModal('newJournal')}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors"
          >
            إلغاء
          </button>

          <button
            type="button"
            disabled={!isBalanced}
            onClick={handleSubmit}
            className="flex items-center gap-1.5 px-5 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl shadow-xs transition-colors"
          >
            <Check className="w-4 h-4" />
            <span>
              {postingStatus === 'draft'
                ? 'حفظ كمسودة'
                : postingStatus === 'approved'
                ? 'ترحيل واعتماد نهائي'
                : 'ترحيل القيد لدفتر اليومية'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
