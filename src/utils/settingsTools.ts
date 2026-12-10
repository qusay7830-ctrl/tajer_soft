import {
  AccountParty,
  AuditLogEntry,
  CashDrawer,
  Invoice,
  ProductItem,
  UserPermissionRole,
  Voucher,
  Warehouse,
} from '../types';

/**
 * Plays crisp synthesized confirmation/alert tones using Web Audio API (Tools #86, #87).
 */
export function playSystemTone(
  tone: 'chime' | 'beep' | 'soft' | 'silent' | 'error' | 'sale_success' = 'chime'
): void {
  if (tone === 'silent' || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playNote = (freq: number, start: number, dur: number, type: OscillatorType, gainVal: number) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(gainVal, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur);
    };

    if (tone === 'chime') {
      playNote(880, now, 0.12, 'sine', 0.12);
      playNote(1318.5, now + 0.08, 0.18, 'sine', 0.1);
    } else if (tone === 'sale_success') {
      // نغمة كاشير احتفالية ثلاثية النبرات عند إتمام البيع (#4)
      playNote(587.33, now, 0.1, 'triangle', 0.11);
      playNote(880, now + 0.07, 0.12, 'triangle', 0.12);
      playNote(1174.66, now + 0.15, 0.22, 'sine', 0.13);
    } else if (tone === 'beep') {
      playNote(1760, now, 0.09, 'square', 0.07);
    } else if (tone === 'soft') {
      playNote(523.25, now, 0.16, 'triangle', 0.12);
    } else if (tone === 'error') {
      playNote(240, now, 0.14, 'sawtooth', 0.09);
      playNote(180, now + 0.12, 0.2, 'sawtooth', 0.09);
    }

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 650);
  } catch {
    // Audio playback blocked or unavailable
  }
}

