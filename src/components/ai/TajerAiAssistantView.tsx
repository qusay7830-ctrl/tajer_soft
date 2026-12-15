import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowRight,
  Sparkles,
  Send,
  MoreVertical,
  CheckCircle2,
  Trash2,
  Copy,
  Check,
  Search,
  Share2,
  Bell,
  BellOff,
  History,
  Languages,
  Smile,
  Mic,
  MicOff,
  Info,
  X,
  Users,
  Store,
  TrendingUp,
  Package,
  Coins,
  Wifi,
  FileText,
  Loader2,
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ShieldCheck,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSystemNavigation } from '../../utils/useSystemNavigation';

interface TajerAiAssistantViewProps {
  onBack?: () => void;
  isModal?: boolean;
}

export const TajerAiAssistantView: React.FC<TajerAiAssistantViewProps> = ({
  onBack,
  isModal = false,
}) => {
  const {
    aiChatHistory,
    sendAiMessage,
    clearAiChatHistory,
    exportAiChatHistory,
    storeSettings,
    updateStoreSettings,
    firebaseUser,
    activeCompany,
    activeSystemUser,
    selectedCurrency,
    currencies,
    getCurrencyRateInYER,
    products,
    invoices,
    accounts,
    vouchers,
    warehouseAlerts,
    securitySettings,
  } = useApp();

  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [detailsDrawerOpen, setDetailsDrawerOpen] = useState(false);
  const [historyDrawerOpen, setHistoryDrawerOpen] = useState(false);
  const [emojiPickerOpen, setEmojiPickerOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [apiStatus, setApiStatus] = useState<{
    ok: boolean;
    enabled: boolean;
    model?: string;
    hasApiKey?: boolean;
  } | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const navigate = useSystemNavigation({
    onBeforeNavigate: () => {
      onBack?.();
    },
  });

  // Fetch API status on mount
  useEffect(() => {
    fetch('/api/ai/status')
      .then((res) => res.json())
      .then((data) => setApiStatus(data))
      .catch((err) => {
        console.warn('[TajerAiAssistant] Failed to check status:', err);
        setApiStatus({ ok: false, enabled: false, hasApiKey: false });
      });
  }, []);

  // Auto-scroll on new message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [aiChatHistory.length, isSending]);

  // Dynamic Greeting with User Name and Time of Day
  const greetingData = useMemo(() => {
    const now = new Date();
    const hour = now.getHours();
    let timeGreeting = 'مرحباً بك';
    if (hour >= 5 && hour < 12) {
      timeGreeting = 'صباح الخير والبركة';
    } else if (hour >= 12 && hour < 17) {
      timeGreeting = 'طاب يومك بكل أرباح وخير';
    } else {
      timeGreeting = 'مساء الخير والنجاح';
    }

    let merchantName = 'يا قصي';
    if (activeSystemUser?.fullName) {
      merchantName = `يا ${activeSystemUser.fullName.split(' ')[0]}`;
    } else if (storeSettings.merchantName) {
      merchantName = `يا ${storeSettings.merchantName.split(' ')[0]}`;
    } else if (firebaseUser?.displayName) {
      merchantName = `يا ${firebaseUser.displayName.split(' ')[0]}`;
    } else if (firebaseUser?.email) {
      const emailPrefix = firebaseUser.email.split('@')[0];
      if (emailPrefix.toLowerCase().includes('qusay')) {
        merchantName = 'يا قصي';
      } else {
        merchantName = `يا ${emailPrefix}`;
      }
    }

    return {
      title: `${timeGreeting} ${merchantName}`,
      subtitle:
        'أنا مساعدك الذكي المخصص لنظام «تاجر سوفت». اسألني عن أي شيء يخص مبيعاتك، فواتيرك، المخزون، العملات الثلاث، أو تطوير تجارتك!',
    };
  }, [activeSystemUser, storeSettings.merchantName, firebaseUser]);

  // Clickable Suggestion Cards (Vertical Stack as in the reference image)
  const suggestionCards = useMemo(
    () => [
      {
        id: 'convert-customers',
        title: 'كيف يمكنني تحويل عملائي؟',
        desc: 'طرق تحويل العملاء العابرين إلى عملاء دائمين وزيادة ولائهم',
        icon: Users,
        iconBg: 'bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 border-teal-200 dark:border-teal-800',
        prompt:
          'كيف يمكنني تحويل عملائي العابرين إلى عملاء دائمين ومخلصين لمتجري وزيادة نسبة تكرار الشراء بنظام تاجر سوفت؟',
      },
      {
        id: 'new-store-ideas',
        title: 'أفكار لفتح متجر جديد أو توسيع الفروع',
        desc: 'خطوات دراسة الجدوى، تنظيم المستودعات، والربط الشبكي',
        icon: Store,
        iconBg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800',
        prompt:
          'أعطني أهم الأفكار والخطوات لفتح متجر جديد أو إضافة فرع لنظام تاجر سوفت وكيفية توزيع المخزون ومراقبة الصناديق.',
      },
      {
        id: 'marketing-sales',
        title: 'مقترحات أساليب التسويق وزيادة المبيعات',
        desc: 'عروض موسمية مبتكرة، باقات المنتجات، وتنشيط المبيعات',
        icon: TrendingUp,
        iconBg: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800',
        prompt:
          'ما هي أفضل مقترحات أساليب التسويق والعروض الترويجية لزيادة مبيعات متجري وتدوير الأصناف بطيئة الحركة؟',
      },
      {
        id: 'new-product-launch',
        title: 'نصائح لطرح منتج جديد وتدوير البضاعة',
        desc: 'تحديد هامش الربح، تسعير المنتجات، وتجنب ركود المخزون',
        icon: Package,
        iconBg: 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800',
        prompt:
          'أريد نصائح عملية لطرح منتج جديد داخل المتجر وكيفية تسعيره بهامش ربح ممتاز وضمان بيعه دون تراكمه في المخازن.',
      },
      {
        id: 'currencies-invoices',
        title: 'تحليل الفواتير والعملات الثلاث في تاجر سوفت',
        desc: 'متابعة الريال اليمني، السعودي، والدولار وأسعار الصرف اللحظية',
        icon: Coins,
        iconBg: 'bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800',
        prompt:
          'حلل لي وضع العملات الثلاث في تاجر سوفت (YER، SAR، USD)، وكيف أتابع أسعار الصرف بالفواتير والسندات وأحمي تجارتي من الخسائر؟',
      },
      {
        id: 'wifi-lan-pairing',
        title: 'كيف أربط أجهزة الكاشير والهواتف عبر الواي فاي؟',
        desc: 'خطوات إعداد الشبكة المحلية LAN والمزامنة اللحظية للأجهزة',
        icon: Wifi,
        iconBg: 'bg-cyan-50 dark:bg-cyan-950/60 text-cyan-600 dark:text-cyan-400 border-cyan-200 dark:border-cyan-800',
        prompt:
          'اشرح لي بالتفصيل خطوة بخطوة كيف أربط أجهزة الكاشير أو الهواتف الفرعية بالجهاز الرئيسي عبر شبكة الواي فاي المحلية لتعمل معاً آنياً.',
      },
      {
        id: 'vouchers-management',
        title: 'كيف أسجل سند قبض أو صرف وأربطه بحساب العميل؟',
        desc: 'إصدار السندات، تسوية الفواتير الآجلة، وتحديث كشف الحساب',
        icon: FileText,
        iconBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
        prompt:
          'كيف أسجل سند قبض مالي من عميل أو سند صرف لمورد وأربطه بالفاتورة بحسب العملة في نظام تاجر سوفت؟',
      },
    ],
    []
  );

  const dialects = [
    { key: 'auto', title: 'تلقائي (حسب لهجة رسالتك)', badge: 'موصى به' },
    { key: 'yemeni', title: 'اللهجة اليمنية (صنعاني، عدني، تعزي، حضرمي)', badge: 'أصيلة' },
    { key: 'gulf', title: 'اللهجة الخليجية (سعودي، إماراتي، كويتي)', badge: 'خليجي' },
    { key: 'egyptian', title: 'اللهجة المصرية', badge: 'مصري' },
    { key: 'levantine', title: 'اللهجة الشامية', badge: 'شامي' },
    { key: 'fusha', title: 'العربية الفصحى السليمة', badge: 'رسمي' },
    { key: 'english', title: 'English (الإنجليزية العالمية)', badge: 'Global' },
  ];

  const currentDialect = storeSettings.aiAssistantPreferredDialect || 'auto';

  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || inputMessage;
    if (!textToSend.trim() || isSending) return;

    setInputMessage('');
    setEmojiPickerOpen(false);
    setIsSending(true);

    await sendAiMessage(textToSend);
    setIsSending(false);

    setTimeout(() => {
      inputRef.current?.focus();
    }, 100);
  };

  const handleCopyMessage = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSendMessage();
    }
  };

  const toggleVoiceRecording = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition =
      (window as unknown as { SpeechRecognition?: any; webkitSpeechRecognition?: any }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: any }).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.lang = 'ar-YE';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => setIsListening(true);
        recognition.onend = () => setIsListening(false);
        recognition.onerror = () => setIsListening(false);
        recognition.onresult = (event: any) => {
          const transcript = event.results[0][0].transcript;
          if (transcript) {
            setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
          }
        };

        recognition.start();
      } catch {
        setIsListening(false);
        alert('تعذر تشغيل الميكروفون في هذا المتصفح.');
      }
    } else {
      alert('التعرف على الصوت يتطلب متصفحاً حديثاً يدعم ميكروفون الويب.');
    }
  };

  const filteredHistory = aiChatHistory.filter((msg) =>
    searchQuery.trim() ? msg.text.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  return (
    <div
      className={`relative w-full ${
        isModal ? 'h-[92vh] max-w-4xl rounded-3xl' : 'min-h-[86vh] h-full rounded-2xl'
      } flex flex-col bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden text-right select-text`}
      dir="rtl"
    >
      {/* 1. الشريط العلوي (Top Header Bar) */}
      <header className="relative px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shrink-0 shadow-xs z-20">
        <div className="flex items-center gap-3 min-w-0">
          {/* سهم الرجوع */}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-2 -mr-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="رجوع"
              aria-label="رجوع"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          )}

          {/* أيقونة السجل */}
          <button
            type="button"
            onClick={() => setHistoryDrawerOpen(true)}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
            title="سجل المحادثات"
            aria-label="سجل المحادثات"
          >
            <History className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </button>

          {/* الشعار الدائري المتدرج + الاسم مع علامة التحقق الزرقاء والوصف */}
          <div
            onClick={() => setDetailsDrawerOpen(true)}
            className="flex items-center gap-2.5 cursor-pointer group min-w-0"
            title="عرض معلومات وتفاصيل المساعد"
          >
            {/* الشعار الدائري المتدرج بالألوان البنفسجية والزرقاء */}
            <div className="relative w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 ring-2 ring-purple-300/50 dark:ring-purple-700/50 shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-5 h-5 animate-pulse" />
              <span className="absolute bottom-0 left-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                  مساعد الأعمال الذكي
                </h2>
                {/* علامة تحقق زرقاء */}
                <div
                  className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs"
                  title="مساعد معتمد لنظام تاجر سوفت"
                >
                  <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                </div>
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                الذكاء الاصطناعي ومساعد للتطبيق · Gemini 2.5
              </p>
            </div>
          </div>
        </div>

        {/* أدوات الرأس وقائمة خيارات (⋮) */}
        <div className="flex items-center gap-1 sm:gap-1.5">
          {/* زر البحث السريع */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className={`p-2 rounded-xl transition-colors cursor-pointer ${
              isSearchOpen
                ? 'bg-purple-100 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300'
                : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 dark:text-slate-400'
            }`}
            title="بحث في المحادثة"
          >
            <Search className="w-4 h-4" />
          </button>

          {/* قائمة خيارات (⋮) */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              title="خيارات إضافية"
              aria-label="قائمة الخيارات"
            >
              <MoreVertical className="w-5 h-5" />
            </button>

            {menuOpen && (
              <div className="absolute left-0 mt-2 w-56 p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl z-50 text-right space-y-1 animate-in fade-in zoom-in-95 duration-150">
                <button
                  type="button"
                  onClick={() => {
                    setDetailsDrawerOpen(true);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <span>عرض المعلومات / التفاصيل</span>
                  <Info className="w-4 h-4 text-purple-600" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsSearchOpen(true);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <span>بحث في المحادثة</span>
                  <Search className="w-4 h-4 text-blue-600" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    exportAiChatHistory();
                    setMenuOpen(false);
                  }}
                  disabled={aiChatHistory.length === 0}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <span>مشاركة وتصدير المحادثة</span>
                  <Share2 className="w-4 h-4 text-teal-600" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setNotificationsMuted(!notificationsMuted);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <span>{notificationsMuted ? 'إلغاء كتم التنبيهات' : 'كتم التنبيهات'}</span>
                  {notificationsMuted ? (
                    <BellOff className="w-4 h-4 text-amber-600" />
                  ) : (
                    <Bell className="w-4 h-4 text-indigo-600" />
                  )}
                </button>

                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />

                <button
                  type="button"
                  onClick={() => {
                    if (aiChatHistory.length > 0 && window.confirm('هل تريد مسح محتوى الدردشة بالكامل؟')) {
                      clearAiChatHistory();
                    }
                    setMenuOpen(false);
                  }}
                  disabled={aiChatHistory.length === 0}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 disabled:opacity-40 cursor-pointer transition-colors"
                >
                  <span>مسح محتوى الدردشة</span>
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* شريط البحث إن فُتح */}
      {isSearchOpen && (
        <div className="p-3 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 z-10">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث في رسائل المحادثة..."
            className="w-full text-xs bg-transparent border-0 focus:outline-hidden text-slate-800 dark:text-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 px-2"
            >
              مسح
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* تنبيه حالة المفتاح إن كان مفقوداً */}
      {apiStatus && !apiStatus.enabled && (
        <div className="px-5 py-2 bg-amber-500/10 border-b border-amber-500/20 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>
              تنبيه: مفتاح GEMINI_API_KEY غير مهيأ على السيرفر. يعمل المساعد حالياً بالوضع الاحتياطي التفاعلي.
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-200/50 dark:bg-amber-900/50 font-bold">
            أوفلاين
          </span>
        </div>
      )}

      {/* 2. منطقة المحادثة / منتصف الشاشة (Chat & Start Screen) */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
        {aiChatHistory.length === 0 ? (
          /* شاشة البداية عند الفتح (Start screen exactly matching user requirements) */
          <div className="max-w-2xl mx-auto py-6 sm:py-8 space-y-6 animate-in fade-in duration-300">
            {/* الشعار الدائري البنفسجي/الأزرق في الوسط والتحية */}
            <div className="text-center space-y-3">
              <div className="inline-flex w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 items-center justify-center text-white shadow-xl shadow-purple-500/25 ring-8 ring-purple-100 dark:ring-purple-950/40">
                <Sparkles className="w-10 h-10 animate-pulse" />
              </div>

              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {greetingData.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto leading-relaxed">
                  {greetingData.subtitle}
                </p>
              </div>
            </div>

            {/* قائمة بطاقات اقتراحات بيضاء مرتبة عمودياً تحت بعض */}
            <div className="space-y-2.5 pt-2">
              <div className="text-xs font-bold text-slate-400 dark:text-slate-500 px-1">
                💡 أسئلة واقتراحات سريعة لمتجرك:
              </div>

              <div className="flex flex-col space-y-2.5">
                {suggestionCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => void handleSendMessage(card.prompt)}
                      className="w-full p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-purple-400 dark:hover:border-purple-600 hover:shadow-md transition-all cursor-pointer flex items-center justify-between gap-4 text-right group"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform ${card.iconBg}`}
                        >
                          <Icon className="w-5 h-5" />
                        </div>
                        <div className="min-w-0 space-y-0.5">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">
                            {card.title}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1">
                            {card.desc}
                          </p>
                        </div>
                      </div>

                      <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-purple-600 transition-colors shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* تدفق رسائل المحادثة (Active Messages) */
          <div className="space-y-4 max-w-3xl mx-auto">
            {filteredHistory.map((msg, index) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id || index}
                  className={`flex items-start gap-2.5 ${isUser ? 'flex-row' : 'flex-row-reverse'}`}
                >
                  {/* الأيقونة الرمزية */}
                  {isUser ? (
                    <div className="w-8 h-8 rounded-full bg-slate-900 dark:bg-slate-700 text-white flex items-center justify-center shrink-0 shadow-sm text-xs font-bold">
                      {activeSystemUser?.fullName ? activeSystemUser.fullName.charAt(0) : 'ت'}
                    </div>
                  ) : (
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-blue-500 text-white flex items-center justify-center shrink-0 shadow-sm text-xs ring-1 ring-purple-300">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}

                  {/* فقاعة الرسالة */}
                  <div
                    className={`relative max-w-[88%] sm:max-w-[80%] p-4 rounded-2xl text-xs sm:text-[13px] leading-relaxed space-y-2 shadow-xs ${
                      isUser
                        ? 'bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white rounded-tr-xs'
                        : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 rounded-tl-xs'
                    }`}
                  >
                    {/* شارة التنبيه في حال النمط الاحتياطي */}
                    {!isUser && msg.isFallback && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-700 dark:text-amber-300 text-[10px] font-bold">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>رد إرشادي احتياطي</span>
                      </div>
                    )}

                    <div className="whitespace-pre-wrap break-words leading-relaxed font-sans">
                      {msg.text}
                    </div>

                    {/* أزرار الانتقال المباشر للشاشات في أسفل الرسالة */}
                    {!isUser && Array.isArray(msg.suggestedActions) && msg.suggestedActions.length > 0 && (
                      <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
                        <div className="text-[10px] font-bold text-slate-400 flex items-center gap-1">
                          <Sparkles className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                          <span>اختصارات الشاشات المرتبطة باستفسارك:</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {msg.suggestedActions.map((act, actIdx) => (
                            <button
                              key={actIdx}
                              type="button"
                              onClick={() => navigate(act.target as any)}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer shadow-xs ${
                                act.primary
                                  ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white'
                                  : 'bg-slate-100 dark:bg-slate-800 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-purple-300'
                              }`}
                            >
                              <span>{act.label}</span>
                              <ArrowLeft className="w-3 h-3 -scale-x-100" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* تذييل الرسالة: التوقيت + اسم النموذج + النسخ */}
                    <div
                      className={`flex items-center justify-between gap-3 text-[10px] pt-1.5 border-t ${
                        isUser
                          ? 'border-white/20 text-purple-200'
                          : 'border-slate-100 dark:border-slate-800 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono tabular-nums">
                          {new Date(msg.timestamp).toLocaleTimeString('ar-YE', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        {!isUser && msg.modelUsed && (
                          <span className="font-mono text-[9px] text-purple-600 dark:text-purple-400 font-bold px-1.5 py-0.5 rounded bg-purple-50 dark:bg-purple-950/40 border border-purple-200/50 dark:border-purple-800/50">
                            {msg.modelUsed}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg.text, index)}
                        className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 transition-colors cursor-pointer"
                        title="نسخ النص"
                      >
                        {copiedIndex === index ? (
                          <Check className="w-3 h-3 text-emerald-300" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* مؤشر جاري الكتابة والتوليد */}
            {isSending && (
              <div className="flex items-start gap-2.5 flex-row-reverse animate-in fade-in duration-150">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-blue-500 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 animate-spin" />
                </div>
                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5 shadow-xs">
                  <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                  <span>جارٍ صياغة الرد الذكي المخصص لمتجرك...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 3. شريط إدخال الرسالة السفلي (Bottom Composer) */}
      <footer className="p-3 sm:p-4 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0 z-10">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* مقترحات الردود السريعة فوق شريط الإدخال */}
          {emojiPickerOpen && (
            <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap gap-2 animate-in fade-in zoom-in-95 duration-150 text-xs">
              <span className="text-slate-400 font-bold px-1 text-[11px]">عبارات سريعة:</span>
              {[
                'الوو، مرحباً',
                'كم أسعار الصرف الحالية؟',
                'كيف أعمل فاتورة مبيعات؟',
                'فحص نواقص المخزون',
                'طريقة تسجيل سند قبض',
                'شكراً جزيلاً',
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    setInputMessage(chip);
                    setEmojiPickerOpen(false);
                    inputRef.current?.focus();
                  }}
                  className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-purple-400 text-slate-700 dark:text-slate-200 text-xs cursor-pointer transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          <div className="relative flex items-end gap-2 p-1.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/20 transition-all">
            {/* أيقونة تعبيرية Smile */}
            <button
              type="button"
              onClick={() => setEmojiPickerOpen(!emojiPickerOpen)}
              className={`p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                emojiPickerOpen
                  ? 'text-purple-600 bg-purple-50 dark:bg-purple-950/40'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title="عبارات تعبيرية سريعة"
              aria-label="عبارات تعبيرية"
            >
              <Smile className="w-5 h-5" />
            </button>

            {/* حقل إدخال الرسالة */}
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder="اكتب رسالتك أو استفسارك هنا بأي لغة أو لهجة (Enter للإرسال)..."
              className="flex-1 max-h-32 min-h-[44px] p-2.5 text-xs sm:text-sm bg-transparent border-0 resize-none focus:outline-hidden text-slate-900 dark:text-white placeholder:text-slate-400 leading-relaxed"
            />

            {/* زر الصوت / الميكروفون */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              className={`p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                isListening
                  ? 'bg-rose-500 text-white animate-pulse'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={isListening ? 'إيقاف التسجيل' : 'تحدث بالصوت'}
              aria-label="تسجيل صوتي"
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            {/* زر الإرسال */}
            <button
              type="button"
              onClick={() => void handleSendMessage()}
              disabled={!inputMessage.trim() || isSending}
              className="w-10 h-10 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 hover:opacity-95 text-white flex items-center justify-center shrink-0 disabled:opacity-40 shadow-sm cursor-pointer transition-all active:scale-95"
              aria-label="إرسال الرسالة"
            >
              {isSending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4 -scale-x-100" />
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* 4. شاشة معلومات المساعد عند فتح التفاصيل (Details / Info Slide-Over) */}
      {detailsDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex justify-end animate-in fade-in duration-200"
        >
          <div className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col p-5 overflow-y-auto space-y-5 animate-in slide-in-from-right duration-200">
            {/* رأس لوحة المعلومات */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                معلومات مساعد التطبيق
              </h3>
              <button
                type="button"
                onClick={() => setDetailsDrawerOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* الشعار الكبير والاسم والعلامة الزرقاء */}
            <div className="text-center space-y-2 py-2">
              <div className="inline-flex w-20 h-20 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 items-center justify-center text-white shadow-xl shadow-purple-500/25 ring-4 ring-purple-200 dark:ring-purple-900/40">
                <Sparkles className="w-9 h-9" />
              </div>

              <div className="flex items-center justify-center gap-1.5 pt-1">
                <h4 className="text-base font-black text-slate-900 dark:text-white">
                  مساعد تاجر سوفت الذكي
                </h4>
                <div className="w-4 h-4 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 stroke-[3.5]" />
                </div>
              </div>

              <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-[11px] font-bold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>خبير محاسبي وتجاري معتمد</span>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-4">
                المساعد الذكي لإدارة الأعمال والمخازن ونقاط البيع والفواتير والعملات الثلاث بنظام «تاجر سوفت».
              </p>
            </div>

            {/* أزرار الإجراءات السريعة (بحث / مشاركة) */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setDetailsDrawerOpen(false);
                  setIsSearchOpen(true);
                }}
                className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer"
              >
                <Search className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>بحث في الدردشة</span>
              </button>

              <button
                type="button"
                onClick={exportAiChatHistory}
                disabled={aiChatHistory.length === 0}
                className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex flex-col items-center gap-1.5 transition-all cursor-pointer disabled:opacity-40"
              >
                <Share2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>مشاركة وتصدير</span>
              </button>
            </div>

            {/* التفضيلات والخيارات */}
            <div className="space-y-3 pt-2">
              <div className="text-xs font-bold text-slate-400 px-1">خيارات المساعد:</div>

              {/* التنبيهات */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                    <span>تنبيهات وإشعارات المساعد</span>
                  </div>
                  <p className="text-[10px] text-slate-500">إشعار صوتي عند اكتمال الردود</p>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationsMuted(!notificationsMuted)}
                  className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                    !notificationsMuted ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-4 h-4 rounded-full bg-white shadow-sm transform transition-transform ${
                      !notificationsMuted ? '-translate-x-5.5' : '-translate-x-1'
                    }`}
                  />
                </button>
              </div>

              {/* لهجة الرد */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-2">
                <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Languages className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                  <span>لهجة وأسلوب الرد:</span>
                </div>
                <select
                  value={currentDialect}
                  onChange={(e) =>
                    updateStoreSettings({ aiAssistantPreferredDialect: e.target.value as any })
                  }
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100"
                >
                  {dialects.map((d) => (
                    <option key={d.key} value={d.key}>
                      {d.title} ({d.badge})
                    </option>
                  ))}
                </select>
              </div>

              {/* المحرك والمواصفات */}
              <div className="p-3.5 rounded-2xl bg-purple-50/50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 text-[11px] text-purple-800 dark:text-purple-300 space-y-1">
                <div className="font-bold flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>محرك Google Gemini 2.5 Flash</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 text-[10px]">
                  معالجة ذكية سحابية فائقة السرعة تدعم المحاسبة المزدوجة والعملات الثلاث.
                </p>
              </div>
            </div>

            {/* الملاحظة التوضيحية */}
            <div className="p-3.5 rounded-2xl bg-slate-100/70 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
              💡 <strong>ملاحظة هامة:</strong> يتم توليد الردود بالذكاء الاصطناعي المباشر لمساعدتك في نظام تاجر سوفت، وقد تحتاج بعض التوصيات المحاسبية إلى مطابقة مستندية بحسب دورة المستندات في منشأتك.
            </div>

            {/* زر مسح محتوى الدردشة باللون الأحمر */}
            <button
              type="button"
              onClick={() => {
                if (aiChatHistory.length > 0 && window.confirm('هل تريد مسح محتوى الدردشة الحالية نهائياً؟')) {
                  clearAiChatHistory();
                  setDetailsDrawerOpen(false);
                }
              }}
              disabled={aiChatHistory.length === 0}
              className="w-full py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/30 dark:hover:bg-rose-950/50 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs font-black flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-4 h-4" />
              <span>مسح محتوى الدردشة</span>
            </button>
          </div>
        </div>
      )}

      {/* 5. درج سجل المحادثات (History Drawer) */}
      {historyDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex justify-start animate-in fade-in duration-200"
        >
          <div className="w-full max-w-md h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 shadow-2xl flex flex-col p-5 overflow-y-auto space-y-4 animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-purple-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  سجل محادثات المساعد
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setHistoryDrawerOpen(false)}
                className="p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>إجمالي الرسائل المحفوظة:</span>
              <span className="font-mono font-bold text-purple-600">
                {aiChatHistory.length} رسالة
              </span>
            </div>

            {aiChatHistory.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                لا توجد رسائل محفوظة في السجل حالياً.
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto space-y-2 max-h-[60vh]">
                {aiChatHistory.map((m, idx) => (
                  <div
                    key={m.id || idx}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 space-y-1 text-xs"
                  >
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        {m.role === 'user' ? 'التاجر' : 'مساعد تاجر سوفت'}
                      </span>
                      <span className="font-mono">
                        {new Date(m.timestamp).toLocaleTimeString('ar-YE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="line-clamp-2 text-slate-600 dark:text-slate-300">{m.text}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={exportAiChatHistory}
                disabled={aiChatHistory.length === 0}
                className="flex-1 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-40"
              >
                تصدير السجل
              </button>
              <button
                type="button"
                onClick={() => {
                  if (aiChatHistory.length > 0 && window.confirm('هل تريد مسح السجل بالكامل؟')) {
                    clearAiChatHistory();
                  }
                }}
                disabled={aiChatHistory.length === 0}
                className="px-4 py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 text-rose-600 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40"
              >
                مسح
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
