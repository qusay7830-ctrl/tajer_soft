import React from 'react';
import { CheckCircle2, AlertTriangle, Lightbulb, HelpCircle } from 'lucide-react';

interface FormattedAiMessageContentProps {
  content: string;
  isUser?: boolean;
  hideFollowUpSection?: boolean;
}

/**
 * Parses inline text formatting:
 * - Bold: **text** or __text__ -> <strong>
 * - Inline code: `code` -> <code>
 * - Emphasized: *text* or _text_ -> <em>
 * Strips all raw markdown markers like **, ``, etc.
 */
function renderInlineFormatting(text: string, isUser = false): React.ReactNode[] {
  // Regex to match **bold**, `code`, or *italic*
  const pattern = /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*]+\*|_[^_]+_)/g;
  const parts = text.split(pattern);

  return parts.map((part, index) => {
    if (!part) return null;

    // Bold **text** or __text__
    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      const inner = part.slice(2, -2);
      return (
        <strong
          key={index}
          className={`font-black ${
            isUser
              ? 'text-white underline decoration-white/30'
              : 'text-slate-900 dark:text-white bg-purple-500/10 dark:bg-purple-400/15 px-1 py-0.5 rounded text-[12px] sm:text-[13px]'
          }`}
        >
          {inner}
        </strong>
      );
    }

    // Inline code `code`
    if (part.startsWith('`') && part.endsWith('`')) {
      const inner = part.slice(1, -1);
      return (
        <code
          key={index}
          className={`font-mono text-[11px] px-1.5 py-0.5 rounded border mx-0.5 ${
            isUser
              ? 'bg-white/20 border-white/30 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-purple-700 dark:text-purple-300 border-slate-200 dark:border-slate-700'
          }`}
        >
          {inner}
        </code>
      );
    }

    // Italic *text* or _text_
    if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
      const inner = part.slice(1, -1);
      return (
        <em key={index} className="italic opacity-90">
          {inner}
        </em>
      );
    }

    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

