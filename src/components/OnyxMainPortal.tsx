import React, { useEffect, useState } from 'react';
import {
  FilePlus2,
  Save,
  FileEdit,
  Trash2,
  Search,
  Printer,
  HelpCircle,
  LogOut,
  Monitor,
  Smartphone,
  Building2,
  Calendar,
  User,
  Lock,
  CheckCircle2,
  Settings,
  LogIn,
  FolderTree,
  ChevronDown,
  ChevronUp,
  BadgePercent,
  Coins,
  GitBranch,
  Headphones,
  RefreshCw,
  Info,
  X,
  Plus,
  Briefcase,
  ShieldCheck,
  Database,
  Sparkles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OnyxTreeMenu } from './OnyxTreeMenu';

const APP_VERSION_LABEL = 'v5.2.1';

/** Stylized Tajer Soft wordmark matching the attached Onyx ERP reference */
const TajerSoftWordmark: React.FC<{ size?: 'sm' | 'lg' }> = ({ size = 'lg' }) => {
  const isSmall = size === 'sm';
  return (
    <span
      dir="ltr"
      className={`inline-flex items-baseline font-black tracking-tight select-none leading-none ${
        isSmall ? 'text-base sm:text-lg' : 'text-4xl sm:text-6xl'
      }`}
    >
      <span className="text-[#0D3B56] dark:text-slate-100">TAJER</span>
      <span className="inline-block w-[0.22em]" aria-hidden="true" />
      <span className="relative inline-flex items-baseline text-[#C81E2B] dark:text-rose-400">
        <span className="relative">S</span>
        <span>OFT</span>
      </span>
    </span>
  );
};

