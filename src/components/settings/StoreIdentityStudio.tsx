import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  FileText,
  Image as ImageIcon,
  LayoutGrid,
  MapPin,
  Maximize2,
  Moon,
  Palette,
  Phone,
  RotateCcw,
  Settings,
  Store,
  Sun,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { compressImageFile, formatBytesArabic } from '../../utils/mediaPermissions';

export const DEFAULT_HOME_MENU_ORDER = [
  'warehouse',
  'accounting',
  'products',
  'currencies',
  'reports',
] as const;

export const HOME_ACCORDION_META: Record<
  string,
  { id: string; label: string; desc: string }
> = {
  warehouse: {
    id: 'warehouse',
    label: 'عمليات مخزنية',
    desc: 'توريد، صرف، تحويل، تسوية، إضافة مخزن، وجرد مخزني',
  },
  accounting: {
    id: 'accounting',
    label: 'قوائم الحسابات والقيود',
    desc: 'القيود اليومية، القيد الافتتاحي، حركة الصندوق، وشجرة الحسابات',
  },
  products: {
    id: 'products',
    label: 'دليل الأصناف',
    desc: 'إدارة المنتجات، أسعار البيع، الوحدات، وعروض الأسعار',
  },
  currencies: {
    id: 'currencies',
    label: 'العملات وأسعار الصرف',
    desc: 'إدارة العملات المتعددة وتحديث أسعار الصرف',
  },
  reports: {
    id: 'reports',
    label: 'التقارير الشاملة',
    desc: 'ميزان المراجعة، حركة الأصناف، قائمة الدخل، والأرباح',
  },
};

export const EXTRA_HOME_WIDGETS = [
  {
    id: 'quick_actions',
    label: 'بطاقات الاختصارات السريعة (المبيعات، المشتريات، السندات)',
  },
  {
    id: 'commercial_strip',
    label: 'شريط الإضافات التجارية (POS، الأقساط، الكوبونات)',
  },
];

const ACCENT_PALETTES = [
  {
    id: 'teal' as const,
    label: 'تركواز تاجر',
    hex: '#0d9488',
    role: 'افتراضي متوازن',
  },
  {
    id: 'emerald' as const,
    label: 'أخضر زمردي',
    hex: '#059669',
    role: 'تجاري حيوي',
  },
  {
    id: 'indigo' as const,
    label: 'نيلي رسمي',
    hex: '#4f46e5',
    role: 'مؤسسي رصين',
  },
  {
    id: 'blue' as const,
    label: 'أزرق تجاري',
    hex: '#2563eb',
    role: 'تقني حديث',
  },
  {
    id: 'amber' as const,
    label: 'عنبر ذهبي',
    hex: '#d97706',
    role: 'كلاسيكي دافئ',
  },
];

const FONT_OPTIONS = [
  {
    id: 'cairo' as const,
    name: 'Cairo',
    label: 'خط Cairo الحديث (افتراضي)',
    css: "'Cairo', sans-serif",
    sample: 'تاجر سوفت — فاتورة رقم 1045 بقيمة 125,500 ر.ي',
  },
  {
    id: 'ibm' as const,
    name: 'IBM Plex Arabic',
    label: 'خط IBM Plex Sans Arabic الواضح',
    css: "'IBM Plex Sans Arabic', sans-serif",
    sample: 'تاجر سوفت — فاتورة رقم 1045 بقيمة 125,500 ر.ي',
  },
  {
    id: 'tajawal' as const,
    name: 'Tajawal',
    label: 'خط Tajawal التجاري الأنيق',
    css: "'Tajawal', sans-serif",
    sample: 'تاجر سوفت — فاتورة رقم 1045 بقيمة 125,500 ر.ي',
  },
];

const QUICK_FOOTER_TEMPLATES = [
  'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!',
  'البضاعة المباعة ترد وتستبدل خلال 3 أيام مع إحضار أصل الفاتورة.',
  'نشكركم على ثقتكم — يرجى مراجعة الأصناف والمبالغ قبل المغادرة.',
];

interface StoreIdentityStudioProps {
  standalone?: boolean;
  highlightedTool?: number | null;
  onNotify?: (msg: string) => void;
  onOpenStandalone?: () => void;
}

