import React, { useMemo, useState } from 'react';
import {
  Cloud,
  RefreshCw,
  LogOut,
  Users,
  Smartphone,
  ShieldCheck,
  Wifi,
  WifiOff,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  UserCog,
  Clock,
  Globe,
  Database,
  ArrowUpRight,
  KeyRound,
  Camera,
  UserCheck,
  Lock,
  Copy,
  ChevronDown,
  Repeat,
  UploadCloud,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { FIREBASE_PUBLIC_META, isCloudAuthTrusted } from '../../firebase';
import { StaffRoleKey, SubscriptionPlanType, SystemUserWorkPermissions } from '../../types';

interface AccountLoginSyncPanelProps {
  onNotify: (msg: string) => void;
  onSwitchSection?: (sectionId: 'admin_center' | 'network_subscriptions' | 'backup_restore') => void;
}

const ROLE_LABELS: Record<StaffRoleKey, string> = {
  admin: 'مدير',
  cashier: 'بائع / كاشير',
  warehouse_keeper: 'أمين مخزن',
  accountant: 'محاسب',
};

const SUB_STATUS_META: Record<
  'active' | 'trial' | 'expired' | 'pending',
  { label: string; textClass: string; borderClass: string }
> = {
  active: {
    label: 'اشتراك نشط',
    textClass: 'text-emerald-700 dark:text-emerald-300',
    borderClass: 'border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30',
  },
  trial: {
    label: 'فترة تجريبية',
    textClass: 'text-sky-700 dark:text-sky-300',
    borderClass: 'border-sky-200 dark:border-sky-800/70 bg-sky-50/70 dark:bg-sky-950/30',
  },
  expired: {
    label: 'منتهي الصلاحية',
    textClass: 'text-rose-700 dark:text-rose-300',
    borderClass: 'border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30',
  },
  pending: {
    label: 'بانتظار التفعيل',
    textClass: 'text-amber-700 dark:text-amber-300',
    borderClass: 'border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30',
  },
};

const CURRENCY_META: Record<'YER' | 'SAR' | 'USD', { label: string; symbol: string }> = {
  YER: { label: 'ريال يمني', symbol: 'ر.ي' },
  SAR: { label: 'ريال سعودي', symbol: 'ر.س' },
  USD: { label: 'دولار أمريكي', symbol: '$' },
};

const QUICK_PLANS: Array<{
  id: SubscriptionPlanType;
  label: string;
  prices: Record<'YER' | 'SAR' | 'USD', number>;
}> = [
  { id: 'monthly', label: 'الباقة الشهرية (5 أجهزة)', prices: { YER: 15000, SAR: 100, USD: 27 } },
  { id: 'annual', label: 'الباقة السنوية (15 جهازاً)', prices: { YER: 150000, SAR: 1000, USD: 270 } },
];

function buildPermissionsForRole(role: StaffRoleKey): SystemUserWorkPermissions {
  const isAdm = role === 'admin';
  const isCashier = role === 'cashier';
  const isKeeper = role === 'warehouse_keeper';
  const isAcc = role === 'accountant';
  return {
    canCreateSales: isAdm || isCashier,
    canEditPrices: isAdm,
    canApplyDiscounts: isAdm || isCashier,
    canSellBelowCost: isAdm,
    canEditOrDeleteInvoices: isAdm,
    canManagePurchases: isAdm || isKeeper || isAcc,
    canIssueVouchers: isAdm || isCashier || isAcc,
    canViewProfitsAndCosts: isAdm || isAcc,
    canViewReports: isAdm || isAcc,
    canManageWarehouse: isAdm || isKeeper,
    canStockAdjustments: isAdm || isKeeper,
    canManageAccounts: isAdm || isAcc,
    canExportBackup: isAdm,
    canViewAuditLog: isAdm,
  };
}

const GoogleLogoSvg: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
    />
  </svg>
);

const FacebookLogoSvg: React.FC = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="12" fill="#1877F2" />
    <path
      fill="#FFFFFF"
      d="M16.671 15.469 17.2 12h-3.329V9.749c0-.949.465-1.874 1.955-1.874h1.513V4.922s-1.373-.234-2.685-.234c-2.741 0-4.533 1.661-4.533 4.668V12H7.078v3.469h3.043v8.385a12.1 12.1 0 0 0 3.75 0v-8.385h2.8Z"
    />
  </svg>
);

