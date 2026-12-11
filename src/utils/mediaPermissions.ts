export type PermissionContext = 'media' | 'files' | 'share' | 'clipboard' | 'printer';

export interface CompressedImageResult {
  ok: boolean;
  dataUrl?: string;
  originalBytes: number;
  compressedBytes?: number;
  mimeType?: string;
  errorMessage?: string;
}

export interface TextFileReadResult {
  ok: boolean;
  text?: string;
  errorMessage?: string;
}

export function formatBytesArabic(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 ب';
  if (bytes < 1024) return `${Math.round(bytes)} ب`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} ك.ب`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} م.ب`;
}

export function formatPermissionOrFileError(err: unknown, context: PermissionContext): string {
  const errName = err instanceof Error ? err.name : '';
  const errMsg = err instanceof Error ? err.message : String(err || '');
  const combined = `${errName} ${errMsg}`.toLowerCase();

  if (errName === 'AbortError') {
    if (context === 'share') return 'تم إلغاء نافذة المشاركة أو اختيار التطبيقات من قبل المستخدم.';
    return 'تم إلغاء اختيار الملف قبل إتمام القراءة.';
  }

  const isPermissionOrSecurity =
    errName === 'NotAllowedError' ||
    errName === 'SecurityError' ||
    combined.includes('permission') ||
    combined.includes('denied') ||
    combined.includes('not allowed');

  const isNotReadable =
    errName === 'NotReadableError' ||
    combined.includes('notreadable') ||
    combined.includes('could not be read');

  if (context === 'media') {
    if (isPermissionOrSecurity || isNotReadable) {
      return 'تعذر الوصول إلى الصورة بسبب عدم منح إذن الصور والوسائط. في أندرويد افتح: إعدادات الهاتف ← التطبيقات ← تاجر سوفت أو المتصفح ← الأذونات ← اسمح بالوصول إلى الصور والوسائط، ثم أعد المحاولة.';
    }
    return 'تعذر قراءة أو معالجة ملف الصورة المختار. تأكد من سلامة الصورة أو اختر صورة بصيغة PNG أو JPG أو WebP.';
  }

  if (context === 'files') {
    if (isPermissionOrSecurity || isNotReadable) {
      return 'تم رفض إذن الوصول إلى الملفات أو تعذرت القراءة من ذاكرة الهاتف. في أندرويد: فعّل إذن الملفات والتخزين من إعدادات التطبيق/المتصفح ثم أعد المحاولة.';
    }
    return 'تعذر قراءة الملف المختار. تأكد من أن الملف محفوظ محلياً على الجهاز وليس تالفاً.';
  }

  if (context === 'share') {
    if (isPermissionOrSecurity) {
      return 'المتصفح أو نظام أندرويد منع فتح نافذة المشاركة الآن. تم تجهيز التنزيل المباشر كبديل آمن، ويمكنك السماح بالمشاركة/النوافذ المنبثقة من إعدادات المتصفح.';
    }
    return 'تعذر فتح نافذة اختيار التطبيقات للمشاركة، يمكنك استخدام خيار حفظ الملف أو الطباعة المباشرة.';
  }

  if (context === 'clipboard') {
    if (isPermissionOrSecurity) {
      return 'المتصفح رفض إذن النسخ إلى الحافظة. اسمح بإذن الحافظة من إعدادات الموقع أو المتصفح، أو حدد النص وانسخه يدوياً.';
    }
    return 'تعذر النسخ التلقائي إلى الحافظة في هذا المتصفح.';
  }

  if (isPermissionOrSecurity) {
    return 'تعذر الوصول إلى الطابعة لعدم منح إذن البلوتوث أو الموقع القريب من إعدادات الهاتف.';
  }
  return 'حدث خطأ أثناء تنفيذ العملية المطلوبة، يرجى المحاولة مرة أخرى.';
}

const isAllowedImageFile = (file: File): boolean => {
  if (file.type && file.type.startsWith('image/')) return true;
  const lower = (file.name || '').toLowerCase();
  return /\.(png|jpe?g|webp|gif|svg|bmp|avif|heic|heif)$/i.test(lower);
};

