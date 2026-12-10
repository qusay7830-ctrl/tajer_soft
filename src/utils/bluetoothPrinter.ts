import { ThermalPaperWidth } from '../types';

export interface PrintableThermalLine {
  label: string;
  qty?: number;
  price?: number;
  total: number;
}

export interface ThermalPrintPayload {
  storeName: string;
  storePhone?: string;
  storeAddress?: string;
  vatNumber?: string;
  docTitle: string;
  docNumber: string;
  date: string;
  partyLabel: string;
  partyName: string;
  lines: PrintableThermalLine[];
  discount?: number;
  otherFees?: number;
  totalAmount: number;
  currencyLabel: string;
  tafqeetText?: string;
  balanceNote?: string;
  footerNote?: string;
  paperWidth: ThermalPaperWidth;
}

export interface BluetoothPrinterState {
  connected: boolean;
  deviceName: string | null;
  paperWidth: ThermalPaperWidth;
}

const PRINTER_STORAGE_KEY = 'tajer_bt_printer_prefs';

const KNOWN_PRINTER_SERVICES = [
  '000018f0-0000-1000-8000-00805f9b34fb',
  'e7810a71-73ae-499d-8c15-faa9aef0c3f2',
  '49535343-fe7d-4ae5-8fa9-9fafd205e455',
  '0000ff00-0000-1000-8000-00805f9b34fb',
  '0000ae30-0000-1000-8000-00805f9b34fb',
];

let activeDevice: any = null;
let activeCharacteristic: any = null;

export function getSavedPrinterPrefs(): { paperWidth: ThermalPaperWidth; lastDeviceName: string | null } {
  try {
    const raw = localStorage.getItem(PRINTER_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        paperWidth: parsed.paperWidth === '58mm' ? '58mm' : '80mm',
        lastDeviceName: parsed.lastDeviceName || null,
      };
    }
  } catch {
    // ignore
  }
  return { paperWidth: '80mm', lastDeviceName: null };
}

export function savePrinterPrefs(paperWidth: ThermalPaperWidth, lastDeviceName?: string | null) {
  try {
    const prev = getSavedPrinterPrefs();
    localStorage.setItem(
      PRINTER_STORAGE_KEY,
      JSON.stringify({
        paperWidth,
        lastDeviceName: lastDeviceName !== undefined ? lastDeviceName : prev.lastDeviceName,
      })
    );
  } catch {
    // ignore
  }
}

export function isWebBluetoothSupported(): boolean {
  return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
}

export function getConnectedPrinterState(): BluetoothPrinterState {
  const prefs = getSavedPrinterPrefs();
  const isConnected = Boolean(activeDevice?.gatt?.connected && activeCharacteristic);
  return {
    connected: isConnected,
    deviceName: isConnected ? activeDevice.name || prefs.lastDeviceName || 'طابعة حرارية BLE' : null,
    paperWidth: prefs.paperWidth,
  };
}

export async function connectBluetoothPrinter(
  paperWidth: ThermalPaperWidth = '80mm'
): Promise<{ ok: boolean; deviceName?: string; message: string }> {
  savePrinterPrefs(paperWidth);

  if (!isWebBluetoothSupported()) {
    return {
      ok: false,
      message:
        'متصفح هذا الجهاز لا يدعم Web Bluetooth مباشرة — سيتم استخدام طباعة المتصفح الحرارية (58/80mm).',
    };
  }

  try {
    const bt = (navigator as any).bluetooth;
    const device = await bt.requestDevice({
      acceptAllDevices: true,
      optionalServices: KNOWN_PRINTER_SERVICES,
    });

    if (!device || !device.gatt) {
      return { ok: false, message: 'لم يتم تحديد طابعة بلوتوث صالحة.' };
    }

    const server = await device.gatt.connect();
    let writableChar: any = null;

    for (const serviceUuid of KNOWN_PRINTER_SERVICES) {
      try {
        const service = await server.getPrimaryService(serviceUuid);
        const chars = await service.getCharacteristics();
        for (const ch of chars) {
          if (ch.properties?.write || ch.properties?.writeWithoutResponse) {
            writableChar = ch;
            break;
          }
        }
        if (writableChar) break;
      } catch {
        // try next UUID
      }
    }

    if (!writableChar) {
      try {
        const allServices = await server.getPrimaryServices();
        for (const srv of allServices) {
          const chars = await srv.getCharacteristics();
          for (const ch of chars) {
            if (ch.properties?.write || ch.properties?.writeWithoutResponse) {
              writableChar = ch;
              break;
            }
          }
          if (writableChar) break;
        }
      } catch {
        // ignore
      }
    }

    if (!writableChar) {
      device.gatt.disconnect();
      return {
        ok: false,
        message: 'تم الاقتران بالجهاز لكنه لا يحتوي على قناة كتابة ESC/POS متوافقة.',
      };
    }

    activeDevice = device;
    activeCharacteristic = writableChar;
    const deviceName = device.name || 'طابعة حرارية بلوتوث';
    savePrinterPrefs(paperWidth, deviceName);

    device.addEventListener?.('gattserverdisconnected', () => {
      activeCharacteristic = null;
    });

    return {
      ok: true,
      deviceName,
      message: `تم الاتصال بالطابعة الحرارية (${deviceName}) بمقاس ${paperWidth} بنجاح.`,
    };
  } catch (err: any) {
    const msg = err?.message || '';
    if (err?.name === 'NotFoundError' || msg.includes('User cancelled')) {
      return { ok: false, message: 'تم إلغاء اختيار طابعة البلوتوث.' };
    }
    return {
      ok: false,
      message: msg || 'تعذر الاتصال بطابعة البلوتوث. تأكد من تشغيل البلوتوث وإقران الطابعة.',
    };
  }
}

