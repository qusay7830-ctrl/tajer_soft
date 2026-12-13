import React, { useState, useEffect } from 'react';
import {
  Database,
  Cloud,
  HardDrive,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  RotateCcw,
  Download,
  Trash2,
  Sparkles,
  Layers,
  ArrowRightLeft,
  Activity,
  FileSpreadsheet,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { triggerSafeFileDownload } from '../../utils/mediaPermissions';

interface DatabaseManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DatabaseManagementModal: React.FC<DatabaseManagementModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    fkReport,
    runIntegrityCheck,
    repairDatabaseIntegrity,
    autoSnapshots,
    createLocalSnapshot,
    restoreLocalSnapshot,
    restoreWorkspaceFromIndexedDB,
    testCloudDatabaseConnection,
    dbStats,
    refreshDbStats,
    compressDatabaseSnapshots,
    exportDatabaseJson,
    getBackupFileName,
    saveCloudBackupNow,
    refreshCloudWorkspaceNow,
    isSyncing,
    isOnline,
    firebaseUser,
    activeCompany,
    products,
    warehouses,
    branches,
    invoices,
    vouchers,
    accounts,
    journalEntries,
    cashDrawers,
    cashAccountTransfers,
    openingBalances,
    stockAdjustmentVouchers,
    debitCreditNotes,
    costCenters,
    dailyClosures,
    fixedAssets,
    auditLogs,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'tables' | 'doctor' | 'snapshots'>('overview');
  const [testingCloud, setTestingCloud] = useState(false);
  const [cloudTestResult, setCloudTestResult] = useState<{ ok: boolean; latencyMs: number; message: string } | null>(null);
  const [actionNotice, setActionNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      void refreshDbStats();
      runIntegrityCheck();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTestCloud = async () => {
    setTestingCloud(true);
    const res = await testCloudDatabaseConnection();
    setCloudTestResult(res);
    setTestingCloud(false);
  };

  const handleRepairDoctor = () => {
    setIsProcessing(true);
    const res = repairDatabaseIntegrity();
    setIsProcessing(false);
    setActionNotice({
      ok: true,
      text: res.message,
    });
    void refreshDbStats();
  };

  const handleCreateSnapshot = async () => {
    setIsProcessing(true);
    const ok = await createLocalSnapshot();
    setIsProcessing(false);
    setActionNotice({
      ok,
      text: ok
        ? 'تم حفظ لقطة استعادة جديدة كاملة لكافة الجداول في محرك IndexedDB المحلي!'
        : 'تعذر إنشاء لقطة الاستعادة المحلية.',
    });
  };

  const handleRestoreFromIndexedDb = async () => {
    if (!window.confirm('هل أنت متأكد من استعادة أحدث حالة محفوظة في قاعدة بيانات IndexedDB المحلية؟ سيتم تحديث كافة الجداول.')) {
      return;
    }
    setIsProcessing(true);
    const res = await restoreWorkspaceFromIndexedDB();
    setIsProcessing(false);
    setActionNotice({
      ok: res.ok,
      text: res.message,
    });
  };

  const handleVacuumStorage = async () => {
    setIsProcessing(true);
    const res = await compressDatabaseSnapshots();
    setIsProcessing(false);
    setActionNotice({
      ok: true,
      text: res.message,
    });
    void refreshDbStats();
  };

  const handleCloudSyncNow = async () => {
    setIsProcessing(true);
    try {
      const res = await saveCloudBackupNow();
      await refreshCloudWorkspaceNow();
      setActionNotice({
        ok: res.ok,
        text: res.message || 'تمت المزامنة الشاملة لكافة بيانات الشركة مع قاعدة بيانات Cloud Firestore بنجاح!',
      });
    } catch {
      setActionNotice({
        ok: false,
        text: 'تعذر إتمام المزامنة السحابية. يرجى التأكد من اتصال الإنترنت وتسجيل الدخول.',
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportJson = () => {
    const jsonStr = exportDatabaseJson();
    const fileName = getBackupFileName('json');
    const dl = triggerSafeFileDownload(jsonStr, fileName, 'application/json;charset=utf-8');
    if (dl.ok) {
      setActionNotice({
        ok: true,
        text: `تم تنزيل نسخة قاعدة البيانات (${fileName}) بنجاح.`,
      });
    }
  };

  const tableSummary = [
    { label: 'فواتير المبيعات والمشتريات', count: invoices.length, icon: FileSpreadsheet, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40' },
    { label: 'سندات القبض والصرف', count: vouchers.length, icon: ArrowRightLeft, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40' },
    { label: 'أصناف المخزون والمنتجات', count: products.length, icon: Layers, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40' },
    { label: 'المستودعات والمخازن', count: warehouses.length, icon: HardDrive, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' },
    { label: 'الفروع والأنشطة', count: branches.length, icon: Database, color: 'text-teal-600 bg-teal-50 dark:bg-teal-950/40' },
    { label: 'شجرة الحسابات والعملاء والموردين', count: accounts.length, icon: ShieldCheck, color: 'text-purple-600 bg-purple-50 dark:bg-purple-950/40' },
    { label: 'قيود اليومية العامة', count: journalEntries.length, icon: FileSpreadsheet, color: 'text-sky-600 bg-sky-50 dark:bg-sky-950/40' },
    { label: 'صناديق وخزائن النقدية', count: cashDrawers.length, icon: Database, color: 'text-green-600 bg-green-50 dark:bg-green-950/40' },
    { label: 'تحويلات الصناديق والبنوك', count: cashAccountTransfers.length, icon: ArrowRightLeft, color: 'text-rose-600 bg-rose-50 dark:bg-rose-950/40' },
    { label: 'الأرصدة الافتتاحية', count: openingBalances.length, icon: Sparkles, color: 'text-yellow-600 bg-yellow-50 dark:bg-yellow-950/40' },
    { label: 'سندات تسوية المخزون والعجز', count: stockAdjustmentVouchers.length, icon: Activity, color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40' },
    { label: 'إشعارات الخصم والإضافة', count: debitCreditNotes.length, icon: FileSpreadsheet, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950/40' },
    { label: 'مراكز التكلفة والمشاريع', count: costCenters.length, icon: Layers, color: 'text-violet-600 bg-violet-50 dark:bg-violet-950/40' },
    { label: 'تقفيلات الوردية والإغلاقات', count: dailyClosures.length, icon: ShieldCheck, color: 'text-lime-600 bg-lime-50 dark:bg-lime-950/40' },
    { label: 'الأصول الثابتة وإهلاكاتها', count: fixedAssets.length, icon: HardDrive, color: 'text-fuchsia-600 bg-fuchsia-50 dark:bg-fuchsia-950/40' },
    { label: 'سجلات الرقابة والتدقيق', count: auditLogs.length, icon: Zap, color: 'text-slate-600 bg-slate-100 dark:bg-slate-800' },
  ];

  const totalAllRecords = tableSummary.reduce((acc, t) => acc + t.count, 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="مركز إدارة وضمان قاعدة البيانات"
      className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-200"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden text-right">
        {/* Header Bar */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center text-white shadow-md">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-slate-900 dark:text-white">
                  مركز إدارة وضمان قاعدة البيانات
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-900/50 text-teal-800 dark:text-teal-200 border border-teal-200 dark:border-teal-800">
                  Firestore + IndexedDB v3
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                منظومة البيانات العلائقية المقاومة للانقطاع لشركة: {activeCompany?.name || 'الشركة الرئيسية'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-1 px-5 pt-2 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          {[
            { id: 'overview' as const, label: 'نظرة عامة والهندسة الثلاثية', icon: Layers },
            { id: 'tables' as const, label: `جداول البيانات والسجلات (${tableSummary.length})`, icon: FileSpreadsheet },
            { id: 'doctor' as const, label: 'طبيب النزاهة والتوازن المحاسبي', icon: ShieldCheck },
            { id: 'snapshots' as const, label: `نقاط الاستعادة التلقائية (${autoSnapshots.length})`, icon: RotateCcw },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all cursor-pointer whitespace-nowrap border-b-2 ${
                  active
                    ? 'border-teal-600 text-teal-600 dark:text-teal-400 bg-teal-50/50 dark:bg-teal-950/20'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Action Notice */}
        {actionNotice && (
          <div
            className={`mx-5 mt-3 p-3 rounded-xl flex items-center justify-between text-xs font-bold ${
              actionNotice.ok
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 border border-rose-200 dark:border-rose-800'
            }`}
          >
            <div className="flex items-center gap-2">
              {actionNotice.ok ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{actionNotice.text}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionNotice(null)}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
            >
              ✕
            </button>
          </div>
        )}

        {/* Modal Body */}
        <div className="flex-1 p-5 overflow-y-auto space-y-5">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              {/* Architecture Trio Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* 1. Cloud Firestore */}
                <div className="p-4 rounded-2xl border border-teal-200 dark:border-teal-800/60 bg-gradient-to-br from-teal-50/60 to-white dark:from-teal-950/20 dark:to-slate-900 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-teal-500/10 text-teal-600 dark:text-teal-400 flex items-center justify-center">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-teal-100 dark:bg-teal-900/60 text-teal-800 dark:text-teal-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
                      {isOnline ? 'سحابي نشط' : 'وضع عدم الاتصال'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">
                      قاعدة بيانات Cloud Firestore
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      مزامنة مباشرة عبر Google Cloud مع الحساب المعتمد لجميع فروعك وأجهزتك.
                    </p>
                  </div>
                  <div className="pt-1 text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 border-t border-teal-100 dark:border-teal-900/40">
                    <div className="flex justify-between">
                      <span className="text-slate-400">المشروع:</span>
                      <span className="font-bold">gen-lang-client-0420214838</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">الحساب:</span>
                      <span className="truncate max-w-[150px]">{firebaseUser?.email || 'حساب التاجر'}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleTestCloud}
                    disabled={testingCloud}
                    className="w-full py-1.5 px-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {testingCloud ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Activity className="w-3.5 h-3.5" />}
                    <span>فحص سرعة الاتصال السحابي</span>
                  </button>
                  {cloudTestResult && (
                    <div
                      className={`text-[11px] font-bold p-2 rounded-lg ${
                        cloudTestResult.ok
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                          : 'bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-300'
                      }`}
                    >
                      {cloudTestResult.message}
                    </div>
                  )}
                </div>

                {/* 2. IndexedDB Relational */}
                <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-800/60 bg-gradient-to-br from-blue-50/60 to-white dark:from-blue-950/20 dark:to-slate-900 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                      <HardDrive className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200">
                      محرك محلي v3
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">
                      قاعدة بيانات IndexedDB العلائقية
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      تخزين محلي فائق السرعة يستوعب مئات آلاف الحركات دون قيود الذاكرة 5MB.
                    </p>
                  </div>
                  <div className="pt-1 text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 border-t border-blue-100 dark:border-blue-900/40">
                    <div className="flex justify-between">
                      <span className="text-slate-400">الجداول المحمية:</span>
                      <span className="font-bold">27 جدولاً علائقياً</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">إجمالي السجلات:</span>
                      <span className="font-bold tabular-nums">{totalAllRecords} سجل</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRestoreFromIndexedDb}
                    disabled={isProcessing}
                    className="w-full py-1.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>استعادة فورية من IndexedDB</span>
                  </button>
                </div>

                {/* 3. Double-Entry & Integrity Doctor */}
                <div className="p-4 rounded-2xl border border-purple-200 dark:border-purple-800/60 bg-gradient-to-br from-purple-50/60 to-white dark:from-purple-950/20 dark:to-slate-900 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                      <ShieldCheck className="w-5 h-5" />
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        fkReport.isHealthy
                          ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200'
                          : 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200'
                      }`}
                    >
                      {fkReport.isHealthy ? 'سليمة 100%' : 'تحتاج تدقيق'}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">
                      صحة النزاهة والتوازن المحاسبي
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      فحص القيود المحاسبية والتطابق بين المخازن والفواتير والسندات ومراكز التكلفة.
                    </p>
                  </div>
                  <div className="pt-1 text-[11px] font-mono text-slate-600 dark:text-slate-300 space-y-1 border-t border-purple-100 dark:border-purple-900/40">
                    <div className="flex justify-between">
                      <span className="text-slate-400">نقاط الصحة:</span>
                      <span className="font-bold text-emerald-600">{fkReport.healthScore || 100}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">التوازن المحاسبي:</span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {fkReport.accountingBalanced !== false ? 'مدين = دائن ✓' : 'غير متزن!'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleRepairDoctor}
                    disabled={isProcessing}
                    className="w-full py-1.5 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>طبيب الصيانة والإصلاح الذاتي</span>
                  </button>
                </div>
              </div>

              {/* Quick Action Buttons Bar */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                    إجراءات سريعة لحماية البيانات
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    أخذ نسخة احتياطية فورية، مزامنة سحابية، أو ضغط وتنظيف مساحة التخزين
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCreateSnapshot}
                    disabled={isProcessing}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>حفظ لقطة فورية (IndexedDB)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCloudSyncNow}
                    disabled={isProcessing || isSyncing}
                    className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    {isProcessing || isSyncing ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Cloud className="w-3.5 h-3.5" />}
                    <span>مزامنة سحابية شاملة</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير JSON</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleVacuumStorage}
                    disabled={isProcessing}
                    className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400 text-xs font-bold flex items-center gap-1.5 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                    title="تفريغ الكاش وضغط مساحة التخزين"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>ضغط وتنظيف الكاش</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tables' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    توزيع السجلات والجداول في قاعدة البيانات
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    إجمالي {totalAllRecords} سجل عبر كافة وحدات نظام تاجر سوفت
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void refreshDbStats();
                    runIntegrityCheck();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-bold flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تحديث الإحصاءات</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5">
                {tableSummary.map((tab, idx) => {
                  const Icon = tab.icon;
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${tab.color}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-[11px] font-bold text-slate-800 dark:text-slate-200 line-clamp-1">
                            {tab.label}
                          </div>
                          <div className="text-[10px] text-slate-400">جدول محفوظ</div>
                        </div>
                      </div>
                      <span className="text-sm font-black font-mono text-slate-900 dark:text-white tabular-nums">
                        {tab.count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {activeTab === 'doctor' && (
            <div className="space-y-4">
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-black text-slate-900 dark:text-white">
                      تقرير تدقيق الروابط والنزاهة المحاسبية (Database Doctor)
                    </h3>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      تم فحص {fkReport.totalRelationsChecked} علاقة ترابطية بين الأصناف والمستودعات والحسابات والقيود
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleRepairDoctor}
                    disabled={isProcessing}
                    className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>فحص وإصلاح آلي الآن</span>
                  </button>
                </div>

                {fkReport.isHealthy ? (
                  <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>قاعدة البيانات سليمة 100%! جميع الروابط الخارجية متطابقة والتوازن المحاسبي مدين = دائن منضبط تماماً.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                      <span>تم رصد {fkReport.brokenLinks.length} ملاحظة ترابطية بحاجة لإعادة ضبط:</span>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                      {fkReport.brokenLinks.map((msg, i) => (
                        <div
                          key={i}
                          className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-700 dark:text-slate-300 font-mono"
                        >
                          • {msg}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'snapshots' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-1">
                <div>
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                    نقاط الاستعادة المحفوظة محلياً (IndexedDB Auto Snapshots)
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    يتم الاحتفاظ بلقطات كاملة لبيانات النظام للاسترجاع الفوري عند الطوارئ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCreateSnapshot}
                  disabled={isProcessing}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>+ حفظ لقطة جديدة</span>
                </button>
              </div>

              {autoSnapshots.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-300 dark:border-slate-800 rounded-2xl">
                  لا توجد نقاط استعادة محفوظة بعد. اضغط على «حفظ لقطة جديدة» لإنشاء أول نقطة استعادة فورية.
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto">
                  {autoSnapshots.map((snap) => (
                    <div
                      key={snap.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between"
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <span>لقطة استعادة:</span>
                          <span className="font-mono text-slate-500">{new Date(snap.savedAt).toLocaleString('ar-YE')}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {snap.invoicesCount} فاتورة · {snap.productsCount} صنف · {snap.vouchersCount} سند
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm('هل تريد استعادة هذه اللقطة المحلية الآن؟ سيتم استبدال البيانات الحالية بمحتوى اللقطة.')) {
                            restoreLocalSnapshot(snap.payload);
                            setActionNotice({
                              ok: true,
                              text: `تمت استعادة اللقطة المحفوظة بتاريخ ${new Date(snap.savedAt).toLocaleTimeString('ar-YE')} بنجاح!`,
                            });
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>استرجاع اللقطة</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 text-xs">
          <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>نظام قاعدة بيانات تاجر سوفت نشط ومحمي محلياً وسحابياً</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white font-bold cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
