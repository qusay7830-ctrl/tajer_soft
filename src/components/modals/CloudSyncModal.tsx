import React from 'react';
import {
  X,
  Cloud,
  RefreshCw,
  CheckCircle2,
  Database,
  ShieldCheck,
  LogIn,
  LogOut,
  FileText,
  Package,
  BookOpen,
  Receipt,
  AlertCircle,
  Download,
  Plus,
  Repeat,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { triggerSafeFileDownload } from '../../utils/mediaPermissions';

export const CloudSyncModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    isSyncing,
    lastSynced,
    triggerSync,
    invoices,
    vouchers,
    products,
    journalEntries,
    firebaseUser,
    activeAuthProvider,
    linkedGoogleAccounts,
    addGoogleAccount,
    switchToGoogleAccount,
    signInWithGoogle,
    signOutGoogle,
    cloudError,
    cloudCounts,
    fkReport,
    exportDatabaseJson,
    createLocalSnapshot,
    cloudBackupInfo,
    saveCloudBackupNow,
    storeSettings,
    getBackupFileName,
  } = useApp();

  const [snapshotNotice, setSnapshotNotice] = React.useState<string | null>(null);
  const [isSavingManualCloud, setIsSavingManualCloud] = React.useState(false);
  const [switchingUid, setSwitchingUid] = React.useState<string | null>(null);

  if (!modalState.cloudSync) return null;

  const handleDownloadJson = () => {
    const jsonStr = exportDatabaseJson();
    const fileName = getBackupFileName('json');
    const dl = triggerSafeFileDownload(jsonStr, fileName, 'application/json;charset=utf-8');
    setSnapshotNotice(
      dl.ok
        ? `تم تنزيل ملف النسخة الاحتياطية (${fileName}) بنجاح.`
        : dl.errorMessage || 'تعذر تنزيل ملف النسخة الاحتياطية.'
    );
    setTimeout(() => setSnapshotNotice(null), 4000);
  };

  const handleSaveSnapshot = async () => {
    const ok = await createLocalSnapshot();
    setSnapshotNotice(
      ok
        ? 'تم حفظ لقطة استعادة في قاعدة IndexedDB المحلية بنجاح.'
        : 'تعذر حفظ اللقطة المحلية.'
    );
    setTimeout(() => setSnapshotNotice(null), 2600);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-sky-50/50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold text-sm">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                النسخ الاحتياطي ومزامنة السحابة (Cloud Sync)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                قاعدة بيانات Firebase Firestore + قاعدة محلية علائقية (IndexedDB)
              </p>
            </div>
          </div>
          <button
            onClick={() => closeModal('cloudSync')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4">
          {/* Google Auth Card */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                    firebaseUser
                      ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-600'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-600'
                  }`}
                >
                  {firebaseUser ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <Database className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-900 dark:text-white">
                    {firebaseUser
                      ? `متصل بحساب: ${firebaseUser.displayName || firebaseUser.email}`
                      : 'الوضع المحلي التلقائي (سجّل الدخول للمزامنة السحابية)'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {firebaseUser
                      ? `${firebaseUser.email} · آخر مزامنة: ${lastSynced}`
                      : 'جميع بياناتك محفوظة محلياً بأمان عبر IndexedDB & LocalStorage'}
                  </div>
                </div>
              </div>

              {firebaseUser ? (
                <button
                  type="button"
                  onClick={signOutGoogle}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 rounded-lg transition-colors cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>خروج</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  disabled={isSyncing}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors cursor-pointer shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>دخول جوجل</span>
                </button>
              )}
            </div>

            {firebaseUser && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  آخر نسخة سحابية:{' '}
                  {cloudBackupInfo?.backupAt || storeSettings.lastCloudBackupAt
                    ? new Date(
                        cloudBackupInfo?.backupAt || storeSettings.lastCloudBackupAt || ''
                      ).toLocaleString('ar-YE')
                    : 'غير محفوظة بعد'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      setIsSavingManualCloud(true);
                      const res = await saveCloudBackupNow();
                      setIsSavingManualCloud(false);
                      setSnapshotNotice(res.message);
                      setTimeout(() => setSnapshotNotice(null), 3000);
                    }}
                    disabled={isSavingManualCloud}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <Cloud className="w-3.5 h-3.5" />
                    <span>{isSavingManualCloud ? 'جارِ الحفظ...' : 'حفظ نسخة سحابية الآن'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={triggerSync}
                    disabled={isSyncing}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 disabled:opacity-50 rounded-lg shadow-xs transition-colors cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>{isSyncing ? 'جارِ المزامنة...' : 'مزامنة الجداول'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Quick Multi-Google Switcher */}
            <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  حسابات Google المضافة ({linkedGoogleAccounts.length})
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    setSwitchingUid('__add__');
                    const res = await addGoogleAccount();
                    setSwitchingUid(null);
                    setSnapshotNotice(res.message);
                    setTimeout(() => setSnapshotNotice(null), 3000);
                  }}
                  disabled={isSyncing || switchingUid !== null}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  <Plus className="w-3 h-3" />
                  <span>{switchingUid === '__add__' ? 'جارٍ...' : 'إضافة حساب Google'}</span>
                </button>
              </div>
              {linkedGoogleAccounts.length > 0 && (
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {linkedGoogleAccounts.map((acc) => {
                    const isActive = Boolean(
                      firebaseUser &&
                        activeAuthProvider === 'google' &&
                        firebaseUser.uid === acc.uid
                    );
                    return (
                      <div
                        key={acc.uid}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px]"
                      >
                        <div className="min-w-0">
                          <span className="font-bold text-slate-800 dark:text-slate-100">
                            {acc.displayName}
                          </span>{' '}
                          <span dir="ltr" className="font-mono text-slate-500">
                            ({acc.email})
                          </span>
                        </div>
                        {isActive ? (
                          <span className="font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                            نشط
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={async () => {
                              setSwitchingUid(acc.uid);
                              const res = await switchToGoogleAccount(acc.uid);
                              setSwitchingUid(null);
                              setSnapshotNotice(res.message);
                              setTimeout(() => setSnapshotNotice(null), 3000);
                            }}
                            disabled={isSyncing || switchingUid !== null}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-900 dark:bg-teal-600 text-white font-bold cursor-pointer disabled:opacity-50 shrink-0"
                          >
                            <Repeat className="w-3 h-3" />
                            <span>تنشيط</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {cloudError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{cloudError}</span>
            </div>
          )}

          {snapshotNotice && (
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{snapshotNotice}</span>
            </div>
          )}

          {/* 4 Core Data Models Breakdown */}
          <div>
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-2">
              هيكلة الجداول الأساسية المحفوظة (4 جداول محاسبية):
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-2 font-semibold">
                  <FileText className="w-4 h-4 text-emerald-500" />
                  <span>الفواتير (Invoices)</span>
                </span>
                <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {cloudCounts ? `${cloudCounts.invoicesCount} / ` : ''}
                  {invoices.length}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-2 font-semibold">
                  <Package className="w-4 h-4 text-sky-500" />
                  <span>الأصناف (Items)</span>
                </span>
                <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {cloudCounts ? `${cloudCounts.itemsCount} / ` : ''}
                  {products.length}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-2 font-semibold">
                  <Receipt className="w-4 h-4 text-amber-500" />
                  <span>القيود والسندات (Tx)</span>
                </span>
                <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {cloudCounts ? `${cloudCounts.transactionsCount} / ` : ''}
                  {vouchers.length + journalEntries.length}
                </span>
              </div>

              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                <span className="text-slate-600 dark:text-slate-300 flex items-center gap-2 font-semibold">
                  <BookOpen className="w-4 h-4 text-indigo-500" />
                  <span>الدليل المحاسبي (CoA)</span>
                </span>
                <span className="font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  {cloudCounts ? `${cloudCounts.chartAccountsCount} فئات` : '4 فئات'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-slate-100 dark:border-slate-800 text-xs">
            <span className="text-slate-500 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>سلامة الروابط العلائقية (FKs):</span>
            </span>
            <span className="font-bold text-emerald-600 tabular-nums">
              {fkReport.isHealthy
                ? `سليمة (${fkReport.totalRelationsChecked} رابط)`
                : `${fkReport.brokenLinks.length} تنبيه`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadJson}
              className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>حفظ نسخة في الهاتف (.json)</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSnapshot}
              className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              <Database className="w-4 h-4 text-sky-600" />
              <span>لقطة محلية فورية</span>
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-end">
          <button
            onClick={() => closeModal('cloudSync')}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