export const FormattedAiMessageContent: React.FC<FormattedAiMessageContentProps> = ({
  content,
  isUser = false,
  hideFollowUpSection = false,
}) => {
  if (!content) return null;

  // Split into lines for block-level parsing
  const rawLines = content.split('\n');
  const elements: React.ReactNode[] = [];

  let i = 0;
  let elementKey = 0;
  let skippingFollowUps = false;

  while (i < rawLines.length) {
    const line = rawLines[i];
    const trimmed = line.trim();

    // Check if we reached the follow-up section and should hide it from static text
    if (/أسئلة متابعة|متابعة مقترحة/i.test(trimmed)) {
      if (hideFollowUpSection) {
        skippingFollowUps = true;
        i++;
        continue;
      }
    }

    if (skippingFollowUps) {
      // Keep skipping until the end of follow-up section or a new heading
      if (trimmed.startsWith('#') && !/أسئلة متابعة/i.test(trimmed)) {
        skippingFollowUps = false;
      } else {
        i++;
        continue;
      }
    }

    // 1. Skip completely empty lines
    if (!trimmed) {
      i++;
      continue;
    }

    // 2. Horizontal Rule (--- or *** or ___)
    if (/^([-*_]){3,}$/.test(trimmed)) {
      elements.push(
        <hr
          key={`hr-${elementKey++}`}
          className={`my-3 ${isUser ? 'border-white/20' : 'border-slate-200 dark:border-slate-800'}`}
        />
      );
      i++;
      continue;
    }

    // 3. Headings (###, ##, #)
    const h3Match = trimmed.match(/^###\s+(.*)/);
    if (h3Match) {
      const headingText = h3Match[1].replace(/^\*\*|\*\*$/g, '');
      elements.push(
        <div key={`h3-${elementKey++}`} className="pt-2 pb-1">
          <div
            className={`font-black text-xs sm:text-sm flex items-center gap-1.5 pr-2.5 border-r-3 border-purple-500 ${
              isUser ? 'text-white' : 'text-slate-900 dark:text-white'
            }`}
          >
            {renderInlineFormatting(headingText, isUser)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    const h2Match = trimmed.match(/^##\s+(.*)/);
    if (h2Match) {
      const headingText = h2Match[1].replace(/^\*\*|\*\*$/g, '');
      elements.push(
        <div key={`h2-${elementKey++}`} className="pt-2.5 pb-1">
          <div
            className={`font-black text-sm sm:text-base pr-2.5 border-r-3 border-indigo-500 ${
              isUser ? 'text-white' : 'text-purple-700 dark:text-purple-300'
            }`}
          >
            {renderInlineFormatting(headingText, isUser)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    const h1Match = trimmed.match(/^#\s+(.*)/);
    if (h1Match) {
      const headingText = h1Match[1].replace(/^\*\*|\*\*$/g, '');
      elements.push(
        <div key={`h1-${elementKey++}`} className="pt-3 pb-1.5">
          <h2
            className={`font-black text-sm sm:text-base border-b pb-1 ${
              isUser
                ? 'border-white/20 text-white'
                : 'border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white'
            }`}
          >
            {renderInlineFormatting(headingText, isUser)}
          </h2>
        </div>
      );
      i++;
      continue;
    }

    // 4. Markdown Tables (lines starting and ending with |)
    if (trimmed.startsWith('|') && trimmed.endsWith('|')) {
      const tableLines: string[] = [];
      while (i < rawLines.length && rawLines[i].trim().startsWith('|') && rawLines[i].trim().endsWith('|')) {
        tableLines.push(rawLines[i].trim());
        i++;
      }

      if (tableLines.length >= 2) {
        const headerRow = tableLines[0]
          .slice(1, -1)
          .split('|')
          .map((c) => c.trim().replace(/^\*\*|\*\*$/g, ''));
        // Row 1 is usually separator (|---|---|), subsequent rows are data
        const dataRows = tableLines.slice(1).filter((r) => !/^\|[\s\-:|]+\|$/.test(r));

        elements.push(
          <div
            key={`table-${elementKey++}`}
            className="my-3 overflow-x-auto rounded-2xl border border-purple-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900"
          >
            <table className="w-full text-right text-[11px] sm:text-xs border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-purple-50 via-indigo-50/50 to-blue-50/50 dark:from-purple-950/60 dark:via-indigo-950/40 dark:to-blue-950/30 border-b border-purple-200 dark:border-slate-800">
                  {headerRow.map((h, hIdx) => (
                    <th
                      key={hIdx}
                      className="p-2.5 font-black text-purple-900 dark:text-purple-200 whitespace-nowrap"
                    >
                      {renderInlineFormatting(h, isUser)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {dataRows.map((dRow, rIdx) => {
                  const cells = dRow
                    .slice(1, -1)
                    .split('|')
                    .map((c) => c.trim());
                  return (
                    <tr
                      key={rIdx}
                      className="even:bg-slate-50/70 dark:even:bg-slate-800/30 hover:bg-purple-50/40 dark:hover:bg-purple-950/20 transition-colors"
                    >
                      {cells.map((cell, cIdx) => (
                        <td key={cIdx} className="p-2.5 text-slate-700 dark:text-slate-200 font-medium">
                          {renderInlineFormatting(cell, isUser)}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
        continue;
      }
    }

    // 5. Special Accounting Cards (Confirmed Data, Accounting Warning, Commercial Suggestions)
    const isConfirmedCard =
      trimmed.startsWith('✅') ||
      trimmed.includes('البيانات المؤكدة') ||
      trimmed.includes('المعلومات المؤكدة');
    const isAccountingWarning =
      trimmed.startsWith('⚠️') ||
      trimmed.includes('تأكيد محاسبي') ||
      trimmed.includes('تنبيه محاسبي');
    const isCommercialSuggestion =
      trimmed.startsWith('💡') ||
      trimmed.includes('التوصيات والاقتراحات') ||
      trimmed.includes('مقترحات تجارية');

    if (!isUser && isConfirmedCard) {
      elements.push(
        <div
          key={`confirmed-${elementKey++}`}
          className="my-2.5 p-3 rounded-2xl bg-gradient-to-r from-emerald-50/90 to-teal-50/60 dark:from-emerald-950/40 dark:to-teal-950/30 border border-emerald-200 dark:border-emerald-800/70 shadow-xs"
        >
          <div className="flex items-center gap-1.5 font-black text-xs text-emerald-800 dark:text-emerald-300 pb-1">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>بيانات مؤكدة ومستخرجة</span>
          </div>
          <div className="text-slate-800 dark:text-slate-200 text-xs sm:text-[12.5px] leading-relaxed">
            {renderInlineFormatting(trimmed.replace(/^[✅\s*]+/, ''), isUser)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    if (!isUser && isAccountingWarning) {
      elements.push(
        <div
          key={`warning-${elementKey++}`}
          className="my-2.5 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 shadow-xs space-y-1"
        >
          <div className="flex items-center gap-1.5 font-black text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>تأكيد محاسبي مطلوب قبل الترحيل</span>
          </div>
          <p className="text-[11.5px] sm:text-xs leading-relaxed text-amber-900/90 dark:text-amber-100 font-medium">
            {renderInlineFormatting(trimmed.replace(/^[⚠️\s*]+/, ''), isUser)}
          </p>
        </div>
      );
      i++;
      continue;
    }

    if (!isUser && isCommercialSuggestion) {
      elements.push(
        <div
          key={`suggestion-${elementKey++}`}
          className="my-2.5 p-3 rounded-2xl bg-gradient-to-r from-purple-50/90 via-indigo-50/50 to-blue-50/50 dark:from-purple-950/40 dark:via-indigo-950/30 dark:to-blue-950/20 border border-purple-200 dark:border-purple-800/60 shadow-xs"
        >
          <div className="flex items-center gap-1.5 font-black text-xs text-purple-800 dark:text-purple-300 pb-1">
            <Lightbulb className="w-4 h-4 text-purple-600 dark:text-purple-400 shrink-0" />
            <span>توصيات واقتراحات تجارية</span>
          </div>
          <div className="text-slate-800 dark:text-slate-200 text-xs sm:text-[12.5px] leading-relaxed">
            {renderInlineFormatting(trimmed.replace(/^[💡\s*]+/, ''), isUser)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    // 6. Numbered List or Steps (e.g., "1. " or "الخطوة 1: ")
    const orderedMatch = trimmed.match(/^(\d+)[\.\)]\s+(.*)/);
    if (orderedMatch) {
      elements.push(
        <div key={`ol-${elementKey++}`} className="flex items-start gap-2.5 my-1.5 pr-0.5">
          <span
            className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-black ${
              isUser
                ? 'bg-white/20 text-white'
                : 'bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300 ring-1 ring-purple-200 dark:ring-purple-800/50'
            }`}
          >
            {orderedMatch[1]}
          </span>
          <div className="flex-1 leading-relaxed text-xs sm:text-[13px]">
            {renderInlineFormatting(orderedMatch[2], isUser)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    // 7. Unordered List (e.g., "- " or "* " or "• ")
    const unorderedMatch = trimmed.match(/^[-*•]\s+(.*)/);
    if (unorderedMatch) {
      elements.push(
        <div key={`ul-${elementKey++}`} className="flex items-start gap-2 my-1 pr-1">
          <span
            className={`w-1.5 h-1.5 rounded-full shrink-0 mt-2 ${
              isUser ? 'bg-white' : 'bg-purple-500 dark:bg-purple-400'
            }`}
          />
          <div className="flex-1 leading-relaxed text-xs sm:text-[13px]">
            {renderInlineFormatting(unorderedMatch[1], isUser)}
          </div>
        </div>
      );
      i++;
      continue;
    }

    // 8. Callout / Quote Block (> text)
    const quoteMatch = trimmed.match(/^>\s*(.*)/);
    if (quoteMatch) {
      elements.push(
        <div
          key={`quote-${elementKey++}`}
          className={`my-2 p-2.5 rounded-xl border leading-relaxed text-xs sm:text-[12.5px] ${
            isUser
              ? 'bg-white/10 border-white/20 text-white'
              : 'bg-slate-100/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-100 shadow-xs'
          }`}
        >
          {renderInlineFormatting(quoteMatch[1], isUser)}
        </div>
      );
      i++;
      continue;
    }

    // 9. Regular text paragraph
    elements.push(
      <p key={`p-${elementKey++}`} className="leading-relaxed text-xs sm:text-[13px]">
        {renderInlineFormatting(trimmed, isUser)}
      </p>
    );
    i++;
  }

  return <div className="space-y-1.5 break-words font-sans">{elements}</div>;
};
