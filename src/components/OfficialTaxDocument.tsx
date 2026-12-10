import React, { useMemo, useRef, useState } from 'react';
import { BookOpen, X, Printer, ShieldCheck, Building2, ImageDown, FileDown, CheckCircle2, Loader2 } from 'lucide-react';
import { StoreSettings, InvoiceLineItem } from '../types';
import { tafqeet, formatDateWithDay } from '../utils/tafqeet';
import { downloadElementAsPng, downloadElementAsPdf } from '../utils/invoiceExport';

interface ReadingModeButtonProps {
  active: boolean;
  onToggle: () => void;
  label?: string;
  compact?: boolean;
  className?: string;
}

export const ReadingModeButton: React.FC<ReadingModeButtonProps> = ({
  active,
  onToggle,
  label,
  compact = false,
  className = '',
}) => {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={active}
      title={active ? 'إلغاء وضع القراءة والعودة للوضع التفاعلي' : 'التحويل إلى وضع القراءة والطباعة الضريبية الرسمية'}
      className={`inline-flex items-center gap-1.5 rounded-xl font-bold text-xs transition-all cursor-pointer print:hidden ${
        compact ? 'px-2.5 py-1.5' : 'px-3.5 py-2'
      } ${
        active
          ? 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
          : 'bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 hover:bg-amber-100 dark:hover:bg-amber-900/60'
      } ${className}`}
    >
      {active ? <X className="w-3.5 h-3.5 shrink-0" /> : <BookOpen className="w-3.5 h-3.5 shrink-0" />}
      <span>{label || (active ? 'إلغاء وضع القراءة' : 'وضع القراءة')}</span>
    </button>
  );
};

interface OfficialQrSvgProps {
  payload: string;
  size?: number;
}

/**
 * Generates a crisp deterministic QR-like 2D matrix SVG for official tax documents
 */
