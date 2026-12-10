import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Camera,
  ScanLine,
  Volume2,
  VolumeX,
  FlipHorizontal,
  Check,
  Search,
  Sparkles,
  Barcode,
  Package,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem } from '../../types';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string, product?: ProductItem) => void;
  title?: string;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  onScan,
  title = 'قراءة الباركود عبر الكاميرا (Barcode Scanner)',
}) => {
  const { products, storeSettings } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [hasCamera, setHasCamera] = useState<boolean>(true);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(storeSettings.enableBarcodeSound ?? true);
  const [scannedFeedback, setScannedFeedback] = useState<string | null>(null);
  const [manualBarcode, setManualBarcode] = useState<string>('');

  // Play beep sound using Web Audio API
  const playBeep = () => {
    if (!soundEnabled) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        gain.gain.setValueAtTime(0.15, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.15);
      }
    } catch {
      // ignore
    }
  };

  // Start real camera stream
  useEffect(() => {
    if (!isOpen) {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
      return;
    }

    let isCancelled = false;

    const startCamera = async () => {
      try {
        setCameraError(null);
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: facingMode },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
            audio: false,
          });

          if (!isCancelled) {
            streamRef.current = stream;
            if (videoRef.current) {
              videoRef.current.srcObject = stream;
              videoRef.current.play().catch(() => {});
            }
            setHasCamera(true);
          }
        } else {
          setHasCamera(false);
          setCameraError('المتصفح لا يدعم الوصول المباشر لكاميرا الويب.');
        }
      } catch (err: any) {
        if (!isCancelled) {
          console.warn('Camera access error:', err);
          setHasCamera(false);
          setCameraError('لم يتم منح الإذن للكاميرا أو لا تتوفر كاميرا متصلة. يمكنك مسح الباركود السريع من القائمة أدناه.');
        }
      }
    };

    startCamera();

    return () => {
      isCancelled = true;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, facingMode]);

  if (!isOpen) return null;

  const handleApplyBarcode = (code: string) => {
    const trimmed = code.trim();
    if (!trimmed) return;

    playBeep();
    const matchedProduct = products.find(
      (p) =>
        p.barcode === trimmed ||
        p.additionalBarcodes?.includes(trimmed) ||
        p.units?.some((u) => u.barcode === trimmed) ||
        p.name.toLowerCase().includes(trimmed.toLowerCase())
    );

    setScannedFeedback(`تم مسح الباركود بنجاح: ${trimmed} ${matchedProduct ? `(${matchedProduct.name})` : ''}`);

    setTimeout(() => {
      onScan(trimmed, matchedProduct);
      onClose();
    }, 400);
  };

  const handleToggleCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col animate-in zoom-in-95">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white flex items-center gap-2">
                <span>{title}</span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                وجّه الكاميرا نحو باركود الصنف أو اختر باركود سريع لإدراجه فوراً
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled(!soundEnabled)}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                soundEnabled
                  ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-slate-700'
                  : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={soundEnabled ? 'صوت المسح مفعل' : 'صوت المسح مكتوم'}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleToggleCamera}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title="تبديل الكاميرا (أمامية / خلفية)"
            >
              <FlipHorizontal className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Camera Viewfinder Area */}
        <div className="relative bg-slate-950 aspect-video sm:h-64 flex items-center justify-center overflow-hidden">
          {hasCamera ? (
            <video
              ref={videoRef}
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="p-6 text-center text-slate-400 space-y-2">
              <Camera className="w-10 h-10 mx-auto text-slate-600" />
              <p className="text-xs">{cameraError || 'الكاميرا غير متاحة حالياً'}</p>
            </div>
          )}

          {/* Barcode Frame Overlay */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="relative w-64 h-36 border-2 border-emerald-500/80 rounded-2xl shadow-[0_0_0_9999px_rgba(0,0,0,0.5)] flex items-center justify-center overflow-hidden">
              {/* Corner accents */}
              <div className="absolute top-0 right-0 w-4 h-4 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
              <div className="absolute top-0 left-0 w-4 h-4 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
              <div className="absolute bottom-0 right-0 w-4 h-4 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />
              <div className="absolute bottom-0 left-0 w-4 h-4 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />

              {/* Animated Laser Scanning Line */}
              <div className="w-full h-0.5 bg-rose-500 shadow-[0_0_8px_#ef4444] animate-pulse" />

              <span className="absolute bottom-2 text-[10px] text-emerald-300 font-mono tracking-wider bg-slate-900/80 px-2 py-0.5 rounded">
                SCANNING BARCODE
              </span>
            </div>
          </div>

          {/* Scanned Feedback Toast Overlay */}
          {scannedFeedback && (
            <div className="absolute top-4 inset-x-4 bg-emerald-600 text-white p-2.5 rounded-xl text-center text-xs font-bold shadow-xl animate-in fade-in slide-in-from-top-2 flex items-center justify-center gap-2">
              <Check className="w-4 h-4" />
              <span>{scannedFeedback}</span>
            </div>
          )}
        </div>

        {/* Manual Barcode Input & Quick Click Section */}
        <div className="p-4 sm:p-5 space-y-4 text-xs">
          {/* Manual Input */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              أو إدخال رقم الباركود يدوياً:
            </label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Barcode className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={manualBarcode}
                  onChange={(e) => setManualBarcode(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleApplyBarcode(manualBarcode);
                    }
                  }}
                  placeholder="أدخل أرقام الباركود (مثال: 628100112345)..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold"
                />
              </div>
              <button
                type="button"
                onClick={() => handleApplyBarcode(manualBarcode)}
                className="px-4 py-2 font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl transition-all cursor-pointer whitespace-nowrap"
              >
                تطبيق الباركود
              </button>
            </div>
          </div>

          {/* Quick Barcode Simulation Buttons for System Products */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>محاكاة مسح الأصناف المسجلة بنقرة سريعة:</span>
              </span>
              <span className="text-[10px] text-slate-400">انقر للمسح الفوري</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-1">
              {products.slice(0, 6).map((prod) => (
                <button
                  key={prod.id}
                  type="button"
                  onClick={() => handleApplyBarcode(prod.barcode)}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 bg-slate-50 dark:bg-slate-800 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 transition-all text-right flex items-center justify-between cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 transition-colors">
                        {prod.name}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {prod.barcode}
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-600 bg-white dark:bg-slate-900 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 shadow-2xs">
                    مسح ⚡
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer text-xs"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
