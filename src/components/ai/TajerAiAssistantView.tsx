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
  ImagePlus,
  ZoomIn,
  FilePlus2,
  Receipt,
  CreditCard,
  HelpCircle,
  ChevronDown,
  MessageSquare,
  Film,
  Image as ImageIcon,
  Layers,
  Settings,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSystemNavigation } from '../../utils/useSystemNavigation';
import { FormattedAiMessageContent } from './FormattedAiMessageContent';
import { AiImageCard } from './AiImageCard';
import { AiVideoPlayer } from './AiVideoPlayer';
import { AiMediaGalleryModal } from './AiMediaGalleryModal';
import { TajerAiGeminiSettingsView } from './TajerAiGeminiSettingsView';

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
  const [notificationsMuted, setNotificationsMuted] = useState(false);
  const [isAiSettingsOpen, setIsAiSettingsOpen] = useState(false);
  const [apiStatus, setApiStatus] = useState<{
    ok: boolean;
    enabled: boolean;
    model?: string;
    hasApiKey?: boolean;
  } | null>(null);

  // قائمة المسودات المفتوحة للمساعد
  const [activeDraftMenuIndex, setActiveDraftMenuIndex] = useState<number | null>(null);

  // دالة مساعدة لتحديد واجهة المسودة المحاسبية
  const getDraftInfo = (type?: string) => {
    switch (type) {
      case 'sales_invoice':
        return { label: 'فاتورة مبيعات', icon: FilePlus2, target: 'sales_new' as const, color: 'from-blue-600 to-indigo-600' };
      case 'receipt_voucher':
        return { label: 'سند قبض مالي', icon: Receipt, target: 'new_receipt' as const, color: 'from-emerald-600 to-teal-600' };
      case 'payment_voucher':
        return { label: 'سند صرف مالي', icon: CreditCard, target: 'new_payment' as const, color: 'from-amber-600 to-orange-600' };
      case 'new_product':
        return { label: 'إضافة صنف جديد', icon: Package, target: 'new_product' as const, color: 'from-purple-600 to-indigo-600' };
      default:
        return null;
    }
  };

  // إرفاق وتحليل الصور (Image Attachment & Analysis)
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedImage, setSelectedImage] = useState<{
    data: string;
    mimeType: string;
    name: string;
    size: number;
  } | null>(null);
  const [previewModalImage, setPreviewModalImage] = useState<string | null>(null);

  // تسجيل وتحليل الصوت الحقيقي (MediaRecorder Audio Analysis)
  const [isRecordingAudio, setIsRecordingAudio] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);

  // معرض وسائط الذكاء الاصطناعي (Media Gallery & Video Studio)
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [pendingMediaGenType, setPendingMediaGenType] = useState<'image' | 'video' | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const navigate = useSystemNavigation({
    onBeforeNavigate: () => {
      onBack?.();
    },
  });

  // Fetch API status on mount
  useEffect(() => {
    let isMounted = true;
    const checkStatus = async () => {
      try {
        let resp = await fetch('/api/chat').catch(() => null);
        if (!resp || !resp.ok) {
          resp = await fetch('/api/ai/status').catch(() => null);
        }
        if (resp && resp.ok && isMounted) {
          const ct = resp.headers.get('content-type') || '';
          if (ct.includes('application/json')) {
            const data = await resp.json();
            setApiStatus(data);
            return;
          }
        }
        if (isMounted) {
          setApiStatus({ ok: true, enabled: true, hasApiKey: true });
        }
      } catch {
        if (isMounted) {
          setApiStatus({ ok: true, enabled: true, hasApiKey: true });
        }
      }
    };
    void checkStatus();
    return () => {
      isMounted = false;
    };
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
        id: 'text-to-image-prompt',
        title: 'اصنع لي صورة إعلان لمنتج أو بوستر ترويجي',
        desc: 'توليد فوري لصور وبوسترات إعلانية احترافية لمتجرك بجودة عالية',
        icon: ImageIcon,
        iconBg: 'bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800',
        prompt:
          'اصنع لي صورة إعلان لمنتج عصير طبيعي فاخر بسعر 500 ريال يمني مع شعار متجر تاجر سوفت وعرض ترويجي خاص',
      },
      {
        id: 'text-to-video-prompt',
        title: 'اصنع لي فيديو ترويجي قصير ومتحرك لمتجري',
        desc: 'إنتاج مقطع فيديو سينمائي متحرك (5 ثوانٍ) لعرض حصري أو افتتاح قسم',
        icon: Film,
        iconBg: 'bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800',
        prompt:
          'اصنع لي فيديو ترويجي قصير ومتحرك لعرض نهاية الأسبوع مع تخفيضات كبرى لمتجر تاجر سوفت',
      },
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

  // معالجة اختيار وإرفاق الصورة (Image Selection)
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setSelectedImage({
        data: result,
        mimeType: file.type || 'image/jpeg',
        name: file.name,
        size: file.size,
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleRemoveSelectedImage = () => {
    setSelectedImage(null);
  };

  // معالجة تسجيل وتحليل الصوت الحقيقي (MediaRecorder)
  const startAudioRecording = async () => {
    setRecordingError(null);
    try {
      if (storeSettings.aiAssistantInterruptOnSpeech !== false) {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setRecordingError('المتصفح الحالي لا يدعم تسجيل الصوت.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mimeType = 'audio/webm';
      if (typeof MediaRecorder !== 'undefined') {
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
          mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg;codecs=opus')) {
          mimeType = 'audio/ogg;codecs=opus';
        }
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      audioChunksRef.current = [];

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.start(200);
      mediaRecorderRef.current = recorder;
      setIsRecordingAudio(true);
      setRecordingDuration(0);

      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      console.warn('[Tajer AI] Microphone access denied or error:', err);
      setRecordingError('تعذر الوصول إلى الميكروفون. يرجى التأكد من السماح بالصلاحيات.');
      setTimeout(() => setRecordingError(null), 4000);
    }
  };

  const stopAndCancelAudioRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
    }
    setIsRecordingAudio(false);
    setRecordingDuration(0);
    audioChunksRef.current = [];
  };

  const stopAndSendAudioRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
    }
    const recorder = mediaRecorderRef.current;
    if (!recorder || recorder.state === 'inactive') {
      setIsRecordingAudio(false);
      return;
    }

    const durationSec = recordingDuration;

    recorder.onstop = () => {
      recorder.stream.getTracks().forEach((track) => track.stop());
      const mimeType = recorder.mimeType || 'audio/webm';
      const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });

      if (audioBlob.size > 0) {
        const reader = new FileReader();
        reader.onload = () => {
          const base64Audio = reader.result as string;
          void handleSendMessage('', {
            audio: {
              data: base64Audio,
              mimeType: audioBlob.type || 'audio/webm',
              duration: durationSec,
            },
          });
        };
        reader.readAsDataURL(audioBlob);
      }
      audioChunksRef.current = [];
      setIsRecordingAudio(false);
      setRecordingDuration(0);
    };

    recorder.stop();
  };

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const handleSendMessage = async (
    customText?: string,
    extraOptions?: {
      image?: { data: string; mimeType: string; name?: string; size?: number };
      audio?: { data: string; mimeType: string; duration?: number };
    }
  ) => {
    const textToSend = customText !== undefined ? customText : inputMessage;
    const imageToSend = extraOptions?.image || selectedImage;
    const audioToSend = extraOptions?.audio;

    if (!textToSend.trim() && !imageToSend && !audioToSend) return;
    if (isSending) return;

    // مقاطعة الردود الصوتية السابقة عند بدء رسالة جديدة
    if (storeSettings.aiAssistantInterruptOnSpeech !== false) {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    }

    // كشف رغبة المستخدم في توليد وسائط لإظهار مؤشر التقدم الخاص بها
    const isVideoReq = /فيديو|فديو|مقطع متحرك|سوي فيديو|اصنع فيديو|صمم فيديو|اعمل فيديو|توليد فيديو|animation/i.test(
      textToSend
    );
    const isImageReq =
      /صورة|صوره|شعار|لوجو|بوستر|بانر|ارسم|صمم صورة|اصنع صورة|توليد صورة/i.test(textToSend) ||
      (Boolean(imageToSend) && /مستوحاة|مستوحاه|عدل الصورة|حول الصورة|ستايل/i.test(textToSend));

    if (isVideoReq) {
      setPendingMediaGenType('video');
    } else if (isImageReq) {
      setPendingMediaGenType('image');
    } else {
      setPendingMediaGenType(null);
    }

    setInputMessage('');
    setSelectedImage(null);
    setEmojiPickerOpen(false);
    setIsSending(true);

    try {
      await sendAiMessage(textToSend, {
        image: imageToSend ? { ...imageToSend } : undefined,
        audio: audioToSend,
      });
    } finally {
      setIsSending(false);
      setPendingMediaGenType(null);
    }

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

  const filteredHistory = aiChatHistory.filter((msg) =>
    searchQuery.trim() ? msg.text.toLowerCase().includes(searchQuery.toLowerCase()) : true
  );

  if (isAiSettingsOpen) {
    return (
      <div
        className={`relative w-full ${
          isModal
            ? 'h-[100dvh] sm:h-[92dvh] max-w-4xl rounded-none sm:rounded-3xl'
            : 'min-h-[100dvh] h-[100dvh] rounded-none sm:rounded-2xl'
        } flex flex-col bg-slate-50 dark:bg-slate-950 border-0 sm:border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden text-right select-text`}
        dir="rtl"
        style={{ height: '100dvh', maxHeight: '100dvh' }}
      >
        <TajerAiGeminiSettingsView onBack={() => setIsAiSettingsOpen(false)} />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full ${
        isModal
          ? 'h-[100dvh] sm:h-[92dvh] max-w-4xl rounded-none sm:rounded-3xl'
          : 'min-h-[100dvh] h-[100dvh] rounded-none sm:rounded-2xl'
      } flex flex-col bg-slate-50 dark:bg-slate-950 border-0 sm:border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden text-right select-text`}
      dir="rtl"
      style={{ height: '100dvh', maxHeight: '100dvh' }}
    >
      {/* 1. الشريط العلوي (Top Header Bar) */}
      <header className="relative px-2.5 sm:px-6 py-2 sm:py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-1.5 sm:gap-3 shrink-0 shadow-xs z-20">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          {/* سهم الرجوع */}
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="p-1.5 sm:p-2 -mr-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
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
            className="p-1.5 sm:p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer shrink-0"
            title="سجل المحادثات"
            aria-label="سجل المحادثات"
          >
            <History className="w-4 h-4 text-purple-600 dark:text-purple-400" />
          </button>

          {/* الشعار الدائري المتدرج + الاسم مع علامة التحقق الزرقاء والوصف */}
          <div
            onClick={() => setDetailsDrawerOpen(true)}
            className="flex items-center gap-2 cursor-pointer group min-w-0"
            title="عرض معلومات وتفاصيل المساعد"
          >
            {/* الشعار الدائري المتدرج بالألوان البنفسجية والزرقاء */}
            <div className="relative w-8 h-8 sm:w-11 sm:h-11 rounded-full bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-md shadow-indigo-500/25 ring-2 ring-purple-300/50 dark:ring-purple-700/50 shrink-0 group-hover:scale-105 transition-transform">
              <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
              <span className="absolute bottom-0 left-0 w-2 h-2 sm:w-3 sm:h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-1">
                <h2 className="text-xs sm:text-base font-black text-slate-900 dark:text-white whitespace-nowrap">
                  مساعد الأعمال
                </h2>
                {/* علامة تحقق زرقاء */}
                <div
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs"
                  title="مساعد معتمد لنظام تاجر سوفت"
                >
                  <Check className="w-2 sm:w-2.5 h-2 sm:h-2.5 stroke-[3.5]" />
                </div>
              </div>
              <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                الذكاء الاصطناعي · Gemini 2.5
              </p>
            </div>
          </div>
        </div>

        {/* أدوات الرأس وقائمة خيارات (⋮) */}
        <div className="flex items-center gap-1 shrink-0">
          {/* زر معرض وسائط الذكاء الاصطناعي */}
          <button
            type="button"
            onClick={() => setIsGalleryOpen(true)}
            className="p-1.5 sm:p-2 rounded-xl border border-purple-200 dark:border-purple-800 hover:bg-purple-50 dark:hover:bg-purple-950/40 text-purple-600 dark:text-purple-400 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
            title="معرض وسائط الذكاء الاصطناعي (الصور والفيديوهات)"
          >
            <Layers className="w-4 h-4" />
            <span className="text-xs font-bold hidden md:inline">معرض الوسائط</span>
          </button>

          {/* زر البحث */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(!isSearchOpen)}
            className={`p-1.5 sm:p-2 rounded-xl transition-colors cursor-pointer shrink-0 ${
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
              className="p-1.5 sm:p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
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

                {/* خيار إعدادات الذكاء الاصطناعي */}
                <button
                  type="button"
                  onClick={() => {
                    setIsAiSettingsOpen(true);
                    setMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                >
                  <span>إعدادات الذكاء الاصطناعي</span>
                  <Settings className="w-4 h-4 text-purple-600 dark:text-purple-400" />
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

                    {/* عرض الصورة المرفقة إن وجدت في الرسالة */}
                    {msg.imageAttachment && (
                      <div className="mb-2">
                        <button
                          type="button"
                          onClick={() => setPreviewModalImage(msg.imageAttachment?.url || null)}
                          className="relative group rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900/10 block max-w-xs cursor-zoom-in transition-transform hover:scale-[1.01]"
                          title="انقر لتكبير الصورة"
                        >
                          <img
                            src={msg.imageAttachment.url}
                            alt={msg.imageAttachment.name || 'مرفق للتحليل'}
                            className="w-full max-h-56 object-cover rounded-xl"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5 backdrop-blur-[2px]">
                            <ZoomIn className="w-4 h-4" />
                            <span>عرض بالحجم الكامل</span>
                          </div>
                        </button>
                        {msg.imageAttachment.name && (
                          <span className="text-[10px] opacity-75 mt-1 block truncate font-mono">
                            {msg.imageAttachment.name}
                          </span>
                        )}
                      </div>
                    )}

                    {/* عرض التسجيل الصوتي إن وجد في الرسالة */}
                    {msg.audioAttachment && (
                      <div
                        className={`mb-2 p-2.5 rounded-xl border max-w-xs space-y-1.5 ${
                          isUser
                            ? 'bg-white/10 border-white/20 text-white'
                            : 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800 text-purple-900 dark:text-purple-200'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-bold">
                          <div className="flex items-center gap-1.5">
                            <Mic className="w-3.5 h-3.5 text-purple-500 animate-pulse" />
                            <span>تسجيل صوتي مستلم</span>
                          </div>
                          {msg.audioAttachment.duration ? (
                            <span className="font-mono text-[10px] tabular-nums">
                              {Math.floor(msg.audioAttachment.duration / 60)}:
                              {(msg.audioAttachment.duration % 60).toString().padStart(2, '0')}
                            </span>
                          ) : null}
                        </div>
                        {msg.audioAttachment.url && (
                          <audio
                            controls
                            src={msg.audioAttachment.url}
                            className="w-full h-8 max-w-full rounded-md"
                          />
                        )}
                      </div>
                    )}

                    {/* عرض الوسائط المولدة بالذكاء الاصطناعي (صور وفيديوهات) */}
                    {!isUser && msg.generatedMedia && (
                      <div className="my-2">
                        {msg.generatedMedia.type === 'image' && (
                          <AiImageCard
                            media={msg.generatedMedia}
                            onZoom={(url) => setPreviewModalImage(url)}
                            onOpenVideoPromo={(p) => void handleSendMessage(p)}
                            onEditPrompt={(p) => void handleSendMessage(p)}
                          />
                        )}
                        {msg.generatedMedia.type === 'video' && (
                          <AiVideoPlayer
                            media={msg.generatedMedia}
                            onEditVideo={(p) => void handleSendMessage(p)}
                          />
                        )}
                      </div>
                    )}

                    {/* عرض النص المنسق بصرياً (بدون رموز Markdown الخام مع إخفاء قسم المتابعة لجعله تفاعلياً) */}
                    <FormattedAiMessageContent
                      content={msg.text}
                      isUser={isUser}
                      hideFollowUpSection={!isUser}
                    />

                    {/* شريط الإجراءات السريعة والمخرجات المنظمة الخاصة بالمساعد */}
                    {!isUser && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                        {/* 1. أزرار الإجراءات السريعة المباشرة (نسخ الملخص + تحويل إلى مسودة + سؤال متابعة) */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          {/* زر نسخ الملخص */}
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.text, index)}
                            className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-all active:scale-95 cursor-pointer shadow-2xs"
                            title="نسخ ملخص الرد المحاسبي"
                          >
                            {copiedIndex === index ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                <span className="text-emerald-700 dark:text-emerald-300 font-bold">تم نسخ الملخص ✓</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5 text-slate-500" />
                                <span>نسخ الملخص</span>
                              </>
                            )}
                          </button>

                          {/* زر تحويل إلى مسودة عملية */}
                          <div className="relative inline-block">
                            {(() => {
                              const draftInfo = getDraftInfo(msg.draftType);
                              if (draftInfo) {
                                const DraftIcon = draftInfo.icon;
                                return (
                                  <div className="flex items-center rounded-xl overflow-hidden shadow-2xs">
                                    <button
                                      type="button"
                                      onClick={() => navigate(draftInfo.target)}
                                      className={`px-2.5 py-1.5 text-[11px] font-bold flex items-center gap-1.5 bg-gradient-to-r ${draftInfo.color} text-white hover:opacity-95 transition-all active:scale-95 cursor-pointer`}
                                      title={`فتح ${draftInfo.label}`}
                                    >
                                      <DraftIcon className="w-3.5 h-3.5" />
                                      <span>تحويل إلى {draftInfo.label}</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActiveDraftMenuIndex(
                                          activeDraftMenuIndex === index ? null : index
                                        )
                                      }
                                      className="px-1.5 py-1.5 bg-indigo-700 text-white hover:bg-indigo-800 border-r border-white/20 transition-colors cursor-pointer"
                                      title="خيارات المسودات الأخرى"
                                    >
                                      <ChevronDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                );
                              }
                              return (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveDraftMenuIndex(
                                      activeDraftMenuIndex === index ? null : index
                                    )
                                  }
                                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white transition-all active:scale-95 cursor-pointer shadow-2xs"
                                >
                                  <FilePlus2 className="w-3.5 h-3.5" />
                                  <span>تحويل إلى مسودة عملية</span>
                                  <ChevronDown className="w-3 h-3 text-white/80" />
                                </button>
                              );
                            })()}

                            {/* قائمة خيارات المسودات السريعة */}
                            {activeDraftMenuIndex === index && (
                              <div className="absolute top-full mt-1.5 right-0 z-30 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl p-1.5 space-y-1 animate-in fade-in-50 zoom-in-95">
                                <div className="px-2.5 py-1 text-[10px] font-black text-slate-400 border-b border-slate-100 dark:border-slate-800">
                                  اختر مسودة العملية لفتحها:
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDraftMenuIndex(null);
                                    navigate('sales_new');
                                  }}
                                  className="w-full px-2.5 py-1.5 text-[11px] font-bold rounded-xl flex items-center gap-2 hover:bg-purple-50 dark:hover:bg-purple-950/50 text-slate-700 dark:text-slate-200 cursor-pointer text-right"
                                >
                                  <FilePlus2 className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                                  <span>مسودة فاتورة مبيعات</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDraftMenuIndex(null);
                                    navigate('new_receipt');
                                  }}
                                  className="w-full px-2.5 py-1.5 text-[11px] font-bold rounded-xl flex items-center gap-2 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 text-slate-700 dark:text-slate-200 cursor-pointer text-right"
                                >
                                  <Receipt className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>مسودة سند قبض مالي</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDraftMenuIndex(null);
                                    navigate('new_payment');
                                  }}
                                  className="w-full px-2.5 py-1.5 text-[11px] font-bold rounded-xl flex items-center gap-2 hover:bg-amber-50 dark:hover:bg-amber-950/50 text-slate-700 dark:text-slate-200 cursor-pointer text-right"
                                >
                                  <CreditCard className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                  <span>مسودة سند صرف مالي</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveDraftMenuIndex(null);
                                    navigate('new_product');
                                  }}
                                  className="w-full px-2.5 py-1.5 text-[11px] font-bold rounded-xl flex items-center gap-2 hover:bg-purple-50 dark:hover:bg-purple-950/50 text-slate-700 dark:text-slate-200 cursor-pointer text-right"
                                >
                                  <Package className="w-3.5 h-3.5 text-purple-600 shrink-0" />
                                  <span>إضافة صنف جديد للمخزون</span>
                                </button>
                              </div>
                            )}
                          </div>

                          {/* زر سؤال متابعة عام (إذا لم تكن هناك أسئلة مخصصة) */}
                          {(!msg.followUpQuestions || msg.followUpQuestions.length === 0) && (
                            <button
                              type="button"
                              onClick={() =>
                                handleSendMessage(
                                  'أعطني تفاصيل محاسبية إضافية وتوصيات للمخزون والأرباح بناءً على ذلك.'
                                )
                              }
                              className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-purple-50 dark:bg-purple-950/50 hover:bg-purple-100 dark:hover:bg-purple-900/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 transition-all active:scale-95 cursor-pointer shadow-2xs"
                            >
                              <HelpCircle className="w-3.5 h-3.5 text-purple-600 dark:text-purple-400" />
                              <span>سؤال متابعة</span>
                            </button>
                          )}
                        </div>

                        {/* 2. رقائق أسئلة المتابعة المقترحة التفاعلية (قابلة للنقر والإرسال الفوري) */}
                        {Array.isArray(msg.followUpQuestions) && msg.followUpQuestions.length > 0 && (
                          <div className="pt-1 space-y-1.5">
                            <div className="text-[10px] font-black text-purple-700 dark:text-purple-300 flex items-center gap-1">
                              <HelpCircle className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                              <span>أسئلة متابعة مقترحة (انقر للإرسال الفوري):</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {msg.followUpQuestions.map((q, qIdx) => (
                                <button
                                  key={qIdx}
                                  type="button"
                                  onClick={() => handleSendMessage(q)}
                                  className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold flex items-center gap-1.5 bg-gradient-to-r from-purple-50/90 to-indigo-50/90 dark:from-purple-950/40 dark:to-indigo-950/40 text-purple-800 dark:text-purple-200 border border-purple-200 dark:border-purple-800/80 hover:bg-purple-100 dark:hover:bg-purple-900/60 transition-all active:scale-95 cursor-pointer shadow-2xs text-right"
                                  title="إرسال هذا السؤال للمساعد"
                                >
                                  <MessageSquare className="w-3 h-3 text-purple-600 dark:text-purple-400 shrink-0" />
                                  <span>{q}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* أزرار الانتقال المباشر للشاشات في أسفل الرسالة */}
                    {!isUser && Array.isArray(msg.suggestedActions) && msg.suggestedActions.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5">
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

            {/* مؤشر جاري الكتابة والتوليد مع منع تجميد شاشة الجوال */}
            {isSending && (
              pendingMediaGenType ? (
                <div className="flex items-start gap-2.5 flex-row-reverse animate-in fade-in duration-200">
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 via-pink-600 to-indigo-600 text-white flex items-center justify-center shrink-0 shadow-md animate-pulse">
                    <Sparkles className="w-5 h-5 animate-spin" />
                  </div>
                  <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-500/10 via-pink-500/10 to-indigo-500/10 dark:from-purple-950/40 dark:via-pink-950/30 dark:to-indigo-950/40 border border-purple-300 dark:border-purple-800 text-xs shadow-md space-y-2 max-w-md w-full text-right">
                    <div className="flex items-center gap-2 font-black text-purple-900 dark:text-purple-200 text-xs sm:text-sm">
                      <span className="text-base animate-spin">⏳</span>
                      <span>
                        {pendingMediaGenType === 'video'
                          ? 'جاري إنتاج وتجهيز مقطع الفيديو بناءً على وصفك... لحظات من فضلك ⏳'
                          : 'جاري توليد وتصميم الصورة بناءً على وصفك... لحظات من فضلك ⏳'}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      يتم التوليد بدقة عالية في الخلفية مع الحفاظ على مرونة وسرعة استجابة التطبيق.
                    </p>
                    <div className="w-full bg-purple-200/50 dark:bg-purple-900/40 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-gradient-to-r from-purple-600 via-pink-500 to-indigo-600 h-full w-2/3 rounded-full animate-pulse" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 flex-row-reverse animate-in fade-in duration-150">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-purple-600 to-blue-500 text-white flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-2.5 shadow-xs">
                    <Loader2 className="w-4 h-4 animate-spin text-purple-600" />
                    <span>جارٍ صياغة الرد الذكي المخصص لمتجرك...</span>
                  </div>
                </div>
              )
            )}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* 3. شريط إدخال الرسالة السفلي (Bottom Composer) */}
      <footer className="p-2 sm:p-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 shrink-0 z-10">
        <div className="max-w-3xl mx-auto space-y-2">
          {/* مقترحات الردود السريعة فوق شريط الإدخال */}
          {emojiPickerOpen && (
            <div className="p-2.5 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap gap-2 animate-in fade-in zoom-in-95 duration-150 text-xs">
              <span className="text-slate-400 font-bold px-1 text-[11px]">عبارات سريعة:</span>
              {[
                '🎨 اصنع لي صورة إعلان لمنتج',
                '🎬 اصنع فيديو ترويجي قصير',
                'الوو، مرحباً',
                'كم أسعار الصرف الحالية؟',
                'كيف أعمل فاتورة مبيعات؟',
                'فحص نواقص المخزون',
                'طريقة تسجيل سند قبض',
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

          {/* حقل ملف مخفي لاختيار الصورة */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageSelect}
          />

          {/* معاينة الصورة المختارة قبل الإرسال */}
          {selectedImage && (
            <div className="mb-2 p-2.5 rounded-2xl bg-white dark:bg-slate-900 border border-purple-300 dark:border-purple-800 shadow-md flex items-center justify-between gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 shrink-0">
                  <img
                    src={selectedImage.data}
                    alt={selectedImage.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 text-right">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate max-w-[160px] sm:max-w-xs">
                      {selectedImage.name}
                    </span>
                    <span className="px-1.5 py-0.5 rounded-md bg-purple-100 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 text-[10px] font-bold shrink-0">
                      جاهزة للتحليل 📸
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {(selectedImage.size / 1024).toFixed(0)} KB • قراءة فواتير / أصناف / شاشة
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleRemoveSelectedImage}
                className="p-1.5 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer shrink-0"
                title="إزالة الصورة"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* تنبيه خطأ الميكروفون إن وجد */}
          {recordingError && (
            <div className="mb-2 px-3 py-1.5 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-700 dark:text-rose-300 text-xs flex items-center justify-between gap-2">
              <span>{recordingError}</span>
              <button onClick={() => setRecordingError(null)} className="p-1 hover:opacity-80">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* شريط الإدخال أو شريط التسجيل الصوتي المباشر */}
          {isRecordingAudio ? (
            <div className="flex items-center justify-between gap-2 sm:gap-3 p-2 bg-rose-500/10 dark:bg-rose-950/30 border border-rose-500/30 rounded-2xl animate-in fade-in duration-200">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="relative flex items-center justify-center shrink-0">
                  <div className="w-4 h-4 rounded-full bg-rose-500 animate-ping absolute" />
                  <div className="w-3.5 h-3.5 rounded-full bg-rose-600 relative" />
                </div>
                <div className="text-right min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-black text-rose-600 dark:text-rose-400 truncate">
                      جاري تسجيل صوتك...
                    </span>
                    <span className="font-mono text-xs font-black px-2 py-0.5 rounded-md bg-rose-200/60 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 shrink-0">
                      {Math.floor(recordingDuration / 60)}:
                      {(recordingDuration % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate hidden sm:block">
                    تحدث بطلبك التجاري أو المحاسبي وسيقوم المساعد بتفريغه وتحليله
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {/* إلغاء التسجيل */}
                <button
                  type="button"
                  onClick={stopAndCancelAudioRecording}
                  className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-800 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-1 border border-rose-200 dark:border-rose-900 transition-all cursor-pointer"
                  title="إلغاء التسجيل"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">إلغاء</span>
                </button>

                {/* إرسال التسجيل الصوتي للتحليل */}
                <button
                  type="button"
                  onClick={stopAndSendAudioRecording}
                  className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-black flex items-center gap-1.5 shadow-sm hover:opacity-95 transition-all cursor-pointer"
                  title="إرسال الصوت للتحليل"
                >
                  <Send className="w-3.5 h-3.5 -scale-x-100" />
                  <span>إرسال</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="relative flex items-end gap-1.5 sm:gap-2 p-1.5 rounded-2xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950/70 focus-within:border-purple-500 focus-within:ring-2 focus-within:ring-purple-500/20 transition-all">
              {/* أيقونة تعبيرية Smile */}
              <button
                type="button"
                onClick={() => setEmojiPickerOpen(!emojiPickerOpen)}
                className={`p-2 sm:p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                  emojiPickerOpen
                    ? 'text-purple-600 bg-purple-50 dark:bg-purple-950/40'
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="عبارات تعبيرية سريعة"
                aria-label="عبارات تعبيرية"
              >
                <Smile className="w-5 h-5" />
              </button>

              {/* زر إرفاق صورة بجانب الميكروفون */}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`p-2 sm:p-2.5 rounded-xl transition-colors cursor-pointer shrink-0 ${
                  selectedImage
                    ? 'text-purple-600 bg-purple-100 dark:bg-purple-950/60 ring-1 ring-purple-400'
                    : 'text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
                title="إرفاق صورة أو فاتورة أو لقطة شاشة للتحليل"
                aria-label="إرفاق صورة"
              >
                <ImagePlus className="w-5 h-5" />
              </button>

              {/* حقل إدخال الرسالة */}
              <textarea
                ref={inputRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={handleKeyDown}
                rows={1}
                placeholder={
                  selectedImage
                    ? 'اكتب توجيهات لتحليل الصورة (أو اضغط إرسال مباشرة)...'
                    : 'اكتب استفسارك هنا، أو أرفق صورة، أو سجل صوتاً...'
                }
                className="flex-1 max-h-32 min-h-[44px] p-2 text-xs sm:text-sm bg-transparent border-0 resize-none focus:outline-hidden text-slate-900 dark:text-white placeholder:text-slate-400 leading-relaxed"
              />

              {/* زر الصوت / الميكروفون الحقيقي */}
              <button
                type="button"
                onClick={startAudioRecording}
                className="p-2 sm:p-2.5 rounded-xl text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
                title="تسجيل صوتي للتحليل والفهم التجاري"
                aria-label="تسجيل صوتي"
              >
                <Mic className="w-5 h-5" />
              </button>

              {/* زر الإرسال */}
              <button
                type="button"
                onClick={() => void handleSendMessage()}
                disabled={(!inputMessage.trim() && !selectedImage) || isSending}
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
          )}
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

      {/* 6. نافذة تكبير الصورة المرفقة (Image Lightbox Modal) */}
      {previewModalImage && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[250] bg-black/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200 cursor-zoom-out"
          onClick={() => setPreviewModalImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[92vh] flex flex-col items-center cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setPreviewModalImage(null)}
              className="absolute -top-10 left-0 p-2 rounded-full bg-white/20 hover:bg-white/30 text-white cursor-pointer transition-colors"
              aria-label="إغلاق المعاينة"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewModalImage}
              alt="معاينة مكبرة"
              className="max-w-full max-h-[84vh] object-contain rounded-2xl shadow-2xl border border-white/10"
            />
          </div>
        </div>
      )}
      {/* 7. نافذة معرض وسائط الذكاء الاصطناعي (Media Gallery Modal) */}
      <AiMediaGalleryModal
        isOpen={isGalleryOpen}
        onClose={() => setIsGalleryOpen(false)}
        onSelectMedia={(item) => {
          setInputMessage(`أريد تفاصيل عن: ${item.title}`);
          inputRef.current?.focus();
        }}
      />
    </div>
  );
};
