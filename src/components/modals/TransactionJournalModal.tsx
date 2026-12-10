import React, { useMemo, useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Scale,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Hash,
  FileText,
  Copy,
  Check,
  Printer,
  Plus,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { JournalEntry } from '../../types';

const normalizeRef = (val?: string): string =>
  (val || '').replace(/[#\s]/g, '').toLowerCase();

export const TransactionJournalModal: React.FC = () => {
  const { modalState, closeModal, openModal, journalEntries, storeSettings, formatCurrency } = useApp();
  const payload = modalState.transactionJournal;
  const [selectedEntryId, setSelectedEntryId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [copied, setCopied] = useState(false);

  const matchingEntries = useMemo(() => {
    if (!payload) return [];
    if (payload.sourceRef === '__LATEST__') {
      return journalEntries;
    }
    const cleanRef = normalizeRef(payload.sourceRef);
    const rawRef = (payload.sourceRef || '').trim().toLowerCase();
    return journalEntries.filter((j) => {
      const jSrc = normalizeRef(j.sourceRef);
      const jNum = normalizeRef(j.entryNumber);
      const jDesc = (j.description || '').toLowerCase();
      return (
        (cleanRef && (jSrc === cleanRef || jNum === cleanRef)) ||
        (rawRef && jDesc.includes(rawRef))
      );
    });
  }, [payload, journalEntries]);

  const filteredBrowserEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = payload?.sourceRef === '__LATEST__' || matchingEntries.length === 0
      ? journalEntries
      : matchingEntries;
    if (!q) return list;
    return list.filter(
      (j) =>
        j.entryNumber.toLowerCase().includes(q) ||
        (j.sourceRef || '').toLowerCase().includes(q) ||
        j.description.toLowerCase().includes(q) ||
        j.lines.some((l) => l.accountName.toLowerCase().includes(q))
    );
  }, [journalEntries, matchingEntries, payload, searchQuery]);

  useEffect(() => {
    if (!payload) {
      setSelectedEntryId('');
      setSearchQuery('');
      return;
    }
    if (matchingEntries.length > 0) {
      setSelectedEntryId(matchingEntries[0].id);
    } else if (payload.sourceRef === '__LATEST__' && journalEntries.length > 0) {
      setSelectedEntryId(journalEntries[0].id);
    } else {
      setSelectedEntryId('');
    }
  }, [payload, matchingEntries, journalEntries]);

  if (!payload) return null;

  const activeEntry: JournalEntry | undefined =
    filteredBrowserEntries.find((j) => j.id === selectedEntryId) ||
    matchingEntries[0] ||
    (payload.sourceRef === '__LATEST__' ? filteredBrowserEntries[0] : undefined);

  const totalDebit = activeEntry
    ? activeEntry.lines.reduce((s, l) => s + (l.debit || 0), 0)
    : 0;
  const totalCredit = activeEntry
    ? activeEntry.lines.reduce((s, l) => s + (l.credit || 0), 0)
    : 0;
  const isBalanced = activeEntry ? Math.abs(totalDebit - totalCredit) < 0.01 && totalDebit > 0 : false;

  const handleCopySummary = () => {
    if (!activeEntry) return;
    const textLines = [
      `${storeSettings.storeName || 'تاجر سوفت'} — القيد المحاسبي (${activeEntry.entryNumber})`,
      `التاريخ: ${activeEntry.date} | المرجع: ${activeEntry.sourceRef || '-'}`,
      `البيان: ${activeEntry.description}`,
      '--- تفاصيل القيد ---',
      ...activeEntry.lines.map(
        (l, idx) =>
          `${idx + 1}. ${l.accountName} | مدين: ${(l.debit || 0).toLocaleString('en-US')} | دائن: ${(l.credit || 0).toLocaleString('en-US')}${l.description ? ` (${l.description})` : ''}`
      ),
      `الإجمالي: مدين ${totalDebit.toLocaleString('en-US')} ر.ي | دائن ${totalCredit.toLocaleString('en-US')} ر.ي`,
    ].join('\n');
    try {
      navigator.clipboard?.writeText(textLines);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Onyx Window Header */}
        <div className="bg-gradient-to-l from-slate-800 via-slate-800 to-teal-900 text-white px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-teal-500 text-white flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-black truncate">
                {payload.title || 'عارض القيد المحاسبي التلقائي للحركات'}
              </h3>
              <p className="text-[11px] text-teal-200 truncate">
                {payload.sourceRef === '__LATEST__'
                  ? `سجل القيود المرحلة تلقائياً واليدوية (${journalEntries.length} قيد)`
                  : `المرجع: ${payload.sourceRef}${payload.partyName ? ` · الطرف: ${payload.partyName}` : ''}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => closeModal('transactionJournal')}
            aria-label="إغلاق"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/15 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4 text-xs flex-1">
          {/* Quick Journal Browser / Switcher when viewing latest or multiple matches */}
          {(payload.sourceRef === '__LATEST__' || filteredBrowserEntries.length > 1) && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث برقم القيد أو رقم الفاتورة/السند أو اسم الحساب..."
                    className="w-full pr-8 pl-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"
                  />
                </div>
                <select
                  value={activeEntry?.id || ''}
                  onChange={(e) => setSelectedEntryId(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-xs max-w-full sm:max-w-[280px]"
                >
                  {filteredBrowserEntries.length === 0 ? (
                    <option value="">لا توجد قيود مطابقة</option>
                  ) : (
                    filteredBrowserEntries.slice(0, 60).map((je) => (
                      <option key={je.id} value={je.id}>
                        {je.entryNumber} ({je.date}) — {je.sourceRef || je.description.slice(0, 28)}
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          )}

          {!activeEntry ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 bg-slate-50/70 dark:bg-slate-800/30">
              <div className="w-11 h-11 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center mx-auto">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-black text-sm text-slate-900 dark:text-white">
                  لم يتم العثور على قيد محاسبي مطابق لهذا المستند
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                  {payload.sourceRef === '__LATEST__'
                    ? 'سجل القيود اليومية فارغ حالياً — يتم توليد القيود تلقائياً عند حفظ الفواتير والسندات أو يمكنك إنشاء قيد يدوي.'
                    : `المستند (${payload.sourceRef}) قد يكون منسوخاً قبل تفعيل الترحيل التلقائي أو تم تعديل رقمه. يمكنك إنشاء قيد يومي جديد له.`}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    closeModal('transactionJournal');
                    openModal('newJournal');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة قيد يومي جديد</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Metadata Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Hash className="w-3 h-3" /> رقم القيد
                  </span>
                  <strong className="font-mono text-slate-900 dark:text-white mt-0.5 block">
                    {activeEntry.entryNumber}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> التاريخ
                  </span>
                  <strong className="font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 block">
                    {activeEntry.date}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <FileText className="w-3 h-3" /> رقم المرجع
                  </span>
                  <strong className="font-mono text-teal-700 dark:text-teal-300 mt-0.5 block">
                    {activeEntry.sourceRef || payload.sourceRef || 'قيد مباشر'}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 flex items-center gap-1">
                    <Scale className="w-3 h-3" /> حالة الترحيل
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded text-[10px] font-bold ${
                      activeEntry.isAutoPosted || activeEntry.entryNumber.startsWith('JE-AUTO')
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300'
                    }`}
                  >
                    {activeEntry.isAutoPosted || activeEntry.entryNumber.startsWith('JE-AUTO')
                      ? 'ترحيل آلي فوري'
                      : 'قيد محاسبي يدوي'}
                  </span>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/20 border border-teal-200 dark:border-teal-800/60 text-slate-800 dark:text-slate-200 font-semibold">
                البيان العام: {activeEntry.description}
              </div>

              {/* Double-Entry Table */}
              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2.5 w-10 text-center">م</th>
                      <th className="p-2.5">اسم الحساب المحاسبي</th>
                      <th className="p-2.5">البيان التفصيلي</th>
                      <th className="p-2.5 w-32 text-left text-emerald-700 dark:text-emerald-400">مدين (ر.ي)</th>
                      <th className="p-2.5 w-32 text-left text-rose-700 dark:text-rose-400">دائن (ر.ي)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {activeEntry.lines.map((line, idx) => (
                      <tr key={`${line.accountId}-${idx}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="p-2.5 text-center font-mono text-slate-500 tabular-nums">{idx + 1}</td>
                        <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                          {line.accountName}
                        </td>
                        <td className="p-2.5 text-slate-600 dark:text-slate-300">
                          {line.description || activeEntry.description}
                        </td>
                        <td className="p-2.5 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {line.debit > 0 ? line.debit.toLocaleString('en-US') : '—'}
                        </td>
                        <td className="p-2.5 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {line.credit > 0 ? line.credit.toLocaleString('en-US') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-slate-50 dark:bg-slate-800/80 border-t-2 border-slate-300 dark:border-slate-600 font-black">
                    <tr>
                      <td colSpan={3} className="p-2.5 text-slate-800 dark:text-slate-200">
                        الإجمالي العام للقيد المزدوج (بالعملة الأساسية)
                      </td>
                      <td className="p-2.5 text-left font-mono text-emerald-700 dark:text-emerald-300 tabular-nums">
                        {formatCurrency(totalDebit)}
                      </td>
                      <td className="p-2.5 text-left font-mono text-rose-700 dark:text-rose-300 tabular-nums">
                        {formatCurrency(totalCredit)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Balance Check Badge */}
              <div
                className={`p-3 rounded-xl border flex flex-wrap items-center justify-between gap-2 ${
                  isBalanced
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 font-bold">
                  {isBalanced ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  )}
                  <span>
                    {isBalanced
                      ? 'القيد المحاسبي متوازن 100% (الجانب المدين = الجانب الدائن)'
                      : `فارق في توازن القيد بمقدار ${Math.abs(totalDebit - totalCredit).toLocaleString('en-US')} ر.ي`}
                  </span>
                </div>
                {payload.amount !== undefined && (
                  <span className="text-[11px] font-mono tabular-nums">
                    قيمة المستند: {payload.amount.toLocaleString('en-US')} {payload.currencySymbol || ''}
                  </span>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/70 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            {activeEntry && (
              <>
                <button
                  type="button"
                  onClick={handleCopySummary}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 font-bold cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'تم النسخ' : 'نسخ نص القيد'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة القيد</span>
                </button>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => closeModal('transactionJournal')}
            className="px-4 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