export async function compressImageFile(
  file: File,
  options?: {
    maxSide?: number;
    quality?: number;
    maxFileSizeMB?: number;
    maxOutputKB?: number;
    preserveAlpha?: boolean;
  }
): Promise<CompressedImageResult> {
  const originalBytes = file.size || 0;
  const maxFileSizeMB = options?.maxFileSizeMB ?? 8;
  const maxSide = options?.maxSide ?? 320;
  const initialQuality = options?.quality ?? 0.82;
  const maxOutputKB = options?.maxOutputKB ?? 65;

  if (!isAllowedImageFile(file)) {
    return {
      ok: false,
      originalBytes,
      errorMessage: 'يرجى اختيار ملف صورة صالح (PNG أو JPG أو WebP أو SVG).',
    };
  }

  if (originalBytes > maxFileSizeMB * 1024 * 1024) {
    return {
      ok: false,
      originalBytes,
      errorMessage: `حجم الصورة (${formatBytesArabic(originalBytes)}) يتجاوز الحد المسموح (${maxFileSizeMB} م.ب). يرجى اختيار صورة أصغر.`,
    };
  }

  const rawDataUrl = await new Promise<{ ok: boolean; value?: string; error?: string }>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve({ ok: true, value: String(reader.result || '') });
    reader.onerror = () =>
      resolve({
        ok: false,
        error: formatPermissionOrFileError(reader.error, 'media'),
      });
    reader.onabort = () =>
      resolve({
        ok: false,
        error: 'تم إلغاء تحميل الصورة قبل اكتمالها.',
      });
    try {
      reader.readAsDataURL(file);
    } catch (err) {
      resolve({
        ok: false,
        error: formatPermissionOrFileError(err, 'media'),
      });
    }
  });

  if (!rawDataUrl.ok || !rawDataUrl.value) {
    return {
      ok: false,
      originalBytes,
      errorMessage: rawDataUrl.error || formatPermissionOrFileError(null, 'media'),
    };
  }

  const sourceUrl = rawDataUrl.value;

  if (file.type === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    if (sourceUrl.length > 140000) {
      return {
        ok: false,
        originalBytes,
        errorMessage: 'ملف SVG كبير جداً — يرجى استخدام شعار SVG مبسط أو صورة PNG/JPG.',
      };
    }
    return {
      ok: true,
      dataUrl: sourceUrl,
      originalBytes,
      compressedBytes: sourceUrl.length,
      mimeType: 'image/svg+xml',
    };
  }

  const img = await new Promise<HTMLImageElement | null>((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = sourceUrl;
  });

  if (!img) {
    return {
      ok: false,
      originalBytes,
      errorMessage:
        'تعذر فك ترميز الصورة المختارة على هذا الجهاز (قد تكون الصيغة غير مدعومة). جرّب صورة PNG أو JPG.',
    };
  }

  try {
    let currentSide = maxSide;
    let outputDataUrl = sourceUrl;
    const preferPng = Boolean(options?.preserveAlpha && file.type === 'image/png');
    const mimeCandidates: Array<'image/webp' | 'image/jpeg' | 'image/png'> = preferPng
      ? ['image/png', 'image/webp', 'image/jpeg']
      : ['image/webp', 'image/jpeg'];

    const renderAt = (sideLimit: number, mime: string, q: number): string => {
      const scale = Math.min(1, sideLimit / Math.max(1, img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return sourceUrl;
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
      }
      ctx.drawImage(img, 0, 0, width, height);
      const encoded = canvas.toDataURL(mime, q);
      if (mime === 'image/webp' && !encoded.startsWith('data:image/webp')) {
        return canvas.toDataURL('image/jpeg', q);
      }
      return encoded;
    };

    let chosenMime = mimeCandidates[0];
    for (const mime of mimeCandidates) {
      let quality = initialQuality;
      let side = currentSide;
      for (let attempt = 0; attempt < 4; attempt++) {
        const encoded = renderAt(side, mime, quality);
        outputDataUrl = encoded;
        chosenMime = encoded.startsWith('data:image/jpeg')
          ? 'image/jpeg'
          : encoded.startsWith('data:image/png')
          ? 'image/png'
          : 'image/webp';
        const estimatedBytes = Math.round((encoded.length * 3) / 4);
        if (estimatedBytes <= maxOutputKB * 1024) {
          return {
            ok: true,
            dataUrl: encoded,
            originalBytes,
            compressedBytes: estimatedBytes,
            mimeType: chosenMime,
          };
        }
        quality = Math.max(0.56, quality - 0.1);
        side = Math.max(140, Math.round(side * 0.8));
      }
      currentSide = maxSide;
    }

    const finalEstimatedBytes = Math.round((outputDataUrl.length * 3) / 4);
    return {
      ok: true,
      dataUrl: outputDataUrl,
      originalBytes,
      compressedBytes: finalEstimatedBytes,
      mimeType: chosenMime,
    };
  } catch (err) {
    return {
      ok: false,
      originalBytes,
      errorMessage: formatPermissionOrFileError(err, 'media'),
    };
  }
}

