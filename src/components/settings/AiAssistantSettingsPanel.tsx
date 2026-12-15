import React, { useState } from 'react';
import {
  Sparkles,
  Bot,
  MessageSquare,
  Languages,
  Check,
  Trash2,
  Download,
  ShieldCheck,
  Activity,
  Zap,
  Cpu,
  HelpCircle,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface AiAssistantSettingsPanelProps {
  onNotify?: (msg: string) => void;
}

export const AiAssistantSettingsPanel: React.FC<AiAssistantSettingsPanelProps> = ({ onNotify }) => {
  const {
    storeSettings,
    updateStoreSettings,
    setIsAiAssistantOpen,
    aiChatHistory,
    clearAiChatHistory,
    exportAiChatHistory,
  } = useApp();

  const isEnabled = storeSettings.aiAssistantEnabled !== false;
  const currentDialect = storeSettings.aiAssistantPreferredDialect || 'auto';
  const includeStoreContext = storeSettings.aiAssistantIncludeStoreContext !== false;

  const dialects = [
    { key: 'auto', title: 'تلقائي (حسب لغة ولهجة رسالتك)', desc: 'يفهم لغة ولهجة رسالتك تلقائياً ويرد بنفس الأسلوب تماماً', badge: 'الموصى به' },
    { key: 'fusha', title: 'اللغة العربية الفصحى', desc: 'لغة عربية سليمة وواضحة تناسب المراسلات الرسمية والتقارير', badge: 'رسمي' },
    { key: 'yemeni', title: 'اللهجة اليمنية (صنعاني، عدني، تعزي، حضرمي)', desc: 'أسلوب مألوف وودود باللهجات اليمنية الأصيلة للتجار', badge: 'أصيلة' },
    { key: 'gulf', title: 'اللهجة الخليجية (سعودي، إماراتي، كويتي)', desc: 'ردود مهذبة باللهجة الخليجية الدارجة للأعمال', badge: 'خليجي' },
    { key: 'egyptian', title: 'اللهجة المصرية', desc: 'أسلوب لطيف ومبسط وواضح في الشرح والمساعدة', badge: 'مصري' },
    { key: 'levantine', title: 'اللهجة الشامية', desc: 'ردود شامية مهذبة وواضحة في توضيح الخطوات', badge: 'شامي' },
    { key: 'english', title: 'English (الإنجليزية العالمية)', desc: 'Professional, fluent English responses for international trade', badge: 'Global' },
  ];

  const handleToggleEnabled = () => {
    const nextVal = !isEnabled;
    updateStoreSettings({ aiAssistantEnabled: nextVal });
    onNotify?.(nextVal ? 'تم تفعيل مساعد الذكاء الاصطناعي بنجاح.' : 'تم إيقاف مساعد الذكاء الاصطناعي مؤقتاً.');
  };

  const handleToggleStoreContext = () => {
    const nextVal = !includeStoreContext;
    updateStoreSettings({ aiAssistantIncludeStoreContext: nextVal });
    onNotify?.(nextVal ? 'تم تفعيل تحليل سياق المتجر في إجابات المساعد.' : 'تم إلغاء تفعيل تحليل سياق المتجر.');
  };

  const handleSelectDialect = (key: string) => {
    updateStoreSettings({ aiAssistantPreferredDialect: key as any });
    onNotify?.(`تم ضبط أسلوب الرد على: ${dialects.find((d) => d.key === key)?.title}`);
  };

  return (
    <div className="space-y-6 text-right">
      {/* 1. Header Banner with Circular Gradient Avatar */}
      <div className="p-5 sm:p-6 rounded-3xl border-2 border-purple-200 dark:border-purple-800 bg-gradient-to-r from-purple-50/80 via-indigo-50/50 to-blue-50/60 dark:from-purple-950/30 dark:via-indigo-950/20 dark:to-blue-950/20 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 via-indigo-600 to-blue-500 flex items-center justify-center text-white shadow-lg shadow-purple-500/25 ring-4 ring-purple-200 dark:ring-purple-900/40 shrink-0">
            <Sparkles className="w-7 h-7 animate-pulse" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-black text-slate-900 dark:text-white">
                الذكاء الاصطناعي ومساعد للتطبيق
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                Gemini 2.5 Flash
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              مساعدك التجاري والمحاسبي الذكي لنظام «تاجر سوفت». يرد بسلاسة على أي رسالة بأي لغة أو لهجة في العالم، ويساعدك في المبيعات، الفواتير، المخزون، والعملات الثلاث.
            </p>
          </div>
        </div>

        {/* Quick Launch Button */}
        <button
          type="button"
          onClick={() => setIsAiAssistantOpen(true)}
          className="px-5 py-3 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white text-xs font-black flex items-center gap-2 shadow-lg shadow-purple-500/20 hover:shadow-purple-500/35 transition-all cursor-pointer active:scale-95"
        >
          <Bot className="w-4 h-4" />
          <span>فتح شاشة المساعد الآن</span>
        </button>
      </div>

      {/* 2. Main Switches (Enable / Store Context) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Toggle Assistant */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shadow-xs">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              <span>تفعيل مساعد الذكاء الاصطناعي في النظام</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              إتاحة الوصول إلى المساعد عبر الزر السريع، شريط الأدوات، والإعدادات.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleEnabled}
            className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
              isEnabled ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                isEnabled ? '-translate-x-6' : '-translate-x-0.5'
              }`}
            />
          </button>
        </div>

        {/* Toggle Store Context */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between gap-3 shadow-xs">
          <div className="space-y-0.5">
            <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>تضمين سياق المتجر والبيانات الحية</span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              تزويد المساعد بملخص آمن (عدد الفواتير، أسعار الصرف، المخزون) لإجابات دقيقة.
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleStoreContext}
            className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
              includeStoreContext ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`block w-5 h-5 rounded-full bg-white shadow-sm transform transition-transform ${
                includeStoreContext ? '-translate-x-6' : '-translate-x-0.5'
              }`}
            />
          </button>
        </div>
      </div>

      {/* 3. Dialect / Language Preference Section */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <Languages className="w-5 h-5 text-purple-600 dark:text-purple-400" />
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                أسلوب ولغة/لهجة الرد الافتراضية
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                المساعد يفهم جميع لغات ولهجات العالم. اختر اللهجة المفضلة لردوده:
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {dialects.map((item) => {
            const isSelected = currentDialect === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => handleSelectDialect(item.key)}
                className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-start justify-between gap-3 ${
                  isSelected
                    ? 'border-purple-500 bg-purple-50/60 dark:bg-purple-950/30 ring-2 ring-purple-500/20'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                }`}
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                    {item.desc}
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                    isSelected
                      ? 'border-purple-600 bg-purple-600 text-white'
                      : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
                  }`}
                >
                  {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Chat History Management Card */}
      <div className="p-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-4 shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <div>
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                إدارة سجل المحادثات والذاكرة
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                المحادثات مخزنة محلياً على جهازك بأمان لضمان الخصوصية والسرعة.
              </p>
            </div>
          </div>
          <span className="text-xs font-bold font-mono px-2.5 py-1 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 tabular-nums">
            {aiChatHistory.length} رسالة محفوظة
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-600 dark:text-slate-400">
            يمكنك مسح السجل لبدء محادثات جديدة، أو تصدير المحادثات للرجوع إليها كملف نصي.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportAiChatHistory}
              disabled={aiChatHistory.length === 0}
              className="px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>تصدير السجل (TXT)</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (aiChatHistory.length > 0 && window.confirm('هل أنت متأكد من مسح سجل المحادثات بالكامل؟')) {
                  clearAiChatHistory();
                  onNotify?.('تم مسح سجل المحادثات بنجاح.');
                }
              }}
              disabled={aiChatHistory.length === 0}
              className="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>مسح السجل بالكامل</span>
            </button>
          </div>
        </div>
      </div>

      {/* 5. Model Specs & Capabilities Info Card */}
      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <Cpu className="w-4 h-4" />
          </div>
          <div>
            <div className="font-bold text-slate-900 dark:text-white">
              Google Gemini 2.5 Flash Engine
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              معالجة سحابية فائقة السرعة وآمنة عبر الخادم · دعم كامل للعملات الثلاث وسندات الأونكس
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-[11px]">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>المساعد جاهز ونشط</span>
        </div>
      </div>
    </div>
  );
};