export const AccountLoginSyncPanel: React.FC<AccountLoginSyncPanelProps> = ({
  onNotify,
  onSwitchSection,
}) => {
  const {
    firebaseUser,
    activeAuthProvider,
    effectiveAvatarUrl,
    effectiveDisplayName,
    linkedGoogleAccounts,
    addGoogleAccount,
    switchToGoogleAccount,
    removeLinkedGoogleAccount,
    backupToGoogleAccount,
    openModal,
    signInWithFacebook,
    switchAuthAccount,
    signOutGoogle,
    revokeDeviceSession,
    isSyncing,
    lastSynced,
    cloudError,
    cloudCounts,
    cloudBackupInfo,
    isOnline,
    pendingCloudSync,
    cloudSyncStatus,
    subscriptionCheckMessage,
    refreshCloudWorkspaceNow,
    saveCloudBackupNow,
    toggleAutoCloudSync,
    subscription,
    subscriptionDaysRemaining,
    activateOrRenewSubscription,
    updateSubscriptionCurrency,
    systemUsers,
    addSystemUser,
    updateSystemUser,
    deleteSystemUser,
    toggleSystemUserStatus,
    networkDevices,
    addOrPairNetworkDevice,
    removeNetworkDevice,
    lanConfig,
    storeSettings,
    updateStoreSettings,
    invoices,
    products,
    accounts,
  } = useApp();

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [showDevicesAndUsers, setShowDevicesAndUsers] = useState(true);
  const [showRenewalOptions, setShowRenewalOptions] = useState(false);
  const [showDeployGuide, setShowDeployGuide] = useState(false);
  const [isBackingUpCloud, setIsBackingUpCloud] = useState(false);
  const [isAddingGoogle, setIsAddingGoogle] = useState(false);
  const [pendingAccountUid, setPendingAccountUid] = useState<string | null>(null);
  const [confirmRemoveUid, setConfirmRemoveUid] = useState<string | null>(null);

  // Add Sub-user / Device form state
  const [newFullName, setNewFullName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newRole, setNewRole] = useState<StaffRoleKey>('cashier');
  const [newPin, setNewPin] = useState('1234');
  const [newDeviceLabel, setNewDeviceLabel] = useState('');
  const [alsoRegisterDevice, setAlsoRegisterDevice] = useState(false);

  // Renewal state
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanType>('monthly');
  const [activationCodeInput, setActivationCodeInput] = useState('');
  const [isRenewing, setIsRenewing] = useState(false);

  const subMeta = SUB_STATUS_META[subscription.status] || SUB_STATUS_META.trial;
  const providerLabel = activeAuthProvider === 'facebook' ? 'Facebook' : 'Google';
  const fbRedirectUri = `https://${FIREBASE_PUBLIC_META.authDomain}/__/auth/handler`;
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const planNameLabel =
    subscription.planType === 'annual'
      ? 'الباقة السنوية'
      : subscription.planType === 'monthly'
      ? 'الباقة الشهرية'
      : 'الفترة التجريبية';

  const syncStatusSummary = useMemo(() => {
    if (!isOnline || cloudSyncStatus === 'offline') {
      return {
        label: pendingCloudSync
          ? 'غير متصل — التغييرات محفوظة محلياً وبانتظار عودة الإنترنت'
          : 'وضع عدم الاتصال — حفظ محلي مستمر',
        colorClass: 'text-amber-700 dark:text-amber-300',
        isOffline: true,
      };
    }
    if (isSyncing || cloudSyncStatus === 'syncing') {
      return {
        label: 'جارٍ المزامنة السحابية الآمنة...',
        colorClass: 'text-sky-700 dark:text-sky-300',
        isOffline: false,
      };
    }
    if (cloudSyncStatus === 'error') {
      return {
        label: 'تعذر إتمام المزامنة — أعد المحاولة',
        colorClass: 'text-rose-700 dark:text-rose-300',
        isOffline: false,
      };
    }
    return {
      label: firebaseUser ? 'متصل ومتزامن لحظياً' : 'محفوظ محلياً على الجهاز',
      colorClass: 'text-emerald-700 dark:text-emerald-300',
      isOffline: false,
    };
  }, [isOnline, cloudSyncStatus, pendingCloudSync, isSyncing, firebaseUser]);

  const handleManualSyncNow = async () => {
    const res = await refreshCloudWorkspaceNow();
    onNotify(res.message);
  };

  const handleManualCloudBackup = async () => {
    setIsBackingUpCloud(true);
    const res = await saveCloudBackupNow();
    setIsBackingUpCloud(false);
    onNotify(res.message);
  };

  const handleAddGoogleAccount = async () => {
    setIsAddingGoogle(true);
    const res = await addGoogleAccount();
    setIsAddingGoogle(false);
    onNotify(res.message);
  };

  const handleSwitchGoogleAccount = async (uid: string) => {
    setPendingAccountUid(uid);
    const res = await switchToGoogleAccount(uid);
    setPendingAccountUid(null);
    onNotify(res.message);
  };

  const handleBackupToGoogleAccount = async (uid: string) => {
    setPendingAccountUid(uid);
    const res = await backupToGoogleAccount(uid);
    setPendingAccountUid(null);
    onNotify(res.message);
  };

  const handleConfirmRemoveGoogleAccount = async (uid: string) => {
    setPendingAccountUid(uid);
    const res = await removeLinkedGoogleAccount(uid);
    setPendingAccountUid(null);
    setConfirmRemoveUid(null);
    onNotify(res.message);
  };

  const formatShortDateTime = (iso?: string) => {
    if (!iso) return 'غير مسجل بعد';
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

  const handleCopyText = async (val: string, label: string) => {
    try {
      await navigator.clipboard.writeText(val);
      onNotify(`تم نسخ ${label} إلى الحافظة بنجاح.`);
    } catch {
      onNotify(`انسخ القيمة يدوياً: ${val}`);
    }
  };

  const handleAddSubUser = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newFullName.trim();
    const cleanUser =
      newUsername.trim() || cleanName.toLowerCase().replace(/\s+/g, '.').slice(0, 20) || 'staff';
    if (!cleanName) {
      onNotify('يرجى إدخال اسم الموظف أو المستخدم الفرعي.');
      return;
    }

    const created = addSystemUser({
      fullName: cleanName,
      username: cleanUser,
      jobTitle: newDeviceLabel.trim() || ROLE_LABELS[newRole],
      baseRole: newRole,
      pin: newPin.trim().length >= 4 ? newPin.trim() : '1234',
      status: 'active',
      maxDiscountPercent: newRole === 'admin' ? 100 : newRole === 'cashier' ? 10 : 0,
      maxInvoiceAmountYER: 0,
      permissions: buildPermissionsForRole(newRole),
      notes: `أضيف من بطاقة الحساب والمزامنة (${ROLE_LABELS[newRole]})`,
    });

    if (alsoRegisterDevice) {
      await addOrPairNetworkDevice({
        deviceName: newDeviceLabel.trim() || `جهاز ${cleanName}`,
        roleMode: newRole === 'admin' ? 'primary' : 'secondary',
        pairingCode: lanConfig.pairingCode,
        permissions: {
          canSales: newRole === 'admin' || newRole === 'cashier',
          canInventory: newRole === 'admin' || newRole === 'warehouse_keeper',
          canReports: newRole === 'admin' || newRole === 'accountant',
          canInvoices: newRole !== 'warehouse_keeper',
        },
      });
    }

    setNewFullName('');
    setNewUsername('');
    setNewDeviceLabel('');
    setNewPin('1234');
    onNotify(`تمت إضافة "${created.fullName}" بصلاحية (${ROLE_LABELS[newRole]}) ومزامنتها.`);
  };

  const handleQuickRenew = async () => {
    setIsRenewing(true);
    const res = await activateOrRenewSubscription({
      planType: selectedPlan,
      currencyCode: subscription.currencyCode,
      activationCode: activationCodeInput.trim() || undefined,
    });
    setIsRenewing(false);
    onNotify(res.message);
    if (res.ok) {
      setShowRenewalOptions(false);
      setActivationCodeInput('');
    }
  };

  const userInitial =
    (firebaseUser?.displayName || firebaseUser?.email || storeSettings.merchantName || 'ت')
      .trim()
      .charAt(0)
      .toUpperCase();

  return (
    <div className="space-y-5">
      {/* Header strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Cloud className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>الحساب والمزامنة السحابية (Google / Facebook)</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تسجيل الدخول بحساب Google أو Facebook لمزامنة الفواتير والمخزون والحسابات لحظياً عبر Wi-Fi والإنترنت ومن خارج البلد
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          {syncStatusSummary.isOffline ? (
            <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
              <WifiOff className="w-4 h-4 shrink-0" />
              <span>غير متصل</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-300">
              <Wifi className="w-4 h-4 shrink-0" />
              <span>اتصال نشط</span>
            </span>
          )}
        </div>
      </div>

      {/* Offline Persistence Status Banner */}
      {(!isOnline || pendingCloudSync) && (
        <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
            <WifiOff className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
            <span>
              {!isOnline
                ? 'الاتصال بالإنترنت منقطع — يعمل التطبيق الآن بالتخزين المحلي المؤقت وسيتم رفع كافة التغييرات تلقائياً فور عودة الشبكة.'
                : 'توجد عمليات محلية محفوظة لم تُرفع بعد — اضغط مزامنة البيانات الآن لإتمام التطابق السحابي.'}
            </span>
          </div>
          {isOnline && firebaseUser && (
            <button
              type="button"
              onClick={handleManualSyncNow}
              disabled={isSyncing}
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              مزامنة المعلّق الآن
            </button>
          )}
        </div>
      )}

      {/* Pre-Sign-In vs Authenticated Google Card */}
      {!firebaseUser ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-5 sm:p-7 space-y-6">
          <div className="max-w-2xl mx-auto text-center space-y-3">
            <div className="flex items-center justify-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs">
                <GoogleLogoSvg />
              </div>
              <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center shadow-xs">
                <FacebookLogoSvg />
              </div>
            </div>
            <h3 className="text-lg font-black text-slate-900 dark:text-white">
              سجّل الدخول بحساب Google أو Facebook لمتجرك
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              اربط نظام <strong className="text-slate-900 dark:text-white">تاجر سوفت</strong> بحسابك الرسمي ليعمل متجرك بسلاسة على أكثر من جهاز داخل المحل عبر الواي فاي ومن أي دولة عبر الإنترنت، مع عزل تام لبياناتك وحفظ تلقائي دون انقطاع.
            </p>

            <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={handleAddGoogleAccount}
                disabled={isSyncing || isAddingGoogle}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-white dark:bg-slate-900 text-slate-900 dark:text-white border border-slate-300 dark:border-slate-600 hover:border-teal-500 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-black shadow-xs transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <GoogleLogoSvg />
                <span>
                  {isSyncing || isAddingGoogle
                    ? 'جارِ الاتصال...'
                    : linkedGoogleAccounts.length > 0
                    ? 'إضافة حساب Google'
                    : 'تسجيل الدخول باستخدام Google'}
                </span>
              </button>

              <button
                type="button"
                onClick={signInWithFacebook}
                disabled={isSyncing}
                className="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-[#1877F2] hover:bg-[#166FE5] text-white border border-[#1877F2] text-sm font-black shadow-xs transition-all cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <FacebookLogoSvg />
                <span>
                  {isSyncing ? 'جارِ الاتصال...' : 'تسجيل الدخول باستخدام Facebook'}
                </span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              يتم حفظ بياناتك الحالية محلياً ({products.length} صنف · {invoices.length} فاتورة · {accounts.length} حساب) ومزامنتها فور التسجيل
            </p>

            {cloudError && (
              <div
                role="alert"
                className="mt-3 p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-xs font-bold text-rose-700 dark:text-rose-300 text-right"
              >
                {cloudError}
              </div>
            )}
          </div>

          {/* Key Guarantees Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                <Globe className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>مزامنة فورية من أي مكان</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                أي جهاز يسجل الدخول بنفس الحساب (Google أو Facebook) يقرأ ويحدث نفس الفواتير والأصناف لحظياً.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                <Database className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>استمرارية دون إنترنت</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                يعمل النظام محلياً دون توقف عند انقطاع الشبكة ويرفع العمليات آلياً فور الاتصال.
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1">
              <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                <ShieldCheck className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <span>عزل تام لكل تاجر (UID)</span>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                بيانات كل متجر معزولة برقم تعريف مستقل ولا يمكن لأي تاجر آخر الوصول إليها.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Google Account Card (Clean Google Account UI style) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-xs">
            {/* Top Identity Row */}
            <div className="p-5 sm:p-6 bg-slate-50/70 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <button
                  type="button"
                  onClick={() => openModal('personalAccount')}
                  title="اضغط لإدارة الحساب الشخصي وتغيير الاسم أو الصورة"
                  aria-label="تعديل الملف الشخصي"
                  className="relative group rounded-full cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                >
                  {effectiveAvatarUrl && !avatarFailed ? (
                    <img
                      src={effectiveAvatarUrl}
                      alt={effectiveDisplayName || 'صورة حساب Google'}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-16 h-16 rounded-full object-cover border-2 border-white dark:border-slate-700 shadow-sm"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-teal-600 text-white flex items-center justify-center text-xl font-black border-2 border-white dark:border-slate-700 shadow-sm">
                      {userInitial}
                    </div>
                  )}
                  <span className="absolute -bottom-0.5 -left-0.5 w-6 h-6 rounded-full bg-slate-900 dark:bg-teal-600 text-white border-2 border-white dark:border-slate-800 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                    <Camera className="w-3 h-3" />
                  </span>
                </button>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white truncate">
                      {effectiveDisplayName}
                    </h3>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-bold text-slate-700 dark:text-slate-200">
                      {activeAuthProvider === 'facebook' ? (
                        <FacebookLogoSvg />
                      ) : (
                        <GoogleLogoSvg />
                      )}
                      <span>مزود الدخول: {providerLabel}</span>
                    </span>
                    <span className={`text-xs font-bold ${subMeta.textClass}`}>
                      · {subMeta.label}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300 truncate font-mono" dir="ltr">
                    {firebaseUser.email || 'حساب موثق بدون بريد ظاهر'}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 pt-0.5">
                    <span className="font-mono tabular-nums">
                      UID: {firebaseUser.uid.slice(0, 12)}
                    </span>
                    <span>المتجر: {storeSettings.storeName || 'تاجر سوفت'}</span>
                    <span>
                      الحالة: {isCloudAuthTrusted(firebaseUser) ? 'نشط للمزامنة والنسخ السحابي' : 'محلي'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Cloud Sync Live Summary */}
              <div className="text-right sm:text-left space-y-1">
                <div className={`text-xs font-black flex items-center gap-1.5 ${syncStatusSummary.colorClass}`}>
                  {isSyncing ? (
                    <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  ) : syncStatusSummary.isOffline ? (
                    <WifiOff className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{syncStatusSummary.label}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  آخر تحديث: {lastSynced}
                </div>
              </div>
            </div>

            {/* Subscription & Cloud Metrics Grid */}
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 border-b border-slate-200 dark:border-slate-800">
              <div className={`p-3.5 rounded-xl border ${subMeta.borderClass}`}>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  حالة الاشتراك ({planNameLabel})
                </div>
                <div className={`text-sm font-black mt-0.5 ${subMeta.textClass}`}>
                  {subMeta.label}
                </div>
                <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 tabular-nums flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>ينتهي: {subscription.expiresAt} ({subscriptionDaysRemaining} يوم)</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  البيانات المتزامنة سحابياً
                </div>
                <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {(cloudCounts?.itemsCount ?? products.length)} صنف · {(cloudCounts?.invoicesCount ?? invoices.length)} فاتورة
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  الحد الأقصى للأجهزة: {subscription.maxDevices} جهاز
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  عملة الاشتراك والفوترة
                </div>
                <div className="mt-1.5 flex items-center gap-1">
                  {(['YER', 'SAR', 'USD'] as const).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => updateSubscriptionCurrency(code)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                        subscription.currencyCode === code
                          ? 'bg-teal-600 text-white'
                          : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {CURRENCY_META[code].symbol}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  آخر نسخة احتياطية للحساب
                </div>
                <div className="text-xs font-black text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {cloudBackupInfo?.backupAt
                    ? formatShortDateTime(cloudBackupInfo.backupAt)
                    : 'لم تُحفظ نسخة بعد'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 truncate">
                  جهازك: {lanConfig.deviceName}
                </div>
              </div>
            </div>

            {/* Automatic Subscription Check Warning / Renewal Box */}
            {(subscription.status === 'expired' ||
              subscription.status === 'pending' ||
              subscriptionCheckMessage ||
              showRenewalOptions) && (
              <div className="p-4 sm:p-5 bg-rose-50/60 dark:bg-rose-950/20 border-b border-rose-200 dark:border-rose-900/50 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-xs">
                    <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-black text-rose-900 dark:text-rose-200">
                        {subscription.status === 'expired'
                          ? 'انتهت صلاحية الاشتراك — تم إيقاف المزامنة السحابية مؤقتاً'
                          : subscription.status === 'pending'
                          ? 'حساب الاشتراك بانتظار التفعيل'
                          : 'إدارة وتجديد اشتراك المتجر'}
                      </div>
                      <p className="text-[11px] text-rose-800/90 dark:text-rose-300/90 mt-0.5">
                        {subscriptionCheckMessage ||
                          'يمكنك تجديد الباقة فورياً بالريال اليمني أو السعودي أو الدولار لاستئناف العمل عبر الإنترنت ومن خارج البلد.'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowRenewalOptions((v) => !v)}
                    className="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {showRenewalOptions ? 'إخفاء خيارات التجديد' : 'تجديد / تفعيل الباقة الآن'}
                  </button>
                </div>

                {showRenewalOptions && (
                  <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {QUICK_PLANS.map((plan) => {
                        const active = selectedPlan === plan.id;
                        const price = plan.prices[subscription.currencyCode];
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => setSelectedPlan(plan.id)}
                            className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                              active
                                ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/30'
                                : 'border-slate-200 dark:border-slate-700 hover:border-teal-400'
                            }`}
                          >
                            <div className="text-xs font-black text-slate-900 dark:text-white">
                              {plan.label}
                            </div>
                            <div className="text-sm font-black text-teal-700 dark:text-teal-300 mt-1 tabular-nums">
                              {price.toLocaleString('en-US')} {CURRENCY_META[subscription.currencyCode].symbol}
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <input
                        type="text"
                        value={activationCodeInput}
                        onChange={(e) => setActivationCodeInput(e.target.value)}
                        placeholder="كود التفعيل / مرجع التحويل (اختياري للتفعيل الفوري)"
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleQuickRenew}
                        disabled={isRenewing}
                        className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        {isRenewing ? 'جارِ التفعيل...' : 'اعتماد وتفعيل الاشتراك'}
                      </button>
                      {onSwitchSection && (
                        <button
                          type="button"
                          onClick={() => onSwitchSection('network_subscriptions')}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <span>عرض كافة الباقات</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Auto vs Manual Sync Mode Bar */}
            <div className="p-4 sm:px-5 bg-slate-50/70 dark:bg-slate-800/30 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Cloud className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>وضع المزامنة السحابية (تلقائي / يدوي)</span>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {subscription.autoCloudSync
                    ? 'تلقائي: يتم رفع ومطابقة التغييرات سحابياً فور حفظ أي فاتورة أو سند.'
                    : 'يدوي: يعمل الجهاز محلياً ويتم الرفع فقط عند الضغط على "مزامنة البيانات الآن".'}
                </p>
              </div>
              <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 gap-1">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await toggleAutoCloudSync(true);
                    onNotify(res.message);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    subscription.autoCloudSync
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  تلقائي
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await toggleAutoCloudSync(false);
                    onNotify(res.message);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                    !subscription.autoCloudSync
                      ? 'bg-slate-900 dark:bg-amber-600 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  يدوي
                </button>
              </div>
            </div>

            {/* Quick Account Actions Footer */}
            <div className="p-4 sm:p-5 space-y-3 bg-white dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openModal('personalAccount')}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white text-xs font-bold border border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <UserCheck className="w-4 h-4 text-teal-400" />
                    <span>إدارة الحساب الشخصي</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualSyncNow}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
                    <span>مزامنة البيانات الآن</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleManualCloudBackup}
                    disabled={isBackingUpCloud}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <UploadCloud className="w-4 h-4" />
                    <span>{isBackingUpCloud ? 'جارٍ الرفع...' : 'حفظ نسخة سحابية الآن'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowDevicesAndUsers((v) => !v)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      showDevicesAndUsers
                        ? 'border-slate-900 dark:border-teal-500 bg-slate-900 dark:bg-teal-950/50 text-white'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-500'
                    }`}
                  >
                    <Users className="w-4 h-4" />
                    <span>الأجهزة والمستخدمون</span>
                  </button>

                  {onSwitchSection && (
                    <button
                      type="button"
                      onClick={() => onSwitchSection('backup_restore')}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs font-bold text-emerald-800 dark:text-emerald-200 hover:border-emerald-500 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      <span>النسخ الاحتياطي والاستعادة</span>
                    </button>
                  )}

                  {onSwitchSection && (
                    <button
                      type="button"
                      onClick={() => onSwitchSection('network_subscriptions')}
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Wifi className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>إعدادات Wi-Fi والباقات</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={async () => {
                    await signOutGoogle();
                    onNotify('تم تسجيل الخروج الآمن — بياناتك المحلية محفوظة على الجهاز.');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-950/50 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                  <span>تسجيل الخروج الآمن</span>
                </button>
              </div>

              {/* Quick Provider Switch Bar */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                  <Repeat className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                  <span>إضافة حساب Google جديد أو التبديل إلى Facebook دون فقدان البيانات المحلية:</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAddGoogleAccount}
                    disabled={isSyncing || isAddingGoogle}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-teal-300 dark:border-teal-700 bg-teal-50/70 dark:bg-teal-950/30 hover:border-teal-500 text-xs font-bold text-teal-800 dark:text-teal-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <GoogleLogoSvg />
                    <span>{isAddingGoogle ? 'جارٍ الإضافة...' : 'إضافة حساب Google'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchAuthAccount('facebook')}
                    disabled={isSyncing}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 dark:border-blue-800/70 bg-blue-50/70 dark:bg-blue-950/30 hover:border-blue-500 text-xs font-bold text-blue-800 dark:text-blue-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    <FacebookLogoSvg />
                    <span>تبديل إلى حساب Facebook</span>
                  </button>
                </div>
              </div>
            </div>

            {cloudError && (
              <div className="px-5 pb-4 text-xs font-bold text-rose-600 dark:text-rose-400">
                {cloudError}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Multi-Google Accounts Manager (Always Accessible in Account Settings) */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 sm:p-5 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <GoogleLogoSvg />
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                حسابات Google المضافة ({linkedGoogleAccounts.length})
              </h3>
              {firebaseUser && activeAuthProvider === 'google' && (
                <span className="px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  الحساب النشط للمزامنة والنسخ: {firebaseUser.email || firebaseUser.displayName}
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أضف أكثر من حساب Google وبدّل بينها بسلاسة؛ الحساب المحدد بحالة <strong>نشط</strong> هو الحساب المعتمد تلقائياً للنسخ الاحتياطي السحابي والمزامنة.
            </p>
          </div>

          <button
            type="button"
            onClick={handleAddGoogleAccount}
            disabled={isSyncing || isAddingGoogle}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{isAddingGoogle ? 'جارٍ فتح نافذة Google...' : 'إضافة حساب Google'}</span>
          </button>
        </div>

        {linkedGoogleAccounts.length === 0 ? (
          <div className="p-5 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 text-center space-y-2">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
              لم تتم إضافة أي حسابات Google في القائمة بعد
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
              اضغط على زر <strong>«إضافة حساب Google»</strong> لاختيار حسابك عبر مصادقة Google الآمنة، وسيظهر هنا فوراً مع إمكانية التبديل والنسخ الاحتياطي المباشر.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {linkedGoogleAccounts.map((acc) => {
              const isActive = Boolean(
                firebaseUser &&
                  activeAuthProvider === 'google' &&
                  firebaseUser.uid === acc.uid
              );
              const isBusy = pendingAccountUid === acc.uid;
              const isConfirmingRemove = confirmRemoveUid === acc.uid;
              const initial = (acc.displayName || acc.email || 'G').trim().charAt(0).toUpperCase();

              return (
                <div
                  key={acc.uid}
                  className={`rounded-xl border p-3.5 sm:p-4 transition-colors ${
                    isActive
                      ? 'border-teal-500 dark:border-teal-600 bg-teal-50/40 dark:bg-teal-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {acc.photoURL ? (
                        <img
                          src={acc.photoURL}
                          alt={acc.displayName}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-slate-900 dark:bg-teal-700 text-white flex items-center justify-center text-sm font-black shrink-0">
                          {initial}
                        </div>
                      )}

                      <div className="min-w-0 space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                            {acc.displayName}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${
                              isActive
                                ? 'border-emerald-300 dark:border-emerald-700 bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {isActive ? 'نشط' : 'غير نشط'}
                          </span>
                        </div>

                        <div
                          dir="ltr"
                          className="text-xs font-mono text-slate-600 dark:text-slate-300 truncate text-right"
                        >
                          {acc.email}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums pt-0.5">
                          <span>
                            آخر مزامنة: {formatShortDateTime(acc.lastSyncedAt)}
                          </span>
                          <span>
                            آخر نسخة احتياطية: {formatShortDateTime(acc.lastBackupAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {!isActive ? (
                        <button
                          type="button"
                          onClick={() => handleSwitchGoogleAccount(acc.uid)}
                          disabled={isSyncing || isBusy}
                          className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                        >
                          <Repeat className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                          <span>{isBusy ? 'جارٍ التبديل...' : 'تبديل وتنشيط'}</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-teal-200 dark:border-teal-800 bg-white dark:bg-slate-900 text-[11px] font-bold text-teal-700 dark:text-teal-300 whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>مرتبط بالنسخ والمزامنة</span>
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => handleBackupToGoogleAccount(acc.uid)}
                        disabled={isSyncing || isBusy}
                        className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <UploadCloud className="w-3.5 h-3.5 shrink-0" />
                        <span>{isActive ? 'نسخ سحابي الآن' : 'تنشيط ونسخ احتياطي'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setConfirmRemoveUid((prev) => (prev === acc.uid ? null : acc.uid))
                        }
                        disabled={isBusy}
                        className="inline-flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-xl border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 hover:bg-rose-50 dark:hover:bg-rose-950/30 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>إزالة</span>
                      </button>
                    </div>
                  </div>

                  {isConfirmingRemove && (
                    <div
                      role="alertdialog"
                      aria-label="تأكيد إزالة حساب Google"
                      className="mt-3 p-3.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/80 dark:bg-rose-950/30 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-2 text-xs text-rose-900 dark:text-rose-200">
                        <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <div className="font-black">
                            تأكيد إزالة حساب Google ({acc.email})
                          </div>
                          <p className="text-[11px] text-rose-800/90 dark:text-rose-300/90 mt-0.5">
                            {isActive
                              ? 'هذا الحساب نشط حالياً — ستتم إزالته وتسجيل الخروج السحابي مع الحفاظ الكامل على جميع بيانات متجرك المحلية.'
                              : 'سيتم حذف هذا الحساب من قائمة الحسابات المضافة دون التأثير على بيانات متجرك المحلية.'}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmRemoveUid(null)}
                          disabled={isBusy}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer"
                        >
                          إلغاء
                        </button>
                        <button
                          type="button"
                          onClick={() => handleConfirmRemoveGoogleAccount(acc.uid)}
                          disabled={isBusy}
                          className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                        >
                          {isBusy ? 'جارٍ الإزالة...' : 'تأكيد الإزالة'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Production Activation Guide for Firebase & Meta for Developers */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowDeployGuide((v) => !v)}
          className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-right hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-slate-100">
            <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>إعدادات التفعيل عند النشر (Firebase & Meta for Developers)</span>
          </div>
          <ChevronDown
            className={`w-4 h-4 text-slate-400 transition-transform ${
              showDeployGuide ? 'rotate-180' : ''
            }`}
          />
        </button>

        {showDeployGuide && (
          <div className="px-5 pb-5 pt-2 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              عند نشر التطبيق على نطاق رسمي، تأكد من إتمام الخطوات التالية لتعمل نوافذ الدخول عبر <strong>Facebook</strong> و<strong>Google</strong> مباشرةً:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="font-black text-slate-900 dark:text-white">
                  1. رابط إعادة التوجيه في Meta for Developers (OAuth Redirect URI)
                </div>
                <div className="flex items-center gap-2">
                  <code
                    dir="ltr"
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-teal-700 dark:text-teal-300 truncate"
                  >
                    {fbRedirectUri}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyText(fbRedirectUri, 'رابط OAuth Redirect URI')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white text-[11px] font-bold cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ</span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  أضف هذا الرابط داخل Facebook Login &gt; Settings &gt; Valid OAuth Redirect URIs ثم فعّل التطبيق إلى Live Mode مع صلاحيتي <code>email</code> و<code>public_profile</code>.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="font-black text-slate-900 dark:text-white">
                  2. ربط App ID &amp; Secret والنطاقات المصرح بها في Firebase
                </div>
                <ul className="space-y-1 text-[11px] text-slate-600 dark:text-slate-300 list-disc list-inside">
                  <li>
                    المشروع: <span className="font-mono font-bold">{FIREBASE_PUBLIC_META.projectId}</span>
                  </li>
                  <li>
                    في <strong>Authentication &gt; Sign-in method</strong> فعّل <strong>Facebook</strong> وألصق <strong>App ID</strong> و<strong>App Secret</strong>.
                  </li>
                  {currentHost && (
                    <li>
                      أضف النطاق الحالي <code className="font-mono">{currentHost}</code> ونطاق الإنتاج في <strong>Authorized domains</strong>.
                    </li>
                  )}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Sub-Users & Store Devices Permission Section */}
      {showDevicesAndUsers && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <UserCog className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>المستخدمون الفرعيون وأجهزة المتجر</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                إضافة بائعين أو أمناء مخازن أو محاسبين ومدراء ضمن حساب التاجر وتحديد صلاحياتهم ومزامنتها عبر الأجهزة
              </p>
            </div>
            {onSwitchSection && (
              <button
                type="button"
                onClick={() => onSwitchSection('admin_center')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                <span>صلاحيات وتفاصيل العمل الكاملة</span>
              </button>
            )}
          </div>

          {/* Add Sub-User / Device Form */}
          <form
            onSubmit={handleAddSubUser}
            className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم الموظف / المستخدم الفرعي
                </label>
                <input
                  type="text"
                  value={newFullName}
                  onChange={(e) => setNewFullName(e.target.value)}
                  placeholder="مثال: أحمد الكاشير"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الدور الوظيفي (الصلاحية)
                </label>
                <select
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as StaffRoleKey)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="admin">مدير (صلاحية كاملة)</option>
                  <option value="cashier">بائع / كاشير</option>
                  <option value="warehouse_keeper">أمين مخزن</option>
                  <option value="accountant">محاسب</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم المستخدم / الجهاز
                </label>
                <input
                  type="text"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder="مثال: pos-2"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                  رمز الدخول السريع (PIN)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                  placeholder="1234"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={alsoRegisterDevice}
                  onChange={(e) => setAlsoRegisterDevice(e.target.checked)}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>تسجيل جهاز مخصص لهذا المستخدم في شبكة المتجر</span>
              </label>

              {alsoRegisterDevice && (
                <input
                  type="text"
                  value={newDeviceLabel}
                  onChange={(e) => setNewDeviceLabel(e.target.value)}
                  placeholder="اسم الجهاز (مثال: تابلت المستودع)"
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-white"
                />
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>إضافة مستخدم فرعي</span>
              </button>
            </div>
          </form>

          {/* Sub-Users List */}
          <div className="space-y-2.5">
            <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
              قائمة المستخدمين الفرعيين ({systemUsers.length})
            </div>

            {systemUsers.length === 0 ? (
              <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                لا يوجد مستخدمون فرعيون مضافون حالياً — يمكنك إضافة بائع أو أمين مخزن أو مدير من النموذج أعلاه.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                {systemUsers.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                        <span>{u.fullName}</span>
                        <span className="text-[11px] font-mono text-slate-400">@{u.username}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {u.jobTitle || ROLE_LABELS[u.baseRole]} · الحالة:{' '}
                        <span
                          className={
                            u.status === 'active'
                              ? 'text-emerald-600 dark:text-emerald-400 font-bold'
                              : 'text-rose-600 dark:text-rose-400 font-bold'
                          }
                        >
                          {u.status === 'active' ? 'نشط' : 'موقوف'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={u.baseRole}
                        onChange={(e) => {
                          const nextRole = e.target.value as StaffRoleKey;
                          updateSystemUser({
                            ...u,
                            baseRole: nextRole,
                            permissions: buildPermissionsForRole(nextRole),
                          });
                          onNotify(`تم تحديث دور "${u.fullName}" إلى ${ROLE_LABELS[nextRole]}.`);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-bold text-slate-800 dark:text-slate-100"
                      >
                        <option value="admin">مدير</option>
                        <option value="cashier">بائع</option>
                        <option value="warehouse_keeper">أمين مخزن</option>
                        <option value="accountant">محاسب</option>
                      </select>

                      <button
                        type="button"
                        onClick={() => toggleSystemUserStatus(u.id)}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        {u.status === 'active' ? 'إيقاف' : 'تفعيل'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          deleteSystemUser(u.id);
                          onNotify(`تم حذف المستخدم "${u.fullName}".`);
                        }}
                        aria-label={`حذف ${u.fullName}`}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Settings PIN Protection Quick Switch */}
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-black text-slate-900 dark:text-white">
                  قفل الإعدادات وإدارة الحساب برمز أمان (PIN)
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  يحمي هذا الخيار شاشة الإعدادات وتعديل الحساب من دخول الموظفين أو البائعين دون رمز المدير.
                </p>
              </div>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-200 cursor-pointer shrink-0">
              <input
                type="checkbox"
                checked={Boolean(storeSettings.settingsPinLockEnabled)}
                onChange={(e) => {
                  updateStoreSettings({ settingsPinLockEnabled: e.target.checked });
                  onNotify(
                    e.target.checked
                      ? 'تم تفعيل قفل الإعدادات برمز الأمان PIN بنجاح.'
                      : 'تم تعطيل قفل الإعدادات برمز الأمان.'
                  );
                }}
                className="w-4 h-4 accent-teal-600 rounded"
              />
              <span>{storeSettings.settingsPinLockEnabled ? 'مفعّل' : 'غير مفعّل'}</span>
            </label>
          </div>

          {/* Connected Devices / Active Sessions Quick List */}
          {networkDevices.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>الجلسات والأجهزة النشطة على الحساب ({networkDevices.length})</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {networkDevices.map((dev) => (
                  <div
                    key={dev.id}
                    className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {dev.deviceName}
                        {dev.id === lanConfig.deviceId ? ' (هذا الجهاز)' : ''}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {dev.roleMode === 'primary' ? 'رئيسي' : 'فرعي'} ·{' '}
                        {dev.lastSyncAt
                          ? new Date(dev.lastSyncAt).toLocaleTimeString('ar-YE', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : dev.localAddress || 'Cloud/Wi-Fi'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await revokeDeviceSession(dev.id);
                          onNotify(res.message);
                        }}
                        className="px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 text-[10px] font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer whitespace-nowrap"
                      >
                        تسجيل خروج هذا الجهاز
                      </button>
                      <button
                        type="button"
                        onClick={() => removeNetworkDevice(dev.id)}
                        aria-label={`إزالة ${dev.deviceName}`}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
