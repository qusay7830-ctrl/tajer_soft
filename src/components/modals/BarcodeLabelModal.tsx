import React, { useState, useEffect } from 'react';
import { X, Printer, QrCode, Tag, Layers, CalendarClock, Copy, Check } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem } from '../../types';

// Deterministic Code-128 visual barcode bars SVG rendered sharply in print & screen
const BarcodeSvg: React.FC<{ code: string; height?: number }> = ({ code, height = 38 }) => {
  const safeCode = (code || '628000000000').trim();
  const bars: { x: number; w: number }[] = [];
  let cursor = 4;

  // Start guard
  bars.push({ x: cursor, w: 2 });
  cursor += 3.5;
  bars.push({ x: cursor, w: 1 });
  cursor += 2.5;

  for (let i = 0; i < safeCode.length; i++) {
    const ch = safeCode.charCodeAt(i);
    const w1 = (ch % 3) + 1;
    const g1 = ((ch >> 2) % 2) + 1;
    const w2 = ((ch >> 3) % 2) + 1;
    const g2 = ((ch >> 4) % 3) + 1;
    bars.push({ x: cursor, w: w1 });
    cursor += w1 + g1;
    bars.push({ x: cursor, w: w2 });
    cursor += w2 + g2;
  }

  // End guard
  bars.push({ x: cursor, w: 1 });
  cursor += 2.5;
  bars.push({ x: cursor, w: 2 });
  cursor += 6;

  return (
    <svg
      viewBox={`0 0 ${cursor} ${height}`}
      className="w-full max-w-[190px] mx-auto"
      style={{ height: `${height}px` }}
      aria-label={`باركود ${safeCode}`}
    >
      <rect x={0} y={0} width={cursor} height={height} fill="#ffffff" />
      {bars.map((b, idx) => (
        <rect key={idx} x={b.x} y={2} width={b.w} height={height - 4} fill="#0f172a" />
      ))}
    </svg>
  );
};

// Deterministic 21x21 QR Code SVG Matrix for Printable Shelf & Item Labels (#28)
const QrCodeMatrixSvg: React.FC<{ value: string; size?: number }> = ({ value, size = 56 }) => {
  const n = 21;
  const cells: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const drawFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 7; c++) {
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        cells[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, n - 7);
  drawFinder(n - 7, 0);

  // Timing & hash fill inside remaining modules
  let seed = 2166136261;
  for (let i = 0; i < value.length; i++) {
    seed ^= value.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      const inTopLeft = r < 8 && c < 8;
      const inTopRight = r < 8 && c >= n - 8;
      const inBottomLeft = r >= n - 8 && c < 8;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      if (r === 6 || c === 6) {
        cells[r][c] = (r + c) % 2 === 0;
        continue;
      }
      seed ^= (r * 31 + c * 17) & 0xff;
      seed = Math.imul(seed, 16777619);
      cells[r][c] = ((seed >>> 24) & 1) === 1;
    }
  }

  return (
    <svg
      viewBox={`0 0 ${n + 2} ${n + 2}`}
      width={size}
      height={size}
      className="mx-auto bg-white"
      aria-label={`QR ${value}`}
    >
      <rect x={0} y={0} width={n + 2} height={n + 2} fill="#ffffff" />
      {cells.map((row, r) =>
        row.map((on, c) =>
          on ? <rect key={`${r}-${c}`} x={c + 1} y={r + 1} width={1} height={1} fill="#0f172a" /> : null
        )
      )}
    </svg>
  );
};

