import React, { useState } from 'react';
import {
  ArrowRight,
  Share2,
  Volume2,
  MicOff,
  FileText,
  Globe,
  Mic,
  ScanLine,
  Users,
  CreditCard,
  Lock,
  Scale,
  Sparkles,
  Check,
  ChevronLeft,
  Info,
  CheckCircle2,
  AlertCircle,
  Sliders,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface TajerAiGeminiSettingsViewProps {
  onBack: () => void;
  onNotify?: (msg: string) => void;
}

export const TajerAiGeminiSettingsView: React.FC<TajerAiGeminiSettingsViewProps> = ({
  onBack,
  onNotify,
}) => {
  const { storeSettings, updateStoreSettings } = useApp();

  // Active modal/dialog for detailed multi-choice options
  const [activeDialog, setActiveDialog] = useState<
    'share_mode' | 'voice_tone' | 'dialect' | 'quick_mic' | 'customer_data' | 'accounting_mode' | null
  >(null);

  // Subscription alert dialog
  const [showSubscriptionAlert, setShowSubscriptionAlert] = useState(false);

  // Internal toast notification
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    onNotify?.(msg);
    setTimeout(() => {
      setToastMsg((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // State bindings with safe defaults
  const shareMode = storeSettings.aiAssistantShareMode || 'summary_links';
  const voiceTone = storeSettings.aiAssistantVoiceTone || 'calm_arabic';
  const interruptOnSpeech = storeSettings.aiAssistantInterruptOnSpeech !== false;
  const showExplanations = storeSettings.aiAssistantShowExplanations !== false;
  const preferredDialect = storeSettings.aiAssistantPreferredDialect || 'auto';
  const quickMicMode = storeSettings.aiAssistantQuickMicMode || 'tap_to_talk';
  const screenContextEnabled = storeSettings.aiAssistantScreenContextEnabled !== false;
  const customerDataUsage = storeSettings.aiAssistantCustomerDataUsage || 'full_context';
  const lockScreenAccess = Boolean(storeSettings.aiAssistantLockScreenAccess);
  const accountingMode = storeSettings.aiAssistantAccountingMode || 'detailed_steps';

  // Toggle Handlers
  const handleToggleInterrupt = () => {
    const next = !interruptOnSpeech;
    updateStoreSettings({ aiAssistantInterruptOnSpeech: next });
    notify(next ? 'تم تفعيل مقاطعة الردود أثناء التحدث' : 'تم تعطيل مقاطعة الردود');
  };

  const handleToggleExplanations = () => {
    const next = !showExplanations;
    updateStoreSettings({ aiAssistantShowExplanations: next });
    notify(next ? 'تم تفعيل عرض الشرح والنصوص' : 'تم تفعيل الردود المختصرة دون شروح وسيطة');
  };

  const handleToggleScreenContext = () => {
    const next = !screenContextEnabled;
    updateStoreSettings({ aiAssistantScreenContextEnabled: next });
    notify(next ? 'تم تفعيل الاستفادة من سياق الشاشة والفواتير' : 'تم تعطيل قراءة سياق الشاشة');
  };

  const handleToggleLockScreenAccess = () => {
    const next = !lockScreenAccess;
    updateStoreSettings({ aiAssistantLockScreenAccess: next });
    notify(next ? 'تم السماح بعمل المساعد على الشاشة المقفلة' : 'تم قفل المساعد عند قفل الشاشة');
  };

  // 1. خيارات مشاركة الروابط والردود
  const shareModeOptions = [
    {
      id: 'summary_links' as const,
      title: 'مشاركة ملخص مع الروابط',
      desc: 'إرفاق ملخص نصي مع روابط للشاشات والفواتير المفتوحة في النظام',
      badge: 'الموصى به',
    },
    {
      id: 'text_only' as const,
      title: 'تصدير نصوص المحادثة فقط',
      desc: 'مشاركة نصوص الأسئلة والردود فقط دون روابط النظام أو مسارات الأزرار',
    },
    {
      id: 'direct_copy' as const,
      title: 'نسخ الحافظة المباشر',
      desc: 'نسخ محتوى الرد فوراً للحافظة دون فتح نافذة المشاركة الخارجية',
    },
  ];

  // 2. خيارات صوت المساعد
  const voiceToneOptions = [
    {
      id: 'calm_arabic' as const,
      title: 'عربي هادئ وواضح',
      desc: 'نبرة متزنة ومريحة تناسب ساعات العمل الطويلة في المحل',
      badge: 'افتراضي',
    },
    {
      id: 'confident_formal' as const,
      title: 'رسمي واثق للأعمال',
      desc: 'قراءة احترافية تركز على الأرقام، المبالغ، والتقارير المالية',
    },
    {
      id: 'natural_chat' as const,
      title: 'محادثة طبيعية وتفاعلية',
      desc: 'أسلوب حيوي وسلس يماثل التحدث مع زميل في إدارة الحسابات',
    },
    {
      id: 'disabled' as const,
      title: 'إيقاف القراءة الصوتية',
      desc: 'تعطيل تشغيل الصوت التلقائي للردود والاعتماد على القراءة النصية فقط',
    },
  ];

  // 5. اللغات واللهجات
  const dialectOptions = [
    {
      id: 'auto' as const,
      title: 'تلقائي (حسب رسالتك)',
      desc: 'يتعرف المساعد على لهجتك تلقائياً ويرد بنفس اللهجة بدقة',
      badge: 'الموصى به',
    },
    {
      id: 'fusha' as const,
      title: 'اللغة العربية الفصحى',
      desc: 'لغة سليمة ومحكمة تناسب التقارير والمستندات الرسمية',
    },
    {
      id: 'yemeni' as const,
      title: 'اللهجة اليمنية (صنعاني، عدني، تعزي، حضرمي)',
      desc: 'مصطلحات السوق اليمني: يمني قديم/جديد، صرف الكريمي، عمولات التحويل',
      badge: 'مخصص لليمن',
    },
    {
      id: 'gulf' as const,
      title: 'اللهجة الخليجية (سعودي، إماراتي، كويتي)',
      desc: 'مصطلحات التجارة الخليجية: مدى، الفاتورة الضريبية، والعملات الإقليمية',
    },
    {
      id: 'egyptian' as const,
      title: 'اللهجة المصرية',
      desc: 'أسلوب مباشر وودود وسهل الفهم في العمليات السريعة',
    },
    {
      id: 'levantine' as const,
      title: 'اللهجة الشامية',
      desc: 'تعبيرات مهذبة ومفصلة في إدارة الزبائن والموردين',
    },
    {
      id: 'english' as const,
      title: 'English (الإنجليزية للأعمال)',
      desc: 'Professional English for accounting, invoicing & inventory',
    },
  ];

  // 6. التحدث السريع بالميكروفون
  const quickMicOptions = [
    {
      id: 'tap_to_talk' as const,
      title: 'نقرة واحدة للبدء والإيقاف',
      desc: 'انقر زر الميكروفون لبدء التسجيل، وانقر مرة أخرى للمعاينة أو الإرسال',
      badge: 'افتراضي',
    },
    {
      id: 'hold_to_talk' as const,
      title: 'الضغط المطول للتحدث (Push-to-Talk)',
      desc: 'اضغط واستمر في الحديث، ثم ارفع يدك لإرسال التسجيل الصوتي مباشرة',
    },
    {
      id: 'instant_send' as const,
      title: 'إرسال فوري بمجرد التوقف عن الكلام',
      desc: 'يتعرف على الصمت ويرسل التسجيل للتحليل واستخراج القيود تلقائياً',
    },
  ];

  // 8. بيانات العملاء والحسابات
  const customerDataOptions = [
    {
      id: 'full_context' as const,
      title: 'استخدام الأسماء والصناديق بالكامل',
      desc: 'تضمين أسماء عملائك وصناديقك لتسهيل اقتراح فواتير وسندات موجهة بدقة',
      badge: 'الأكثر كفاءة',
    },
    {
      id: 'anonymized' as const,
      title: 'تمويه الأسماء (استخدام الأرقام فقط)',
      desc: 'إرسال المبالغ والأصناف دون إدراج الأسماء الحقيقية للعملاء',
    },
    {
      id: 'disabled' as const,
      title: 'عدم تضمين بيانات الحسابات',
      desc: 'الاعتماد فقط على التعليمات العامة دون ربط بدليل الحسابات',
    },
  ];

  // 11. وضع الرد المحاسبي
  const accountingModeOptions = [
    {
      id: 'detailed_steps' as const,
      title: 'شرح تفصيلي (الموصى به للمحاسبين)',
      desc: 'توضيح أطراف القيد المحاسبي (من حـ/ إلى حـ/) مع تأثير الصناديق وأسعار الصرف',
      badge: 'تفصيلي',
    },
    {
      id: 'quick_summary' as const,
      title: 'ملخص سريع للعمليات (للكاشير وأصحاب المحلات)',
      desc: 'إعطاء الأرقام الإجمالية والنتيجة المباشرة برؤوس أقلام دون تفاصيل محاسبية طويلة',
      badge: 'سريع',
    },
  ];

  return (
    <div className="relative w-full h-[100dvh] flex flex-col bg-slate-50 dark:bg-slate-950 text-right select-text animate-in fade-in duration-200">
      {/* 1. الشريط العلوي بنمط إعدادات Gemini النظيفة (Top Bar) */}
      <header className="sticky top-0 z-20 px-3 sm:px-6 py-3 sm:py-4 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 sm:p-2.5 -mr-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors cursor-pointer shrink-0"
            title="رجوع إلى محادثة المساعد"
            aria-label="رجوع"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm sm:text-lg font-black text-slate-900 dark:text-white leading-tight truncate">
                إعدادات الذكاء الاصطناعي
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                Gemini
              </span>
            </div>
            <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
              تخصيص سلوك مساعد الأعمال والمحاسبة في «تاجر سوفت»
            </p>
          </div>
        </div>

        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-xs shrink-0">
          <Sparkles className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </header>

      {/* 2. قائمة الإعدادات الـ 11 بالترتيب المطلوب بدقة (Scrollable Body) */}
      <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-3.5 sm:py-6 pb-[max(2.5rem,env(safe-area-inset-bottom))] space-y-3 max-w-3xl mx-auto w-full">
        {/* 1. مشاركة الروابط والردود */}
        <div
          onClick={() => setActiveDialog('share_mode')}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            {/* يمين: العنوان والشرح */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">1</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  مشاركة الروابط والردود
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                التحكم في كيفية مشاركة ملخصات المحادثات والتقارير أو الروابط المتاحة.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Check className="w-3.5 h-3.5 text-purple-600" />
                <span>{shareModeOptions.find((o) => o.id === shareMode)?.title}</span>
              </div>
            </div>

            {/* يسار: أيقونة خطية بسيطة على اليسار وسهم */}
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-100 dark:border-purple-900/50">
                <Share2 className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* 2. صوت المساعد */}
        <div
          onClick={() => setActiveDialog('voice_tone')}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">2</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  صوت المساعد
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                اختيار نبرة أو صوت القراءة الصوتية لردود المساعد.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Check className="w-3.5 h-3.5 text-blue-600" />
                <span>{voiceToneOptions.find((o) => o.id === voiceTone)?.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center border border-blue-100 dark:border-blue-900/50">
                <Volume2 className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* 3. مقاطعة الردود أثناء التحدث (مفتاح تبديل) */}
        <div className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">3</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  مقاطعة الردود أثناء التحدث
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                السماح للمستخدم بمقاطعة القراءة الصوتية أو التسجيل المباشر عند بدء كلام جديد.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-100 dark:border-amber-900/50">
                <MicOff className="w-5 h-5 stroke-[1.8]" />
              </div>
              {/* مفتاح تبديل Switch */}
              <button
                type="button"
                role="switch"
                aria-checked={interruptOnSpeech}
                onClick={handleToggleInterrupt}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
                  interruptOnSpeech ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                    interruptOnSpeech ? '-translate-x-6' : '-translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 4. عرض الشرح والنصوص (مفتاح تبديل) */}
        <div className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">4</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  عرض الشرح والنصوص
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                إظهار خطوات الشرح والتفريغ النصي للصوت أثناء العمل في المحل.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 flex items-center justify-center border border-teal-100 dark:border-teal-900/50">
                <FileText className="w-5 h-5 stroke-[1.8]" />
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={showExplanations}
                onClick={handleToggleExplanations}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
                  showExplanations ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                    showExplanations ? '-translate-x-6' : '-translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 5. اللغات واللهجات */}
        <div
          onClick={() => setActiveDialog('dialect')}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">5</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  اللغات واللهجات
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                ضبط اللغة الأساسية للمساعد (العربية، الإنجليزية، أو اللهجة المناسبة للفواتير والعملاء).
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Check className="w-3.5 h-3.5 text-indigo-600" />
                <span>{dialectOptions.find((o) => o.id === preferredDialect)?.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center border border-indigo-100 dark:border-indigo-900/50">
                <Globe className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* 6. التحدث السريع بالميكروفون */}
        <div
          onClick={() => setActiveDialog('quick_mic')}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">6</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  التحدث السريع بالميكروفون
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                تفعيل الوصول السريع لزر التسجيل الصوتي داخل شريط الإدخال دون كتابة.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Check className="w-3.5 h-3.5 text-rose-600" />
                <span>{quickMicOptions.find((o) => o.id === quickMicMode)?.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 flex items-center justify-center border border-rose-100 dark:border-rose-900/50">
                <Mic className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* 7. سياق الشاشة والفواتير (مفتاح تبديل) */}
        <div className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">7</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  سياق الشاشة والفواتير
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                السماح للمساعد بالاستفادة من الشاشة الحالية أو الصورة المرفقة (فواتير، إيصالات، أصناف) لتقديم رد أدق.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center border border-emerald-100 dark:border-emerald-900/50">
                <ScanLine className="w-5 h-5 stroke-[1.8]" />
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={screenContextEnabled}
                onClick={handleToggleScreenContext}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
                  screenContextEnabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                    screenContextEnabled ? '-translate-x-6' : '-translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 8. بيانات العملاء والحسابات */}
        <div
          onClick={() => setActiveDialog('customer_data')}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">8</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  بيانات العملاء والحسابات
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                استخدام أسماء العملاء والصناديق والعملات المحفوظة في النظام لتسهيل اقتراح المسودات.
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Check className="w-3.5 h-3.5 text-cyan-600" />
                <span>{customerDataOptions.find((o) => o.id === customerDataUsage)?.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-cyan-50 dark:bg-cyan-950/40 text-cyan-600 dark:text-cyan-400 flex items-center justify-center border border-cyan-100 dark:border-cyan-900/50">
                <Users className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* 9. حالة الاشتراك والرصيد */}
        <div
          onClick={() => setShowSubscriptionAlert(true)}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-amber-300 dark:hover:border-amber-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">9</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-amber-600 transition-colors">
                  حالة الاشتراك والرصيد
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                  مقفل مؤقتاً
                </span>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                عرض حالة باقة الذكاء الاصطناعي وحدود الاستخدام الحالية (انقر لمعرفة تفاصيل التفعيل).
              </p>
              <div className="mt-2.5 inline-flex items-center gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Gemini 2.5 Flash · تجريبي متاح حالياً</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 flex items-center justify-center border border-amber-100 dark:border-amber-900/50">
                <CreditCard className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* 10. استخدام المساعد على شاشة القفل أو الجلسة المقفلة (مفتاح تبديل) */}
        <div className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 shadow-xs">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">10</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                  استخدام المساعد على شاشة القفل أو الجلسة المقفلة
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                التحكم في إمكانية بقاء الجلسة أو الإشعارات المحدودة متاحة عند قفل الجهاز أو تفعيل رمز PIN.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center border border-slate-200 dark:border-slate-700">
                <Lock className="w-5 h-5 stroke-[1.8]" />
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={lockScreenAccess}
                onClick={handleToggleLockScreenAccess}
                className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
                  lockScreenAccess ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                    lockScreenAccess ? '-translate-x-6' : '-translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 11. وضع الرد المحاسبي */}
        <div
          onClick={() => setActiveDialog('accounting_mode')}
          className="p-4 sm:p-4.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 hover:border-purple-300 dark:hover:border-purple-800/60 shadow-xs cursor-pointer transition-all group"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-purple-600 dark:text-purple-400">11</span>
                <h2 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                  وضع الرد المحاسبي
                </h2>
              </div>
              <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                الاختيار بين «شرح تفصيلي» أو «ملخص سريع للعمليات» بما يوافق أسلوب «تاجر سوفت».
              </p>
              <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                <Check className="w-3.5 h-3.5 text-purple-600" />
                <span>{accountingModeOptions.find((o) => o.id === accountingMode)?.title}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center border border-purple-100 dark:border-purple-900/50">
                <Scale className="w-5 h-5 stroke-[1.8]" />
              </div>
              <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors" />
            </div>
          </div>
        </div>

        {/* الملاحظة الختامية في الأسفل المطلوبة بالحرف */}
        <div className="pt-2 pb-6">
          <div className="p-4 rounded-2xl bg-slate-100/90 dark:bg-slate-900/90 border border-slate-200/90 dark:border-slate-800/90 text-slate-600 dark:text-slate-300 text-xs leading-relaxed flex items-start gap-3 shadow-2xs">
            <Info className="w-5 h-5 text-purple-600 dark:text-purple-400 shrink-0 mt-0.5" />
            <p className="font-medium">
              <span className="font-bold text-slate-900 dark:text-white">ملاحظة هامة: </span>
              يعتمد المساعد على بيانات «تاجر سوفت» والمدخلات التي يرسلها المستخدم، ويطلب تأكيد المستخدم قبل أي ترحيل أو تعديل للبيانات.
            </p>
          </div>
        </div>
      </div>

      {/* نافذة تنبيه تفعيل الاشتراك (مطابقة لطلب المستخدم بدقة) */}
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
            <div className="w-16 h-16 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto shadow-inner">
              <Lock className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                تفعيل الاشتراك
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed font-semibold">
                عذراً، تفعيل الاشتراك ليس مفعلاً حالياً. يرجى التواصل مع الإدارة لتفعيل النسخة.
              </p>
            </div>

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

      {/* نوافذ الخيارات المتعددة (Interactive Selection Modal) */}
      {activeDialog && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150"
          dir="rtl"
          onClick={() => setActiveDialog(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl p-5 sm:p-6 shadow-2xl border border-slate-200 dark:border-slate-800 text-right space-y-4 max-h-[85vh] overflow-y-auto animate-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* رأس النافذة */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                {activeDialog === 'share_mode' && 'مشاركة الروابط والردود'}
                {activeDialog === 'voice_tone' && 'صوت المساعد ونبرة القراءة'}
                {activeDialog === 'dialect' && 'اللغات واللهجات الأساسية'}
                {activeDialog === 'quick_mic' && 'سلوك التحدث السريع بالميكروفون'}
                {activeDialog === 'customer_data' && 'بيانات العملاء والحسابات'}
                {activeDialog === 'accounting_mode' && 'وضع الرد المحاسبي'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveDialog(null)}
                className="p-1 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
              >
                إغلاق
              </button>
            </div>

            {/* قائمة الخيارات */}
            <div className="space-y-2">
              {activeDialog === 'share_mode' &&
                shareModeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ aiAssistantShareMode: opt.id });
                      notify(`تم ضبط خيار المشاركة: ${opt.title}`);
                      setActiveDialog(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      shareMode === opt.id
                        ? 'border-purple-600 bg-purple-50/70 dark:bg-purple-950/40 text-purple-900 dark:text-purple-100 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{opt.title}</span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-purple-100 dark:bg-purple-900/60 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    {shareMode === opt.id && (
                      <Check className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                ))}

              {activeDialog === 'voice_tone' &&
                voiceToneOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ aiAssistantVoiceTone: opt.id });
                      notify(`تم تغيير نبرة الصوت إلى: ${opt.title}`);
                      setActiveDialog(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      voiceTone === opt.id
                        ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/40 text-blue-900 dark:text-blue-100 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{opt.title}</span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-blue-100 dark:bg-blue-900/60 text-[10px] font-bold text-blue-700 dark:text-blue-300">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    {voiceTone === opt.id && (
                      <Check className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                ))}

              {activeDialog === 'dialect' &&
                dialectOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ aiAssistantPreferredDialect: opt.id });
                      notify(`تم تعيين اللهجة: ${opt.title}`);
                      setActiveDialog(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      preferredDialect === opt.id
                        ? 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-900 dark:text-indigo-100 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{opt.title}</span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-indigo-100 dark:bg-indigo-900/60 text-[10px] font-bold text-indigo-700 dark:text-indigo-300">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    {preferredDialect === opt.id && (
                      <Check className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                ))}

              {activeDialog === 'quick_mic' &&
                quickMicOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ aiAssistantQuickMicMode: opt.id });
                      notify(`تم ضبط وضع الميكروفون: ${opt.title}`);
                      setActiveDialog(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      quickMicMode === opt.id
                        ? 'border-rose-600 bg-rose-50/70 dark:bg-rose-950/40 text-rose-900 dark:text-rose-100 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{opt.title}</span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-rose-100 dark:bg-rose-900/60 text-[10px] font-bold text-rose-700 dark:text-rose-300">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    {quickMicMode === opt.id && (
                      <Check className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                ))}

              {activeDialog === 'customer_data' &&
                customerDataOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ aiAssistantCustomerDataUsage: opt.id });
                      notify(`تم تعيين خصوصية بيانات العملاء: ${opt.title}`);
                      setActiveDialog(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      customerDataUsage === opt.id
                        ? 'border-cyan-600 bg-cyan-50/70 dark:bg-cyan-950/40 text-cyan-900 dark:text-cyan-100 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{opt.title}</span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-cyan-100 dark:bg-cyan-900/60 text-[10px] font-bold text-cyan-700 dark:text-cyan-300">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    {customerDataUsage === opt.id && (
                      <Check className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                ))}

              {activeDialog === 'accounting_mode' &&
                accountingModeOptions.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ aiAssistantAccountingMode: opt.id });
                      notify(`تم ضبط وضع الرد المحاسبي: ${opt.title}`);
                      setActiveDialog(null);
                    }}
                    className={`w-full p-3.5 rounded-2xl border text-right transition-all flex items-start justify-between gap-3 cursor-pointer ${
                      accountingMode === opt.id
                        ? 'border-purple-600 bg-purple-50/70 dark:bg-purple-950/40 text-purple-900 dark:text-purple-100 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black">{opt.title}</span>
                        {opt.badge && (
                          <span className="px-1.5 py-0.2 rounded-md bg-purple-100 dark:bg-purple-900/60 text-[10px] font-bold text-purple-700 dark:text-purple-300">
                            {opt.badge}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </p>
                    </div>
                    {accountingMode === opt.id && (
                      <Check className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                    )}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}

      {/* إشعار منبثق سريع (Toast) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-purple-950 text-white px-4 py-2.5 rounded-2xl shadow-xl border border-slate-700 dark:border-purple-800 flex items-center gap-2 text-xs font-bold animate-in fade-in duration-150"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
