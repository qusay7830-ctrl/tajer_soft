import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Search,
  X,
  ArrowUpLeft,
  Headphones,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import { SYSTEM_GUIDE_CHAPTERS } from '../../utils/tajerGuideAndSupport';
import {
  InternalSettingsSection,
  useSystemNavigation,
} from '../../utils/useSystemNavigation';

interface SystemGuidePanelProps {
  onBeforeNavigate?: () => void;
  onSwitchInternalSection?: (sec: InternalSettingsSection) => void;
  compactHeader?: boolean;
}

export const SystemGuidePanel: React.FC<SystemGuidePanelProps> = ({
  onBeforeNavigate,
  onSwitchInternalSection,
  compactHeader = false,
}) => {
  const navigate = useSystemNavigation({
    onBeforeNavigate,
    onSwitchInternalSection,
  });

  const [selectedChapterId, setSelectedChapterId] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return SYSTEM_GUIDE_CHAPTERS.filter(
      (ch) => selectedChapterId === 'all' || ch.id === selectedChapterId
    )
      .map((chapter) => {
        if (!q) return chapter;

        const chapterMatches =
          chapter.title.toLowerCase().includes(q) ||
          chapter.subtitle.toLowerCase().includes(q);

        if (chapterMatches) return chapter;

        const matchingParagraphs = chapter.paragraphs.filter((para) => {
          const textBlob = [
            para.title,
            para.content,
            ...(para.steps || []),
            ...para.actions.map((a) => a.label),
          ]
            .join(' ')
            .toLowerCase();
          return textBlob.includes(q);
        });

        return {
          ...chapter,
          paragraphs: matchingParagraphs,
        };
      })
      .filter((ch) => ch.paragraphs.length > 0);
  }, [searchQuery, selectedChapterId]);

  const totalParagraphsCount = useMemo(
    () =>
      SYSTEM_GUIDE_CHAPTERS.reduce((sum, ch) => sum + ch.paragraphs.length, 0),
    []
  );

  return (
    <div className="space-y-4">
      {/* Top Manual Header */}
      <div
        className={`rounded-2xl border border-slate-200 dark:border-slate-800 bg-gradient-to-l from-indigo-50/70 via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 ${
          compactHeader ? 'p-3.5' : 'p-4 sm:p-5'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  تعليمات نظام تاجر سوفت الشاملة
                </h2>
                <span className="text-[11px] font-mono font-bold text-indigo-600 dark:text-indigo-400 tabular-nums">
                  {SYSTEM_GUIDE_CHAPTERS.length} فصول · {totalParagraphsCount} فقرة
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                مرجع مكتوب ومفصل لجميع أقسام النظام من الألف إلى الياء مع أزرار انتقال مباشر داخل كل فقرة.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('open_support')}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Headphones className="w-4 h-4" />
            <span>اسأل فريق الدعم الذكي</span>
          </button>
        </div>

        {/* Manual Search Bar */}
        <div className="relative mt-3.5">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث داخل التعليمات: فاتورة، PNG، تنبيهات المخزون، العملات، كشف حساب، رمز PIN..."
            className="w-full pr-10 pl-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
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
      </div>

      {/* Chapter Filter Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar">
        <button
          type="button"
          onClick={() => setSelectedChapterId('all')}
          className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            selectedChapterId === 'all'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          جميع الفصول ({SYSTEM_GUIDE_CHAPTERS.length})
        </button>

        {SYSTEM_GUIDE_CHAPTERS.map((ch) => (
          <button
            key={ch.id}
            type="button"
            onClick={() => setSelectedChapterId(ch.id)}
            className={`px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
              selectedChapterId === ch.id
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <span className="font-mono text-[11px] opacity-80 tabular-nums">
              {ch.code}
            </span>
            <span>{ch.title.split('،')[0]}</span>
          </button>
        ))}
      </div>

      {/* Chapters & Paragraph Cards */}
      {filteredChapters.length === 0 ? (
        <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3 bg-slate-50/60 dark:bg-slate-900/40">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-300">
            لا توجد فقرات تطابق عبارة البحث «{searchQuery}»
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedChapterId('all');
              }}
              className="px-4 py-2 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-bold cursor-pointer"
            >
              إظهار جميع الفصول
            </button>
            <button
              type="button"
              onClick={() => navigate('open_support')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white text-xs font-bold cursor-pointer"
            >
              <Headphones className="w-4 h-4" />
              <span>اسأل المساعد الذكي</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredChapters.map((chapter) => (
            <section
              key={chapter.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 overflow-hidden shadow-xs"
            >
              {/* Chapter Banner */}
              <div className="px-4 py-3.5 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex items-start gap-3">
                <span className="px-2.5 py-1 rounded-lg bg-indigo-600 text-white font-mono text-xs font-black tabular-nums shrink-0 mt-0.5">
                  {chapter.code}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-black text-slate-900 dark:text-white leading-snug">
                    {chapter.title}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {chapter.subtitle}
                  </p>
                </div>
              </div>

              {/* Paragraphs List */}
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {chapter.paragraphs.map((para) => (
                  <article key={para.id} className="p-4 sm:p-5 space-y-3">
                    <h4 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" />
                      <span>{para.title}</span>
                    </h4>

                    <p className="text-xs sm:text-[13px] text-slate-700 dark:text-slate-300 leading-relaxed">
                      {para.content}
                    </p>

                    {para.steps && para.steps.length > 0 && (
                      <ol className="space-y-1.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 border border-slate-100 dark:border-slate-800">
                        {para.steps.map((step, sIdx) => (
                          <li
                            key={sIdx}
                            className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-200 leading-relaxed"
                          >
                            <span className="w-5 h-5 rounded-md bg-indigo-600/15 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 font-mono text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                              {sIdx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}

                    {/* Direct Deep-Link Action Buttons inside EVERY paragraph */}
                    {para.actions.length > 0 && (
                      <div className="pt-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-400 ml-1">
                          <Compass className="w-3.5 h-3.5 text-indigo-500" />
                          <span>انتقال مباشر:</span>
                        </span>
                        {para.actions.map((action, aIdx) => (
                          <button
                            key={`${para.id}-${action.target}-${aIdx}`}
                            type="button"
                            onClick={() => navigate(action.target)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer whitespace-nowrap shrink-0 ${
                              action.primary
                                ? 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            <span>{action.label}</span>
                            <ArrowUpLeft className="w-3.5 h-3.5 shrink-0" />
                          </button>
                        ))}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
};