export const OnyxMainPortal: React.FC = () => {
  const {
    openWorkspaceNode,
    openModal,
    storeSettings,
    updateStoreSettings,
    companies,
    activeCompany,
    switchCompanyProfile,
    branches,
    activeBranch,
    switchActiveBranch,
    systemUsers,
    securitySettings,
    switchActiveSystemUser,
    switchActiveRole,
    currentRolePermissions,
    firebaseUser,
    linkedGoogleAccounts,
    addGoogleAccount,
    switchToGoogleAccount,
    signInWithGoogle,
    signInWithFacebook,
    effectiveDisplayName,
    effectiveAvatarUrl,
    isOnline,
    isSyncing,
    cloudSyncStatus,
    saveCloudBackupNow,
    refreshCloudWorkspaceNow,
    lockApp,
    products,
    invoices,
    vouchers,
    currencies,
    selectedCurrency,
    isDesktopViewportMode,
    toggleViewportMode,
    isDesktopTreeOpen,
    toggleDesktopTree,
    shouldFocusMobileTree,
    setShouldFocusMobileTree,
    setIsDbModalOpen,
    fkReport,
    setIsAiAssistantOpen,
  } = useApp();

  const [sessionModalOpen, setSessionModalOpen] = useState(false);
  const [aboutModalOpen, setAboutModalOpen] = useState(false);
  const [mobileTreeOpen, setMobileTreeOpen] = useState(false);

  useEffect(() => {
    if (shouldFocusMobileTree && !isDesktopViewportMode) {
      setMobileTreeOpen(true);
      setShouldFocusMobileTree(false);
    }
  }, [shouldFocusMobileTree, isDesktopViewportMode, setShouldFocusMobileTree]);
  const [pinInput, setPinInput] = useState('');
  const [portalNotice, setPortalNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [authFeedback, setAuthFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [oauthBusy, setOauthBusy] = useState<'google' | 'add_google' | 'facebook' | null>(null);

  const activeFiscalYear = storeSettings.activeFiscalYear || String(new Date().getFullYear());
  const fiscalYears = ['2024', '2025', '2026', '2027', '2028'];
  if (!fiscalYears.includes(activeFiscalYear)) {
    fiscalYears.unshift(activeFiscalYear);
  }

  const activeUserLabel = currentRolePermissions.name.split('(')[0].trim() || 'مدير النظام العام';
  const activeBranchCount = branches.filter((b) => b.isActive !== false).length;
  const activeCurrencyObj = currencies.find((c) => c.code === selectedCurrency) || currencies[0];

  const syncStatusText = !isOnline
    ? 'عمل محلي (غير متصل)'
    : isSyncing
    ? 'جاري المزامنة...'
    : cloudSyncStatus === 'synced' && firebaseUser
    ? 'متصل سحابياً'
    : 'جاهز للعمل المباشر';

  const showNotice = (ok: boolean, text: string) => {
    setPortalNotice({ ok, text });
    window.setTimeout(() => {
      setPortalNotice((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  };

  const handleSaveAction = async () => {
    if (firebaseUser && isOnline) {
      const res = await saveCloudBackupNow();
      showNotice(res.ok, res.message);
    } else {
      updateStoreSettings({ lastBackupDate: new Date().toLocaleString('ar-YE') });
      showNotice(true, 'تم حفظ بيانات الجلسة والإعدادات محلياً بنجاح.');
    }
  };

  const handleSystemUpdateCheck = async () => {
    if (firebaseUser && isOnline) {
      const res = await refreshCloudWorkspaceNow();
      showNotice(res.ok, res.ok ? `النظام محدّث (${APP_VERSION_LABEL}) — تمت المزامنة.` : res.message);
    } else {
      showNotice(true, `تاجر سوفت يعمل بأحدث إصدار متكامل (${APP_VERSION_LABEL}).`);
    }
  };

  const handleUserChange = (val: string) => {
    setAuthFeedback(null);
    if (val === '__admin__') {
      const ok = switchActiveRole('admin', pinInput);
      if (ok) {
        setPinInput('');
        setAuthFeedback({ ok: true, text: 'تم التبديل إلى حساب المدير العام.' });
      } else {
        setAuthFeedback({
          ok: false,
          text: 'أدخل رمز PIN المدير أولاً ثم اختر الحساب.',
        });
      }
      return;
    }
    const res = switchActiveSystemUser(val, pinInput);
    setAuthFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPinInput('');
  };

  const handleBranchChange = (branchId: string) => {
    if (branchId === activeBranch.id) return;
    const res = switchActiveBranch(branchId, pinInput);
    setAuthFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPinInput('');
  };

  const handleGoogleLogin = async () => {
    setOauthBusy('google');
    setAuthFeedback(null);
    try {
      await signInWithGoogle();
      setAuthFeedback({ ok: true, text: 'تم تسجيل الدخول وربط حساب Google بنجاح.' });
    } catch {
      setAuthFeedback({ ok: false, text: 'تعذر إكمال تسجيل الدخول عبر Google.' });
    } finally {
      setOauthBusy(null);
    }
  };

  const handleAddGoogleAccount = async () => {
    setOauthBusy('add_google');
    setAuthFeedback(null);
    try {
      const res = await addGoogleAccount();
      setAuthFeedback({ ok: res.ok, text: res.message });
    } catch {
      setAuthFeedback({ ok: false, text: 'تعذر إضافة حساب Google إضافي.' });
    } finally {
      setOauthBusy(null);
    }
  };

  const handleFacebookLogin = async () => {
    setOauthBusy('facebook');
    setAuthFeedback(null);
    try {
      await signInWithFacebook();
      setAuthFeedback({ ok: true, text: 'تم تسجيل الدخول عبر Facebook بنجاح.' });
    } catch {
      setAuthFeedback({ ok: false, text: 'تعذر إكمال تسجيل الدخول عبر Facebook.' });
    } finally {
      setOauthBusy(null);
    }
  };

  // Exact 8 Onyx ERP Toolbar Operations matching the screenshot
  const erpCommandButtons: Array<{
    id: string;
    label: string;
    icon: React.ElementType;
    iconColor: string;
    onClick: () => void;
  }> = [
    {
      id: 'cmd-new',
      label: 'جديد',
      icon: FilePlus2,
      iconColor: 'text-amber-600 dark:text-amber-400',
      onClick: () =>
        openWorkspaceNode({
          id: 'sales:new',
          label: 'فواتير المبيعات',
          tab: 'sales',
          treeNodeId: 'sales:new',
          subConfig: { salesSubView: 'new' },
        }),
    },
    {
      id: 'cmd-save',
      label: 'حفظ',
      icon: Save,
      iconColor: 'text-indigo-700 dark:text-indigo-400',
      onClick: () => {
        void handleSaveAction();
      },
    },
    {
      id: 'cmd-edit',
      label: 'تعديل',
      icon: FileEdit,
      iconColor: 'text-sky-700 dark:text-sky-400',
      onClick: () =>
        openWorkspaceNode({
          id: 'setup:identity',
          label: 'بيانات النشاط',
          tab: 'store_identity',
          treeNodeId: 'setup:identity',
        }),
    },
    {
      id: 'cmd-delete',
      label: 'حذف',
      icon: Trash2,
      iconColor: 'text-slate-600 dark:text-slate-300',
      onClick: () =>
        openWorkspaceNode({
          id: 'sales:all_invoices',
          label: 'أرشيف كافة الفواتير',
          tab: 'invoices',
          treeNodeId: 'sales:all_invoices',
        }),
    },
    {
      id: 'cmd-query',
      label: 'استعلام',
      icon: Search,
      iconColor: 'text-teal-700 dark:text-teal-400',
      onClick: () => openModal('globalSearch'),
    },
    {
      id: 'cmd-print',
      label: 'طباعة',
      icon: Printer,
      iconColor: 'text-slate-700 dark:text-slate-200',
      onClick: () => openModal('bluetoothPrinter'),
    },
    {
      id: 'cmd-help',
      label: 'مساعدة',
      icon: HelpCircle,
      iconColor: 'text-[#0D3B56] dark:text-sky-400',
      onClick: () =>
        openWorkspaceNode({
          id: 'extras:support',
          label: 'الدعم الفني والتعليمات',
          tab: 'settings',
          treeNodeId: 'extras:support',
          subConfig: { settingsSection: 'support' },
        }),
    },
    {
      id: 'cmd-exit',
      label: 'خروج',
      icon: LogOut,
      iconColor: 'text-rose-600 dark:text-rose-400',
      onClick: () => {
        if (securitySettings.pinEnabled) {
          lockApp();
        } else {
          setSessionModalOpen(true);
        }
      },
    },
  ];

  // Exact 6 Left Quick-Access Dock items matching the screenshot
  const leftSidebarItems: Array<{
    id: string;
    label: string;
    detail?: string;
    icon: React.ElementType;
    onClick: () => void;
  }> = [
    {
      id: 'left-tax',
      label: 'الرقم الضريبي',
      detail: storeSettings.vatNumber ? storeSettings.vatNumber : undefined,
      icon: BadgePercent,
      onClick: () =>
        openWorkspaceNode({
          id: 'setup:identity',
          label: 'بيانات النشاط والهوية الضريبية',
          tab: 'store_identity',
          treeNodeId: 'setup:identity',
        }),
    },
    {
      id: 'left-currency',
      label: 'العملة الأساسية',
      detail: activeCurrencyObj?.code,
      icon: Coins,
      onClick: () => openModal('quickExchangeRate'),
    },
    {
      id: 'left-branches',
      label: 'الفروع النشطة',
      detail: String(activeBranchCount),
      icon: GitBranch,
      onClick: () =>
        openWorkspaceNode({
          id: 'setup:branches',
          label: 'إدارة الفروع والربط السحابي',
          tab: 'settings',
          treeNodeId: 'setup:branches',
          subConfig: { settingsSection: 'branches' },
        }),
    },
    {
      id: 'left-ai-assistant',
      label: 'مساعد الذكاء الاصطناعي',
      detail: 'Gemini',
      icon: Sparkles,
      onClick: () => setIsAiAssistantOpen(true),
    },
    {
      id: 'left-support',
      label: 'دعم فني',
      icon: Headphones,
      onClick: () =>
        openWorkspaceNode({
          id: 'extras:support',
          label: 'الدعم الفني وتعليمات النظام',
          tab: 'settings',
          treeNodeId: 'extras:support',
          subConfig: { settingsSection: 'support' },
        }),
    },
    {
      id: 'left-updates',
      label: 'تحديثات النظام',
      detail: APP_VERSION_LABEL,
      icon: RefreshCw,
      onClick: () => {
        void handleSystemUpdateCheck();
      },
    },
    {
      id: 'left-about',
      label: 'حول النظام',
      icon: Info,
      onClick: () => setAboutModalOpen(true),
    },
  ];

  return (
    <section
      aria-label="الواجهة الرئيسية لنظام تاجر سوفت المتكامل"
      className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xs overflow-hidden"
    >
      {/* 1. شريط عنوان النافذة العلوي + أزرار الجلسة والشاشة العريضة */}
      <div className="bg-slate-100 dark:bg-slate-900 border-b border-slate-300 dark:border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <img
            src={storeSettings.logoUrl || '/icon-192.png'}
            alt="تاجر سوفت"
            className="w-5 h-5 rounded-sm object-cover shrink-0 bg-[#0E5A44]"
          />
          <span className="font-extrabold text-slate-800 dark:text-slate-100 truncate">
            نظام تاجر سوفت المتكامل للأعمال - [الشاشة الرئيسية]
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {(isDesktopViewportMode || (typeof window !== 'undefined' && window.innerWidth >= 1024)) &&
            !isDesktopTreeOpen && (
              <button
                type="button"
                onClick={toggleDesktopTree}
                className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] rounded-lg border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/40 text-[#0E5A44] dark:text-emerald-300 text-[11px] font-bold cursor-pointer whitespace-nowrap"
              >
                <FolderTree className="w-3.5 h-3.5 shrink-0" />
                <span>إظهار الشجرة</span>
              </button>
            )}

          <button
            type="button"
            onClick={() => setSessionModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-[#0D3B56] text-[11px] font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap"
          >
            <LogIn className="w-3.5 h-3.5 text-[#0E5A44] dark:text-emerald-400 shrink-0" />
            <span>
              {firebaseUser ? effectiveDisplayName : 'تسجيل الدخول / الجلسة'}
            </span>
          </button>

          <button
            type="button"
            onClick={toggleViewportMode}
            className={`inline-flex items-center gap-1.5 px-2.5 min-h-[34px] rounded-lg border text-[11px] font-extrabold transition-colors cursor-pointer whitespace-nowrap ${
              isDesktopViewportMode
                ? 'border-emerald-700 bg-[#0E5A44] text-white hover:bg-emerald-800'
                : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[#0D3B56] dark:text-sky-300 hover:border-[#0E5A44]'
            }`}
          >
            {isDesktopViewportMode ? (
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Monitor className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isDesktopViewportMode ? (
                'عرض جوال'
              ) : (
                <>
                  <span className="hidden sm:inline">عرض كمبيوتر / شاشة عريضة</span>
                  <span className="sm:hidden">شاشة عريضة</span>
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {/* 2. شريط الأدوات ومعلومات الجلسة وهوية TAJER SOFT */}
      <div className="bg-slate-50 dark:bg-slate-900/95 border-b border-slate-200 dark:border-slate-800 px-3 py-2 flex flex-wrap items-center justify-between gap-3">
        {/* أزرار العمليات الـ 8 (RTL Right) */}
        <div className="flex items-center gap-1 overflow-x-auto pb-0.5 sm:pb-0">
          {erpCommandButtons.map((cmd) => {
            const Icon = cmd.icon;
            return (
              <button
                key={cmd.id}
                type="button"
                onClick={cmd.onClick}
                className="min-w-[48px] min-h-[44px] px-2 py-1 rounded-lg border border-transparent hover:border-slate-300 dark:hover:border-slate-700 hover:bg-white dark:hover:bg-slate-800 flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
              >
                <Icon className={`w-4 h-4 shrink-0 ${cmd.iconColor}`} />
                <span className="whitespace-nowrap leading-none">{cmd.label}</span>
              </button>
            );
          })}
        </div>

        {/* معلومات الجلسة الوسطى (نص نظيف بدون كبسولات) */}
        <div className="hidden md:flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-200">
          <span className="tabular-nums">السنة المالية: {activeFiscalYear}</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span>
            الفرع: {activeBranch.code} {activeBranch.name}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span>المستخدم: {activeUserLabel}</span>
        </div>

        {/* شعار TAJER SOFT العلوي (RTL Left) */}
        <div className="shrink-0">
          <TajerSoftWordmark size="sm" />
        </div>
      </div>

      {/* إشعار تفاعلي عند الحفظ أو فحص التحديثات */}
      {portalNotice && (
        <div
          role="status"
          className={`px-4 py-2 border-b text-xs font-bold flex items-center justify-between gap-2 ${
            portalNotice.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200'
          }`}
        >
          <span>{portalNotice.text}</span>
          <button
            type="button"
            onClick={() => setPortalNotice(null)}
            className="p-0.5 rounded hover:bg-black/5 cursor-pointer"
            aria-label="إغلاق التنبيه"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 3. شجرة الأنظمة والوحدات في وضع الجوال (تفتح وتطوي بضغطة واحدة بدون حجب الشاشة) */}
      {!isDesktopViewportMode && (
        <div className="lg:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMobileTreeOpen((v) => !v)}
            className="w-full px-3.5 min-h-[44px] flex items-center justify-between gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-[#0D3B56] dark:text-sky-400 shrink-0" />
              <span>شجرة الأنظمة والوحدات</span>
            </span>
            <span className="inline-flex items-center gap-1 text-[#0E5A44] dark:text-emerald-400">
              <span>{mobileTreeOpen ? 'إغلاق الشجرة' : 'فتح الشجرة'}</span>
              {mobileTreeOpen ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </span>
          </button>

          {mobileTreeOpen && (
            <div className="border-t border-slate-200 dark:border-slate-800 max-h-[60vh] overflow-y-auto bg-white dark:bg-slate-900">
              <OnyxTreeMenu compactHeader onAfterSelect={() => setMobileTreeOpen(false)} />
            </div>
          )}
        </div>
      )}

      {/* 4. ساحة العمل الرئيسية: المساحة البيضاء بالوسط + القائمة الجانبية اليسرى */}
      <div
        className={`flex ${
          isDesktopViewportMode
            ? 'flex-row min-h-[540px]'
            : 'flex-col lg:flex-row lg:min-h-[520px]'
        }`}
      >
        {/* المساحة البيضاء المركزية النظيفة (مطابقة للصورة المرفقة) */}
        <div className="relative flex-1 min-w-0 bg-white dark:bg-slate-950 overflow-hidden flex flex-col justify-between p-6 sm:p-8 min-h-[340px] sm:min-h-[430px]">
          {/* تموجات الخطوط الفيروزية والزرقاء الناعمة أسفل الشاشة مع اللمسة الحمراء على الجانب */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden select-none"
          >
            {/* شبكة خطوط فيروزية/زرقاء انسيابية أسفل المساحة البيضاء */}
            <svg
              viewBox="0 0 1200 600"
              preserveAspectRatio="none"
              className="w-full h-full block"
            >
              <defs>
                <radialGradient id="tajerCenterGlow" cx="50%" cy="46%" r="55%">
                  <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
                  <stop offset="70%" stopColor="#F0F9FF" stopOpacity="0.35" />
                  <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.18" />
                </radialGradient>
              </defs>
              <rect width="1200" height="600" fill="url(#tajerCenterGlow)" className="dark:opacity-10" />

              {/* خطوط موجية فيروزية/زرقاء دقيقة متداخلة */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((idx) => {
                const offset = idx * 9;
                const opacity = Math.max(0.12, 0.42 - idx * 0.024);
                return (
                  <path
                    key={`cyan-${idx}`}
                    d={`M ${-60 + offset * 0.6},610 C ${240 + offset * 1.4},${320 + offset * 0.9} ${480 - offset * 0.9},${360 + offset * 1.3} ${920 + offset * 0.8},610`}
                    fill="none"
                    stroke="#0891B2"
                    strokeWidth="1.25"
                    strokeOpacity={opacity}
                  />
                );
              })}

              {/* قوس خطوط فيروزية عريضة متقاطعة من اليسار للأسفل */}
              {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => {
                const offset = idx * 11;
                const opacity = Math.max(0.1, 0.34 - idx * 0.025);
                return (
                  <path
                    key={`teal-${idx}`}
                    d={`M 0,${470 + offset * 0.6} C ${290 + offset},${550 - offset * 1.1} ${610 - offset * 0.8},${280 + offset * 1.2} 1020,610`}
                    fill="none"
                    stroke="#0EA5E9"
                    strokeWidth="1.15"
                    strokeOpacity={opacity}
                  />
                );
              })}

              {/* اللمسة الحمراء الخفيفة المتدرجة في الجانب الأيمن */}
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => {
                const offset = idx * 8;
                const opacity = Math.max(0.1, 0.34 - idx * 0.024);
                return (
                  <path
                    key={`rose-${idx}`}
                    d={`M ${1060 - offset * 0.9},0 C ${980 + offset * 1.1},170 ${1140 - offset * 0.8},340 ${1050 + offset * 0.5},600`}
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="1.1"
                    strokeOpacity={opacity}
                  />
                );
              })}
            </svg>
          </div>

          {/* شريط علوي هادئ داخل المساحة البيضاء لمعلومات الجلسة على الجوال */}
          <div className="relative z-10 flex md:hidden flex-wrap items-center justify-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
            <span className="tabular-nums">السنة المالية: {activeFiscalYear}</span>
            <span>|</span>
            <span>الفرع: {activeBranch.name}</span>
            <span>|</span>
            <span>{activeUserLabel}</span>
          </div>

          {/* الهوية المركزية TAJER SOFT (واضحة بالكامل في منتصف الشاشة البيضاء) */}
          <div className="relative z-10 my-auto py-8 flex flex-col items-center justify-center text-center">
            <TajerSoftWordmark size="lg" />

            <p
              dir="ltr"
              className="mt-3 text-xs sm:text-base font-bold tracking-wide text-[#0D3B56] dark:text-slate-200"
            >
              <span className="text-[#C81E2B] dark:text-rose-400">E</span>nterprise{' '}
              <span className="text-[#C81E2B] dark:text-rose-400">R</span>esource{' '}
              <span className="text-[#C81E2B] dark:text-rose-400">&amp;</span>{' '}
              <span className="text-[#C81E2B] dark:text-rose-400">A</span>ccounting{' '}
              <span className="text-[#C81E2B] dark:text-rose-400">S</span>olutions
            </p>

            <p className="mt-1.5 text-sm sm:text-lg font-extrabold text-slate-700 dark:text-slate-300">
              حلول المحاسبة والمخازن وإدارة الأعمال المتكاملة
            </p>
          </div>

          {/* العبارة السفلية في منتصف الشاشة البيضاء */}
          <div className="relative z-10 text-center pt-2">
            <p className="text-xs sm:text-sm font-extrabold text-slate-700 dark:text-slate-300 tracking-wide">
              TAJER SOFT ERP - الإصدار المتكامل
            </p>
          </div>
        </div>

        {/* 5. القائمة الجانبية اليسرى (المربع العلوي للشعار/الملف + الأزرار الستة) */}
        <aside
          aria-label="القائمة الجانبية اليسرى للوصول السريع"
          className={`${
            isDesktopViewportMode
              ? 'w-48 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 p-2.5 flex flex-col gap-3'
              : 'w-full lg:w-48 shrink-0 border-t lg:border-t-0 lg:border-r border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900 p-3 lg:p-2.5 flex flex-col gap-3'
          }`}
        >
          {/* المربع العلوي المخصص للشعار / الملف وإدارة الجلسة */}
          <button
            type="button"
            onClick={() => setSessionModalOpen(true)}
            className="w-full min-h-[120px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-200/75 dark:bg-slate-800/80 hover:border-[#0D3B56] dark:hover:border-sky-400 p-3 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
            title="فتح نافذة تسجيل الدخول وإدارة الجلسة والملفات"
          >
            {effectiveAvatarUrl || storeSettings.logoUrl ? (
              <img
                src={effectiveAvatarUrl || storeSettings.logoUrl}
                alt={activeCompany.name}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-xl object-cover border border-white/80 shadow-xs bg-[#0E5A44]"
              />
            ) : (
              <div className="w-12 h-12 rounded-xl bg-[#0D3B56] text-white flex items-center justify-center shadow-xs">
                <Building2 className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0 w-full">
              <span className="block text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">
                {activeCompany.name}
              </span>
              <span className="block text-[10px] font-semibold text-slate-600 dark:text-slate-400 truncate mt-0.5">
                {firebaseUser ? firebaseUser.email || effectiveDisplayName : 'دخول Google / الملفات'}
              </span>
            </div>
          </button>

          {/* الأزرار الستة المطلوبة للوصول السريع */}
          <div
            className={`${
              isDesktopViewportMode
                ? 'flex flex-col gap-1.5'
                : 'grid grid-cols-2 sm:grid-cols-3 lg:flex lg:flex-col gap-1.5'
            }`}
          >
            {leftSidebarItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onClick}
                  className="w-full min-h-[44px] lg:min-h-[38px] px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100/90 dark:bg-slate-800 hover:bg-white dark:hover:bg-slate-700 hover:border-[#0D3B56] flex items-center justify-between gap-2 text-right transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 text-[#0D3B56] dark:text-sky-400 shrink-0" />
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                      {item.label}
                    </span>
                  </span>
                  {item.detail && (
                    <span className="text-[10px] font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {item.detail}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>
      </div>

      {/* 6. شريط الحالة السفلي (Status Bar مطابق للصورة المرفقة) */}
      <footer
        aria-label="شريط حالة الجلسة السفلي"
        className="bg-slate-100 dark:bg-slate-900 border-t border-slate-300 dark:border-slate-800 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-300"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span>المستخدم: {activeUserLabel}</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span>
            الفرع: {activeBranch.code} {activeBranch.name}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="tabular-nums">السنة المالية: {activeFiscalYear}</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span className="font-mono tabular-nums">النسخة: {APP_VERSION_LABEL}</span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <span
            className={
              firebaseUser && isOnline
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-600 dark:text-slate-300'
            }
          >
            حالة الاتصال: {syncStatusText}
          </span>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <button
            type="button"
            onClick={() => setIsDbModalOpen(true)}
            title="فتح مركز إدارة وضمان قاعدة البيانات (Firestore + IndexedDB)"
            className="inline-flex items-center gap-1.5 text-teal-700 dark:text-teal-400 hover:text-teal-900 dark:hover:text-teal-200 cursor-pointer transition-colors"
          >
            <Database className="w-3 h-3 text-teal-600 dark:text-teal-400" />
            <span>قاعدة البيانات: Firestore + IndexedDB v3 ({fkReport.isHealthy ? '100% ✓' : `${fkReport.healthScore}%`})</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsDbModalOpen(true)}
          className="text-slate-500 dark:text-slate-400 font-semibold hover:text-teal-600 cursor-pointer hidden sm:inline"
        >
          نظام تاجر سوفت المتكامل (محمي سحابياً ومحلياً)
        </button>
      </footer>

      {/* 7. نافذة تسجيل الدخول وإدارة الجلسة والحسابات والملفات المتعددة (غير معيقة للتنقل) */}
      {sessionModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تسجيل الدخول وإدارة الجلسة"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setSessionModalOpen(false)}
        >
          <div
            dir="rtl"
            className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#0D3B56] text-white flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <LogIn className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="text-sm font-extrabold">
                  إدارة الجلسة والدخول (Google والملفات المتعددة)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setSessionModalOpen(false)}
                aria-label="إغلاق النافذة"
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3.5 max-h-[82vh] overflow-y-auto">
              {/* تبديل ملف الشركة */}
              {companies.length > 0 && (
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <Briefcase className="w-3.5 h-3.5 text-[#0D3B56] dark:text-sky-400" />
                    <span>الملف / الشركة النشطة</span>
                  </label>
                  <select
                    value={activeCompany.id}
                    onChange={async (e) => {
                      const res = await switchCompanyProfile(e.target.value);
                      setAuthFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-slate-100"
                  >
                    {companies.map((comp) => (
                      <option key={comp.id} value={comp.id}>
                        {comp.name} ({comp.defaultCurrency})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* المستخدم النشط */}
              <div className="space-y-1">
                <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                  <User className="w-3.5 h-3.5 text-[#0E5A44] dark:text-emerald-400" />
                  <span>المستخدم النشط</span>
                </label>
                <select
                  value={securitySettings.activeUserId || '__admin__'}
                  onChange={(e) => handleUserChange(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-slate-100"
                >
                  <option value="__admin__">مدير النظام العام (كامل الصلاحيات)</option>
                  {systemUsers
                    .filter((u) => u.status === 'active')
                    .map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.fullName} — {u.jobTitle || u.baseRole}
                      </option>
                    ))}
                </select>
              </div>

              {/* الفرع والسنة المالية */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <Building2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>الفرع</span>
                  </label>
                  <select
                    value={activeBranch.id}
                    onChange={(e) => handleBranchChange(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-slate-100"
                  >
                    {branches
                      .filter((b) => b.isActive !== false || b.id === activeBranch.id)
                      .map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} - {b.name}
                        </option>
                      ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <Calendar className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    <span>السنة المالية</span>
                  </label>
                  <select
                    value={activeFiscalYear}
                    onChange={(e) =>
                      updateStoreSettings({ activeFiscalYear: e.target.value })
                    }
                    className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-900 dark:text-slate-100 tabular-nums"
                  >
                    {fiscalYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {securitySettings.pinEnabled && !currentRolePermissions.isAdmin && (
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    <Lock className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                    <span>رمز مرور المدير PIN</span>
                  </label>
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinInput}
                    onChange={(e) =>
                      setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                    }
                    placeholder="••••"
                    className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-center tracking-widest"
                  />
                </div>
              )}

              {/* حسابات Google المتعددة + Facebook */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 p-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-slate-800 dark:text-slate-100">
                    الحسابات السحابية (Google وFacebook)
                  </span>
                  {firebaseUser && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>متصل</span>
                    </span>
                  )}
                </div>

                {linkedGoogleAccounts.length > 0 && (
                  <div className="space-y-1 max-h-28 overflow-y-auto">
                    {linkedGoogleAccounts.map((acc) => {
                      const isActiveAcc = firebaseUser?.uid === acc.uid;
                      return (
                        <button
                          key={acc.uid}
                          type="button"
                          onClick={async () => {
                            if (isActiveAcc) return;
                            const res = await switchToGoogleAccount(acc.uid);
                            setAuthFeedback({ ok: res.ok, text: res.message });
                          }}
                          className={`w-full min-h-[38px] px-2.5 rounded-lg border flex items-center justify-between gap-2 text-right font-bold cursor-pointer ${
                            isActiveAcc
                              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-sky-500'
                          }`}
                        >
                          <span className="truncate">{acc.email || acc.displayName}</span>
                          {isActiveAcc && (
                            <span className="text-[10px] shrink-0">الحساب النشط</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={handleGoogleLogin}
                    disabled={oauthBusy !== null}
                    className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-sky-500 font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <span className="font-black text-sky-600">G</span>
                    <span>
                      {oauthBusy === 'google' ? 'جاري الدخول...' : 'دخول Google'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleAddGoogleAccount}
                    disabled={oauthBusy !== null}
                    className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-600 font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      {oauthBusy === 'add_google' ? 'جاري الإضافة...' : 'إضافة Google'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleFacebookLogin}
                    disabled={oauthBusy !== null}
                    className="min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-blue-600 font-bold text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <span className="font-black text-blue-600">f</span>
                    <span>{oauthBusy === 'facebook' ? 'جاري الربط...' : 'Facebook'}</span>
                  </button>
                </div>
              </div>

              {authFeedback && (
                <div
                  className={`p-2.5 rounded-xl border font-bold ${
                    authFeedback.ok
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {authFeedback.text}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setSessionModalOpen(false);
                    openWorkspaceNode({
                      id: 'setup:account_sync',
                      label: 'إدارة الحساب والمزامنة',
                      tab: 'settings',
                      treeNodeId: 'setup:account_sync',
                      subConfig: { settingsSection: 'account_login' },
                    });
                  }}
                  className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-[#0E5A44] dark:text-emerald-400" />
                  <span>إعدادات الحسابات الكاملة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSessionModalOpen(false)}
                  className="min-h-[42px] px-5 rounded-xl bg-[#0E5A44] hover:bg-emerald-800 text-white font-extrabold cursor-pointer"
                >
                  متابعة العمل
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 8. نافذة حول النظام */}
      {aboutModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="حول نظام تاجر سوفت"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
          onClick={() => setAboutModalOpen(false)}
        >
          <div
            dir="rtl"
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 bg-[#0D3B56] text-white flex items-center justify-between">
              <span className="font-extrabold flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
                <span>حول نظام تاجر سوفت ERP</span>
              </span>
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="p-1 rounded-lg hover:bg-white/15 cursor-pointer"
                aria-label="إغلاق"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-center">
              <TajerSoftWordmark size="sm" />
              <p className="font-extrabold text-slate-800 dark:text-slate-100">
                TAJER SOFT ERP — الإصدار المتكامل ({APP_VERSION_LABEL})
              </p>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                نظام محاسبي وتجاري متكامل لإدارة الفروع، المخازن متعددة الوحدات، الفواتير، السندات، والعملات الثلاث (الريال اليمني، السعودي، والدولار) مع دعم المزامنة السحابية والشبكة المحلية.
              </p>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-2 text-[11px] font-bold text-slate-700 dark:text-slate-200 tabular-nums">
                <div>الأصناف: {products.length}</div>
                <div>الفواتير: {invoices.length}</div>
                <div>السندات: {vouchers.length}</div>
              </div>
              <button
                type="button"
                onClick={() => setAboutModalOpen(false)}
                className="w-full min-h-[42px] rounded-xl bg-[#0D3B56] hover:bg-slate-800 text-white font-extrabold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
