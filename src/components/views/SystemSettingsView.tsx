import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowRight,
  Settings,
  Search,
  X,
  Lock,
  Sun,
  Moon,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Building2,
  UserCircle2,
  ShieldCheck,
  FileText,
  Palette,
  Briefcase,
  Store,
  Coins,
  ArchiveRestore,
  Wifi,
  UserCog,
  Printer,
  Headphones,
  BookOpen,
  Smartphone,
  SlidersHorizontal,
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
import { AiAssistantSettingsPanel } from '../settings/AiAssistantSettingsPanel';
import { ActiveSettingsModal, SettingsModalsHub } from '../settings/SettingsModalsHub';
import { ChartOfAccountsModal } from '../modals/ChartOfAccountsModal';
import { YearEndClosingModal } from '../modals/YearEndClosingModal';
import { AddNewAccountModal } from '../modals/AddNewAccountModal';

const PRIMARY_SECTIONS: SettingsSectionId[] = ['invoices', 'printing', 'inventory'];

const ADVANCED_TOOL_SECTIONS: SettingsSectionId[] = [
  'identity',
  'invoices',
  'printing',
  'inventory',
  'accounting',
  'security',
  'notifications',
  'maintenance',
];

type SettingsCategoryId =
  | 'company_branches'
  | 'account_sync'
  | 'users_permissions'
  | 'invoices_printing'
  | 'advanced_tools'
  | 'appearance_support';

interface SettingsCategoryDef {
  id: SettingsCategoryId;
  title: string;
  subtitle: string;
  icon: React.ElementType;
}

const SETTINGS_CATEGORIES: SettingsCategoryDef[] = [
  {
    id: 'company_branches',
    title: 'ملف الشركة والفروع',
    subtitle: 'بيانات المنشأة والشعار، ملفات الشركات المتعددة، إدارة الفروع، العملات وأسعار الصرف',
    icon: Building2,
  },
  {
    id: 'account_sync',
    title: 'الحساب والمزامنة السحابية',
    subtitle: 'تسجيل الدخول بحساب Google، حالة المزامنة، النسخ الاحتياطي السحابي، تصدير/استيراد ملف JSON',
    icon: UserCircle2,
  },
  {
    id: 'users_permissions',
    title: 'المستخدمون والصلاحيات',
    subtitle: 'مدير النظام، الكاشير، المحاسب، أمين المخزن، صلاحيات الشاشات والعمليات',
    icon: ShieldCheck,
  },
  {
    id: 'invoices_printing',
    title: 'إعدادات الفواتير والطباعة',
    subtitle: 'قالب الفاتورة، الطباعة الحرارية 80mm / A4، الباركود ورمز QR، الضرائب والخصومات',
    icon: FileText,
  },
  {
    id: 'advanced_tools',
    title: 'الإعدادات والأدوات المتقدمة (100 أداة)',
    subtitle: 'القائمة المصنفة الكاملة لأدوات النظام (1 إلى 100) مع شريط بحث سريع',
    icon: Settings,
  },
  {
    id: 'appearance_support',
    title: 'المظهر والدعم الفني',
    subtitle: 'الوضع الليلي/النهاري، تعليمات النظام التفاعلية، تواصل مع فريق الدعم',
    icon: Palette,
  },
];

