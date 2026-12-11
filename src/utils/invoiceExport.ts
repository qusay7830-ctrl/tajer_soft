import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import {
  formatPermissionOrFileError,
  triggerSafeFileDownload,
} from './mediaPermissions';

const sanitizeFileName = (name: string): string => {
  const cleaned = String(name || 'tajer-invoice')
    .trim()
    .replace(/[^\w\u0600-\u06FF-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return cleaned || 'tajer-invoice';
};

const triggerDownloadUrl = (url: string, fileName: string) => {
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

const dataUrlToBlob = (dataUrl: string): Blob => {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = header?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(base64Data || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
};

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });

/**
 * Captures any DOM invoice sheet as a crisp high-DPI PNG (handles Tailwind v4 oklch & RTL Arabic).
 * Uses skipFonts: true to avoid SecurityError / Failed to fetch noise when reading external Google Font CSSRules.
 */
export async function captureElementAsPng(
  element: HTMLElement,
  pixelRatio = 2.5
): Promise<{ dataUrl: string; blob: Blob }> {
  const dataUrl = await toPng(element, {
    pixelRatio,
    backgroundColor: '#ffffff',
    cacheBust: true,
    skipFonts: true,
    filter: (node: HTMLElement) => {
      if (node?.classList && node.classList.contains('print:hidden')) {
        return false;
      }
      return true;
    },
  });

  const blob = dataUrlToBlob(dataUrl);
  return { dataUrl, blob };
}

export async function downloadElementAsPng(
  element: HTMLElement,
  fileNameBase: string
): Promise<{ ok: boolean; message: string; blob?: Blob }> {
  try {
    const safeName = sanitizeFileName(fileNameBase);
    const { blob, dataUrl } = await captureElementAsPng(element, 2.5);
    const dl: { ok: boolean; errorMessage?: string } = blob
      ? triggerSafeFileDownload(blob, `${safeName}.png`, 'image/png')
      : (() => {
          triggerDownloadUrl(dataUrl, `${safeName}.png`);
          return { ok: true };
        })();
    if (!dl.ok) {
      return {
        ok: false,
        message: dl.errorMessage || formatPermissionOrFileError(null, 'files'),
      };
    }
    return {
      ok: true,
      message: 'تم تحويل الفاتورة إلى ملف صورة (PNG) عالي الجودة بنجاح!',
      blob,
    };
  } catch (err) {
    return {
      ok: false,
      message: formatPermissionOrFileError(err, 'media'),
    };
  }
}

export async function generatePdfBlobFromElement(
  element: HTMLElement,
  fileNameBase: string,
  options?: { isThermal?: boolean }
): Promise<{
  ok: boolean;
  blob?: Blob;
  file?: File;
  fileName: string;
  message: string;
}> {
  const safeName = sanitizeFileName(fileNameBase);
  const fileName = `${safeName}.pdf`;
  try {
    const { dataUrl } = await captureElementAsPng(element, 2.3);
    const img = await loadImage(dataUrl);

    if (options?.isThermal) {
      const pageWidthMm = 80;
      const marginMm = 3;
      const contentWidthMm = pageWidthMm - marginMm * 2;
      const contentHeightMm = (img.height * contentWidthMm) / Math.max(1, img.width);
      const pageHeightMm = Math.max(120, contentHeightMm + marginMm * 2);

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: [pageWidthMm, pageHeightMm],
        compress: true,
      });
      pdf.addImage(dataUrl, 'PNG', marginMm, marginMm, contentWidthMm, contentHeightMm, undefined, 'FAST');
      const blob = pdf.output('blob');
      const file = new File([blob], fileName, { type: 'application/pdf' });
      return {
        ok: true,
        blob,
        file,
        fileName,
        message: 'تم تجهيز الإيصال الحراري بصيغة PDF عالي الدقة بنجاح!',
      };
    }

    const pdf = new jsPDF({
      orientation: 'portrait',
      unit: 'mm',
      format: 'a4',
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();
    const margin = 8;
    const printableWidth = pageWidth - margin * 2;
    const printableHeight = pageHeight - margin * 2;

    const totalRenderedHeightMm = (img.height * printableWidth) / Math.max(1, img.width);

    if (totalRenderedHeightMm <= printableHeight) {
      pdf.addImage(
        dataUrl,
        'PNG',
        margin,
        margin,
        printableWidth,
        totalRenderedHeightMm,
        undefined,
        'FAST'
      );
    } else if (totalRenderedHeightMm <= printableHeight * 1.15) {
      const fitScale = printableHeight / totalRenderedHeightMm;
      const fitW = printableWidth * fitScale;
      const fitX = (pageWidth - fitW) / 2;
      pdf.addImage(dataUrl, 'PNG', fitX, margin, fitW, printableHeight, undefined, 'FAST');
    } else {
      const pxPerMm = img.width / printableWidth;
      const pageSliceHeightPx = Math.floor(printableHeight * pxPerMm);
      let offsetY = 0;
      let pageIndex = 0;

      while (offsetY < img.height) {
        const sliceHeightPx = Math.min(pageSliceHeightPx, img.height - offsetY);
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = sliceHeightPx;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(
            img,
            0,
            offsetY,
            img.width,
            sliceHeightPx,
            0,
            0,
            img.width,
            sliceHeightPx
          );
          const sliceDataUrl = canvas.toDataURL('image/png');
          const sliceHeightMm = sliceHeightPx / pxPerMm;
          if (pageIndex > 0) pdf.addPage();
          pdf.addImage(
            sliceDataUrl,
            'PNG',
            margin,
            margin,
            printableWidth,
            sliceHeightMm,
            undefined,
            'FAST'
          );
        }
        offsetY += sliceHeightPx;
        pageIndex += 1;
      }
    }

    const blob = pdf.output('blob');
    const file = new File([blob], fileName, { type: 'application/pdf' });
    return {
      ok: true,
      blob,
      file,
      fileName,
      message: 'تم تحويل وحفظ المستند بصيغة PDF عالي الدقة بنجاح!',
    };
  } catch {
    return {
      ok: false,
      fileName,
      message: 'تعذر إنشاء ملف PDF مباشرة، يمكنك استخدام زر الطباعة لاختيار حفظ كـ PDF.',
    };
  }
}

export async function downloadElementAsPdf(
  element: HTMLElement,
  fileNameBase: string,
  options?: { isThermal?: boolean }
): Promise<{ ok: boolean; message: string }> {
  const res = await generatePdfBlobFromElement(element, fileNameBase, options);
  if (!res.ok || !res.blob) {
    return { ok: false, message: res.message };
  }
  const dl = triggerSafeFileDownload(res.blob, res.fileName, 'application/pdf');
  if (!dl.ok) {
    return {
      ok: false,
      message: dl.errorMessage || formatPermissionOrFileError(null, 'files'),
    };
  }
  return {
    ok: true,
    message: options?.isThermal
      ? 'تم تحويل وحفظ الإيصال الحراري كملف PDF عالي الدقة بنجاح!'
      : 'تم تحويل وحفظ الفاتورة كملف PDF عالي الدقة بنجاح!',
  };
}

export async function shareInvoicePngViaWhatsapp(
  element: HTMLElement,
  fileNameBase: string,
  summaryText: string,
  phone?: string
): Promise<{ ok: boolean; message: string }> {
  const safeName = sanitizeFileName(fileNameBase);
  try {
    const { blob } = await captureElementAsPng(element, 2.5);
    const pngFile = new File([blob], `${safeName}.png`, { type: 'image/png' });

    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.share === 'function' &&
      typeof navigator.canShare === 'function' &&
      navigator.canShare({ files: [pngFile] })
    ) {
      try {
        await navigator.share({
          title: safeName,
          text: summaryText,
          files: [pngFile],
        });
        return {
          ok: true,
          message: 'تم فتح مشاركة صورة الفاتورة (PNG) بنجاح — اختر واتساب لإرسالها مباشرة للعميل!',
        };
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return { ok: false, message: 'تم إلغاء المشاركة.' };
        }
        // Otherwise fall through to download + WhatsApp web link
      }
    }

    // Fallback: download PNG image + trigger WhatsApp anchor safely
    const objectUrl = URL.createObjectURL(blob);
    try {
      triggerDownloadUrl(objectUrl, `${safeName}.png`);
    } finally {
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }

    const cleanPhone = (phone || '').replace(/\D/g, '');
    const waUrl = cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(summaryText)}`
      : `https://wa.me/?text=${encodeURIComponent(summaryText)}`;

    const waLink = document.createElement('a');
    waLink.href = waUrl;
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    document.body.appendChild(waLink);
    waLink.click();
    document.body.removeChild(waLink);

    return {
      ok: true,
      message:
        'تم تنزيل صورة الفاتورة (PNG) وفتح محادثة الواتساب — أرفق الصورة المحفوظة وأرسلها فوراً!',
    };
  } catch {
    return {
      ok: false,
      message: 'تعذر تجهيز صورة الفاتورة للمشاركة، يرجى المحاولة مرة أخرى.',
    };
  }
}
