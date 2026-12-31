import React, { useState, useRef } from 'react';
import {
  X,
  Printer,
  Smartphone,
  Share2,
  Send,
  Building2,
  QrCode,
  Check,
  Mail,
  FileDown,
  Lock,
  Bluetooth,
  ImageDown,
  CheckCircle2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { tafqeet, formatDateWithDay } from '../../utils/tafqeet';
import { ThermalPaperWidth } from '../../types';
import {
  getSavedPrinterPrefs,
  printViaBluetooth,
  savePrinterPrefs,
} from '../../utils/bluetoothPrinter';
import { shareProfessionalDocument, buildWhatsappShareHref } from '../../utils/pdfShare';
import {
  downloadElementAsPng,
  downloadElementAsPdf,
  shareInvoicePngViaWhatsapp,
} from '../../utils/invoiceExport';
import { OfficialTaxInvoiceSheet, OfficialQrSvg, ReadingModeButton } from '../OfficialTaxDocument';

export const InvoicePrintModal: React.FC = () => {
  const { modalState, closeModal, openModal, accounts, products, storeSettings, openReturnsForInvoice } = useApp();
  const [printFormat, setPrintFormat] = useState<'traditional' | 'tax_official' | 'thermal'>(() =>
    storeSettings.defaultPrintSize === '80mm' || storeSettings.defaultPrintSize === '58mm'
      ? 'thermal'
      : 'traditional'
  );
  const [modalReadingMode, setModalReadingMode] = useState(false);
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(() =>
    storeSettings.defaultPrintSize === '58mm' || storeSettings.defaultPrintSize === '80mm'
      ? storeSettings.defaultPrintSize
      : getSavedPrinterPrefs().paperWidth
  );
  const [thermalAlert, setThermalAlert] = useState<string | null>(null);
  const [exportingType, setExportingType] = useState<'png' | 'pdf' | 'whatsapp' | null>(null);
  const [exportStatus, setExportStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const invoiceExportRef = useRef<HTMLDivElement | null>(null);

  const invoice = modalState.invoicePreview;
  if (!invoice) return null;

  // Determine currency label (e.g. "يمني", "سعودي", "دولار")
  const currencyLabel =
    invoice.currencyCode === 'YER'
      ? 'يمني'
      : invoice.currencyCode === 'SAR'
      ? 'سعودي'
      : invoice.currencyCode === 'USD'
      ? 'دولار'
      : invoice.currencySymbol || invoice.currencyCode || 'يمني';

  const isPurchase = invoice.type === 'purchase';
  const partyRoleLabel = isPurchase ? 'المورد' : 'العميل';

  // Customer / Supplier balance lookup
  const matchedCustomer = accounts.find((a) => a.name === invoice.partyName);
  const currentBalance = matchedCustomer
    ? Math.abs(matchedCustomer.balance)
    : invoice.remainingAmount || 0;

  // Invoice Number (extract number like '1' from 'رقم #1' or 'INV-2026-0089')
  const cleanInvoiceNo = invoice.invoiceNumber.replace(/[^\d]/g, '') || invoice.invoiceNumber;

  // Formatted date with Arabic day name (e.g. "07-09-2026 الإثنين")
  const dateWithDay = formatDateWithDay(invoice.date);

  const isCreditInvoice =
    invoice.saleType === 'credit' ||
    invoice.purchaseType === 'credit' ||
    invoice.paymentMethod === 'credit';

  // Type title in framed box
  const invoiceTypeTitle = invoice.isReturn
    ? isPurchase
      ? 'مرتجع مشتريات'
      : 'مرتجع مبيعات'
    : isPurchase
    ? isCreditInvoice
      ? 'شراء آجل'
      : 'شراء نقدي'
    : isCreditInvoice
    ? 'بيع آجل'
    : 'بيع نقدي';

  // Payment & warehouse info
  const branchOrPayment =
    invoice.paymentMethod === 'credit' || invoice.saleType === 'credit' || invoice.purchaseType === 'credit'
      ? 'آجل'
      : invoice.paymentMethod === 'card'
      ? 'شبكة'
      : invoice.paymentMethod === 'bank_transfer'
      ? 'تحويل'
      : 'نقدي';
  const warehouseDisplay = invoice.warehouseName || 'المخزن الرئيسي';

  const totalQty = invoice.items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);
  const qrPayload = [
    storeSettings.storeName || 'تاجر سوفت',
    storeSettings.vatNumber || '000000000000000',
    invoice.date,
    cleanInvoiceNo,
    String(invoice.netAmount ?? invoice.totalAmount ?? 0),
    String(invoice.taxAmount ?? 0),
  ].join('|');
  const totalFinal = invoice.netAmount ?? invoice.totalAmount;
  const totalLineDiscounts = invoice.items.reduce((sum, it) => sum + (it.discount || 0), 0);
  const discountVal = (invoice.discountAmount || 0) + totalLineDiscounts;
  const otherFeesVal = invoice.otherFees || 0;
  const subtotalVal =
    invoice.subtotal ??
    invoice.items.reduce(
      (sum, it) => sum + (it.subtotal ?? Math.max(0, it.quantity * it.unitPrice - (it.discount || 0))),
      0
    );
  const paidVal = invoice.paidAmount ?? (isCreditInvoice ? 0 : totalFinal);
  const remainingVal = invoice.remainingAmount ?? Math.max(0, totalFinal - paidVal);

  // Tafqeet in Arabic
  const tafqeetText = tafqeet(totalFinal, currencyLabel);

  const handlePrint = () => {
    window.print();
  };

  const handleThermalPrint = async () => {
    const res = await printViaBluetooth({
      storeName: storeSettings.storeName || 'تاجر سوفت ERP',
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
      vatNumber: storeSettings.vatNumber,
      docTitle: invoiceTypeTitle,
      docNumber: String(cleanInvoiceNo),
      date: invoice.date,
      partyLabel: partyRoleLabel,
      partyName: invoice.partyName,
      lines: invoice.items.map((it) => ({
        label: it.productName,
        qty: it.quantity,
        price: it.unitPrice,
        total: it.subtotal ?? Math.max(0, it.quantity * it.unitPrice - (it.discount || 0)),
      })),
      discount: discountVal,
      otherFees: otherFeesVal,
      totalAmount: totalFinal,
      currencyLabel,
      tafqeetText,
      balanceNote: `رصيدك الحالي: ${currentBalance.toLocaleString('en-US')} ${currencyLabel}`,
      footerNote: storeSettings.invoiceFooterNote || 'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!',
      paperWidth,
    });

    setThermalAlert(res.message);
    if (res.via === 'fallback') {
      setPrintFormat('thermal');
      setTimeout(() => {
        setThermalAlert(null);
        window.print();
      }, 450);
    } else {
      setTimeout(() => setThermalAlert(null), 3000);
    }
  };

  const recordBranch =
    invoice.branchName ||
    storeSettings.defaultBranchName ||
    (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي');
  const recordYear =
    invoice.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();
  const recordUser = invoice.createdBy || 'مدير النظام';
  const recordTimestamp = invoice.createdAt
    ? `${invoice.createdAt.split('T')[0]} ${new Date(invoice.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`
    : invoice.date;

  const shareSummaryText = `🧾 *فاتورة ${invoiceTypeTitle}* (${storeSettings.storeName || 'تاجر سوفت'})
التاريخ: ${dateWithDay}
رقم الفاتورة: ${cleanInvoiceNo}
الفرع: ${recordBranch} | السنة المالية: ${recordYear}
المستخدم: ${recordUser}
المخزن: ${warehouseDisplay}
نوع الدفع: ${branchOrPayment}
${partyRoleLabel}: ${invoice.partyName}
-------------------------
إجمالي ${isPurchase ? 'المشتريات' : 'المبيعات'}: ${subtotalVal.toLocaleString()} ${currencyLabel}
إجمالي الخصم: ${discountVal.toLocaleString()} ${currencyLabel}
الرسوم الأخرى: ${otherFeesVal.toLocaleString()} ${currencyLabel}
الصافي النهائي: ${totalFinal.toLocaleString()} ${currencyLabel}
المدفوع: ${paidVal.toLocaleString()} ${currencyLabel}
المتبقي (الذمة): ${remainingVal.toLocaleString()} ${currencyLabel}
تفقيط المبلغ بالحروف: ${tafqeetText}
-------------------------
* ${storeSettings.storeName || 'تاجر سوفت'}`;

  const invoicePayload = {
    title: `فاتورة ${invoiceTypeTitle} #${cleanInvoiceNo}`,
    subtitle: `${partyRoleLabel}: ${invoice.partyName} · نوع الفاتورة: ${invoiceTypeTitle}`,
    storeName: storeSettings.storeName || 'تاجر سوفت ERP',
    storePhone: storeSettings.phone,
    storeAddress: storeSettings.address || 'المركز الرئيسي',
    vatNumber: storeSettings.vatNumber || '300123456700003',
    warehouseName: warehouseDisplay,
    currencyLabel:
      invoice.exchangeRate && invoice.exchangeRate !== 1 && invoice.currencyCode !== 'YER'
        ? `${currencyLabel} (صرف ${invoice.exchangeRate.toLocaleString('en-US')} ر.ي)`
        : currencyLabel,
    dateLabel: dateWithDay,
    branchName: recordBranch,
    fiscalYear: recordYear,
    createdBy: recordUser,
    createdAt: invoice.createdAt || invoice.date,
    summaryRows: [
      {
        label: 'إجمالي الكمية',
        value: totalQty.toLocaleString('en-US'),
      },
      {
        label: isPurchase ? 'إجمالي المشتريات' : 'إجمالي المبيعات',
        value: `${subtotalVal.toLocaleString('en-US')} ${currencyLabel}`,
      },
      { label: 'إجمالي الخصم', value: `${discountVal.toLocaleString('en-US')} ${currencyLabel}` },
      { label: 'الرسوم الأخرى', value: `${otherFeesVal.toLocaleString('en-US')} ${currencyLabel}` },
      { label: 'الصافي النهائي', value: `${totalFinal.toLocaleString('en-US')} ${currencyLabel}` },
      { label: 'المبلغ المدفوع', value: `${paidVal.toLocaleString('en-US')} ${currencyLabel}` },
      { label: 'المبلغ المتبقي (الذمة)', value: `${remainingVal.toLocaleString('en-US')} ${currencyLabel}` },
      { label: 'تفقيط المبلغ بالحروف', value: tafqeetText },
    ],
    tableHeaders: ['م', 'اسم الصنف', 'الكمية', 'السعر', 'الخصم', 'الإجمالي'],
    tableRows: invoice.items.map((it, idx) => {
      const lineDisc = it.discount || 0;
      const lineTot = it.subtotal ?? Math.max(0, it.quantity * it.unitPrice - lineDisc);
      return [
        String(idx + 1),
        it.unit ? `${it.productName} (${it.unit})` : it.productName,
        String(it.quantity),
        it.unitPrice.toLocaleString('en-US'),
        lineDisc.toLocaleString('en-US'),
        lineTot.toLocaleString('en-US'),
      ];
    }),
    footerNote:
      invoice.notes ||
      storeSettings.invoiceFooterNote ||
      'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم!',
    fileName: `invoice-${cleanInvoiceNo}`,
  };

  const whatsappHref = buildWhatsappShareHref(invoicePayload, invoice.partyPhone);
  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `فاتورة ${invoiceTypeTitle} رقم #${cleanInvoiceNo} - ${storeSettings.storeName || 'تاجر سوفت'}`
  )}&body=${encodeURIComponent(shareSummaryText)}`;

  const handleProfessionalShare = async () => {
    const res = await shareProfessionalDocument(invoicePayload);
    setThermalAlert(res.message);
    setTimeout(() => setThermalAlert(null), 4000);
  };

  const handleDownloadPng = async () => {
    if (!invoiceExportRef.current || exportingType) return;
    setExportingType('png');
    setExportStatus(null);
    const res = await downloadElementAsPng(
      invoiceExportRef.current,
      `فاتورة-${cleanInvoiceNo}-${invoice.partyName || 'تاجر-سوفت'}`
    );
    setExportingType(null);
    setExportStatus({ ok: res.ok, text: res.message });
  };

  const handleExportPdf = async () => {
    if (!invoiceExportRef.current || exportingType) return;
    setExportingType('pdf');
    setExportStatus(null);
    const res = await downloadElementAsPdf(
      invoiceExportRef.current,
      `فاتورة-${cleanInvoiceNo}-${invoice.partyName || 'تاجر-سوفت'}`,
      { isThermal: printFormat === 'thermal' && !modalReadingMode }
    );
    setExportingType(null);
    setExportStatus({ ok: res.ok, text: res.message });
  };

  const handleWhatsappSharePng = async () => {
    if (!invoiceExportRef.current || exportingType) return;
    setExportingType('whatsapp');
    setExportStatus(null);
    const res = await shareInvoicePngViaWhatsapp(
      invoiceExportRef.current,
      `فاتورة-${cleanInvoiceNo}`,
      shareSummaryText,
      invoice.partyPhone || matchedCustomer?.phone
    );
    setExportingType(null);
    setExportStatus({ ok: res.ok, text: res.message });
  };

  const handleToggleReadingMode = () => {
    setModalReadingMode((prev) => {
      const next = !prev;
      if (next) {
        setPrintFormat('tax_official');
      }
      return next;
    });
  };

  return (
    <div
      className={`print-modal-root fixed inset-0 z-50 overflow-y-auto flex justify-center animate-in fade-in ${
        modalReadingMode
          ? 'bg-white p-2 sm:p-6 items-start'
          : 'bg-slate-900/60 backdrop-blur-xs p-2 sm:p-4 items-center'
      }`}
    >
      <div
        className={`print-modal-card w-full overflow-hidden flex flex-col ${
          modalReadingMode
            ? 'bg-white max-w-4xl shadow-none border-0 rounded-none max-h-none'
            : 'bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-3xl max-h-[96vh]'
        }`}
      >
        
        {/* Top Control Bar (Hidden on print) */}
        <div
          className={`p-3.5 border-b flex flex-wrap items-center justify-between gap-2 print:hidden ${
            modalReadingMode
              ? 'bg-slate-900 text-white rounded-2xl mb-4 border-slate-800'
              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs font-bold ${modalReadingMode ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}>
              {modalReadingMode
                ? `وضع القراءة — فاتورة ضريبية رسمية (رقم #${cleanInvoiceNo})`
                : `معاينة الفاتورة (رقم #${cleanInvoiceNo})`}
            </span>
            {invoice.isLocked !== false && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                <Lock className="w-3 h-3" />
                <span>معتمدة ومقفلة</span>
              </span>
            )}
            {storeSettings.autoPrintSecondCopy && (
              <span className="text-[10px] font-bold text-teal-700 dark:text-teal-300">
                · نسختان (×2)
              </span>
            )}

            {/* Switch preview format */}
            {!modalReadingMode && (
              <div className="flex items-center bg-slate-200/80 dark:bg-slate-700 p-0.5 rounded-lg text-xs">
                <button
                  type="button"
                  onClick={() => setPrintFormat('traditional')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    printFormat === 'traditional'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  فاتورة الطباعة الرسمية
                </button>
                <button
                  type="button"
                  onClick={() => setPrintFormat('tax_official')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    printFormat === 'tax_official'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  فاتورة ضريبية رسمية
                </button>
                <button
                  type="button"
                  onClick={() => setPrintFormat('thermal')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    printFormat === 'thermal'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  حرارية ({paperWidth})
                </button>
              </div>
            )}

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
            <ReadingModeButton
              active={modalReadingMode}
              onToggle={handleToggleReadingMode}
              compact
            />

            {!modalReadingMode && (
              <>
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-lg shadow-xs transition-colors cursor-pointer"
                  title="تحويل وحفظ الفاتورة كصورة PNG عالية الجودة"
                >
                  {exportingType === 'png' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImageDown className="w-3.5 h-3.5" />
                  )}
                  <span>تنزيل كصورة (PNG)</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportPdf}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  title="تنزيل الفاتورة كملف PDF عالي الدقة"
                >
                  {exportingType === 'pdf' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FileDown className="w-3.5 h-3.5" />
                  )}
                  <span>تنزيل كـ PDF</span>
                </button>

                <button
                  type="button"
                  onClick={handleWhatsappSharePng}
                  disabled={exportingType !== null}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                  title="مشاركة صورة الفاتورة عبر الواتساب"
                >
                  {exportingType === 'whatsapp' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>مشاركة عبر الواتساب</span>
                </button>

                <button
                  type="button"
                  onClick={handleProfessionalShare}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-100 dark:bg-indigo-950/60 hover:bg-indigo-200 rounded-lg transition-colors cursor-pointer"
                  title="مشاركة نسخة تفاعلية للمستند"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">مشاركة متقدمة</span>
                </button>

                <a
                  href={mailtoHref}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-100 dark:bg-sky-950/60 hover:bg-sky-200 rounded-lg transition-colors cursor-pointer"
                  title="إرسال الفاتورة عبر البريد الإلكتروني"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span className="hidden md:inline">بريد</span>
                </a>

                <button
                  type="button"
                  onClick={handleThermalPrint}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-xs transition-colors cursor-pointer"
                  title="الطباعة السريعة عبر طابعة البلوتوث الحرارية"
                >
                  <Bluetooth className="w-3.5 h-3.5" />
                  <span>بلوتوث ({paperWidth})</span>
                </button>

                <button
                  type="button"
                  onClick={() => openModal('bluetoothPrinter')}
                  className="p-1.5 rounded-lg text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50 hover:bg-sky-100 cursor-pointer"
                  title="إعداد وإقران طابعة البلوتوث"
                  aria-label="إعداد طابعة البلوتوث"
                >
                  <Smartphone className="w-4 h-4" />
                </button>
              </>
            )}

            {invoice.type === 'sale' && !invoice.isReturn && invoice.returnStatus !== 'full' && (
              <button
                type="button"
                onClick={() => {
                  setModalReadingMode(false);
                  closeModal('invoicePreview');
                  openReturnsForInvoice(invoice.id);
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900 rounded-lg transition-colors cursor-pointer"
                title="إنشاء مرتجع لهذه الفاتورة في قسم المرتجعات"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>عمل مرتجع</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>

            <button
              onClick={() => {
                setModalReadingMode(false);
                closeModal('invoicePreview');
              }}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                modalReadingMode
                  ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                  : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {thermalAlert && (
          <div className="bg-emerald-600 text-white text-xs font-bold p-2 text-center print:hidden animate-in fade-in">
            {thermalAlert}
          </div>
        )}

        {/* ======================================================== */}
        {/* Printable Invoice Page                                    */}
        {/* ======================================================== */}
        <div
          className={`print-modal-scroll overflow-y-auto flex flex-col items-center print:p-0 print:bg-white ${
            modalReadingMode
              ? 'p-0 bg-white'
              : 'p-4 sm:p-8 bg-slate-50 dark:bg-slate-950'
          }`}
        >
          <div ref={invoiceExportRef} className="w-full flex justify-center bg-transparent">
          {printFormat === 'tax_official' || modalReadingMode ? (
            <div className="w-full">
              <OfficialTaxInvoiceSheet
                storeSettings={storeSettings}
                data={{
                  invoiceNumber: invoice.invoiceNumber,
                  invoiceType: invoice.type,
                  isReturn: invoice.isReturn,
                  paymentKind: invoice.paymentMethod,
                  date: invoice.date,
                  partyName: invoice.partyName,
                  partyPhone: invoice.partyPhone || matchedCustomer?.phone,
                  partyVatNumber: invoice.partyVatNumber || matchedCustomer?.vatNumber,
                  warehouseName: invoice.warehouseName,
                  currencyCode: invoice.currencyCode || 'YER',
                  currencyLabel,
                  exchangeRate: invoice.exchangeRate,
                  items: invoice.items,
                  subtotal: invoice.subtotal,
                  discountAmount: discountVal,
                  otherFees: otherFeesVal,
                  taxAmount: invoice.taxAmount || 0,
                  netAmount: totalFinal,
                  paidAmount: invoice.paidAmount ?? totalFinal,
                  remainingAmount:
                    invoice.remainingAmount ?? Math.max(0, totalFinal - (invoice.paidAmount ?? totalFinal)),
                  currentPartyBalance: currentBalance,
                  notes: invoice.notes,
                  isLocked: invoice.isLocked,
                }}
              />
            </div>
          ) : printFormat === 'traditional' ? (
            /* Luxury Commercial Invoice Print Template (لكل صنف سطر مستقل) */
            <div
              className={`w-full max-w-2xl bg-white text-slate-950 p-6 sm:p-8 rounded-xl shadow-md border-2 border-slate-900 font-sans space-y-4 print:border-none print:shadow-none print:p-0 print:w-full ${
                storeSettings.printFontScale === 'small'
                  ? 'text-[11px]'
                  : storeSettings.printFontScale === 'large'
                  ? 'text-sm'
                  : 'text-xs'
              }`}
            >
              
              {/* ---------------------------------------------------- */}
              {/* 1. رأس الفاتورة (Header)                             */}
              {/* ---------------------------------------------------- */}
              <div className="text-center space-y-3 pb-3 border-b-2 border-slate-900">
                {/* Store Header Name, Address, VAT & Framed Invoice Type */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-right">
                    {storeSettings.logoUrl ? (
                      <img
                        src={storeSettings.logoUrl}
                        alt={storeSettings.storeName}
                        className="w-12 h-12 object-contain rounded-lg border border-slate-300 p-0.5 bg-white"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
                        <Building2 className="w-6 h-6" />
                      </div>
                    )}
                    <div className="space-y-0.5">
                      <div className="text-sm font-black text-slate-950">
                        {storeSettings.storeName || 'تاجر سوفت'}
                      </div>
                      <div className="text-[11px] font-medium text-slate-600">
                        العنوان: {storeSettings.address || 'المركز الرئيسي'}
                      </div>
                      <div className="text-[10px] font-mono font-bold text-slate-700">
                        الرقم الضريبي: {storeSettings.vatNumber || '300123456700003'}
                      </div>
                    </div>
                  </div>

                  {/* نوع الفاتورة (نقدي / آجل) في برواز فخم */}
                  <div className="inline-block border-2 border-slate-900 px-7 py-1.5 rounded-lg text-base sm:text-lg font-black tracking-wide bg-slate-50">
                    {invoiceTypeTitle}
                  </div>

                  <div className="text-xs font-bold text-slate-700 text-left space-y-0.5">
                    <div>هاتف: {storeSettings.phone || '777000000'}</div>
                    {storeSettings.merchantName && (
                      <div className="text-[11px] text-slate-600">{storeSettings.merchantName}</div>
                    )}
                    <div className="text-[11px] text-teal-800 font-black">
                      العملة: {currencyLabel}
                      {invoice.exchangeRate && invoice.exchangeRate !== 1 && invoice.currencyCode !== 'YER'
                        ? ` (صرف ${invoice.exchangeRate.toLocaleString('en-US')})`
                        : ''}
                    </div>
                  </div>
                </div>

                {/* العميل / المخزن / التاريخ / رقم الفاتورة */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-2 gap-x-6 text-xs text-right pt-2.5 border-t border-slate-200 bg-slate-50/60 p-2.5 rounded-lg">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">اسم {partyRoleLabel} :</span>
                      <span className="font-black text-slate-950 text-sm">{invoice.partyName}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">المخزن :</span>
                      <span className="font-bold text-slate-900">{warehouseDisplay}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-700">نوع الدفع :</span>
                      <span className="font-bold text-slate-900">{branchOrPayment}</span>
                    </div>
                  </div>

                  <div className="space-y-1.5 sm:text-left">
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      <span className="font-bold text-slate-700">رقم الفاتورة :</span>
                      <span className="font-black font-mono text-slate-950 text-sm">#{cleanInvoiceNo}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      <span className="font-bold text-slate-700">التاريخ :</span>
                      <span className="font-semibold text-slate-900">{dateWithDay}</span>
                    </div>
                    <div className="flex items-center gap-1.5 sm:justify-end">
                      <span className="font-bold text-slate-700">العملة والحالة :</span>
                      <span className="font-black text-slate-900">
                        {currencyLabel} ·{' '}
                        {invoice.postingStatus === 'draft'
                          ? 'مسودة غير مرحلة'
                          : invoice.postingStatus === 'approved' || invoice.isLocked
                          ? 'معتمد ومقفل'
                          : 'مرحل'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* شريط بيانات السجل الرسمية */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold text-slate-600 pt-1.5 border-t border-slate-200">
                  <span>الفرع: {recordBranch}</span>
                  <span>السنة المالية: <span className="font-mono">{recordYear}</span></span>
                  <span>المستخدم: {recordUser}</span>
                  <span>الإدخال: <span className="font-mono">{recordTimestamp}</span></span>
                </div>

              </div>

              {/* ---------------------------------------------------- */}
              {/* 2. جدول الأصناف (لكل صنف سطر مستقل)                 */}
              {/* م | اسم الصنف | الكمية | السعر | الخصم | الإجمالي    */}
              {/* ---------------------------------------------------- */}
              <div className="border-2 border-slate-900 rounded-md overflow-hidden">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-100 text-slate-950 font-black border-b-2 border-slate-900">
                    <tr>
                      <th className="p-2.5 w-10 text-center border-l border-slate-900">م</th>
                      <th className="p-2.5 border-l border-slate-900">اسم الصنف</th>
                      <th className="p-2.5 w-20 text-center border-l border-slate-900">الكمية</th>
                      <th className="p-2.5 w-24 text-center border-l border-slate-900">السعر</th>
                      <th className="p-2.5 w-20 text-center border-l border-slate-900">الخصم</th>
                      <th className="p-2.5 w-28 text-center">الإجمالي</th>
                    </tr>
                  </thead>
                  <tbody>
                    {invoice.items.map((item, idx) => {
                      const itemDisc = item.discount || 0;
                      const itemTotal =
                        item.subtotal ?? Math.max(0, item.quantity * item.unitPrice - itemDisc);
                      return (
                        <tr key={idx} className="border-b border-slate-300 last:border-b-0 odd:bg-white even:bg-slate-50/40">
                          {/* م */}
                          <td className="p-2.5 text-center font-mono font-bold text-slate-700 border-l border-slate-300">
                            {idx + 1}
                          </td>
                          {/* اسم الصنف */}
                          <td className="p-2.5 font-bold text-slate-950 border-l border-slate-300">
                            <span>{item.productName}</span>
                            {item.unit && (
                              <span className="text-[10px] font-semibold text-slate-500 mr-1.5">
                                ({item.unit})
                              </span>
                            )}
                            {storeSettings.printBarcodeOnInvoice && (
                              <div className="text-[10px] font-mono text-slate-500">
                                {products.find((p) => p.id === item.productId)?.barcode || item.productId}
                              </div>
                            )}
                          </td>
                          {/* الكمية (+ المجاني) */}
                          <td className="p-2.5 text-center font-mono font-bold tabular-nums text-slate-950 border-l border-slate-300">
                            <span>{item.quantity.toLocaleString('en-US')}</span>
                            {item.freeQuantity && item.freeQuantity > 0 ? (
                              <div className="text-[10px] font-bold text-emerald-700">
                                +{item.freeQuantity.toLocaleString('en-US')} مجاني
                              </div>
                            ) : null}
                          </td>
                          {/* السعر */}
                          <td className="p-2.5 text-center font-mono font-bold tabular-nums text-slate-950 border-l border-slate-300">
                            {item.unitPrice.toLocaleString('en-US')}
                          </td>
                          {/* الخصم */}
                          <td className="p-2.5 text-center font-mono font-semibold tabular-nums text-slate-700 border-l border-slate-300">
                            {itemDisc.toLocaleString('en-US')}
                          </td>
                          {/* الإجمالي */}
                          <td className="p-2.5 text-center font-mono font-black tabular-nums text-slate-950">
                            {itemTotal.toLocaleString('en-US')}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* ---------------------------------------------------- */}
              {/* 3. تذييل الفاتورة والملخص المالي (Footer Summary)     */}
              {/* ---------------------------------------------------- */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-start justify-between gap-4 pt-1">
                
                {/* QR Code and Verification Box */}
                {storeSettings.showQrOnInvoice !== false && (
                  <div className="flex items-center gap-3 p-3 border border-slate-300 rounded-lg bg-slate-50/50 flex-1">
                    <div className="bg-white p-1 rounded border border-slate-300 flex items-center justify-center shrink-0">
                      <OfficialQrSvg payload={qrPayload} size={64} />
                    </div>
                    <div className="text-[11px] text-slate-600 leading-relaxed">
                      <div className="font-black text-slate-900 mb-0.5">رمز التحقق الإلكتروني (QR)</div>
                      <div>نظام تاجر سوفت للفوترة والضريبة</div>
                      <div className="font-mono text-[10px] text-slate-500">رقم المرجع: {cleanInvoiceNo}</div>
                    </div>
                  </div>
                )}

                {/* Financial Summary Box */}
                <div className="w-full sm:w-80 border-2 border-slate-900 rounded-md overflow-hidden text-xs">
                  {/* إجمالي الكمية */}
                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">إجمالي الكمية :</span>
                    <span className="font-mono font-bold text-slate-950 tabular-nums">
                      {totalQty.toLocaleString('en-US')}
                    </span>
                  </div>

                  {/* إجمالي المبيعات / المشتريات */}
                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">
                      {isPurchase ? 'إجمالي المشتريات :' : 'إجمالي المبيعات :'}
                    </span>
                    <span className="font-mono font-bold text-slate-950 tabular-nums">
                      {subtotalVal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  {/* إجمالي الخصم */}
                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">إجمالي الخصم :</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {discountVal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  {/* الرسوم الأخرى */}
                  <div className="flex justify-between items-center p-2 border-b border-slate-300 bg-white">
                    <span className="font-bold text-slate-800">الرسوم الأخرى :</span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {otherFeesVal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  {/* الصافي النهائي */}
                  <div className="flex justify-between items-center p-2.5 bg-slate-900 text-white font-black text-sm">
                    <span>الصافي النهائي :</span>
                    <span className="font-mono text-base font-black tabular-nums">
                      {totalFinal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  {/* المبلغ المدفوع */}
                  <div className="flex justify-between items-center p-2 border-t border-slate-300 bg-white">
                    <span className="font-bold text-slate-700">المبلغ المدفوع :</span>
                    <span className="font-mono font-bold text-emerald-700 tabular-nums">
                      {paidVal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>

                  {/* المبلغ المتبقي (الذمة) */}
                  <div className="flex justify-between items-center p-2 bg-slate-50 text-slate-950 font-bold border-t border-slate-200">
                    <span>المبلغ المتبقي (الذمة) :</span>
                    <span className="font-mono font-black tabular-nums">
                      {remainingVal.toLocaleString('en-US')} {currencyLabel}
                    </span>
                  </div>
                </div>

              </div>

              {/* ---------------------------------------------------- */}
              {/* 4. التفقيط والتوقيع والختم وعبارة الشكر               */}
              {/* ---------------------------------------------------- */}
              <div className="pt-3 border-t-2 border-slate-900 space-y-2.5 text-xs">
                
                {/* تفقيط المبلغ بالحروف */}
                <div className="p-2.5 bg-slate-50 border border-slate-300 rounded-md font-bold text-slate-950 leading-relaxed">
                  <span className="text-slate-700">تفقيط المبلغ بالحروف : </span>
                  <span className="text-slate-950 font-black">{tafqeetText}</span>
                </div>

                {/* ملاحظات الحساب والرصيد */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-slate-900 font-bold">
                  <div>
                    * رصيد الحساب الحالي : {currentBalance.toLocaleString('en-US')} {currencyLabel}
                  </div>
                  {invoice.notes && (
                    <div className="text-slate-600 font-normal">
                      * ملاحظات : {invoice.notes}
                    </div>
                  )}
                </div>

                {/* توقيع المحاسب وخاتم المحل */}
                <div className="pt-4 grid grid-cols-2 gap-6 text-xs text-slate-700 text-center">
                  <div>
                    <div className="h-7 border-b border-dashed border-slate-400 mx-6 mb-1.5" />
                    <span className="font-black text-slate-900">توقيع المحاسب</span>
                  </div>
                  <div>
                    <div className="h-7 border-b border-dashed border-slate-400 mx-6 mb-1.5" />
                    <span className="font-black text-slate-900">خاتم المحل</span>
                  </div>
                </div>

                {/* عبارة الشكر للمتجر */}
                <div className="pt-2.5 text-center space-y-1 border-t border-dashed border-slate-400">
                  <div className="text-sm font-black text-slate-950">
                    * {storeSettings.storeName || 'تاجر سوفت'} *
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">
                    {storeSettings.invoiceFooterNote || 'شكراً لتعاملكم معنا، نسعد دائماً بخدمتكم ونتمنى لكم يوماً سعيداً!'}
                  </div>
                </div>

              </div>

            </div>
          ) : (
            /* Thermal 58mm / 80mm format matching paper width */
            <div
              className={`w-full bg-white text-slate-950 p-4 rounded-xl shadow-md border-2 border-slate-900 font-mono text-xs space-y-3 print:border-none print:shadow-none print:p-2 ${
                paperWidth === '58mm'
                  ? 'max-w-[240px] print:w-[58mm]'
                  : 'max-w-[340px] print:w-[80mm]'
              }`}
            >
              
              {/* Header Box */}
              <div className="text-center pb-2 border-b-2 border-dashed border-slate-900 space-y-2">
                {storeSettings.logoUrl && (
                  <img
                    src={storeSettings.logoUrl}
                    alt={storeSettings.storeName}
                    className="w-12 h-12 object-contain mx-auto rounded"
                  />
                )}
                <div className="text-base font-bold font-sans">
                  {storeSettings.storeName || 'تاجر سوفت'}
                </div>
                {storeSettings.merchantName && (
                  <div className="text-xs font-semibold font-sans text-slate-700">
                    {storeSettings.merchantName}
                  </div>
                )}
                <div className="inline-block border-2 border-slate-900 px-6 py-1 rounded text-sm font-black bg-slate-50 font-sans">
                  {invoiceTypeTitle}
                </div>
              </div>

              {/* Meta */}
              <div className="space-y-1 text-xs pb-2 border-b border-dashed border-slate-400">
                <div className="flex justify-between">
                  <span className="font-sans font-bold">التاريخ :</span>
                  <span>{dateWithDay}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">رقم الفاتورة :</span>
                  <span className="font-bold">{cleanInvoiceNo}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الفرع :</span>
                  <span className="font-sans">{branchOrPayment}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">العميل :</span>
                  <span className="font-bold font-sans">{invoice.partyName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الاعتماد :</span>
                  <span className="font-bold font-sans">
                    {invoice.postingStatus === 'draft'
                      ? 'مسودة'
                      : invoice.postingStatus === 'approved' || invoice.isLocked
                      ? 'معتمد ومقفل'
                      : 'مرحل'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الفرع / السنة :</span>
                  <span className="font-sans">{recordBranch} ({recordYear})</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">المستخدم :</span>
                  <span className="font-sans">{recordUser}</span>
                </div>
              </div>

              {/* Items */}
              <div className="space-y-1.5 pb-2 border-b-2 border-dashed border-slate-900">
                <div className="flex justify-between text-[11px] font-black border-b border-slate-400 pb-1 font-sans">
                  <span>الصنف (الوحدة)</span>
                  <span>الكمية × السعر = الإجمالي</span>
                </div>

                {invoice.items.map((it, idx) => (
                  <div key={idx} className="space-y-0.5 text-xs">
                    <div className="font-bold font-sans">
                      {it.productName} ({it.unit || '-'})
                      {it.freeQuantity && it.freeQuantity > 0 ? ` (+${it.freeQuantity} مجاني)` : ''}
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-800">
                      <span>{it.quantity} × {it.unitPrice.toLocaleString()}</span>
                      <span className="font-bold">{(it.subtotal ?? Math.max(0, it.quantity * it.unitPrice - (it.discount || 0))).toLocaleString()} {currencyLabel}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-1.5 text-xs pb-2 border-b-2 border-dashed border-slate-900">
                <div className="flex justify-between">
                  <span className="font-sans font-bold">الخصم :</span>
                  <span>{discountVal.toLocaleString()} {currencyLabel}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans font-bold">رسوم أخرى :</span>
                  <span>{otherFeesVal.toLocaleString()} {currencyLabel}</span>
                </div>
                <div className="flex justify-between font-black text-sm pt-1 border-t border-slate-400">
                  <span className="font-sans">الإجمالي النهائي :</span>
                  <span>{totalFinal.toLocaleString()} {currencyLabel}</span>
                </div>
              </div>

              {/* Tafqeet & Footer */}
              <div className="space-y-1.5 text-xs pt-1">
                <div className="text-[11px] font-bold font-sans bg-slate-50 p-1.5 rounded border border-slate-300">
                  تفقيط المبلغ بالحروف : {tafqeetText}
                </div>
                <div className="font-bold font-sans text-xs">
                  * رصيدك الحالي هو : {currentBalance.toLocaleString()} {currencyLabel}
                </div>

                {/* Barcode SVG + QR Verification Block for Thermal Printers */}
                {storeSettings.showQrOnInvoice !== false && (
                  <div className="pt-2 border-t border-dashed border-slate-400 flex flex-col items-center gap-1.5">
                    <svg
                      viewBox="0 0 180 28"
                      className="w-40 h-7 text-slate-950"
                      role="img"
                      aria-label={`باركود الفاتورة ${cleanInvoiceNo}`}
                    >
                      {Array.from({ length: 36 }).map((_, barIdx) => {
                        const charCode = cleanInvoiceNo.charCodeAt(barIdx % cleanInvoiceNo.length) || 49;
                        const w = ((charCode + barIdx * 7) % 3) + 1;
                        return (
                          <rect
                            key={barIdx}
                            x={barIdx * 5}
                            y={0}
                            width={w}
                            height={28}
                            fill="currentColor"
                          />
                        );
                      })}
                    </svg>
                    <span className="text-[10px] font-mono font-bold tracking-widest">
                      {invoice.invoiceNumber}
                    </span>
                    <div className="p-1 bg-white border border-slate-300 rounded">
                      <OfficialQrSvg payload={qrPayload} size={68} />
                    </div>
                  </div>
                )}

                <div className="text-center font-black font-sans text-sm pt-2 border-t border-dashed border-slate-400">
                  * {storeSettings.storeName || 'تاجر سوفت'}
                </div>
              </div>

            </div>
          )}
          </div>

          {/* Export Status Confirmation Banner (below preview sheet) */}
          {exportStatus && (
            <div
              className={`mt-4 w-full max-w-2xl rounded-xl border px-4 py-3 text-xs font-bold flex items-center justify-center gap-2 shadow-xs print:hidden animate-in fade-in ${
                exportStatus.ok
                  ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
                  : 'bg-rose-50 dark:bg-rose-950/60 border-rose-300 dark:border-rose-800 text-rose-800 dark:text-rose-200'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportStatus.text}</span>
            </div>
          )}

        </div>

        {/* Bottom Quick Export & Share Footer */}
        {!modalReadingMode && (
          <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadPng}
                disabled={exportingType !== null}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 disabled:opacity-60 rounded-xl shadow-xs transition-colors cursor-pointer"
              >
                {exportingType === 'png' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ImageDown className="w-4 h-4" />
                )}
                <span>تنزيل كصورة (PNG)</span>
              </button>

              <button
                type="button"
                onClick={handleExportPdf}
                disabled={exportingType !== null}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {exportingType === 'pdf' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileDown className="w-4 h-4" />
                )}
                <span>تنزيل كـ PDF</span>
              </button>

              <button
                type="button"
                onClick={handleWhatsappSharePng}
                disabled={exportingType !== null}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 disabled:opacity-60 rounded-xl transition-colors cursor-pointer"
              >
                {exportingType === 'whatsapp' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>مشاركة عبر الواتساب</span>
              </button>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 px-2.5 py-2 text-[11px] font-bold text-slate-600 dark:text-slate-300 hover:text-emerald-600 transition-colors"
              >
                <span>واتساب نصي</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => {
                setModalReadingMode(false);
                closeModal('invoicePreview');
              }}
              className="px-4 py-2 text-xs font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
