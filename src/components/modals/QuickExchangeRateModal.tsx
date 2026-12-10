import React, { useState, useEffect } from 'react';
import {
  X,
  DollarSign,
  CheckCircle2,
  RefreshCw,
  ArrowLeftRight,
  Plus,
  Trash2,
  AlertTriangle,
  Lock,
  Unlock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode } from '../../types';

interface RateDraftRow {
  code: CurrencyCode;
  name: string;
  symbol: string;
  buyRate: number;
  sellRate: number;
  rateAgainstBase: number;
}

export const QuickExchangeRateModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    currencies,
    updateCurrencyRatesBatch,
    updateCurrency,
    addCurrency,
    deleteCurrency,
    toggleCurrencyRateLock,
  } = useApp();
  const [drafts, setDrafts] = useState<RateDraftRow[]>([]);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);
  const [confirmDeleteCode, setConfirmDeleteCode] = useState<CurrencyCode | null>(null);

  // Add new currency inline panel
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newSymbol, setNewSymbol] = useState('');
  const [newRate, setNewRate] = useState<number>(1);

  useEffect(() => {
    if (modalState.quickExchangeRate) {
      setSavedNotice(null);
      setErrorNotice(null);
      setConfirmDeleteCode(null);
      setDrafts(
        currencies
          .filter((c) => !c.isBase)
          .map((c) => ({
            code: c.code,
            name: c.name,
            symbol: c.symbol,
            buyRate: c.buyRate ?? c.rateAgainstBase,
            sellRate: c.sellRate ?? c.rateAgainstBase,
            rateAgainstBase: c.rateAgainstBase,
          }))
      );
    }
  }, [modalState.quickExchangeRate, currencies]);

  if (!modalState.quickExchangeRate) return null;

  const handleFieldChange = (
    code: CurrencyCode,
    field: 'name' | 'symbol' | 'buyRate' | 'sellRate' | 'rateAgainstBase',
    val: string | number
  ) => {
    setDrafts((prev) =>
      prev.map((row) => {
        if (row.code !== code) return row;
        if (field === 'name' || field === 'symbol') {
          return { ...row, [field]: String(val) };
        }
        const safeVal = Math.max(0.01, Number(val) || 1);
        const updated = { ...row, [field]: safeVal };
        if (field === 'buyRate' && row.rateAgainstBase === row.buyRate) {
          updated.rateAgainstBase = safeVal;
        }
        return updated;
      })
    );
  };

  const handleAddCurrency = () => {
    const res = addCurrency({
      code: newCode,
      name: newName,
      symbol: newSymbol || newCode,
      rateAgainstBase: newRate,
      buyRate: newRate,
      sellRate: newRate,
    });
    if (!res.ok) {
      setErrorNotice(res.message);
      return;
    }
    setErrorNotice(null);
    setSavedNotice(res.message);
    setNewCode('');
    setNewName('');
    setNewSymbol('');
    setNewRate(1);
    setShowAddForm(false);
  };

  const handleDeleteCurrency = (code: CurrencyCode) => {
    const res = deleteCurrency(code);
    setConfirmDeleteCode(null);
    if (!res.ok) {
      setErrorNotice(res.message);
    } else {
      setErrorNotice(null);
      setSavedNotice(res.message);
    }
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    const lockedSet = new Set(currencies.filter((c) => c.isRateLocked).map((c) => c.code));
    drafts.forEach((d) => {
      const existing = currencies.find((c) => c.code === d.code);
      const isLocked = lockedSet.has(d.code);
      updateCurrency({
        code: d.code,
        name: d.name,
        symbol: d.symbol,
        rateAgainstBase: isLocked && existing ? existing.rateAgainstBase : d.rateAgainstBase,
        buyRate: isLocked && existing ? existing.buyRate : d.buyRate,
        sellRate: isLocked && existing ? existing.sellRate : d.sellRate,
        isRateLocked: existing?.isRateLocked,
      });
    });
    const unlockedDrafts = drafts.filter((d) => !lockedSet.has(d.code));
    if (unlockedDrafts.length > 0) {
      updateCurrencyRatesBatch(
        unlockedDrafts.map((d) => ({
          code: d.code,
          buyRate: d.buyRate,
          sellRate: d.sellRate,
          rateAgainstBase: d.rateAgainstBase,
        }))
      );
    }
    setSavedNotice('تم تحديث أسعار الصرف وبيانات العملات واعتمادها في الفواتير.');
    setTimeout(() => {
      setSavedNotice(null);
      closeModal('quickExchangeRate');
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden shadow-2xl animate-in zoom-in-95">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                إدارة العملات وتحديث أسعار الصرف
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                إضافة وتعديل وحذف العملات وتحديد سعر الشراء والبيع مقابل الريال اليمني (YER)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة عملة</span>
            </button>
            <button
              type="button"
              onClick={() => closeModal('quickExchangeRate')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSaveAll} className="p-4 sm:p-5 space-y-4 text-xs">
          {errorNotice && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{errorNotice}</span>
            </div>
          )}

          {savedNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{savedNotice}</span>
            </div>
          )}

          {showAddForm && (
            <div className="p-3.5 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 space-y-2.5">
              <div className="font-bold text-teal-900 dark:text-teal-200">تعريف عملة جديدة</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <input
                  type="text"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  placeholder="الرمز الدولي (مثل KWD)"
                  className="px-2.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 font-mono text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="اسم العملة (مثل دينار كويتي)"
                  className="px-2.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <input
                  type="text"
                  value={newSymbol}
                  onChange={(e) => setNewSymbol(e.target.value)}
                  placeholder="الاختصار (د.ك)"
                  className="px-2.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                />
                <input
                  type="number"
                  min={0.01}
                  step="any"
                  value={newRate}
                  onChange={(e) => setNewRate(parseFloat(e.target.value) || 1)}
                  placeholder="سعر الصرف (ر.ي)"
                  className="px-2.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white/60 cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleAddCurrency}
                  className="px-4 py-1.5 rounded-lg bg-teal-600 text-white font-bold hover:bg-teal-700 cursor-pointer"
                >
                  إضافة للقائمة
                </button>
              </div>
            </div>
          )}

          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
            <table className="w-full text-right">
              <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="p-3">العملة والرمز</th>
                  <th className="p-3 text-center">سعر الشراء (ر.ي)</th>
                  <th className="p-3 text-center">سعر البيع (ر.ي)</th>
                  <th className="p-3 text-center">السعر المعتمد (ر.ي)</th>
                  <th className="p-3 text-center w-24">قفل / حذف</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {drafts.map((row) => {
                  const isLocked = Boolean(currencies.find((c) => c.code === row.code)?.isRateLocked);
                  return (
                  <tr key={row.code} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={row.symbol}
                          onChange={(e) => handleFieldChange(row.code, 'symbol', e.target.value)}
                          className="w-12 px-1.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold text-center border border-teal-200 dark:border-teal-800"
                        />
                        <div>
                          <input
                            type="text"
                            value={row.name}
                            onChange={(e) => handleFieldChange(row.code, 'name', e.target.value)}
                            className="font-bold text-slate-900 dark:text-white bg-transparent border-b border-dashed border-slate-300 dark:border-slate-700 focus:outline-none w-28"
                          />
                          <div className="text-[11px] font-mono text-slate-400">1 {row.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      <input
                        type="number"
                        min={0.01}
                        step="any"
                        disabled={isLocked}
                        value={row.buyRate}
                        onChange={(e) =>
                          handleFieldChange(row.code, 'buyRate', parseFloat(e.target.value) || 1)
                        }
                        className="w-24 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <input
                        type="number"
                        min={0.01}
                        step="any"
                        disabled={isLocked}
                        value={row.sellRate}
                        onChange={(e) =>
                          handleFieldChange(row.code, 'sellRate', parseFloat(e.target.value) || 1)
                        }
                        className="w-24 px-2 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400 focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <input
                        type="number"
                        min={0.01}
                        step="any"
                        disabled={isLocked}
                        value={row.rateAgainstBase}
                        onChange={(e) =>
                          handleFieldChange(
                            row.code,
                            'rateAgainstBase',
                            parseFloat(e.target.value) || 1
                          )
                        }
                        className="w-24 px-2 py-1.5 rounded-xl border-2 border-teal-500/60 bg-teal-50/40 dark:bg-teal-950/30 text-center font-mono font-black tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 disabled:opacity-50 disabled:cursor-not-allowed"
                      />
                    </td>
                    <td className="p-3 text-center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={() => toggleCurrencyRateLock(row.code)}
                          className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                            isLocked
                              ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'text-slate-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30'
                          }`}
                          title={isLocked ? 'فك قفل سعر الصرف (#36)' : 'تثبيت وقفل سعر الصرف لمنع التعديل (#36)'}
                        >
                          {isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                        </button>
                        {confirmDeleteCode === row.code ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteCurrency(row.code)}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCode(null)}
                              className="px-1.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[10px] cursor-pointer"
                            >
                              لا
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteCode(row.code)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                            title={`حذف ${row.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center gap-2 text-[11px] text-slate-600 dark:text-slate-300">
            <DollarSign className="w-4 h-4 text-teal-600 shrink-0" />
            <span>
              العملة الأساسية (ريال يمني YER = 1) محمية تلقائياً. أي تعديل على العملات الأخرى يطبق فوراً في الفواتير والتقارير.
            </span>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => closeModal('quickExchangeRate')}
              className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              <span>اعتماد وحفظ جميع التعديلات</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