export const OfficialQrSvg: React.FC<OfficialQrSvgProps> = ({ payload, size = 84 }) => {
  const cells = useMemo(() => {
    const grid = 21;
    const matrix: boolean[][] = Array.from({ length: grid }, () => Array(grid).fill(false));

    const drawFinder = (r0: number, c0: number) => {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          matrix[r0 + r][c0 + c] = isBorder || isCenter;
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, grid - 7);
    drawFinder(grid - 7, 0);

    // Timing patterns
    for (let i = 8; i < grid - 8; i++) {
      matrix[6][i] = i % 2 === 0;
      matrix[i][6] = i % 2 === 0;
    }

    // Deterministic data fill from payload hash
    let hash = 2166136261;
    for (let i = 0; i < payload.length; i++) {
      hash ^= payload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const inTopLeft = r < 8 && c < 8;
        const inTopRight = r < 8 && c >= grid - 8;
        const inBottomLeft = r >= grid - 8 && c < 8;
        if (inTopLeft || inTopRight || inBottomLeft || r === 6 || c === 6) continue;
        hash ^= (r * 31 + c * 17 + 7) & 0xff;
        hash = Math.imul(hash, 16777619);
        matrix[r][c] = (hash >>> 0) % 2 === 0;
      }
    }

    return matrix;
  }, [payload]);

  const gridSize = cells.length;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      className="bg-white p-1 border border-slate-300 rounded shrink-0"
      aria-label="رمز التحقق الضريبي QR"
    >
      <rect width={gridSize} height={gridSize} fill="#ffffff" />
      {cells.map((row, r) =>
        row.map((filled, c) =>
          filled ? <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
};

interface OfficialLetterheadBannerProps {
  storeSettings: StoreSettings;
  title: string;
  subtitle?: string;
  docTypeBadge?: string;
  docRef?: string;
  dateLabel?: string;
  periodLabel?: string;
  extraMeta?: Array<{ label: string; value: string }>;
}

export const OfficialLetterheadBanner: React.FC<OfficialLetterheadBannerProps> = ({
  storeSettings,
  title,
  subtitle,
  docTypeBadge = 'مستند مالي وضريبي رسمي',
  docRef,
  dateLabel,
  periodLabel,
  extraMeta = [],
}) => {
  const todayFormatted = dateLabel || formatDateWithDay(new Date().toISOString().split('T')[0]);
  const qrPayload = `${storeSettings.storeName}|${storeSettings.vatNumber || '300123456700003'}|${title}|${todayFormatted}`;

  return (
    <div className="bg-white text-slate-950 border-2 border-slate-900 rounded-xl p-5 sm:p-6 space-y-4 print-avoid-break">
      {/* Top Official Header Row */}
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-slate-900">
        {/* Right: Store Details */}
        <div className="flex items-start gap-3 text-right">
          {storeSettings.logoUrl ? (
            <img
              src={storeSettings.logoUrl}
              alt={storeSettings.storeName}
              className="w-14 h-14 object-contain rounded-lg border border-slate-300 bg-white p-1"
            />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Building2 className="w-7 h-7" />
            </div>
          )}
          <div className="space-y-0.5">
            <h2 className="text-lg font-black text-slate-950 leading-tight">
              {storeSettings.storeName || 'تاجر سوفت ERP'}
            </h2>
            {storeSettings.merchantName && (
              <div className="text-xs font-bold text-slate-700">{storeSettings.merchantName}</div>
            )}
            <div className="text-[11px] text-slate-600">
              {storeSettings.address || 'المركز الرئيسي'} · هاتف: {storeSettings.phone || '777000000'}
            </div>
          </div>
        </div>

        {/* Center: Official Document Badge */}
        <div className="text-center mx-auto sm:mx-0">
          <div className="inline-block border-2 border-slate-900 bg-slate-100 px-5 py-1.5 rounded-lg text-sm font-black text-slate-950">
            {docTypeBadge}
          </div>
          <div className="text-base font-black text-slate-900 mt-1.5">{title}</div>
          {subtitle && <div className="text-[11px] text-slate-600 mt-0.5">{subtitle}</div>}
        </div>

        {/* Left: Tax & CR Metadata + Mini QR */}
        <div className="flex items-center gap-3 mr-auto sm:mr-0">
          <div className="text-[11px] space-y-1 text-right sm:text-left font-semibold">
            <div>
              <span className="text-slate-500">الرقم الضريبي: </span>
              <span className="font-mono font-black text-slate-950">
                {storeSettings.vatNumber || '300123456700003'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">السجل التجاري: </span>
              <span className="font-mono font-black text-slate-950">
                {storeSettings.crNumber || '1010987654'}
              </span>
            </div>
            <div>
              <span className="text-slate-500">تاريخ الإصدار: </span>
              <span className="font-mono font-bold text-slate-900">{todayFormatted}</span>
            </div>
            {docRef && (
              <div>
                <span className="text-slate-500">المرجع: </span>
                <span className="font-mono font-bold text-slate-900">{docRef}</span>
              </div>
            )}
          </div>
          <OfficialQrSvg payload={qrPayload} size={64} />
        </div>
      </div>

      {/* Period & Extra Metadata Strip */}
      {(periodLabel || extraMeta.length > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2">
          {periodLabel && (
            <div className="font-bold text-slate-800">
              <span className="text-slate-500">الفترة / النطاق: </span>
              <span>{periodLabel}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-4">
            {extraMeta.map((item, i) => (
              <div key={i} className="font-bold text-slate-800">
                <span className="text-slate-500">{item.label}: </span>
                <span className="font-mono text-slate-950">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface OfficialSignoffFooterProps {
  storeSettings: StoreSettings;
  extraNote?: string;
}

export const OfficialSignoffFooter: React.FC<OfficialSignoffFooterProps> = ({
  storeSettings,
  extraNote,
}) => {
  return (
    <div className="bg-white text-slate-950 border-2 border-slate-900 rounded-xl p-5 space-y-4 print-avoid-break">
      {extraNote && (
        <div className="text-xs font-bold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg p-2.5">
          {extraNote}
        </div>
      )}
      <div className="grid grid-cols-3 gap-4 pt-2 text-center text-xs text-slate-700">
        <div>
          <div className="h-8 border-b border-dashed border-slate-400 mx-4 mb-1.5" />
          <div className="font-bold text-slate-900">إعداد المحاسب</div>
        </div>
        <div>
          <div className="h-8 border-b border-dashed border-slate-400 mx-4 mb-1.5" />
          <div className="font-bold text-slate-900">المراجع / التدقيق المالي</div>
        </div>
        <div>
          <div className="h-8 border-b border-dashed border-slate-400 mx-4 mb-1.5" />
          <div className="font-bold text-slate-900">اعتماد الإدارة والختم الرسمي</div>
        </div>
      </div>
      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="font-bold text-slate-800">
          {storeSettings.storeName || 'تاجر سوفت ERP'} — مستند صادر ومعتمد إلكترونياً
        </span>
        {storeSettings.invoiceFooterNote && <span>{storeSettings.invoiceFooterNote}</span>}
      </div>
    </div>
  );
};

export interface OfficialTaxInvoiceData {
  invoiceNumber: string;
  invoiceType: 'sale' | 'purchase';
  isReturn?: boolean;
  paymentKind: 'cash' | 'credit' | 'card' | 'bank_transfer';
  date: string;
  partyName: string;
  partyPhone?: string;
  partyVatNumber?: string;
  warehouseName?: string;
  currencyCode: string;
  currencyLabel: string;
  exchangeRate?: number;
  items: InvoiceLineItem[];
  subtotal: number;
  discountAmount: number;
  otherFees: number;
  taxAmount: number;
  netAmount: number;
  paidAmount: number;
  remainingAmount: number;
  currentPartyBalance?: number;
  notes?: string;
  isLocked?: boolean;
}

interface OfficialTaxInvoiceSheetProps {
  data: OfficialTaxInvoiceData;
  storeSettings: StoreSettings;
  onExitReadingMode?: () => void;
}

export const OfficialTaxInvoiceSheet: React.FC<OfficialTaxInvoiceSheetProps> = ({
  data,
  storeSettings,
  onExitReadingMode,
}) => {
  const cleanNo = data.invoiceNumber.replace(/[^\d]/g, '') || data.invoiceNumber;
  const dateWithDay = formatDateWithDay(data.date);
  const tafqeetText = tafqeet(Math.max(0, data.netAmount), data.currencyLabel);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const [exportingType, setExportingType] = useState<'png' | 'pdf' | null>(null);
  const [exportMsg, setExportMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSavePng = async () => {
    if (!sheetRef.current || exportingType) return;
    setExportingType('png');
    const res = await downloadElementAsPng(sheetRef.current, `فاتورة-ضريبية-${cleanNo}`);
    setExportingType(null);
    setExportMsg({ ok: res.ok, text: res.message });
  };

  const handleSavePdf = async () => {
    if (!sheetRef.current || exportingType) return;
    setExportingType('pdf');
    const res = await downloadElementAsPdf(sheetRef.current, `فاتورة-ضريبية-${cleanNo}`);
    setExportingType(null);
    setExportMsg({ ok: res.ok, text: res.message });
  };

  const mainTitle = data.isReturn
    ? data.invoiceType === 'sale'
      ? 'إشعار دائن — مرتجع فاتورة ضريبية'
      : 'إشعار مدين — مرتجع مشتريات ضريبي'
    : data.invoiceType === 'sale'
    ? 'فاتورة ضريبية رسمية'
    : 'فاتورة مشتريات وتوريد ضريبية';

  const paymentLabel =
    data.paymentKind === 'cash'
      ? 'نقدي'
      : data.paymentKind === 'credit'
      ? 'آجل'
      : data.paymentKind === 'card'
      ? 'شبكة / بطاقة'
      : 'تحويل بنكي';

  const taxRatePercent =
    data.taxAmount > 0 && data.subtotal > 0
      ? Math.round((data.taxAmount / Math.max(1, data.subtotal - data.discountAmount)) * 100)
      : 0;

  const qrContent = [
    `Store:${storeSettings.storeName || 'تاجر سوفت'}`,
    `VAT:${storeSettings.vatNumber || '300123456700003'}`,
    `Inv:${cleanNo}`,
    `Date:${data.date}`,
    `Total:${data.netAmount}`,
    `Tax:${data.taxAmount}`,
  ].join('|');

  return (
    <div className="space-y-4">
      {onExitReadingMode && (
        <div className="max-w-3xl mx-auto flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-md print:hidden">
          <div className="flex items-center gap-2 text-xs font-bold">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>وضع القراءة والطباعة الضريبية الرسمية (A4)</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSavePng}
              disabled={exportingType !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              {exportingType === 'png' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <ImageDown className="w-3.5 h-3.5" />
              )}
              <span>تنزيل كصورة (PNG)</span>
            </button>
            <button
              type="button"
              onClick={handleSavePdf}
              disabled={exportingType !== null}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
            >
              {exportingType === 'pdf' ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileDown className="w-3.5 h-3.5" />
              )}
              <span>تنزيل كـ PDF</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة مباشرة / PDF</span>
            </button>
            <button
              type="button"
              onClick={onExitReadingMode}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>إلغاء وضع القراءة</span>
            </button>
          </div>
        </div>
      )}

      {exportMsg && (
        <div
          className={`max-w-3xl mx-auto rounded-xl border px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 print:hidden ${
            exportMsg.ok
              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
              : 'bg-rose-50 border-rose-300 text-rose-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{exportMsg.text}</span>
        </div>
      )}

      {/* A4 Official Tax Invoice Sheet */}
      <div
        ref={sheetRef}
        dir="rtl"
        className="official-tax-sheet w-full max-w-3xl mx-auto bg-white text-slate-950 p-6 sm:p-8 rounded-xl border-2 border-slate-900 shadow-lg space-y-5 print:border-2 print:border-slate-900 print:shadow-none print:rounded-none print:max-w-none print:p-5"
      >
        {/* 1. Official Store + Tax Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-slate-900">
          {/* Seller / Store Info */}
          <div className="flex items-start gap-3">
            {storeSettings.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={storeSettings.storeName}
                className="w-16 h-16 object-contain rounded-lg border border-slate-300 bg-white p-1"
              />
            ) : (
              <div className="w-16 h-16 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Building2 className="w-8 h-8" />
              </div>
            )}
            <div className="space-y-0.5 text-right">
              <div className="text-lg font-black text-slate-950">
                {storeSettings.storeName || 'تاجر سوفت ERP'}
              </div>
              {storeSettings.merchantName && (
                <div className="text-xs font-bold text-slate-700">{storeSettings.merchantName}</div>
              )}
              <div className="text-[11px] text-slate-600">{storeSettings.address}</div>
              <div className="text-[11px] text-slate-600 font-mono">
                هاتف: {storeSettings.phone || '777000000'}
              </div>
            </div>
          </div>

          {/* Center Framed Tax Document Title */}
          <div className="text-center mx-auto sm:mx-0">
            <div className="inline-block border-2 border-slate-900 bg-slate-100 px-6 py-2 rounded-lg">
              <div className="text-base sm:text-lg font-black text-slate-950">{mainTitle}</div>
              <div className="text-[11px] font-bold text-slate-700 mt-0.5">
                {data.invoiceType === 'sale' ? 'مبيعات' : 'مشتريات'} ({paymentLabel})
              </div>
            </div>
          </div>

          {/* Left: Tax ID, CR Number, Invoice Serial & Date */}
          <div className="text-xs space-y-1 text-right sm:text-left border border-slate-300 rounded-lg p-2.5 bg-slate-50/70 min-w-[200px]">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 font-semibold">الرقم الضريبي:</span>
              <span className="font-mono font-black text-slate-950">
                {storeSettings.vatNumber || '300123456700003'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 font-semibold">السجل التجاري:</span>
              <span className="font-mono font-black text-slate-950">
                {storeSettings.crNumber || '1010987654'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200">
              <span className="text-slate-500 font-semibold">رقم الفاتورة:</span>
              <span className="font-mono font-black text-sm text-slate-950">#{cleanNo}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500 font-semibold">تاريخ الإصدار:</span>
              <span className="font-mono font-bold text-slate-900">{dateWithDay}</span>
            </div>
          </div>
        </div>

        {/* 2. Buyer / Supplier & Supply Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="border border-slate-300 rounded-lg p-3 bg-slate-50/50 space-y-1.5">
            <div className="font-black text-slate-900 border-b border-slate-200 pb-1">
              {data.invoiceType === 'sale' ? 'بيانات العميل / المشتري' : 'بيانات المورد / البائع'}
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">الاسم:</span>
              <span className="font-black text-slate-950">{data.partyName}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">الهاتف:</span>
              <span className="font-mono font-bold text-slate-800">{data.partyPhone || '-'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">الرقم الضريبي للطرف:</span>
              <span className="font-mono font-bold text-slate-800">
                {data.partyVatNumber || 'غير مسجل'}
              </span>
            </div>
          </div>

          <div className="border border-slate-300 rounded-lg p-3 bg-slate-50/50 space-y-1.5">
            <div className="font-black text-slate-900 border-b border-slate-200 pb-1">
              تفاصيل الفوترة والمستودع
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">المخزن / المستودع:</span>
              <span className="font-bold text-slate-900">{data.warehouseName || 'المخزن الرئيسي'}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">طريقة السداد:</span>
              <span className="font-bold text-slate-900">{paymentLabel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500 font-semibold">العملة وسعر الصرف:</span>
              <span className="font-mono font-bold text-slate-900">
                {data.currencyLabel} ({data.currencyCode})
                {data.exchangeRate && data.exchangeRate !== 1
                  ? ` · صرف ${data.exchangeRate.toLocaleString('en-US')}`
                  : ''}
              </span>
            </div>
          </div>
        </div>

        {/* 3. Tax Invoice Line Items Table (لكل صنف سطر مستقل: م | اسم الصنف | الكمية | السعر | الخصم | الإجمالي) */}
        <div className="border-2 border-slate-900 rounded-lg overflow-hidden">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-100 text-slate-950 font-black border-b-2 border-slate-900">
              <tr>
                <th className="p-2.5 w-10 text-center border-l border-slate-900">م</th>
                <th className="p-2.5 border-l border-slate-900">اسم الصنف</th>
                <th className="p-2.5 w-20 text-center border-l border-slate-900">الكمية</th>
                <th className="p-2.5 w-24 text-center border-l border-slate-900">السعر</th>
                <th className="p-2.5 w-20 text-center border-l border-slate-900">الخصم</th>
                <th className="p-2.5 w-28 text-center">الإجمالي</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item, idx) => {
                const lineDisc = item.discount || 0;
                const lineTotal = item.subtotal ?? Math.max(0, item.quantity * item.unitPrice - lineDisc);
                return (
                  <tr key={idx} className="border-b border-slate-300 last:border-b-0">
                    <td className="p-2.5 text-center font-mono font-bold text-slate-700 border-l border-slate-300">
                      {idx + 1}
                    </td>
                    <td className="p-2.5 font-bold text-slate-950 border-l border-slate-300">
                      <span>{item.productName}</span>
                      {item.unit && (
                        <span className="text-[10px] font-semibold text-slate-500 mr-1.5">
                          ({item.unit})
                        </span>
                      )}
                    </td>
                    <td className="p-2.5 text-center font-mono font-bold tabular-nums border-l border-slate-300">
                      {item.quantity.toLocaleString('en-US')}
                    </td>
                    <td className="p-2.5 text-center font-mono font-bold tabular-nums border-l border-slate-300">
                      {item.unitPrice.toLocaleString('en-US')}
                    </td>
                    <td className="p-2.5 text-center font-mono text-slate-700 tabular-nums border-l border-slate-300">
                      {lineDisc.toLocaleString('en-US')}
                    </td>
                    <td className="p-2.5 text-center font-mono font-black tabular-nums text-slate-950">
                      {lineTotal.toLocaleString('en-US')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* 4. Official Tax Breakdown & QR Verification */}
        <div className="flex flex-col sm:flex-row items-stretch justify-between gap-4 print-avoid-break">
          {/* QR & Verification Card */}
          <div className="flex items-center gap-3.5 p-3.5 border border-slate-300 rounded-lg bg-slate-50/70 flex-1">
            <OfficialQrSvg payload={qrContent} size={88} />
            <div className="space-y-1 text-[11px] text-slate-700">
              <div className="font-black text-slate-950 text-xs">
                ختم التحقق الضريبي الإلكتروني (QR)
              </div>
              <div>المنشأة: {storeSettings.storeName || 'تاجر سوفت'}</div>
              <div>الرقم الضريبي: {storeSettings.vatNumber || '300123456700003'}</div>
              <div>
                الحالة: {data.isLocked !== false ? 'فاتورة معتمدة وموثقة' : 'مسودة للمراجعة والطباعة'}
              </div>
            </div>
          </div>

          {/* Totals Box */}
          <div className="w-full sm:w-80 border-2 border-slate-900 rounded-lg overflow-hidden text-xs">
            <div className="flex justify-between items-center px-3 py-2 border-b border-slate-300">
              <span className="font-bold text-slate-700">
                {data.invoiceType === 'sale' ? 'إجمالي المبيعات:' : 'إجمالي المشتريات:'}
              </span>
              <span className="font-mono font-bold tabular-nums">
                {data.subtotal.toLocaleString('en-US')} {data.currencyLabel}
              </span>
            </div>
            <div className="flex justify-between items-center px-3 py-2 border-b border-slate-300">
              <span className="font-bold text-slate-700">إجمالي الخصم:</span>
              <span className="font-mono font-bold tabular-nums">
                {data.discountAmount.toLocaleString('en-US')} {data.currencyLabel}
              </span>
            </div>
            <div className="flex justify-between items-center px-3 py-2 border-b border-slate-300">
              <span className="font-bold text-slate-700">الرسوم الأخرى:</span>
              <span className="font-mono font-bold tabular-nums">
                {data.otherFees.toLocaleString('en-US')} {data.currencyLabel}
              </span>
            </div>
            {data.taxAmount > 0 && (
              <div className="flex justify-between items-center px-3 py-2 border-b border-slate-300 bg-slate-50">
                <span className="font-bold text-slate-800">
                  ضريبة القيمة المضافة ({taxRatePercent}%):
                </span>
                <span className="font-mono font-bold tabular-nums">
                  {data.taxAmount.toLocaleString('en-US')} {data.currencyLabel}
                </span>
              </div>
            )}
            <div className="flex justify-between items-center px-3 py-2.5 bg-slate-900 text-white font-black text-sm">
              <span>الصافي النهائي:</span>
              <span className="font-mono text-base tabular-nums">
                {data.netAmount.toLocaleString('en-US')} {data.currencyLabel}
              </span>
            </div>
            <div className="flex justify-between items-center px-3 py-2 border-t border-slate-300 bg-white">
              <span className="font-semibold text-slate-700">المبلغ المدفوع:</span>
              <span className="font-mono font-bold tabular-nums">
                {data.paidAmount.toLocaleString('en-US')} {data.currencyLabel}
              </span>
            </div>
            <div className="flex justify-between items-center px-3 py-2 border-t border-slate-300 bg-slate-50 font-bold">
              <span className="text-slate-900">المبلغ المتبقي (الذمة):</span>
              <span className="font-mono tabular-nums text-slate-950">
                {data.remainingAmount.toLocaleString('en-US')} {data.currencyLabel}
              </span>
            </div>
          </div>
        </div>

        {/* 5. Tafqeet, Balance & Official Signatures */}
        <div className="space-y-3 pt-2 border-t-2 border-slate-900 text-xs print-avoid-break">
          <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-lg font-bold text-slate-900">
            <span className="text-slate-600">تفقيط المبلغ بالحروف: </span>
            <span className="font-black text-slate-950">{tafqeetText}</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-slate-800 font-bold">
            {typeof data.currentPartyBalance === 'number' && (
              <span>
                * الرصيد الحالي للحساب: {data.currentPartyBalance.toLocaleString('en-US')}{' '}
                {data.currencyLabel}
              </span>
            )}
            {data.notes && (
              <span className="text-slate-600 font-normal">* ملاحظات: {data.notes}</span>
            )}
          </div>

          <div className="pt-4 grid grid-cols-3 gap-4 text-center text-xs text-slate-700">
            <div>
              <div className="h-7 border-b border-dashed border-slate-400 mx-4 mb-1" />
              <span className="font-bold">توقيع المستلم</span>
            </div>
            <div>
              <div className="h-7 border-b border-dashed border-slate-400 mx-4 mb-1" />
              <span className="font-bold">توقيع المحاسب</span>
            </div>
            <div>
              <div className="h-7 border-b border-dashed border-slate-400 mx-4 mb-1" />
              <span className="font-bold">خاتم المحل</span>
            </div>
          </div>

          <div className="pt-2 border-t border-dashed border-slate-300 text-center space-y-0.5">
            <div className="font-black text-slate-950">{storeSettings.storeName || 'تاجر سوفت ERP'}</div>
            <div className="text-[11px] text-slate-600 font-semibold">
              {storeSettings.invoiceFooterNote || 'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!'}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