export function disconnectBluetoothPrinter(): void {
  try {
    if (activeDevice?.gatt?.connected) {
      activeDevice.gatt.disconnect();
    }
  } catch {
    // ignore
  }
  activeDevice = null;
  activeCharacteristic = null;
}

export function buildEscPosReceiptText(payload: ThermalPrintPayload): string {
  const cols = payload.paperWidth === '58mm' ? 32 : 46;
  const divider = '-'.repeat(cols);
  const lines: string[] = [];

  lines.push(payload.storeName);
  if (payload.storePhone) lines.push(`TEL: ${payload.storePhone}`);
  if (payload.vatNumber) lines.push(`VAT: ${payload.vatNumber}`);
  lines.push(divider);
  lines.push(`[ ${payload.docTitle} ]`);
  lines.push(`No: ${payload.docNumber}`);
  lines.push(`Date: ${payload.date}`);
  lines.push(`${payload.partyLabel}: ${payload.partyName}`);
  lines.push(divider);

  payload.lines.forEach((ln) => {
    lines.push(ln.label);
    if (typeof ln.qty === 'number' && typeof ln.price === 'number') {
      lines.push(`  ${ln.qty} x ${ln.price.toLocaleString('en-US')} = ${ln.total.toLocaleString('en-US')}`);
    } else {
      lines.push(`  ${ln.total.toLocaleString('en-US')} ${payload.currencyLabel}`);
    }
  });

  lines.push(divider);
  if (payload.discount) {
    lines.push(`Discount: ${payload.discount.toLocaleString('en-US')} ${payload.currencyLabel}`);
  }
  if (payload.otherFees) {
    lines.push(`Other Fees: ${payload.otherFees.toLocaleString('en-US')} ${payload.currencyLabel}`);
  }
  lines.push(`TOTAL: ${payload.totalAmount.toLocaleString('en-US')} ${payload.currencyLabel}`);
  if (payload.tafqeetText) {
    lines.push(payload.tafqeetText);
  }
  if (payload.balanceNote) {
    lines.push(payload.balanceNote);
  }
  lines.push(divider);
  if (payload.footerNote) {
    lines.push(payload.footerNote);
  }
  lines.push('* Tajer Soft POS *');
  lines.push('\n\n');

  return lines.join('\n');
}

export function buildEscPosBuffer(payload: ThermalPrintPayload): Uint8Array {
  const encoder = new TextEncoder();
  const initCmd = [0x1b, 0x40]; // ESC @ Initialize
  const alignCenter = [0x1b, 0x61, 0x01]; // Center align
  const feedAndCut = [0x1b, 0x64, 0x04, 0x1d, 0x56, 0x00]; // Feed 4 lines + Full Cut
  const bodyBytes = Array.from(encoder.encode(buildEscPosReceiptText(payload)));
  return new Uint8Array([...initCmd, ...alignCenter, ...bodyBytes, ...feedAndCut]);
}

export async function printViaBluetooth(
  payload: ThermalPrintPayload
): Promise<{ ok: boolean; via: 'bluetooth' | 'fallback'; message: string }> {
  if (!activeCharacteristic || !activeDevice?.gatt?.connected) {
    return {
      ok: false,
      via: 'fallback',
      message: 'لا توجد طابعة بلوتوث مقترنة حالياً — سيتم فتح الطباعة الحرارية المباشرة.',
    };
  }

  try {
    const buffer = buildEscPosBuffer(payload);
    const chunkSize = 100;
    for (let offset = 0; offset < buffer.length; offset += chunkSize) {
      const slice = buffer.slice(offset, offset + chunkSize);
      if (activeCharacteristic.properties?.writeWithoutResponse && activeCharacteristic.writeValueWithoutResponse) {
        await activeCharacteristic.writeValueWithoutResponse(slice);
      } else {
        await activeCharacteristic.writeValue(slice);
      }
    }
    return {
      ok: true,
      via: 'bluetooth',
      message: `تم إرسال المستند إلى طابعة البلوتوث (${activeDevice.name || payload.paperWidth}) بنجاح.`,
    };
  } catch (err: any) {
    return {
      ok: false,
      via: 'fallback',
      message: err?.message || 'تعذر الإرسال عبر البلوتوث، جارِ التحويل للطباعة الحرارية القياسية.',
    };
  }
}
