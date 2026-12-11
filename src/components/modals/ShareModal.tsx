import React, { useState } from 'react';
import {
  X,
  Share2,
  Download,
  Upload,
  Copy,
  Check,
  Send,
  Mail,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  copyTextSafely,
  readTextFileSafely,
  triggerSafeFileDownload,
} from '../../utils/mediaPermissions';

export const ShareModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    exportDatabaseJson,
    importDatabaseJson,
    invoices,
    vouchers,
    formatCurrency,
    currentRolePermissions,
    getBackupFileName,
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [pendingFilePreview, setPendingFilePreview] = useState<{
    fileName: string;
    rawJson: string;
    countsLabel: string;
  } | null>(null);

  if (!modalState.shareData) return null;

  const totalSales = invoices
    .filter((i) => i.type === 'sale')
    .reduce((acc, cur) => acc + cur.totalAmount, 0);

  const totalPurchases = invoices
    .filter((i) => i.type === 'purchase')
    .reduce((acc, cur) => acc + cur.totalAmount, 0);

  const receipts = vouchers
    .filter((v) => v.type === 'receipt')
    .reduce((acc, cur) => acc + cur.amount, 0);

  const payments = vouchers
    .filter((v) => v.type === 'payment')
    .reduce((acc, cur) => acc + cur.amount, 0);

  const dailySummaryText = `📊 *ملخص العمليات التجارية - تاجر سوفت*
📅 التاريخ: ${new Date().toLocaleDateString('ar-SA')}

📈 *المبيعات:*
• إجمالي الفواتير: ${invoices.filter((i) => i.type === 'sale').length} فاتورة
• إجمالي المبيعات: ${formatCurrency(totalSales)}

🛒 *المشتريات:*
• إجمالي الفواتير: ${invoices.filter((i) => i.type === 'purchase').length} فاتورة
• إجمالي المشتريات: ${formatCurrency(totalPurchases)}

💵 *الحركات النقدية:*
• مقبوضات نقدية (وارد): ${formatCurrency(receipts)}
• مدفوعات نقدية (منصرف): ${formatCurrency(payments)}
• صافي التدفق النقدي: ${formatCurrency(receipts - payments)}

_تم الإصدار آلياً بواسطة تطبيق تاجر سوفت ERP_`;

  const encodedSummary = encodeURIComponent(dailySummaryText);
  const whatsappHref = `https://wa.me/?text=${encodedSummary}`;
  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `ملخص العمليات والنسخ الاحتياطي - تاجر سوفت (${new Date().toLocaleDateString('ar-SA')})`
  )}&body=${encodedSummary}`;

  const handleCopySummary = async () => {
    const res = await copyTextSafely(dailySummaryText);
    if (res.ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } else {
      setImportStatus(res.errorMessage || 'تعذر النسخ إلى الحافظة.');
    }
  };

  const handleDownloadBackup = () => {
    if (!currentRolePermissions.canExportBackup) {
      setImportStatus('ليست لديك صلاحية تصدير النسخ الاحتياطية.');
      return;
    }
    const jsonStr = exportDatabaseJson();
    const fileName = getBackupFileName('json');
    const dl = triggerSafeFileDownload(jsonStr, fileName, 'application/json;charset=utf-8');
    setImportStatus(
      dl.ok
        ? `تم تنزيل ملف النسخة الاحتياطية (${fileName}) بنجاح!`
        : dl.errorMessage || 'تعذر تنزيل ملف النسخة الاحتياطية.'
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImportStatus(null);
    const readRes = await readTextFileSafely(file, {
      allowedExtensions: ['.json'],
      maxSizeMB: 25,
    });
    if (!readRes.ok || typeof readRes.text !== 'string') {
      setImportStatus(readRes.errorMessage || 'تعذر قراءة الملف المختار.');
      return;
    }
    try {
      const parsed = JSON.parse(readRes.text);
      if (!parsed || typeof parsed !== 'object') throw new Error('Invalid JSON');
      const items = Array.isArray(parsed.products) ? parsed.products.length : 0;
      const invs = Array.isArray(parsed.invoices) ? parsed.invoices.length : 0;
      const accs = Array.isArray(parsed.accounts) ? parsed.accounts.length : 0;
      setPendingFilePreview({
        fileName: file.name,
        rawJson: readRes.text,
        countsLabel: `${items} صنف · ${invs} فاتورة · ${accs} حساب`,
      });
    } catch {
      setImportStatus('صيغة الملف غير صالحة! الرجاء التأكد من اختيار ملف JSON خاص بالنظام.');
    }
  };

  const handleConfirmFileRestore = () => {
    if (!pendingFilePreview) return;
    const ok = importDatabaseJson(pendingFilePreview.rawJson);
    setPendingFilePreview(null);
    setImportStatus(
      ok
        ? 'تمت استعادة البيانات من الملف بنجاح!'
        : 'تعذر استعادة البيانات — تأكد من سلامة محتوى الملف.'
    );
  };

  const handleImportSubmit = () => {
    if (!importText.trim()) return;
    const ok = importDatabaseJson(importText.trim());
    if (ok) {
      setImportStatus('تمت استعادة البيانات بنجاح!');
      setTimeout(() => {
        setImportStatus(null);
        closeModal('shareData');
      }, 1500);
    } else {
      setImportStatus('خطأ في صيغة الملف! الرجاء التأكد من صحة كود JSON.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
        
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-indigo-50/50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-sm">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                مشاركة وتصدير البيانات
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مشاركة الملخص التجاري اليومي، والنسخ الاحتياطي لقاعدة البيانات
              </p>
            </div>
          </div>
          <button
            onClick={() => closeModal('shareData')}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          
          {/* Quick Share Summary */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-900 dark:text-white">
                ملخص الأعمال اليومي (جاهز للإرسال)
              </span>
              <div className="flex items-center gap-1.5">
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
                  onClick={handleCopySummary}
                  className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors cursor-pointer"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'تم النسخ!' : 'نسخ'}</span>
                </button>
              </div>
            </div>
            <pre className="text-[11px] font-sans text-slate-600 dark:text-slate-300 whitespace-pre-wrap bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 leading-relaxed">
              {dailySummaryText}
            </pre>
          </div>

          {/* Backup Download */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                  تصدير نسخة احتياطية كاملة (JSON)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  حفظ كافة الفواتير، الأصناف، السندات، الخزائن، والقيود في ملف محلي
                </p>
              </div>
              <button
                onClick={handleDownloadBackup}
                className="flex items-center gap-1 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950/60 hover:bg-emerald-200 rounded-lg transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>تحميل ملف النسخة</span>
              </button>
            </div>
          </div>

          {/* Restore Backup */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                استرجاع نسخة احتياطية سابقة
              </h4>
              <label className="min-h-[40px] flex items-center gap-1 px-3 py-1.5 text-[11px] font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg cursor-pointer hover:bg-indigo-100">
                <Upload className="w-3.5 h-3.5" />
                <span>اختيار ملف .json</span>
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={(e) => void handleFileUpload(e)}
                  className="sr-only"
                />
              </label>
            </div>
            {pendingFilePreview && (
              <div className="p-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 space-y-2">
                <div className="flex items-start gap-2 text-xs font-bold text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <div>تأكيد استعادة الملف ({pendingFilePreview.fileName})</div>
                    <div className="text-[11px] font-normal mt-0.5">
                      سيتم استبدال البيانات الحالية بمحتوى الملف ({pendingFilePreview.countsLabel}).
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setPendingFilePreview(null)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmFileRestore}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                  >
                    تأكيد الاستعادة
                  </button>
                </div>
              </div>
            )}
            <textarea
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="أو ألصق كود JSON الخاص بالنسخة الاحتياطية هنا لاستعادتها..."
              className="w-full text-xs p-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
            />
            {importStatus && (
              <div
                className={`text-xs p-2.5 rounded-lg font-semibold leading-relaxed ${
                  importStatus.includes('بنجاح')
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                }`}
              >
                {importStatus}
              </div>
            )}
            <button
              onClick={handleImportSubmit}
              disabled={!importText.trim()}
              className="w-full py-2 text-xs font-bold text-white bg-slate-800 dark:bg-slate-700 hover:bg-slate-900 rounded-lg disabled:opacity-40 transition-colors cursor-pointer"
            >
              استرجاع وتحديث قاعدة البيانات
            </button>
          </div>

        </div>

        {/* Footer */}
        <div className="p-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-850 flex justify-end">
          <button
            onClick={() => closeModal('shareData')}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
          >
            إغلاق
          </button>
        </div>

      </div>
    </div>
  );
};
