export interface TriCurrencySummaryBlock {
  yer: number;
  sar: number;
  usd: number;
  label?: string;
}

export interface PdfSharePayload {
  title: string;
  subtitle?: string;
  storeName: string;
  storePhone?: string;
  storeAddress?: string;
  vatNumber?: string;
  warehouseName?: string;
  currencyLabel?: string;
  dateLabel?: string;
  branchName?: string;
  fiscalYear?: string;
  createdBy?: string;
  createdAt?: string;
  amountInYER?: number;
  triCurrencyTotals?: TriCurrencySummaryBlock;
  summaryRows?: Array<{ label: string; value: string }>;
  tableHeaders?: string[];
  tableRows?: string[][];
  footerNote?: string;
  fileName?: string;
}

const escapeHtml = (input: string): string =>
  String(input || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export function buildPrintableHtmlDocument(payload: PdfSharePayload): string {
  const dateText = payload.dateLabel || new Date().toISOString().split('T')[0];

  const triHtml = payload.triCurrencyTotals
    ? `<div style="margin:14px 0;padding:10px 12px;border:1.5px solid #0f766e;border-radius:8px;background:#f0fdfa;">
        <div style="font-size:11px;font-weight:800;color:#0f766e;margin-bottom:6px;">${escapeHtml(
          payload.triCurrencyTotals.label || 'ملخص المبالغ بالعملات الثلاث (يمني · سعودي · دولار)'
        )}</div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
          <div style="background:#fff;border:1px solid #99f6e4;border-radius:6px;padding:6px;">
            <div style="font-size:10px;color:#475569;">الريال اليمني</div>
            <div style="font-size:13px;font-weight:800;color:#0f172a;">${payload.triCurrencyTotals.yer.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.ي</div>
          </div>
          <div style="background:#fff;border:1px solid #bae6fd;border-radius:6px;padding:6px;">
            <div style="font-size:10px;color:#475569;">الريال السعودي</div>
            <div style="font-size:13px;font-weight:800;color:#0369a1;">${payload.triCurrencyTotals.sar.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س</div>
          </div>
          <div style="background:#fff;border:1px solid #fde68a;border-radius:6px;padding:6px;">
            <div style="font-size:10px;color:#475569;">الدولار الأمريكي</div>
            <div style="font-size:13px;font-weight:800;color:#b45309;">${payload.triCurrencyTotals.usd.toLocaleString('en-US', { maximumFractionDigits: 2 })} $</div>
          </div>
        </div>
      </div>`
    : '';

  const summaryHtml =
    payload.summaryRows && payload.summaryRows.length > 0
      ? `<div class="summary-grid">
          ${payload.summaryRows
            .map(
              (r) =>
                `<div class="summary-card"><div class="summary-label">${escapeHtml(
                  r.label
                )}</div><div class="summary-value">${escapeHtml(r.value)}</div></div>`
            )
            .join('')}
        </div>`
      : '';

  const tableHtml =
    payload.tableHeaders && payload.tableHeaders.length > 0
      ? `<table>
          <thead>
            <tr>${payload.tableHeaders.map((h) => `<th>${escapeHtml(h)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${(payload.tableRows || [])
              .map(
                (row) =>
                  `<tr>${row.map((cell) => `<td>${escapeHtml(cell)}</td>`).join('')}</tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '';

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8" />
  <title>${escapeHtml(payload.title)} - ${escapeHtml(payload.storeName)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: 'Cairo', 'Tahoma', 'Arial', sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 24px;
      direction: rtl;
    }
    .sheet {
      max-width: 960px;
      margin: 0 auto;
      border: 2px solid #0f172a;
      border-radius: 12px;
      padding: 24px;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 14px;
      margin-bottom: 18px;
      gap: 16px;
      flex-wrap: wrap;
    }
    .brand { font-size: 20px; font-weight: 800; color: #0f766e; }
    .meta { font-size: 12px; color: #475569; margin-top: 4px; }
    .doc-box {
      background: #f8fafc;
      border: 1.5px solid #0f172a;
      border-radius: 8px;
      padding: 10px 14px;
      text-align: right;
    }
    .doc-title { font-size: 15px; font-weight: 800; color: #0f172a; }
    .doc-sub { font-size: 11px; color: #475569; margin-top: 3px; }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
      gap: 10px;
      margin-top: 18px;
      margin-bottom: 18px;
    }
    .summary-card {
      background: #f8fafc;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 10px 12px;
    }
    .summary-label { font-size: 11px; color: #64748b; }
    .summary-value { font-size: 14px; font-weight: 800; margin-top: 4px; color: #0f172a; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 10px;
      font-size: 12px;
    }
    th, td {
      border: 1px solid #94a3b8;
      padding: 9px 10px;
      text-align: right;
    }
    th {
      background: #0f172a;
      color: #ffffff;
      font-weight: 700;
    }
    tr:nth-child(even) td { background: #f8fafc; }
    .signatures {
      margin-top: 26px;
      display: flex;
      justify-content: space-between;
      gap: 24px;
      text-align: center;
      font-size: 12px;
      color: #334155;
    }
    .sig-box { flex: 1; }
    .sig-line {
      height: 28px;
      border-bottom: 1px dashed #64748b;
      margin: 0 24px 6px;
    }
    .footer {
      margin-top: 18px;
      padding-top: 12px;
      border-top: 1px dashed #94a3b8;
      text-align: center;
      font-size: 12px;
      color: #334155;
      font-weight: 700;
    }
    @media print {
      body { padding: 0; }
      .sheet { border: none; padding: 0; }
      .no-print { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <div class="brand">${escapeHtml(payload.storeName)}</div>
        ${payload.storeAddress ? `<div class="meta">العنوان: ${escapeHtml(payload.storeAddress)}</div>` : ''}
        ${payload.storePhone ? `<div class="meta">هاتف: ${escapeHtml(payload.storePhone)}</div>` : ''}
        ${payload.vatNumber ? `<div class="meta">الرقم الضريبي: ${escapeHtml(payload.vatNumber)}</div>` : ''}
      </div>
      <div class="doc-box">
        <div class="doc-title">${escapeHtml(payload.title)}</div>
        ${payload.subtitle ? `<div class="doc-sub">${escapeHtml(payload.subtitle)}</div>` : ''}
        ${payload.warehouseName ? `<div class="doc-sub">المخزن: ${escapeHtml(payload.warehouseName)}</div>` : ''}
        ${payload.currencyLabel ? `<div class="doc-sub">العملة المعتمدة: ${escapeHtml(payload.currencyLabel)}</div>` : ''}
        <div class="doc-sub">التاريخ: ${escapeHtml(dateText)}</div>
        ${payload.branchName ? `<div class="doc-sub">الفرع: ${escapeHtml(payload.branchName)}${payload.fiscalYear ? ` · السنة المالية: ${escapeHtml(payload.fiscalYear)}` : ''}</div>` : payload.fiscalYear ? `<div class="doc-sub">السنة المالية: ${escapeHtml(payload.fiscalYear)}</div>` : ''}
        ${payload.createdBy ? `<div class="doc-sub">المستخدم: ${escapeHtml(payload.createdBy)}${payload.createdAt ? ` · الإدخال: ${escapeHtml(payload.createdAt.split('T')[0])}` : ''}</div>` : ''}
      </div>
    </div>
    ${tableHtml}
    ${triHtml}
    ${summaryHtml}
    <div class="signatures">
      <div class="sig-box">
        <div class="sig-line"></div>
        <strong>توقيع المحاسب</strong>
      </div>
      <div class="sig-box">
        <div class="sig-line"></div>
        <strong>خاتم المحل</strong>
      </div>
    </div>
    <div class="footer">
      <div>${escapeHtml(payload.footerNote || 'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!')}</div>
    </div>
  </div>
</body>
</html>`;
}

export function buildWhatsappShareHref(
  payload: PdfSharePayload,
  phone?: string,
  preferBusiness?: boolean
): string {
  let isBusiness = preferBusiness;
  if (isBusiness === undefined && typeof window !== 'undefined' && window.localStorage) {
    try {
      const activeId = localStorage.getItem('tajer_soft_active_account_id') || 'default';
      const stored = localStorage.getItem(`tajer_soft_store_settings_${activeId}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.useWhatsAppBusiness) isBusiness = true;
      }
    } catch {
      // ignore
    }
  }

  const triLines = payload.triCurrencyTotals
    ? [
        `• باليمني: *${payload.triCurrencyTotals.yer.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.ي*`,
        `• بالسعودي: *${payload.triCurrencyTotals.sar.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س*`,
        `• بالدولار: *${payload.triCurrencyTotals.usd.toLocaleString('en-US', { maximumFractionDigits: 2 })} $*`,
      ]
    : [];

  const lines = [
    `*${payload.title}* — ${payload.storeName}`,
    payload.subtitle ? payload.subtitle : '',
    `التاريخ: ${payload.dateLabel || new Date().toISOString().split('T')[0]}`,
    payload.branchName || payload.fiscalYear || payload.createdBy
      ? [
          payload.branchName ? `الفرع: ${payload.branchName}` : '',
          payload.fiscalYear ? `السنة المالية: ${payload.fiscalYear}` : '',
          payload.createdBy ? `المستخدم: ${payload.createdBy}` : '',
        ]
          .filter(Boolean)
          .join(' | ')
      : '',
    '----------------------',
    ...(payload.summaryRows || []).map((r) => `• ${r.label}: *${r.value}*`),
    ...triLines,
    payload.footerNote ? `----------------------\n${payload.footerNote}` : '',
  ].filter(Boolean);

  const cleanPhone = (phone || '').replace(/\D/g, '');
  const encoded = encodeURIComponent(lines.join('\n'));

  if (isBusiness && typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent)) {
    return `intent://send?${cleanPhone ? `phone=${cleanPhone}&` : ''}text=${encoded}#Intent;package=com.whatsapp.w4b;scheme=whatsapp;end`;
  }

  return cleanPhone ? `https://wa.me/${cleanPhone}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

import {
  formatPermissionOrFileError,
  triggerSafeFileDownload,
} from './mediaPermissions';

export async function openOrSharePdfFile(
  file: File,
  title: string,
  summaryText: string,
  mode: 'android_chooser' | 'open_viewer' | 'download' = 'android_chooser'
): Promise<{
  status: 'shared' | 'opened' | 'downloaded' | 'cancelled' | 'permission_denied';
  message: string;
}> {
  let shareBlockedNote: string | null = null;

  if (mode === 'android_chooser') {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        const canShareFiles =
          typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
        if (canShareFiles) {
          await navigator.share({
            title,
            text: summaryText,
            files: [file],
          });
          return {
            status: 'shared',
            message: 'تم فتح نافذة اختيار التطبيقات (Drive / عارض PDF / الطباعة / المشاركة) بنجاح.',
          };
        }
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return {
            status: 'cancelled',
            message: 'تم إلغاء نافذة اختيار التطبيقات.',
          };
        }
        shareBlockedNote = formatPermissionOrFileError(err, 'share');
      }
    } else {
      shareBlockedNote =
        'مشاركة الملفات المباشرة غير مدعومة في هذا المتصفح — تم تنزيل ملف PDF مباشرة لفتحه من مدير الملفات أو Drive.';
    }
  }

  try {
    const blobUrl = URL.createObjectURL(file);
    if (mode === 'open_viewer') {
      const viewLink = document.createElement('a');
      viewLink.href = blobUrl;
      viewLink.target = '_blank';
      viewLink.rel = 'noopener noreferrer';
      document.body.appendChild(viewLink);
      viewLink.click();
      document.body.removeChild(viewLink);
      setTimeout(() => URL.revokeObjectURL(blobUrl), 15000);
      return {
        status: 'opened',
        message: `تم فتح ملف PDF (${file.name}) للعرض والطباعة — إذا لم يفتح تلقائياً، اسمح بالنوافذ المنبثقة أو استخدم زر حفظ ملف PDF.`,
      };
    }

    const dl = triggerSafeFileDownload(file, file.name, 'application/pdf');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 2000);
    if (!dl.ok) {
      return {
        status: 'permission_denied',
        message: dl.errorMessage || formatPermissionOrFileError(null, 'files'),
      };
    }

    return {
      status: shareBlockedNote ? 'permission_denied' : 'downloaded',
      message:
        shareBlockedNote ||
        `تم حفظ ملف PDF (${file.name}) على الجهاز — افتحه من مدير الملفات أو Drive أو عارض PDF.`,
    };
  } catch (err) {
    return {
      status: 'permission_denied',
      message: formatPermissionOrFileError(err, 'files'),
    };
  }
}

export async function shareProfessionalDocument(
  payload: PdfSharePayload
): Promise<{ status: 'shared' | 'downloaded' | 'cancelled' | 'permission_denied'; message: string }> {
  const html = buildPrintableHtmlDocument(payload);
  const safeSlug = (payload.fileName || payload.title || 'tajer-report')
    .replace(/[^\w\u0600-\u06FF-]+/g, '-')
    .replace(/-+/g, '-');
  const fileName = `${safeSlug}-${new Date().toISOString().split('T')[0]}.html`;
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });

  const summaryText = [
    `${payload.title} — ${payload.storeName}`,
    payload.subtitle || '',
    ...(payload.summaryRows || []).map((r) => `${r.label}: ${r.value}`),
  ]
    .filter(Boolean)
    .join('\n');

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const file = new File([blob], fileName, { type: 'text/html' });
      const canShareFiles =
        typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
      if (canShareFiles) {
        await navigator.share({
          title: payload.title,
          text: summaryText,
          files: [file],
        });
        return {
          status: 'shared',
          message: 'تم فتح نافذة المشاركة الاحترافية للمستند بنجاح.',
        };
      }
      await navigator.share({
        title: payload.title,
        text: summaryText,
      });
      return {
        status: 'shared',
        message: 'تمت مشاركة ملخص المستند بنجاح.',
      };
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return {
          status: 'cancelled',
          message: 'تم إلغاء نافذة المشاركة.',
        };
      }
      // Fall back to safe download with clear notice
    }
  }

  const dl = triggerSafeFileDownload(blob, fileName, 'text/html;charset=utf-8');
  if (!dl.ok) {
    return {
      status: 'permission_denied',
      message: dl.errorMessage || formatPermissionOrFileError(null, 'files'),
    };
  }

  return {
    status: 'downloaded',
    message: `تم تنزيل نسخة التقرير الجاهزة للطباعة والمشاركة (${fileName})، ويمكنك حفظها كـ PDF أو إرسالها عبر واتساب مباشرة.`,
  };
}
