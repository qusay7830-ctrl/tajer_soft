import React, { useState } from 'react';
import {
  Printer,
  QrCode,
  FileText,
  Calendar,
  Coins,
  TrendingUp,
  ClipboardList,
  Inbox,
  FileSpreadsheet,
  ArrowLeftRight,
  PenTool,
  X,
  Check,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface PrintOptionsOnyxPanelProps {
  onNotify: (msg: string) => void;
  onBack: () => void;
}

// مفتاح التبديل بلون وردي مطابق تماماً للصور المرفقة
export const OnyxPinkSwitch: React.FC<{
  checked: boolean;
  onChange: (checked: boolean) => void;
  id?: string;
}> = ({ checked, onChange, id }) => {
  return (
    <div dir="ltr" className="inline-flex items-center shrink-0">
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        onClick={(e) => {
          e.stopPropagation();
          onChange(!checked);
        }}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out focus:outline-none ${
          checked ? 'bg-[#e91e63]' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ease-in-out mt-0.5 ${
            checked ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
};

export const PrintOptionsOnyxPanel: React.FC<PrintOptionsOnyxPanelProps> = ({
  onNotify,
}) => {
  const { storeSettings, updateStoreSettings } = useApp();

  // Dialog modal states
  const [activeModal, setActiveModal] = useState<
    'headerLines' | 'debitLabel' | 'creditLabel' | 'statementNote' | 'invoiceNote' | null
  >(null);
  const [tempText, setTempText] = useState('');

  const openModal = (
    type: 'headerLines' | 'debitLabel' | 'creditLabel' | 'statementNote' | 'invoiceNote'
  ) => {
    setActiveModal(type);
    if (type === 'debitLabel') {
      setTempText(storeSettings.printDebitLabel || 'مدين');
    } else if (type === 'creditLabel') {
      setTempText(storeSettings.printCreditLabel || 'دائن');
    } else if (type === 'statementNote') {
      setTempText(storeSettings.printStatementFooterNote || '');
    } else if (type === 'invoiceNote') {
      setTempText(storeSettings.printInvoiceFooterNote || '');
    }
  };

  const saveModal = () => {
    if (!activeModal) return;
    if (activeModal === 'debitLabel') {
      updateStoreSettings({ printDebitLabel: tempText.trim() || 'مدين' });
      onNotify('تم تعديل تسمية (مدين) بنجاح ✓');
    } else if (activeModal === 'creditLabel') {
      updateStoreSettings({ printCreditLabel: tempText.trim() || 'دائن' });
      onNotify('تم تعديل تسمية (دائن) بنجاح ✓');
    } else if (activeModal === 'statementNote') {
      updateStoreSettings({ printStatementFooterNote: tempText.trim() });
      onNotify('تم حفظ ملاحظة أسفل الكشف بنجاح ✓');
    } else if (activeModal === 'invoiceNote') {
      updateStoreSettings({ printInvoiceFooterNote: tempText.trim() });
      onNotify('تم حفظ ملاحظة أسفل الفاتورة بنجاح ✓');
    }
    setActiveModal(null);
  };

  const getLinesText = (count?: number) => {
    const c = count ?? 1;
    if (c === 1) return 'سطر واحد';
    if (c === 2) return 'سطران';
    if (c >= 3 && c <= 10) return `${c} أسطر`;
    return `${c} سطر`;
  };

  return (
    <div className="w-full max-w-md mx-auto text-right select-text animate-in fade-in duration-150" dir="rtl">
      {/* القائمة العمودية النظيفة مطابقة للصور المرفقة تماماً */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {/* 1. إظهار البيانات (مفتاح تبديل — طباعة البيانات الشخصية) */}
        <div
          onClick={() => {
            const next = !(storeSettings.printShowPersonalData ?? true);
            updateStoreSettings({ printShowPersonalData: next });
            onNotify(next ? 'تم تفعيل إظهار البيانات الشخصية' : 'تم تعطيل إظهار البيانات');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                إظهار البيانات
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                طباعة البيانات الشخصية
              </p>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printShowPersonalData ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printShowPersonalData: checked });
              onNotify(checked ? 'تم تفعيل إظهار البيانات الشخصية' : 'تم تعطيل إظهار البيانات');
            }}
          />
        </div>

        {/* 2. طباعة الفاتورة الإلكترونية (مفتاح تبديل) */}
        <div
          onClick={() => {
            const next = !(storeSettings.printElectronicInvoice ?? false);
            updateStoreSettings({ printElectronicInvoice: next });
            onNotify(next ? 'تم تفعيل طباعة الفاتورة الإلكترونية' : 'تم تعطيل طباعة الفاتورة الإلكترونية');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                طباعة الفاتورة الإلكترونية
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printElectronicInvoice ?? false}
            onChange={(checked) => {
              updateStoreSettings({ printElectronicInvoice: checked });
              onNotify(checked ? 'تم تفعيل طباعة الفاتورة الإلكترونية' : 'تم تعطيل طباعة الفاتورة الإلكترونية');
            }}
          />
        </div>

        {/* 3. عدد الأسطر أعلى الصفحة (سطر واحد) */}
        <div
          onClick={() => setActiveModal('headerLines')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                عدد الأسطر أعلى الصفحة
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                {getLinesText(storeSettings.printHeaderLinesCount)}
              </p>
            </div>
          </div>
        </div>

        {/* 4. طباعة البيانات تصاعديا (من التاريخ الأقدم للأحدث) */}
        <div
          onClick={() => {
            const next = !(storeSettings.printSortAscending ?? true);
            updateStoreSettings({ printSortAscending: next });
            onNotify(next ? 'تم تفعيل الترتيب التصاعدي' : 'تم تعطيل الترتيب التصاعدي');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Printer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                طباعة البيانات تصاعديا
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                من التاريخ الأقدم للأحدث
              </p>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printSortAscending ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printSortAscending: checked });
              onNotify(checked ? 'تم تفعيل الترتيب التصاعدي' : 'تم تعطيل الترتيب التصاعدي');
            }}
          />
        </div>

        {/* 5. إظهار التاريخ (إظهار التاريخ أسفل الطباعة) */}
        <div
          onClick={() => {
            const next = !(storeSettings.printShowDate ?? true);
            updateStoreSettings({ printShowDate: next });
            onNotify(next ? 'تم تفعيل إظهار التاريخ' : 'تم تعطيل إظهار التاريخ');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Calendar className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                إظهار التاريخ
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                إظهار التاريخ أسفل الطباعة
              </p>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printShowDate ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printShowDate: checked });
              onNotify(checked ? 'تم تفعيل إظهار التاريخ' : 'تم تعطيل إظهار التاريخ');
            }}
          />
        </div>

        {/* 6. طباعة الحساب بجميع العملات */}
        <div
          onClick={() => {
            const next = !(storeSettings.printAllCurrencies ?? true);
            updateStoreSettings({ printAllCurrencies: next });
            onNotify(next ? 'تم تفعيل طباعة الحساب بجميع العملات' : 'تم تعطيل طباعة الحساب بجميع العملات');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <Coins className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                طباعة الحساب بجميع العملات
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printAllCurrencies ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printAllCurrencies: checked });
              onNotify(checked ? 'تم تفعيل طباعة الحساب بجميع العملات' : 'تم تعطيل طباعة الحساب بجميع العملات');
            }}
          />
        </div>

        {/* 7. مدين */}
        <div
          onClick={() => openModal('debitLabel')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                مدين
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                {storeSettings.printDebitLabel || 'مدين'}
              </p>
            </div>
          </div>
        </div>

        {/* 8. دائن */}
        <div
          onClick={() => openModal('creditLabel')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                دائن
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                {storeSettings.printCreditLabel || 'دائن'}
              </p>
            </div>
          </div>
        </div>

        {/* 9. ملاحظة أسفل الكشف */}
        <div
          onClick={() => openModal('statementNote')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                ملاحظة أسفل الكشف
              </span>
              {storeSettings.printStatementFooterNote && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                  {storeSettings.printStatementFooterNote}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 10. ملاحظة أسفل الفاتورة */}
        <div
          onClick={() => openModal('invoiceNote')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <Inbox className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                ملاحظة أسفل الفاتورة
              </span>
              {storeSettings.printInvoiceFooterNote && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                  {storeSettings.printInvoiceFooterNote}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* 11. إظهار رصيد الحساب أسفل السند */}
        <div
          onClick={() => {
            const next = !(storeSettings.printShowBalanceBelowVoucher ?? true);
            updateStoreSettings({ printShowBalanceBelowVoucher: next });
            onNotify(next ? 'تم تفعيل إظهار الرصيد أسفل السند' : 'تم تعطيل إظهار الرصيد أسفل السند');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                إظهار رصيد الحساب أسفل السند
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printShowBalanceBelowVoucher ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printShowBalanceBelowVoucher: checked });
              onNotify(checked ? 'تم تفعيل إظهار الرصيد أسفل السند' : 'تم تعطيل إظهار الرصيد أسفل السند');
            }}
          />
        </div>

        {/* 12. تفقيط الأرقام */}
        <div
          onClick={() => {
            const next = !(storeSettings.printNumberToWords ?? true);
            updateStoreSettings({ printNumberToWords: next });
            onNotify(next ? 'تم تفعيل تفقيط الأرقام' : 'تم تعطيل تفقيط الأرقام');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                تفقيط الأرقام
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printNumberToWords ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printNumberToWords: checked });
              onNotify(checked ? 'تم تفعيل تفقيط الأرقام' : 'تم تعطيل تفقيط الأرقام');
            }}
          />
        </div>

        {/* 13. إخفاء عمود المستند في الكشف */}
        <div
          onClick={() => {
            const next = !(storeSettings.printHideDocColumnInStatement ?? true);
            updateStoreSettings({ printHideDocColumnInStatement: next });
            onNotify(next ? 'تم تفعيل إخفاء عمود المستند' : 'تم إظهار عمود المستند');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                إخفاء عمود المستند في الكشف
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printHideDocColumnInStatement ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printHideDocColumnInStatement: checked });
              onNotify(checked ? 'تم تفعيل إخفاء عمود المستند' : 'تم إظهار عمود المستند');
            }}
          />
        </div>

        {/* 14. إجمالي العمليات أسفل الحساب */}
        <div
          onClick={() => {
            const next = !(storeSettings.printTotalOperationsBelowAccount ?? true);
            updateStoreSettings({ printTotalOperationsBelowAccount: next });
            onNotify(next ? 'تم تفعيل إجمالي العمليات أسفل الحساب' : 'تم تعطيل إجمالي العمليات أسفل الحساب');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                إجمالي العمليات أسفل الحساب
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printTotalOperationsBelowAccount ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printTotalOperationsBelowAccount: checked });
              onNotify(checked ? 'تم تفعيل إجمالي العمليات أسفل الحساب' : 'تم تعطيل إجمالي العمليات أسفل الحساب');
            }}
          />
        </div>

        {/* 15. طباعة كل فاتورة في صفحة */}
        <div
          onClick={() => {
            const next = !(storeSettings.printEachInvoiceOnPage ?? true);
            updateStoreSettings({ printEachInvoiceOnPage: next });
            onNotify(next ? 'تم تفعيل طباعة كل فاتورة في صفحة' : 'تم تعطيل طباعة كل فاتورة في صفحة');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                طباعة كل فاتورة في صفحة
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printEachInvoiceOnPage ?? true}
            onChange={(checked) => {
              updateStoreSettings({ printEachInvoiceOnPage: checked });
              onNotify(checked ? 'تم تفعيل طباعة كل فاتورة في صفحة' : 'تم تعطيل طباعة كل فاتورة في صفحة');
            }}
          />
        </div>

        {/* 16. طباعة التوقيع في الفواتير */}
        <div
          onClick={() => {
            const next = !(storeSettings.printSignatureOnInvoices ?? false);
            updateStoreSettings({ printSignatureOnInvoices: next });
            onNotify(next ? 'تم تفعيل طباعة التوقيع في الفواتير' : 'تم تعطيل طباعة التوقيع في الفواتير');
          }}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs">
              <PenTool className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                طباعة التوقيع في الفواتير
              </span>
            </div>
          </div>
          <OnyxPinkSwitch
            checked={storeSettings.printSignatureOnInvoices ?? false}
            onChange={(checked) => {
              updateStoreSettings({ printSignatureOnInvoices: checked });
              onNotify(checked ? 'تم تفعيل طباعة التوقيع في الفواتير' : 'تم تعطيل طباعة التوقيع في الفواتير');
            }}
          />
        </div>
      </div>

      {/* مودال عدد الأسطر أعلى الصفحة */}
      {activeModal === 'headerLines' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            className="w-full max-w-xs bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                عدد الأسطر أعلى الصفحة
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-1.5 py-1">
              {[1, 2, 3, 4, 5].map((num) => {
                const isSelected = (storeSettings.printHeaderLinesCount ?? 1) === num;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => {
                      updateStoreSettings({ printHeaderLinesCount: num });
                      onNotify(`تم ضبط الترويسة على ${getLinesText(num)} ✓`);
                      setActiveModal(null);
                    }}
                    className={`w-full px-3.5 py-2.5 rounded-xl text-right text-xs font-bold transition-all flex items-center justify-between cursor-pointer ${
                      isSelected
                        ? 'bg-[#16809c] text-white shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    <span>{getLinesText(num)}</span>
                    {isSelected && <Check className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* مودال تعديل النصوص (مدين / دائن / الملاحظات) */}
      {(activeModal === 'debitLabel' ||
        activeModal === 'creditLabel' ||
        activeModal === 'statementNote' ||
        activeModal === 'invoiceNote') && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                {activeModal === 'debitLabel' && 'تعديل تسمية (مدين)'}
                {activeModal === 'creditLabel' && 'تعديل تسمية (دائن)'}
                {activeModal === 'statementNote' && 'ملاحظة أسفل الكشف'}
                {activeModal === 'invoiceNote' && 'ملاحظة أسفل الفاتورة'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {activeModal === 'statementNote' || activeModal === 'invoiceNote' ? (
              <textarea
                rows={4}
                autoFocus
                value={tempText}
                onChange={(e) => setTempText(e.target.value)}
                placeholder="اكتب الملاحظة التي ستظهر أسفل الطباعة..."
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#16809c]"
              />
            ) : (
              <input
                type="text"
                autoFocus
                value={tempText}
                onChange={(e) => setTempText(e.target.value)}
                placeholder="أدخل النص..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16809c]"
              />
            )}

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={saveModal}
                className="flex-1 py-2.5 rounded-xl bg-[#16809c] hover:bg-[#13768f] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
              >
                حفظ
              </button>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
