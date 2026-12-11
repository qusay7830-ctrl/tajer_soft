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
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatDateWithDay } from '../utils/tafqeet';
import { PWAInstallButton } from './PWAInstallButton';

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
  } = useApp();

  const [avatarImgFailed, setAvatarImgFailed] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [sessionPinInput, setSessionPinInput] = useState('');
  const [sessionFeedback, setSessionFeedback] = useState<string | null>(null);
  const activeFailedPins = failedPinAttempts.filter((f) => !f.dismissed);
  const todayFormatted = formatDateWithDay(new Date().toISOString().split('T')[0]);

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
      <div className="max-w-full mx-auto px-3 sm:px-5 h-14 flex items-center justify-between gap-2">
        {/* RTL Start: Mobile Tree Drawer Button + Store Brand + Date */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            aria-label="فتح القائمة الشجرية"
            className="lg:hidden min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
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
            {storeSettings.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={storeSettings.storeName}
                className="w-8 h-8 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg app-accent-bg flex items-center justify-center font-bold text-base shrink-0">
                {(storeSettings.storeName || 'ت').charAt(0)}
              </div>
            )}
            <div className="min-w-0">
              <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-900 dark:text-white truncate block leading-tight">
                {storeSettings.storeName || 'تاجر سوفت'}
              </span>
              <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums leading-none mt-0.5">
                <Calendar className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                <span>{todayFormatted}</span>
              </span>
            </div>
          </button>
        </div>

        {/* Center (Desktop & Tablet): Quick Operations Toolbar */}
        <nav
          aria-label="شريط الأدوات السريعة"
          className="hidden md:flex items-center gap-1.5 overflow-x-auto"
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

        {/* RTL End: Branch/User Switcher + Sync Indicator + Search + Theme + Account Avatar */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Active Branch & User Session Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setBranchMenuOpen((v) => !v);
                setSessionFeedback(null);
              }}
              title={`الفرع النشط: ${activeBranch.name} | المستخدم: ${securitySettings.activeUserName || 'مدير النظام'}`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50/80 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200 text-[11px] font-bold hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Building2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span className="max-w-[96px] sm:max-w-[140px] truncate">
                {activeBranch.name}
              </span>
              <span className="hidden md:inline text-slate-400 dark:text-slate-500">·</span>
              <span className="hidden md:inline max-w-[85px] truncate text-slate-700 dark:text-slate-300">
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
                      <Building2 className="w-4 h-4 text-teal-600" />
                      <span>فرع الجهاز والمستخدم النشط</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBranchMenuOpen(false)}
                      className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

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
                    <div className="space-y-1 max-h-36 overflow-y-auto">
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
                                  ? 'bg-teal-600 text-white'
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
                    <Settings className="w-3.5 h-3.5 text-teal-600" />
                    <span>إعدادات الفروع والأجهزة والصلاحيات</span>
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => openModal('cloudSync')}
            title="حالة الاتصال والمزامنة السحابية"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[36px] rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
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
            <span className="hidden xl:inline">{syncStatusLabel}</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => openModal('globalSearch')}
            className="min-h-[38px] flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="البحث السريع في الفواتير والأصناف والعملاء (Ctrl+K)"
            aria-label="البحث السريع"
          >
            <Search className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span className="hidden 2xl:inline">بحث سريع</span>
          </button>

          <button
            type="button"
            onClick={toggleTheme}
            title={isDark ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي'}
            aria-label={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="hidden sm:flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer shrink-0"
          >
            {isDark ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600" />
            )}
          </button>

          <button
            type="button"
            onClick={() => openModal('personalAccount')}
            title="إدارة الحساب الشخصي والمزامنة"
            aria-label="إدارة الحساب الشخصي"
            className="flex items-center gap-1.5 p-1 sm:pl-2 sm:pr-1 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 transition-colors cursor-pointer shrink-0"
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
              <div className="w-7 h-7 rounded-full bg-teal-600 text-white flex items-center justify-center text-xs font-bold shrink-0">
                {firebaseUser ? (
                  (effectiveDisplayName || 'ت').trim().charAt(0).toUpperCase()
                ) : (
                  <User className="w-3.5 h-3.5" />
                )}
              </div>
            )}
            <span className="hidden lg:inline text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[95px] truncate">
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