export const StoreIdentityStudio: React.FC<StoreIdentityStudioProps> = ({
  standalone = false,
  highlightedTool = null,
  onNotify,
  onOpenStandalone,
}) => {
  const {
    setActiveTab,
    isDark,
    toggleTheme,
    storeSettings,
    updateStoreSettings,
    addAuditLog,
  } = useApp();

  const [storeName, setStoreName] = useState(storeSettings.storeName || 'تاجر سوفت');
  const [merchantName, setMerchantName] = useState(storeSettings.merchantName || '');
  const [phone, setPhone] = useState(storeSettings.phone || '');
  const [secondaryPhone, setSecondaryPhone] = useState(storeSettings.secondaryPhone || '');
  const [address, setAddress] = useState(storeSettings.address || '');
  const [vatNumber, setVatNumber] = useState(storeSettings.vatNumber || '');
  const [crNumber, setCrNumber] = useState(storeSettings.crNumber || '');
  const [invoiceFooterNote, setInvoiceFooterNote] = useState(
    storeSettings.invoiceFooterNote || ''
  );
  const [logoPreview, setLogoPreview] = useState(storeSettings.logoUrl || '');
  const [isDraggingLogo, setIsDraggingLogo] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);
  const [localToast, setLocalToast] = useState<string | null>(null);

  useEffect(() => {
    setStoreName(storeSettings.storeName || 'تاجر سوفت');
    setMerchantName(storeSettings.merchantName || '');
    setPhone(storeSettings.phone || '');
    setSecondaryPhone(storeSettings.secondaryPhone || '');
    setAddress(storeSettings.address || '');
    setVatNumber(storeSettings.vatNumber || '');
    setCrNumber(storeSettings.crNumber || '');
    setInvoiceFooterNote(storeSettings.invoiceFooterNote || '');
    setLogoPreview(storeSettings.logoUrl || '');
  }, [storeSettings]);

  useEffect(() => {
    if (!localToast) return;
    const t = setTimeout(() => setLocalToast(null), 3200);
    return () => clearTimeout(t);
  }, [localToast]);

  const notify = (msg: string) => {
    if (onNotify) {
      onNotify(msg);
    } else if (storeSettings.enableToastPopups !== false) {
      setLocalToast(msg);
    }
  };

  const updateSetting = <K extends keyof typeof storeSettings>(
    key: K,
    value: (typeof storeSettings)[K],
    toastMsg?: string
  ) => {
    updateStoreSettings({ [key]: value });
    if (toastMsg) notify(toastMsg);
  };

  const processLogoFile = async (file: File | undefined) => {
    if (!file) return;
    setLogoError(null);
    const result = await compressImageFile(file, {
      maxSide: 320,
      quality: 0.84,
      maxFileSizeMB: 8,
      maxOutputKB: 48,
      preserveAlpha: true,
    });
    if (!result.ok || !result.dataUrl) {
      const errMsg = result.errorMessage || 'تعذر معالجة ملف الشعار المختار.';
      setLogoError(errMsg);
      notify(errMsg);
      return;
    }
    setLogoPreview(result.dataUrl);
    updateStoreSettings({ logoUrl: result.dataUrl });
    addAuditLog({
      actionType: 'settings_change',
      entityType: 'system',
      entityRef: 'شعار المتجر',
      description: 'رفع وتحديث الشعار الرسمي للمتجر',
      severity: 'normal',
    });
    const ratioNote = result.compressedBytes
      ? ` (تم ضغط الشعار من ${formatBytesArabic(result.originalBytes)} إلى ${formatBytesArabic(result.compressedBytes)})`
      : '';
    notify(`تم رفع وتحديث شعار المتجر بنجاح${ratioNote}!`);
  };

  const handleSaveIdentityDetails = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedStoreName = storeName.trim() || 'تاجر سوفت';
    updateStoreSettings({
      storeName: cleanedStoreName,
      merchantName: merchantName.trim(),
      phone: phone.trim(),
      secondaryPhone: secondaryPhone.trim(),
      address: address.trim(),
      vatNumber: vatNumber.trim(),
      crNumber: crNumber.trim(),
      invoiceFooterNote: invoiceFooterNote.trim(),
      logoUrl: logoPreview,
    });
    addAuditLog({
      actionType: 'settings_change',
      entityType: 'system',
      entityRef: 'هوية المتجر',
      description: `حفظ بيانات هوية المتجر (${cleanedStoreName})`,
      severity: 'normal',
    });
    notify('تم حفظ كافة بيانات الهوية والترويسة بنجاح!');
  };

  const hiddenSections = storeSettings.hiddenHomeSections || [];
  const rawOrder =
    storeSettings.homeSectionOrder && storeSettings.homeSectionOrder.length > 0
      ? storeSettings.homeSectionOrder
      : [...DEFAULT_HOME_MENU_ORDER];
  const orderedSectionIds = [
    ...rawOrder.filter((id) => Boolean(HOME_ACCORDION_META[id])),
    ...DEFAULT_HOME_MENU_ORDER.filter((id) => !rawOrder.includes(id)),
  ];

  const handleToggleHomeSection = (id: string) => {
    const next = hiddenSections.includes(id)
      ? hiddenSections.filter((x) => x !== id)
      : [...hiddenSections, id];
    updateSetting('hiddenHomeSections', next, 'تم تحديث ظهور أقسام الشاشة الرئيسية.');
  };

  const handleMoveHomeSection = (id: string, dir: -1 | 1) => {
    const idx = orderedSectionIds.indexOf(id);
    const targetIdx = idx + dir;
    if (idx < 0 || targetIdx < 0 || targetIdx >= orderedSectionIds.length) return;
    const next = [...orderedSectionIds];
    const [moved] = next.splice(idx, 1);
    next.splice(targetIdx, 0, moved);
    updateSetting('homeSectionOrder', next, 'تم تحديث ترتيب أقسام القائمة الرئيسية.');
  };

  const handleShowAllHomeSections = () => {
    updateStoreSettings({
      hiddenHomeSections: [],
      homeSectionOrder: [...DEFAULT_HOME_MENU_ORDER],
      showWelcomeBanner: true,
    });
    notify('تم إظهار كافة الأقسام واستعادة الترتيب الافتراضي.');
  };

  const activeAccent =
    ACCENT_PALETTES.find((p) => p.id === (storeSettings.accentColor || 'teal')) ||
    ACCENT_PALETTES[0];
  const activeFont =
    FONT_OPTIONS.find((f) => f.id === (storeSettings.uiFont || 'cairo')) ||
    FONT_OPTIONS[0];
  const visibleHomeCount = orderedSectionIds.filter(
    (id) => !hiddenSections.includes(id)
  ).length;

  const rowHighlightClass = (num: number) =>
    highlightedTool === num
      ? 'ring-2 ring-[var(--app-accent)] bg-slate-50/80 dark:bg-slate-800/60'
      : '';

  return (
    <div className={standalone ? 'max-w-7xl mx-auto space-y-5 pb-12' : 'space-y-5'}>
      {/* Standalone Top Header & Breadcrumb (when opened as its own dedicated page) */}
      {standalone && (
        <header className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-5 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
              aria-label="العودة للرئيسية"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={() => setActiveTab('home')}
                  className="hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  الرئيسية
                </button>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  الإعدادات المتقدمة
                </button>
                <span aria-hidden="true">/</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0">
                  الأدوات 01 – 10
                </span>
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5 truncate">
                استوديو الهوية التجارية والظهور العام للمتجر
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isDark ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
              <span>{isDark ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl app-accent-bg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Settings className="w-4 h-4" />
              <span>مركز الـ 100 أداة</span>
            </button>
          </div>
        </header>
      )}

      {/* Embedded Section Header (inside 100-tools SystemSettingsView) */}
      {!standalone && (
        <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-black app-accent-text tabular-nums">
                01
              </span>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                إعدادات الهوية والظهور العام للمتجر
              </h2>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تعديل اسم المتجر، رفع الشعار، تخصيص الألوان والخطوط، الوضع الليلي، وترتيب وإخفاء أقسام القائمة الرئيسية (أدوات 01 – 10)
            </p>
          </div>

          {onOpenStandalone && (
            <button
              type="button"
              onClick={onOpenStandalone}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5 app-accent-text" />
              <span>فتح في شاشة مخصصة</span>
            </button>
          )}
        </div>
      )}

      {/* Main 2-Column Studio Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column (Tools 01 - 10) */}
        <form
          onSubmit={handleSaveIdentityDetails}
          className="xl:col-span-7 space-y-6 text-xs"
        >
          {/* GROUP 1: Store Identity & Tax Header (Tools 01 - 04) */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  أولاً: الهوية التجارية والترويسة الرسمية
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  تظهر هذه البيانات في الشريط العلوي وجميع الفواتير المطبوعة وتصدير PNG / PDF
                </p>
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl app-accent-bg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Check className="w-3.5 h-3.5" />
                <span>حفظ الهوية والترويسة</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Tool 01: Store Name + Owner + Logo Upload */}
              <div
                id="setting-tool-1"
                className={`p-5 space-y-4 transition-colors ${rowHighlightClass(1)}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    01.
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      اسم المتجر، اسم التاجر، ورفع الشعار الرسمي
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      يمكنك سحب صورة الشعار أو اختيارها من الجهاز مع التحجيم التلقائي للحفظ السريع
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                  {/* Logo Upload Dropzone */}
                  <div
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDraggingLogo(true);
                    }}
                    onDragLeave={() => setIsDraggingLogo(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingLogo(false);
                      void processLogoFile(e.dataTransfer.files?.[0]);
                    }}
                    className={`md:col-span-5 p-4 rounded-xl border-2 border-dashed flex flex-col items-center justify-center text-center transition-colors ${
                      isDraggingLogo
                        ? 'border-[var(--app-accent)] bg-slate-50 dark:bg-slate-800/70'
                        : 'border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                    }`}
                  >
                    {logoPreview ? (
                      <div className="relative">
                        <img
                          src={logoPreview}
                          alt="شعار المتجر"
                          referrerPolicy="no-referrer"
                          className="w-20 h-20 object-contain rounded-xl border border-slate-200 dark:border-slate-700 bg-white p-1.5"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setLogoPreview('');
                            updateSetting('logoUrl', '', 'تمت إزالة شعار المتجر.');
                          }}
                          aria-label="حذف الشعار"
                          className="absolute -top-2 -right-2 p-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ) : (
                      <div className="w-14 h-14 rounded-xl app-accent-soft flex items-center justify-center">
                        <ImageIcon className="w-7 h-7" />
                      </div>
                    )}

                    <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                      <label className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl app-accent-bg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{logoPreview ? 'تغيير الشعار' : 'رفع شعار المتجر'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            void processLogoFile(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                          className="sr-only"
                        />
                      </label>
                      {logoPreview && (
                        <button
                          type="button"
                          onClick={() => {
                            setLogoPreview('');
                            setLogoError(null);
                            updateSetting('logoUrl', '', 'تمت إزالة شعار المتجر.');
                          }}
                          className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>إزالة</span>
                        </button>
                      )}
                    </div>
                    <span className="text-[10px] text-slate-400 mt-1.5">
                      PNG · JPG · WebP · SVG (ضغط تلقائي خفيف)
                    </span>
                    {logoError && (
                      <div
                        role="alert"
                        className="mt-2 p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-[11px] font-bold text-rose-600 dark:text-rose-300 text-right leading-relaxed"
                      >
                        {logoError}
                      </div>
                    )}
                  </div>

                  {/* Store & Merchant Names */}
                  <div className="md:col-span-7 flex flex-col justify-center gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        اسم المتجر / النشاط التجاري *
                      </label>
                      <div className="relative">
                        <Store className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                        <input
                          type="text"
                          value={storeName}
                          onChange={(e) => setStoreName(e.target.value)}
                          placeholder="تاجر سوفت للتجارة العامة"
                          required
                          className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                        اسم التاجر / المالك أو المدير المسؤول
                      </label>
                      <div className="relative">
                        <UserCheck className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                        <input
                          type="text"
                          value={merchantName}
                          onChange={(e) => setMerchantName(e.target.value)}
                          placeholder="مثال: قصي ال مهدي"
                          className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-white font-bold focus:outline-none focus:border-[var(--app-accent)]"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Tool 02: Phones & Address */}
              <div
                id="setting-tool-2"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(2)}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    02.
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      العنوان وأرقام الهواتف الرسمية
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      بيانات التواصل الجغرافي والاتصال التي تُطبع في الفاتورة وكشوفات الحساب
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      الهاتف الأساسي
                    </label>
                    <div className="relative">
                      <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="777000000"
                        className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums focus:outline-none focus:border-[var(--app-accent)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      الهاتف الفرعي / واتساب
                    </label>
                    <input
                      type="text"
                      value={secondaryPhone}
                      onChange={(e) => setSecondaryPhone(e.target.value)}
                      placeholder="733000000"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums focus:outline-none focus:border-[var(--app-accent)]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      العنوان والمدينة
                    </label>
                    <div className="relative">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="الشارع، المدينة"
                        className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-[var(--app-accent)]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Tool 03: VAT & CR */}
              <div
                id="setting-tool-3"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(3)}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    03.
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      الرقم الضريبي (VAT) والسجل التجاري (CR)
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      يُعتمد رسمياً في الفواتير الضريبية وتوليد رمز الاستجابة السريع QR
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      الرقم الضريبي (VAT)
                    </label>
                    <div className="relative">
                      <FileText className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                      <input
                        type="text"
                        value={vatNumber}
                        onChange={(e) => setVatNumber(e.target.value)}
                        placeholder="300XXXXXXXXXXXX"
                        className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums focus:outline-none focus:border-[var(--app-accent)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                      رقم السجل التجاري (CR)
                    </label>
                    <input
                      type="text"
                      value={crNumber}
                      onChange={(e) => setCrNumber(e.target.value)}
                      placeholder="1010XXXXXX"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono tabular-nums focus:outline-none focus:border-[var(--app-accent)]"
                    />
                  </div>
                </div>
              </div>

              {/* Tool 04: Invoice Footer Note */}
              <div
                id="setting-tool-4"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(4)}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                      04.
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        عبارة التذييل أسفل الفاتورة
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        رسالة شكر العميل أو شروط الاسترجاع المطبوعة نهاية كل فاتورة
                      </p>
                    </div>
                  </div>
                </div>

                <input
                  type="text"
                  value={invoiceFooterNote}
                  onChange={(e) => setInvoiceFooterNote(e.target.value)}
                  placeholder="شكراً لتعاملكم معنا، البضاعة المباعة ترد خلال 3 أيام"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 focus:outline-none focus:border-[var(--app-accent)]"
                />

                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-400 ml-1">عبارات جاهزة:</span>
                  {QUICK_FOOTER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl}
                      type="button"
                      onClick={() => setInvoiceFooterNote(tpl)}
                      className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:border-[var(--app-accent)] cursor-pointer transition-colors"
                    >
                      {tpl.slice(0, 32)}...
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* GROUP 2: Language, Typography, Dark Mode, Colors & Icons (Tools 05 - 08) */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                ثانياً: المظهر العام، الخطوط، الوضع الليلي، وتخصيص الألوان
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                تنعكس التعديلات فوراً على جميع شاشات النظام وتحفظ تلقائياً في المتصفح
              </p>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Tool 05: Language & Typography */}
              <div
                id="setting-tool-5"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(5)}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    05.
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      لغة الواجهة والخطوط العربية المفضلة
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      تحديد نمط المصطلحات واختيار الخط الرئيسي للجداول والبطاقات
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { id: 'ar' as const, label: 'العربية الكاملة (RTL)' },
                    {
                      id: 'ar_en' as const,
                      label: 'عربي مع مصطلحات محاسبية إنجليزية',
                    },
                  ].map((langOpt) => {
                    const active = (storeSettings.uiLanguage || 'ar') === langOpt.id;
                    return (
                      <button
                        key={langOpt.id}
                        type="button"
                        onClick={() =>
                          updateSetting(
                            'uiLanguage',
                            langOpt.id,
                            `تم ضبط نمط اللغة: ${langOpt.label}`
                          )
                        }
                        className={`px-3.5 py-2.5 rounded-xl border text-right font-bold cursor-pointer transition-colors ${
                          active
                            ? 'app-accent-border app-accent-soft'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        {langOpt.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {FONT_OPTIONS.map((font) => {
                    const active = (storeSettings.uiFont || 'cairo') === font.id;
                    return (
                      <button
                        key={font.id}
                        type="button"
                        onClick={() =>
                          updateSetting(
                            'uiFont',
                            font.id,
                            `تم تفعيل خط ${font.name} بنجاح.`
                          )
                        }
                        style={{ fontFamily: font.css }}
                        className={`p-3 rounded-xl border text-right cursor-pointer transition-colors ${
                          active
                            ? 'app-accent-border app-accent-soft'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-xs">{font.name}</span>
                          {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </div>
                        <div className="text-[11px] opacity-80 mt-1 line-clamp-1">
                          {font.sample}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tool 06: Dark / Light Mode Switch */}
              <div
                id="setting-tool-6"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(6)}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                      06.
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">
                        التحكم في الوضع الليلي (Dark Mode) والنهاري
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {isDark
                          ? 'الوضع الليلي مفعّل حالياً لإضاءة مريحة للعينين'
                          : 'الوضع النهاري الساطع مفعّل حالياً'}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      if (isDark) toggleTheme();
                      notify('تم تفعيل الوضع النهاري الساطع.');
                    }}
                    className={`p-3.5 rounded-xl border text-right flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      !isDark
                        ? 'app-accent-border app-accent-soft'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center shrink-0">
                        <Sun className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          الوضع النهاري (Light)
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          خلفية ناصعة للعمل المكتبي والنهاري
                        </div>
                      </div>
                    </div>
                    {!isDark && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!isDark) toggleTheme();
                      notify('تم تفعيل الوضع الليلي المريح للعين.');
                    }}
                    className={`p-3.5 rounded-xl border text-right flex items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isDark
                        ? 'app-accent-border app-accent-soft'
                        : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center shrink-0">
                        <Moon className="w-5 h-5" />
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          الوضع الليلي (Dark Mode)
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          تباين هادئ للعمل المسائي والمحلات
                        </div>
                      </div>
                    </div>
                    {isDark && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  </button>
                </div>
              </div>

              {/* Tool 07: UI Accent Colors */}
              <div
                id="setting-tool-7"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(7)}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    07.
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Palette className="w-3.5 h-3.5 app-accent-text" />
                      <span>تخصيص ألوان الواجهة والتمييز التجاري</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      اختر اللون المميز للأزرار الرئيسية، الشعارات، وعناصر التحديد في النظام
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  {ACCENT_PALETTES.map((palette) => {
                    const active = (storeSettings.accentColor || 'teal') === palette.id;
                    return (
                      <button
                        key={palette.id}
                        type="button"
                        onClick={() =>
                          updateSetting(
                            'accentColor',
                            palette.id,
                            `تم اعتماد لون الواجهة (${palette.label}).`
                          )
                        }
                        className={`p-3 rounded-xl border text-right cursor-pointer transition-colors flex flex-col gap-2 ${
                          active
                            ? 'border-slate-900 dark:border-white bg-slate-50 dark:bg-slate-800'
                            : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className="w-6 h-6 rounded-lg border border-black/10"
                            style={{ backgroundColor: palette.hex }}
                          />
                          {active && (
                            <Check className="w-3.5 h-3.5 text-slate-900 dark:text-white" />
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-xs text-slate-900 dark:text-white">
                            {palette.label}
                          </div>
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            {palette.role}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tool 08: Icon & Heading Style */}
              <div
                id="setting-tool-8"
                className={`p-5 space-y-3 transition-colors ${rowHighlightClass(8)}`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    08.
                  </span>
                  <div>
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      نمط الأيقونات وسماكة الخطوط الرسومية
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      تحديد مظهر الأيقونات في الأزرار والقوائم الجانبية
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {[
                    {
                      id: 'duotone' as const,
                      label: 'قياسي متوازن (Duotone)',
                      stroke: 2,
                    },
                    {
                      id: 'outline' as const,
                      label: 'انسيابي رفيع (Outline)',
                      stroke: 1.5,
                    },
                    {
                      id: 'bold' as const,
                      label: 'بارز عريض (Bold)',
                      stroke: 2.5,
                    },
                  ].map((st) => {
                    const active = (storeSettings.iconStyle || 'duotone') === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() =>
                          updateSetting(
                            'iconStyle',
                            st.id,
                            `تم ضبط نمط الأيقونات (${st.label}).`
                          )
                        }
                        className={`p-3 rounded-xl border flex items-center gap-2.5 font-bold cursor-pointer transition-colors ${
                          active
                            ? 'app-accent-border app-accent-soft'
                            : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Store className="w-4 h-4 shrink-0" strokeWidth={st.stroke} />
                        <span className="whitespace-nowrap truncate">{st.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* GROUP 3: Home Screen Layout & Main Menu Visibility (Tools 09 - 10) */}
          <section className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  ثالثاً: التحكم بأقسام القائمة الرئيسية ولوحة التحكم
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  إظهار أو إخفاء القوائم وإعادة ترتيبها حسب أولويات نشاطك اليومي
                </p>
              </div>
              <button
                type="button"
                onClick={handleShowAllHomeSections}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>إظهار الكل واستعادة الترتيب</span>
              </button>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {/* Tool 09: Welcome Banner */}
              <div
                id="setting-tool-9"
                className={`p-5 flex items-start justify-between gap-4 transition-colors ${rowHighlightClass(9)}`}
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                    09.
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white">
                      شريط الترحيب والتأسيس السريع (Clean Slate)
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      عرض بطاقة التأسيس الأولية في الرئيسية عند خلو قاعدة البيانات من السجلات
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={storeSettings.showWelcomeBanner !== false}
                  onClick={() => {
                    const next = storeSettings.showWelcomeBanner === false;
                    updateSetting(
                      'showWelcomeBanner',
                      next,
                      next
                        ? 'تم إظهار بطاقة البداية السريعة.'
                        : 'تم إخفاء بطاقة البداية السريعة.'
                    );
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    storeSettings.showWelcomeBanner !== false
                      ? 'app-accent-bg'
                      : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      storeSettings.showWelcomeBanner !== false
                        ? '-translate-x-6'
                        : '-translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* Tool 10: Show/Hide & Reorder Home Sections */}
              <div
                id="setting-tool-10"
                className={`p-5 space-y-4 transition-colors ${rowHighlightClass(10)}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <span className="font-mono text-xs font-black app-accent-text tabular-nums mt-0.5 shrink-0">
                      10.
                    </span>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <LayoutGrid className="w-3.5 h-3.5 app-accent-text" />
                        <span>إظهار وإخفاء وترتيب أقسام القائمة الرئيسية</span>
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        الظاهر حالياً: <span className="font-mono font-bold tabular-nums">{visibleHomeCount} / {orderedSectionIds.length}</span> أقسام إدارية رئيسية
                      </p>
                    </div>
                  </div>
                </div>

                {/* 5 Reorderable & Hideable Main Accordion Sections */}
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                  {orderedSectionIds.map((secId, index) => {
                    const meta = HOME_ACCORDION_META[secId];
                    if (!meta) return null;
                    const visible = !hiddenSections.includes(secId);
                    return (
                      <div
                        key={secId}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] font-bold text-slate-400 tabular-nums shrink-0">
                            {index + 1}.
                          </span>
                          <div className="min-w-0">
                            <div
                              className={`text-xs font-bold truncate ${
                                visible
                                  ? 'text-slate-900 dark:text-white'
                                  : 'text-slate-400 line-through'
                              }`}
                            >
                              {meta.label}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {meta.desc}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMoveHomeSection(secId, -1)}
                            disabled={index === 0}
                            aria-label={`نقل ${meta.label} لأعلى`}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveHomeSection(secId, 1)}
                            disabled={index === orderedSectionIds.length - 1}
                            aria-label={`نقل ${meta.label} لأسفل`}
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleHomeSection(secId)}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                              visible
                                ? 'app-accent-soft border app-accent-border'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
                            }`}
                          >
                            {visible ? (
                              <>
                                <Eye className="w-3.5 h-3.5" />
                                <span>ظاهر</span>
                              </>
                            ) : (
                              <>
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>مخفي</span>
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Extra Home Dashboard Blocks */}
                <div className="space-y-2 pt-1">
                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                    أشرطة لوحة التحكم المساندة في الصفحة الرئيسية:
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {EXTRA_HOME_WIDGETS.map((widget) => {
                      const visible = !hiddenSections.includes(widget.id);
                      return (
                        <button
                          key={widget.id}
                          type="button"
                          onClick={() => handleToggleHomeSection(widget.id)}
                          className={`p-3 rounded-xl border text-right flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            visible
                              ? 'app-accent-border app-accent-soft'
                              : 'border-slate-200 dark:border-slate-700 text-slate-400'
                          }`}
                        >
                          <span className="text-[11px] font-bold leading-snug">
                            {widget.label}
                          </span>
                          {visible ? (
                            <Eye className="w-4 h-4 shrink-0" />
                          ) : (
                            <EyeOff className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </section>
        </form>

        {/* Live Brand & Invoice Preview Column */}
        <aside className="xl:col-span-5 xl:sticky xl:top-20 space-y-5">
          {/* Preview Card 1: App Shell & Home Menu Simulation */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  معاينة الواجهة الحية
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  {activeAccent.label} · {activeFont.name} · {isDark ? 'الوضع الليلي' : 'الوضع النهاري'}
                </div>
              </div>
              <button
                type="button"
                onClick={toggleTheme}
                className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
              >
                {isDark ? 'تبديل للنهاري' : 'تبديل لليلي'}
              </button>
            </div>

            <div
              style={{ fontFamily: activeFont.css }}
              className={`p-4 space-y-3 transition-colors ${
                isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
              }`}
            >
              {/* Simulated Header */}
              <div
                className={`p-3 rounded-xl border flex items-center justify-between gap-3 ${
                  isDark
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt={storeName}
                      referrerPolicy="no-referrer"
                      className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                    />
                  ) : (
                    <div
                      className="w-9 h-9 rounded-lg text-white flex items-center justify-center font-bold text-sm shrink-0"
                      style={{ backgroundColor: activeAccent.hex }}
                    >
                      {(storeName.trim() || 'ت').charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold truncate">
                      {storeName.trim() || 'تاجر سوفت'}
                    </div>
                    {merchantName.trim() && (
                      <div className="text-[10px] opacity-70 truncate">
                        {merchantName.trim()}
                      </div>
                    )}
                  </div>
                </div>

                <span
                  className="px-2.5 py-1 rounded-lg text-[10px] font-bold text-white shrink-0"
                  style={{ backgroundColor: activeAccent.hex }}
                >
                  الإعدادات
                </span>
              </div>

              {/* Simulated Visible Home Menu Order */}
              <div className="space-y-1.5">
                <div className="text-[10px] font-bold opacity-70">
                  الأقسام الظاهرة في القائمة الرئيسية ({visibleHomeCount}):
                </div>
                {visibleHomeCount === 0 ? (
                  <div
                    className={`p-3 rounded-xl border text-center text-[11px] opacity-75 ${
                      isDark
                        ? 'bg-slate-900 border-slate-800'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    جميع أقسام القائمة مخفية حالياً
                  </div>
                ) : (
                  orderedSectionIds
                    .filter((id) => !hiddenSections.includes(id))
                    .map((id) => {
                      const meta = HOME_ACCORDION_META[id];
                      if (!meta) return null;
                      return (
                        <div
                          key={id}
                          className={`px-3 py-2 rounded-lg border flex items-center justify-between text-[11px] font-bold ${
                            isDark
                              ? 'bg-slate-900 border-slate-800'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <span>{meta.label}</span>
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: activeAccent.hex }}
                          />
                        </div>
                      );
                    })
                )}
              </div>
            </div>
          </div>

          {/* Preview Card 2: Invoice Branding Header & Footer */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="text-xs font-bold text-slate-900 dark:text-white">
                معاينة ترويسة وتذييل الفاتورة الضريبية
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                الشكل الفعلي لبيانات المتجر عند الطباعة أو التصدير PNG / PDF
              </div>
            </div>

            <div
              style={{ fontFamily: activeFont.css }}
              className="p-4 bg-white text-slate-900 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-black text-slate-900 truncate">
                    {storeName.trim() || 'تاجر سوفت'}
                  </div>
                  <div className="text-[11px] text-slate-600">
                    {address.trim() || 'العنوان: غير محدد بعد'}
                  </div>
                  <div className="text-[11px] text-slate-600 font-mono tabular-nums">
                    {[phone.trim(), secondaryPhone.trim()]
                      .filter(Boolean)
                      .join(' / ') || 'الهاتف: 777000000'}
                  </div>
                  {(vatNumber.trim() || crNumber.trim()) && (
                    <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                      {vatNumber.trim() ? `VAT: ${vatNumber.trim()}` : ''}
                      {vatNumber.trim() && crNumber.trim() ? ' · ' : ''}
                      {crNumber.trim() ? `CR: ${crNumber.trim()}` : ''}
                    </div>
                  )}
                </div>

                {logoPreview ? (
                  <img
                    src={logoPreview}
                    alt="معاينة الشعار"
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 object-contain rounded-lg border border-slate-200 p-1 shrink-0"
                  />
                ) : (
                  <div
                    className="w-12 h-12 rounded-xl text-white flex items-center justify-center font-black text-lg shrink-0"
                    style={{ backgroundColor: activeAccent.hex }}
                  >
                    {(storeName.trim() || 'ت').charAt(0)}
                  </div>
                )}
              </div>

              <div className="py-2 border-b border-dashed border-slate-200 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
                <span>فاتورة مبيعات نقدية · #INV-1001</span>
                <span className="font-bold text-slate-900">الصافي: 15,000 ر.ي</span>
              </div>

              <div className="pt-1 text-center text-[11px] text-slate-600">
                {invoiceFooterNote.trim() ||
                  'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!'}
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Standalone Toast */}
      {standalone && localToast && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-slate-800 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2 text-xs font-bold animate-in fade-in slide-in-from-bottom-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{localToast}</span>
        </div>
      )}
    </div>
  );
};
