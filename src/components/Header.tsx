import React, { useState } from 'react';
import {
  Menu,
  Search,
  ShieldAlert,
  User,
  X,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  PackagePlus,
  ArchiveRestore,
  Wifi,
  WifiOff,
  RefreshCw,
  Calendar,
  Sun,
  Moon,
  Building2,
  ChevronDown,
  Lock,
  Check,
  Settings,
  Bell,
  Briefcase,
  CheckCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateWithDay } from '../utils/tafqeet';
import { CurrencyCode } from '../types';
import { PWAInstallButton } from './PWAInstallButton';

const CURRENCY_BADGES: Array<{
  code: CurrencyCode;
  shortLabel: string;
  fullName: string;
  flag: string;
}> = [
  { code: 'YER', shortLabel: 'يمني', fullName: 'ريال يمني (YER)', flag: '🇾🇪' },
  { code: 'SAR', shortLabel: 'سعودي', fullName: 'ريال سعودي (SAR)', flag: '🇸🇦' },
  { code: 'USD', shortLabel: 'دولار', fullName: 'دولار أمريكي (USD)', flag: '🇺🇸' },
];

export const Header: React.FC = () => {
  const {
    setIsDrawerOpen,
    openModal,
    setActiveTab,
    openWorkspaceNode,
    storeSettings,
    firebaseUser,
    effectiveAvatarUrl,
    effectiveDisplayName,
    currentRolePermissions,
    failedPinAttempts,
    dismissFailedPinAlerts,
    isOnline,
    isSyncing,
    cloudSyncStatus,
    isDark,
    toggleTheme,
    branches,
    activeBranch,
    canCurrentUserSwitchBranch,
    switchActiveBranch,
    systemUsers,
    securitySettings,
    switchActiveSystemUser,
    switchActiveRole,
    selectedCurrency,
    setSelectedCurrency,
    notifications,
    markNotificationAsRead,
    clearAllNotifications,
    companies,
    activeCompany,
    switchCompanyProfile,
  } = useApp();

  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [currencyMenuOpen, setCurrencyMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sessionPinInput, setSessionPinInput] = useState('');
  const [sessionFeedback, setSessionFeedback] = useState<string | null>(null);

  const activeFailedPins = failedPinAttempts.filter((f) => !f.dismissed);
  const unreadNotifications = notifications.filter((n) => !n.read);
  const todayFormatted = formatDateWithDay(new Date().toISOString().split('T')[0]);

  const activeCurrencyMeta =
    CURRENCY_BADGES.find((c) => c.code === selectedCurrency) || CURRENCY_BADGES[0];

  const syncStatusLabel = !isOnline
    ? 'غير متصل'
    : isSyncing
    ? 'جاري المزامنة'
    : cloudSyncStatus === 'synced' && firebaseUser
    ? 'متصل · سحابة'
    : 'متصل · محلي';

  const quickToolbarActions = [
    {
      id: 'sale',
      label: 'فاتورة مبيعات',
      icon: ShoppingBag,
      tone: 'text-emerald-700 dark:text-emerald-300 hover:border-emerald-500',
      iconTone: 'text-emerald-600 dark:text-emerald-400',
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
      id: 'receipt',
      label: 'سند قبض',
      icon: ArrowDownLeft,
      tone: 'text-teal-700 dark:text-teal-300 hover:border-teal-500',
      iconTone: 'text-teal-600 dark:text-teal-400',
      onClick: () =>
        openWorkspaceNode({
          id: 'finance:receipt',
          label: 'سند القبض',
          tab: 'vouchers',
          treeNodeId: 'finance:receipt',
          subConfig: { vouchersSubView: 'new', vouchersType: 'receipt' },
        }),
    },
    {
      id: 'payment',
      label: 'سند صرف',
      icon: ArrowUpRight,
      tone: 'text-rose-700 dark:text-rose-300 hover:border-rose-500',
      iconTone: 'text-rose-600 dark:text-rose-400',
      onClick: () =>
        openWorkspaceNode({
          id: 'finance:payment',
          label: 'سند الصرف',
          tab: 'vouchers',
          treeNodeId: 'finance:payment',
          subConfig: { vouchersSubView: 'new', vouchersType: 'payment' },
        }),
    },
    {
      id: 'add_item',
      label: 'إضافة صنف',
      icon: PackagePlus,
      tone: 'text-slate-700 dark:text-slate-200 hover:border-teal-500',
      iconTone: 'text-amber-600 dark:text-amber-400',
      onClick: () => openModal('newProduct'),
    },
    {
      id: 'backup',
      label: 'النسخ الاحتياطي',
      icon: ArchiveRestore,
      tone: 'text-slate-700 dark:text-slate-200 hover:border-teal-500',
      iconTone: 'text-sky-600 dark:text-sky-400',
      onClick: () =>
        openWorkspaceNode({
          id: 'setup:backup',
          label: 'النسخ الاحتياطي',
          tab: 'settings',
          treeNodeId: 'setup:backup',
          subConfig: { settingsSection: 'backup_restore' },
        }),
    },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 transition-colors print:hidden">
      <div className="max-w-full mx-auto px-2.5 sm:px-5 h-14 flex items-center justify-between gap-1.5 sm:gap-2">
        {/* RTL Start: Mobile Tree Drawer Button + Official Tajer Soft Logo & Brand */}
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="فتح القائمة الشجرية"
            className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() =>
              openWorkspaceNode({
                id: 'home',
                label: 'الرئيسية',
                tab: 'home',
                treeNodeId: 'home',
              })
            }
            className="flex items-center gap-2 text-right cursor-pointer min-w-0"
          >
            <img
              src={storeSettings.logoUrl || '/icon-192.png'}
              alt={storeSettings.storeName || 'تاجر سوفت'}
              className="w-8 h-8 rounded-lg object-cover border border-amber-400/50 shadow-xs shrink-0 bg-[#0E5A44]"
            />
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate block leading-tight">
                {storeSettings.storeName || activeCompany.name || 'تاجر سوفت'}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums leading-none mt-0.5">
                <Calendar className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />
                <span>{todayFormatted}</span>
              </span>
            </div>
          </button>
        </div>

        {/* Center (Desktop): Quick Operations Toolbar */}
        <nav
          aria-label="شريط الأدوات السريعة"
          className="hidden xl:flex items-center gap-1.5 overflow-x-auto"
        >
          {quickToolbarActions.map((act) => {
            const Icon = act.icon;
            return (
              <button
                key={act.id}
                type="button"
                onClick={act.onClick}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800/80 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${act.tone}`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${act.iconTone}`} />
                <span>{act.label}</span>
              </button>
            );
          })}
        </nav>

        {/* RTL End: Branch/Company + Quick Currency + Sync + Search + Notifications + Theme + Profile */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Active Company & Branch / Session Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setBranchMenuOpen((v) => !v);
                setCurrencyMenuOpen(false);
                setNotificationsOpen(false);
                setSessionFeedback(null);
              }}
              title={`الشركة: ${activeCompany.name} | الفرع: ${activeBranch.name}`}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1.5 min-h-[36px] rounded-lg border border-emerald-700/25 dark:border-emerald-700/50 bg-emerald-50/80 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 text-[11px] font-bold hover:border-emerald-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Building2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 shrink-0" />
              <span className="max-w-[74px] sm:max-w-[125px] truncate">
                {activeBranch.name}
              </span>
              <span className="hidden 2xl:inline text-slate-400 dark:text-slate-500">·</span>
              <span className="hidden 2xl:inline max-w-[80px] truncate text-slate-700 dark:text-slate-300">
                {securitySettings.activeUserName || 'مدير النظام'}
              </span>
              <ChevronDown className="w-3 h-3 shrink-0 opacity-70" />
            </button>

            {branchMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setBranchMenuOpen(false)}
                />
                <div
                  dir="rtl"
                  className="absolute left-0 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3.5 space-y-3 z-50 text-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Building2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>الشركة والفرع والمستخدم</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBranchMenuOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Quick Company Switcher */}
                  {companies.length > 0 && (
                    <div className="space-y-1.5 pb-2 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3 h-3 text-emerald-700 dark:text-emerald-400" />
                          <span>الشركة / النشاط:</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setBranchMenuOpen(false);
                            openWorkspaceNode({
                              id: 'setup:companies',
                              label: 'ملفات الشركات',
                              tab: 'settings',
                              treeNodeId: 'setup:companies',
                              subConfig: { settingsSection: 'companies' },
                            });
                          }}
                          className="text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                        >
                          إدارة ({companies.length})
                        </button>
                      </div>
                      <div className="space-y-1 max-h-28 overflow-y-auto">
                        {companies.map((comp) => {
                          const isCurrentComp = comp.id === activeCompany.id;
                          return (
                            <button
                              key={comp.id}
                              type="button"
                              onClick={async () => {
                                if (isCurrentComp) return;
                                const res = await switchCompanyProfile(comp.id);
                                setSessionFeedback(res.message);
                                if (res.ok) setBranchMenuOpen(false);
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-right font-bold transition-colors cursor-pointer ${
                                isCurrentComp
                                  ? 'app-accent-bg'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-slate-700'
                              }`}
                            >
                              <span className="truncate">{comp.name}</span>
                              {isCurrentComp && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Branch Switcher */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      <span>اختر فرع العمل على هذا الجهاز:</span>
                      {!canCurrentUserSwitchBranch && (
                        <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                          <Lock className="w-3 h-3" />
                          مقيد
                        </span>
                      )}
                    </div>
                    <div className="space-y-1 max-h-32 overflow-y-auto">
                      {branches
                        .filter((b) => b.isActive !== false || b.id === activeBranch.id)
                        .map((b) => {
                          const isCurrent = b.id === activeBranch.id;
                          return (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => {
                                if (isCurrent) return;
                                const res = switchActiveBranch(b.id, sessionPinInput);
                                setSessionFeedback(res.message);
                                if (res.ok) {
                                  setSessionPinInput('');
                                  setBranchMenuOpen(false);
                                }
                              }}
                              className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-right font-bold transition-colors cursor-pointer ${
                                isCurrent
                                  ? 'app-accent-bg'
                                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-teal-50 dark:hover:bg-slate-700'
                              }`}
                            >
                              <span className="truncate">
                                {b.code} - {b.name}
                              </span>
                              {isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
                            </button>
                          );
                        })}
                    </div>
                  </div>

                  {/* Active System User Switcher */}
                  <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      تبديل المستخدم النشط:
                    </label>
                    <select
                      value={securitySettings.activeUserId || '__admin__'}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '__admin__') {
                          const ok = switchActiveRole('admin', sessionPinInput);
                          setSessionFeedback(
                            ok
                              ? 'تم التبديل إلى حساب المدير العام.'
                              : 'أدخل رمز PIN المدير في الحقل أدناه أولاً.'
                          );
                          if (ok) {
                            setSessionPinInput('');
                            setBranchMenuOpen(false);
                          }
                        } else {
                          const res = switchActiveSystemUser(val, sessionPinInput);
                          setSessionFeedback(res.message);
                          if (res.ok) {
                            setSessionPinInput('');
                            setBranchMenuOpen(false);
                          }
                        }
                      }}
                      className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-800 dark:text-slate-100"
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

                    {!currentRolePermissions.isAdmin && securitySettings.pinEnabled && (
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={sessionPinInput}
                        onChange={(e) =>
                          setSessionPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="رمز مرور المدير (عند التبديل للمدير أو لفرع آخر)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-[11px] font-mono text-center"
                      />
                    )}
                  </div>

                  {sessionFeedback && (
                    <div className="p-2 rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-800 dark:text-amber-300">
                      {sessionFeedback}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setBranchMenuOpen(false);
                      openWorkspaceNode({
                        id: 'setup:branches',
                        label: 'إدارة الفروع والمخازن',
                        tab: 'settings',
                        treeNodeId: 'setup:branches',
                        subConfig: { settingsSection: 'branches' },
                      });
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                    <span>إعدادات الفروع والأجهزة والصلاحيات</span>
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Quick Tri-Currency Switcher (يمني 🇾🇪 / سعودي 🇸🇦 / دولار 🇺🇸) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setCurrencyMenuOpen((v) => !v);
                setBranchMenuOpen(false);
                setNotificationsOpen(false);
              }}
              title="تبديل عملة العرض السريع (يمني / سعودي / دولار)"
              aria-label="تبديل العملة السريع"
              className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1.5 min-h-[36px] rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-[11px] font-bold hover:border-emerald-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span aria-hidden="true">{activeCurrencyMeta.flag}</span>
              <span>{activeCurrencyMeta.shortLabel}</span>
              <ChevronDown className="w-3 h-3 opacity-60 shrink-0" />
            </button>

            {currencyMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setCurrencyMenuOpen(false)}
                />
                <div
                  dir="rtl"
                  className="absolute left-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-2 space-y-1 z-50 text-xs"
                >
                  <div className="px-2 py-1 text-[10px] font-black text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    عملة العرض والتحويل الفوري
                  </div>
                  {CURRENCY_BADGES.map((c) => {
                    const isActive = selectedCurrency === c.code;
                    return (
                      <button
                        key={c.code}
                        type="button"
                        onClick={() => {
                          setSelectedCurrency(c.code);
                          setCurrencyMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl font-bold transition-colors cursor-pointer ${
                          isActive
                            ? 'app-accent-bg'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <span aria-hidden="true">{c.flag}</span>
                          <span>{c.fullName}</span>
                        </span>
                        {isActive && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          {/* Cloud Sync Status */}
          <button
            type="button"
            onClick={() => openModal('cloudSync')}
            title="حالة الاتصال والمزامنة السحابية"
            className={`inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 min-h-[36px] rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              !isOnline
                ? 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300'
                : cloudSyncStatus === 'synced' && firebaseUser
                ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {!isOnline ? (
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
            ) : isSyncing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <Wifi className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="hidden 2xl:inline">{syncStatusLabel}</span>
          </button>

          <PWAInstallButton />

          {/* Notifications Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((v) => !v);
                setBranchMenuOpen(false);
                setCurrencyMenuOpen(false);
              }}
              title="الإشعارات والتنبيهات"
              aria-label="الإشعارات"
              className="relative min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-600 transition-colors cursor-pointer shrink-0"
            >
              <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              {unreadNotifications.length > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center tabular-nums">
                  {unreadNotifications.length > 9 ? '9+' : unreadNotifications.length}
                </span>
              )}
            </button>

            {notificationsOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setNotificationsOpen(false)}
                />
                <div
                  dir="rtl"
                  className="absolute left-0 mt-2 w-72 sm:w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-xl p-3 space-y-2.5 z-50 text-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Bell className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                      <span>الإشعارات ({unreadNotifications.length})</span>
                    </span>
                    {unreadNotifications.length > 0 && (
                      <button
                        type="button"
                        onClick={clearAllNotifications}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        <span>قراءة الكل</span>
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 dark:text-slate-400">
                      لا توجد إشعارات جديدة حالياً
                    </div>
                  ) : (
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {notifications.slice(0, 8).map((n) => (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => {
                            markNotificationAsRead(n.id);
                            if (n.actionRoute === 'inventory') setActiveTab('warehouse');
                            else if (n.actionRoute === 'vouchers') setActiveTab('vouchers');
                            else if (n.actionRoute === 'reports') setActiveTab('reports');
                            setNotificationsOpen(false);
                          }}
                          className={`w-full text-right p-2.5 rounded-lg transition-colors cursor-pointer ${
                            n.read
                              ? 'opacity-70 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                              : 'bg-emerald-50/50 dark:bg-emerald-950/25 hover:bg-emerald-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-slate-900 dark:text-white truncate">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-slate-400 shrink-0">{n.timestamp}</span>
                          </div>
                          <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5 line-clamp-2">
                            {n.message}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {/* Search */}
          <button
            type="button"
            onClick={() => openModal('globalSearch')}
            className="hidden sm:flex min-h-[36px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-emerald-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="البحث السريع في الفواتير والأصناف والعملاء (Ctrl+K)"
            aria-label="البحث السريع"
          >
            <Search className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0" />
            <span className="hidden 2xl:inline">بحث سريع</span>
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            aria-label={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="hidden sm:flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-emerald-600 cursor-pointer shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          {/* User Profile Button */}
          <button
            type="button"
            onClick={() => openModal('personalAccount')}
            title="إدارة الحساب الشخصي والمزامنة"
            aria-label="إدارة الحساب الشخصي"
            className="flex items-center gap-1.5 p-1 sm:pl-2 sm:pr-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-emerald-600 transition-colors cursor-pointer shrink-0"
          >
            {effectiveAvatarUrl && !avatarImgFailed ? (
              <img
                src={effectiveAvatarUrl}
                alt={effectiveDisplayName || 'الحساب الشخصي'}
                referrerPolicy="no-referrer"
                onError={() => setAvatarImgFailed(true)}
                className="w-7 h-7 rounded-full object-cover shrink-0"
              />
            ) : (
              <div className="w-7 h-7 rounded-full app-accent-bg flex items-center justify-center text-xs font-bold shrink-0">
                {firebaseUser ? (
                  (effectiveDisplayName || 'ت').trim().charAt(0).toUpperCase()
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
              </div>
            )}
            <span className="hidden lg:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[90px] truncate">
              {firebaseUser ? effectiveDisplayName : 'محلي'}
            </span>
          </button>
        </div>
      </div>

      {/* تنبيه أمني للمدير عند رصد محاولات PIN خاطئة */}
      {currentRolePermissions.isAdmin && activeFailedPins.length > 0 && (
        <div className="bg-rose-600 text-white px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 print:hidden">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>
              إنذار أمني: تم رصد ({activeFailedPins.length}) محاولة إدخال رمز PIN خاطئ (آخر محاولة:{' '}
              {new Date(activeFailedPins[0].timestamp).toLocaleTimeString('ar-YE', {
                hour: '2-digit',
                minute: '2-digit',
              })}
              ).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('audit_log')}
              className="px-2.5 py-1 rounded-lg bg-white text-rose-700 font-bold hover:bg-rose-50 cursor-pointer whitespace-nowrap shrink-0"
            >
              مراجعة سجل المراقبة
            </button>
            <button
              type="button"
              onClick={dismissFailedPinAlerts}
              className="p-1 rounded-lg hover:bg-rose-700 cursor-pointer"
              title="إغلاق الإنذار"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
