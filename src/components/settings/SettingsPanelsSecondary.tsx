import React, { useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Trash2,
  Plus,
  FolderTree,
  Lock,
  Scale,
  ArchiveRestore,
  KeyRound,
  Fingerprint,
  ShieldCheck,
  Users,
  Smartphone,
  Download,
  Upload,
  Send,
  Mail,
  RefreshCw,
  AlertTriangle,
  Sparkles,
  RotateCcw,
  ShieldAlert,
  Volume2,
  Wrench,
  HardDrive,
  Gauge,
  FileSpreadsheet,
  HelpCircle,
  Bug,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StaffRoleKey, UserPermissionRole } from '../../types';
import {
  buildDeveloperBugReport,
  exportAllSystemToExcelCsv,
  exportConfidentialSecurityReport,
  measureDatabaseFootprint,
  playSystemTone,
  runSystemBenchmark,
} from '../../utils/settingsTools';
import {
  SettingsSectionId,
  ToolRowField,
  ToolRowToggle,
  ToolSectionHeader,
} from './SettingsToolPrimitives';
import { ActiveSettingsModal } from './SettingsModalsHub';
import {
  formatPermissionOrFileError,
  readTextFileSafely,
  triggerSafeFileDownload,
} from '../../utils/mediaPermissions';

interface PanelsSecondaryProps {
  section: SettingsSectionId;
  highlightedTool: number | null;
  onNotify: (msg: string) => void;
  onOpenSettingsModal: (modal: ActiveSettingsModal) => void;
  onOpenChartOfAccounts: () => void;
  onOpenYearEndClosing: () => void;
}