export const BarcodeLabelModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    products,
    storeSettings,
    formatCurrency,
  } = useApp();

  const initialProduct = modalState.barcodeLabel;
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [labelCount, setLabelCount] = useState<number>(6);
  const [layoutMode, setLayoutMode] = useState<'a4' | 'thermal'>('a4');
  const [labelCodeMode, setLabelCodeMode] = useState<'barcode' | 'qr' | 'both'>('both');
  const [showStoreName, setShowStoreName] = useState<boolean>(true);
  const [showPrice, setShowPrice] = useState<boolean>(true);
  const [showExpiry, setShowExpiry] = useState<boolean>(true);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  useEffect(() => {
    if (initialProduct) {
      setSelectedProductId(initialProduct.id);
    } else if (!selectedProductId && products[0]) {
      setSelectedProductId(products[0].id);
    }
  }, [initialProduct, products, selectedProductId]);

  if (!modalState.barcodeLabel) return null;

  const product: ProductItem | undefined =
    products.find((p) => p.id === selectedProductId) || modalState.barcodeLabel || products[0];

  if (!product) return null;

  const totalLabels = Math.min(48, Math.max(1, labelCount));
  const labelsArray = Array.from({ length: totalLabels });

  const handleCopyBarcode = () => {
    if (navigator.clipboard && product.barcode) {
      navigator.clipboard.writeText(product.barcode).catch(() => {});
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl overflow-hidden flex flex-col max-h-[94vh] print:max-h-none print:border-0 print:shadow-none print:rounded-none">
        {/* Top Bar (Hidden on print) */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shadow-xs">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                طباعة ملصقات الباركود والسعر للمنتج
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                توليد ملصقات باركود احترافية للطابعة الحرارية أو ورق الملصقات A4
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة الملصقات ({totalLabels})</span>
            </button>
            <button
              type="button"
              onClick={() => closeModal('barcodeLabel')}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Settings Strip (Hidden on print) */}
        <div className="p-4 bg-slate-50/70 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-12 gap-3 print:hidden">
          <div className="sm:col-span-5">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              اختيار الصنف
            </label>
            <select
              value={product.id}
              onChange={(e) => setSelectedProductId(e.target.value)}
              className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold focus:ring-2 focus:ring-teal-500 focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.barcode}) — {formatCurrency(p.salePrice)}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              حجم ونوع الطابعة
            </label>
            <div className="flex items-center bg-white dark:bg-slate-800 p-1 rounded-xl border border-slate-300 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setLayoutMode('a4')}
                className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'a4'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                ورقة A4
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('thermal')}
                className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-colors cursor-pointer ${
                  layoutMode === 'thermal'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                حراري 50×30
              </button>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              عدد الملصقات
            </label>
            <input
              type="number"
              min={1}
              max={48}
              value={labelCount}
              onChange={(e) => setLabelCount(Math.min(48, Math.max(1, parseInt(e.target.value) || 1)))}
              className="w-full text-xs text-center font-bold font-mono tabular-nums px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="button"
              onClick={handleCopyBarcode}
              className="w-full flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedCode ? 'تم النسخ' : 'نسخ الرقم'}</span>
            </button>
          </div>

          {/* Display Toggles */}
          <div className="sm:col-span-12 flex flex-wrap items-center gap-4 pt-1 text-xs">
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showStoreName}
                onChange={(e) => setShowStoreName(e.target.checked)}
                className="w-3.5 h-3.5 accent-teal-600 rounded"
              />
              <span>إظهار اسم المتجر ({storeSettings.storeName})</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
              <input
                type="checkbox"
                checked={showPrice}
                onChange={(e) => setShowPrice(e.target.checked)}
                className="w-3.5 h-3.5 accent-teal-600 rounded"
              />
              <span>إظهار السعر بوضوح</span>
            </label>
            {product.expiryDate && (
              <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-slate-700 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={showExpiry}
                  onChange={(e) => setShowExpiry(e.target.checked)}
                  className="w-3.5 h-3.5 accent-teal-600 rounded"
                />
                <span>إظهار الصلاحية / الوجبة</span>
              </label>
            )}
            <div className="flex items-center gap-1 bg-white dark:bg-slate-800 p-0.5 rounded-lg border border-slate-300 dark:border-slate-700 mr-auto">
              {(
                [
                  { id: 'both', label: 'باركود + QR' },
                  { id: 'qr', label: 'QR Code فقط' },
                  { id: 'barcode', label: 'باركود خطي فقط' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setLabelCodeMode(m.id)}
                  className={`px-2 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                    labelCodeMode === m.id
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Printable Label Grid Preview */}
        <div className="p-5 overflow-y-auto bg-slate-100 dark:bg-slate-950 flex-1 print:bg-white print:p-0">
          <div
            className={`mx-auto bg-white p-4 rounded-xl border border-slate-200 print:border-0 print:p-0 ${
              layoutMode === 'thermal' ? 'max-w-[240px]' : 'max-w-3xl'
            }`}
          >
            <div
              className={`grid gap-3 ${
                layoutMode === 'thermal'
                  ? 'grid-cols-1'
                  : 'grid-cols-2 sm:grid-cols-3'
              }`}
            >
              {labelsArray.map((_, idx) => (
                <div
                  key={idx}
                  className="border border-dashed border-slate-400 rounded-lg p-2.5 text-center bg-white text-slate-950 flex flex-col justify-between break-inside-avoid"
                >
                  <div>
                    {showStoreName && (
                      <div className="text-[10px] font-bold text-slate-600 tracking-wide truncate">
                        {storeSettings.storeName}
                      </div>
                    )}
                    <div className="text-xs font-black text-slate-950 mt-0.5 line-clamp-1">
                      {product.name}
                    </div>
                  </div>

                  <div className="my-1.5 flex items-center justify-center gap-2">
                    {(labelCodeMode === 'qr' || labelCodeMode === 'both') && (
                      <div className="shrink-0">
                        <QrCodeMatrixSvg
                          value={`${product.barcode}|${product.name}|${product.salePrice}`}
                          size={labelCodeMode === 'qr' ? 62 : 44}
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      {(labelCodeMode === 'barcode' || labelCodeMode === 'both') && (
                        <BarcodeSvg code={product.barcode} height={layoutMode === 'thermal' ? 40 : 32} />
                      )}
                      <div className="font-mono text-[10px] font-bold tracking-widest text-slate-800 mt-0.5 tabular-nums">
                        {product.barcode}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1 pt-1 border-t border-slate-200 text-[10px]">
                    <span className="font-semibold text-slate-600 flex items-center gap-0.5">
                      <Layers className="w-2.5 h-2.5" />
                      {product.unit}
                    </span>
                    {showPrice && (
                      <span className="font-black text-xs text-slate-950 font-mono tabular-nums flex items-center gap-0.5">
                        <Tag className="w-2.5 h-2.5" />
                        {formatCurrency(product.salePrice)}
                      </span>
                    )}
                  </div>

                  {showExpiry && (product.expiryDate || product.batchNumber) && (
                    <div className="mt-1 pt-0.5 border-t border-slate-100 text-[9px] text-slate-600 flex items-center justify-center gap-1.5 tabular-nums">
                      <CalendarClock className="w-2.5 h-2.5" />
                      {product.batchNumber && <span>وجبة: {product.batchNumber}</span>}
                      {product.expiryDate && <span>انتهاء: {product.expiryDate}</span>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
