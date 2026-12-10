import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Wallet,
  Building2,
  Hash,
  Calendar,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Search,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode } from '../../types';
import { RecordMetadataBar } from '../RecordMetadataBar';

export const CashAccountTransferScreen: React.FC = () => {
  const {
    cashDrawers,
    accounts,
    currencies,
    cashAccountTransfers,
    executeCashOrAccountTransfer,
    getCurrencyRateInYER,
    openModal,
  } = useApp();

  const [fromType, setFromType] = useState<'drawer' | 'account'>('drawer');
  const [fromId, setFromId] = useState<string>(() => cashDrawers[0]?.id || '');
  const [toType, setToType] = useState<'drawer' | 'account'>(
    () => (cashDrawers.length > 1 ? 'drawer' : 'account')
  );
  const [toId, setToId] = useState<string>(
    () => cashDrawers[1]?.id || accounts[0]?.id || ''
  );

  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [amount, setAmount] = useState<string>('');
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState<string>('');
  const [historySearch, setHistorySearch] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const fromOptions = useMemo(() => {
    if (fromType === 'drawer') {
      return cashDrawers.map((d) => ({
        id: d.id,
        label: `${d.name} (${d.currentBalance.toLocaleString('en-US')} ${d.currencySymbol})`,
        balanceText: `${d.currentBalance.toLocaleString('en-US')} ${d.currencySymbol}`,
      }));
    }
    return accounts.map((a) => ({
      id: a.id,
      label: `${a.name} (${a.balance.toLocaleString('en-US')} ر.ي)`,
      balanceText: `${a.balance.toLocaleString('en-US')} ر.ي`,
    }));
  }, [fromType, cashDrawers, accounts]);

  const toOptions = useMemo(() => {
    if (toType === 'drawer') {
      return cashDrawers.map((d) => ({
        id: d.id,
        label: `${d.name} (${d.currentBalance.toLocaleString('en-US')} ${d.currencySymbol})`,
        balanceText: `${d.currentBalance.toLocaleString('en-US')} ${d.currencySymbol}`,
      }));
    }
    return accounts.map((a) => ({
      id: a.id,
      label: `${a.name} (${a.balance.toLocaleString('en-US')} ر.ي)`,
      balanceText: `${a.balance.toLocaleString('en-US')} ر.ي`,
    }));
  }, [toType, cashDrawers, accounts]);

  const selectedFromOpt = fromOptions.find((o) => o.id === fromId);
  const selectedToOpt = toOptions.find((o) => o.id === toId);

  const effectiveRate =
    currencyCode === 'YER' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);
  const numericAmount = Math.max(0, parseFloat(amount) || 0);
  const previewBaseYER = Math.round(numericAmount * effectiveRate * 100) / 100;

  const handleFromTypeChange = (nextType: 'drawer' | 'account') => {
    setFromType(nextType);
    if (nextType === 'drawer') {
      setFromId(cashDrawers[0]?.id || '');
    } else {
      setFromId(accounts[0]?.id || '');
    }
  };

  const handleToTypeChange = (nextType: 'drawer' | 'account') => {
    setToType(nextType);
    if (nextType === 'drawer') {
      setToId(cashDrawers[1]?.id || cashDrawers[0]?.id || '');
    } else {
      setToId(accounts[0]?.id || '');
    }
  };

  const handleCurrencyChange = (code: CurrencyCode) => {
    setCurrencyCode(code);
    setExchangeRate(code === 'YER' ? 1 : getCurrencyRateInYER(code));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = executeCashOrAccountTransfer({
      fromType,
      fromId,
      toType,
      toId,
      amount: numericAmount,
      currencyCode,
      exchangeRate: effectiveRate,
      referenceNumber: referenceNumber.trim() || undefined,
      date,
      notes: notes.trim() || undefined,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setAmount('');
      setReferenceNumber('');
      setNotes('');
    }
  };

  const filteredTransfers = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return cashAccountTransfers;
    return cashAccountTransfers.filter(
      (t) =>
        t.transferNumber.toLowerCase().includes(q) ||
        t.fromName.toLowerCase().includes(q) ||
        t.toName.toLowerCase().includes(q) ||
        (t.referenceNumber && t.referenceNumber.toLowerCase().includes(q)) ||
        (t.notes && t.notes.toLowerCase().includes(q))
    );
  }, [cashAccountTransfers, historySearch]);

  return (
    <div className="space-y-4 max-w-6xl mx-auto pb-12">
      {/* Main Transfer Form Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden"
      >
        <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-sky-950 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-sky-500 text-white flex items-center justify-center shrink-0">
              <ArrowLeftRight className="w-4 h-4" />
            </div>
            <div>
              <h1 className="font-black text-xs sm:text-sm">
                التحويل المالي بين الصناديق والحسابات والبنوك
              </h1>
              <p className="text-[10px] text-slate-300">
                تغذية الصناديق، التحويل للبنوك والمصارف، وسداد/تسوية الحسابات بالعملات الثلاث مع قيد محاسبي آلي
              </p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded bg-white/15 font-mono text-[11px] font-bold">
            TRF-2026-{String(cashAccountTransfers.length + 101).padStart(4, '0')}
          </span>
        </div>

        {feedback && (
          <div
            className={`px-4 py-2.5 border-b text-xs font-bold flex items-center justify-between gap-2 ${
              feedback.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 text-rose-800 dark:text-rose-200'
            }`}
          >
            <span className="flex items-center gap-2">
              {feedback.ok ? (
                <CheckCircle2 className="w-4 h-4 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="underline cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

        <div className="p-4 space-y-4 text-xs">
          {/* Source & Destination Dual Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* From */}
            <div className="p-3 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-rose-800 dark:text-rose-300">
                  الجهة المحول منها (الصادر -)
                </span>
                <div className="inline-flex rounded-lg bg-white dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => handleFromTypeChange('drawer')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      fromType === 'drawer'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Wallet className="w-3 h-3" />
                    <span>صندوق/بنك</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFromTypeChange('account')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      fromType === 'account'
                        ? 'bg-rose-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Building2 className="w-3 h-3" />
                    <span>حساب مالي</span>
                  </button>
                </div>
              </div>

              <select
                value={fromId}
                onChange={(e) => setFromId(e.target.value)}
                className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
              >
                {fromOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>

              {selectedFromOpt && (
                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                  الرصيد الحالي:{' '}
                  <span className="font-mono font-black text-rose-700 dark:text-rose-300 tabular-nums">
                    {selectedFromOpt.balanceText}
                  </span>
                </div>
              )}
            </div>

            {/* To */}
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-emerald-800 dark:text-emerald-300">
                  الجهة المحول إليها (الوارد +)
                </span>
                <div className="inline-flex rounded-lg bg-white dark:bg-slate-800 p-0.5 border border-slate-200 dark:border-slate-700">
                  <button
                    type="button"
                    onClick={() => handleToTypeChange('drawer')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      toType === 'drawer'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Wallet className="w-3 h-3" />
                    <span>صندوق/بنك</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleToTypeChange('account')}
                    className={`px-2.5 py-1 rounded text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                      toType === 'account'
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <Building2 className="w-3 h-3" />
                    <span>حساب مالي</span>
                  </button>
                </div>
              </div>

              <select
                value={toId}
                onChange={(e) => setToId(e.target.value)}
                className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
              >
                {toOptions.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>

              {selectedToOpt && (
                <div className="text-[11px] text-slate-600 dark:text-slate-300 font-semibold">
                  الرصيد الحالي:{' '}
                  <span className="font-mono font-black text-emerald-700 dark:text-emerald-300 tabular-nums">
                    {selectedToOpt.balanceText}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Transfer Details Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                المبلغ المحول *
              </label>
              <input
                type="number"
                min="0.01"
                step="any"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-black text-base tabular-nums"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                عملة التحويل والصرف
              </label>
              <div className="flex items-center gap-1">
                <div className="relative flex-1">
                  <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 top-3 pointer-events-none" />
                  <select
                    value={currencyCode}
                    onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                    className="w-full min-h-[40px] pr-6 pl-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.code === 'YER' ? 'يمني' : c.code === 'SAR' ? 'سعودي' : 'دولار'}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="number"
                  min="1"
                  step="any"
                  readOnly={currencyCode === 'YER'}
                  value={currencyCode === 'YER' ? 1 : exchangeRate}
                  onChange={(e) =>
                    setExchangeRate(Math.max(0.01, parseFloat(e.target.value) || 1))
                  }
                  className="w-20 min-h-[40px] text-center px-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums read-only:bg-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                رقم المرجع / الحوالة
              </label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="رقم الحوالة / الإيداع"
                  className="w-full min-h-[40px] pr-7 pl-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                تاريخ التحويل
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-3 pointer-events-none" />
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[40px] pr-7 pl-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                البيان / الملاحظات
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="تغذية صندوق أو تحويل بنكي..."
                className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-600 dark:text-slate-300">
              {numericAmount > 0 ? (
                <span>
                  المعادل للترحيل بالأساس:{' '}
                  <strong className="font-mono text-sky-700 dark:text-sky-300 tabular-nums">
                    {previewBaseYER.toLocaleString('en-US')} ر.ي
                  </strong>
                </span>
              ) : (
                <span>سيتم تحديث أرصدة الطرفين وتوليد قيد محاسبي آلي فور الحفظ.</span>
              )}
            </div>

            <button
              type="submit"
              className="min-h-[44px] px-6 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 shadow-sm cursor-pointer"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>تنفيذ التحويل وترحيل القيد</span>
            </button>
          </div>

          <RecordMetadataBar />
        </div>
      </form>

      {/* Transfers History */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-black text-sm text-slate-900 dark:text-white">
              سجل التحويلات بين الصناديق والحسابات ({cashAccountTransfers.length})
            </h2>
            <p className="text-[11px] text-slate-500">
              يتضمن رقم المرجع / الحوالة وسعر الصرف ورابط القيد المحاسبي التلقائي
            </p>
          </div>
          <div className="relative min-w-[210px]">
            <Search className="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
            <input
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="بحث برقم التحويل أو المرجع أو الطرف..."
              className="w-full min-h-[36px] pr-8 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-3">رقم العملية</th>
                <th className="p-3">التاريخ</th>
                <th className="p-3">من (المصدر)</th>
                <th className="p-3">إلى (المستلم)</th>
                <th className="p-3">المبلغ</th>
                <th className="p-3">المرجع / الحوالة</th>
                <th className="p-3 text-center">القيد</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredTransfers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-slate-500">
                    لا توجد تحويلات مسجلة بعد.
                  </td>
                </tr>
              ) : (
                filteredTransfers.map((trf) => (
                  <tr
                    key={trf.id}
                    className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="p-3">
                      <div className="font-mono font-bold text-sky-700 dark:text-sky-300">
                        {trf.transferNumber}
                      </div>
                      <div className="text-[10px] text-slate-500 font-semibold">
                        {trf.branchName || '01 - المركز الرئيسي'} · {trf.createdBy}
                      </div>
                    </td>
                    <td className="p-3 font-mono text-slate-500 tabular-nums">{trf.date}</td>
                    <td className="p-3 font-bold text-rose-700 dark:text-rose-300">
                      {trf.fromName}
                    </td>
                    <td className="p-3 font-bold text-emerald-700 dark:text-emerald-300">
                      {trf.toName}
                    </td>
                    <td className="p-3 font-mono font-black tabular-nums">
                      <div>
                        {trf.amount.toLocaleString('en-US')} {trf.currencySymbol}
                      </div>
                      {trf.currencyCode !== 'YER' && (
                        <div className="text-[10px] text-slate-400">
                          {trf.baseAmountYER.toLocaleString('en-US')} ر.ي (صرف {trf.exchangeRate})
                        </div>
                      )}
                    </td>
                    <td className="p-3">
                      {trf.referenceNumber ? (
                        <span className="px-2 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 font-mono text-[11px] font-bold">
                          {trf.referenceNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400">{trf.notes || '-'}</span>
                      )}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() =>
                          openModal('transactionJournal', {
                            sourceRef: trf.transferNumber,
                            title: `القيد المحاسبي للتحويل (${trf.transferNumber})`,
                            txDate: trf.date,
                            partyName: `${trf.fromName} ← ${trf.toName}`,
                            amount: trf.baseAmountYER,
                            currencySymbol: 'ر.ي',
                          })
                        }
                        className="p-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 hover:bg-teal-100 cursor-pointer"
                        title="عرض القيد المحاسبي التلقائي"
                      >
                        <BookOpen className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
