import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Settings,
  Search,
  X,
  Smartphone,
  Lock,
  Sun,
  Moon,
  CheckCircle2,
  Sparkles,
  Headphones,
  BookOpen,
  UserCog,
  Wifi,
  UserCircle2,
  HardDrive,
  Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  ALL_SETTINGS_TOOLS_INDEX,
  SETTINGS_SECTIONS,
  SettingsSectionId,
} from '../settings/SettingsToolPrimitives';
import { SettingsPanelsPrimary } from '../settings/SettingsPanelsPrimary';
import { SettingsPanelsSecondary } from '../settings/SettingsPanelsSecondary';
import { StoreIdentityStudio } from '../settings/StoreIdentityStudio';
import { SupportTeamPanel } from '../settings/SupportTeamPanel';
import { SystemGuidePanel } from '../settings/SystemGuidePanel';
import { AdminManagerPanel } from '../settings/AdminManagerPanel';
import { BranchesManagementPanel } from '../settings/BranchesManagementPanel';
import { NetworkSubscriptionsPanel } from '../settings/NetworkSubscriptionsPanel';
import { AccountLoginSyncPanel } from '../settings/AccountLoginSyncPanel';
import { BackupRestorePanel } from '../settings/BackupRestorePanel';
import { CompanyProfilesPanel } from '../settings/CompanyProfilesPanel';
import { ActiveSettingsModal, SettingsModalsHub } from '../settings/SettingsModalsHub';
import { ChartOfAccountsModal } from '../modals/ChartOfAccountsModal';
import { YearEndClosingModal } from '../modals/YearEndClosingModal';
import { AddNewAccountModal } from '../modals/AddNewAccountModal';

const PRIMARY_SECTIONS: SettingsSectionId[] = ['invoices', 'printing', 'inventory'];

