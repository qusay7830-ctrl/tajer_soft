import React, { useMemo, useState, useEffect } from 'react';
import {
  Receipt,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  Users,
  Plus,
  Trash2,
  X,
  CheckCircle2,
  Wallet,
  Printer,
  BookOpen,
  Scale,
  FileSpreadsheet,
  Bell,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CashDrawer, CurrencyCode, Voucher, VoucherExpenseCategory } from '../../types';
import { VouchersArchiveScreen } from './VouchersArchiveScreen';
import { VoucherScreen } from './VoucherScreen';
import { DailyJournalScreen } from './DailyJournalScreen';
import { CashAccountTransferScreen } from './CashAccountTransferScreen';
import { DebitCreditNoteScreen } from './DebitCreditNoteScreen';
import { VoucherPrintModal } from '../modals/VoucherPrintModal';

const EXPENSE_CATEGORIES: Array<{ id: VoucherExpenseCategory; label: string }> = [
  { id: 'rent', label: 'إيجارات ومقرات' },
  { id: 'salaries', label: 'رواتب وأجور' },
  { id: 'utilities', label: 'كهرباء ومياه وإنترنت' },
  { id: 'transport', label: 'نقل وشحن ومواصلات' },
  { id: 'hospitality', label: 'ضيافة ونظافة' },
  { id: 'maintenance', label: 'صيانة وتشغيل' },
  { id: 'general', label: 'مصروفات تشغيلية أخرى' },
];

const resolveDrwCurrency = (d?: CashDrawer): CurrencyCode => {
  if (!d) return 'YER';
  if (d.currencyCode === 'SAR' || d.currencySymbol?.includes('سعودي') || d.currencySymbol === 'ر.س') return 'SAR';
  if (d.currencyCode === 'USD' || d.currencySymbol?.includes('دولار') || d.currencySymbol === '$') return 'USD';
  return (d.currencyCode as CurrencyCode) || 'YER';
};