function getParentCategoryForSection(sec: SettingsSectionId): SettingsCategoryId {
  if (sec === 'identity' || sec === 'companies' || sec === 'branches' || sec === 'accounting') {
    return 'company_branches';
  }
  if (sec === 'account_login' || sec === 'ai_assistant' || sec === 'backup_restore' || sec === 'network_subscriptions') {
    return 'account_sync';
  }
  if (sec === 'admin_center' || sec === 'security') {
    return 'users_permissions';
  }
  if (sec === 'invoices' || sec === 'printing') {
    return 'invoices_printing';
  }
  if (sec === 'guide' || sec === 'support') {
    return 'appearance_support';
  }
  return 'advanced_tools';
}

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
    activeCompany,
    activeBranch,
    branches,
    companies,
    selectedCurrency,
    settingsUnlocked,
    unlockSettingsWithPin,
    lockSettingsPanel,
    openModal,
  } = useApp();

  // Collapsed by default (null = clean Onyx ERP category menu)
  const [expandedCategory, setExpandedCategory] = useState<SettingsCategoryId | null>(null);
  const [activeSection, setActiveSection] = useState<SettingsSectionId | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedTool, setHighlightedTool] = useState<number | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isQuickBackingUp, setIsQuickBackingUp] = useState(false);
  const [settingsPinInput, setSettingsPinInput] = useState('');
  const [settingsPinError, setSettingsPinError] = useState<string | null>(null);

  useEffect(() => {
    if (!settingsInitialSection) return;
    if (settingsInitialSection === 'hub') {
      setActiveSection(null);
      setExpandedCategory(null);
      setHighlightedTool(null);
      setSettingsInitialSection(null);
      return;
    }
    const valid = SETTINGS_SECTIONS.some((s) => s.id === settingsInitialSection);
    if (valid) {
      const targetSec = settingsInitialSection as SettingsSectionId;
      setActiveSection(targetSec);
      setExpandedCategory(getParentCategoryForSection(targetSec));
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
    if (highlightedTool === null || !activeSection) return;
    const scrollTimer = setTimeout(() => {
      const el = document.getElementById(`setting-tool-${highlightedTool}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 80);
    const clearTimer = setTimeout(() => setHighlightedTool(null), 3200);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [highlightedTool, activeSection]);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return ALL_SETTINGS_TOOLS_INDEX.filter(
      (item) =>
        String(item.num) === q ||
        item.title.toLowerCase().includes(q) ||
        item.desc.toLowerCase().includes(q)
    ).slice(0, 15);
  }, [searchQuery]);

  const openSectionScreen = (targetSection: SettingsSectionId, toolNum: number | null = null) => {
    setActiveSection(targetSection);
    setExpandedCategory(getParentCategoryForSection(targetSection));
    setHighlightedTool(toolNum);
    setSearchQuery('');
  };

  const handleQuickBackup = async () => {
    setIsQuickBackingUp(true);
    const res = await quickBackupToPhone();
    setIsQuickBackingUp(false);
    showToast(res.message);
  };

  const toggleCategory = (catId: SettingsCategoryId) => {
    setExpandedCategory((prev) => (prev === catId ? null : catId));
  };

  const activeMeta = activeSection
    ? SETTINGS_SECTIONS.find((s) => s.id === activeSection) || SETTINGS_SECTIONS[0]
    : null;
  const activeParentCategory = activeSection
    ? SETTINGS_CATEGORIES.find((c) => c.id === getParentCategoryForSection(activeSection))
    : null;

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
          className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-xs space-y-4 text-center"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-[#0E5A44] dark:text-emerald-400 flex items-center justify-center mx-auto">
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
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-lg font-mono tracking-widest font-black text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
          {settingsPinError && (
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {settingsPinError}
            </div>
          )}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-2.5 rounded-xl app-accent-bg text-xs font-black cursor-pointer"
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

  // Focused Sub-Screen when user selects an option from any expanded category
  if (activeSection && activeMeta) {
    const isPrimarySection = PRIMARY_SECTIONS.includes(activeSection);
    return (
      <div className="max-w-5xl mx-auto space-y-4 pb-12">
        {/* Clean ERP Breadcrumb & Back Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                setActiveSection(null);
                setHighlightedTool(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <ArrowRight className="w-4 h-4 shrink-0" />
              <span>أقسام الإعدادات</span>
            </button>
            <div className="min-w-0">
              {activeParentCategory && (
                <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                  إعدادات النظام / {activeParentCategory.title}
                </div>
              )}
              <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                {activeMeta.label}
              </h1>
            </div>
          </div>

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
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-500 text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <Lock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>{storeSettings.settingsPinLockEnabled ? 'قفل الإعدادات' : 'قفل النظام'}</span>
            </button>
          )}
        </div>

        {/* Active Sub-Panel */}
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          {activeSection === 'account_login' ? (
            <AccountLoginSyncPanel
              onNotify={showToast}
              onSwitchSection={(secId) => openSectionScreen(secId)}
            />
          ) : activeSection === 'ai_assistant' ? (
            <AiAssistantSettingsPanel onNotify={showToast} />
          ) : activeSection === 'backup_restore' ? (
            <BackupRestorePanel
              onNotify={showToast}
              onSwitchSection={(secId) => openSectionScreen(secId)}
            />
          ) : activeSection === 'companies' ? (
            <CompanyProfilesPanel
              onNotify={showToast}
              onSwitchSection={(secId) => openSectionScreen(secId)}
            />
          ) : activeSection === 'admin_center' ? (
            <AdminManagerPanel
              onNotify={showToast}
              onOpenAuditLog={() => setActiveTab('audit_log')}
            />
          ) : activeSection === 'branches' ? (
            <BranchesManagementPanel onNotify={showToast} />
          ) : activeSection === 'network_subscriptions' ? (
            <NetworkSubscriptionsPanel onNotify={showToast} />
          ) : activeSection === 'support' ? (
            <SupportTeamPanel
              onSwitchInternalSection={(targetSec) => openSectionScreen(targetSec)}
            />
          ) : activeSection === 'guide' ? (
            <SystemGuidePanel
              onSwitchInternalSection={(targetSec) => openSectionScreen(targetSec)}
            />
          ) : activeSection === 'identity' ? (
            <StoreIdentityStudio
              highlightedTool={highlightedTool}
              onNotify={showToast}
              onOpenStandalone={() => setActiveTab('store_identity')}
            />
          ) : isPrimarySection ? (
            <SettingsPanelsPrimary
              section={activeSection}
              highlightedTool={highlightedTool}
              onNotify={showToast}
              onOpenSettingsModal={setActiveSettingsModal}
            />
          ) : (
            <SettingsPanelsSecondary
              section={activeSection}
              highlightedTool={highlightedTool}
              onNotify={showToast}
              onOpenSettingsModal={setActiveSettingsModal}
              onOpenChartOfAccounts={() => setIsChartOpen(true)}
              onOpenYearEndClosing={() => setIsYearEndOpen(true)}
            />
          )}
        </section>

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
        {toastMsg && (
          <div
            role="status"
            className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-emerald-800 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-emerald-600 flex items-center gap-2 text-xs font-bold"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}
      </div>
    );
  }

  // Main Collapsed Accordion ERP Settings Menu
  return (
    <div className="max-w-4xl mx-auto space-y-4 pb-12">
      {/* Calm ERP Header */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
            aria-label="العودة للرئيسية"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 text-[#0E5A44] dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Settings className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white leading-tight">
              إعدادات النظام
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              اختر القسم المطلوب لتعديل إعدادات المنشأة والحسابات والفواتير والأدوات
            </p>
          </div>
        </div>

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
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-500 text-xs font-bold transition-colors cursor-pointer shrink-0"
          >
            <Lock className="w-4 h-4 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">
              {storeSettings.settingsPinLockEnabled ? 'قفل الإعدادات' : 'قفل النظام'}
            </span>
          </button>
        )}
      </div>

      {/* 6 Uniform Full-Width Accordion Categories (All Collapsed by Default) */}
      <div className="space-y-3">
        {SETTINGS_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const isOpen = expandedCategory === cat.id;

          return (
            <div
              key={cat.id}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden transition-colors"
            >
              {/* Uniform Full-Width Category Card Header */}
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => toggleCategory(cat.id)}
                className="w-full px-4 py-3.5 min-h-[72px] flex items-center gap-3.5 text-right hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                {/* Right: Unified Icon Box */}
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800/60 text-[#0E5A44] dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5" />
                </div>

                {/* Center: Title + Short Description (Never clipped) */}
                <div className="flex-1 min-w-0 text-right">
                  <h2 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white leading-snug">
                    {cat.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {cat.subtitle}
                  </p>
                </div>

                {/* Left: Expand / Collapse Chevron */}
                <ChevronDown
                  className={`w-5 h-5 text-slate-400 shrink-0 transition-transform duration-200 ${
                    isOpen ? 'rotate-180 text-[#0E5A44] dark:text-emerald-400' : ''
                  }`}
                />
              </button>

              {/* Smoothly Expanded Sub-Options */}
              {isOpen && (
                <div className="border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30">
                  {/* Category 1: ملف الشركة والفروع */}
                  {cat.id === 'company_branches' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <SubOptionRow
                        icon={Store}
                        title="بيانات المنشأة والشعار"
                        desc={`${storeSettings.storeName || activeCompany.name} — الاسم التجاري، الشعار الرسمي، العنوان، والرقم الضريبي`}
                        onClick={() => openSectionScreen('identity')}
                      />
                      <SubOptionRow
                        icon={Briefcase}
                        title="ملفات الشركات المتعددة"
                        desc={`${companies.length} ملف شركة مسجل — إنشاء شركة مستقلة أو التبديل بين الأنشطة التجارية`}
                        onClick={() => openSectionScreen('companies')}
                      />
                      <SubOptionRow
                        icon={Building2}
                        title="إدارة الفروع والربط السحابي"
                        desc={`الفرع النشط: ${activeBranch.name} (${branches.length} فروع) — تخصيص المخزن والصندوق لكل فرع`}
                        onClick={() => openSectionScreen('branches')}
                      />
                      <SubOptionRow
                        icon={Coins}
                        title="العملات وأسعار الصرف"
                        desc={`العملة الحالية: ${selectedCurrency} — أسعار الصرف (يمني / سعودي / دولار) واستعادة العملات`}
                        onClick={() => openSectionScreen('accounting', 53)}
                      />
                    </div>
                  )}

                  {/* Category 2: الحساب والمزامنة السحابية */}
                  {cat.id === 'account_sync' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <SubOptionRow
                        icon={UserCircle2}
                        title="تسجيل الدخول بحساب Google وحالة المزامنة"
                        desc={
                          firebaseUser
                            ? `متصل بحساب ${firebaseUser.email || firebaseUser.displayName || 'Google'} — إدارة الحسابات المضافة والمزامنة`
                            : 'ربط حساب Google للمزامنة اللحظية بين الأجهزة وتعدد الفروع'
                        }
                        onClick={() => openSectionScreen('account_login')}
                      />
                      <SubOptionRow
                        icon={ArchiveRestore}
                        title="النسخ الاحتياطي السحابي وتصدير/استيراد ملف JSON"
                        desc="رفع نسخة احتياطية إلى السحابة، تنزيل نسخة JSON باسم الشركة، واستعادة البيانات"
                        onClick={() => openSectionScreen('backup_restore')}
                      />
                      <SubOptionRow
                        icon={Smartphone}
                        title={
                          isQuickBackingUp
                            ? 'جارٍ تصدير النسخة الاحتياطية...'
                            : 'نسخ احتياطي سريع إلى الهاتف الآن (JSON)'
                        }
                        desc="حفظ نسخة كاملة فورية لبيانات الشركة النشطة بصيغة JSON على جهازك"
                        onClick={() => {
                          if (!isQuickBackingUp) {
                            void handleQuickBackup();
                          }
                        }}
                      />
                      <SubOptionRow
                        icon={Wifi}
                        title="المزامنة عبر Wi-Fi والاشتراكات"
                        desc="ربط نقاط البيع عبر الشبكة المحلية بدون إنترنت وإدارة باقة الاشتراك"
                        onClick={() => openSectionScreen('network_subscriptions')}
                      />
                    </div>
                  )}

                  {/* Category 3: المستخدمون والصلاحيات */}
                  {cat.id === 'users_permissions' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <SubOptionRow
                        icon={UserCog}
                        title="مدير النظام والأدوار (المدير، الكاشير، المحاسب، أمين المخزن)"
                        desc="إضافة الموظفين، تعيين الوظيفة والفرع، وتحديد صلاحيات الوصول الكاملة"
                        onClick={() => openSectionScreen('admin_center')}
                      />
                      <SubOptionRow
                        icon={ShieldCheck}
                        title="صلاحيات الشاشات والعمليات والأمان (PIN والبصمة)"
                        desc="قفل التطبيق برمز مرور، بصمة الإصبع، القفل التلقائي عند الخمول، وحماية الأرقام"
                        onClick={() => openSectionScreen('security')}
                      />
                      <SubOptionRow
                        icon={Lock}
                        title="سجل الرقابة والتعديلات الحساسة"
                        desc="مراجعة عمليات الحذف، تعديل الأسعار، ومحاولات الدخول غير المصرح بها"
                        onClick={() => setActiveTab('audit_log')}
                      />
                    </div>
                  )}

                  {/* Category 4: إعدادات الفواتير والطباعة */}
                  {cat.id === 'invoices_printing' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <SubOptionRow
                        icon={FileText}
                        title="الضرائب والخصومات وإعدادات الفواتير"
                        desc="ضريبة القيمة المضافة، طريقة الخصم، ترقيم الفواتير، ومنع البيع بالسالب أو تحت التكلفة"
                        onClick={() => openSectionScreen('invoices')}
                      />
                      <SubOptionRow
                        icon={Printer}
                        title="قالب الفاتورة، الطباعة الحرارية 80mm / A4، والباركود وQR"
                        desc="مقاس الورق الافتراضي، التصدير كصورة PNG، رمز الاستجابة السريع QR، والباركود"
                        onClick={() => openSectionScreen('printing')}
                      />
                      <SubOptionRow
                        icon={SlidersHorizontal}
                        title="إعداد طابعة البلوتوث الحرارية وطابعة الشبكة"
                        desc="إقران طابعة POS المحمولة أو ضبط عنوان IP لطابعة الكاشير الشبكية"
                        onClick={() => openModal('bluetoothPrinter')}
                      />
                    </div>
                  )}

                  {/* Category 5: الإعدادات والأدوات المتقدمة (100 أداة) */}
                  {cat.id === 'advanced_tools' && (
                    <div className="p-4 space-y-3">
                      {/* Quick Search across 100 tools */}
                      <div className="relative">
                        <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="ابحث برقم الأداة (1 إلى 100) أو باسم الميزة مثل: بلوتوث، سقف الديون، ضريبة، Excel..."
                          className="w-full pr-10 pl-10 py-2.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-600 font-semibold"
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
                      </div>

                      {searchQuery.trim() ? (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 max-h-80 overflow-y-auto">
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
                                  onClick={() => openSectionScreen(item.section, item.num)}
                                  className="w-full p-3 text-right hover:bg-emerald-50/50 dark:hover:bg-slate-800/60 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                                      <span className="font-mono text-[#0E5A44] dark:text-emerald-400 ml-1.5 tabular-nums">
                                        #{String(item.num).padStart(2, '0')}
                                      </span>
                                      {item.title}
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                      {item.desc}
                                    </p>
                                  </div>
                                  <span className="text-[11px] font-bold text-slate-500 shrink-0">
                                    {secMeta?.label}
                                  </span>
                                </button>
                              );
                            })
                          )}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 overflow-hidden">
                          {SETTINGS_SECTIONS.filter((sec) =>
                            ADVANCED_TOOL_SECTIONS.includes(sec.id)
                          ).map((sec) => {
                            const SecIcon = sec.icon;
                            return (
                              <button
                                key={sec.id}
                                type="button"
                                onClick={() => openSectionScreen(sec.id)}
                                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-emerald-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <SecIcon className="w-4 h-4 text-[#0E5A44] dark:text-emerald-400 shrink-0" />
                                  <div className="min-w-0">
                                    <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                                      {sec.code}. {sec.label}
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                                      {sec.description}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                                    {sec.range}
                                  </span>
                                  <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Category 6: المظهر والدعم الفني */}
                  {cat.id === 'appearance_support' && (
                    <div className="divide-y divide-slate-100 dark:divide-slate-800">
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-right hover:bg-emerald-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {isDark ? (
                            <Sun className="w-4 h-4 text-amber-500 shrink-0" />
                          ) : (
                            <Moon className="w-4 h-4 text-[#0E5A44] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              مظهر التطبيق ({isDark ? 'الوضع الليلي مفعّل' : 'الوضع النهاري مفعّل'})
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              اضغط للتبديل الفوري بين الوضع النهاري والوضع الليلي
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-[#0E5A44] dark:text-emerald-400 shrink-0">
                          {isDark ? 'تبديل للنهاري' : 'تبديل لليلي'}
                        </span>
                      </button>

                      <div className="px-4 py-3 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <SlidersHorizontal className="w-4 h-4 text-[#0E5A44] dark:text-emerald-400 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                              شريط السحب السريع بالرئيسية
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              تحديث وإعادة قراءة البيانات عند السحب بالصفحة الرئيسية
                            </p>
                          </div>
                        </div>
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
                          className="w-4 h-4 accent-[#0E5A44] rounded cursor-pointer shrink-0"
                        />
                      </div>

                      <SubOptionRow
                        icon={BookOpen}
                        title="تعليمات النظام التفاعلية"
                        desc="الدليل المكتوب الشامل لكل أقسام ومميزات تاجر سوفت مع انتقال مباشر للشاشات"
                        onClick={() => openSectionScreen('guide')}
                      />
                      <SubOptionRow
                        icon={Headphones}
                        title="تواصل مع فريق الدعم"
                        desc="المساعدة الفورية وطرق التواصل المباشر مع الدعم الفني لتاجر سوفت"
                        onClick={() => openSectionScreen('support')}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Toast Notification (Respects Tool #90) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-emerald-800 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-emerald-600 flex items-center gap-2 text-xs font-bold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};

const SubOptionRow: React.FC<{
  icon: React.ElementType;
  title: string;
  desc: string;
  onClick: () => void;
}> = ({ icon: Icon, title, desc, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full px-4 py-3.5 min-h-[56px] flex items-center justify-between gap-3 text-right hover:bg-emerald-50/50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
  >
    <div className="flex items-center gap-3 min-w-0">
      <Icon className="w-4 h-4 text-[#0E5A44] dark:text-emerald-400 shrink-0" />
      <div className="min-w-0">
        <div className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white leading-snug">
          {title}
        </div>
        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
          {desc}
        </p>
      </div>
    </div>
    <ChevronLeft className="w-4 h-4 text-slate-400 shrink-0" />
  </button>
);