export const SystemSettingsView: React.FC = () => {
  const {
    setActiveTab,
    isDark,
    toggleTheme,
    storeSettings,
    updateStoreSettings,
    quickBackupToPhone,
    lockApp,
    securitySettings,
    addAccount,
    settingsInitialSection,
    setSettingsInitialSection,
    firebaseUser,
    effectiveAvatarUrl,
    settingsUnlocked,
    unlockSettingsWithPin,
    lockSettingsPanel,
    openModal,
  } = useApp();

  const [section, setSection] = useState<SettingsSectionId>('identity');
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedTool, setHighlightedTool] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isQuickBackingUp, setIsQuickBackingUp] = useState(false);
  const [settingsPinInput, setSettingsPinInput] = useState('');
  const [settingsPinError, setSettingsPinError] = useState<string | null>(null);

  useEffect(() => {
    if (!settingsInitialSection) return;
    const valid = SETTINGS_SECTIONS.some((s) => s.id === settingsInitialSection);
    if (valid) {
      setSection(settingsInitialSection as SettingsSectionId);
      setHighlightedTool(null);
    }
    setSettingsInitialSection(null);
  }, [settingsInitialSection, setSettingsInitialSection]);

  // Sub-modals
  const [activeSettingsModal, setActiveSettingsModal] = useState<ActiveSettingsModal>(null);
  const [isChartOpen, setIsChartOpen] = useState(false);
  const [isYearEndOpen, setIsYearEndOpen] = useState(false);
  const [isAddAccountOpen, setIsAddAccountOpen] = useState(false);

  const showToast = (msg: string) => {
    if (storeSettings.enableToastPopups === false) return;
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  useEffect(() => {
    if (highlightedTool === null) return;
    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`setting-tool-${highlightedTool}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    const clearTimer = setTimeout(() => setHighlightedTool(null), 3200);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [highlightedTool, section]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_SETTINGS_TOOLS_INDEX.filter(
      (item) =>
        String(item.num) === q ||
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
    ).slice(0, 12);
  }, [searchQuery]);

  const handleJumpToTool = (targetSection: SettingsSectionId, toolNum: number) => {
    setSection(targetSection);
    setHighlightedTool(toolNum);
    setSearchQuery('');
  };

  const handleQuickBackup = async () => {
    setIsQuickBackingUp(true);
    const res = await quickBackupToPhone();
    setIsQuickBackingUp(false);
    showToast(res.message);
  };

  const isPrimarySection = PRIMARY_SECTIONS.includes(section);
  const activeMeta = SETTINGS_SECTIONS.find((s) => s.id === section) || SETTINGS_SECTIONS[0];

  if (storeSettings.settingsPinLockEnabled && !settingsUnlocked) {
    return (
      <div className="max-w-md mx-auto py-12 px-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (unlockSettingsWithPin(settingsPinInput)) {
              setSettingsPinInput('');
              setSettingsPinError(null);
            } else {
              setSettingsPinError('رمز الأمان (PIN) غير صحيح — يرجى إدخال رمز المدير المعتمد.');
            }
          }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4 text-center"
        >
          <div className="w-12 h-12 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              الإعدادات محمية برمز أمان (PIN)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أدخل رمز المدير السري للوصول إلى إعدادات النظام وإدارة الحساب الشخصي.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={8}
            value={settingsPinInput}
            onChange={(e) => {
              setSettingsPinInput(e.target.value.replace(/\D/g, ''));
              setSettingsPinError(null);
            }}
            placeholder="••••"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-lg font-mono tracking-widest font-black text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-500"
          />
          {settingsPinError && (
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {settingsPinError}
            </div>
          )}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black cursor-pointer"
            >
              فتح الإعدادات
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              رجوع
            </button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12">
      {/* Top Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="w-11 h-11 rounded-2xl app-accent-bg flex items-center justify-center shrink-0">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  الإعدادات والأدوات المتقدمة
                </h1>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold app-accent-text font-mono tabular-nums">
                  <Sparkles className="w-3.5 h-3.5" />
                  100 أداة مدمجة
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                منظومة التحكم الشاملة في الهوية، الفواتير، الطباعة، المخازن، الحسابات، الأمان، الإشعارات، والصيانة
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSection('account_login');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'account_login'
                  ? 'bg-teal-700 text-white ring-2 ring-teal-500/30'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-teal-500'
              }`}
            >
              {effectiveAvatarUrl ? (
                <img
                  src={effectiveAvatarUrl}
                  alt={firebaseUser?.displayName || 'حساب جوجل'}
                  referrerPolicy="no-referrer"
                  className="w-4 h-4 rounded-full object-cover shrink-0"
                />
              ) : (
                <UserCircle2 className={`w-4 h-4 ${section === 'account_login' ? 'text-white' : 'text-teal-600 dark:text-teal-400'}`} />
              )}
              <span>{firebaseUser ? 'الحساب والمزامنة' : 'تسجيل الدخول'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('backup_restore');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'backup_restore'
                  ? 'bg-emerald-700 text-white ring-2 ring-emerald-500/30'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-emerald-500'
              }`}
            >
              <Smartphone className={`w-4 h-4 ${section === 'backup_restore' ? 'text-white' : 'text-emerald-600 dark:text-emerald-400'}`} />
              <span>النسخ الاحتياطي</span>
            </button>

            <button
              type="button"
              onClick={() => openModal('personalAccount')}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white hover:border-teal-500 shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <UserCircle2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>الحساب الشخصي</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('admin_center');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'admin_center'
                  ? 'bg-slate-900 dark:bg-teal-700 text-white ring-2 ring-teal-500/30'
                  : 'bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 text-white'
              }`}
            >
              <UserCog className="w-4 h-4 text-teal-400" />
              <span>مدير النظام</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('companies');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'companies'
                  ? 'bg-teal-700 text-white ring-2 ring-teal-500/30'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-teal-500'
              }`}
            >
              <Building2 className={`w-4 h-4 ${section === 'companies' ? 'text-white' : 'text-teal-600 dark:text-teal-400'}`} />
              <span>ملفات الشركات</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('branches');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'branches'
                  ? 'bg-teal-700 text-white ring-2 ring-teal-500/30'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-teal-500'
              }`}
            >
              <Building2 className={`w-4 h-4 ${section === 'branches' ? 'text-white' : 'text-teal-600 dark:text-teal-400'}`} />
              <span>إدارة الفروع</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('network_subscriptions');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'network_subscriptions'
                  ? 'bg-teal-700 text-white ring-2 ring-teal-500/30'
                  : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:border-teal-500'
              }`}
            >
              <Wifi className={`w-4 h-4 ${section === 'network_subscriptions' ? 'text-white' : 'text-teal-600 dark:text-teal-400'}`} />
              <span>الشبكة والاشتراكات</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('support');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'support'
                  ? 'bg-teal-700 text-white ring-2 ring-teal-500/30'
                  : 'bg-teal-600 hover:bg-teal-700 text-white'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span>فريق الدعم</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSection('guide');
                setHighlightedTool(null);
              }}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                section === 'guide'
                  ? 'bg-indigo-700 text-white ring-2 ring-indigo-500/30'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>تعليمات النظام</span>
            </button>

            <button
              type="button"
              onClick={handleQuickBackup}
              disabled={isQuickBackingUp}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Smartphone className="w-4 h-4" />
              <span>{isQuickBackingUp ? 'جارِ النسخ...' : 'نسخ سريع للهاتف'}</span>
            </button>

            {(securitySettings.pinEnabled || storeSettings.settingsPinLockEnabled) && (
              <button
                type="button"
                onClick={() => {
                  if (storeSettings.settingsPinLockEnabled) {
                    lockSettingsPanel();
                  } else {
                    lockApp();
                  }
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4" />
                <span>{storeSettings.settingsPinLockEnabled ? 'قفل الإعدادات' : 'قفل النظام'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
              <span>{isDark ? 'النهاري' : 'الليلي'}</span>
            </button>
          </div>
        </div>

        {/* Instant 100-Tool Search */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث برقم الأداة (1 إلى 100) أو باسم الميزة مثل: بلوتوث، سقف الديون، ضريبة، PNG، تصدير Excel..."
            className="w-full pr-10 pl-10 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-semibold"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute left-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
              aria-label="مسح البحث"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {searchQuery.trim() && (
            <div className="mt-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-500">
                  لم يتم العثور على أداة مطابقة لـ «{searchQuery}».
                </div>
              ) : (
                searchResults.map((item) => {
                  const secMeta = SETTINGS_SECTIONS.find((s) => s.id === item.section);
                  return (
                    <button
                      key={item.num}
                      type="button"
                      onClick={() => handleJumpToTool(item.section, item.num)}
                      className="w-full p-3 text-right hover:bg-teal-50/60 dark:hover:bg-teal-950/30 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-slate-900 dark:text-white">
                          <span className="font-mono app-accent-text ml-1.5 tabular-nums">
                            #{String(item.num).padStart(2, '0')}
                          </span>
                          {item.title}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {item.desc}
                        </p>
                      </div>
                      <span className="text-[10px] font-bold text-slate-500 shrink-0">
                        {secMeta?.label} ←
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>

      {/* Subtle Local Storage & Optional Google Sync Notice */}
      {!firebaseUser && (
        <div
          role="note"
          className="rounded-2xl border border-teal-200/80 dark:border-teal-800/60 bg-teal-50/50 dark:bg-teal-950/20 px-4 py-3 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-200 min-w-0">
            <HardDrive className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <p className="leading-relaxed">
              <strong className="font-bold text-slate-900 dark:text-white">
                بياناتك محفوظة حالياً بأمان على هذا الجهاز:
              </strong>{' '}
              يمكنك متابعة العمل بحرية دون حساب، وعند ربط حساب Google اختيارياً ستحصل على المزامنة بين الأجهزة والنسخ الاحتياطي السحابي.
            </p>
          </div>
          {section !== 'account_login' && (
            <button
              type="button"
              onClick={() => {
                setSection('account_login');
                setHighlightedTool(null);
              }}
              className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-700 dark:text-teal-300 hover:border-teal-500 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              ربط حساب Google (اختياري)
            </button>
          )}
        </div>
      )}

      {/* Main Split: 8 Subsections Sidebar + Active Tool List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* 8 Subsections Navigation */}
        <aside className="lg:col-span-4 xl:col-span-3 space-y-2 lg:sticky lg:top-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2.5 shadow-xs space-y-1">
            {SETTINGS_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = section === sec.id;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => {
                    setSection(sec.id);
                    setHighlightedTool(null);
                  }}
                  className={`w-full p-3 rounded-xl text-right flex items-center justify-between gap-2.5 transition-colors cursor-pointer ${
                    active
                      ? 'app-accent-bg shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 dark:bg-slate-800 app-accent-text'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate">{sec.label}</div>
                      <div
                        className={`text-[10px] font-mono tabular-nums ${
                          active ? 'text-white/85' : 'text-slate-400'
                        }`}
                      >
                        {sec.id === 'account_login' ||
                        sec.id === 'backup_restore' ||
                        sec.id === 'companies' ||
                        sec.id === 'support' ||
                        sec.id === 'guide' ||
                        sec.id === 'admin_center' ||
                        sec.id === 'branches' ||
                        sec.id === 'network_subscriptions'
                          ? sec.range
                          : `الأدوات ${sec.range}`}
                      </div>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-black tabular-nums shrink-0 ${
                      active ? 'text-white' : 'text-slate-400'
                    }`}
                  >
                    {sec.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden lg:block p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 space-y-2.5">
            <div className="font-bold text-slate-800 dark:text-slate-200">
              القسم النشط: {activeMeta.label}
            </div>
            <p className="leading-relaxed">{activeMeta.description}</p>
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label className="flex items-center justify-between gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
                <span>شريط السحب السريع بالرئيسية</span>
                <input
                  type="checkbox"
                  checked={storeSettings.enableFastPullHome !== false}
                  onChange={(e) => {
                    updateStoreSettings({ enableFastPullHome: e.target.checked });
                    showToast(
                      e.target.checked
                        ? 'تم تفعيل شريط السحب السريع بالرئيسية.'
                        : 'تم إخفاء شريط السحب السريع.'
                    );
                  }}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
              </label>
              <button
                type="button"
                onClick={() => setActiveTab('audit_log')}
                className="w-full py-1.5 px-2.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer"
              >
                سجل الرقابة والتعديلات الحساسة
              </button>
            </div>
          </div>
        </aside>

        {/* Active Tools Panel */}
        <section className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs">
          {section === 'account_login' ? (
            <AccountLoginSyncPanel
              onNotify={showToast}
              onSwitchSection={(secId) => {
                setSection(secId);
                setHighlightedTool(null);
              }}
            />
          ) : section === 'backup_restore' ? (
            <BackupRestorePanel
              onNotify={showToast}
              onSwitchSection={(secId) => {
                setSection(secId);
                setHighlightedTool(null);
              }}
            />
          ) : section === 'companies' ? (
            <CompanyProfilesPanel
              onNotify={showToast}
              onSwitchSection={(secId) => {
                setSection(secId);
                setHighlightedTool(null);
              }}
            />
          ) : section === 'admin_center' ? (
            <AdminManagerPanel
              onNotify={showToast}
              onOpenAuditLog={() => setActiveTab('audit_log')}
            />
          ) : section === 'branches' ? (
            <BranchesManagementPanel onNotify={showToast} />
          ) : section === 'network_subscriptions' ? (
            <NetworkSubscriptionsPanel onNotify={showToast} />
          ) : section === 'support' ? (
            <SupportTeamPanel
              onSwitchInternalSection={(targetSec) => {
                setSection(targetSec);
                setHighlightedTool(null);
              }}
            />
          ) : section === 'guide' ? (
            <SystemGuidePanel
              onSwitchInternalSection={(targetSec) => {
                setSection(targetSec);
                setHighlightedTool(null);
              }}
            />
          ) : section === 'identity' ? (
            <StoreIdentityStudio
              highlightedTool={highlightedTool}
              onNotify={showToast}
              onOpenStandalone={() => setActiveTab('store_identity')}
            />
          ) : isPrimarySection ? (
            <SettingsPanelsPrimary
              section={section}
              highlightedTool={highlightedTool}
              onNotify={showToast}
              onOpenSettingsModal={setActiveSettingsModal}
            />
          ) : (
            <SettingsPanelsSecondary
              section={section}
              highlightedTool={highlightedTool}
              onNotify={showToast}
              onOpenSettingsModal={setActiveSettingsModal}
              onOpenChartOfAccounts={() => setIsChartOpen(true)}
              onOpenYearEndClosing={() => setIsYearEndOpen(true)}
            />
          )}
        </section>
      </div>

      {/* Modals Hub & Accounting Dialogs */}
      <SettingsModalsHub
        activeModal={activeSettingsModal}
        onClose={() => setActiveSettingsModal(null)}
        onNotify={showToast}
      />

      <ChartOfAccountsModal
        isOpen={isChartOpen}
        onClose={() => setIsChartOpen(false)}
        onOpenAddAccount={() => {
          setIsChartOpen(false);
          setIsAddAccountOpen(true);
        }}
      />

      <YearEndClosingModal
        isOpen={isYearEndOpen}
        onClose={() => setIsYearEndOpen(false)}
        onSuccess={() => showToast('تم تنفيذ الإقفال السنوي وترحيل الأرباح بنجاح.')}
      />

      <AddNewAccountModal
        isOpen={isAddAccountOpen}
        onClose={() => setIsAddAccountOpen(false)}
        onAddAccount={(newAcc) => {
          addAccount(newAcc);
          showToast(`تمت إضافة الحساب (${newAcc.name}) بنجاح.`);
        }}
      />

      {/* Toast Notification (Respects Tool #90) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-teal-700 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-teal-500 flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-bottom-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
