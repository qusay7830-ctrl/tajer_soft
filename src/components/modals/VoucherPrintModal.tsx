import React, { useEffect, useState } from 'react';
import {
  X,
  Printer,
  Receipt,
  Send,
  Mail,
  FileDown,
  Smartphone,
  FileText,
  Bluetooth,
} from 'lucide-react';
import { ThermalPaperWidth, Voucher } from '../../types';
import { useApp } from '../../context/AppContext';
import { tafqeet, formatDateWithDay } from '../../utils/tafqeet';
import {
  getSavedPrinterPrefs,
  printViaBluetooth,
  savePrinterPrefs,
} from '../../utils/bluetoothPrinter';

interface VoucherPrintModalProps {
  voucher: Voucher | null;
  onClose: () => void;
  autoPrint?: boolean;
}

export const VoucherPrintModal: React.FC<VoucherPrintModalProps> = ({
  voucher,
  onClose,
  autoPrint = false,
}) => {
  const { storeSettings, accounts, openModal } = useApp();
  const [printFormat, setPrintFormat] = useState<'official' | 'thermal'>('official');
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(
    () => getSavedPrinterPrefs().paperWidth
  );
  const [printNotice, setPrintNotice] = useState<string | null>(null);

  useEffect(() => {
    if (voucher && autoPrint) {
      const timer = setTimeout(() => {
        window.print();
      }, 280);
      return () => clearTimeout(timer);
    }
  }, [voucher, autoPrint]);

  if (!voucher) return null;

  const isReceipt = voucher.type === 'receipt';
  const voucherTitle = isReceipt ? 'سند قبض نقدي' : 'سند صرف نقدي';
  const currencyName =
    voucher.currencySymbol ||
    (voucher.currencyCode === 'USD'
      ? 'دولار'
      : voucher.currencyCode === 'SAR'
      ? 'سعودي'
      : 'يمني');
  const tafqeetText = tafqeet(voucher.amount, currencyName);
  const formattedDate = formatDateWithDay(voucher.date);
  const storeName = storeSettings.storeName || 'تاجر سوفت ERP';

  const matchedAccount = accounts.find((a) => a.name === voucher.partyName);
  const cleanPhone = matchedAccount?.phone ? matchedAccount.phone.replace(/\D/g, '') : '';

  const postingLabel =
    voucher.postingStatus === 'draft'
      ? 'مسودة غير مرحلة'
      : voucher.postingStatus === 'approved'
      ? 'معتمد ومقفل نهائياً'
      : 'مرحل للحسابات';

  const recordBranch =
    voucher.branchName ||
    storeSettings.defaultBranchName ||
    (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي');
  const recordYear =
    voucher.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();
  const recordUser = voucher.createdBy || 'مدير النظام';
  const recordTimestamp = voucher.createdAt
    ? `${voucher.createdAt.split('T')[0]} ${new Date(voucher.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
    : voucher.date;

  const shareText = `🧾 *${voucherTitle}* (${storeName})
رقم السند: ${voucher.voucherNumber}${voucher.referenceNumber ? `\nرقم المرجع/الحوالة: ${voucher.referenceNumber}` : ''}
الحالة: ${postingLabel}
التاريخ: ${formattedDate}
الفرع: ${recordBranch} | السنة المالية: ${recordYear}
المستخدم: ${recordUser}
${isReceipt ? 'استلمنا من' : 'يصرف لـ'}: ${voucher.partyName}
الصندوق: ${voucher.sourceAccount || 'الصندوق الرئيسي'}
-------------------------
المبلغ: ${voucher.amount.toLocaleString('en-US')} ${currencyName}
تفقيط: فقط ${tafqeetText} لا غير
البيان: ${voucher.notes || 'سند حركة نقدية معتمد'}
-------------------------
* ${storeName}`;

  const encodedShareText = encodeURIComponent(shareText);
  const whatsappHref = cleanPhone
    ? `https://wa.me/${cleanPhone}?text=${encodedShareText}`
    : `https://wa.me/?text=${encodedShareText}`;
  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `${voucherTitle} ${voucher.voucherNumber} - ${storeName}`
  )}&body=${encodedShareText}`;

  const handlePrint = () => {
    window.print();
  };

  const handleBluetoothPrint = async () => {
    const res = await printViaBluetooth({
      storeName,
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
      vatNumber: storeSettings.vatNumber,
      docTitle: voucherTitle,
      docNumber: voucher.voucherNumber,
      date: voucher.date,
      partyLabel: isReceipt ? 'استلمنا من' : 'يصرف لـ',
      partyName: voucher.partyName,
      lines: [
        {
          label: voucher.notes || voucher.category || voucherTitle,
          total: voucher.amount,
        },
      ],
      totalAmount: voucher.amount,
      currencyLabel: currencyName,
      tafqeetText: `فقط ${tafqeetText} لا غير`,
      footerNote: storeSettings.invoiceFooterNote,
      paperWidth,
    });
    setPrintNotice(res.message);
    if (res.via === 'fallback') {
      setPrintFormat('thermal');
      setTimeout(() => {
        setPrintNotice(null);
        window.print();
      }, 450);
    } else {
      setTimeout(() => setPrintNotice(null), 3000);
    }
  };

  const handleExportPdf = () => {
    setPrintNotice('اختر "حفظ بتنسيق PDF / Save as PDF" من نافذة الطباعة لحفظ نسخة PDF.');
    setTimeout(() => {
      setPrintNotice(null);
      window.print();
    }, 300);
  };

  return (
    <div className="print-modal-root fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-6 animate-in fade-in">
      <div className="print-modal-card bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden flex flex-col max-h-[94vh]">
        {/* Modal Top Actions */}
        <div className="p-3.5 sm:p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-2 no-print print:hidden">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div
              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white shrink-0 ${
                isReceipt ? 'bg-emerald-600' : 'bg-rose-600'
              }`}
            >
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                معاينة وطباعة {voucherTitle}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {voucher.voucherNumber} · {voucher.date}
              </p>
            </div>

            {/* Print format toggle */}
            <div className="flex items-center bg-slate-200/80 dark:bg-slate-700 p-0.5 rounded-lg text-xs">
              <button
                type="button"
                onClick={() => setPrintFormat('official')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  printFormat === 'official'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>سند رسمي (A4)</span>
              </button>
              <button
                type="button"
                onClick={() => setPrintFormat('thermal')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  printFormat === 'thermal'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Smartphone className="w-3 h-3" />
                <span>حراري ({paperWidth})</span>
              </button>
            </div>

            {printFormat === 'thermal' && (
              <div className="flex items-center gap-1 bg-slate-200/80 dark:bg-slate-700 p-0.5 rounded-lg text-[11px]">
                {(['58mm', '80mm'] as ThermalPaperWidth[]).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => {
                      setPaperWidth(w);
                      savePrinterPrefs(w);
                    }}
                    className={`px-2 py-0.5 rounded font-mono font-bold cursor-pointer ${
                      paperWidth === w
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 rounded-lg transition-colors"
              title="إرسال السند عبر واتساب"
            >
              <Send className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </a>

            <a
              href={mailtoHref}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 rounded-lg transition-colors"
              title="إرسال السند عبر البريد الإلكتروني"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>بريد</span>
            </a>

            <button
              type="button"
              onClick={handleExportPdf}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 rounded-lg transition-colors cursor-pointer"
              title="حفظ السند بصيغة PDF"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>PDF</span>
            </button>

            <button
              type="button"
              onClick={handleBluetoothPrint}
              className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
              title="طباعة بلوتوث حرارية مباشرة"
            >
              <Bluetooth className="w-3.5 h-3.5" />
              <span>بلوتوث ({paperWidth})</span>
            </button>

            <button
              type="button"
              onClick={() => openModal('bluetoothPrinter')}
              className="p-1.5 rounded-lg text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 cursor-pointer"
              title="إعداد طابعة البلوتوث"
            >
              <Smartphone className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 bg-slate-900 dark:bg-emerald-600 text-white rounded-lg text-xs font-bold hover:bg-slate-800 dark:hover:bg-emerald-500 transition-colors shadow-xs cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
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

        {/* Printable Voucher Paper */}
        <div className="print-modal-scroll p-4 sm:p-6 overflow-y-auto bg-slate-100 dark:bg-slate-950 flex justify-center print:p-0 print:bg-white">
          {printFormat === 'official' ? (
            <div className="w-full max-w-2xl bg-white text-slate-900 font-sans border-2 border-slate-800 rounded-xl p-5 sm:p-6 space-y-4 shadow-sm print:border-2 print:shadow-none print:rounded-none">
              {/* Header: Company Name & Voucher Frame */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b-2 border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  {storeSettings.logoUrl && (
                    <img
                      src={storeSettings.logoUrl}
                      alt={storeName}
                      className="w-12 h-12 object-contain rounded border border-slate-200 shrink-0"
                    />
                  )}
                  <div>
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">{storeName}</h2>
                    {storeSettings.address && (
                      <p className="text-[11px] text-slate-600 font-medium">{storeSettings.address}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 font-medium">
                      {storeSettings.phone && <span>هاتف: {storeSettings.phone}</span>}
                      {storeSettings.vatNumber && (
                        <span className="font-mono">الضريبي: {storeSettings.vatNumber}</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Framed Voucher Title Badge */}
                <div className="text-center">
                  <div
                    className={`border-2 border-slate-900 px-5 py-1.5 rounded-lg text-base font-black ${
                      isReceipt ? 'bg-emerald-50 text-emerald-950' : 'bg-rose-50 text-rose-950'
                    }`}
                  >
                    {voucherTitle}
                  </div>
                  <div className="text-xs font-mono font-bold text-slate-800 mt-1 tabular-nums">
                    {voucher.voucherNumber}
                  </div>
                  <div className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 border border-slate-300 text-[10px] font-bold text-slate-800">
                    {postingLabel}
                  </div>
                </div>

                <div className="text-left text-xs font-mono space-y-1">
                  <div className="font-bold text-slate-900">{formattedDate}</div>
                  <div className="text-slate-600 font-sans font-semibold">
                    {voucher.sourceAccount || 'الصندوق الرئيسي'}
                  </div>
                  {voucher.referenceNumber && (
                    <div className="text-[11px] text-amber-800 font-bold">
                      مرجع: {voucher.referenceNumber}
                    </div>
                  )}
                  {voucher.category && (
                    <div className="text-[11px] text-slate-500 font-sans">{voucher.category}</div>
                  )}
                </div>
              </div>

              {/* Voucher Body Details */}
              <div className="space-y-3 text-xs leading-relaxed">
                {/* استلمنا من / يصرف إلى */}
                <div className="flex items-center gap-2 border-b border-dashed border-slate-300 pb-2">
                  <span className="font-bold text-slate-700 min-w-[140px]">
                    {isReceipt ? 'استلمنا من السيد / الجهة:' : 'يصرف للسيد / الجهة:'}
                  </span>
                  <span className="font-black text-sm text-slate-950 flex-1 border-b border-dotted border-slate-400 pb-0.5">
                    {voucher.partyName}
                  </span>
                </div>

                {/* المبلغ رقماً */}
                <div className="flex flex-wrap items-center gap-2 border-b border-dashed border-slate-300 pb-2">
                  <span className="font-bold text-slate-700 min-w-[140px]">مبلغ وقدره:</span>
                  <div className="flex-1 flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-black text-base text-slate-950 px-3 py-1 bg-slate-100 rounded border border-slate-300 tabular-nums">
                      {voucher.amount.toLocaleString('en-US')} {currencyName}
                    </span>
                    <span className="text-[11px] text-slate-600 font-semibold">
                      الصندوق / الحساب النقدي: {voucher.sourceAccount || 'الصندوق الرئيسي'}
                    </span>
                  </div>
                </div>

                {/* المبلغ بالحروف (تفقيط) */}
                <div className="flex items-start gap-2 border-b border-dashed border-slate-300 pb-2">
                  <span className="font-bold text-slate-700 min-w-[140px]">المبلغ كتابة بالحروف:</span>
                  <span className="font-bold text-slate-950 flex-1 bg-amber-50/70 p-2 rounded border border-amber-200">
                    فقط {tafqeetText} لا غير.
                  </span>
                </div>

                {/* البيان والشرح */}
                <div className="flex items-start gap-2 border-b border-dashed border-slate-300 pb-2">
                  <span className="font-bold text-slate-700 min-w-[140px]">وذلك مقابل (البيان):</span>
                  <span className="font-semibold text-slate-900 flex-1">
                    {voucher.notes || 'سند حركة نقدية معتمدة بالنظام'}
                  </span>
                </div>
              </div>

              {/* Entries Breakdown Table if present */}
              {voucher.entries && voucher.entries.length > 0 && (
                <div className="mt-4 pt-2 print-avoid-break">
                  <div className="text-[11px] font-bold text-slate-700 mb-1.5">
                    جدول تفاصيل القيود والحسابات:
                  </div>
                  <table className="w-full text-[11px] text-right border border-slate-400 border-collapse">
                    <thead className="bg-slate-100 text-slate-900 border-b border-slate-400 font-bold">
                      <tr>
                        <th className="p-2 border-l border-slate-400">الحساب</th>
                        <th className="p-2 border-l border-slate-400 w-32 text-center">المبلغ</th>
                        <th className="p-2 border-l border-slate-400 w-24 text-center">العملة</th>
                        <th className="p-2">ملاحظات</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {voucher.entries.map((ent, idx) => (
                        <tr key={idx}>
                          <td className="p-2 border-l border-slate-300 font-bold">{ent.accountName}</td>
                          <td className="p-2 border-l border-slate-300 font-mono font-bold text-center tabular-nums">
                            {ent.amount.toLocaleString('en-US')}
                          </td>
                          <td className="p-2 border-l border-slate-300 text-center font-bold">
                            {ent.currency}
                          </td>
                          <td className="p-2 text-slate-600">{ent.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Signatures Footer */}
              <div className="pt-8 grid grid-cols-3 gap-4 text-center text-xs print-avoid-break">
                <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                  أمين الصندوق
                </div>
                <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                  المحاسب المسؤول
                </div>
                <div className="border-t border-slate-400 pt-2 font-bold text-slate-800">
                  {isReceipt ? 'توقيع المستلم (المسدد)' : 'توقيع المستلم'}
                </div>
              </div>

              {/* Footer Notice */}
              <div className="pt-3 border-t border-slate-200 text-center text-[10px] text-slate-500 space-y-1">
                <div className="flex flex-wrap items-center justify-center gap-3 font-semibold text-slate-600">
                  <span>الفرع: {recordBranch}</span>
                  <span>·</span>
                  <span className="font-mono">السنة المالية: {recordYear}</span>
                  <span>·</span>
                  <span>المستخدم: {recordUser}</span>
                  <span>·</span>
                  <span className="font-mono">الإدخال: {recordTimestamp}</span>
                </div>
                {storeSettings.invoiceFooterNote && (
                  <div className="font-semibold text-slate-600">{storeSettings.invoiceFooterNote}</div>
                )}
                <div>
                  * {storeName} · مستند مالي معتمد · تاريخ الطباعة: {new Date().toLocaleString('ar-SA')}
                </div>
              </div>
            </div>
          ) : (
            /* Thermal 58mm / 80mm Voucher Receipt */
            <div
              className={`w-full bg-white text-slate-950 p-4 rounded-xl shadow-md border-2 border-slate-900 font-mono text-xs space-y-3 print:border-none print:shadow-none print:p-2 print:mx-auto ${
                paperWidth === '58mm'
                  ? 'max-w-[240px] print:w-[58mm]'
                  : 'max-w-[340px] print:w-[80mm]'
              }`}
            >
              <div className="text-center pb-2 border-b-2 border-dashed border-slate-900 space-y-1.5">
                {storeSettings.logoUrl && (
                  <img
                    src={storeSettings.logoUrl}
                    alt={storeName}
                    className="w-10 h-10 object-contain mx-auto rounded"
                  />
                )}
                <div className="text-base font-black font-sans">{storeName}</div>
                {storeSettings.phone && (
                  <div className="text-[11px] text-slate-600">هاتف: {storeSettings.phone}</div>
                )}
                <div className="inline-block border-2 border-slate-900 px-5 py-1 rounded text-sm font-black bg-slate-50 font-sans">
                  {voucherTitle}
                </div>
              </div>

              <div className="space-y-1.5 text-xs pb-2 border-b border-dashed border-slate-400">
                <div className="flex justify-between">
                  <span className="font-sans font-bold">رقم السند:</span>
                  <span className="font-bold">{voucher.voucherNumber}</span>
                </div>
                {voucher.referenceNumber && (
                  <div className="flex justify-between">
                    <span className="font-sans font-bold">المرجع/الحوالة:</span>
                    <span className="font-bold">{voucher.referenceNumber}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الحالة:</span>
                  <span className="font-sans font-bold">{postingLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">التاريخ:</span>
                  <span>{formattedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الصندوق:</span>
                  <span className="font-sans">{voucher.sourceAccount || 'الصندوق الرئيسي'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">{isReceipt ? 'من:' : 'إلى:'}</span>
                  <span className="font-bold font-sans">{voucher.partyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الفرع / السنة:</span>
                  <span className="font-sans">{recordBranch} ({recordYear})</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">المستخدم:</span>
                  <span className="font-sans">{recordUser}</span>
                </div>
              </div>

              <div className="p-2.5 bg-slate-50 border border-slate-300 rounded text-center space-y-1">
                <div className="font-sans text-[11px] text-slate-600 font-bold">المبلغ المعتمد</div>
                <div className="text-lg font-black tabular-nums">
                  {voucher.amount.toLocaleString('en-US')} {currencyName}
                </div>
                <div className="font-sans text-[11px] font-bold text-slate-800">
                  فقط {tafqeetText} لا غير
                </div>
              </div>

              <div className="text-[11px] font-sans pb-2 border-b border-dashed border-slate-400">
                <span className="font-bold">البيان: </span>
                <span>{voucher.notes || 'سند حركة نقدية معتمد'}</span>
              </div>

              <div className="pt-3 grid grid-cols-2 gap-3 text-center text-[11px] font-sans font-bold">
                <div className="border-t border-slate-400 pt-1">أمين الصندوق</div>
                <div className="border-t border-slate-400 pt-1">المستلم</div>
              </div>

              <div className="text-center font-sans text-[10px] text-slate-500 pt-1">
                * {storeName}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
