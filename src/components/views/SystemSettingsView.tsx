import React, { useState, useEffect } from 'react';
import {
  ArrowRight,
  User,
  Printer,
  ShieldCheck,
  FolderTree,
  Boxes,
  Scale,
  Database,
  Receipt,
  Percent,
  Barcode,
  Bell,
  SlidersHorizontal,
  KeyRound,
  Lock,
  ChevronLeft,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Sun,
  Moon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  PersonalDataPanel,
  PrintOptionsPanel,
  SecurityOptionsPanel,
  CategoriesPanel,
  ItemGroupsPanel,
  UnitsPanel,
  BackupOptionsPanel,
  ThermalPrinterPanel,
  TaxPanel,
  BarcodePrinterPanel,
  NotificationsPanel,
  OtherOptionsPanel,
} from '../settings/VerticalSettingsSubPanels';

export type SettingsListItemId =
  | 'personal_data'
  | 'print_options'
  | 'security_options'
  | 'categories'
  | 'item_groups'
  | 'units'
  | 'backup_options'
  | 'thermal_printer'
  | 'tax'
  | 'barcode_printer'
  | 'notifications'
  | 'other_options'
  | 'subscription';

interface SettingsItemDef {
  id: SettingsListItemId;
  title: string;
  subtitle: string;
  icon: React.ElementType;
}

const SETTINGS_ITEMS: SettingsItemDef[] = [
  {
    id: 'personal_data',
    title: 'البيانات الشخصية',
    subtitle: 'اسم المتجر، اسم التاجر، رقم الهاتف، العنوان، وبيانات الهوية',
    icon: User,
  },
  {
    id: 'print_options',
    title: 'خيارات الطباعة',
    subtitle: 'مقاس الورق (A4 / 80mm)، ترويسة وتذييل الفاتورة، والطباعة التلقائية',
    icon: Printer,
  },
  {
    id: 'security_options',
    title: 'خيارات الأمان',
    subtitle: 'رمز الأمان (PIN)، قفل الشاشة التلقائي، وصلاحيات العمليات',
    icon: ShieldCheck,
  },
  {
    id: 'categories',
    title: 'التصنيفات',
    subtitle: 'إدارة أقسام وتصنيفات المنتجات والأصناف التجارية',
    icon: FolderTree,
  },
  {
    id: 'item_groups',
    title: 'مجموعة الصنف',
    subtitle: 'باقات الأصناف، العروض المجمعة، وتصنيف المجموعات السلعية',
    icon: Boxes,
  },
  {
    id: 'units',
    title: 'وحدات القياس',
    subtitle: 'وحدات القياس (حبة، كرتون، درزن، باكت، كيلو) ومعاملات التحويل',
    icon: Scale,
  },
  {
    id: 'backup_options',
    title: 'خيارات حفظ البيانات',
    subtitle: 'النسخ الاحتياطي السحابي، تصدير ملفات JSON، واستعادة البيانات',
    icon: Database,
  },
  {
    id: 'thermal_printer',
    title: 'الطابعة الحرارية',
    subtitle: 'إعدادات طابعات الإيصالات 80mm/58mm، البلوتوث وتغذية الورق',
    icon: Receipt,
  },
  {
    id: 'tax',
    title: 'الضريبة',
    subtitle: 'ضريبة القيمة المضافة (VAT)، النسبة المئوية، والرقم الضريبي',
    icon: Percent,
  },
  {
    id: 'barcode_printer',
    title: 'طابعة باركود الأصناف',
    subtitle: 'مقاس ملصقات الباركود، طباعة الأسعار، وتصميم بطاقة الصنف',
    icon: Barcode,
  },
  {
    id: 'notifications',
    title: 'خيارات الإشعارات',
    subtitle: 'تنبيهات نواقص المخزون، تواريخ الصلاحية، وأصوات الباركود',
    icon: Bell,
  },
  {
    id: 'other_options',
    title: 'خيارات أخرى',
    subtitle: 'الوضع الليلي، العملة الافتراضية، الذكاء الاصطناعي، والدعم الفني',
    icon: SlidersHorizontal,
  },
  {
    id: 'subscription',
    title: 'تفعيل الاشتراك',
    subtitle: 'ترخيص وتفعيل النسخة السحابية المتكاملة للنظام',
    icon: KeyRound,
  },
];

