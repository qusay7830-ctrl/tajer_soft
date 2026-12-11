import React, { useState, useEffect } from 'react';
import {
  X,
  Settings,
  Store,
  DollarSign,
  Image as ImageIcon,
  ShieldCheck,
  Check,
  Phone,
  MapPin,
  FileText,
  Upload,
  Trash2,
  Users,
  Lock,
  Download,
  Database,
  KeyRound,
  Fingerprint,
  Send,
  Mail,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ShieldAlert,
  Headphones,
  BookOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StaffRoleKey, UserPermissionRole } from '../../types';
import { SupportTeamPanel } from '../settings/SupportTeamPanel';
import { SystemGuidePanel } from '../settings/SystemGuidePanel';
import { InternalSettingsSection } from '../../utils/useSystemNavigation';
import {
  compressImageFile,
  formatPermissionOrFileError,
  readTextFileSafely,
  triggerSafeFileDownload,
} from '../../utils/mediaPermissions';

interface GeneralSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GeneralSettingsModal: React.FC<GeneralSettingsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const {
    storeSettings,
    updateStoreSettings,
    setSelectedCurrency,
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
    autoSnapshots,
    createLocalSnapshot,
    restoreLocalSnapshot,
    firebaseUser,
    triggerSync,
    isSyncing,
    setActiveTab: setMainActiveTab,
    setSettingsInitialSection,
    getBackupFileName,
  } = useApp();

  const [activeTab, setActiveTab] = useState<
    'store' | 'currency' | 'permissions' | 'security' | 'backup' | 'policy' | 'support' | 'guide'
  >('store');

  const handleModalInternalSectionSwitch = (target: InternalSettingsSection) => {
    if (target === 'support' || target === 'guide' || target === 'security') {
      setActiveTab(target);
      return;
    }
    if (target === 'identity') {
      setActiveTab('store');
      return;
    }
    onClose();
    setSettingsInitialSection(target);
    setMainActiveTab('settings');
  };

  // Form states
  const [storeName, setStoreName] = useState(storeSettings.storeName || 'تاجر سوفت');
  const [merchantName, setMerchantName] = useState(storeSettings.merchantName || '');
  const [phone, setPhone] = useState(storeSettings.phone || '');
  const [address, setAddress] = useState(storeSettings.address || '');
  const [vatNumber, setVatNumber] = useState(storeSettings.vatNumber || '');
  const [crNumber, setCrNumber] = useState(storeSettings.crNumber || '');
  const [defaultCurrency, setDefaultCurrency] = useState<'YER' | 'SAR' | 'USD'>(
    storeSettings.defaultCurrency || 'YER'
  );
  const [invoiceFooterNote, setInvoiceFooterNote] = useState(
    storeSettings.invoiceFooterNote || ''
  );
  const [logoPreview, setLogoPreview] = useState<string>(storeSettings.logoUrl || '');
  const [allowNegativeStock, setAllowNegativeStock] = useState<boolean>(
    storeSettings.allowNegativeStock ?? true
  );
  const [enableBarcodeSound, setEnableBarcodeSound] = useState<boolean>(
    storeSettings.enableBarcodeSound ?? true
  );
  const [autoBackupDaily, setAutoBackupDaily] = useState<boolean>(
    storeSettings.autoBackupDaily ?? true
  );
  const [adminElevatePin, setAdminElevatePin] = useState('');
  const [pendingRoleTarget, setPendingRoleTarget] = useState<StaffRoleKey | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStoreName(storeSettings.storeName || 'تاجر سوفت');
      setMerchantName(storeSettings.merchantName || '');
      setPhone(storeSettings.phone || '');
      setAddress(storeSettings.address || '');
      setVatNumber(storeSettings.vatNumber || '');
      setCrNumber(storeSettings.crNumber || '');
      setInvoiceFooterNote(storeSettings.invoiceFooterNote || '');
      setAllowNegativeStock(storeSettings.allowNegativeStock ?? false);
      setEnableBarcodeSound(storeSettings.enableBarcodeSound ?? true);
      setAutoBackupDaily(storeSettings.autoBackupDaily ?? true);
    }
  }, [
    isOpen,
    storeSettings.storeName,
    storeSettings.merchantName,
    storeSettings.phone,
    storeSettings.address,
    storeSettings.vatNumber,
    storeSettings.crNumber,
    storeSettings.invoiceFooterNote,
    storeSettings.allowNegativeStock,
    storeSettings.enableBarcodeSound,
    storeSettings.autoBackupDaily,
  ]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2600);
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await compressImageFile(file, {
      maxSide: 320,
      quality: 0.84,
      maxFileSizeMB: 8,
      maxOutputKB: 48,
      preserveAlpha: true,
    });
    if (!res.ok || !res.dataUrl) {
      showToast(res.errorMessage || formatPermissionOrFileError(null, 'media'));
      return;
    }
    setLogoPreview(res.dataUrl);
    showToast('تم رفع وضغط الشعار بنجاح — اضغط حفظ الإعدادات لتثبيته.');
  };

  const handleToggleRolePermission = (
    roleId: string,
    field: keyof Omit<UserPermissionRole, 'id' | 'name' | 'role'>,
    currentVal: boolean
  ) => {
    if (!currentRolePermissions.isAdmin) {
      showToast('تعديل صلاحيات الموظفين متاح لمدير النظام فقط.');
      return;
    }
    updateRolePermission(roleId, field, !currentVal);
  };

  const handleDownloadJsonBackup = () => {
    if (!currentRolePermissions.canExportBackup) {
      showToast('ليست لديك صلاحية تصدير النسخ الاحتياطية.');
      return;
    }
    const jsonStr = exportDatabaseJson();
    const fileName = getBackupFileName('json');
    const dl = triggerSafeFileDownload(jsonStr, fileName, 'application/json;charset=utf-8');
    if (!dl.ok) {
      showToast(dl.errorMessage || formatPermissionOrFileError(null, 'files'));
      return;
    }
    updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
    showToast(`تم حفظ ملف النسخة الاحتياطية (${fileName}) في جهازك بنجاح!`);
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!currentRolePermissions.isAdmin) {
      showToast('استعادة قاعدة البيانات متاحة لمدير النظام فقط.');
      return;
    }
    const readRes = await readTextFileSafely(file, {
      allowedExtensions: ['.json'],
      maxSizeMB: 25,
    });
    if (!readRes.ok || typeof readRes.text !== 'string') {
      showToast(readRes.errorMessage || formatPermissionOrFileError(null, 'files'));
      return;
    }
    const ok = importDatabaseJson(readRes.text);
    if (ok) {
      runIntegrityCheck();
      showToast('تمت استعادة كافة الجداول من النسخة الاحتياطية بنجاح!');
    } else {
      showToast('تعذر قراءة الملف — يرجى اختيار ملف .json صحيح خاص بالنظام.');
    }
  };

  const handleRoleSwitchClick = (target: StaffRoleKey) => {
    if (target === 'admin' && securitySettings.pinEnabled && securitySettings.activeRole !== 'admin') {
      setPendingRoleTarget('admin');
      setAdminElevatePin('');
      return;
    }
    switchActiveRole(target);
    showToast('تم تبديل الصلاحية النشطة بنجاح.');
  };

  const handleConfirmAdminElevate = () => {
    if (!pendingRoleTarget) return;
    const ok = switchActiveRole(pendingRoleTarget, adminElevatePin);
    if (ok) {
      setPendingRoleTarget(null);
      setAdminElevatePin('');
      showToast('تم تفعيل صلاحية مدير النظام.');
    } else {
      showToast('رمز PIN الخاص بالمدير غير صحيح.');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    updateStoreSettings({
      storeName: storeName.trim(),
      merchantName: merchantName.trim(),
      phone: phone.trim(),
      address: address.trim(),
      vatNumber: vatNumber.trim(),
      crNumber: crNumber.trim(),
      defaultCurrency,
      invoiceFooterNote: invoiceFooterNote.trim(),
      logoUrl: logoPreview,
      allowNegativeStock,
      enableBarcodeSound,
      autoBackupDaily,
    });

    setSelectedCurrency(defaultCurrency);

    setToastMessage('تم حفظ وتحديث الإعدادات العامة بنجاح!');
    setTimeout(() => {
      setToastMessage(null);
      onClose();
    }, 650);
  };

  const backupSummaryMsg = encodeURIComponent(
    `📦 نسخة احتياطية نظام تاجر سوفت ERP\nالمتجر: ${storeName}\nالتاريخ: ${new Date().toLocaleString('ar-YE')}\nحالة الجداول والعلاقات: ${
      fkReport.isHealthy ? 'سليمة 100%' : 'تحتاج مراجعة'
    } (${fkReport.totalRecords} سجل)\nملاحظة: أرفق ملف الـ JSON المحفوظ في جهازك مع هذه الرسالة لحفظه بأمان.`
  );

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl max-h-[92vh] overflow-hidden flex flex-col animate-in zoom-in-95">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white flex items-center gap-2">
                <span>شاشة الإعدادات العامة للنظام</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                إدارة اسم المتجر، الشعار أعلى الفواتير، العملة الافتراضية، وصلاحيات المستخدمين
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center border-b border-slate-200 dark:border-slate-800 px-4 bg-slate-50/50 dark:bg-slate-800/40 gap-2 overflow-x-auto shrink-0 text-xs font-bold">
          <button
            type="button"
            onClick={() => setActiveTab('store')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'store'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>بيانات وهوية المتجر</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('currency')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'currency'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>العملة الافتراضية ({defaultCurrency})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('permissions')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'permissions'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>الصلاحيات ({rolePermissions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'security'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>الأمان ورمز PIN</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('backup')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'backup'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>النسخ الاحتياطي والبيانات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('policy')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'policy'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>سياسات المراقبة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('support')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'support'
                ? 'border-teal-600 text-teal-600 dark:text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <Headphones className="w-4 h-4" />
            <span>فريق الدعم</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('guide')}
            className={`py-3 px-3.5 border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'guide'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>تعليمات النظام</span>
          </button>
        </div>

        {/* Support Team & System Guide rendered outside the <form> wrapper */}
        {activeTab === 'support' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs">
            <SupportTeamPanel
              compactHeader
              onBeforeNavigate={onClose}
              onSwitchInternalSection={handleModalInternalSectionSwitch}
            />
          </div>
        ) : activeTab === 'guide' ? (
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 text-xs">
            <SystemGuidePanel
              compactHeader
              onBeforeNavigate={onClose}
              onSwitchInternalSection={handleModalInternalSectionSwitch}
            />
          </div>
        ) : (
        /* Form Body */
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          {/* TAB 1: STORE IDENTITY & BRANDING */}
          {activeTab === 'store' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* اسم المتجر وشعار المتجر */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                {/* Logo Preview & Upload */}
                <div className="flex flex-col items-center justify-center p-3 border-2 border-dashed border-slate-300 dark:border-slate-600 rounded-xl bg-white dark:bg-slate-900 text-center">
                  {logoPreview ? (
                    <div className="relative group">
                      <img
                        src={logoPreview}
                        alt="شعار المتجر"
                        className="w-20 h-20 object-contain rounded-lg border border-slate-200 dark:border-slate-700 p-1"
                      />
                      <button
                        type="button"
                        onClick={() => setLogoPreview('')}
                        className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 shadow-sm"
                        title="حذف الشعار"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-16 h-16 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 flex items-center justify-center mb-1">
                      <ImageIcon className="w-8 h-8" />
                    </div>
                  )}

                  <label className="mt-2 min-h-[40px] px-3 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/80 border border-indigo-200 dark:border-indigo-800 rounded-lg cursor-pointer hover:bg-indigo-100 transition-colors flex items-center gap-1">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{logoPreview ? 'تغيير الشعار' : 'رفع الشعار أعلى الفواتير'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => void handleLogoUpload(e)}
                      className="sr-only"
                    />
                  </label>
                  <span className="text-[10px] text-slate-400 mt-1">PNG أو JPG (موصى: 200x200)</span>
                </div>

                {/* اسم المتجر ورقم الهاتف */}
                <div className="sm:col-span-2 space-y-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      اسم المتجر / المنشأة التجارية *
                    </label>
                    <div className="relative">
                      <Store className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                      <input
                        type="text"
                        value={storeName}
                        onChange={(e) => setStoreName(e.target.value)}
                        placeholder="مثال: تاجر سوفت..."
                        className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      اسم التاجر / المالك:
                    </label>
                    <input
                      type="text"
                      value={merchantName}
                      onChange={(e) => setMerchantName(e.target.value)}
                      placeholder="اسم التاجر أو المالك"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      رقم هاتف التواصل:
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="777000000 أو 0500000000"
                        className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* العنوان والأرقام الضريبية */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    العنوان والمدينة:
                  </label>
                  <div className="relative">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="صنعاء / الرياض..."
                      className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الرقم الضريبي (VAT ID):
                  </label>
                  <div className="relative">
                    <FileText className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                    <input
                      type="text"
                      value={vatNumber}
                      onChange={(e) => setVatNumber(e.target.value)}
                      placeholder="300XXXXXXXXXXXX"
                      className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    رقم السجل التجاري (CR):
                  </label>
                  <input
                    type="text"
                    value={crNumber}
                    onChange={(e) => setCrNumber(e.target.value)}
                    placeholder="1010XXXXXX"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    رسالة تذييل الفاتورة (ملاحظة الفاتورة المطبوعة):
                  </label>
                  <input
                    type="text"
                    value={invoiceFooterNote}
                    onChange={(e) => setInvoiceFooterNote(e.target.value)}
                    placeholder="شكراً لزيارتكم..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: DEFAULT SYSTEM CURRENCY */}
          {activeTab === 'currency' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <label className="block font-bold text-slate-800 dark:text-slate-200 text-sm mb-2">
                  تحديد العملة الافتراضية المعتمدة للنظام:
                </label>
                <p className="text-slate-500 text-xs mb-4">
                  اختر العملة الرئيسية التي ستعتمد تلقائياً في فواتير البيع والشراء والتقارير المالية.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    { code: 'YER', name: 'الريال اليمني (يمني)', symbol: 'ريال يمني', desc: 'العملة التجارية الشائعة' },
                    { code: 'SAR', name: 'الريال السعودي (SAR)', symbol: 'ر.س', desc: 'العملة القياسية المحاسبية' },
                    { code: 'USD', name: 'الدولار الأمريكي (USD)', symbol: '$', desc: 'عملة التسعير الدولية' },
                  ].map((curr) => {
                    const isSelected = defaultCurrency === curr.code;
                    return (
                      <div
                        key={curr.code}
                        onClick={() => setDefaultCurrency(curr.code as any)}
                        className={`p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 shadow-xs'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-2">
                          <span className="font-mono font-black text-sm text-indigo-600 dark:text-indigo-400">
                            {curr.code}
                          </span>
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center ${
                              isSelected ? 'bg-indigo-600 text-white' : 'border border-slate-300'
                            }`}
                          >
                            {isSelected && <Check className="w-3 h-3" />}
                          </span>
                        </div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">{curr.name}</div>
                        <div className="text-[10px] text-slate-400 mt-1">{curr.desc}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: USER PERMISSIONS & ROLES */}
          {activeTab === 'permissions' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white text-xs">
                    جدول صلاحيات الأدوار والمستخدمين (مفعل على كافة الشاشات)
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    المستخدم النشط الآن: <strong className="text-indigo-600">{currentRolePermissions.name}</strong>
                  </p>
                </div>
                <span className="px-2.5 py-1 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 border border-emerald-200 dark:border-emerald-800 rounded-lg text-[10px] font-bold">
                  نظام حماية الصلاحيات نشط
                </span>
              </div>

              <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto shadow-xs">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3">المسمى الوظيفي والدور</th>
                      <th className="p-3 text-center">إصدار الفواتير</th>
                      <th className="p-3 text-center">تعديل الأسعار</th>
                      <th className="p-3 text-center">عرض التقارير</th>
                      <th className="p-3 text-center">إدارة المستودع</th>
                      <th className="p-3 text-center">النسخ الاحتياطي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {rolePermissions.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="p-3 font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          <Users className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span>{r.name}</span>
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.canCreateSales}
                            onChange={() =>
                              handleToggleRolePermission(r.id, 'canCreateSales', r.canCreateSales)
                            }
                            className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.canEditPrices}
                            onChange={() =>
                              handleToggleRolePermission(r.id, 'canEditPrices', r.canEditPrices)
                            }
                            className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.canViewReports}
                            onChange={() =>
                              handleToggleRolePermission(r.id, 'canViewReports', r.canViewReports)
                            }
                            className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.canManageWarehouse}
                            onChange={() =>
                              handleToggleRolePermission(
                                r.id,
                                'canManageWarehouse',
                                r.canManageWarehouse
                              )
                            }
                            className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                          />
                        </td>
                        <td className="p-3 text-center">
                          <input
                            type="checkbox"
                            checked={r.canExportBackup}
                            onChange={() =>
                              handleToggleRolePermission(
                                r.id,
                                'canExportBackup',
                                r.canExportBackup
                              )
                            }
                            className="w-4 h-4 text-indigo-600 rounded cursor-pointer"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: SECURITY, PIN CODE & ROLE SWITCHING */}
          {activeTab === 'security' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-sm">
                      حماية التطبيق برمز مرور (PIN) وبصمة الإصبع
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      تحكم في قفل الشاشة وتحديد رموز PIN الخاصة بكل موظف
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        setMainActiveTab('audit_log');
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      <span>فتح سجل النشاطات (Audit Trail)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        lockApp();
                      }}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white font-bold text-xs cursor-pointer"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>قفل النظام الآن بالـ PIN</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={securitySettings.pinEnabled}
                      onChange={(e) =>
                        updateSecuritySettings({
                          pinEnabled: e.target.checked,
                          autoLockOnStart: e.target.checked,
                        })
                      }
                      disabled={!currentRolePermissions.isAdmin}
                      className="w-4 h-4 text-indigo-600 rounded mt-0.5"
                    />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white block">
                        طلب رمز PIN عند فتح التطبيق
                      </span>
                      <span className="text-[11px] text-slate-400">
                        يُظهر شاشة القفل تلقائياً لحماية البيانات المالية.
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-2.5 p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={securitySettings.biometricEnabled}
                      onChange={(e) =>
                        updateSecuritySettings({ biometricEnabled: e.target.checked })
                      }
                      disabled={!currentRolePermissions.isAdmin}
                      className="w-4 h-4 text-indigo-600 rounded mt-0.5"
                    />
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                        <Fingerprint className="w-3.5 h-3.5 text-indigo-600" />
                        <span>دعم بصمة الإصبع (WebAuthn)</span>
                      </span>
                      <span className="text-[11px] text-slate-400">
                        السماح بفتح قفل النظام عبر حساس البصمة في الهاتف.
                      </span>
                    </div>
                  </label>
                </div>
              </div>

              {/* Quick Active Role Switcher */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white">
                  تبديل الدور الوظيفي الحالي (لاختبار أو تسليم الوردية):
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {rolePermissions.map((r) => {
                    const isCurrent = securitySettings.activeRole === r.role;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => handleRoleSwitchClick(r.role)}
                        className={`p-2.5 rounded-xl border text-right font-bold transition-all cursor-pointer ${
                          isCurrent
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        {r.name.split('(')[0].trim()}
                      </button>
                    );
                  })}
                </div>

                {pendingRoleTarget === 'admin' && (
                  <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center gap-2">
                    <span className="font-bold text-amber-800 dark:text-amber-200">
                      أدخل رمز PIN للمدير العام للرجوع لصلاحيات الإدارة:
                    </span>
                    <input
                      type="password"
                      value={adminElevatePin}
                      onChange={(e) => setAdminElevatePin(e.target.value)}
                      placeholder="PIN المدير"
                      className="px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 font-mono w-28"
                    />
                    <button
                      type="button"
                      onClick={handleConfirmAdminElevate}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      تأكيد
                    </button>
                  </div>
                )}
              </div>

              {/* Edit PIN codes per Role */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <h4 className="font-bold text-slate-900 dark:text-white">
                  تخصيص رموز المرور (PIN) لكل وظيفة:
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {rolePermissions.map((r) => (
                    <div key={r.role}>
                      <label className="block text-[11px] font-bold text-slate-500 mb-1">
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
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center tracking-widest disabled:opacity-60"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: CLOUD & LOCAL RELATIONAL BACKUP */}
          {activeTab === 'backup' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              {/* 1-Click Local Backup + Share via WhatsApp / Email */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                      النسخ الاحتياطي بضغطة زر وحفظها في الهاتف
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      آخر نسخة احتياطية: {storeSettings.lastBackupDate || 'الآن (محلياً)'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadJsonBackup}
                      className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      <span>تنزيل نسخة (.json)</span>
                    </button>

                    <label className="min-h-[44px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold cursor-pointer">
                      <Upload className="w-4 h-4" />
                      <span>استعادة من ملف</span>
                      <input
                        type="file"
                        accept=".json,application/json"
                        onChange={(e) => void handleImportJsonFile(e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-700">
                  <a
                    href={`https://wa.me/?text=${backupSummaryMsg}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>إرسال ملخص النسخة عبر واتساب</span>
                  </a>

                  <a
                    href={`mailto:?subject=${encodeURIComponent(
                      `نسخة احتياطية تاجر سوفت - ${storeName}`
                    )}&body=${backupSummaryMsg}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-bold"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>إرسال عبر البريد الإلكتروني</span>
                  </a>

                  {firebaseUser && (
                    <button
                      type="button"
                      onClick={() => triggerSync()}
                      disabled={isSyncing}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                      <span>رفع للسحابة الآن</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Relational DB + Foreign Keys Integrity Check */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {fkReport.isHealthy ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                    )}
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {fkReport.engineLabel}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        فحص {fkReport.totalRelationsChecked} رابط علائقي (Foreign Keys) عبر{' '}
                        {fkReport.totalRecords} سجل · آخر فحص: {fkReport.lastVerifiedAt}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const r = runIntegrityCheck();
                      showToast(
                        r.isHealthy
                          ? 'جميع الجداول والعلاقات سليمة 100%!'
                          : `تم رصد ${r.brokenLinks.length} ملاحظات في الروابط.`
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold cursor-pointer"
                  >
                    فحص الجداول الآن
                  </button>
                </div>

                {!fkReport.isHealthy && fkReport.brokenLinks.length > 0 && (
                  <div className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 text-[11px] text-amber-800 dark:text-amber-300 space-y-1">
                    {fkReport.brokenLinks.slice(0, 4).map((msg, idx) => (
                      <div key={idx}>• {msg}</div>
                    ))}
                  </div>
                )}
              </div>

              {/* IndexedDB Local Auto Snapshots */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-slate-900 dark:text-white">
                    نقاط الاستعادة التلقائية (IndexedDB Snapshots)
                  </h4>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await createLocalSnapshot();
                      showToast(
                        ok ? 'تم حفظ لقطة استعادة محلية جديدة!' : 'تعذر حفظ اللقطة المحلية.'
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-bold cursor-pointer"
                  >
                    + حفظ لقطة فورية
                  </button>
                </div>

                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {autoSnapshots.length === 0 ? (
                    <div className="text-[11px] text-slate-400">
                      يتم إنشاء لقطات محلية يومياً تلقائياً عند تشغيل التطبيق.
                    </div>
                  ) : (
                    autoSnapshots.map((snap) => (
                      <div
                        key={snap.id}
                        className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-800 dark:text-slate-200">
                            {new Date(snap.savedAt).toLocaleString('ar-YE')}
                          </div>
                          <div className="text-[10px] text-slate-500">
                            {snap.invoicesCount} فاتورة · {snap.productsCount} صنف ·{' '}
                            {snap.vouchersCount} سند
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!currentRolePermissions.isAdmin) {
                              showToast('استعادة اللقطة متاحة لمدير النظام فقط.');
                              return;
                            }
                            restoreLocalSnapshot(snap.payload);
                            showToast('تمت استعادة اللقطة المحلية بنجاح!');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          استعادة
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: SYSTEM POLICIES & MONITORING */}
          {activeTab === 'policy' && (
            <div className="space-y-3.5 animate-in fade-in duration-150">
              <div className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={!allowNegativeStock}
                    onChange={(e) => setAllowNegativeStock(!e.target.checked)}
                    className="w-4 h-4 text-rose-600 rounded mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      قفل البيع في المخزون الصفر (منع خروج الفواتير بالسالب نهائياً)
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-slate-300">
                      عند التفعيل، يمنع النظام إتمام أي فاتورة بيع إذا كان رصيد الصنف غير متوفر في المخزن لضمان عدم ظهور أرصدة سالبة أبداً. (عند الإيقاف يُسمح بالبيع مع إظهار التنبيه الفوري).
                    </span>
                  </div>
                </label>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={enableBarcodeSound}
                    onChange={(e) => setEnableBarcodeSound(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      تشغيل الصوت الصوتي عند مسح الباركود (Beep Audio)
                    </span>
                    <span className="text-[11px] text-slate-400">
                      إصدار نغمة تأكيد فورية عند مسح باركود المنتج بواسطة كاميرا الهاتف أو القارئ اليدوي.
                    </span>
                  </div>
                </label>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoBackupDaily}
                    onChange={(e) => setAutoBackupDaily(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded mt-0.5"
                  />
                  <div>
                    <span className="font-bold text-slate-900 dark:text-white block">
                      النسخ الاحتياطي السحابي التلقائي اليومي
                    </span>
                    <span className="text-[11px] text-slate-400">
                      مزامنة تلقائية يومية لكافة فواتير المبيعات والمشتريات وحركة الصندوق لمنع ضياع أي بيانات.
                    </span>
                  </div>
                </label>
              </div>
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-6 py-2.5 font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-95 rounded-xl shadow-md transition-all cursor-pointer text-xs"
            >
              <Check className="w-4 h-4" />
              <span>حفظ وتطبيق الإعدادات العامة</span>
            </button>
          </div>
        </form>
        )}

        {/* Toast Feedback */}
        {toastMessage && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xl animate-in fade-in">
            {toastMessage}
          </div>
        )}

      </div>
    </div>
  );
};