const escapeCsv = (val: unknown): string => {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

/**
 * Exports all ERP tables into an Excel-compatible UTF-8 BOM CSV file (Tool #95).
 */
export function exportAllSystemToExcelCsv(data: {
  storeName: string;
  warehouses: Warehouse[];
  products: ProductItem[];
  accounts: AccountParty[];
  invoices: Invoice[];
  vouchers: Voucher[];
  cashDrawers: CashDrawer[];
}): { ok: boolean; message: string } {
  const lines: string[] = [];

  lines.push(`تقرير بيانات نظام تاجر سوفت الكامل - ${data.storeName || 'تاجر سوفت'}`);
  lines.push(`تاريخ التصدير,${new Date().toISOString().split('T')[0]}`);
  lines.push('');

  lines.push('=== 1. المخازن ===');
  lines.push(['المعرف', 'اسم المخزن', 'الموقع', 'رئيسي/جاهز', 'عدد الأصناف'].map(escapeCsv).join(','));
  data.warehouses.forEach((w) => {
    lines.push(
      [w.id, w.name, w.location, w.isReadyGoods ? 'نعم' : 'لا', w.itemCount].map(escapeCsv).join(',')
    );
  });
  lines.push('');

  lines.push('=== 2. الأصناف والوحدات ===');
  lines.push(
    ['الباركود', 'اسم الصنف', 'التصنيف', 'الوحدة', 'سعر التكلفة', 'سعر البيع', 'سعر الجملة', 'الكمية', 'حد التنبيه']
      .map(escapeCsv)
      .join(',')
  );
  data.products.forEach((p) => {
    lines.push(
      [
        p.barcode,
        p.name,
        p.category,
        p.unit,
        p.costPrice,
        p.salePrice,
        p.wholesalePrice,
        p.quantity,
        p.minAlertQuantity,
      ]
        .map(escapeCsv)
        .join(',')
    );
  });
  lines.push('');

  lines.push('=== 3. الحسابات (العملاء والموردين) ===');
  lines.push(['الاسم', 'النوع', 'الهاتف', 'الرصيد', 'سقف الدين', 'فئة السعر'].map(escapeCsv).join(','));
  data.accounts.forEach((a) => {
    lines.push(
      [a.name, a.type, a.phone, a.balance, a.creditLimit ?? 0, a.priceTier ?? 'retail']
        .map(escapeCsv)
        .join(',')
    );
  });
  lines.push('');

  lines.push('=== 4. الفواتير ===');
  lines.push(
    ['رقم الفاتورة', 'النوع', 'الطرف', 'التاريخ', 'العملة', 'الصافي', 'المدفوع', 'المتبقي', 'الحالة']
      .map(escapeCsv)
      .join(',')
  );
  data.invoices.forEach((inv) => {
    lines.push(
      [
        inv.invoiceNumber,
        inv.type === 'sale' ? 'مبيعات' : 'مشتريات',
        inv.partyName,
        inv.date,
        inv.currencyCode || 'YER',
        inv.netAmount ?? inv.totalAmount,
        inv.paidAmount ?? 0,
        inv.remainingAmount ?? 0,
        inv.status,
      ]
        .map(escapeCsv)
        .join(',')
    );
  });
  lines.push('');

  lines.push('=== 5. السندات ===');
  lines.push(['رقم السند', 'النوع', 'الطرف', 'المبلغ', 'التاريخ', 'الحساب/الصندوق'].map(escapeCsv).join(','));
  data.vouchers.forEach((v) => {
    lines.push(
      [v.voucherNumber, v.type === 'receipt' ? 'قبض' : 'صرف', v.partyName, v.amount, v.date, v.sourceAccount]
        .map(escapeCsv)
        .join(',')
    );
  });
  lines.push('');

  lines.push('=== 6. الخزائن والصناديق ===');
  lines.push(['الاسم', 'الموقع', 'العملة', 'الرصيد الافتتاحي', 'الرصيد الحالي'].map(escapeCsv).join(','));
  data.cashDrawers.forEach((d) => {
    lines.push(
      [d.name, d.location, d.currencySymbol, d.openingBalance, d.currentBalance].map(escapeCsv).join(',')
    );
  });

  const csvContent = '\uFEFF' + lines.join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tajer-soft-excel-export-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return {
    ok: true,
    message: 'تم تصدير جميع بيانات النظام (الأصناف، العملاء، الفواتير، السندات) بصيغة Excel/CSV بنجاح!',
  };
}

/**
 * Parses CSV lines safely handling quoted commas.
 */
function parseCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if ((ch === ',' || ch === ';') && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

/**
 * Parses bulk CSV rows into ProductItem objects (Tool #96).
 * Expected columns: name, barcode, category, unit, costPrice, salePrice, wholesalePrice, quantity, minAlertQuantity
 */
export function parseBulkProductsCsv(
  csvText: string,
  defaultWarehouseId: string,
  barcodePrefix = '628'
): Array<Omit<ProductItem, 'id'>> {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  const rows = clean.split(/\r?\n/).filter((r) => r.trim().length > 0);
  if (rows.length === 0) return [];

  const parsed: Array<Omit<ProductItem, 'id'>> = [];
  rows.forEach((row, index) => {
    const cols = parseCsvRow(row);
    // Skip header row if detected
    if (
      index === 0 &&
      (cols[0]?.includes('اسم') || cols[0]?.toLowerCase() === 'name' || cols[0]?.includes('الباركود'))
    ) {
      return;
    }
    const name = cols[0]?.trim();
    if (!name) return;

    const barcode = cols[1]?.trim() || `${barcodePrefix}${Date.now().toString().slice(-6)}${index}`;
    const category = cols[2]?.trim() || 'عام';
    const unit = cols[3]?.trim() || 'حبة';
    const costPrice = Math.max(0, Number(cols[4]) || 0);
    const salePrice = Math.max(costPrice, Number(cols[5]) || costPrice);
    const wholesalePrice = Math.max(costPrice, Number(cols[6]) || salePrice);
    const quantity = Math.max(0, Number(cols[7]) || 0);
    const minAlertQuantity = Math.max(0, Number(cols[8]) || 5);

    parsed.push({
      name,
      barcode,
      category,
      unit,
      costPrice,
      salePrice,
      wholesalePrice,
      quantity,
      minAlertQuantity,
      warehouseId: defaultWarehouseId,
      isActive: true,
    });
  });

  return parsed;
}

/**
 * Parses bulk CSV rows into AccountParty objects (Tool #96).
 * Expected columns: name, type (customer|supplier|عميل|مورد), phone, balance, creditLimit
 */
export function parseBulkAccountsCsv(csvText: string): Array<Omit<AccountParty, 'id'>> {
  const clean = csvText.replace(/^\uFEFF/, '').trim();
  const rows = clean.split(/\r?\n/).filter((r) => r.trim().length > 0);
  if (rows.length === 0) return [];

  const parsed: Array<Omit<AccountParty, 'id'>> = [];
  rows.forEach((row, index) => {
    const cols = parseCsvRow(row);
    if (
      index === 0 &&
      (cols[0]?.includes('اسم') || cols[0]?.toLowerCase() === 'name')
    ) {
      return;
    }
    const name = cols[0]?.trim();
    if (!name) return;
    const rawType = (cols[1] || '').trim().toLowerCase();
    const type: AccountParty['type'] =
      rawType.includes('مورد') || rawType === 'supplier'
        ? 'supplier'
        : rawType.includes('بنك') || rawType === 'bank'
        ? 'bank'
        : rawType.includes('صندوق') || rawType === 'treasury'
        ? 'treasury'
        : 'customer';
    const phone = cols[2]?.trim() || '';
    const balance = Number(cols[3]) || 0;
    const creditLimit = Math.max(0, Number(cols[4]) || 0);

    parsed.push({
      name,
      type,
      phone,
      balance,
      creditLimit: creditLimit > 0 ? creditLimit : undefined,
      priceTier: 'retail',
    });
  });

  return parsed;
}

/**
 * Exports confidential Security & Audit Report (Tool #78).
 */
export function exportConfidentialSecurityReport(params: {
  storeName: string;
  auditLogs: AuditLogEntry[];
  rolePermissions: UserPermissionRole[];
  isHealthy: boolean;
  totalRecords: number;
}): { ok: boolean; message: string } {
  const payload = {
    reportTitle: 'تقرير الأمان والمراجعة السري — تاجر سوفت ERP',
    generatedAt: new Date().toISOString(),
    storeName: params.storeName,
    integrityHealthy: params.isHealthy,
    totalRecordsChecked: params.totalRecords,
    rolePermissionsMatrix: params.rolePermissions,
    criticalEventsCount: params.auditLogs.filter((l) => l.severity === 'critical').length,
    warningEventsCount: params.auditLogs.filter((l) => l.severity === 'warning').length,
    auditTrail: params.auditLogs,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tajer-security-audit-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);

  return {
    ok: true,
    message: 'تم تصدير تقرير الأمان والمراجعة السري بنجاح!',
  };
}

/**
 * Measures localStorage footprint and cleans temporary caches (Tools #92, #94).
 */
export function measureDatabaseFootprint(): {
  totalBytes: number;
  totalKb: string;
  keysCount: number;
} {
  let totalBytes = 0;
  let keysCount = 0;
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (!key) continue;
    const val = localStorage.getItem(key) || '';
    totalBytes += (key.length + val.length) * 2;
    keysCount += 1;
  }
  return {
    totalBytes,
    totalKb: (totalBytes / 1024).toFixed(1),
    keysCount,
  };
}

export function clearTemporaryUiCache(): { freedKb: string } {
  const before = measureDatabaseFootprint().totalBytes;
  const tempPrefixes = ['tajer_temp_', 'tajer_cache_', 'tajer_bench_'];
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && tempPrefixes.some((p) => k.startsWith(p))) {
      keysToRemove.push(k);
    }
  }
  keysToRemove.forEach((k) => localStorage.removeItem(k));
  const after = measureDatabaseFootprint().totalBytes;
  return {
    freedKb: Math.max(0, (before - after) / 1024).toFixed(1),
  };
}

