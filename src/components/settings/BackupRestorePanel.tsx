import React, { useState } from 'react';
import {
  Cloud,
  Download,
  Upload,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Smartphone,
  ShieldCheck,
  RefreshCw,
  LogIn,
  Plus,
  Repeat,
  Database,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CloudBackupRecordInfo } from '../../types';
import { xorCipherDecrypt } from '../../utils/settingsTools';
import { SettingsSectionId } from './SettingsToolPrimitives';
import {
  formatPermissionOrFileError,
  readTextFileSafely,
  triggerSafeFileDownload,
} from '../../utils/mediaPermissions';

interface BackupRestorePanelProps {
  onNotify: (msg: string) => void;
  onSwitchSection?: (sec: SettingsSectionId) => void;
}

interface PendingJsonRestorePreview {
  fileName: string;
  rawJson: string;
  exportedAt: string;
  companyName?: string;
  itemsCount: number;
  invoicesCount: number;
  accountsCount: number;
  vouchersCount: number;
}

export const BackupRestorePanel: React.FC<BackupRestorePanelProps> = ({
  onNotify,
  onSwitchSection,
}) => {
  const {
    firebaseUser,
    activeAuthProvider,
    linkedGoogleAccounts,
    addGoogleAccount,
    switchToGoogleAccount,
    isSyncing,
    storeSettings,
    products,
    invoices,
    accounts,
    vouchers,
    cloudBackupInfo,
    saveCloudBackupNow,
    fetchCloudBackupPreview,
    restoreFromCloudBackup,
    exportDatabaseJson,
    importDatabaseJson,
    runIntegrityCheck,
    updateStoreSettings,
    currentRolePermissions,
    activeCompany,
    getBackupFileName,
    setIsDbModalOpen,
    fkReport,
  } = useApp();

  const [isSavingCloud, setIsSavingCloud] = useState(false);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);
  const [isRestoringCloud, setIsRestoringCloud] = useState(false);
  const [switchingUid, setSwitchingUid] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [cloudRestoreConfirm, setCloudRestoreConfirm] = useState<CloudBackupRecordInfo | null>(
    null
  );
  const [jsonRestoreConfirm, setJsonRestoreConfirm] = useState<PendingJsonRestorePreview | null>(
    null
  );

  const activeLinkedAccount = linkedGoogleAccounts.find(
    (acc) => firebaseUser && acc.uid === firebaseUser.uid
  );
  const effectiveBackupDate =
    cloudBackupInfo?.backupAt ||
    activeLinkedAccount?.lastBackupAt ||
    (!firebaseUser ? storeSettings.lastCloudBackupAt || '' : '');
  const effectiveDeviceName =
    cloudBackupInfo?.deviceName ||
    activeLinkedAccount?.lastBackupDevice ||
    storeSettings.lastCloudBackupDevice ||
    'هذا الجهاز';

  const formatBackupTimestamp = (iso: string) => {
    if (!iso) return 'لم يتم حفظ نسخة سحابية بعد';
    try {
      return new Date(iso).toLocaleString('ar-YE', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const handleSaveCloudNow = async () => {
    setStatusNotice(null);
    setIsSavingCloud(true);
    const res = await saveCloudBackupNow();
    setIsSavingCloud(false);
    setStatusNotice({ ok: res.ok, text: res.message });
    onNotify(res.message);
  };

  const handleAddGoogleFromBackup = async () => {
    setStatusNotice(null);
    setSwitchingUid('__add__');
    const res = await addGoogleAccount();
    setSwitchingUid(null);
    setStatusNotice({ ok: res.ok, text: res.message });
    onNotify(res.message);
  };

  const handleSwitchGoogleFromBackup = async (uid: string) => {
    setStatusNotice(null);
    setSwitchingUid(uid);
    const res = await switchToGoogleAccount(uid);
    setSwitchingUid(null);
    setStatusNotice({ ok: res.ok, text: res.message });
    onNotify(res.message);
  };

  const handleDownloadJson = () => {
    if (!currentRolePermissions.canExportBackup) {
      const msg = 'ليست لديك صلاحية تصدير النسخ الاحتياطية وفق دورك الوظيفي.';
      setStatusNotice({ ok: false, text: msg });
      onNotify(msg);
      return;
    }
    const jsonStr = exportDatabaseJson();
    const fileName = getBackupFileName('json');
    const dl = triggerSafeFileDownload(jsonStr, fileName, 'application/json;charset=utf-8');
    if (!dl.ok) {
      const errMsg = dl.errorMessage || formatPermissionOrFileError(null, 'files');
      setStatusNotice({ ok: false, text: errMsg });
      onNotify(errMsg);
      return;
    }
    updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
    const msg = `تم تنزيل ملف النسخة الاحتياطية (${fileName}) على جهازك بنجاح.`;
    setStatusNotice({ ok: true, text: msg });
    onNotify(msg);
  };

  const handleRequestCloudRestore = async () => {
    setStatusNotice(null);
    setIsLoadingPreview(true);
    const res = await fetchCloudBackupPreview();
    setIsLoadingPreview(false);
    if (!res.ok) {
      const errMsg = res.message || 'تعذر الوصول إلى النسخة السحابية.';
      setStatusNotice({ ok: false, text: errMsg });
      onNotify(errMsg);
      return;
    }
    if (!res.data) {
      const emptyMsg = 'لا توجد نسخة احتياطية سحابية محفوظة في حساب Google هذا بعد.';
      setStatusNotice({ ok: false, text: emptyMsg });
      onNotify(emptyMsg);
      return;
    }
    setCloudRestoreConfirm(res.data);
  };

  const handleConfirmCloudRestore = async () => {
    setIsRestoringCloud(true);
    const res = await restoreFromCloudBackup();
    setIsRestoringCloud(false);
    setCloudRestoreConfirm(null);
    setStatusNotice({ ok: res.ok, text: res.message });
    onNotify(res.message);
    if (res.ok) {
      runIntegrityCheck();
    }
  };

  const handleSelectJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    if (!currentRolePermissions.isAdmin) {
      const msg = 'استعادة قاعدة البيانات متاحة لمدير النظام فقط.';
      setStatusNotice({ ok: false, text: msg });
      onNotify(msg);
      return;
    }

    const readRes = await readTextFileSafely(file, {
      allowedExtensions: ['.json'],
      maxSizeMB: 25,
    });
    if (!readRes.ok || typeof readRes.text !== 'string') {
      const msg = readRes.errorMessage || formatPermissionOrFileError(null, 'files');
      setStatusNotice({ ok: false, text: msg });
      onNotify(msg);
      return;
    }

    try {
      const rawText = readRes.text;
      let parsed = JSON.parse(rawText);
      if (parsed && parsed.encrypted === true && typeof parsed.data === 'string') {
        const decoded =
          parsed.algorithm === 'TAJER-XOR-UTF8'
            ? xorCipherDecrypt(
                parsed.data,
                storeSettings.backupEncryptionPassphrase || 'TAJER-SOFT-KEY-2026'
              )
            : decodeURIComponent(escape(atob(parsed.data)));
        parsed = JSON.parse(decoded);
      }
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Invalid JSON structure');
      }
      setCloudRestoreConfirm(null);
      setJsonRestoreConfirm({
        fileName: file.name,
        rawJson: rawText,
        exportedAt: String(parsed.backupAt || parsed.exportedAt || ''),
        companyName: parsed.companyName ? String(parsed.companyName) : undefined,
        itemsCount: Array.isArray(parsed.products) ? parsed.products.length : 0,
        invoicesCount: Array.isArray(parsed.invoices) ? parsed.invoices.length : 0,
        accountsCount: Array.isArray(parsed.accounts) ? parsed.accounts.length : 0,
        vouchersCount: Array.isArray(parsed.vouchers) ? parsed.vouchers.length : 0,
      });
    } catch {
      const msg = 'تعذر تحليل محتوى الملف — يرجى اختيار ملف .json صالح خاص بنظام تاجر سوفت.';
      setStatusNotice({ ok: false, text: msg });
      onNotify(msg);
    }
  };

  const handleConfirmJsonRestore = () => {
    if (!jsonRestoreConfirm) return;
    const ok = importDatabaseJson(jsonRestoreConfirm.rawJson);
    setJsonRestoreConfirm(null);
    if (ok) {
      runIntegrityCheck();
      const msg = 'تمت استعادة كافة بيانات النسخة الاحتياطية من الملف بنجاح.';
      setStatusNotice({ ok: true, text: msg });
      onNotify(msg);
    } else {
      const msg = 'تعذر استعادة البيانات من الملف المحدد.';
      setStatusNotice({ ok: false, text: msg });
      onNotify(msg);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Cloud className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>النسخ الاحتياطي والاستعادة — {activeCompany.name}</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            احفظ نسخة احتياطية كاملة ومعزولة للشركة النشطة ({activeCompany.name}) إلى السحابة أو ملف JSON باسم الشركة والتاريخ
          </p>
        </div>

        {onSwitchSection && (
          <button
            type="button"
            onClick={() => onSwitchSection('account_login')}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
          >
            إعدادات حساب Google
          </button>
        )}
      </div>

      {/* Status Notice */}
      {statusNotice && (
        <div
          role="status"
          className={`p-3.5 rounded-xl border flex items-center gap-2.5 text-xs font-bold ${
            statusNotice.ok
              ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
              : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
          }`}
        >
          {statusNotice.ok ? (
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
          )}
          <span>{statusNotice.text}</span>
        </div>
      )}

      {/* Last Cloud Backup & Linked Google Account Card */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>آخر نسخة احتياطية سحابية للحساب النشط:</span>
            </div>
            <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white tabular-nums">
              {formatBackupTimestamp(effectiveBackupDate)}
            </div>
            {firebaseUser ? (
              <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span className="font-bold">
                  الحساب المرتبط ({activeAuthProvider === 'facebook' ? 'Facebook' : 'Google'}):{' '}
                  {firebaseUser.displayName || 'تاجر سوفت'}
                </span>
                {firebaseUser.email && (
                  <span dir="ltr" className="font-mono text-slate-500 dark:text-slate-400">
                    ({firebaseUser.email})
                  </span>
                )}
                {effectiveBackupDate && (
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    · <Smartphone className="w-3 h-3" /> {effectiveDeviceName}
                  </span>
                )}
              </div>
            ) : (
              <div className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                لا يوجد حساب سحابي نشط حالياً — سجّل الدخول أو أضف حساب Google لربط النسخ الاحتياطي السحابي.
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAddGoogleFromBackup}
              disabled={isSyncing || switchingUid !== null}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {firebaseUser ? <Plus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              <span>
                {switchingUid === '__add__'
                  ? 'جارٍ الربط...'
                  : firebaseUser
                  ? 'إضافة حساب Google'
                  : 'تسجيل الدخول بحساب Google'}
              </span>
            </button>
          </div>
        </div>

        {/* Linked Google Accounts Quick Switcher inside Backup & Restore */}
        {linkedGoogleAccounts.length > 0 && (
          <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/70 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
              <span>حسابات Google المتاحة للنسخ الاحتياطي السحابي ({linkedGoogleAccounts.length}):</span>
              {onSwitchSection && (
                <button
                  type="button"
                  onClick={() => onSwitchSection('account_login')}
                  className="text-teal-700 dark:text-teal-300 hover:underline cursor-pointer"
                >
                  إدارة كافة الحسابات
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {linkedGoogleAccounts.map((acc) => {
                const isActive = Boolean(
                  firebaseUser &&
                    activeAuthProvider === 'google' &&
                    firebaseUser.uid === acc.uid
                );
                const isBusy = switchingUid === acc.uid;
                return (
                  <div
                    key={acc.uid}
                    className={`p-2.5 rounded-xl border flex items-center justify-between gap-2.5 ${
                      isActive
                        ? 'border-teal-500 bg-white dark:bg-slate-900'
                        : 'border-slate-200 dark:border-slate-700/70 bg-white/70 dark:bg-slate-900/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-black text-slate-900 dark:text-white truncate">
                          {acc.displayName}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            isActive
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {isActive ? 'نشط' : 'غير نشط'}
                        </span>
                      </div>
                      <div
                        dir="ltr"
                        className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate text-right"
                      >
                        {acc.email}
                      </div>
                    </div>

                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => handleSwitchGoogleFromBackup(acc.uid)}
                        disabled={isSyncing || switchingUid !== null}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-700 text-white text-[11px] font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <Repeat className={`w-3 h-3 ${isBusy ? 'animate-spin' : ''}`} />
                        <span>{isBusy ? 'جارٍ...' : 'تبديل وتنشيط'}</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Current Live Workspace Counters */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t border-slate-200/80 dark:border-slate-700/70 text-xs">
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">الأصناف الحالية</div>
            <div className="text-base font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {products.length.toLocaleString('en-US')}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">الفواتير</div>
            <div className="text-base font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {invoices.length.toLocaleString('en-US')}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">العملاء والموردون</div>
            <div className="text-base font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {accounts.length.toLocaleString('en-US')}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">السندات</div>
            <div className="text-base font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
              {vouchers.length.toLocaleString('en-US')}
            </div>
          </div>
        </div>
      </div>

      {/* 0. Database Engine & Health Center Banner */}
      <div className="p-4 rounded-2xl border-2 border-teal-200 dark:border-teal-800 bg-gradient-to-r from-teal-50/70 via-white to-blue-50/60 dark:from-teal-950/30 dark:via-slate-900 dark:to-blue-950/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                محرك قاعدة البيانات العلائقي والسحابي (Firestore + IndexedDB v3)
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200">
                {fkReport.isHealthy ? 'النزاهة: 100% ✓' : `النزاهة: ${fkReport.healthScore}%`}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              إدارة 27 جدولاً، فحص التوازن المحاسبي، نقاط الاستعادة التلقائية، والمزامنة السحابية الفورية.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsDbModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
        >
          <Database className="w-3.5 h-3.5" />
          <span>فتح مركز إدارة قاعدة البيانات</span>
        </button>
      </div>

      {/* Primary Backup & Restore Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* 1. Save to Cloud Now */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              حفظ نسخة احتياطية سحابية الآن
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              يرفع نسخة كاملة من الأصناف والفواتير والعملاء والسندات والإعدادات إلى حسابك السحابي في Google.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSaveCloudNow}
            disabled={isSavingCloud || !firebaseUser}
            className="w-full py-2.5 px-4 rounded-xl app-accent-bg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isSavingCloud ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Cloud className="w-4 h-4" />
            )}
            <span>
              {isSavingCloud
                ? 'جارٍ الحفظ إلى السحابة...'
                : 'حفظ نسخة احتياطية الآن إلى حسابك السحابي'}
            </span>
          </button>
        </div>

        {/* 2. Export Local JSON */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              تصدير نسخة احتياطية (JSON)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              تنزيل ملف JSON يحتوي على كافة جداول النظام للاحتفاظ به على جهازك أو مشاركته بأمان.
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="w-full py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>تصدير نسخة احتياطية (JSON)</span>
          </button>
        </div>

        {/* 3. Restore from Cloud */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              استعادة نسخة احتياطية من السحابة
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              جلب آخر نسخة محفوظة في حساب Google ومعاينة محتواها قبل تأكيد استبدال البيانات الحالية.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRequestCloudRestore}
            disabled={isLoadingPreview || !firebaseUser}
            className="w-full py-2.5 px-4 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/30 hover:bg-teal-100 dark:hover:bg-teal-900/50 text-teal-800 dark:text-teal-200 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {isLoadingPreview ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <RotateCcw className="w-4 h-4" />
            )}
            <span>
              {isLoadingPreview
                ? 'جارٍ فحص النسخة السحابية...'
                : 'استعادة نسخة احتياطية من السحابة'}
            </span>
          </button>
        </div>

        {/* 4. Restore from Local JSON File */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              استعادة نسخة احتياطية من ملف JSON
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
              اختر ملف .json محفوظاً على جهازك لمعاينة بياناته ثم تأكيد الاستعادة بأمان.
            </p>
          </div>
          <label className="w-full min-h-[44px] py-2.5 px-4 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>استعادة من ملف JSON محفوظ</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={(e) => void handleSelectJsonFile(e)}
              className="sr-only"
            />
          </label>
        </div>
      </div>

      {/* Explicit Confirmation Card for Cloud Restore */}
      {cloudRestoreConfirm && (
        <div
          role="dialog"
          aria-label="تأكيد استعادة النسخة السحابية"
          className="p-4 sm:p-5 rounded-2xl border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-black text-amber-950 dark:text-amber-200">
                تأكيد استعادة النسخة الاحتياطية من السحابة
              </h4>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                سيتم استبدال البيانات الحالية في هذا الجهاز بالنسخة السحابية المحفوظة بتاريخ{' '}
                <strong className="tabular-nums">
                  {formatBackupTimestamp(cloudRestoreConfirm.backupAt)}
                </strong>{' '}
                من جهاز ({cloudRestoreConfirm.deviceName}).
              </p>
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 tabular-nums pt-1">
                تحتوي النسخة على: {cloudRestoreConfirm.itemsCount} صنف ·{' '}
                {cloudRestoreConfirm.invoicesCount} فاتورة · {cloudRestoreConfirm.accountsCount}{' '}
                عميل/مورد · {cloudRestoreConfirm.vouchersCount} سند
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setCloudRestoreConfirm(null)}
              disabled={isRestoringCloud}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleConfirmCloudRestore}
              disabled={isRestoringCloud}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
            >
              {isRestoringCloud ? 'جارٍ الاستعادة...' : 'نعم، تأكيد الاستعادة الآن'}
            </button>
          </div>
        </div>
      )}

      {/* Explicit Confirmation Card for JSON File Restore */}
      {jsonRestoreConfirm && (
        <div
          role="dialog"
          aria-label="تأكيد استعادة النسخة من ملف"
          className="p-4 sm:p-5 rounded-2xl border-2 border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 space-y-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h4 className="text-sm font-black text-amber-950 dark:text-amber-200">
                تأكيد استعادة النسخة الاحتياطية من الملف ({jsonRestoreConfirm.fileName})
              </h4>
              <p className="text-xs text-amber-900/90 dark:text-amber-200/90 leading-relaxed">
                سيتم استبدال البيانات الحالية للشركة ({activeCompany.name}) بمحتوى الملف المحدد.
                {jsonRestoreConfirm.companyName && (
                  <>
                    {' '}
                    اسم الشركة في الملف: <strong>{jsonRestoreConfirm.companyName}</strong>.
                  </>
                )}
                {jsonRestoreConfirm.exportedAt && (
                  <>
                    {' '}
                    تاريخ إنشاء الملف:{' '}
                    <strong className="tabular-nums">
                      {formatBackupTimestamp(jsonRestoreConfirm.exportedAt)}
                    </strong>
                    .
                  </>
                )}
              </p>
              <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 tabular-nums pt-1">
                يحتوي الملف على: {jsonRestoreConfirm.itemsCount} صنف ·{' '}
                {jsonRestoreConfirm.invoicesCount} فاتورة · {jsonRestoreConfirm.accountsCount}{' '}
                عميل/مورد · {jsonRestoreConfirm.vouchersCount} سند
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setJsonRestoreConfirm(null)}
              className="px-4 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="button"
              onClick={handleConfirmJsonRestore}
              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-black cursor-pointer"
            >
              نعم، استبدال البيانات والاستعادة
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