export const SettingsPanelsSecondary: React.FC<PanelsSecondaryProps> = ({
  section,
  highlightedTool,
  onNotify,
  onOpenSettingsModal,
  onOpenChartOfAccounts,
  onOpenYearEndClosing,
}) => {
  const {
    storeSettings,
    updateStoreSettings,
    currencies,
    selectedCurrency,
    setSelectedCurrency,
    updateCurrencyRate,
    updateCurrency,
    deleteCurrency,
    addCurrency,
    restoreDefaultCurrencies,
    getBackupFileName,
    openModal,
    archivedAccounts,
    rolePermissions,
    updateRolePermission,
    securitySettings,
    updateSecuritySettings,
    currentRolePermissions,
    lockApp,
    switchActiveRole,
    exportDatabaseJson,
    importDatabaseJson,
    fkReport,
    runIntegrityCheck,
    repairDatabaseIntegrity,
    recalculateAllBalances,
    compressDatabaseSnapshots,
    autoSnapshots,
    createLocalSnapshot,
    restoreLocalSnapshot,
    resetToDefaults,
    factoryResetAll,
    loadDemoData,
    firebaseUser,
    triggerSync,
    isSyncing,
    auditLogs,
    quickBackupToPhone,
    setActiveTab,
    warehouses,
    products,
    accounts,
    invoices,
    vouchers,
    cashDrawers,
    errorLogs,
    addAuditLog,
    sendBackupToTelegram,
    runFullDatabaseMaintenance,
    journalEntries,
    selectiveFactoryReset,
    togglePrivacyMask,
    notificationPermission,
    enableVoucherBackgroundNotifications,
    sendTestVoucherNotification,
  } = useApp();

  // Currency editing / add states (#53)
  const [newCurrCode, setNewCurrCode] = useState('');
  const [newCurrName, setNewCurrName] = useState('');
  const [newCurrSymbol, setNewCurrSymbol] = useState('');
  const [newCurrRate, setNewCurrRate] = useState('1');
  const [editingCurrCode, setEditingCurrCode] = useState<string | null>(null);
  const [editCurrName, setEditCurrName] = useState('');
  const [editCurrSymbol, setEditCurrSymbol] = useState('');
  const [editCurrRate, setEditCurrRate] = useState('1');
  const [confirmDeleteCurrCode, setConfirmDeleteCurrCode] = useState<string | null>(null);

  // Role elevate PIN (#69)
  const [pendingRoleTarget, setPendingRoleTarget] = useState<StaffRoleKey | null>(null);
  const [adminElevatePin, setAdminElevatePin] = useState('');

  // Quick backup, resets & maintenance metrics
  const [isQuickBackingUp, setIsQuickBackingUp] = useState(false);
  const [isSendingTelegram, setIsSendingTelegram] = useState(false);
  const [isRunningMaintenance, setIsRunningMaintenance] = useState(false);
  const [devBugNote, setDevBugNote] = useState('');
  const [confirmResetStep, setConfirmResetStep] = useState(false);
  const [factoryStep, setFactoryStep] = useState<0 | 1 | 2>(0);
  const [selResetKeepProducts, setSelResetKeepProducts] = useState(true);
  const [selResetZeroQty, setSelResetZeroQty] = useState(true);
  const [selResetKeepAccounts, setSelResetKeepAccounts] = useState(true);
  const [selResetConfirm, setSelResetConfirm] = useState(false);
  const [footprintStats, setFootprintStats] = useState(() => measureDatabaseFootprint());
  const [benchmarkResult, setBenchmarkResult] = useState<ReturnType<typeof runSystemBenchmark> | null>(null);
  const [pendingJsonRestore, setPendingJsonRestore] = useState<{
    fileName: string;
    rawJson: string;
  } | null>(null);

  const updateSetting = <K extends keyof typeof storeSettings>(
    key: K,
    value: (typeof storeSettings)[K],
    toast?: string
  ) => {
    updateStoreSettings({ [key]: value });
    if (toast) onNotify(toast);
  };

  const handleSaveCurrencyDefault = (code: 'YER' | 'SAR' | 'USD') => {
    updateStoreSettings({ defaultCurrency: code });
    setSelectedCurrency(code);
    onNotify(`تم اعتماد (${code}) كعملة افتراضية للنظام.`);
  };

  const handleQuickBackupToPhone = async () => {
    setIsQuickBackingUp(true);
    const res = await quickBackupToPhone();
    setIsQuickBackingUp(false);
    onNotify(res.message);
  };

  const handleDownloadJsonBackup = () => {
    if (!currentRolePermissions.canExportBackup) {
      onNotify('ليست لديك صلاحية تصدير النسخ الاحتياطية.');
      return;
    }
    const jsonStr = exportDatabaseJson();
    const fileName = getBackupFileName('json');
    const dl = triggerSafeFileDownload(jsonStr, fileName, 'application/json;charset=utf-8');
    if (!dl.ok) {
      onNotify(dl.errorMessage || formatPermissionOrFileError(null, 'files'));
      return;
    }
    updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
    onNotify(
      storeSettings.encryptLocalBackup
        ? `تم حفظ ملف النسخة الاحتياطية المشفرة (${fileName}) بنجاح!`
        : `تم حفظ ملف النسخة الاحتياطية (${fileName}) بنجاح!`
    );
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!currentRolePermissions.isAdmin) {
      onNotify('استعادة قاعدة البيانات متاحة لمدير النظام فقط.');
      return;
    }
    const readRes = await readTextFileSafely(file, {
      allowedExtensions: ['.json'],
      maxSizeMB: 25,
    });
    if (!readRes.ok || typeof readRes.text !== 'string') {
      onNotify(readRes.errorMessage || formatPermissionOrFileError(null, 'files'));
      return;
    }
    try {
      JSON.parse(readRes.text);
      setPendingJsonRestore({ fileName: file.name, rawJson: readRes.text });
    } catch {
      onNotify('تعذر تحليل محتوى الملف — اختر ملف .json صالح خاص بنظام تاجر سوفت.');
    }
  };

  const handleConfirmPendingJsonRestore = () => {
    if (!pendingJsonRestore) return;
    const ok = importDatabaseJson(pendingJsonRestore.rawJson);
    setPendingJsonRestore(null);
    if (ok) {
      runIntegrityCheck();
      onNotify('تمت استعادة كافة البيانات من النسخة الاحتياطية بنجاح!');
    } else {
      onNotify('تعذر فك حزمة الملف — تأكد من سلامة النسخة الاحتياطية.');
    }
  };

  const handleToggleRolePermission = (
    roleId: string,
    field: keyof Omit<UserPermissionRole, 'id' | 'name' | 'role'>,
    currentVal: boolean
  ) => {
    if (!currentRolePermissions.isAdmin) {
      onNotify('تعديل صلاحيات الموظفين متاح لمدير النظام فقط.');
      return;
    }
    updateRolePermission(roleId, field, !currentVal);
  };

  const handleRoleSwitchClick = (target: StaffRoleKey) => {
    if (target === 'admin' && securitySettings.pinEnabled && securitySettings.activeRole !== 'admin') {
      setPendingRoleTarget('admin');
      setAdminElevatePin('');
      return;
    }
    switchActiveRole(target);
    onNotify('تم تبديل الصلاحية النشطة بنجاح.');
  };

  const handleConfirmAdminElevate = () => {
    if (!pendingRoleTarget) return;
    const ok = switchActiveRole(pendingRoleTarget, adminElevatePin);
    if (ok) {
      setPendingRoleTarget(null);
      setAdminElevatePin('');
      onNotify('تم تفعيل صلاحية مدير النظام.');
    } else {
      onNotify('رمز PIN الخاص بالمدير غير صحيح.');
    }
  };

  const backupSummaryMsg = encodeURIComponent(
    `📦 نسخة احتياطية نظام تاجر سوفت\nالمتجر: ${storeSettings.storeName || 'تاجر سوفت'}\nالتاجر: ${storeSettings.merchantName || ''}\nالتاريخ: ${new Date().toLocaleString('ar-YE')}\nحالة الجداول: ${
      fkReport.isHealthy ? 'سليمة 100%' : 'تحتاج مراجعة'
    } (${fkReport.totalRecords} سجل)`
  );

  // =========================================================================
  // SECTION 05: الحسابات والعملات (Tools 51 - 65)
  // =========================================================================
  if (section === 'accounting') {
    return (
      <div className="space-y-3.5 text-xs">
        <ToolSectionHeader
          code="05"
          title="إعدادات الحسابات والعملات"
          subtitle="العملة الافتراضية، أسعار الصرف، الترحيل الآلي للقيود، شجرة الحسابات والإقفال"
          range="51 – 65"
        />

        {/* Tool 51 */}
        <ToolRowField
          num={51}
          title="اعتماد العملة الافتراضية الأساسية للنظام"
          desc="العملة التي تُحسب وتُعرض بها كافة التقارير والموازين ما لم يُختر غيرها"
          highlighted={highlightedTool === 51}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {[
              { code: 'YER' as const, name: 'الريال اليمني', desc: 'العملة التجارية الأساسية' },
              { code: 'SAR' as const, name: 'الريال السعودي', desc: 'العملة القياسية للمعادلة' },
              { code: 'USD' as const, name: 'الدولار الأمريكي', desc: 'عملة التسعير الدولية' },
            ].map((curr) => {
              const isSelected = (storeSettings.defaultCurrency || 'YER') === curr.code;
              return (
                <button
                  key={curr.code}
                  type="button"
                  onClick={() => handleSaveCurrencyDefault(curr.code)}
                  className={`p-3 rounded-xl border text-right cursor-pointer ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/60 dark:bg-teal-950/30'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono font-black text-sm text-teal-600 dark:text-teal-400">
                      {curr.code}
                    </span>
                    {isSelected && <CheckCircle2 className="w-4 h-4 text-teal-600" />}
                  </div>
                  <div className="font-bold text-slate-900 dark:text-white">{curr.name}</div>
                  <div className="text-[11px] text-slate-500">{curr.desc}</div>
                </button>
              );
            })}
          </div>
        </ToolRowField>

        {/* Tool 52 */}
        <ToolRowToggle
          num={52}
          title="تفعيل نظام تعدد العملات (يمني / سعودي / دولار وعملات مخصصة)"
          desc="السماح باختيار عملة الفاتورة أو السند مع التحويل التلقائي للعملة الأساسية"
          checked={storeSettings.enableMultiCurrency !== false}
          onChange={(v) => updateSetting('enableMultiCurrency', v)}
          highlighted={highlightedTool === 52}
        />

        {/* Tool 53: Currencies & Rates Table */}
        <ToolRowField
          num={53}
          title="جدول العملات وأسعار الصرف وإضافة عملات جديدة"
          desc="تعديل أسعار الصرف مقابل الريال اليمني، تعديل الرموز، أو فتح شاشة الصرف السريعة"
          highlighted={highlightedTool === 53}
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const res = restoreDefaultCurrencies();
                  recalculateAllBalances();
                  onNotify(res.message);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 font-bold cursor-pointer"
                title="استعادة العملات الافتراضية ومزامنة كافة الأرصدة"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>استعادة العملات الافتراضية</span>
              </button>
              <button
                type="button"
                onClick={() => openModal('quickExchangeRate')}
                className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
              >
                نافذة الصرف السريعة
              </button>
            </div>
          }
        >
          <div className="space-y-3">
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-2.5">العملة</th>
                    <th className="p-2.5">الرمز</th>
                    <th className="p-2.5">السعر مقابل YER</th>
                    <th className="p-2.5">الإجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {currencies.map((c) => {
                    const isEditingThis = editingCurrCode === c.code;
                    const isConfirmDel = confirmDeleteCurrCode === c.code;
                    return (
                      <tr key={c.code}>
                        <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                          {isEditingThis ? (
                            <input
                              type="text"
                              value={editCurrName}
                              onChange={(e) => setEditCurrName(e.target.value)}
                              className="w-full px-2 py-1 rounded-lg border border-teal-400 bg-white dark:bg-slate-900"
                            />
                          ) : (
                            <>
                              {c.name} <span className="font-mono text-slate-400">({c.code})</span>
                            </>
                          )}
                        </td>
                        <td className="p-2.5 font-bold">
                          {isEditingThis ? (
                            <input
                              type="text"
                              value={editCurrSymbol}
                              onChange={(e) => setEditCurrSymbol(e.target.value)}
                              className="w-16 px-2 py-1 rounded-lg border border-teal-400 bg-white dark:bg-slate-900"
                            />
                          ) : (
                            c.symbol
                          )}
                        </td>
                        <td className="p-2.5">
                          {c.isBase ? (
                            <span className="font-mono font-bold text-emerald-600">1.00 (أساس)</span>
                          ) : isEditingThis ? (
                            <input
                              type="number"
                              step="0.001"
                              value={editCurrRate}
                              onChange={(e) => setEditCurrRate(e.target.value)}
                              className="w-24 px-2 py-1 rounded-lg border border-teal-400 bg-white dark:bg-slate-900 font-mono text-center"
                            />
                          ) : (
                            <input
                              type="number"
                              step="0.001"
                              value={c.rateAgainstBase}
                              onChange={(e) => updateCurrencyRate(c.code, parseFloat(e.target.value) || 1)}
                              className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-center"
                            />
                          )}
                        </td>
                        <td className="p-2.5">
                          <div className="flex flex-wrap items-center gap-1">
                            {isEditingThis ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const res = updateCurrency({
                                      ...c,
                                      name: editCurrName,
                                      symbol: editCurrSymbol,
                                      rateAgainstBase: c.isBase ? 1 : parseFloat(editCurrRate) || c.rateAgainstBase,
                                    });
                                    onNotify(res.message);
                                    if (res.ok) setEditingCurrCode(null);
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                                >
                                  حفظ
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingCurrCode(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setSelectedCurrency(c.code)}
                                  className={`px-2 py-1 rounded-lg font-bold cursor-pointer ${
                                    selectedCurrency === c.code
                                      ? 'bg-teal-600 text-white'
                                      : 'bg-slate-100 dark:bg-slate-800'
                                  }`}
                                >
                                  {selectedCurrency === c.code ? 'نشطة' : 'عرض'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCurrCode(c.code);
                                    setEditCurrName(c.name);
                                    setEditCurrSymbol(c.symbol);
                                    setEditCurrRate(String(c.rateAgainstBase));
                                    setConfirmDeleteCurrCode(null);
                                  }}
                                  className="p-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                {!c.isBase &&
                                  (isConfirmDel ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const res = deleteCurrency(c.code);
                                        onNotify(res.message);
                                        setConfirmDeleteCurrCode(null);
                                      }}
                                      className="px-2 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                                    >
                                      تأكيد
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteCurrCode(c.code)}
                                      className="p-1 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  ))}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end">
              <input
                type="text"
                value={newCurrCode}
                onChange={(e) => setNewCurrCode(e.target.value.toUpperCase())}
                placeholder="الرمز (KWD)"
                maxLength={5}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
              <input
                type="text"
                value={newCurrName}
                onChange={(e) => setNewCurrName(e.target.value)}
                placeholder="اسم العملة"
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
              <div className="flex gap-1">
                <input
                  type="text"
                  value={newCurrSymbol}
                  onChange={(e) => setNewCurrSymbol(e.target.value)}
                  placeholder="الاختصار"
                  className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <input
                  type="number"
                  step="0.001"
                  value={newCurrRate}
                  onChange={(e) => setNewCurrRate(e.target.value)}
                  className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  const res = addCurrency({
                    code: newCurrCode,
                    name: newCurrName,
                    symbol: newCurrSymbol || newCurrCode,
                    rateAgainstBase: parseFloat(newCurrRate) || 1,
                  });
                  onNotify(res.message);
                  if (res.ok) {
                    setNewCurrCode('');
                    setNewCurrName('');
                    setNewCurrSymbol('');
                    setNewCurrRate('1');
                  }
                }}
                className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة</span>
              </button>
            </div>
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={54}
          title="الترحيل التلقائي للفواتير والسندات إلى قيود اليومية (Auto-Posting)"
          desc="إنشاء قيد مزدوج متوازن تلقائياً لحظة اعتماد كل فاتورة بيع أو شراء"
          checked={storeSettings.autoPostJournalEntries !== false}
          onChange={(v) => updateSetting('autoPostJournalEntries', v)}
          highlighted={highlightedTool === 54}
        />

        <ToolRowToggle
          num={55}
          title="حساب فروقات أسعار الصرف وأرباح العملات تلقائياً"
          desc="رصد فروقات تقييم العملات الأجنبية بين سعر الشراء وسعر السداد"
          checked={storeSettings.autoCalculateFxGains !== false}
          onChange={(v) => updateSetting('autoCalculateFxGains', v)}
          highlighted={highlightedTool === 55}
        />

        <ToolRowField
          num={56}
          title="إدارة شجرة ودليل الحسابات المحاسبي (Chart of Accounts)"
          desc="استعراض وتنظيم الأصول، الالتزامات، الإيرادات، والمصروفات بالكامل"
          highlighted={highlightedTool === 56}
          action={
            <button
              type="button"
              onClick={onOpenChartOfAccounts}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>فتح شجرة الحسابات</span>
            </button>
          }
        />

        <ToolRowToggle
          num={57}
          title="إظهار هامش الربح المباشر أثناء إصدار فاتورة المبيعات"
          desc="عرض صافي الربح التقديري للفاتورة لحظياً قبل حفظها (مفيد للمدير والمحاسب)"
          checked={storeSettings.showLiveItemProfitOnSale !== false}
          onChange={(v) => updateSetting('showLiveItemProfitOnSale', v)}
          highlighted={highlightedTool === 57}
        />

        <ToolRowToggle
          num={58}
          title="التسوية التلقائية لكسور العملات والتقريب المحاسبي"
          desc="معالجة الفوارق الكسرية الطفيفة الناتجة عن تحويل العملات الثلاث"
          checked={Boolean(storeSettings.autoFractionAdjustment)}
          onChange={(v) => updateSetting('autoFractionAdjustment', v)}
          highlighted={highlightedTool === 58}
        />

        <ToolRowToggle
          num={59}
          title="تقييد سندات الصرف والقبض وسقف المصروفات النثرية اليومية"
          desc="منع غير المحاسبين والمدير من حذف السندات، مع تحديد سقف المصروف النثري اليومي للتنبيه"
          checked={Boolean(storeSettings.restrictCashVoucherRoles)}
          onChange={(v) => updateSetting('restrictCashVoucherRoles', v)}
          highlighted={highlightedTool === 59}
        >
          <div className="flex flex-wrap items-center gap-3">
            <label className="font-bold text-slate-600 dark:text-slate-300">
              سقف المصروفات النثرية اليومية (بالريال اليمني):
            </label>
            <input
              type="number"
              min={0}
              step={1000}
              value={storeSettings.pettyCashDailyLimit ?? 0}
              onChange={(e) =>
                updateSetting(
                  'pettyCashDailyLimit',
                  Math.max(0, parseFloat(e.target.value) || 0)
                )
              }
              placeholder="0 = بدون حد"
              className="w-40 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
            />
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={60}
          title="تقارير الخزينة المفصلة بالعملات الثلاث (يمني / سعودي / دولار)"
          desc="عرض أرصدة كل صندوق نقدي مفصولة حسب العملة في شاشات الصناديق والورديات"
          checked={storeSettings.enableTriCurrencyDrawerReports !== false}
          onChange={(v) => updateSetting('enableTriCurrencyDrawerReports', v)}
          highlighted={highlightedTool === 60}
        />

        <ToolRowField
          num={61}
          title="معالج الإقفال السنوي وترحيل الأرباح (Year-End Closing)"
          desc="تقفيل السنة المالية وترحيل الأرصدة الافتتاحية للسنة الجديدة بضغطة واحدة"
          highlighted={highlightedTool === 61}
          action={
            <button
              type="button"
              onClick={onOpenYearEndClosing}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>معالج الإقفال السنوي</span>
            </button>
          }
        />

        <ToolRowField
          num={62}
          title="تنبيه تجاوز الحد الأدنى للسيولة في الخزينة الرئيسية"
          desc="أدخل حد السيولة بالعملة الأساسية (0 لتعطيل التنبيه)"
          highlighted={highlightedTool === 62}
        >
          <input
            type="number"
            min={0}
            value={storeSettings.minCashDrawerAlert ?? 0}
            onChange={(e) => updateSetting('minCashDrawerAlert', Math.max(0, parseFloat(e.target.value) || 0))}
            className="w-44 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
          />
        </ToolRowField>

        <ToolRowField
          num={63}
          title="شاشة تسوية الحسابات والأرصدة بقيد رسمي"
          desc="مراجعة وتسوية فوارق أرصدة العملاء والموردين الناتجة عن الكسور أو الخصومات"
          highlighted={highlightedTool === 63}
          action={
            <button
              type="button"
              onClick={() => openModal('accountReconciliation')}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 text-white font-bold cursor-pointer"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>فتح شاشة التسوية</span>
            </button>
          }
        />

        <ToolRowToggle
          num={64}
          title="تفعيل المسح السريع بالباركود في الفواتير ونقطة البيع"
          desc="ربط قارئ الباركود وكاميرا الجوال لإدخال الأصناف والكميات بسرعة فائقة"
          checked={storeSettings.enableBarcodeScanning !== false}
          onChange={(v) => updateSetting('enableBarcodeScanning', v)}
          highlighted={highlightedTool === 64}
        />

        <ToolRowToggle
          num={65}
          title="أرشفة الحسابات الخاملة والمحذوفة وإمكانية استعادتها"
          desc="الاحتفاظ بسجل الحسابات المحذوفة في أرشيف خاص بدلاً من مسحها النهائي"
          checked={storeSettings.archiveInactiveAccounts !== false}
          onChange={(v) => updateSetting('archiveInactiveAccounts', v)}
          highlighted={highlightedTool === 65}
          badgeText={`${archivedAccounts.length} مؤرشف`}
        >
          <button
            type="button"
            onClick={() => onOpenSettingsModal('archiveRestore')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-bold cursor-pointer"
          >
            <ArchiveRestore className="w-3.5 h-3.5" />
            <span>استعراض أرشيف الحسابات ({archivedAccounts.length})</span>
          </button>
        </ToolRowToggle>
      </div>
    );
  }

  // =========================================================================
  // SECTION 06: الأمان والصلاحيات والنسخ الاحتياطي (Tools 66 - 80)
  // =========================================================================
  if (section === 'security') {
    return (
      <div className="space-y-3.5 text-xs">
        <ToolSectionHeader
          code="06"
          title="إعدادات الأمان والصلاحيات والنسخ الاحتياطي"
          subtitle={`الدور النشط حالياً: ${currentRolePermissions.name}`}
          range="66 – 80"
        />

        {/* Tool 66 */}
        <ToolRowToggle
          num={66}
          title="نظام القفل برمز PIN والدخول الحصري للمدير"
          desc="حماية بيانات المتجر بطلب رمز مرور عند التشغيل، مع تخصيص رمز لكل موظف"
          checked={securitySettings.pinEnabled}
          disabled={!currentRolePermissions.isAdmin}
          onChange={(checked) =>
            updateSecuritySettings({ pinEnabled: checked, autoLockOnStart: checked })
          }
          highlighted={highlightedTool === 66}
        >
          <div className="space-y-3">
            <label className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 cursor-pointer font-bold">
              <input
                type="checkbox"
                checked={Boolean(securitySettings.adminOnlyUnlock)}
                disabled={!currentRolePermissions.isAdmin}
                onChange={(e) => updateSecuritySettings({ adminOnlyUnlock: e.target.checked })}
                className="w-4 h-4 accent-amber-600 rounded"
              />
              <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
              <span>قفل حصري برمز مدير النظام فقط (إخفاء حسابات الموظفين في شاشة القفل)</span>
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {rolePermissions.map((r) => (
                <div key={r.role}>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1">
                    <KeyRound className="w-3 h-3 inline ml-1" />
                    {r.name.split('(')[0].trim()}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    disabled={!currentRolePermissions.isAdmin}
                    value={securitySettings.pins[r.role]}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                      updateSecuritySettings({
                        pins: { ...securitySettings.pins, [r.role]: val },
                      });
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center tracking-widest"
                  />
                </div>
              ))}
            </div>
          </div>
        </ToolRowToggle>

        {/* Tool 67 */}
        <ToolRowField
          num={67}
          title="القفل التلقائي عند الخمول وعدم النشاط"
          desc="قفل الشاشة تلقائياً بعد فترة من عدم تحريك المؤشر أو اللمس (عند تفعيل PIN)"
          highlighted={highlightedTool === 67}
        >
          <select
            value={storeSettings.idleAutoLockMinutes ?? 0}
            onChange={(e) =>
              updateSetting('idleAutoLockMinutes', parseInt(e.target.value) || 0, 'تم تحديث مؤقت القفل التلقائي.')
            }
            className="w-full sm:w-64 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
          >
            <option value={0}>معطل (لا يقفل تلقائياً)</option>
            <option value={3}>بعد 3 دقائق من الخمول</option>
            <option value={5}>بعد 5 دقائق من الخمول</option>
            <option value={15}>بعد 15 دقيقة من الخمول</option>
            <option value={30}>بعد 30 دقيقة من الخمول</option>
          </select>
        </ToolRowField>

        {/* Tool 68 */}
        <ToolRowToggle
          num={68}
          title="فتح القفل ببصمة الإصبع الحيوية (WebAuthn Biometric)"
          desc="استخدام بصمة الهاتف أو قفل الجهاز لتسريع الدخول الآمن"
          checked={securitySettings.biometricEnabled}
          disabled={!currentRolePermissions.isAdmin}
          onChange={(v) => updateSecuritySettings({ biometricEnabled: v })}
          highlighted={highlightedTool === 68}
        >
          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Fingerprint className="w-3.5 h-3.5 text-teal-600" />
            <span>يدعم الأجهزة الحديثة المزودة بمستشعر بصمة أو Face ID.</span>
          </div>
        </ToolRowToggle>

        {/* Tool 69 */}
        <ToolRowField
          num={69}
          title="مصفوفة صلاحيات الموظفين وتبديل الدور النشط (RBAC)"
          desc="تحديد صلاحيات كل وظيفة بدقة مع التبديل الفوري بين أدوار فريق العمل"
          highlighted={highlightedTool === 69}
        >
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {rolePermissions.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => handleRoleSwitchClick(r.role)}
                  className={`p-2 rounded-xl border text-right font-bold cursor-pointer ${
                    securitySettings.activeRole === r.role
                      ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300'
                      : 'border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {r.name.split('(')[0].trim()}
                </button>
              ))}
            </div>
            {pendingRoleTarget === 'admin' && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 flex flex-wrap items-center gap-2">
                <span className="font-bold text-amber-800 dark:text-amber-200">أدخل PIN المدير:</span>
                <input
                  type="password"
                  value={adminElevatePin}
                  onChange={(e) => setAdminElevatePin(e.target.value)}
                  className="px-2.5 py-1 rounded-lg border border-amber-300 bg-white dark:bg-slate-900 font-mono w-28"
                />
                <button
                  type="button"
                  onClick={handleConfirmAdminElevate}
                  className="px-3 py-1 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
                >
                  تأكيد
                </button>
              </div>
            )}
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-2.5">الدور</th>
                    <th className="p-2.5 text-center">مبيعات</th>
                    <th className="p-2.5 text-center">أسعار</th>
                    <th className="p-2.5 text-center">تقارير</th>
                    <th className="p-2.5 text-center">مستودع</th>
                    <th className="p-2.5 text-center">نسخ احتياطي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rolePermissions.map((r) => (
                    <tr key={r.id}>
                      <td className="p-2.5 font-bold flex items-center gap-1.5">
                        <Users className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                        <span>{r.name}</span>
                      </td>
                      {(
                        [
                          'canCreateSales',
                          'canEditPrices',
                          'canViewReports',
                          'canManageWarehouse',
                          'canExportBackup',
                        ] as const
                      ).map((field) => (
                        <td key={field} className="p-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={r[field]}
                            onChange={() => handleToggleRolePermission(r.id, field, r[field])}
                            className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </ToolRowField>

        {/* Tool 70 */}
        <ToolRowToggle
          num={70}
          title="النسخ الاحتياطي التلقائي كل 24 ساعة والنسخ السريع للهاتف (#41)"
          desc={`آخر نسخة مسجلة: ${storeSettings.lastBackupDate || 'اليوم'} · مجدول تلقائياً كل 24 ساعة`}
          checked={storeSettings.autoBackupEvery24h !== false}
          onChange={(v) => {
            updateSetting('autoBackupDaily', v);
            updateSetting('autoBackupEvery24h', v, v ? 'تم تفعيل النسخ الاحتياطي التلقائي كل 24 ساعة.' : 'تم إيقاف النسخ التلقائي كل 24 ساعة.');
          }}
          highlighted={highlightedTool === 70}
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleQuickBackupToPhone}
              disabled={isQuickBackingUp}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer disabled:opacity-60"
            >
              <Smartphone className="w-4 h-4" />
              <span>{isQuickBackingUp ? 'جاري النسخ...' : 'نسخ احتياطي سريع للهاتف (.json)'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadJsonBackup}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>تنزيل ملف النسخة</span>
            </button>
            <a
              href={`https://wa.me/?text=${backupSummaryMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold"
            >
              <Send className="w-3.5 h-3.5" />
              <span>إرسال ملخص واتساب</span>
            </a>
            <a
              href={`mailto:?subject=${encodeURIComponent(`نسخة احتياطية تاجر سوفت - ${storeSettings.storeName}`)}&body=${backupSummaryMsg}`}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>إرسال بريد</span>
            </a>
          </div>
        </ToolRowToggle>

        {/* Tool 71 */}
        <ToolRowField
          num={71}
          title="إعداد المزامنة السحابية وبوت التلجرام للنسخ الخارجي"
          desc="اختر مزود التخزين السحابي المفضل لنسخ بيانات المتجر بأمان"
          highlighted={highlightedTool === 71}
          action={
            firebaseUser && (
              <button
                type="button"
                onClick={() => triggerSync()}
                disabled={isSyncing}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>مزامنة الآن</span>
              </button>
            )
          }
        >
          <div className="space-y-2.5">
            <select
              value={storeSettings.cloudBackupProvider || 'google_drive'}
              onChange={(e) =>
                updateSetting('cloudBackupProvider', e.target.value as 'none' | 'google_drive' | 'telegram')
              }
              className="w-full sm:w-72 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
            >
              <option value="google_drive">سحابة جوجل و Firebase المدمجة</option>
              <option value="telegram">إشعارات ونسخ عبر بوت تيليجرام (Telegram Bot)</option>
              <option value="none">تخزين محلي على الجهاز فقط</option>
            </select>
            {storeSettings.cloudBackupProvider === 'telegram' && (
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={storeSettings.telegramBotToken || ''}
                    onChange={(e) => updateSetting('telegramBotToken', e.target.value)}
                    placeholder="Bot Token (مثال: 123456:ABC-DEF...)"
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <input
                    type="text"
                    value={storeSettings.telegramChatId || ''}
                    onChange={(e) => updateSetting('telegramChatId', e.target.value)}
                    placeholder="معرف القناة أو الحساب (Chat ID)"
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <button
                  type="button"
                  disabled={isSendingTelegram}
                  onClick={async () => {
                    setIsSendingTelegram(true);
                    const res = await sendBackupToTelegram();
                    setIsSendingTelegram(false);
                    onNotify(res.message);
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSendingTelegram ? 'جارِ الإرسال لتيليجرام...' : 'إرسال النسخة إلى تيليجرام الآن (#42)'}</span>
                </button>
              </div>
            )}
          </div>
        </ToolRowField>

        {/* Tool 72 */}
        <ToolRowField
          num={72}
          title="نقاط الاستعادة التلقائية وطوارئ التراجع الفوري (#50)"
          desc="إنشاء لقطة فورية في المتصفح أو التراجع الفوري لأحدث نسخة طوارئ محفوظة"
          highlighted={highlightedTool === 72}
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              {autoSnapshots.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    if (!currentRolePermissions.isAdmin) {
                      onNotify('استعادة الطوارئ متاحة لمدير النظام فقط.');
                      return;
                    }
                    restoreLocalSnapshot(autoSnapshots[0].payload);
                    onNotify('تمت استعادة الطوارئ الفورية من أحدث نقطة محفوظة!');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                >
                  استعادة الطوارئ الفورية
                </button>
              )}
              <button
                type="button"
                onClick={async () => {
                  const ok = await createLocalSnapshot();
                  onNotify(ok ? 'تم حفظ لقطة استعادة جديدة!' : 'تعذر حفظ اللقطة.');
                }}
                className="px-3 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-700 dark:text-teal-300 font-bold cursor-pointer"
              >
                + لقطة فورية
              </button>
            </div>
          }
        >
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {autoSnapshots.length === 0 ? (
              <div className="text-[11px] text-slate-400">يتم حفظ لقطة تلقائية عند تشغيل التطبيق.</div>
            ) : (
              autoSnapshots.map((snap) => (
                <div
                  key={snap.id}
                  className="flex items-center justify-between p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                >
                  <div>
                    <div className="font-mono font-bold">{new Date(snap.savedAt).toLocaleString('ar-YE')}</div>
                    <div className="text-[10px] text-slate-500 tabular-nums">
                      {snap.invoicesCount} فاتورة · {snap.productsCount} صنف · {snap.vouchersCount} سند
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (!currentRolePermissions.isAdmin) {
                        onNotify('استعادة اللقطة متاحة لمدير النظام فقط.');
                        return;
                      }
                      restoreLocalSnapshot(snap.payload);
                      onNotify('تمت استعادة اللقطة بنجاح!');
                    }}
                    className="px-3 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                  >
                    استعادة
                  </button>
                </div>
              ))
            )}
          </div>
        </ToolRowField>

        {/* Tool 73 */}
        <ToolRowField
          num={73}
          title="استعادة من ملف JSON وتهيئة البداية النظيفة (Clean Slate / Demo)"
          desc="استيراد نسخة احتياطية كاملة، تحميل بيانات تجريبية، أو تصفير قاعدة البيانات"
          highlighted={highlightedTool === 73}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 text-white font-bold cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>استعادة من ملف .json</span>
              <input type="file" accept=".json,application/json" onChange={(e) => void handleImportJsonFile(e)} className="sr-only" />
            </label>
            <button
              type="button"
              onClick={() => {
                loadDemoData();
                setConfirmResetStep(false);
                onNotify('تم تحميل البيانات التجريبية للمعاينة بنجاح!');
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>تحميل بيانات تجريبية</span>
            </button>
            {confirmResetStep ? (
              <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-3 py-1.5 rounded-xl">
                <span className="font-bold text-rose-700 dark:text-rose-300">تأكيد المسح؟</span>
                <button
                  type="button"
                  onClick={() => {
                    resetToDefaults();
                    setConfirmResetStep(false);
                    onNotify('تم تصفير الجداول والعودة لبداية نظيفة (Clean Slate).');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                >
                  نعم، صفّر
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetStep(false)}
                  className="px-2 py-1 rounded-lg bg-white dark:bg-slate-800 font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetStep(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>تصفير نظيف (Clean Slate)</span>
              </button>
            )}
          </div>
          {pendingJsonRestore && (
            <div className="mt-3 p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-amber-900 dark:text-amber-200">
                تأكيد استعادة الملف ({pendingJsonRestore.fileName})؟ سيتم استبدال البيانات الحالية.
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleConfirmPendingJsonRestore}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                >
                  نعم، تأكيد الاستعادة
                </button>
                <button
                  type="button"
                  onClick={() => setPendingJsonRestore(null)}
                  className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </ToolRowField>

        <ToolRowToggle
          num={74}
          title="تشفير ملفات النسخ الاحتياطي المحلي (Protected Backup Package)"
          desc="ترميز محتوى ملف .json بتشفير Stream XOR عند التصدير مع دعم كلمة مرور مخصصة"
          checked={Boolean(storeSettings.encryptLocalBackup)}
          onChange={(v) => updateSetting('encryptLocalBackup', v, v ? 'تم تفعيل التشفير المحلي للنسخ.' : 'تم إيقاف تشفير النسخ.')}
          highlighted={highlightedTool === 74}
        >
          <div className="flex flex-wrap items-center gap-2">
            <label className="font-bold text-slate-600 dark:text-slate-300">
              كلمة مرور التشفير (اختياري):
            </label>
            <input
              type="password"
              value={storeSettings.backupEncryptionPassphrase || ''}
              onChange={(e) => updateSetting('backupEncryptionPassphrase', e.target.value)}
              placeholder="مفتاح التشفير الافتراضي مفعّل"
              className="w-60 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={75}
          title="تحديد ساعات العمل المسموحة وقفل التطبيق تلقائياً خارج الدوام (#42)"
          desc="حظر دخول الموظفين خارج ساعات العمل الرسمية مع السماح للمدير فقط"
          checked={Boolean(storeSettings.workingHoursLockEnabled)}
          onChange={(v) => updateSetting('workingHoursLockEnabled', v, v ? 'تم تفعيل قفل ساعات العمل الرسمية.' : 'تم إيقاف قفل ساعات العمل.')}
          highlighted={highlightedTool === 75}
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-3">
              <label className="font-bold text-slate-600 dark:text-slate-300">من الساعة:</label>
              <input
                type="time"
                value={storeSettings.workingHoursStart || '07:00'}
                onChange={(e) => updateSetting('workingHoursStart', e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
              <label className="font-bold text-slate-600 dark:text-slate-300">إلى الساعة:</label>
              <input
                type="time"
                value={storeSettings.workingHoursEnd || '23:00'}
                onChange={(e) => updateSetting('workingHoursEnd', e.target.value)}
                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <label className="flex items-center gap-2 text-[11px] font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(storeSettings.autoLogoutOnExit)}
                onChange={(e) => updateSetting('autoLogoutOnExit', e.target.checked)}
                className="w-4 h-4 accent-teal-600 rounded"
              />
              <span>القفل التلقائي أيضاً عند تصغير أو مغادرة نافذة المتصفح</span>
            </label>
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={76}
          title="حماية شبكة المحل (WiFi Restriction) وإخفاء الأرقام أمام الزبائن (#46 / #48)"
          desc="حصر دخول الموظفين على بادئة شبكة IP المحل وتفعيل زر التمويه السريع للأرقام المالية"
          checked={Boolean(storeSettings.wifiRestrictionEnabled)}
          onChange={(v) => updateSetting('wifiRestrictionEnabled', v, v ? 'تم تفعيل تقييد شبكة المحل.' : 'تم إلغاء تقييد الشبكة.')}
          highlighted={highlightedTool === 76}
        >
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <label className="font-bold text-slate-600 dark:text-slate-300">بادئة IP الشبكة المعتمدة:</label>
              <input
                type="text"
                value={storeSettings.allowedWifiIpPrefix || ''}
                onChange={(e) => updateSetting('allowedWifiIpPrefix', e.target.value)}
                placeholder="مثال: 192.168.1."
                className="w-48 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.privacyMaskMode)}
                  onChange={togglePrivacyMask}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
                <span>وضع التمويه الفوري للأرقام (•••••)</span>
              </label>
              <label className="flex items-center gap-2 text-[11px] font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.preventScreenshotsMode)}
                  onChange={(e) => updateSetting('preventScreenshotsMode', e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>تعتيم الشاشة عند مغادرة التركيز</span>
              </label>
            </div>
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={77}
          title="رصد محاولات إدخال رمز PIN الخاطئة وتنبيه المدير"
          desc="تسجيل كل محاولة دخول فاشلة فوراً في سجل المراقبة السري"
          checked={storeSettings.alertOnFailedPin !== false}
          onChange={(v) => updateSetting('alertOnFailedPin', v)}
          highlighted={highlightedTool === 77}
        />

        <ToolRowField
          num={78}
          title="تصدير تقرير الأمان والمراجعة السري الكامل"
          desc="ملف شامل يضم سجل النشاطات، مصفوفة الصلاحيات، ونتائج فحص الجداول"
          highlighted={highlightedTool === 78}
          action={
            <button
              type="button"
              onClick={() => {
                const res = exportConfidentialSecurityReport({
                  storeName: storeSettings.storeName || 'تاجر سوفت',
                  auditLogs,
                  rolePermissions,
                  isHealthy: fkReport.isHealthy,
                  totalRecords: fkReport.totalRecords,
                });
                onNotify(res.message);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير التقرير السري</span>
            </button>
          }
        />

        <ToolRowToggle
          num={79}
          title="تفعيل سجل النشاطات والمراقبة السري (Audit Trail)"
          desc={`يتعقب التعديلات والحذف والبيع بأقل من التكلفة (${auditLogs.length} سجل مرصود)`}
          checked={storeSettings.enableAuditTrail !== false}
          onChange={(v) => updateSetting('enableAuditTrail', v)}
          highlighted={highlightedTool === 79}
        >
          <button
            type="button"
            onClick={() => setActiveTab('audit_log')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>فتح شاشة سجل النشاطات ({auditLogs.length})</span>
          </button>
        </ToolRowToggle>

        <ToolRowToggle
          num={80}
          title="وضع الصيانة المؤقت لقفل الواجهات أثناء الجرد السنوي"
          desc="يظهر شريط تنبيه أعلى التطبيق لإبلاغ فريق العمل بوجود أعمال جرد وصيانة"
          checked={Boolean(storeSettings.maintenanceMode)}
          onChange={(v) => updateSetting('maintenanceMode', v, v ? 'تم تفعيل وضع الصيانة.' : 'تم إنهاء وضع الصيانة.')}
          highlighted={highlightedTool === 80}
        />
      </div>
    );
  }

  // =========================================================================
  // SECTION 07: الإشعارات والرسائل الذكية (Tools 81 - 90)
  // =========================================================================
  if (section === 'notifications') {
    return (
      <div className="space-y-3.5 text-xs">
        <ToolSectionHeader
          code="07"
          title="إعدادات الإشعارات والرسائل الذكية"
          subtitle="ضبط إشعارات واتساب الآلية، الديون المتأخرة، نغمات الصوت، والتقارير البريدية"
          range="81 – 90"
        />

        <ToolRowToggle
          num={81}
          title="إرسال رسالة واتساب تلقائية عند حفظ سند قبض أو صرف"
          desc="عرض خيار إرسال إيصال السند الفوري لرقم العميل أو المورد عبر واتساب"
          checked={Boolean(storeSettings.whatsappVoucherAutoSend)}
          onChange={(v) => updateSetting('whatsappVoucherAutoSend', v)}
          highlighted={highlightedTool === 81}
        />

        <ToolRowField
          num={82}
          title="جدولة كشوفات الحساب الدورية للعملاء"
          desc="تحديد وتيرة التذكير بإرسال كشوفات الذمم والمطابقة للعملاء"
          highlighted={highlightedTool === 82}
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'off' as const, label: 'يدوي (بدون جدولة)' },
              { id: 'weekly' as const, label: 'تذكير أسبوعي' },
              { id: 'monthly' as const, label: 'تذكير شهري' },
            ].map((freq) => (
              <button
                key={freq.id}
                type="button"
                onClick={() => updateSetting('scheduledStatementFreq', freq.id, `تم ضبط الجدولة: ${freq.label}`)}
                className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                  (storeSettings.scheduledStatementFreq || 'off') === freq.id
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {freq.label}
              </button>
            ))}
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={83}
          title="تنبيهات استحقاق الديون والذمم المتأخرة"
          desc="تمييز الفواتير الآجلة التي تجاوزت مدة الاستحقاق المتفق عليها مع العميل"
          checked={storeSettings.enableOverdueDebtAlerts !== false}
          onChange={(v) => updateSetting('enableOverdueDebtAlerts', v)}
          highlighted={highlightedTool === 83}
        >
          <div className="flex items-center gap-3">
            <label className="font-bold text-slate-600 dark:text-slate-300">التنبيه بعد مرور (يوم):</label>
            <input
              type="number"
              min={1}
              max={365}
              value={storeSettings.overdueDebtAlertDays ?? 30}
              onChange={(e) => updateSetting('overdueDebtAlertDays', Math.max(1, parseInt(e.target.value) || 30))}
              className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center tabular-nums"
            />
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={84}
          title="إشعار فوري عند اعتماد توريدات ومشتريات جديدة"
          desc="تسجيل تنبيه في مركز الإشعارات لحظة دخول بضاعة جديدة للمخازن"
          checked={storeSettings.notifyOnPurchaseArrival !== false}
          onChange={(v) => updateSetting('notifyOnPurchaseArrival', v)}
          highlighted={highlightedTool === 84}
        />

        <ToolRowField
          num={85}
          title="قالب رسالة الترحيب بالعملاء الجدد عبر واتساب"
          desc="يُستخدم في بطاقة العملاء للترحيب بالعميل فور تسجيل حسابه لأول مرة"
          highlighted={highlightedTool === 85}
        >
          <textarea
            rows={2}
            value={storeSettings.newCustomerWelcomeMsg || ''}
            onChange={(e) => updateSetting('newCustomerWelcomeMsg', e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
        </ToolRowField>

        <ToolRowToggle
          num={86}
          title="تشغيل صوت التأكيد عند مسح الباركود (Beep Audio)"
          desc="إصدار نغمة تأكيد صوتية واضحة عند مسح الأصناف وإضافتها للفاتورة"
          checked={storeSettings.enableBarcodeSound}
          onChange={(v) => {
            updateSetting('enableBarcodeSound', v);
            if (v) playSystemTone(storeSettings.alertSoundTone || 'chime');
          }}
          highlighted={highlightedTool === 86}
        />

        <ToolRowField
          num={87}
          title="اختيار نغمة التنبيهات الصوتية وتجربتها"
          desc="نغمة الإشعارات والعمليات الناجحة داخل النظام"
          highlighted={highlightedTool === 87}
          action={
            <button
              type="button"
              onClick={() => playSystemTone(storeSettings.alertSoundTone || 'chime')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>تجربة النغمة</span>
            </button>
          }
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'chime' as const, label: 'رنة احترافية (Chime)' },
              { id: 'beep' as const, label: 'نغمة كاشير (Beep)' },
              { id: 'soft' as const, label: 'نغمة هادئة (Soft)' },
              { id: 'silent' as const, label: 'صامت (كتم)' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  updateSetting('alertSoundTone', t.id);
                  playSystemTone(t.id);
                }}
                className={`py-2 px-2.5 rounded-xl border font-bold cursor-pointer ${
                  (storeSettings.alertSoundTone || 'chime') === t.id
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={88}
          title="تنبيه الصباح عند انخفاض السيولة النقدية في الخزينة"
          desc="عرض تنبيه مالي مبكر إذا كان الرصيد الافتتاحي أقل من الحد الأدنى المعتمد"
          checked={Boolean(storeSettings.morningLowCashAlert)}
          onChange={(v) => updateSetting('morningLowCashAlert', v)}
          highlighted={highlightedTool === 88}
        />

        <ToolRowToggle
          num={89}
          title="ملخص المبيعات والأرباح اليومي عبر البريد الإلكتروني"
          desc="تحديد بريد المدير لتجهيز ملخص الحركة اليومي وإرساله بضغطة زر"
          checked={Boolean(storeSettings.enableDailyEmailReport)}
          onChange={(v) => updateSetting('enableDailyEmailReport', v)}
          highlighted={highlightedTool === 89}
        >
          <div className="flex flex-wrap gap-2 items-center">
            <input
              type="email"
              value={storeSettings.dailySalesEmailDigest || ''}
              onChange={(e) => updateSetting('dailySalesEmailDigest', e.target.value)}
              placeholder="manager@store.com"
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
            />
            <a
              href={`mailto:${encodeURIComponent(storeSettings.dailySalesEmailDigest || '')}?subject=${encodeURIComponent(`ملخص مبيعات اليوم - ${storeSettings.storeName}`)}&body=${encodeURIComponent(`إجمالي الفواتير: ${invoices.length}\nإجمالي الأصناف: ${products.length}\nإجمالي السندات: ${vouchers.length}`)}`}
              className="px-3 py-1.5 rounded-lg bg-sky-600 text-white font-bold"
            >
              إرسال ملخص تجريبي الآن
            </a>
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={90}
          title="تفعيل الإشعارات السريعة المنبثقة (Toast Popups)"
          desc="إظهار بطاقات التأكيد العائمة أسفل الشاشة بعد حفظ وتعديل البيانات"
          checked={storeSettings.enableToastPopups !== false}
          onChange={(v) => updateSetting('enableToastPopups', v)}
          highlighted={highlightedTool === 90}
        />

        <ToolRowToggle
          num={101}
          title="إشعارات الخلفية للنظام عند إضافة الأسناد بأيقونة تاجر سوفت الأصلية"
          desc="إظهار إشعار نظام على شاشة الجوال أو الكمبيوتر في الخلفية فور إضافة أي سند قبض أو صرف أو قيد يومي أو تحويل"
          checked={storeSettings.enableBackgroundVoucherNotifications !== false}
          onChange={(v) => updateSetting('enableBackgroundVoucherNotifications', v)}
          highlighted={highlightedTool === 101}
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2.5">
              <img
                src="/icon-192.png"
                alt="أيقونة تاجر سوفت الأصلية"
                className="w-9 h-9 rounded-xl object-cover border border-emerald-700/30 shadow-xs"
              />
              <div>
                <div className="font-bold text-slate-800 dark:text-slate-100">
                  حالة إذن إشعارات الخلفية:{' '}
                  <span
                    className={
                      notificationPermission === 'granted'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : notificationPermission === 'denied'
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }
                  >
                    {notificationPermission === 'granted'
                      ? 'مفعّل ويعمل في الخلفية'
                      : notificationPermission === 'denied'
                      ? 'محظور من إعدادات المتصفح'
                      : notificationPermission === 'unsupported'
                      ? 'غير مدعوم في هذا المتصفح'
                      : 'بانتظار التفعيل'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  يظهر الإشعار خارج المتصفح/التطبيق بأيقونة تاجر سوفت الأصلية حتى عند تصغير التطبيق أو عمل مستخدم آخر.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {notificationPermission !== 'granted' && notificationPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await enableVoucherBackgroundNotifications();
                    onNotify(res.message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#0E5A44] hover:bg-emerald-800 text-white font-bold cursor-pointer"
                >
                  تفعيل إشعارات الخلفية
                </button>
              )}
              {notificationPermission === 'granted' && (
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await sendTestVoucherNotification();
                    onNotify(
                      ok
                        ? 'تم إرسال إشعار الخلفية التجريبي بأيقونة تاجر سوفت الأصلية!'
                        : 'تعذر إرسال الإشعار — تحقق من إعدادات النظام.'
                    );
                  }}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  تجربة إشعار الخلفية الآن
                </button>
              )}
            </div>
          </div>
        </ToolRowToggle>
      </div>
    );
  }

  // =========================================================================
  // SECTION 08: الصيانة الشاملة والذكاء الميداني (Tools 91 - 100)
  // =========================================================================
  return (
    <div className="space-y-3.5 text-xs">
      <ToolSectionHeader
        code="08"
        title="أدوات الصيانة الشاملة والذكاء الميداني"
        subtitle="فحص الجداول، قياس التخزين، الاستيراد والتصدير Excel/CSV، الأداء، وضبط المصنع"
        range="91 – 100"
      />

      {/* Tool 91 */}
      <ToolRowField
        num={91}
        title="فحص وإصلاح سلامة الروابط العلائقية (Foreign Keys Repair)"
        desc={`${fkReport.engineLabel} — فحص ${fkReport.totalRelationsChecked} رابط عبر ${fkReport.totalRecords} سجل (${fkReport.isHealthy ? 'سليمة 100%' : `${fkReport.brokenLinks.length} ملاحظات`})`}
        highlighted={highlightedTool === 91}
        action={
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => {
                const r = runIntegrityCheck();
                onNotify(r.isHealthy ? 'جميع الجداول سليمة 100%!' : `رصد ${r.brokenLinks.length} ملاحظات.`);
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
            >
              فحص فقط
            </button>
            <button
              type="button"
              onClick={() => {
                const res = repairDatabaseIntegrity();
                onNotify(res.message);
              }}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
            >
              <Wrench className="w-3.5 h-3.5" />
              <span>فحص وإصلاح</span>
            </button>
          </div>
        }
      />

      {/* Tool 92 */}
      <ToolRowField
        num={92}
        title="قياس حجم قاعدة البيانات ومساحة التخزين المحلية"
        desc="حساب فوري لحجم البيانات المحفوظة على المتصفح وعدد المفاتيح النشطة"
        highlighted={highlightedTool === 92}
        action={
          <button
            type="button"
            onClick={() => {
              const m = measureDatabaseFootprint();
              setFootprintStats(m);
              onNotify(`الحجم الحالي: ${m.totalKb} KB عبر ${m.keysCount} مفتاح.`);
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
          >
            <HardDrive className="w-3.5 h-3.5 text-teal-600" />
            <span>إعادة القياس</span>
          </button>
        }
      >
        <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 font-mono tabular-nums text-center">
          <div>
            <div className="text-[10px] text-slate-500">المساحة المستخدمة</div>
            <div className="font-black text-sm text-teal-600">{footprintStats.totalKb} KB</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">مفاتيح التخزين</div>
            <div className="font-black text-sm text-slate-900 dark:text-white">{footprintStats.keysCount}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500">الجداول النشطة</div>
            <div className="font-black text-sm text-slate-900 dark:text-white">
              {warehouses.length + products.length + accounts.length + invoices.length}
            </div>
          </div>
        </div>
      </ToolRowField>

      {/* Tool 93 */}
      <ToolRowField
        num={93}
        title="إعادة احتساب وتطابق أرصدة المخازن والحسابات"
        desc="تحديث عدد الأصناف وإجمالي القيمة المالية لكل مستودع ومراجعة الأرصدة الحالية"
        highlighted={highlightedTool === 93}
        action={
          <button
            type="button"
            onClick={() => {
              const res = recalculateAllBalances();
              onNotify(res.message);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>مطابقة الآن</span>
          </button>
        }
      />

      {/* Tool 94 */}
      <ToolRowToggle
        num={94}
        title="التحسين والتنظيف الأسبوعي الآلي لقاعدة البيانات (#44 / #45)"
        desc={`آخر صيانة أسبوعية مجدولة: ${storeSettings.lastWeeklyVacuumAt ? new Date(storeSettings.lastWeeklyVacuumAt).toLocaleDateString('ar-YE') : 'مفعّلة'}`}
        checked={storeSettings.weeklyVacuumEnabled !== false}
        onChange={(v) => updateSetting('weeklyVacuumEnabled', v, v ? 'تم تفعيل التنظيف الأسبوعي التلقائي.' : 'تم إيقاف التنظيف الأسبوعي التلقائي.')}
        highlighted={highlightedTool === 94}
      >
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            disabled={isRunningMaintenance}
            onClick={async () => {
              setIsRunningMaintenance(true);
              const res = await runFullDatabaseMaintenance();
              setIsRunningMaintenance(false);
              setFootprintStats(measureDatabaseFootprint());
              onNotify(res.message);
            }}
            className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer disabled:opacity-60"
          >
            {isRunningMaintenance ? 'جارِ الصيانة...' : 'صيانة وضغط شامل الآن'}
          </button>
          <button
            type="button"
            onClick={async () => {
              const res = await compressDatabaseSnapshots();
              setFootprintStats(measureDatabaseFootprint());
              onNotify(res.message);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-bold cursor-pointer"
          >
            تنظيف الكاش فقط
          </button>
        </div>
      </ToolRowToggle>

      {/* Tool 95 */}
      <ToolRowField
        num={95}
        title="تصدير جميع بيانات النظام بصيغة Excel / CSV"
        desc="إنشاء جدول شامل يتضمن المخازن، الأصناف، العملاء، الفواتير، السندات، والخزائن"
        highlighted={highlightedTool === 95}
        action={
          <button
            type="button"
            onClick={() => {
              const res = exportAllSystemToExcelCsv({
                storeName: storeSettings.storeName || 'تاجر سوفت',
                warehouses,
                products,
                accounts,
                invoices,
                vouchers,
                cashDrawers,
              });
              addAuditLog({
                actionType: 'system_maintenance',
                entityType: 'system',
                entityRef: 'Excel CSV Export',
                description: 'تصدير جميع جداول النظام بصيغة Excel/CSV',
                severity: 'normal',
              });
              onNotify(res.message);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>تصدير Excel/CSV</span>
          </button>
        }
      />

      {/* Tool 96 */}
      <ToolRowField
        num={96}
        title="الاستيراد الجماعي للأصناف والعملاء من CSV / Excel"
        desc="تأسيس مئات الأصناف أو حسابات العملاء والموردين دفعة واحدة بدلاً من الإدخال الفردي"
        highlighted={highlightedTool === 96}
        action={
          <button
            type="button"
            onClick={() => onOpenSettingsModal('bulkImport')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>فتح مستورد CSV</span>
          </button>
        }
      />

      {/* Tool 97 */}
      <ToolRowField
        num={97}
        title="اختبار سرعة الاستجابة ومعايرة أداء النظام"
        desc="تشغيل اختبار فعلي لسرعة القراءة والكتابة ومعالجة الحسابات المالية بالملي ثانية"
        highlighted={highlightedTool === 97}
        action={
          <button
            type="button"
            onClick={() => {
              const res = runSystemBenchmark(fkReport.totalRecords);
              setBenchmarkResult(res);
              onNotify(`سرعة الاستجابة: ${res.rating}`);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-sky-600 text-white font-bold cursor-pointer"
          >
            <Gauge className="w-3.5 h-3.5" />
            <span>بدء المعايرة</span>
          </button>
        }
      >
        {benchmarkResult && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800 font-mono tabular-nums text-center">
            <div>
              <div className="text-[10px] text-slate-500">كتابة التخزين</div>
              <div className="font-bold text-slate-900 dark:text-white">{benchmarkResult.storageWriteMs} ms</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">قراءة التخزين</div>
              <div className="font-bold text-slate-900 dark:text-white">{benchmarkResult.storageReadMs} ms</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500">معالجة 5,000 عملية</div>
              <div className="font-bold text-slate-900 dark:text-white">{benchmarkResult.calcLatencyMs} ms</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 font-sans">التقييم العام</div>
              <div className="font-bold font-sans text-emerald-600">{benchmarkResult.rating}</div>
            </div>
          </div>
        )}
      </ToolRowField>

      {/* Tool 98 */}
      <ToolRowField
        num={98}
        title="الدليل الإرشادي واختصارات التشغيل السريع"
        desc="شرح خطوات البداية النظيفة، طباعة الفواتير، حفظ صور PNG، واستعادة الرموز"
        highlighted={highlightedTool === 98}
        action={
          <button
            type="button"
            onClick={() => onOpenSettingsModal('guide')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-sky-600" />
            <span>فتح الدليل التفاعلي</span>
          </button>
        }
      />

      {/* Tool 99 */}
      <ToolRowField
        num={99}
        title="سجل تشخيص الأخطاء وإعداد تقرير للمطور (#49)"
        desc={`رصد وتوثيق أخطاء المتصفح والنظام آلياً (${errorLogs.length} سجل مرصود)`}
        highlighted={highlightedTool === 99}
        action={
          <button
            type="button"
            onClick={() => onOpenSettingsModal('errorLogs')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold cursor-pointer"
          >
            <Bug className="w-3.5 h-3.5" />
            <span>عرض السجل ({errorLogs.length})</span>
          </button>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={devBugNote}
            onChange={(e) => setDevBugNote(e.target.value)}
            placeholder="وصف مختصر للمشكلة إن وجدت (اختياري)..."
            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
          />
          <button
            type="button"
            onClick={() => {
              const report = buildDeveloperBugReport({
                storeName: storeSettings.storeName || 'تاجر سوفت',
                counts: {
                  products: products.length,
                  invoices: invoices.length,
                  vouchers: vouchers.length,
                  accounts: accounts.length,
                  journals: journalEntries.length,
                  snapshots: autoSnapshots.length,
                },
                footprintKb: footprintStats.totalKb,
                recentErrors: errorLogs,
                userNote: devBugNote,
              });
              const blob = new Blob([report], { type: 'application/json' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `tajer-bug-report-${new Date().toISOString().split('T')[0]}.json`;
              a.click();
              URL.revokeObjectURL(url);
              onNotify('تم تصدير سجل الأخطاء الفني بصيغة JSON بنجاح! (#47)');
            }}
            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تنزيل ملف JSON (#47)</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              const report = buildDeveloperBugReport({
                storeName: storeSettings.storeName || 'تاجر سوفت',
                counts: {
                  products: products.length,
                  invoices: invoices.length,
                  vouchers: vouchers.length,
                  accounts: accounts.length,
                  journals: journalEntries.length,
                  snapshots: autoSnapshots.length,
                },
                footprintKb: footprintStats.totalKb,
                recentErrors: errorLogs,
                userNote: devBugNote,
              });
              try {
                await navigator.clipboard.writeText(report);
                onNotify('تم نسخ تقرير تشخيص الأخطاء إلى الحافظة!');
              } catch {
                onNotify('تعذر النسخ التلقائي — استخدم زر تنزيل JSON المجاور.');
              }
            }}
            className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-indigo-600 text-white font-bold cursor-pointer"
          >
            نسخ للحافظة
          </button>
        </div>
      </ToolRowField>

      {/* Tool 100 */}
      <ToolRowField
        num={100}
        title="إعادة التهيئة الموجهة أو ضبط المصنع الشامل (#50)"
        desc="يمكنك تصفير الحركات والذمم فقط مع الإبقاء على الأصناف والحسابات، أو تنفيذ مسح المصنع الشامل"
        highlighted={highlightedTool === 100}
        action={
          factoryStep === 0 ? (
            <button
              type="button"
              onClick={() => setFactoryStep(1)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>ضبط المصنع الشامل</span>
            </button>
          ) : null
        }
      >
        <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2.5 mb-2">
          <div className="font-bold text-amber-900 dark:text-amber-200">
            إعادة التهيئة الموجهة (مسح الفواتير والقيود مع الاحتفاظ بالدليل) (#50):
          </div>
          <div className="flex flex-wrap gap-4">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={selResetKeepProducts}
                onChange={(e) => setSelResetKeepProducts(e.target.checked)}
                className="w-4 h-4 accent-amber-600 rounded"
              />
              <span>الاحتفاظ بدليل الأصناف والمخازن</span>
            </label>
            {selResetKeepProducts && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={selResetZeroQty}
                  onChange={(e) => setSelResetZeroQty(e.target.checked)}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
                <span>تصفير كميات الأصناف للبدء بجرد جديد</span>
              </label>
            )}
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={selResetKeepAccounts}
                onChange={(e) => setSelResetKeepAccounts(e.target.checked)}
                className="w-4 h-4 accent-amber-600 rounded"
              />
              <span>الاحتفاظ بأسماء العملاء والموردين (تصفير الأرصدة)</span>
            </label>
          </div>
          {selResetConfirm ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="font-bold text-rose-700 dark:text-rose-300">
                تأكيد مسح الفواتير والسندات والقيود الحالية؟
              </span>
              <button
                type="button"
                onClick={() => {
                  selectiveFactoryReset({
                    keepProducts: selResetKeepProducts,
                    zeroProductQuantities: selResetZeroQty,
                    keepAccounts: selResetKeepAccounts,
                  });
                  setSelResetConfirm(false);
                  onNotify('تمت إعادة التهيئة الموجهة بنجاح مع الحفاظ على هيكل المتجر!');
                }}
                className="px-3 py-1 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
              >
                تأكيد التنفيذ الآن
              </button>
              <button
                type="button"
                onClick={() => setSelResetConfirm(false)}
                className="px-3 py-1 rounded-lg bg-white dark:bg-slate-800 font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setSelResetConfirm(true)}
              className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
            >
              تصفير مالي وحركات موجه (بدون فقدان الدليل)
            </button>
          )}
        </div>

        {factoryStep === 1 && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-rose-800 dark:text-rose-200">
              تحذير الخطوة 1/2: سيتم مسح جميع الفواتير والأصناف والحسابات والإعدادات. هل تود المتابعة؟
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setFactoryStep(2)}
                className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
              >
                متابعة للتأكيد النهائي
              </button>
              <button
                type="button"
                onClick={() => setFactoryStep(0)}
                className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}
        {factoryStep === 2 && (
          <div className="p-3 rounded-xl bg-rose-600 text-white flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold">
              التأكيد النهائي 2/2: اضغط «تنفيذ ضبط المصنع» لمسح كل شيء والعودة لحالة المصنع.
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  factoryResetAll();
                  setFactoryStep(0);
                  onNotify('تم تنفيذ إعادة ضبط المصنع الشاملة للنظام بنجاح.');
                }}
                className="px-3 py-1.5 rounded-lg bg-white text-rose-700 font-black cursor-pointer"
              >
                تنفيذ ضبط المصنع
              </button>
              <button
                type="button"
                onClick={() => setFactoryStep(0)}
                className="px-3 py-1.5 rounded-lg bg-rose-800 text-white font-bold cursor-pointer"
              >
                تراجع
              </button>
            </div>
          </div>
        )}
      </ToolRowField>
    </div>
  );
};