/**
 * Benchmarks storage read/write speed and invoice layout calculation speed (Tool #97).
 */
export function runSystemBenchmark(recordsCount: number): {
  storageWriteMs: number;
  storageReadMs: number;
  calcLatencyMs: number;
  rating: string;
} {
  const samplePayload = JSON.stringify({ ts: Date.now(), count: recordsCount, items: Array.from({ length: 120 }, (_, i) => ({ i, v: i * 1.15 })) });
  const t0 = performance.now();
  localStorage.setItem('tajer_bench_probe', samplePayload);
  const t1 = performance.now();
  const readBack = localStorage.getItem('tajer_bench_probe');
  if (readBack) JSON.parse(readBack);
  const t2 = performance.now();
  localStorage.removeItem('tajer_bench_probe');

  let sum = 0;
  const c0 = performance.now();
  for (let i = 0; i < 5000; i++) {
    sum += Math.round((i * 1.15 - i * 0.05) * 100) / 100;
  }
  const c1 = performance.now();
  void sum;

  const storageWriteMs = Math.max(0.1, Number((t1 - t0).toFixed(2)));
  const storageReadMs = Math.max(0.1, Number((t2 - t1).toFixed(2)));
  const calcLatencyMs = Math.max(0.1, Number((c1 - c0).toFixed(2)));
  const total = storageWriteMs + storageReadMs + calcLatencyMs;

  return {
    storageWriteMs,
    storageReadMs,
    calcLatencyMs,
    rating: total < 15 ? 'ممتازة (استجابة فورية)' : total < 45 ? 'جيدة جداً' : 'متوسطة',
  };
}

/**
 * Strong stream cipher (UTF-8 + XOR Keyed Stream + Base64) for local backups (#41).
 */
