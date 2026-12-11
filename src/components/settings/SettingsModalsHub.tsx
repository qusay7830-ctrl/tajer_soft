import React, { useState } from 'react';
import {
  X,
  Percent,
  ArchiveRestore,
  FileSpreadsheet,
  Upload,
  Check,
  AlertTriangle,
  HelpCircle,
  Bug,
  Trash2,
  FileText,
  Download,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { parseBulkAccountsCsv, parseBulkProductsCsv } from '../../utils/settingsTools';
import {
  readTextFileSafely,
  triggerSafeFileDownload,
} from '../../utils/mediaPermissions';

export type ActiveSettingsModal =
  | null
  | 'bulkPrice'
  | 'archiveRestore'
  | 'bulkImport'
  | 'drafts'
  | 'guide'
  | 'errorLogs';

interface SettingsModalsHubProps {
  activeModal: ActiveSettingsModal;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export const SettingsModalsHub: React.FC<SettingsModalsHubProps> = ({
  activeModal,
  onClose,
  onNotify,
}) => {
  const {
    products,
    warehouses,
    storeSettings,
    bulkAdjustProductPrices,
    archivedProducts,
    restoreArchivedProduct,
    archivedAccounts,
    restoreArchivedAccount,
    bulkImportProducts,
    bulkImportAccounts,
    invoiceDrafts,
    deleteInvoiceDraft,
    errorLogs,
    clearErrorLogs,
    recordErrorLog,
    setActiveTab,
    setSalesSubView,
    setPurchaseSubView,
  } = useApp();

  // Bulk price adjustment states (#48)
  const [priceTarget, setPriceTarget] = useState<'salePrice' | 'wholesalePrice' | 'costPrice' | 'all'>('salePrice');
  const [pricePercent, setPricePercent] = useState<number>(5);

  // Archive tab (#47 & #65)
  const [archiveTab, setArchiveTab] = useState<'products' | 'accounts'>('products');

  // Bulk CSV Import states (#96)
  const [importKind, setImportKind] = useState<'products' | 'accounts'>('products');
  const [csvRawText, setCsvRawText] = useState('');

  if (!activeModal) return null;

  const defaultWhId =
    storeSettings.mainWarehouseId || storeSettings.defaultWarehouseId || warehouses[0]?.id || '';

  const handleDownloadCsvSample = () => {
    const sample =
      importKind === 'products'
        ? '\uFEFFاسم الصنف,الباركود,التصنيف,الوحدة,التكلفة,سعر البيع,سعر الجملة,الكمية,حد التنبيه\nسكر أبيض 5كيلو,6281001001,مواد غذائية,كيس,2800,3200,3000,40,5\nشاي ممتاز علبة,6281001002,مشروبات,علبة,1400,1700,1550,25,5'
        : '\uFEFFالاسم,النوع,الهاتف,الرصيد,سقف الدين\nمؤسسة الخير التجارية,عميل,777123456,0,500000\nشركة المورد الأول,مورد,777654321,0,0';
    const dl = triggerSafeFileDownload(
      sample,
      importKind === 'products' ? 'sample-products.csv' : 'sample-accounts.csv',
      'text/csv;charset=utf-8;'
    );
    if (!dl.ok && dl.errorMessage) {
      onNotify(dl.errorMessage);
    }
  };

  const handleCsvFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const readRes = await readTextFileSafely(file, {
      allowedExtensions: ['.csv', '.txt'],
      maxSizeMB: 10,
    });
    if (!readRes.ok || typeof readRes.text !== 'string') {
      onNotify(readRes.errorMessage || 'تعذر قراءة ملف CSV المختار.');
      return;
    }
    setCsvRawText(readRes.text);
  };

  const parsedProductsCount =
    importKind === 'products'
      ? parseBulkProductsCsv(csvRawText, defaultWhId, storeSettings.barcodePrefix || '628').length
      : 0;
  const parsedAccountsCount =
    importKind === 'accounts' ? parseBulkAccountsCsv(csvRawText).length : 0;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* 1. Bulk Price Adjustment (#48) */}
        {activeModal === 'bulkPrice' && (
          <>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                  <Percent className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    تعديل الأسعار الجماعي بنسبة مئوية (+/- %)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    تطبيق زيادة أو خصم نسبي فوري على جميع الأصناف المسجلة ({products.length} صنف)
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الأسعار المستهدفة بالتعديل
                  </label>
                  <select
                    value={priceTarget}
                    onChange={(e) => setPriceTarget(e.target.value as typeof priceTarget)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    <option value="salePrice">أسعار البيع بالتجزئة فقط</option>
                    <option value="wholesalePrice">أسعار الجملة ونصف الجملة فقط</option>
                    <option value="costPrice">أسعار التكلفة</option>
                    <option value="all">جميع الأسعار (بيع + جملة + تكلفة)</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                    النسبة المئوية (% — استخدم السالب للتخفيض)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={pricePercent}
                    onChange={(e) => setPricePercent(parseFloat(e.target.value) || 0)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold text-center"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {[-10, -5, 5, 10, 15, 20].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPricePercent(preset)}
                    className={`px-3 py-1.5 rounded-lg font-mono font-bold border cursor-pointer ${
                      pricePercent === preset
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {preset > 0 ? `+${preset}%` : `${preset}%`}
                  </button>
                ))}
              </div>

              {products.length === 0 && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>لا توجد أصناف حالياً لتعديل أسعارها. قم بإضافة أصناف أولاً.</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer">
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={products.length === 0 || pricePercent === 0}
                  onClick={() => {
                    const updated = bulkAdjustProductPrices(pricePercent, priceTarget);
                    onNotify(`تم تحديث أسعار ${updated} صنف بنسبة ${pricePercent > 0 ? '+' : ''}${pricePercent}% بنجاح!`);
                    onClose();
                  }}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer disabled:opacity-50"
                >
                  <Check className="w-4 h-4" />
                  <span>تطبيق التعديل الجماعي</span>
                </button>
              </div>
            </div>
          </>
        )}

        {/* 2. Archive Restore (#47 & #65) */}
        {activeModal === 'archiveRestore' && (
          <>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                  <ArchiveRestore className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    أرشيف الأصناف والحسابات المحذوفة
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    استعادة الأصناف أو حسابات العملاء والموردين التي تم حذفها سابقاً
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-4 overflow-y-auto flex-1 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setArchiveTab('products')}
                  className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                    archiveTab === 'products'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  الأصناف المؤرشفة ({archivedProducts.length})
                </button>
                <button
                  type="button"
                  onClick={() => setArchiveTab('accounts')}
                  className={`px-3.5 py-2 rounded-xl font-bold cursor-pointer ${
                    archiveTab === 'accounts'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  الحسابات المؤرشفة ({archivedAccounts.length})
                </button>
              </div>

              {archiveTab === 'products' ? (
                archivedProducts.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                    لا توجد أصناف محذوفة في الأرشيف حالياً.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {archivedProducts.map((p) => (
                      <div key={p.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                        <div>
                          <div className="font-bold text-slate-900 dark:text-white">{p.name}</div>
                          <div className="text-[11px] text-slate-500 font-mono">
                            {p.barcode} · بيع: {p.salePrice} · كمية: {p.quantity}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            restoreArchivedProduct(p.id);
                            onNotify(`تمت استعادة الصنف (${p.name}) بنجاح!`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                        >
                          استعادة للمخزن
                        </button>
                      </div>
                    ))}
                  </div>
                )
              ) : archivedAccounts.length === 0 ? (
                <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  لا توجد حسابات عملاء أو موردين في الأرشيف حالياً.
                </div>
              ) : (
                <div className="space-y-2">
                  {archivedAccounts.map((acc) => (
                    <div key={acc.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{acc.name}</div>
                        <div className="text-[11px] text-slate-500">
                          النوع: {acc.type} · الهاتف: {acc.phone || '—'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          restoreArchivedAccount(acc.id);
                          onNotify(`تمت استعادة حساب (${acc.name}) بنجاح!`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                      >
                        استعادة الحساب
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* 3. Bulk CSV Import (#96) */}
        {activeModal === 'bulkImport' && (
          <>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                  <FileSpreadsheet className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    الاستيراد الجماعي للأصناف والعملاء من CSV / Excel
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    ارفع ملف CSV أو الصق الصفوف لتأسيس بيانات محلك في ثوانٍ
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3.5 text-xs overflow-y-auto flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setImportKind('products')}
                    className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                      importKind === 'products' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    استيراد أصناف
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportKind('accounts')}
                    className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                      importKind === 'accounts' ? 'bg-teal-600 text-white' : 'bg-slate-100 dark:bg-slate-800'
                    }`}
                  >
                    استيراد عملاء وموردين
                  </button>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvSample}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تنزيل نموذج CSV</span>
                  </button>
                  <label className="min-h-[40px] flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-white font-bold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>اختيار ملف</span>
                    <input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={(e) => void handleCsvFileUpload(e)} className="sr-only" />
                  </label>
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300">
                {importKind === 'products'
                  ? 'ترتيب الأعمدة: الاسم , الباركود , التصنيف , الوحدة , التكلفة , سعر البيع , سعر الجملة , الكمية , حد التنبيه'
                  : 'ترتيب الأعمدة: الاسم , النوع (عميل/مورد) , الهاتف , الرصيد الافتتاحي , سقف الدين'}
              </div>

              <textarea
                rows={7}
                value={csvRawText}
                onChange={(e) => setCsvRawText(e.target.value)}
                placeholder={
                  importKind === 'products'
                    ? 'سكر 5 كيلو,6281001,غذائية,كيس,2800,3200,3000,40,5'
                    : 'محلات الأمل,عميل,777100200,0,250000'
                }
                className="w-full p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
              />

              <div className="flex items-center justify-between pt-1">
                <span className="font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                  السجلات الجاهزة للاستيراد:{' '}
                  <strong className="text-teal-600">
                    {importKind === 'products' ? parsedProductsCount : parsedAccountsCount}
                  </strong>
                </span>
                <div className="flex gap-2">
                  <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer">
                    إغلاق
                  </button>
                  <button
                    type="button"
                    disabled={(importKind === 'products' ? parsedProductsCount : parsedAccountsCount) === 0}
                    onClick={() => {
                      if (importKind === 'products') {
                        const rows = parseBulkProductsCsv(csvRawText, defaultWhId, storeSettings.barcodePrefix || '628');
                        const added = bulkImportProducts(rows);
                        onNotify(`تم استيراد ${added} صنف جديد إلى الدليل بنجاح!`);
                      } else {
                        const rows = parseBulkAccountsCsv(csvRawText);
                        const added = bulkImportAccounts(rows);
                        onNotify(`تم استيراد ${added} حساب عميل/مورد بنجاح!`);
                      }
                      setCsvRawText('');
                      onClose();
                    }}
                    className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-4 h-4" />
                    <span>اعتماد الاستيراد</span>
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* 4. Invoice Drafts (#22) */}
        {activeModal === 'drafts' && (
          <>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    مسودات الفواتير المعلقة ({invoiceDrafts.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    الفواتير المحفوظة مؤقتاً قبل الاعتماد النهائي
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-2.5 overflow-y-auto flex-1 text-xs">
              {invoiceDrafts.length === 0 ? (
                <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-700 rounded-xl">
                  لا توجد مسودات فواتير معلقة حالياً. يمكنك حفظ مسودة من شاشة المبيعات أو المشتريات.
                </div>
              ) : (
                invoiceDrafts.map((d) => (
                  <div key={d.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white">
                        {d.type === 'sale' ? 'مسودة مبيعات' : 'مسودة مشتريات'} — {d.partyName || 'بدون اسم'}
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {d.items.length} أصناف · {d.currencyCode} · {new Date(d.savedAt).toLocaleString('ar-YE')}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          if (d.type === 'sale') {
                            setSalesSubView('new');
                            setActiveTab('sales');
                          } else {
                            setPurchaseSubView('new');
                            setActiveTab('purchases');
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer"
                      >
                        فتح الشاشة
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteInvoiceDraft(d.id)}
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )}

        {/* 5. Interactive User Guide (#98) */}
        {activeModal === 'guide' && (
          <>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center">
                  <HelpCircle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    الدليل الإرشادي واختصارات نظام تاجر سوفت
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    مرجع عملي سريع لتشغيل المحل وإدارة المخزون والفواتير بدقة
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 text-xs leading-relaxed">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">1. خطوات البدء السريع (Clean Slate)</h4>
                <p className="text-slate-600 dark:text-slate-300">
                  أنشئ أول مخزن من قسم المستودعات ← أضف أصنافك (أو استوردها عبر Excel/CSV من الأداة #96) ← عرّف عملاءك ومورديك وسقف الدين لكل عميل ← ابدأ البيع والشراء مع ترحيل تلقائي للقيود.
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">2. تصدير الفواتير كصورة PNG أو PDF أو واتساب</h4>
                <p className="text-slate-600 dark:text-slate-300">
                  عند حفظ أو معاينة أي فاتورة، استخدم زر «تنزيل كصورة (PNG)» لحفظ نسخة فائقة الوضوح في معرض الجهاز أو زر «مشاركة عبر واتساب» لإرسالها للعميل فوراً، كما يدعم النظام وضع القراءة الضريبي (زر وضع القراءة أو Esc للخروج).
                </p>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-white mb-1">3. الأمان والنسخ الاحتياطي</h4>
                <p className="text-slate-600 dark:text-slate-300">
                  رمز PIN الافتراضي لمدير النظام هو <span className="font-mono font-bold">1234</span> عند تفعيل القفل. احتفظ دائماً بنسخة JSON على هاتفك عبر زر «نسخ احتياطي سريع للهاتف» أو فعّل التشفير المحلي في الأداة #74.
                </p>
              </div>
            </div>
          </>
        )}

        {/* 6. System Error Logs Viewer (#99) */}
        {activeModal === 'errorLogs' && (
          <>
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-600 text-white flex items-center justify-center">
                  <Bug className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    سجل تشخيص الأخطاء البرمجية والتقنية ({errorLogs.length})
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    مراقبة أي أخطاء تشغيل غير متوقعة في المتصفح أو قاعدة البيانات
                  </p>
                </div>
              </div>
              <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1 text-xs">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    recordErrorLog('Diagnostics', 'اختبار فحص مسجل الأخطاء (Diagnostic Test Entry)');
                    onNotify('تم تسجيل سطر اختبار تشخيصي.');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                >
                  تسجيل اختبار تشخيصي
                </button>
                {errorLogs.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      clearErrorLogs();
                      onNotify('تم تفريغ سجل الأخطاء التقنية.');
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>مسح السجل</span>
                  </button>
                )}
              </div>

              {errorLogs.length === 0 ? (
                <div className="p-8 text-center text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-800 rounded-xl font-bold">
                  النظام يعمل باستقرار تام — لا توجد أخطاء برمجية مسجلة.
                </div>
              ) : (
                <div className="space-y-2">
                  {errorLogs.map((err) => (
                    <div key={err.id} className="p-3 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/40 dark:bg-rose-950/20">
                      <div className="flex justify-between font-mono text-[10px] text-slate-500">
                        <span>{err.source}</span>
                        <span>{new Date(err.timestamp).toLocaleString('en-GB')}</span>
                      </div>
                      <div className="font-bold text-rose-800 dark:text-rose-200 mt-1">{err.message}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
