import React, { useMemo, useState } from 'react';
import {
  X,
  Printer,
  FileDown,
  Send,
  Mail,
  FileSpreadsheet,
  ArrowDownLeft,
  ArrowUpRight,
} from 'lucide-react';
import { Voucher } from '../../types';
import { useApp } from '../../context/AppContext';

interface VouchersBatchPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  vouchers: Voucher[];
  filterLabel?: string;
}

export const VouchersBatchPrintModal: React.FC<VouchersBatchPrintModalProps> = ({
  isOpen,
  onClose,
  vouchers,
  filterLabel,
}) => {
  const { storeSettings } = useApp();
  const [typeScope, setTypeScope] = useState<'all' | 'receipt' | 'payment'>('all');
  const [showEntriesDetail, setShowEntriesDetail] = useState(true);
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  const scopedVouchers = useMemo(() => {
    if (typeScope === 'all') return vouchers;
    return vouchers.filter((v) => v.type === typeScope);
  }, [vouchers, typeScope]);

  const totals = useMemo(() => {
    let receiptsTotal = 0;
    let paymentsTotal = 0;
    let receiptsCount = 0;
    let paymentsCount = 0;

    scopedVouchers.forEach((v) => {
      if (v.type === 'receipt') {
        receiptsTotal += v.amount;
        receiptsCount += 1;
      } else {
        paymentsTotal += v.amount;
        paymentsCount += 1;
      }
    });

    return {
      receiptsTotal,
      paymentsTotal,
      receiptsCount,
      paymentsCount,
      netCashFlow: receiptsTotal - paymentsTotal,
    };
  }, [scopedVouchers]);

  if (!isOpen) return null;

  const storeName = storeSettings.storeName || 'تاجر سوفت ERP';
  const scopeTitle =
    typeScope === 'receipt'
      ? 'كشف سندات القبض'
      : typeScope === 'payment'
      ? 'كشف سندات الصرف'
      : 'كشف سجل الأسناد (قبض وصرف)';

  const shareText = `📄 *${scopeTitle}* (${storeName})
عدد السندات: ${scopedVouchers.length}
إجمالي القبض (+): ${totals.receiptsTotal.toLocaleString('en-US')}
إجمالي الصرف (-): ${totals.paymentsTotal.toLocaleString('en-US')}
الصافي النقدي: ${totals.netCashFlow.toLocaleString('en-US')}
-------------------------
تاريخ التقرير: ${new Date().toLocaleDateString('ar-SA')}`;

  const encodedShare = encodeURIComponent(shareText);
  const whatsappHref = `https://wa.me/?text=${encodedShare}`;
  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `${scopeTitle} - ${storeName}`
  )}&body=${encodedShare}`;

  const handlePrint = () => {
    window.print();
  };

  const handleExportPdf = () => {
    setPrintNotice('اختر "حفظ بتنسيق PDF / Save as PDF" من نافذة الطباعة لتصدير الكشف.');
    setTimeout(() => {
      setPrintNotice(null);
      window.print();
    }, 300);
  };

  return (
    <div className="print-modal-root fixed inset-0 z-60 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 animate-in fade-in">
      <div className="print-modal-card bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Toolbar (hidden on print) */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 no-print print:hidden">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                معاينة وطباعة الأسناد ({scopedVouchers.length} سند)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {filterLabel || 'كشف تفصيلي بسندات القبض والصرف المعتمدة'}
              </p>
            </div>

            <div className="flex items-center bg-slate-200/80 dark:bg-slate-700 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setTypeScope('all')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  typeScope === 'all'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                الكل
              </button>
              <button
                type="button"
                onClick={() => setTypeScope('receipt')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  typeScope === 'receipt'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                قبض
              </button>
              <button
                type="button"
                onClick={() => setTypeScope('payment')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  typeScope === 'payment'
                    ? 'bg-rose-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                صرف
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none px-2">
              <input
                type="checkbox"
                checked={showEntriesDetail}
                onChange={(e) => setShowEntriesDetail(e.target.checked)}
                className="rounded border-slate-300 text-amber-600 focus:ring-amber-500"
              />
              <span>إظهار تفاصيل القيود</span>
            </label>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 rounded-lg transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </a>

            <a
              href={mailtoHref}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 rounded-lg transition-colors"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>بريد</span>
            </a>

            <button
              type="button"
              onClick={handleExportPdf}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 rounded-lg transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 dark:bg-amber-600 text-white rounded-lg text-xs font-bold hover:bg-slate-800 dark:hover:bg-amber-500 transition-colors shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الكشف</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق المعاينة"
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {printNotice && (
          <div className="bg-emerald-600 text-white text-xs font-bold p-2 text-center no-print print:hidden">
            {printNotice}
          </div>
        )}

        {/* Printable Document Body */}
        <div className="print-modal-scroll p-4 sm:p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 print:p-0 print:bg-white">
          <div className="max-w-4xl mx-auto bg-white text-slate-900 border-2 border-slate-800 rounded-xl p-5 sm:p-7 space-y-5 shadow-sm print:border-none print:shadow-none print:p-0 print:max-w-none">
            {/* Document Header */}
            <div className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                {storeSettings.logoUrl && (
                  <img
                    src={storeSettings.logoUrl}
                    alt={storeName}
                    className="w-12 h-12 object-contain rounded border border-slate-200 shrink-0"
                  />
                )}
                <div>
                  <h2 className="text-xl font-black text-slate-900">{storeName}</h2>
                  {storeSettings.address && (
                    <p className="text-xs text-slate-600">{storeSettings.address}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                    {storeSettings.phone && <span>هاتف: {storeSettings.phone}</span>}
                    {storeSettings.vatNumber && (
                      <span className="font-mono">الرقم الضريبي: {storeSettings.vatNumber}</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-center">
                <div className="border-2 border-slate-900 bg-slate-100 px-5 py-1.5 rounded-lg text-base font-black">
                  {scopeTitle}
                </div>
                {filterLabel && (
                  <p className="text-[11px] text-slate-600 mt-1 font-medium">{filterLabel}</p>
                )}
              </div>

              <div className="text-left text-xs space-y-1">
                <div className="font-mono font-bold text-slate-800">
                  تاريخ الطباعة: {new Date().toLocaleDateString('ar-SA')}
                </div>
                <div className="text-slate-600 font-semibold">
                  إجمالي السجلات: <span className="font-mono font-black">{scopedVouchers.length}</span>
                </div>
              </div>
            </div>

            {/* KPI Summary Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 print-avoid-break">
              <div className="p-3 rounded-lg border border-slate-300 bg-slate-50">
                <div className="text-[11px] text-slate-500 font-bold">عدد الأسناد</div>
                <div className="text-lg font-black font-mono tabular-nums text-slate-900 mt-0.5">
                  {scopedVouchers.length}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-emerald-300 bg-emerald-50/70">
                <div className="text-[11px] text-emerald-700 font-bold">
                  إجمالي القبض ({totals.receiptsCount})
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-emerald-800 mt-0.5">
                  +{totals.receiptsTotal.toLocaleString('en-US')}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-rose-300 bg-rose-50/70">
                <div className="text-[11px] text-rose-700 font-bold">
                  إجمالي الصرف ({totals.paymentsCount})
                </div>
                <div className="text-lg font-black font-mono tabular-nums text-rose-800 mt-0.5">
                  -{totals.paymentsTotal.toLocaleString('en-US')}
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-800 bg-slate-900 text-white">
                <div className="text-[11px] text-slate-300 font-bold">صافي الحركة النقدية</div>
                <div className="text-lg font-black font-mono tabular-nums mt-0.5">
                  {totals.netCashFlow.toLocaleString('en-US')}
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="border border-slate-400 rounded-lg overflow-hidden">
              <table className="w-full text-xs text-right border-collapse">
                <thead className="bg-slate-100 text-slate-900 font-black border-b-2 border-slate-700">
                  <tr>
                    <th className="p-2.5 border-l border-slate-300 w-10 text-center">#</th>
                    <th className="p-2.5 border-l border-slate-300 w-24 text-center">رقم السند</th>
                    <th className="p-2.5 border-l border-slate-300 w-24">التاريخ</th>
                    <th className="p-2.5 border-l border-slate-300 w-24 text-center">النوع</th>
                    <th className="p-2.5 border-l border-slate-300">الجهة / الحساب</th>
                    <th className="p-2.5 border-l border-slate-300">الصندوق والبيان</th>
                    <th className="p-2.5 w-32 text-left">المبلغ والعملة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {scopedVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500 font-semibold">
                        لا توجد سندات مطابقة للعرض أو الطباعة.
                      </td>
                    </tr>
                  ) : (
                    scopedVouchers.map((v, idx) => {
                      const isRec = v.type === 'receipt';
                      const curr =
                        v.currencySymbol ||
                        (v.currencyCode === 'USD'
                          ? 'دولار'
                          : v.currencyCode === 'SAR'
                          ? 'سعودي'
                          : 'يمني');
                      return (
                        <tr key={v.id} className="align-top">
                          <td className="p-2.5 border-l border-slate-200 text-center font-mono text-slate-500 tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="p-2.5 border-l border-slate-200 text-center font-mono font-bold text-slate-900 tabular-nums">
                            {v.voucherNumber}
                          </td>
                          <td className="p-2.5 border-l border-slate-200 font-mono text-slate-700 tabular-nums">
                            {v.date}
                          </td>
                          <td className="p-2.5 border-l border-slate-200 text-center">
                            <span
                              className={`inline-flex items-center gap-1 font-bold text-[11px] ${
                                isRec ? 'text-emerald-700' : 'text-rose-700'
                              }`}
                            >
                              {isRec ? (
                                <ArrowDownLeft className="w-3 h-3" />
                              ) : (
                                <ArrowUpRight className="w-3 h-3" />
                              )}
                              <span>{isRec ? 'قبض' : 'صرف'}</span>
                            </span>
                          </td>
                          <td className="p-2.5 border-l border-slate-200 font-bold text-slate-900">
                            {v.partyName}
                          </td>
                          <td className="p-2.5 border-l border-slate-200 text-slate-700">
                            <div className="font-semibold">{v.notes || '-'}</div>
                            <div className="text-[10px] text-slate-500 mt-0.5">
                              {v.sourceAccount || 'الصندوق الرئيسي'}
                            </div>
                            {showEntriesDetail && v.entries && v.entries.length > 0 && (
                              <div className="mt-1 pt-1 border-t border-dashed border-slate-200 text-[10px] text-slate-600 space-y-0.5">
                                {v.entries.map((e, eIdx) => (
                                  <div key={eIdx} className="flex justify-between gap-2">
                                    <span>• {e.accountName}</span>
                                    <span className="font-mono tabular-nums">
                                      {e.amount.toLocaleString('en-US')} {e.currency}
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="p-2.5 text-left font-mono font-black tabular-nums">
                            <span className={isRec ? 'text-emerald-700' : 'text-rose-700'}>
                              {isRec ? '+' : '-'} {v.amount.toLocaleString('en-US')} {curr}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Signatures */}
            <div className="pt-8 grid grid-cols-3 gap-6 text-center text-xs print-avoid-break">
              <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                أمين الصندوق
              </div>
              <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                المحاسب المالي
              </div>
              <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                اعتماد الإدارة
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500">
              * {storeName} · كشف مراجعة الأسناد المحاسبية · {new Date().toLocaleString('ar-SA')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