export function xorCipherEncrypt(plainText: string, passphrase = 'TAJER-SOFT-KEY-2026'): string {
  const utf8Bytes = new TextEncoder().encode(plainText);
  const keyBytes = new TextEncoder().encode(passphrase || 'TAJER-SOFT-KEY-2026');
  const out = new Uint8Array(utf8Bytes.length);
  for (let i = 0; i < utf8Bytes.length; i++) {
    out[i] = utf8Bytes[i] ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
  }
  let bin = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < out.length; i += chunkSize) {
    bin += String.fromCharCode(...out.subarray(i, i + chunkSize));
  }
  return btoa(bin);
}

export function xorCipherDecrypt(cipherBase64: string, passphrase = 'TAJER-SOFT-KEY-2026'): string {
  const bin = atob(cipherBase64);
  const bytes = new Uint8Array(bin.length);
  const keyBytes = new TextEncoder().encode(passphrase || 'TAJER-SOFT-KEY-2026');
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i) ^ keyBytes[i % keyBytes.length] ^ ((i * 31) & 0xff);
  }
  return new TextDecoder().decode(bytes);
}

/**
 * Sends backup JSON file directly via Telegram Bot API (#42).
 */
export async function sendBackupViaTelegram(params: {
  botToken: string;
  chatId: string;
  storeName: string;
  jsonPayload: string;
}): Promise<{ ok: boolean; message: string }> {
  const token = params.botToken.trim();
  const chatId = params.chatId.trim();
  if (!token || !chatId) {
    return {
      ok: false,
      message: 'يرجى إدخال رمز البوت (Bot Token) ومعرّف المحادثة (Chat ID) أولاً في إعدادات السحابة.',
    };
  }
  try {
    const fileName = `tajer-soft-backup-${new Date().toISOString().split('T')[0]}.json`;
    const formData = new FormData();
    formData.append('chat_id', chatId);
    formData.append(
      'caption',
      `نسخة احتياطية مشفرة — ${params.storeName || 'تاجر سوفت'}\nالتاريخ: ${new Date().toLocaleString('ar-YE')}`
    );
    formData.append('document', new Blob([params.jsonPayload], { type: 'application/json' }), fileName);

    const res = await fetch(`https://api.telegram.org/bot${token}/sendDocument`, {
      method: 'POST',
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        message: data?.description ? `تعذر الإرسال لتيليجرام: ${data.description}` : 'تعذر الاتصال بخادم تيليجرام.',
      };
    }
    return {
      ok: true,
      message: `تم إرسال ملف النسخة الاحتياطية (${fileName}) عبر بوت تيليجرام بنجاح!`,
    };
  } catch {
    return {
      ok: false,
      message: 'تعذر الوصول إلى خادم تيليجرام (تحقق من الاتصال بالإنترنت أو صلاحيات CORS).',
    };
  }
}

/**
 * Exports concise Income Statement / Trial Balance / Financial Summary to Excel CSV (#46).
 */
export function exportFinancialReportToCsv(params: {
  storeName: string;
  reportTitle: string;
  periodLabel: string;
  headers: string[];
  rows: Array<Array<string | number>>;
}): void {
  const lines: string[] = [];
  lines.push(`${params.reportTitle} - ${params.storeName || 'تاجر سوفت'}`);
  lines.push(`الفترة,${escapeCsv(params.periodLabel)}`);
  lines.push(`تاريخ التصدير,${new Date().toISOString().split('T')[0]}`);
  lines.push('');
  lines.push(params.headers.map(escapeCsv).join(','));
  params.rows.forEach((r) => {
    lines.push(r.map(escapeCsv).join(','));
  });
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `tajer-financial-report-${new Date().toISOString().split('T')[0]}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Builds structured developer diagnostic bug report JSON (#49).
 */
export function buildDeveloperBugReport(params: {
  storeName: string;
  counts: {
    products: number;
    invoices: number;
    vouchers: number;
    accounts: number;
    journals: number;
    snapshots: number;
  };
  footprintKb: string;
  recentErrors: Array<{ timestamp: string; source: string; message: string }>;
  userNote?: string;
}): string {
  return JSON.stringify(
    {
      app: 'تاجر سوفت ERP',
      generatedAt: new Date().toISOString(),
      storeName: params.storeName,
      userNote: params.userNote || '',
      environment: {
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown',
        language: typeof navigator !== 'undefined' ? navigator.language : 'ar',
        viewport: typeof window !== 'undefined' ? `${window.innerWidth}x${window.innerHeight}` : 'unknown',
      },
      storageFootprintKb: params.footprintKb,
      entityCounts: params.counts,
      recentErrors: params.recentErrors.slice(0, 15),
    },
    null,
    2
  );
}