export async function readTextFileSafely(
  file: File,
  options?: { allowedExtensions?: string[]; maxSizeMB?: number }
): Promise<TextFileReadResult> {
  const maxSizeMB = options?.maxSizeMB ?? 15;
  const lowerName = (file.name || '').toLowerCase();

  if (options?.allowedExtensions && options.allowedExtensions.length > 0) {
    const matchesExt = options.allowedExtensions.some((ext) =>
      lowerName.endsWith(ext.toLowerCase())
    );
    const matchesJson =
      options.allowedExtensions.includes('.json') &&
      file.type.toLowerCase().includes('json');
    const matchesCsv =
      (options.allowedExtensions.includes('.csv') || options.allowedExtensions.includes('.txt')) &&
      (file.type.toLowerCase().includes('csv') || file.type.toLowerCase().includes('text'));

    if (!matchesExt && !matchesJson && !matchesCsv) {
      return {
        ok: false,
        errorMessage: `صيغة الملف غير مدعومة (${file.name}). الصيغ المطلوبة: ${options.allowedExtensions.join(' أو ')}.`,
      };
    }
  }

  if ((file.size || 0) > maxSizeMB * 1024 * 1024) {
    return {
      ok: false,
      errorMessage: `حجم الملف (${formatBytesArabic(file.size)}) يتجاوز الحد المسموح (${maxSizeMB} م.ب).`,
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve({ ok: true, text: String(reader.result || '') });
    };
    reader.onerror = () => {
      resolve({
        ok: false,
        errorMessage: formatPermissionOrFileError(reader.error, 'files'),
      });
    };
    reader.onabort = () => {
      resolve({
        ok: false,
        errorMessage: 'تم إيقاف قراءة الملف قبل اكتمالها.',
      });
    };
    try {
      reader.readAsText(file);
    } catch (err) {
      resolve({
        ok: false,
        errorMessage: formatPermissionOrFileError(err, 'files'),
      });
    }
  });
}

export function triggerSafeFileDownload(
  content: Blob | string,
  fileName: string,
  mimeType = 'application/octet-stream'
): { ok: boolean; errorMessage?: string } {
  try {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.rel = 'noopener';
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    // Delayed revoke ensures Android Chrome/TWA finishes handing the blob URL to the Download Manager
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      errorMessage: formatPermissionOrFileError(err, 'files'),
    };
  }
}

export async function copyTextSafely(
  text: string
): Promise<{ ok: boolean; errorMessage?: string }> {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return { ok: true };
    }
  } catch (err) {
    // Try textarea fallback before returning permission guidance
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.setAttribute('readonly', '');
      el.style.position = 'fixed';
      el.style.opacity = '0';
      document.body.appendChild(el);
      el.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(el);
      if (copied) return { ok: true };
    } catch {
      // fall through
    }
    return { ok: false, errorMessage: formatPermissionOrFileError(err, 'clipboard') };
  }

  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(el);
    if (copied) return { ok: true };
  } catch (err) {
    return { ok: false, errorMessage: formatPermissionOrFileError(err, 'clipboard') };
  }

  return {
    ok: false,
    errorMessage: formatPermissionOrFileError(new DOMException('Clipboard unavailable', 'NotAllowedError'), 'clipboard'),
  };
}
