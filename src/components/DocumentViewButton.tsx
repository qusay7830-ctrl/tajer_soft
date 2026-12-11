import React, { useMemo, useRef, useState } from 'react';
import {
  Eye,
  FileDown,
  Printer,
  Share2,
  X,
  BookOpen,
  CheckCircle2,
  Loader2,
  MessageCircle,
  ExternalLink,
  ChevronDown,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  PdfSharePayload,
  TriCurrencySummaryBlock,
  buildWhatsappShareHref,
  openOrSharePdfFile,
} from '../utils/pdfShare';
import { generatePdfBlobFromElement } from '../utils/invoiceExport';

export interface DocumentViewButtonProps {
  getPayload: () => PdfSharePayload | null;
  onBeforeOpen?: () => boolean;
  onOpenOfficialPreview?: () => void;
  officialPreviewLabel?: string;
  onToggleReadingMode?: () => void;
  isReadingMode?: boolean;
  onPrintDirect?: () => void;
  variant?: 'onyx' | 'modern' | 'compact';
  label?: string;
  className?: string;
  title?: string;
}

const ArabicPrintSheet: React.FC<{
  payload: PdfSharePayload;
  triTotals: TriCurrencySummaryBlock | null;
  logoUrl?: string;
}> = ({ payload, triTotals, logoUrl }) => {
  const dateText = payload.dateLabel || new Date().toISOString().split('T')[0];

  return (
    <div
      dir="rtl"
      className="bg-white text-slate-950 border-2 border-slate-900 rounded-xl p-5 sm:p-6 space-y-4 text-right"
      style={{ fontFamily: "'Cairo', 'Tahoma', 'Arial', sans-serif" }}
    >
      {/* Store & Document Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-900 pb-4">
        <div className="flex items-start gap-3">
          {logoUrl ? (
            <img
              src={logoUrl}
              alt={payload.storeName}
              className="w-12 h-12 rounded-lg object-cover border border-slate-300 shrink-0"
            />
          ) : null}
          <div>
            <div className="text-lg font-black text-teal-800">{payload.storeName || 'تاجر سوفت'}</div>
            {payload.storeAddress && (
              <div className="text-[11px] text-slate-600 mt-0.5">العنوان: {payload.storeAddress}</div>
            )}
            {payload.storePhone && (
              <div className="text-[11px] text-slate-600">هاتف: {payload.storePhone}</div>
            )}
            {payload.vatNumber && (
              <div className="text-[11px] text-slate-600 font-mono">الرقم الضريبي: {payload.vatNumber}</div>
            )}
          </div>
        </div>

        <div className="bg-slate-50 border border-slate-900 rounded-lg px-3.5 py-2.5 text-right min-w-[210px]">
          <div className="text-sm font-black text-slate-900">{payload.title}</div>
          {payload.subtitle && <div className="text-[11px] text-slate-600 mt-0.5">{payload.subtitle}</div>}
          {payload.warehouseName && (
            <div className="text-[11px] text-slate-700 mt-0.5">المخزن: {payload.warehouseName}</div>
          )}
          {payload.currencyLabel && (
            <div className="text-[11px] text-slate-700">العملة المعتمدة: {payload.currencyLabel}</div>
          )}
          <div className="text-[11px] text-slate-700 font-mono tabular-nums">التاريخ: {dateText}</div>
          {(payload.branchName || payload.fiscalYear) && (
            <div className="text-[11px] text-slate-700">
              {payload.branchName ? `الفرع: ${payload.branchName}` : ''}
              {payload.branchName && payload.fiscalYear ? ' · ' : ''}
              {payload.fiscalYear ? `السنة المالية: ${payload.fiscalYear}` : ''}
            </div>
          )}
          {payload.createdBy && (
            <div className="text-[11px] text-slate-700">المستخدم: {payload.createdBy}</div>
          )}
        </div>
      </div>

      {/* Data Table */}
      {payload.tableHeaders && payload.tableHeaders.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                {payload.tableHeaders.map((head, idx) => (
                  <th
                    key={idx}
                    className="border border-slate-500 bg-slate-900 text-white font-bold px-2.5 py-2 text-right whitespace-nowrap"
                  >
                    {head}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(payload.tableRows || []).length === 0 ? (
                <tr>
                  <td
                    colSpan={payload.tableHeaders.length}
                    className="border border-slate-400 px-3 py-6 text-center text-slate-500"
                  >
                    لا توجد بيانات مسجلة لعرضها في هذا المستند.
                  </td>
                </tr>
              ) : (
                (payload.tableRows || []).map((row, rIdx) => (
                  <tr key={rIdx} className={rIdx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className="border border-slate-400 px-2.5 py-1.5 text-slate-900 tabular-nums"
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tri-Currency Clear Arabic Breakdown (YER / SAR / USD) */}
      {triTotals && (
        <div className="border-2 border-teal-700 rounded-xl bg-teal-50/70 p-3 space-y-2">
          <div className="text-xs font-black text-teal-900">
            {triTotals.label || 'ملخص المبالغ بالعملات الثلاث (يمني · سعودي · دولار)'}
          </div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-white border border-teal-200 rounded-lg p-2">
              <div className="text-[10px] font-bold text-slate-500">الريال اليمني</div>
              <div className="text-sm font-black text-slate-950 font-mono tabular-nums mt-0.5">
                {triTotals.yer.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.ي
              </div>
            </div>
            <div className="bg-white border border-sky-200 rounded-lg p-2">
              <div className="text-[10px] font-bold text-slate-500">الريال السعودي</div>
              <div className="text-sm font-black text-sky-800 font-mono tabular-nums mt-0.5">
                {triTotals.sar.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س
              </div>
            </div>
            <div className="bg-white border border-amber-200 rounded-lg p-2">
              <div className="text-[10px] font-bold text-slate-500">الدولار الأمريكي</div>
              <div className="text-sm font-black text-amber-800 font-mono tabular-nums mt-0.5">
                {triTotals.usd.toLocaleString('en-US', { maximumFractionDigits: 2 })} $
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Summary Metrics */}
      {payload.summaryRows && payload.summaryRows.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {payload.summaryRows.map((row, idx) => (
            <div key={idx} className="bg-slate-50 border border-slate-300 rounded-lg px-3 py-2">
              <div className="text-[10px] font-bold text-slate-500">{row.label}</div>
              <div className="text-xs font-black text-slate-900 mt-0.5 tabular-nums">{row.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Signatures & Footer */}
      <div className="grid grid-cols-2 gap-6 pt-4 text-center text-[11px] text-slate-700">
        <div>
          <div className="h-7 border-b border-dashed border-slate-400 mx-6 mb-1.5" />
          <strong>توقيع المحاسب / المسؤول</strong>
        </div>
        <div>
          <div className="h-7 border-b border-dashed border-slate-400 mx-6 mb-1.5" />
          <strong>خاتم المحل / الفرع</strong>
        </div>
      </div>

      <div className="pt-2.5 border-t border-dashed border-slate-300 text-center text-[11px] font-bold text-slate-600">
        {payload.footerNote || 'نظام تاجر سوفت المحاسبي — معاينة ومستند طباعة عربي موثق'}
      </div>
    </div>
  );
};

export const DocumentViewButton: React.FC<DocumentViewButtonProps> = ({
  getPayload,
  onBeforeOpen,
  onOpenOfficialPreview,
  officialPreviewLabel = 'فتح المعاينة الرسمية / الحرارية',
  onToggleReadingMode,
  isReadingMode = false,
  onPrintDirect,
  variant = 'modern',
  label = 'عرض',
  className = '',
  title = 'عرض ومعاينة الطباعة وتصدير/فتح ملف PDF',
}) => {
  const { storeSettings, activeBranch, securitySettings, getCurrencyRateInYER } = useApp();

  const [menuOpen, setMenuOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [activePayload, setActivePayload] = useState<PdfSharePayload | null>(null);
  const [pdfActionLoading, setPdfActionLoading] = useState<'chooser' | 'open_viewer' | 'download' | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: 'ok' | 'warn';
    text: string;
  } | null>(null);

  const visibleSheetRef = useRef<HTMLDivElement>(null);
  const offscreenSheetRef = useRef<HTMLDivElement>(null);

  const enrichedPayload = useMemo<PdfSharePayload | null>(() => {
    if (!activePayload) return null;
    return {
      ...activePayload,
      storeName: activePayload.storeName || storeSettings.storeName || 'تاجر سوفت',
      storePhone: activePayload.storePhone || storeSettings.phone,
      storeAddress: activePayload.storeAddress || storeSettings.address,
      vatNumber: activePayload.vatNumber || storeSettings.vatNumber,
      branchName: activePayload.branchName || activeBranch.name,
      fiscalYear: activePayload.fiscalYear || storeSettings.activeFiscalYear,
      createdBy: activePayload.createdBy || securitySettings.activeUserName || 'مدير النظام',
    };
  }, [activePayload, storeSettings, activeBranch, securitySettings.activeUserName]);

  const computedTriTotals = useMemo<TriCurrencySummaryBlock | null>(() => {
    if (!enrichedPayload) return null;
    if (enrichedPayload.triCurrencyTotals) return enrichedPayload.triCurrencyTotals;
    if (typeof enrichedPayload.amountInYER === 'number' && !Number.isNaN(enrichedPayload.amountInYER)) {
      const yer = enrichedPayload.amountInYER;
      const sarRate = Math.max(0.01, getCurrencyRateInYER('SAR'));
      const usdRate = Math.max(0.01, getCurrencyRateInYER('USD'));
      return {
        yer,
        sar: Math.round((yer / sarRate) * 100) / 100,
        usd: Math.round((yer / usdRate) * 100) / 100,
        label: 'المعادل بالعملات الثلاث (يمني · سعودي · دولار)',
      };
    }
    return null;
  }, [enrichedPayload, getCurrencyRateInYER]);

  const preparePayload = (): PdfSharePayload | null => {
    if (onBeforeOpen && !onBeforeOpen()) return null;
    const data = getPayload();
    if (!data) return null;
    setActivePayload(data);
    return data;
  };

  const handleToggleMenu = () => {
    if (!menuOpen) {
      const ok = preparePayload();
      if (!ok) return;
      setStatusNotice(null);
      setMenuOpen(true);
    } else {
      setMenuOpen(false);
    }
  };

  const runPdfAction = async (
    mode: 'android_chooser' | 'open_viewer' | 'download',
    useVisibleSheet = false
  ) => {
    const current = enrichedPayload || preparePayload();
    if (!current) return;

    const loadingKey =
      mode === 'android_chooser' ? 'chooser' : mode === 'open_viewer' ? 'open_viewer' : 'download';
    setPdfActionLoading(loadingKey);
    setStatusNotice(null);

    // Wait one micro-frame so offscreen sheet mounts with latest payload
    await new Promise((r) => setTimeout(r, 80));

    const targetEl = useVisibleSheet ? visibleSheetRef.current : offscreenSheetRef.current || visibleSheetRef.current;
    if (!targetEl) {
      setPdfActionLoading(null);
      setStatusNotice({
        tone: 'warn',
        text: 'تعذر تجهيز ورقة PDF، استخدم معاينة الطباعة المباشرة.',
      });
      return;
    }

    const baseName = `${current.fileName || current.title || 'tajer-document'}-${
      current.dateLabel || new Date().toISOString().split('T')[0]
    }`;
    const generated = await generatePdfBlobFromElement(targetEl, baseName);

    if (!generated.ok || !generated.file) {
      setPdfActionLoading(null);
      setStatusNotice({ tone: 'warn', text: generated.message });
      return;
    }

    const summaryText = [
      `${current.title} — ${current.storeName}`,
      current.subtitle || '',
      computedTriTotals
        ? `يمني: ${computedTriTotals.yer.toLocaleString('en-US')} ر.ي | سعودي: ${computedTriTotals.sar.toLocaleString('en-US')} ر.س | دولار: ${computedTriTotals.usd.toLocaleString('en-US')} $`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const res = await openOrSharePdfFile(generated.file, current.title, summaryText, mode);
    setPdfActionLoading(null);
    setStatusNotice({
      tone: res.status === 'permission_denied' || res.status === 'cancelled' ? 'warn' : 'ok',
      text: res.message,
    });
    setTimeout(() => setStatusNotice(null), 6500);
  };

  const buttonClasses =
    variant === 'onyx'
      ? 'min-h-[34px] px-2.5 py-1 rounded border border-teal-400 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-teal-800 dark:text-teal-200 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs whitespace-nowrap shrink-0'
      : variant === 'compact'
      ? 'min-h-[36px] px-2.5 py-1.5 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 text-teal-800 dark:text-teal-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0'
      : 'min-h-[38px] px-3 sm:px-3.5 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-teal-50 dark:bg-teal-950/60 hover:bg-teal-100 dark:hover:bg-teal-900/70 text-teal-800 dark:text-teal-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs whitespace-nowrap shrink-0';

  const whatsappHref = enrichedPayload
    ? buildWhatsappShareHref({
        ...enrichedPayload,
        triCurrencyTotals: computedTriTotals || enrichedPayload.triCurrencyTotals,
      })
    : '#';

  return (
    <div className="relative inline-flex items-center print:hidden">
      <button
        type="button"
        onClick={handleToggleMenu}
        className={`${buttonClasses} ${className}`}
        title={title}
        aria-expanded={menuOpen}
        aria-haspopup="menu"
      >
        <Eye className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-teal-600 dark:text-teal-400 shrink-0" />
        <span>{label}</span>
        <ChevronDown className="w-3 h-3 opacity-75 shrink-0" />
      </button>

      {/* Mobile-friendly Popover / Bottom-Centered Action Sheet */}
      {menuOpen && enrichedPayload && (
        <>
          <div
            className="fixed inset-0 z-50 bg-slate-950/45 sm:bg-transparent"
            onClick={() => setMenuOpen(false)}
          />
          <div
            dir="rtl"
            role="menu"
            className="fixed inset-x-3 bottom-4 sm:bottom-auto sm:inset-x-auto sm:absolute sm:left-0 sm:top-full sm:mt-2 z-50 w-auto sm:w-80 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-2xl p-3 space-y-2 text-right animate-in fade-in"
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-7 h-7 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <Eye className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 dark:text-white truncate">
                    خيارات العرض و PDF
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate">
                    {enrichedPayload.title}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="إغلاق قائمة العرض"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {statusNotice && (
              <div
                className={`p-2 rounded-xl border text-[11px] font-bold flex items-start gap-1.5 leading-relaxed ${
                  statusNotice.tone === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                {statusNotice.tone === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                )}
                <span>{statusNotice.text}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                setPreviewOpen(true);
              }}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer transition-colors"
            >
              <span className="flex items-center gap-2">
                <Eye className="w-4 h-4 shrink-0" />
                <span>معاينة الطباعة (يمني · سعودي · دولار)</span>
              </span>
            </button>

            <button
              type="button"
              disabled={pdfActionLoading !== null}
              onClick={() => void runPdfAction('android_chooser', false)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200 text-xs font-extrabold flex items-center justify-between gap-2 cursor-pointer transition-colors disabled:opacity-60"
            >
              <span className="flex items-center gap-2">
                {pdfActionLoading === 'chooser' ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Share2 className="w-4 h-4 shrink-0 text-indigo-600 dark:text-indigo-400" />
                )}
                <span>فتح / مشاركة PDF (تطبيقات أندرويد · Drive)</span>
              </span>
            </button>

            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                disabled={pdfActionLoading !== null}
                onClick={() => void runPdfAction('download', false)}
                className="min-h-[42px] px-2.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {pdfActionLoading === 'download' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <FileDown className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>حفظ ملف PDF</span>
              </button>

              <button
                type="button"
                disabled={pdfActionLoading !== null}
                onClick={() => void runPdfAction('open_viewer', false)}
                className="min-h-[42px] px-2.5 py-2 rounded-xl bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                {pdfActionLoading === 'open_viewer' ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                ) : (
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>فتح عارض PDF</span>
              </button>
            </div>

            {onOpenOfficialPreview && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenOfficialPreview();
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <FileText className="w-4 h-4 text-slate-600 dark:text-slate-300 shrink-0" />
                <span>{officialPreviewLabel}</span>
              </button>
            )}

            {onToggleReadingMode && (
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleReadingMode();
                }}
                className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{isReadingMode ? 'إلغاء وضع القراءة الضريبي' : 'وضع القراءة والطباعة الضريبية'}</span>
              </button>
            )}

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  if (onPrintDirect) {
                    onPrintDirect();
                  } else {
                    setPreviewOpen(true);
                    setTimeout(() => window.print(), 250);
                  }
                }}
                className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
                <span>طباعة فورية</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="min-h-[40px] px-2.5 py-1.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 text-emerald-800 dark:text-emerald-200 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                <span>مشاركة واتساب</span>
              </a>
            </div>
          </div>
        </>
      )}

      {/* Hidden off-screen render node for one-tap PDF export */}
      {enrichedPayload && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-14000px',
            top: 0,
            width: '794px',
            backgroundColor: '#ffffff',
            pointerEvents: 'none',
            zIndex: -1,
          }}
        >
          <div ref={offscreenSheetRef} className="p-4 bg-white">
            <ArabicPrintSheet
              payload={enrichedPayload}
              triTotals={computedTriTotals}
              logoUrl={storeSettings.logoUrl}
            />
          </div>
        </div>
      )}

      {/* Full Arabic Print & Tri-Currency Preview Modal */}
      {previewOpen && enrichedPayload && (
        <div
          className="print-modal-root fixed inset-0 z-60 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-start sm:items-center justify-center p-2 sm:p-5 animate-in fade-in"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="print-modal-card bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[95vh]"
          >
            {/* Preview Modal Top Action Bar */}
            <div className="p-3 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center shrink-0">
                  <Eye className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                    معاينة الطباعة والعملات الثلاث — {enrichedPayload.title}
                  </h3>
                  <p className="text-[10px] sm:text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    تنسيق عربي جاهز للطباعة أو الفتح والمشاركة بصيغة PDF عبر تطبيقات أندرويد
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={pdfActionLoading !== null}
                  onClick={() => void runPdfAction('android_chooser', true)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {pdfActionLoading === 'chooser' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>فتح / مشاركة PDF (تطبيقات أندرويد)</span>
                </button>

                <button
                  type="button"
                  disabled={pdfActionLoading !== null}
                  onClick={() => void runPdfAction('download', true)}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  {pdfActionLoading === 'download' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>حفظ PDF</span>
                </button>

                <button
                  type="button"
                  onClick={() => window.print()}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                  aria-label="إغلاق المعاينة"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {statusNotice && (
              <div
                className={`mx-4 mt-3 p-2.5 rounded-xl border text-xs font-bold flex items-start gap-2 print:hidden leading-relaxed ${
                  statusNotice.tone === 'ok'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                    : 'bg-amber-50 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200'
                }`}
              >
                {statusNotice.tone === 'ok' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                )}
                <span>{statusNotice.text}</span>
              </div>
            )}

            {/* Printable Preview Body */}
            <div className="p-3 sm:p-6 overflow-y-auto bg-slate-100/80 dark:bg-slate-950/70">
              <div ref={visibleSheetRef} className="max-w-3xl mx-auto">
                <ArabicPrintSheet
                  payload={enrichedPayload}
                  triTotals={computedTriTotals}
                  logoUrl={storeSettings.logoUrl}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
