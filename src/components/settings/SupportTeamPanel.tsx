import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Headphones,
  Bot,
  Send,
  ArrowUpLeft,
  BookOpen,
  MessageCircle,
  Copy,
  Check,
  Trash2,
  Sparkles,
  HelpCircle,
  Loader2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  AssistantReply,
  LiveSystemSnapshot,
  SUPPORT_FAQ_CHIPS,
  generateSupportAssistantReply,
} from '../../utils/tajerGuideAndSupport';
import {
  InternalSettingsSection,
  useSystemNavigation,
} from '../../utils/useSystemNavigation';

interface SupportMessage {
  id: string;
  sender: 'user' | 'assistant';
  text?: string;
  reply?: AssistantReply;
  timestamp: string;
}

interface SupportTeamPanelProps {
  onBeforeNavigate?: () => void;
  onSwitchInternalSection?: (sec: InternalSettingsSection) => void;
  compactHeader?: boolean;
}

const formatTime = () =>
  new Date().toLocaleTimeString('ar-YE', {
    hour: '2-digit',
    minute: '2-digit',
  });

export const SupportTeamPanel: React.FC<SupportTeamPanelProps> = ({
  onBeforeNavigate,
  onSwitchInternalSection,
  compactHeader = false,
}) => {
  const {
    storeSettings,
    selectedCurrency,
    currencies,
    products,
    accounts,
    invoices,
    vouchers,
    warehouseAlerts,
    securitySettings,
    branches,
    activeBranchId,
    activeCompany,
  } = useApp();

  const navigate = useSystemNavigation({
    onBeforeNavigate,
    onSwitchInternalSection,
  });

  const snapshot: LiveSystemSnapshot = useMemo(() => {
    const sar = currencies.find((c) => c.code === 'SAR')?.rateAgainstBase ?? 140;
    const usd = currencies.find((c) => c.code === 'USD')?.rateAgainstBase ?? 530;
    return {
      storeName: storeSettings.storeName || 'تاجر سوفت',
      activeCurrency: selectedCurrency,
      sarRate: sar,
      usdRate: usd,
      productsCount: products.length,
      accountsCount: accounts.length,
      invoicesCount: invoices.length,
      vouchersCount: vouchers.length,
      warehouseAlertsCount: warehouseAlerts.length,
      pinEnabled: Boolean(securitySettings.pinEnabled),
    };
  }, [
    accounts.length,
    currencies,
    invoices.length,
    products.length,
    securitySettings.pinEnabled,
    selectedCurrency,
    storeSettings.storeName,
    vouchers.length,
    warehouseAlerts,
  ]);

  const buildWelcomeMessage = (): SupportMessage => ({
    id: 'welcome-msg',
    sender: 'assistant',
    timestamp: formatTime(),
    reply: {
      title: `مرحباً بك في فريق دعم ومساعد «${snapshot.storeName}»`,
      intro:
        'أنا هنا لمساعدتك خطوة بخطوة في أي ميزة داخل النظام (المبيعات، تصدير PNG/PDF، المخازن وحذف التنبيهات، العملات الثلاث، السندات، والأمان). اختر سؤالاً سريعاً أو اكتب استفسارك، وستظهر لك أزرار انتقال مباشرة في نهاية كل شرح:',
      steps: [
        'تعمل لوحة البداية فارغة تماماً لتضيف بياناتك الحقيقية بحرية كاملة (إضافة / تعديل / حذف).',
        'الريال اليمني (YER) هو العملة الأساسية مع دعم الريال السعودي (SAR) والدولار الأمريكي (USD).',
        'اضغط على أي زر أزرق أو أخضر أسفل أي رد للانتقال فوراً إلى الشاشة المطلوبة.',
      ],
      actions: [
        { target: 'sales_new', label: 'فاتورة مبيعات سريعة', primary: true },
        { target: 'new_product', label: 'إضافة صنف جديد' },
        { target: 'warehouse_alerts', label: 'تنبيهات المخزون' },
        { target: 'currencies', label: 'العملات والصرف' },
        { target: 'open_guide', label: 'تعليمات النظام الكاملة' },
      ],
      followUps: [
        'كيف أصدر الفاتورة كصورة PNG أو PDF أو أشاركها واتساب؟',
        'كيف أحذف أو أعيد فحص تنبيهات المخزون؟',
      ],
    },
  });

  const [messages, setMessages] = useState<SupportMessage[]>(() => [
    buildWelcomeMessage(),
  ]);
  const [inputText, setInputText] = useState('');
  const [copiedDiagnostic, setCopiedDiagnostic] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const threadEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, isAiLoading]);

  const handleSendQuery = async (rawText?: string) => {
    const query = (rawText ?? inputText).trim();
    if (!query || isAiLoading) return;

    const userMsg: SupportMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: query,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!rawText) {
      setInputText('');
    }
    setIsAiLoading(true);

    try {
      const activeBranchObj = branches.find((b) => b.id === activeBranchId);
      const systemContext = `
اسم المتجر: ${activeCompany?.name || storeSettings.storeName || 'تاجر سوفت'}
العملة النشطة: ${selectedCurrency} (سعر صرف السعودي: ${snapshot.sarRate} ريال يمني، سعر صرف الدولار: ${snapshot.usdRate} ريال يمني)
إحصائيات المتجر: ${snapshot.productsCount} أصناف | ${snapshot.invoicesCount} فواتير | ${snapshot.accountsCount} حسابات عملاء وموردين | ${snapshot.vouchersCount} سندات مالية
الفرع النشط: ${activeBranchObj ? `${activeBranchObj.code} - ${activeBranchObj.name}` : '01 - المركز الرئيسي'}
السنة المالية: ${storeSettings.activeFiscalYear || '2026'}
`.trim();

      const chatPayload = {
        message: query,
        systemContext,
        preferredDialect: storeSettings.aiAssistantPreferredDialect || 'auto',
      };

      let resp = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(chatPayload),
      }).catch(() => null);

      if (!resp || !resp.ok) {
        const fallbackResp = await fetch('/api/ai/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(chatPayload),
        }).catch(() => null);
        if (fallbackResp && fallbackResp.ok) {
          resp = fallbackResp;
        }
      }

      let data: any = null;
      if (resp) {
        const ct = resp.headers.get('content-type') || '';
        if (ct.includes('application/json')) {
          try {
            data = await resp.json();
          } catch {
            data = null;
          }
        } else {
          const text = await resp.text();
          try {
            data = JSON.parse(text);
          } catch {
            data = null;
          }
        }
      }

      if (resp && resp.ok && data && data.ok && data.reply) {
        const botMsg: SupportMessage = {
          id: `bot-${Date.now() + 1}`,
          sender: 'assistant',
          reply: {
            title: `مساعد تاجر سوفت الذكي (${data.model || 'Gemini'})`,
            intro: data.reply,
            steps: [],
            actions: Array.isArray(data.suggestedActions) && data.suggestedActions.length > 0
              ? data.suggestedActions
              : [
                  { target: 'sales_new', label: 'شاشة المبيعات', primary: true },
                  { target: 'warehouse', label: 'المخازن والأصناف' },
                  { target: 'currencies', label: 'العملات والصرف' },
                ],
            followUps: ['كيف أصدر فاتورة مبيعات؟', 'كيف أربط جهاز على الشبكة؟'],
          },
          timestamp: formatTime(),
        };
        setMessages((prev) => [...prev, botMsg]);
      } else {
        const errMsg = data?.error || 'تعذر الاتصال بـ Gemini API';
        console.warn('[SupportTeamPanel] Falling back to local guide due to:', errMsg);
        const assistantReply = generateSupportAssistantReply(query, snapshot);
        assistantReply.note = `⚠️ تنبيه: تم تفعيل الدليل الإرشادي الاحتياطي بسبب (${errMsg}).`;
        const botMsg: SupportMessage = {
          id: `bot-${Date.now() + 1}`,
          sender: 'assistant',
          reply: assistantReply,
          timestamp: formatTime(),
        };
        setMessages((prev) => [...prev, botMsg]);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      console.warn('[SupportTeamPanel] Network error, activating fallback:', errMsg);
      const assistantReply = generateSupportAssistantReply(query, snapshot);
      assistantReply.note = `⚠️ انقطاع شبكة: ${errMsg}. تم تفعيل الدليل الإرشادي الاحتياطي.`;
      const botMsg: SupportMessage = {
        id: `bot-${Date.now() + 1}`,
        sender: 'assistant',
        reply: assistantReply,
        timestamp: formatTime(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleClearChat = () => {
    setMessages([buildWelcomeMessage()]);
  };

  const handleCopyDiagnosticCard = async () => {
    const summary = [
      `بطاقة دعم تاجر سوفت - ${snapshot.storeName}`,
      `العملة النشطة: ${snapshot.activeCurrency} | السعودي: ${snapshot.sarRate} | الدولار: ${snapshot.usdRate}`,
      `الأصناف: ${snapshot.productsCount} | الحسابات: ${snapshot.accountsCount} | الفواتير: ${snapshot.invoicesCount} | السندات: ${snapshot.vouchersCount}`,
      `تنبيهات المخزون النشطة: ${snapshot.warehouseAlertsCount} | قفل PIN: ${snapshot.pinEnabled ? 'مفعل' : 'غير مفعل'}`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(summary);
      setCopiedDiagnostic(true);
      setTimeout(() => setCopiedDiagnostic(false), 2500);
    } catch {
      setCopiedDiagnostic(false);
    }
  };

  const whatsappText = encodeURIComponent(
    `مرحباً فريق دعم تاجر سوفت، أحتاج مساعدة بخصوص متجر "${snapshot.storeName}" (العملة النشطة: ${snapshot.activeCurrency}، عدد الأصناف: ${snapshot.productsCount}).`
  );
  const whatsappUrl = `https://wa.me/?text=${whatsappText}`;

  return (
    <div className="flex flex-col space-y-4">
      {/* Support Team Header Card */}
      <div
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-l from-teal-50/70 via-white to-emerald-50/60 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/30 ${
          compactHeader ? 'p-3.5' : 'p-4 sm:p-5'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <Headphones className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  فريق الدعم والمساعد الذكي
                </h2>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  متاح دائماً (يعمل أوفلاين)
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                اسأل عن أي عملية في النظام واحصل على شرح فوري مع أزرار انتقال مباشر للشاشة المطلوبة.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              <span>تواصل واتساب</span>
            </a>

            <button
              type="button"
              onClick={handleCopyDiagnosticCard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-slate-700 dark:text-slate-200 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {copiedDiagnostic ? (
                <Check className="w-4 h-4 text-emerald-500" />
              ) : (
                <Copy className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              )}
              <span>{copiedDiagnostic ? 'تم نسخ ملخص المتجر' : 'نسخ بيانات الدعم'}</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('open_guide')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 dark:hover:bg-indigo-950/70 text-indigo-700 dark:text-indigo-300 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <BookOpen className="w-4 h-4" />
              <span>تعليمات النظام</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick FAQ Chips */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300">
            <HelpCircle className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>أسئلة شائعة سريعة (اضغط للعرض والانتقال):</span>
          </div>
          {messages.length > 1 && (
            <button
              type="button"
              onClick={handleClearChat}
              className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>محادثة جديدة</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar sm:flex-wrap">
          {SUPPORT_FAQ_CHIPS.map((faq) => (
            <button
              key={faq}
              type="button"
              onClick={() => handleSendQuery(faq)}
              className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-teal-50 dark:hover:bg-teal-950/50 border border-slate-200 dark:border-slate-700 hover:border-teal-400 text-slate-700 dark:text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {faq}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Conversation Area */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 flex flex-col overflow-hidden">
        <div className="p-3.5 sm:p-4 space-y-4 max-h-[54vh] min-h-[300px] overflow-y-auto">
          {messages.map((msg) => {
            if (msg.sender === 'user') {
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[88%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-teal-600 text-white px-4 py-2.5 shadow-xs space-y-1">
                    <p className="text-xs sm:text-sm font-bold leading-relaxed">
                      {msg.text}
                    </p>
                    <div className="text-[10px] text-teal-100/90 text-left font-mono tabular-nums">
                      {msg.timestamp}
                    </div>
                  </div>
                </div>
              );
            }

            const reply = msg.reply;
            if (!reply) return null;

            return (
              <div key={msg.id} className="flex justify-end">
                <div className="w-full sm:max-w-[92%] rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
                  {/* Reply Title */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                        <Bot className="w-4 h-4" />
                      </div>
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white leading-snug">
                        {reply.title}
                      </h3>
                    </div>
                    <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                      {msg.timestamp}
                    </span>
                  </div>

                  {/* Intro */}
                  <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    {reply.intro}
                  </p>

                  {/* Numbered Steps */}
                  {reply.steps.length > 0 && (
                    <ol className="space-y-1.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-3 border border-slate-100 dark:border-slate-800">
                      {reply.steps.map((step, idx) => (
                        <li
                          key={idx}
                          className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
                        >
                          <span className="w-5 h-5 rounded-md bg-teal-600/15 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 font-mono text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <span>{step}</span>
                        </li>
                      ))}
                    </ol>
                  )}

                  {/* Optional Note */}
                  {reply.note && (
                    <div className="text-[11px] font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 rounded-xl px-3 py-2 leading-relaxed">
                      {reply.note}
                    </div>
                  )}

                  {/* Crucial: Direct Navigation Action Buttons at the end of EVERY reply */}
                  {reply.actions.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 space-y-2">
                      <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                        <span>انتقل مباشرة إلى الشاشة المرتبطة:</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {reply.actions.map((action, aIdx) => (
                          <button
                            key={`${action.target}-${aIdx}`}
                            type="button"
                            onClick={() => navigate(action.target)}
                            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                              action.primary
                                ? 'bg-teal-600 hover:bg-teal-700 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/50 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-teal-500'
                            }`}
                          >
                            <span>{action.label}</span>
                            <ArrowUpLeft className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Follow-up suggestions */}
                  {reply.followUps.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[10px] font-bold text-slate-400">
                        أسئلة ذات صلة:
                      </span>
                      {reply.followUps.map((fq) => (
                        <button
                          key={fq}
                          type="button"
                          onClick={() => handleSendQuery(fq)}
                          className="text-[11px] font-semibold text-teal-700 dark:text-teal-300 hover:underline cursor-pointer px-1.5 py-0.5"
                        >
                          {fq}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
          {isAiLoading && (
            <div className="flex justify-end">
              <div className="rounded-2xl rounded-tl-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                <Loader2 className="w-4 h-4 animate-spin text-teal-600 dark:text-teal-400" />
                <span>جارٍ الاتصال بـ Gemini وصياغة الرد الذكي المخصص...</span>
              </div>
            </div>
          )}
          <div ref={threadEndRef} />
        </div>

        {/* Composer Bar (div instead of form so it safely mounts inside modals) */}
        <div className="p-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSendQuery();
              }
            }}
            placeholder="اكتب سؤالك هنا (مثلاً: الوو، أو كيف أصدر فاتورة مبيعات بالآجل؟)..."
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
          />
          <button
            type="button"
            onClick={() => void handleSendQuery()}
            disabled={!inputText.trim() || isAiLoading}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {isAiLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4 -scale-x-100" />
            )}
            <span className="hidden sm:inline">إرسال</span>
          </button>
        </div>
      </div>
    </div>
  );
};