export const VouchersView: React.FC = () => {
  const {
    editingVoucher,
    setEditingVoucher,
    accounts,
    cashDrawers,
    currencies,
    vouchers,
    addVoucher,
    deleteVoucher,
    submitBatchReceiptVoucher,
    openModal,
    setActiveTab,
    getCurrencyRateInYER,
    convertToBaseYER,
    formatCurrency,
    vouchersInitialState,
    setVouchersInitialState,
    notificationPermission,
    enableVoucherBackgroundNotifications,
  } = useApp();
  const [notifBannerDismissed, setNotifBannerDismissed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('tajer_notif_banner_dismissed') === '1';
    } catch {
      return false;
    }
  });
  const [notifBannerFeedback, setNotifBannerFeedback] = useState<string | null>(null);
  const [subView, setSubView] = useState<'archive' | 'new' | 'expenses' | 'journal' | 'transfer' | 'debit_credit_note'>(() =>
    editingVoucher ? 'new' : vouchersInitialState?.subView || 'archive'
  );
  const [newVoucherType, setNewVoucherType] = useState<'receipt' | 'payment'>(
    () => vouchersInitialState?.type || 'receipt'
  );
  const [previewState, setPreviewState] = useState<{ voucher: Voucher; autoPrint: boolean } | null>(null);

  useEffect(() => {
    if (!vouchersInitialState) return;
    setEditingVoucher(null);
    if (vouchersInitialState.type) {
      setNewVoucherType(vouchersInitialState.type);
    }
    setSubView(vouchersInitialState.subView);
    setVouchersInitialState(null);
  }, [vouchersInitialState, setVouchersInitialState, setEditingVoucher]);

  // #34 سند القبض الجماعي
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchSourceBox, setBatchSourceBox] = useState(() => cashDrawers[0]?.name || 'الصندوق الرئيسي');
  const [batchCurrency, setBatchCurrency] = useState<CurrencyCode>('YER');
  const [batchDate, setBatchDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [batchRows, setBatchRows] = useState<Array<{ partyName: string; amount: string; notes: string }>>([
    { partyName: '', amount: '', notes: '' },
    { partyName: '', amount: '', notes: '' },
  ]);
  const [batchFeedback, setBatchFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Operating Expenses Quick Form State
  const [expTitle, setExpTitle] = useState('');
  const [expCategory, setExpCategory] = useState<VoucherExpenseCategory>('rent');
  const [expSourceBox, setExpSourceBox] = useState(() => cashDrawers[0]?.name || 'الصندوق الرئيسي');
  const [expCurrency, setExpCurrency] = useState<CurrencyCode>(() => resolveDrwCurrency(cashDrawers[0]));
  const [expRate, setExpRate] = useState<number>(() =>
    getCurrencyRateInYER(resolveDrwCurrency(cashDrawers[0]))
  );
  const [expAmount, setExpAmount] = useState('');
  const [expDate, setExpDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [expNotes, setExpNotes] = useState('');
  const [expNotice, setExpNotice] = useState<string | null>(null);
  const [expFilterCat, setExpFilterCat] = useState<'all' | VoucherExpenseCategory>('all');

  const customersList = accounts.filter((a) => a.type === 'customer');
  const activeCurrObj = currencies.find((c) => c.code === batchCurrency) || currencies[0];

  const treasuryOptions = useMemo(() => {
    const map = new Map<string, { name: string; balance: number; currencyCode: CurrencyCode; currencySymbol: string }>();
    cashDrawers.forEach((d) => {
      const code = resolveDrwCurrency(d);
      map.set(d.name, {
        name: d.name,
        balance: d.currentBalance,
        currencyCode: code,
        currencySymbol: d.currencySymbol || (code === 'SAR' ? 'ر.س' : code === 'USD' ? '$' : 'ر.ي'),
      });
    });
    accounts
      .filter((a) => a.type === 'treasury' || a.type === 'bank')
      .forEach((a) => {
        if (!map.has(a.name)) {
          map.set(a.name, { name: a.name, balance: a.balance, currencyCode: 'YER', currencySymbol: 'ر.ي' });
        }
      });
    return Array.from(map.values());
  }, [cashDrawers, accounts]);

  const expenseVouchers = useMemo(
    () =>
      vouchers.filter(
        (v) =>
          v.type === 'payment' &&
          (Boolean(v.expenseCategory) || v.category === 'مصروفات تشغيلية') &&
          (expFilterCat === 'all' || v.expenseCategory === expFilterCat)
      ),
    [vouchers, expFilterCat]
  );

  const expensesTotalByCategory = useMemo(() => {
    const totals: Record<string, number> = {};
    vouchers
      .filter((v) => v.type === 'payment')
      .forEach((v) => {
        const cat = v.expenseCategory || 'general';
        totals[cat] = (totals[cat] || 0) + convertToBaseYER(v.amount, v.currencyCode || 'YER', v.exchangeRate);
      });
    return totals;
  }, [vouchers, convertToBaseYER]);

  const handleExpBoxChange = (boxName: string) => {
    setExpSourceBox(boxName);
    const matched = treasuryOptions.find((t) => t.name === boxName);
    if (matched) {
      setExpCurrency(matched.currencyCode);
      setExpRate(matched.currencyCode === 'YER' ? 1 : getCurrencyRateInYER(matched.currencyCode));
    }
  };

  const handleExpCurrencyChange = (code: CurrencyCode) => {
    setExpCurrency(code);
    setExpRate(code === 'YER' ? 1 : getCurrencyRateInYER(code));
  };

  const handleSaveOperatingExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmt = Math.max(0, parseFloat(expAmount) || 0);
    if (!expTitle.trim() || numericAmt <= 0) {
      setExpNotice('يرجى إدخال بيان المصروف والمبلغ بشكل صحيح.');
      return;
    }
    const currSym = expCurrency === 'SAR' ? 'سعودي' : expCurrency === 'USD' ? 'دولار' : 'يمني';
    const created = addVoucher({
      type: 'payment',
      partyName: expTitle.trim(),
      amount: numericAmt,
      date: expDate,
      sourceAccount: expSourceBox,
      currencyCode: expCurrency,
      currencySymbol: currSym,
      exchangeRate: expCurrency === 'YER' ? 1 : Math.max(0.01, expRate),
      notes: expNotes.trim() || `مصروف تشغيلي (${EXPENSE_CATEGORIES.find((c) => c.id === expCategory)?.label || 'تشغيلي'})`,
      category: 'مصروفات تشغيلية',
      expenseCategory: expCategory,
      voucherPaymentMethod: 'cash',
      isPettyCash: false,
    });
    setExpTitle('');
    setExpAmount('');
    setExpNotes('');
    setExpNotice(
      `تم تسجيل المصروف (${created.voucherNumber}) بمبلغ ${numericAmt.toLocaleString('en-US')} ${currSym} وخصمه من "${expSourceBox}" تلقائياً.`
    );
    setTimeout(() => setExpNotice(null), 4500);
  };

  const handleBatchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = submitBatchReceiptVoucher({
      entries: batchRows.map((r) => ({
        partyName: r.partyName,
        amount: Math.max(0, parseFloat(r.amount) || 0),
        notes: r.notes.trim() || undefined,
      })),
      sourceAccount: batchSourceBox,
      currencyCode: batchCurrency,
      currencySymbol: activeCurrObj?.symbol || 'يمني',
      date: batchDate,
    });
    setBatchFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setBatchRows([
        { partyName: '', amount: '', notes: '' },
        { partyName: '', amount: '', notes: '' },
      ]);
      setBatchModalOpen(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* شريط تبديل سريع بين الأرشيف وسندات القبض والصرف والمصروفات التشغيلية */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-2 flex flex-wrap items-center justify-between gap-2 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setSubView('archive');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'archive'
                ? 'bg-slate-900 text-white dark:bg-teal-600'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-750'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>سجل السندات والأرشيف</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setNewVoucherType('receipt');
              setSubView('new');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'new' && newVoucherType === 'receipt' && !editingVoucher
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            <span>سند قبض جديد (+)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setNewVoucherType('payment');
              setSubView('new');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'new' && newVoucherType === 'payment' && !editingVoucher
                ? 'bg-rose-600 text-white shadow-xs'
                : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 hover:bg-rose-100'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>سند صرف جديد (-)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setSubView('expenses');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'expenses'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>المصروفات التشغيلية</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setSubView('journal');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'journal'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100'
            }`}
          >
            <Scale className="w-3.5 h-3.5" />
            <span>سند قيد يومي</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setSubView('transfer');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'transfer'
                ? 'bg-sky-600 text-white shadow-xs'
                : 'bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100'
            }`}
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>تحويل صناديق وحسابات</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingVoucher(null);
              setSubView('debit_credit_note');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              subView === 'debit_credit_note'
                ? 'bg-violet-600 text-white shadow-xs'
                : 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800 hover:bg-violet-100'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>إشعار مدين / دائن</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setBatchFeedback(null);
              setBatchModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="تحصيل مبالغ من عدة عملاء في عملية واحدة (#34)"
          >
            <Users className="w-3.5 h-3.5" />
            <span>سند قبض جماعي (#34)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('cash_closure')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="إغلاق اليومية ومطابقة الصندوق والتحويل النقدي بين الصناديق والبنوك"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>إغلاق اليومية / مطابقة الصندوق</span>
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 px-2">
          دعم متعدد العملات (يمني / سعودي / دولار) وتحديث فوري للصناديق
        </span>
      </div>

      {notificationPermission === 'default' && !notifBannerDismissed && (
        <div className="bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <img
              src="/icon-192.png"
              alt="تاجر سوفت"
              className="w-7 h-7 rounded-lg object-cover border border-emerald-700/20 shrink-0"
            />
            <span className="font-bold text-emerald-900 dark:text-emerald-200">
              فعّل إشعارات الخلفية لتصلك تنبيهات بأيقونة تاجر سوفت الأصلية فور إضافة أي سند من المستخدمين.
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                const res = await enableVoucherBackgroundNotifications();
                setNotifBannerFeedback(res.message);
                setTimeout(() => setNotifBannerFeedback(null), 4000);
              }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0E5A44] hover:bg-emerald-800 text-white font-bold cursor-pointer"
            >
              <Bell className="w-3.5 h-3.5" />
              <span>تفعيل الإشعارات</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifBannerDismissed(true);
                try {
                  localStorage.setItem('tajer_notif_banner_dismissed', '1');
                } catch {
                  // ignore
                }
              }}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 cursor-pointer"
              title="إخفاء"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {notifBannerFeedback && (
        <div className="p-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center justify-between gap-2">
          <span>{notifBannerFeedback}</span>
          <button type="button" onClick={() => setNotifBannerFeedback(null)} className="underline cursor-pointer">
            إغلاق
          </button>
        </div>
      )}

      {batchFeedback && (
        <div
          className={`p-3 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            batchFeedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {batchFeedback.text}
          </span>
          <button type="button" onClick={() => setBatchFeedback(null)} className="underline cursor-pointer">
            إغلاق
          </button>
        </div>
      )}

      {subView === 'archive' ? (
        <VouchersArchiveScreen
          onOpenNewVoucher={(type) => {
            setEditingVoucher(null);
            setNewVoucherType(type || 'receipt');
            setSubView('new');
          }}
          onEditVoucher={(vch) => {
            setEditingVoucher(vch);
            setNewVoucherType(vch.type);
            setSubView('new');
          }}
          onPreviewVoucher={(voucher, autoPrint = false) =>
            setPreviewState({ voucher, autoPrint })
          }
        />
      ) : subView === 'expenses' ? (
        <div className="space-y-4 max-w-5xl mx-auto pb-12">
          {/* Quick Operating Expense Registration Card */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-amber-200 dark:border-amber-900/60 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-700 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-white">
                    إدارة المصروفات التشغيلية (مربوطة بالصناديق والعملات)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تسجيل مصاريف الإيجار والرواتب والكهرباء والنقل مع خصم فوري من الصندوق أو البنك بنفس العملة
                  </p>
                </div>
              </div>
              <div className="text-xs font-mono font-black text-rose-600 dark:text-rose-400 tabular-nums">
                إجمالي المصروفات: {formatCurrency(Object.values(expensesTotalByCategory).reduce((a, b) => a + b, 0))}
              </div>
            </div>

            {expNotice && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{expNotice}</span>
              </div>
            )}

            <form onSubmit={handleSaveOperatingExpense} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">تصنيف المصروف *</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value as VoucherExpenseCategory)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                >
                  {EXPENSE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">بيان المصروف / الجهة *</label>
                <input
                  type="text"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  placeholder="مثال: إيجار المعرض - فاتورة كهرباء"
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">الصندوق / الحساب الصارف *</label>
                <select
                  value={expSourceBox}
                  onChange={(e) => handleExpBoxChange(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                >
                  {treasuryOptions.length === 0 ? (
                    <option value="الصندوق الرئيسي">الصندوق الرئيسي</option>
                  ) : (
                    treasuryOptions.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name} ({d.balance.toLocaleString('en-US')} {d.currencySymbol})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">العملة</label>
                  <select
                    value={expCurrency}
                    onChange={(e) => handleExpCurrencyChange(e.target.value as CurrencyCode)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">سعر الصرف</label>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    readOnly={expCurrency === 'YER'}
                    value={expCurrency === 'YER' ? 1 : expRate}
                    onChange={(e) => setExpRate(Math.max(0.01, parseFloat(e.target.value) || 1))}
                    className={`w-full px-2.5 py-2 rounded-xl border font-mono font-bold tabular-nums text-center ${
                      expCurrency === 'YER'
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500'
                        : 'border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-slate-900'
                    }`}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">المبلغ *</label>
                  <input
                    type="number"
                    min={0.01}
                    step="any"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-black tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">التاريخ</label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-end gap-2">
                <div className="flex-1">
                  <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">ملاحظات</label>
                  <input
                    type="text"
                    value={expNotes}
                    onChange={(e) => setExpNotes(e.target.value)}
                    placeholder="رقم الفاتورة أو البيان..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>ترحيل المصروف</span>
                </button>
              </div>
            </form>
          </div>

          {/* Category Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
            {EXPENSE_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setExpFilterCat((prev) => (prev === c.id ? 'all' : c.id))}
                className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                  expFilterCat === c.id
                    ? 'bg-amber-600 text-white border-amber-600'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-amber-400'
                }`}
              >
                <span className={`block text-[11px] font-bold truncate ${expFilterCat === c.id ? 'text-amber-100' : 'text-slate-500 dark:text-slate-400'}`}>
                  {c.label}
                </span>
                <span className="font-mono font-black text-sm tabular-nums mt-1 block">
                  {Math.round(expensesTotalByCategory[c.id] || 0).toLocaleString('en-US')} ر.ي
                </span>
              </button>
            ))}
          </div>

          {/* Recorded Operating Expenses Table */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-xs">
            <div className="p-3.5 border-b border-slate-100 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-900 dark:text-white">
                سجل المصروفات التشغيلية ({expenseVouchers.length})
              </span>
              {expFilterCat !== 'all' && (
                <button
                  type="button"
                  onClick={() => setExpFilterCat('all')}
                  className="text-amber-600 font-bold hover:underline cursor-pointer"
                >
                  عرض جميع التصنيفات
                </button>
              )}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-750 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3">رقم السند</th>
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">التصنيف</th>
                    <th className="p-3">البيان / الجهة</th>
                    <th className="p-3">الصندوق / الحساب</th>
                    <th className="p-3 text-left">المبلغ بالعملة</th>
                    <th className="p-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                  {expenseVouchers.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-slate-400">
                        لا توجد مصروفات تشغيلية مسجلة في هذا التصنيف بعد.
                      </td>
                    </tr>
                  ) : (
                    expenseVouchers.map((v) => {
                      const catLabel = EXPENSE_CATEGORIES.find((c) => c.id === v.expenseCategory)?.label || 'مصروف تشغيلي';
                      return (
                        <tr key={v.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-750/60">
                          <td className="p-3 font-mono font-bold text-slate-600 dark:text-slate-300">{v.voucherNumber}</td>
                          <td className="p-3 font-mono tabular-nums text-slate-500">{v.date}</td>
                          <td className="p-3 font-semibold text-amber-700 dark:text-amber-400">{catLabel}</td>
                          <td className="p-3 font-bold text-slate-900 dark:text-white">
                            <div>{v.partyName}</div>
                            {v.notes && <div className="text-[11px] font-normal text-slate-400">{v.notes}</div>}
                          </td>
                          <td className="p-3 text-slate-700 dark:text-slate-300">{v.sourceAccount}</td>
                          <td className="p-3 text-left font-mono font-black text-rose-600 dark:text-rose-400 tabular-nums">
                            {v.amount.toLocaleString('en-US')} {v.currencySymbol || v.currencyCode || 'يمني'}
                          </td>
                          <td className="p-3 text-center">
                            <div className="flex items-center justify-center gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  openModal('transactionJournal', {
                                    sourceRef: v.voucherNumber,
                                    title: `القيد المحاسبي للمصروف التشغيلي (${v.voucherNumber})`,
                                    txDate: v.date,
                                    partyName: v.partyName,
                                    amount: v.amount,
                                    currencySymbol: v.currencySymbol || v.currencyCode || 'يمني',
                                  })
                                }
                                className="p-1.5 text-teal-600 hover:bg-teal-50 dark:hover:bg-teal-950/50 rounded cursor-pointer"
                                title="عرض القيد المحاسبي"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setPreviewState({ voucher: v, autoPrint: true })}
                                className="p-1.5 text-slate-500 hover:text-amber-600 cursor-pointer"
                                title="طباعة السند"
                              >
                                <Printer className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => deleteVoucher(v.id)}
                                className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                                title="حذف وعكس رصيد الصندوق"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : subView === 'journal' ? (
        <DailyJournalScreen />
      ) : subView === 'transfer' ? (
        <CashAccountTransferScreen />
      ) : subView === 'debit_credit_note' ? (
        <DebitCreditNoteScreen />
      ) : (
        <VoucherScreen
          key={editingVoucher ? `edit-${editingVoucher.id}` : `new-${newVoucherType}`}
          initialType={newVoucherType}
          onClose={() => {
            setEditingVoucher(null);
            setSubView('archive');
          }}
          onSuccess={() => {
            setEditingVoucher(null);
            setSubView('archive');
          }}
        />
      )}

      {/* #34 Batch Receipt Voucher Modal */}
      {batchModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleBatchSubmit}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden"
          >
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-sky-50/70 dark:bg-slate-800">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-600" />
                  <span>سند القبض الجماعي السريع (تحصيل متعدد العملاء)</span>
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  تسجيل دفعات تحصيل من عدة عملاء في خطوة واحدة وترحيلها آلياً للخزينة وكشوف الحساب
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3 text-xs max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">الخزينة المستلمة</label>
                  <select
                    value={batchSourceBox}
                    onChange={(e) => setBatchSourceBox(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {cashDrawers.length === 0 ? (
                      <option value="الصندوق الرئيسي">الصندوق الرئيسي</option>
                    ) : (
                      cashDrawers.map((d) => (
                        <option key={d.id} value={d.name}>
                          {d.name} ({d.currencySymbol})
                        </option>
                      ))
                    )}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">العملة</label>
                  <select
                    value={batchCurrency}
                    onChange={(e) => setBatchCurrency(e.target.value as CurrencyCode)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {currencies.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name} ({c.symbol})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-300 mb-1">التاريخ</label>
                  <input
                    type="date"
                    value={batchDate}
                    onChange={(e) => setBatchDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 dark:text-slate-300">تفاصيل دفعات العملاء:</span>
                  <button
                    type="button"
                    onClick={() =>
                      setBatchRows((prev) => [...prev, { partyName: '', amount: '', notes: '' }])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة عميل</span>
                  </button>
                </div>

                {batchRows.map((row, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 items-center"
                  >
                    <div className="sm:col-span-5">
                      <select
                        value={row.partyName}
                        onChange={(e) =>
                          setBatchRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, partyName: e.target.value } : r))
                          )
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                      >
                        <option value="">-- اختر العميل --</option>
                        {customersList.map((c) => (
                          <option key={c.id} value={c.name}>
                            {c.name} ({c.balance < 0 ? `عليه ${Math.abs(c.balance).toLocaleString('en-US')}` : 'مسدد'})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="number"
                        min={1}
                        step="any"
                        value={row.amount}
                        onChange={(e) =>
                          setBatchRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, amount: e.target.value } : r))
                          )
                        }
                        placeholder="المبلغ"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={row.notes}
                        onChange={(e) =>
                          setBatchRows((prev) =>
                            prev.map((r, i) => (i === idx ? { ...r, notes: e.target.value } : r))
                          )
                        }
                        placeholder="ملاحظة (اختياري)"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {batchRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setBatchRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2 bg-slate-50 dark:bg-slate-800/50">
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer"
              >
                ترحيل وحفظ الدفعات للخزينة
              </button>
            </div>
          </form>
        </div>
      )}

      {previewState && (
        <VoucherPrintModal
          voucher={previewState.voucher}
          autoPrint={previewState.autoPrint}
          onClose={() => setPreviewState(null)}
        />
      )}
    </div>
  );
};