export const SystemSettingsView: React.FC = () => {
  const {
    setActiveTab,
    isDark,
    toggleTheme,
    storeSettings,
    securitySettings,
    settingsInitialSection,
    setSettingsInitialSection,
    settingsUnlocked,
    unlockSettingsWithPin,
    lockSettingsPanel,
    lockApp,
    setIsAiAssistantOpen,
  } = useApp();

  const [activeItemId, setActiveItemId] = useState<SettingsListItemId | null>(null);
  const [showSubscriptionAlert, setShowSubscriptionAlert] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
  };

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Handle cross-navigation from other parts of the app
  useEffect(() => {
    if (!settingsInitialSection) return;
    const map: Record<string, SettingsListItemId> = {
      identity: 'personal_data',
      printing: 'print_options',
      security: 'security_options',
      categories: 'categories',
      inventory: 'item_groups',
      units: 'units',
      maintenance: 'backup_options',
      backup_restore: 'backup_options',
      thermal_printer: 'thermal_printer',
      tax: 'tax',
      barcode: 'barcode_printer',
      notifications: 'notifications',
      other: 'other_options',
      ai_assistant: 'other_options',
      support: 'other_options',
      guide: 'other_options',
    };

    if (map[settingsInitialSection]) {
      setActiveItemId(map[settingsInitialSection]);
    }
    setSettingsInitialSection(null);
  }, [settingsInitialSection, setSettingsInitialSection]);

  // Security PIN lock check
  if (storeSettings.settingsPinLockEnabled && !settingsUnlocked) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 text-right" dir="rtl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (unlockSettingsWithPin(pinInput)) {
              setPinInput('');
              setPinError(null);
            } else {
              setPinError('رمز الأمان (PIN) غير صحيح — يرجى إدخال رمز المدير المعتمد.');
            }
          }}
          className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-xl space-y-4 text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[#00796B] dark:text-teal-400 flex items-center justify-center mx-auto shadow-sm">
            <Lock className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              الإعدادات محمية برمز أمان (PIN)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              أدخل رمز المدير السري للوصول إلى إعدادات النظام وقائمة الخيارات.
            </p>
          </div>
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={6}
            value={pinInput}
            onChange={(e) => {
              setPinInput(e.target.value.replace(/\D/g, ''));
              setPinError(null);
            }}
            placeholder="••••"
            className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center text-xl font-mono tracking-widest font-black text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
          />
          {pinError && (
            <div className="text-xs font-bold text-rose-600 dark:text-rose-400">
              {pinError}
            </div>
          )}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white text-xs font-black cursor-pointer shadow-sm transition-all"
            >
              فتح الإعدادات
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              رجوع
            </button>
          </div>
        </form>
      </div>
    );
  }

  // Active Sub-panel Screen
  const activeItemDef = activeItemId ? SETTINGS_ITEMS.find((i) => i.id === activeItemId) : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-16 text-right select-text" dir="rtl">
      {/* 1. الشريط العلوي بلون أزرق مخضر (#00796B) مع سهم رجوع */}
      <header className="sticky top-0 z-30 bg-[#00796B] dark:bg-[#00695c] text-white shadow-md">
        <div className="max-w-2xl mx-auto px-4 h-14 sm:h-16 flex items-center justify-between gap-3">
          {/* سهم الرجوع + العنوان */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (activeItemId) {
                  setActiveItemId(null);
                } else {
                  setActiveTab('home');
                }
              }}
              className="p-2 -mr-1.5 rounded-xl hover:bg-white/15 active:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
              title={activeItemId ? 'رجوع لقائمة الإعدادات' : 'رجوع للشاشة الرئيسية'}
              aria-label="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>

            <h1 className="text-base sm:text-lg font-black text-white truncate">
              {activeItemDef ? activeItemDef.title : 'الإعدادات'}
            </h1>
          </div>

          {/* أزرار الإجراءات السريعة في الشريط العلوي */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl hover:bg-white/15 text-white transition-colors cursor-pointer"
              title={isDark ? 'الوضع النهاري' : 'الوضع الليلي'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-300" /> : <Moon className="w-4 h-4 text-white" />}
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
                className="p-2 rounded-xl hover:bg-white/15 text-white transition-colors cursor-pointer"
                title="قفل الإعدادات"
              >
                <Lock className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 2. المحتوى الرئيسي */}
      <main className="w-full max-w-2xl mx-auto px-3 sm:px-4 pt-3.5 sm:pt-5 space-y-3 sm:space-y-3.5">
        {/* إذا كان المستخدم داخل أحد العناصر الفرعية 1-12 */}
        {activeItemId && activeItemId !== 'subscription' ? (
          <div className="animate-in fade-in slide-in-from-right-4 duration-200">
            {activeItemId === 'personal_data' && (
              <PersonalDataPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'print_options' && (
              <PrintOptionsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'security_options' && (
              <SecurityOptionsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'categories' && (
              <CategoriesPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'item_groups' && (
              <ItemGroupsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'units' && (
              <UnitsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'backup_options' && (
              <BackupOptionsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'thermal_printer' && (
              <ThermalPrinterPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'tax' && (
              <TaxPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'barcode_printer' && (
              <BarcodePrinterPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'notifications' && (
              <NotificationsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
            {activeItemId === 'other_options' && (
              <OtherOptionsPanel onNotify={showToast} onBack={() => setActiveItemId(null)} />
            )}
          </div>
        ) : (
          /* القائمة العمودية النظيفة المناسبة للجوال (13 عنصراً مرتبة بدقة) */
          <div className="space-y-3 animate-in fade-in duration-150">
            {/* بطاقة مميزة للوصول السريع للذكاء الاصطناعي ومساعد التطبيق (الحفاظ على الإضافات السابقة) */}
            <div
              onClick={() => setIsAiAssistantOpen(true)}
              className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-md flex items-center justify-between gap-3 cursor-pointer hover:opacity-95 active:scale-99 transition-all"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black flex items-center gap-1.5 truncate">
                    <span>الذكاء الاصطناعي ومساعد للتطبيق</span>
                    <span className="px-1.5 py-0.2 rounded-md bg-white/25 text-[10px] font-bold">نشط ✨</span>
                  </h3>
                  <p className="text-[11px] text-purple-100 truncate mt-0.5">
                    توليد الصور والفيديوهات، قراءة الفواتير، وتحليل الأعمال
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="px-3 py-1.5 rounded-xl bg-white text-purple-900 font-bold text-xs shadow-xs hover:bg-purple-50 shrink-0 cursor-pointer"
              >
                فتح
              </button>
            </div>

            {/* القائمة العمودية النظيفة (أيقونات دائرية زرقاء، فاصل خفيف، سهم > يسار كل صف) */}
            <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80">
              {SETTINGS_ITEMS.map((item) => {
                const Icon = item.icon;
                const isSubscription = item.id === 'subscription';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (isSubscription) {
                        setShowSubscriptionAlert(true);
                      } else {
                        setActiveItemId(item.id);
                      }
                    }}
                    className="w-full px-4 py-3.5 sm:py-4 min-h-[64px] flex items-center justify-between text-right hover:bg-slate-50/90 dark:hover:bg-slate-800/60 active:bg-slate-100 dark:active:bg-slate-800 transition-colors cursor-pointer group"
                  >
                    {/* يمين: أيقونة دائرية زرقاء + اسم العنصر ووصفه */}
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-blue-600 dark:bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 text-right">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                          {item.title}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed line-clamp-1">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* يسار: شارة مقفل لتفعيل الاشتراك + سهم > */}
                    <div className="flex items-center gap-2.5 shrink-0">
                      {isSubscription && (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-700 flex items-center gap-1 shadow-2xs">
                          <Lock className="w-3 h-3" />
                          <span>مقفل</span>
                        </span>
                      )}
                      <ChevronLeft className="w-5 h-5 text-slate-400 dark:text-slate-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* 3. نافذة تنبيه «تفعيل الاشتراك» المطلوبة بدقة */}
      {showSubscriptionAlert && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
          dir="rtl"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-center space-y-4 animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* أيقونة القفل والتنبيه */}
            <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-inner">
              <Lock className="w-8 h-8" />
            </div>

            {/* العنوان والرسالة المطلوبة بالحرف */}
            <div className="space-y-2">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تفعيل الاشتراك
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                عذراً، تفعيل الاشتراك ليس مفعلاً حالياً. يرجى التواصل مع الإدارة لتفعيل النسخة.
              </p>
            </div>

            {/* زر حسناً */}
            <button
              type="button"
              onClick={() => setShowSubscriptionAlert(false)}
              className="w-full py-3 rounded-2xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-sm shadow-md transition-all active:scale-95 cursor-pointer"
            >
              حسناً
            </button>
          </div>
        </div>
      )}

      {/* 4. إشعار منبثق سريع (Toast) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-teal-900 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-teal-700 flex items-center gap-2 text-xs font-bold animate-in fade-in duration-150"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
