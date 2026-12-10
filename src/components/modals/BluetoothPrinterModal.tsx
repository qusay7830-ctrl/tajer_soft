import React, { useState } from 'react';
import {
  X,
  Bluetooth,
  BluetoothConnected,
  Printer,
  CheckCircle2,
  AlertCircle,
  Unplug,
  Smartphone,
  Receipt,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThermalPaperWidth } from '../../types';
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getConnectedPrinterState,
  getSavedPrinterPrefs,
  isWebBluetoothSupported,
  printViaBluetooth,
  savePrinterPrefs,
} from '../../utils/bluetoothPrinter';

export const BluetoothPrinterModal: React.FC = () => {
  const { modalState, closeModal, storeSettings } = useApp();
  const initialPrefs = getSavedPrinterPrefs();

  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(initialPrefs.paperWidth);
  const [printerState, setPrinterState] = useState(() => getConnectedPrinterState());
  const [isConnecting, setIsConnecting] = useState(false);
  const [isPrintingTest, setIsPrintingTest] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);

  if (!modalState.bluetoothPrinter) return null;

  const btSupported = isWebBluetoothSupported();

  const handlePaperChange = (width: ThermalPaperWidth) => {
    setPaperWidth(width);
    savePrinterPrefs(width);
    setPrinterState(getConnectedPrinterState());
  };

  const handleConnect = async () => {
    setIsConnecting(true);
    setStatusMessage(null);
    const res = await connectBluetoothPrinter(paperWidth);
    setIsConnecting(false);
    setPrinterState(getConnectedPrinterState());
    setStatusMessage({
      type: res.ok ? 'success' : 'info',
      text: res.message,
    });
  };

  const handleDisconnect = () => {
    disconnectBluetoothPrinter();
    setPrinterState(getConnectedPrinterState());
    setStatusMessage({
      type: 'info',
      text: 'تم فصل طابعة البلوتوث الحرارية.',
    });
  };

  const handleTestPrint = async () => {
    setIsPrintingTest(true);
    setStatusMessage(null);
    const result = await printViaBluetooth({
      storeName: storeSettings.storeName || 'تاجر سوفت ERP',
      storePhone: storeSettings.phone,
      vatNumber: storeSettings.vatNumber,
      docTitle: 'اختبار الطابعة الحرارية',
      docNumber: 'TEST-001',
      date: new Date().toISOString().split('T')[0],
      partyLabel: 'مقاس الورق',
      partyName: paperWidth,
      lines: [
        { label: 'صنف تجريبي 1', qty: 2, price: 500, total: 1000 },
        { label: 'صنف تجريبي 2', qty: 1, price: 250, total: 250 },
      ],
      totalAmount: 1250,
      currencyLabel: 'يمني',
      footerNote: storeSettings.invoiceFooterNote,
      paperWidth,
    });
    setIsPrintingTest(false);

    if (result.ok) {
      setStatusMessage({ type: 'success', text: result.message });
    } else {
      setStatusMessage({ type: 'info', text: result.message });
      setTimeout(() => {
        window.print();
      }, 300);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
              {printerState.connected ? (
                <BluetoothConnected className="w-5 h-5" />
              ) : (
                <Bluetooth className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                الطابعة الحرارية عبر البلوتوث (POS)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                الطباعة السريعة للفواتير والسندات بمقاس 58mm و 80mm
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => closeModal('bluetoothPrinter')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto max-h-[75vh]">
          {/* Connection Status Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  printerState.connected
                    ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-500 dark:text-slate-300'
                }`}
              >
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {printerState.connected
                    ? `متصلة بـ: ${printerState.deviceName}`
                    : 'لا توجد طابعة بلوتوث مقترنة حالياً'}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  {btSupported
                    ? 'Web Bluetooth مدعوم على هذا المتصفح'
                    : 'طباعة حرارية عبر المتصفح (58/80mm) مفعلة تلقائياً'}
                </div>
              </div>
            </div>

            {printerState.connected ? (
              <button
                type="button"
                onClick={handleDisconnect}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-300 font-bold hover:bg-rose-100 transition-colors cursor-pointer shrink-0"
              >
                <Unplug className="w-3.5 h-3.5" />
                <span>فصل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnect}
                disabled={isConnecting}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-white font-bold shadow-xs transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span>{isConnecting ? 'جارِ البحث...' : 'بحث وإقران'}</span>
              </button>
            )}
          </div>

          {/* Paper Size Selector */}
          <div className="space-y-2">
            <label className="block font-bold text-slate-700 dark:text-slate-300">
              مقاس رول الورق الحراري المعتمد:
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(['58mm', '80mm'] as ThermalPaperWidth[]).map((size) => {
                const isSelected = paperWidth === size;
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => handlePaperChange(size)}
                    className={`p-3.5 rounded-xl border-2 text-right transition-all cursor-pointer ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40'
                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-mono font-black text-sm text-slate-900 dark:text-white">
                        {size}
                      </span>
                      {isSelected && <CheckCircle2 className="w-4 h-4 text-sky-600" />}
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {size === '58mm'
                        ? 'الطابعات المحمولة الصغيرة (ميداني)'
                        : 'طابعات الكاشير القياسية (مكتب / معرض)'}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Thermal Preview Box */}
          <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col items-center">
            <div className="text-[11px] font-bold text-slate-500 mb-2 flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-sky-600" />
              <span>معاينة عرض الإيصال الحراري ({paperWidth})</span>
            </div>
            <div
              className={`bg-white text-slate-950 p-3 rounded-lg border border-slate-300 font-mono text-[11px] space-y-1.5 transition-all ${
                paperWidth === '58mm' ? 'w-[220px]' : 'w-[300px]'
              }`}
            >
              <div className="text-center font-sans font-black text-xs border-b border-dashed border-slate-400 pb-1">
                {storeSettings.storeName || 'تاجر سوفت ERP'}
              </div>
              <div className="flex justify-between">
                <span>فاتورة رقم: #102</span>
                <span>{paperWidth}</span>
              </div>
              <div className="border-t border-dashed border-slate-300 pt-1 space-y-0.5">
                <div className="flex justify-between">
                  <span>صنف تجريبي × 2</span>
                  <span className="font-bold">1,000</span>
                </div>
                <div className="flex justify-between">
                  <span>منتج إضافي × 1</span>
                  <span className="font-bold">250</span>
                </div>
              </div>
              <div className="border-t border-slate-800 pt-1 flex justify-between font-black">
                <span>الإجمالي:</span>
                <span>1,250 يمني</span>
              </div>
            </div>
          </div>

          {statusMessage && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                statusMessage.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                  : statusMessage.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                  : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{statusMessage.text}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleTestPrint}
            disabled={isPrintingTest}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 hover:bg-slate-800 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            <span>{isPrintingTest ? 'جارِ الإرسال...' : 'طباعة إيصال تجريبي'}</span>
          </button>

          <button
            type="button"
            onClick={() => closeModal('bluetoothPrinter')}
            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
