import React, { useState } from 'react';
import {
  X,
  User,
  Users,
  Plus,
  Repeat,
  Download,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Building2,
  Layers,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Lock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AppAccountProfile } from '../../utils/accountRegistry';

export const AccountSwitcherModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    activeAccountId,
    activeAccountProfile,
    accountsRegistry,
    switchAppAccountCleanly,
    createAppAccount,
    deleteAppAccount,
    quickBackupToPhone,
    addGoogleAccount,
    isSyncing,
  } = useApp();

  const isOpen = modalState.accountSwitcher;

  // New account form state
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newAccountName, setNewAccountName] = useState('');
  const [newAccountType, setNewAccountType] = useState<'local' | 'google'>('local');

  // Confirmation before switch
  const [pendingSwitchAccount, setPendingSwitchAccount] = useState<AppAccountProfile | null>(null);
  const [isSwitching, setIsSwitching] = useState(false);

  // Confirmation before delete
  const [pendingDeleteAccount, setPendingDeleteAccount] = useState<AppAccountProfile | null>(null);

  // Feedback banner
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [isBackingUp, setIsBackingUp] = useState(false);

  if (!isOpen) return null;

  const showNotice = (type: 'success' | 'error' | 'info', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => {
      setFeedback((prev) => (prev?.text === text ? null : prev));
    }, 4000);
  };

  const handleConfirmSwitchWithBackup = async () => {
    if (!pendingSwitchAccount) return;
    try {
      setIsSwitching(true);
      showNotice('info', 'جارٍ أخذ نسخة احتياطية لبيانات الحساب الحالي قبل التبديل...');
      await quickBackupToPhone();
      await switchAppAccountCleanly(pendingSwitchAccount.id, { preSwitchBackup: false });
    } catch {
      setIsSwitching(false);
      showNotice('error', 'تعذر إتمام النسخ، سيتم التبديل المباشر.');
      await switchAppAccountCleanly(pendingSwitchAccount.id);
    }
  };

  const handleConfirmSwitchDirect = async () => {
    if (!pendingSwitchAccount) return;
    setIsSwitching(true);
    await switchAppAccountCleanly(pendingSwitchAccount.id);
  };

  const handleCreateAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccountName.trim()) {
      showNotice('error', 'يرجى كتابة اسم للحساب الجديد');
      return;
    }

    if (newAccountType === 'google') {
      try {
        const res = await addGoogleAccount();
        if (res.ok) {
          showNotice('success', res.message);
          setIsAddingNew(false);
        } else {
          showNotice('error', res.message);
        }
      } catch (err: any) {
        showNotice('error', err?.message || 'تعذر إضافة حساب Google');
      }
      return;
    }

    const created = createAppAccount({
      name: newAccountName.trim(),
      provider: 'local',
    });

    setIsAddingNew(false);
    setNewAccountName('');
    showNotice('success', `تم إنشاء الحساب (${created.name}) بنجاح. يمكنك التبديل إليه الآن.`);
  };

  const handleDeleteAccountConfirm = () => {
    if (!pendingDeleteAccount) return;
    const res = deleteAppAccount(pendingDeleteAccount.id);
    if (res.ok) {
      showNotice('success', res.message);
    } else {
      showNotice('error', res.message);
    }
    setPendingDeleteAccount(null);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200"
      dir="rtl"
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[92dvh] text-right"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 1. Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#00796B] text-white flex items-center justify-center shadow-md shadow-teal-500/20 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2 truncate">
                <span>إدارة وتبديل الحسابات المعزولة</span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800 shrink-0">
                  عزل تام
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                كل حساب معزول تماماً ببياناته وفواتيره وأصنافه وسجل ذكائه الاصطناعي
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => closeModal('accountSwitcher')}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="إغلاق"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`mx-5 mt-4 p-3 rounded-2xl text-xs font-bold flex items-center gap-2 ${
              feedback.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-800'
                : feedback.type === 'error'
                ? 'bg-rose-50 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200 border border-rose-300 dark:border-rose-800'
                : 'bg-blue-50 text-blue-800 dark:bg-blue-950/60 dark:text-blue-200 border border-blue-300 dark:border-blue-800'
            }`}
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 2. Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Active Account Banner */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/40 border border-teal-200 dark:border-teal-800 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-[#00796B] text-white flex items-center justify-center font-black text-lg shadow-sm shrink-0 ring-2 ring-teal-300 dark:ring-teal-700">
                  {activeAccountProfile.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                      {activeAccountProfile.name}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold shadow-2xs">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>الحساب النشط حالياً</span>
                    </span>
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 font-mono">
                    معرف التخزين المعزول: <code className="text-teal-700 dark:text-teal-300">tajer_db_{activeAccountId}</code>
                  </div>
                </div>
              </div>

              {/* Quick Backup for current account */}
              <button
                type="button"
                onClick={async () => {
                  setIsBackingUp(true);
                  const res = await quickBackupToPhone();
                  setIsBackingUp(false);
                  showNotice(res.ok ? 'success' : 'error', res.message);
                }}
                disabled={isBackingUp}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 text-xs font-bold transition-all cursor-pointer shadow-2xs shrink-0"
                title="تنزيل نسخة احتياطية لبيانات الحساب النشط"
              >
                <Download className={`w-3.5 h-3.5 ${isBackingUp ? 'animate-bounce' : ''}`} />
                <span>{isBackingUp ? 'جارِ النسخ...' : 'نسخ احتياطي للحساب (.json)'}</span>
              </button>
            </div>

            <div className="p-2.5 rounded-xl bg-white/80 dark:bg-slate-900/80 border border-teal-200/60 dark:border-teal-900/60 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>
                جميع الأصناف، الفواتير، الصناديق، وإعدادات وسجل «مساعد الأعمال» المعروضة حالياً تخص هذا الحساب فقط دون أي تداخل.
              </span>
            </div>
          </div>

          {/* Accounts List Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#00796B]" />
                <span>قائمة الحسابات المسجلة على هذا الجهاز ({accountsRegistry.length})</span>
              </h3>

              {!isAddingNew && (
                <button
                  type="button"
                  onClick={() => setIsAddingNew(true)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white text-xs font-bold transition-all cursor-pointer shadow-2xs shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة حساب جديد</span>
                </button>
              )}
            </div>

            {/* New Account Input Box */}
            {isAddingNew && (
              <form
                onSubmit={handleCreateAccountSubmit}
                className="p-4 rounded-2xl border-2 border-teal-500/50 bg-teal-50/30 dark:bg-teal-950/20 space-y-3 animate-in fade-in duration-150"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 dark:text-white">
                    إنشاء حساب تجاري معزول جديد
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsAddingNew(false)}
                    className="p-1 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    اسم الحساب / النشاط التجاري
                  </label>
                  <input
                    type="text"
                    value={newAccountName}
                    onChange={(e) => setNewAccountName(e.target.value)}
                    placeholder="مثال: مؤسسة النور للتجارة، فرع المكلا، حساب تجريبي..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-hidden focus:border-teal-500"
                    autoFocus
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-slate-500">
                    سيبدأ الحساب الجديد بمخزون وفواتير وسجل ذكاء اصطناعي فارغ ومعزول تماماً.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingNew(false)}
                      className="px-3 py-1.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white text-xs font-black cursor-pointer shadow-xs"
                    >
                      حفظ وإنشاء الحساب
                    </button>
                  </div>
                </div>
              </form>
            )}

            {/* List */}
            <div className="space-y-2.5">
              {accountsRegistry.map((acc) => {
                const isActive = acc.id === activeAccountId;
                const initial = acc.name.charAt(0).toUpperCase();

                return (
                  <div
                    key={acc.id}
                    className={`p-3.5 sm:p-4 rounded-2xl border transition-all ${
                      isActive
                        ? 'border-teal-500 dark:border-teal-600 bg-teal-50/50 dark:bg-teal-950/30 ring-1 ring-teal-400'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-11 h-11 rounded-full text-white flex items-center justify-center text-sm font-black shrink-0 ${
                            isActive
                              ? 'bg-[#00796B]'
                              : 'bg-slate-700 dark:bg-slate-800 text-slate-200'
                          }`}
                        >
                          {initial}
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                              {acc.name}
                            </span>
                            {isActive ? (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 text-[10px] font-bold">
                                نشط حالياً
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-bold">
                                {acc.provider === 'google' ? 'Google' : 'محلي'}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                            {acc.email || `قاعدة البيانات: tajer_db_${acc.id}`}
                          </div>
                        </div>
                      </div>

                      {/* Actions */}
                      <div className="flex items-center gap-2 shrink-0">
                        {!isActive ? (
                          <button
                            type="button"
                            onClick={() => setPendingSwitchAccount(acc)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-700 text-white text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
                          >
                            <Repeat className="w-3.5 h-3.5" />
                            <span>تبديل الحساب</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-teal-700 dark:text-teal-300">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>مفعّل</span>
                          </span>
                        )}

                        {!acc.isDefault && acc.id !== 'default' && (
                          <button
                            type="button"
                            onClick={() => setPendingDeleteAccount(acc)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                            title="حذف الحساب وبياناته"
                            aria-label="حذف الحساب"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 3. Safety Warning Dialog: Before Switching Account */}
        {pendingSwitchAccount && (
          <div
            role="alertdialog"
            aria-modal="true"
            className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-inner">
                <AlertTriangle className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  تأكيد تبديل الحساب إلى ({pendingSwitchAccount.name})
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                  سيتم حفظ حالة الحساب الحالي بالكامل، ثم عزل الذاكرة المؤقتة وإعادة تشغيل النظام من الصفر بالحساب الجديد.
                </p>
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 text-[11px] text-amber-800 dark:text-amber-300 text-right leading-relaxed font-bold">
                  ⚠️ تنبيه أمان: يُنصح بشدة بأخذ نسخة احتياطية من بيانات حسابك الحالي قبل أي تبديل لضمان حفظ كل التغييرات بأمان.
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleConfirmSwitchWithBackup}
                  disabled={isSwitching}
                  className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" />
                  <span>{isSwitching ? 'جارِ النسخ والتبديل...' : 'أخذ نسخة احتياطية ثم التبديل (موصى به)'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleConfirmSwitchDirect}
                  disabled={isSwitching}
                  className="w-full py-2.5 rounded-2xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-xs transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Repeat className="w-3.5 h-3.5" />
                  <span>متابعة التبديل المباشر الآن</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPendingSwitchAccount(null)}
                  disabled={isSwitching}
                  className="w-full py-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 4. Safety Warning Dialog: Before Deleting Account */}
        {pendingDeleteAccount && (
          <div
            role="alertdialog"
            aria-modal="true"
            className="fixed inset-0 z-60 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          >
            <div
              className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-rose-300 dark:border-rose-800 text-center space-y-4 animate-in zoom-in-95 duration-150"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="w-16 h-16 rounded-full bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto shadow-inner">
                <Trash2 className="w-8 h-8" />
              </div>

              <div className="space-y-2">
                <h3 className="text-base font-black text-rose-900 dark:text-rose-200">
                  تأكيد حذف الحساب ({pendingDeleteAccount.name})
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                  تحذير: سيتم مسح كافة البيانات المعزولة التابعة لهذا الحساب (الأصناف، الفواتير، الحسابات، وقواعد البيانات) نهائياً من هذا المتصفح.
                </p>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  type="button"
                  onClick={handleDeleteAccountConfirm}
                  className="w-full py-3 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-black text-xs sm:text-sm shadow-md transition-all active:scale-98 cursor-pointer"
                >
                  تأكيد الحذف النهائي لكافة بيانات الحساب
                </button>

                <button
                  type="button"
                  onClick={() => setPendingDeleteAccount(null)}
                  className="w-full py-2 text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 5. Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-slate-500">
            النظام يدعم تعدد الحسابات غير المحدود مع عزل التخزين المحلي لكل حساب.
          </span>
          <button
            type="button"
            onClick={() => closeModal('accountSwitcher')}
            className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-700 hover:bg-slate-300 dark:hover:bg-slate-600 text-slate-800 dark:text-slate-100 font-bold text-xs cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
