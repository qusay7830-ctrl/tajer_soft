import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Scale,
  Lock,
  KeyRound,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const AccountReconciliationModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    accounts,
    journalEntries,
    currentRolePermissions,
    verifyAdminPin,
    switchActiveRole,
    reconcileAccountBalance,
    formatCurrency,
  } = useApp();

  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [targetBalanceInput, setTargetBalanceInput] = useState<string>('');
  const [category, setCategory] = useState<'fx_rounding' | 'settlement_discount' | 'balance_audit'>('fx_rounding');
  const [reason, setReason] = useState<string>('تسوية فوارق تقريب العملات وكسور الفواتير');
  const [adminPin, setAdminPin] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const reconcilableAccounts = useMemo(
    () => accounts.filter((a) => a.type === 'customer' || a.type === 'supplier' || a.type === 'treasury' || a.type === 'bank'),
    [accounts]
  );

  useEffect(() => {
    if (modalState.accountReconciliation) {
      setFeedback(null);
      const firstAcc = reconcilableAccounts[0];
      if (firstAcc && !selectedAccountId) {
        setSelectedAccountId(firstAcc.id);
        setTargetBalanceInput(String(Math.round(firstAcc.balance)));
      } else if (selectedAccountId) {
        const current = reconcilableAccounts.find((a) => a.id === selectedAccountId);
        if (current) setTargetBalanceInput(String(Math.round(current.balance)));
      }
    }
  }, [modalState.accountReconciliation, reconcilableAccounts, selectedAccountId]);

  const selectedAccount = reconcilableAccounts.find((a) => a.id === selectedAccountId) || reconcilableAccounts[0];

  const recentReconciliations = useMemo(
    () =>
      journalEntries
        .filter((j) => j.entryNumber.startsWith('REC-') || j.description.includes('تسوية'))
        .slice(0, 6),
    [journalEntries]
  );

  if (!modalState.accountReconciliation) return null;

  const currentBal = selectedAccount ? selectedAccount.balance : 0;
  const targetBal = targetBalanceInput.trim() === '' ? currentBal : Number(targetBalanceInput) || 0;
  const variance = Math.round((targetBal - currentBal) * 100) / 100;

  const handleSelectAccount = (id: string) => {
    setSelectedAccountId(id);
    const acc = reconcilableAccounts.find((a) => a.id === id);
    if (acc) {
      setTargetBalanceInput(String(Math.round(acc.balance)));
    }
    setFeedback(null);
  };

  const handleRoundNearest100 = () => {
    const rounded = Math.round(currentBal / 100) * 100;
    setTargetBalanceInput(String(rounded));
    setCategory('fx_rounding');
    setReason('تسوية وتصفير كسور تقريب عملات أقل من 100 ر.ي');
  };

  const handleUnlockAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyAdminPin(adminPin)) {
      setFeedback({ type: 'error', text: 'رمز PIN لمدير النظام غير صحيح.' });
      return;
    }
    switchActiveRole('admin', adminPin);
    setAdminPin('');
    setFeedback({ type: 'success', text: 'تم تفعيل صلاحية مدير النظام بنجاح.' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAccount) return;
    if (!currentRolePermissions.isAdmin) {
      setFeedback({ type: 'error', text: 'تسوية الحسابات والأرصدة متاحة لمدير النظام فقط.' });
      return;
    }
    if (Math.abs(variance) < 0.01) {
      setFeedback({ type: 'error', text: 'لا يوجد فارق لتسويته: الرصيد المستهدف يطابق الرصيد الحالي.' });
      return;
    }
    const res = reconcileAccountBalance({
      accountId: selectedAccount.id,
      targetBalanceYER: targetBal,
      reason: reason.trim() || 'تسوية رصيد وفوارق عملات',
      adjustmentCategory: category,
    });
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[93vh] flex flex-col overflow-hidden shadow-2xl animate-in zoom-in-95">
        <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shadow-xs">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                شاشة تسوية الحسابات والأرصدة (خاص بالمدير العام)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مراجعة ومعالجة فوارق التقريب الناتجة عن كسور العملات بقيد تسوية محاسبي رسمي متوازن
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => closeModal('accountReconciliation')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 text-xs">
          {feedback && (
            <div
              role="alert"
              className={`p-3 rounded-xl border font-bold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {!currentRolePermissions.isAdmin ? (
            <form
              onSubmit={handleUnlockAdmin}
              className="p-5 rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/50 dark:bg-rose-950/30 space-y-3"
            >
              <div className="flex items-center gap-2 text-rose-800 dark:text-rose-200 font-bold text-sm">
                <Lock className="w-4 h-4" />
                <span>يلزم صلاحية مدير النظام لإجراء تسويات الحسابات والأرصدة</span>
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                حسابك الحالي ({currentRolePermissions.name}) لا يملك صلاحية اعتماد قيود التسوية. أدخل رمز PIN للمدير (الافتراضي: 1234).
              </p>
              <div className="flex items-center gap-2 max-w-sm">
                <div className="relative flex-1">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    inputMode="numeric"
                    value={adminPin}
                    onChange={(e) => setAdminPin(e.target.value)}
                    placeholder="رمز PIN الإداري"
                    className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  فتح الصلاحية
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الحساب المستهدف للتسوية
                  </label>
                  <select
                    value={selectedAccount?.id || ''}
                    onChange={(e) => handleSelectAccount(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  >
                    {reconcilableAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name} (
                        {a.type === 'customer'
                          ? 'عميل'
                          : a.type === 'supplier'
                          ? 'مورد'
                          : a.type === 'treasury'
                          ? 'صندوق'
                          : 'بنك'}
                        ) — الرصيد: {Math.round(a.balance).toLocaleString('en-US')} ر.ي
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    تصنيف قيد التسوية
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(
                        e.target.value as 'fx_rounding' | 'settlement_discount' | 'balance_audit'
                      )
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
                  >
                    <option value="fx_rounding">فوارق كسور وتقريب العملات الأجنبية</option>
                    <option value="settlement_discount">خصم تسوية ومصالحة ومسامحة رصيد</option>
                    <option value="balance_audit">تسوية جرد ومطابقة أرصدة دفتريّة</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 items-end">
                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">الرصيد الدفتري الحالي (ر.ي)</span>
                  <div className="px-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono font-black text-sm tabular-nums text-slate-900 dark:text-white">
                    {currentBal.toLocaleString('en-US')} ر.ي
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700 dark:text-slate-300">
                      الرصيد الصحيح بعد التسوية
                    </label>
                    <button
                      type="button"
                      onClick={handleRoundNearest100}
                      className="text-[10px] font-bold text-amber-700 dark:text-amber-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>تقريب لأقرب 100</span>
                    </button>
                  </div>
                  <input
                    type="number"
                    step="any"
                    value={targetBalanceInput}
                    onChange={(e) => setTargetBalanceInput(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border-2 border-amber-500/60 bg-white dark:bg-slate-900 font-mono font-black text-sm tabular-nums text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-slate-500 block mb-1">فارق قيد التسوية المحاسبي</span>
                  <div
                    className={`px-3 py-2.5 rounded-xl border font-mono font-black text-sm tabular-nums ${
                      variance === 0
                        ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                        : variance > 0
                        ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                        : 'bg-rose-50 dark:bg-rose-950/50 border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                    }`}
                  >
                    {variance > 0 ? `+${variance.toLocaleString('en-US')}` : variance.toLocaleString('en-US')} ر.ي
                  </div>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                  البيان الرسمي لقيد التسوية *
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="مثال: تسوية فوارق تقريب الريال السعودي في الفواتير السابقة"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={Math.abs(variance) < 0.01}
                  className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold shadow-xs cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>اعتماد قيد التسوية الرسمي</span>
                </button>
              </div>
            </form>
          )}

          {/* Recent Reconciliations Table */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <h4 className="font-bold text-slate-800 dark:text-slate-200">
              سجل قيود التسوية المعتمدة ({recentReconciliations.length})
            </h4>
            {recentReconciliations.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 text-center text-slate-500">
                لا توجد قيود تسوية أرصدة مسجلة حتى الآن.
              </div>
            ) : (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-x-auto">
                <table className="w-full text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500">
                    <tr>
                      <th className="p-2.5">رقم القيد</th>
                      <th className="p-2.5">التاريخ</th>
                      <th className="p-2.5">البيان</th>
                      <th className="p-2.5 text-left">مبلغ التسوية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {recentReconciliations.map((je) => (
                      <tr key={je.id}>
                        <td className="p-2.5 font-mono font-bold text-amber-700 dark:text-amber-400">
                          {je.entryNumber}
                        </td>
                        <td className="p-2.5 font-mono tabular-nums text-slate-500">{je.date}</td>
                        <td className="p-2.5 font-medium text-slate-800 dark:text-slate-200">
                          {je.description}
                        </td>
                        <td className="p-2.5 text-left font-mono font-bold tabular-nums">
                          {formatCurrency(je.totalDebit)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
