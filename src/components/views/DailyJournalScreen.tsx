import React, { useEffect, useMemo, useState } from 'react';
import {
  Scale,
  Plus,
  Save,
  Trash2,
  Search,
  Printer,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  Calendar,
  Hash,
  DollarSign,
  FileText,
  AlertCircle,
  CheckCircle2,
  Clock,
  CheckCheck,
  ShieldCheck,
  Lock,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CurrencyCode,
  JournalEntry,
  JournalEntryLine,
  PostingStatus,
} from '../../types';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { DocumentViewButton } from '../DocumentViewButton';

interface AccountChoice {
  id: string;
  name: string;
  groupLabel: string;
}

const CURRENCY_LABEL: Record<string, string> = {
  YER: 'ريال يمني (ر.ي)',
  SAR: 'ريال سعودي (ر.س)',
  USD: 'دولار أمريكي ($)',
};

const POSTING_BADGE: Record<
  PostingStatus,
  { label: string; badgeClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  draft: {
    label: 'مسودة غير مرحلة',
    badgeClass: 'bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100',
    icon: Clock,
  },
  posted: {
    label: 'مرحل للحسابات',
    badgeClass: 'bg-emerald-500/25 text-emerald-100 border border-emerald-400/40',
    icon: CheckCheck,
  },
  approved: {
    label: 'معتمد ومقفل نهائياً',
    badgeClass: 'bg-amber-400/25 text-amber-100 border border-amber-300/50',
    icon: ShieldCheck,
  },
};

export const DailyJournalScreen: React.FC = () => {
  const {
    journalEntries,
    accounts,
    cashDrawers,
    currencies,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    postOrApproveJournalEntry,
    getCurrencyRateInYER,
    securitySettings,
    storeSettings,
    firebaseUser,
    costCenters,
    branches,
    activeBranch,
    triggerWideScreenFit,
  } = useApp();

  useEffect(() => {
    triggerWideScreenFit('vouchers');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const manualAndAllEntries = useMemo(() => [...journalEntries], [journalEntries]);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);

  const accountChoices = useMemo<AccountChoice[]>(() => {
    const list: AccountChoice[] = [];
    const seenIds = new Set<string>();

    cashDrawers.forEach((d) => {
      seenIds.add(d.id);
      list.push({
        id: d.id,
        name: d.name,
        groupLabel: `خزينة/صندوق (${d.currentBalance.toLocaleString('en-US')} ${d.currencySymbol})`,
      });
    });

    accounts.forEach((a) => {
      if (seenIds.has(a.id)) return;
      seenIds.add(a.id);
      const kind =
        a.type === 'customer'
          ? 'عميل'
          : a.type === 'supplier'
          ? 'مورد'
          : a.type === 'treasury'
          ? 'صندوق'
          : a.type === 'bank'
          ? 'بنك'
          : a.type === 'expense'
          ? 'مصروف'
          : 'إيراد';
      list.push({
        id: a.id,
        name: a.name,
        groupLabel: `${kind} (${a.balance.toLocaleString('en-US')} ر.ي)`,
      });
    });

    const defaults: AccountChoice[] = [
      { id: 'exp-general', name: 'حـ/ المصروفات العمومية والإدارية', groupLabel: 'حساب افتراضي' },
      { id: 'exp-rent', name: 'حـ/ إيجار المعرض والمستودعات', groupLabel: 'حساب افتراضي' },
      { id: 'exp-salaries', name: 'حـ/ الرواتب والأجور', groupLabel: 'حساب افتراضي' },
      { id: 'rev-sales', name: 'حـ/ إيرادات مبيعات البضائع', groupLabel: 'حساب افتراضي' },
      { id: 'acc-capital', name: 'حـ/ رأس المال وجاري الشريك', groupLabel: 'حساب افتراضي' },
    ];
    defaults.forEach((d) => {
      if (!seenIds.has(d.id) && !list.some((x) => x.name === d.name)) {
        list.push(d);
      }
    });

    return list;
  }, [cashDrawers, accounts]);

  const buildEmptyLines = (): JournalEntryLine[] => [
    {
      accountId: accountChoices[0]?.id || 'exp-general',
      accountName: accountChoices[0]?.name || 'حـ/ المصروفات العمومية والإدارية',
      debit: 0,
      credit: 0,
      description: 'الطرف المدين',
    },
    {
      accountId: accountChoices[1]?.id || accountChoices[0]?.id || 'rev-sales',
      accountName: accountChoices[1]?.name || accountChoices[0]?.name || 'حـ/ إيرادات مبيعات البضائع',
      debit: 0,
      credit: 0,
      description: 'الطرف الدائن',
    },
  ];

  const [branchName, setBranchName] = useState<string>(
    () => activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي'
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );
  const [entryDate, setEntryDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [postingStatus, setPostingStatus] = useState<PostingStatus>('posted');
  const [costCenterId, setCostCenterId] = useState<string>('');
  const [lines, setLines] = useState<JournalEntryLine[]>(buildEmptyLines);
  const activeCostCenters = useMemo(
    () => costCenters.filter((c) => c.isActive),
    [costCenters]
  );

  useEffect(() => {
    if (editingEntry) return;
    setBranchName(activeBranch.name);
  }, [activeBranch.id, activeBranch.name, editingEntry]);

  const [validationError, setValidationError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isPrintOpen, setIsPrintOpen] = useState(false);

  const isLockedRecord = Boolean(
    editingEntry &&
      (editingEntry.isLocked || editingEntry.postingStatus === 'approved' || editingEntry.isAutoPosted)
  );
  const effectiveStatus: PostingStatus = editingEntry
    ? editingEntry.postingStatus || 'posted'
    : postingStatus;
  const activeUserName =
    securitySettings?.activeUserName || firebaseUser?.displayName || 'مستخدم محلي';

  const autoEntryNumber = editingEntry
    ? editingEntry.entryNumber
    : `JE-2026-${String(journalEntries.length + 315).padStart(4, '0')}`;

  const effectiveRate =
    currencyCode === 'YER' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);

  const totalDebit = useMemo(
    () => Math.round(lines.reduce((acc, l) => acc + (Number(l.debit) || 0), 0) * 100) / 100,
    [lines]
  );
  const totalCredit = useMemo(
    () => Math.round(lines.reduce((acc, l) => acc + (Number(l.credit) || 0), 0) * 100) / 100,
    [lines]
  );
  const diffAmount = Math.round(Math.abs(totalDebit - totalCredit) * 100) / 100;
  const isBalanced = diffAmount < 0.01 && totalDebit > 0;
  const totalDebitYER = Math.round(totalDebit * effectiveRate * 100) / 100;

  const resetToNew = () => {
    setEditingEntry(null);
    setBranchName(activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي');
    setFiscalYear(storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setEntryDate(new Date().toISOString().split('T')[0]);
    setCurrencyCode('YER');
    setExchangeRate(1);
    setReferenceNumber('');
    setDescription('');
    setPostingStatus('posted');
    setCostCenterId('');
    setLines(buildEmptyLines());
    setValidationError(null);
    setConfirmDeleteOpen(false);
  };

  const loadEntryIntoForm = (entry: JournalEntry) => {
    const code = (entry.currencyCode as CurrencyCode) || 'YER';
    const rate =
      code === 'YER'
        ? 1
        : Math.max(0.01, Number(entry.exchangeRate) || getCurrencyRateInYER(code));

    setEditingEntry(entry);
    setBranchName(
      entry.branchName || activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي'
    );
    setFiscalYear(
      entry.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString()
    );
    setEntryDate(entry.date);
    setCurrencyCode(code);
    setExchangeRate(rate);
    setReferenceNumber(entry.referenceNumber || '');
    setDescription(entry.description || '');
    setPostingStatus(entry.postingStatus || 'posted');
    setCostCenterId(entry.costCenterId || '');
    setLines(
      entry.lines.map((l) => ({
        ...l,
        debit: code === 'YER' ? l.debit : Math.round((l.debit / rate) * 100) / 100,
        credit: code === 'YER' ? l.credit : Math.round((l.credit / rate) * 100) / 100,
      }))
    );
    setValidationError(null);
    setConfirmDeleteOpen(false);
  };

  const currentIndex = editingEntry
    ? manualAndAllEntries.findIndex((j) => j.id === editingEntry.id)
    : -1;

  const navigateEntry = (idx: number) => {
    if (manualAndAllEntries.length === 0) return;
    const clamped = Math.max(0, Math.min(manualAndAllEntries.length - 1, idx));
    const target = manualAndAllEntries[clamped];
    if (target) {
      loadEntryIntoForm(target);
      setActionNotice(`تم تحميل القيد (${target.entryNumber}).`);
      setTimeout(() => setActionNotice(null), 2400);
    }
  };

  const handleCurrencyChange = (nextCode: CurrencyCode) => {
    setCurrencyCode(nextCode);
    setExchangeRate(nextCode === 'YER' ? 1 : getCurrencyRateInYER(nextCode));
  };

  const handleAccountSelect = (idx: number, accId: string) => {
    const chosen = accountChoices.find((c) => c.id === accId);
    setLines((prev) =>
      prev.map((l, i) =>
        i === idx
          ? { ...l, accountId: accId, accountName: chosen?.name || l.accountName }
          : l
      )
    );
  };

  const handleAmountChange = (idx: number, field: 'debit' | 'credit', rawVal: string) => {
    const val = Math.max(0, parseFloat(rawVal) || 0);
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== idx) return l;
        return field === 'debit'
          ? { ...l, debit: val, credit: val > 0 ? 0 : l.credit }
          : { ...l, credit: val, debit: val > 0 ? 0 : l.debit };
      })
    );
  };

  const handleLineNoteChange = (idx: number, text: string) => {
    setLines((prev) => prev.map((l, i) => (i === idx ? { ...l, description: text } : l)));
  };

  const addLine = () => {
    setLines((prev) => [
      ...prev,
      {
        accountId: accountChoices[0]?.id || '',
        accountName: accountChoices[0]?.name || '',
        debit: 0,
        credit: 0,
        description: '',
      },
    ]);
  };

  const removeLine = (idx: number) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const balanceLastLine = () => {
    if (lines.length < 2) return;
    const diff = totalDebit - totalCredit;
    if (Math.abs(diff) < 0.01) return;
    const lastIdx = lines.length - 1;
    setLines((prev) =>
      prev.map((l, i) => {
        if (i !== lastIdx) return l;
        if (diff > 0) {
          return { ...l, credit: Math.round((l.credit + diff) * 100) / 100, debit: 0 };
        }
        return { ...l, debit: Math.round((l.debit + Math.abs(diff)) * 100) / 100, credit: 0 };
      })
    );
  };

  const handleSave = (targetStatus: PostingStatus) => {
    if (isLockedRecord) {
      setValidationError(
        editingEntry?.isAutoPosted
          ? 'هذا القيد مرحل تلقائياً من فاتورة أو سند ولا يُعدّل يدوياً — يمكنك تعديل المستند الأصلي.'
          : 'هذا القيد معتمد ومقفل نهائياً ولا يمكن تعديله.'
      );
      return;
    }
    if (!description.trim()) {
      setValidationError('يرجى إدخال البيان والشرح العام للقيد اليومي.');
      return;
    }
    if (!isBalanced) {
      setValidationError('القيد غير متوازن! يجب أن يتساوى إجمالي المدين مع إجمالي الدائن تماماً.');
      return;
    }
    setValidationError(null);

    const resolvedCC = costCenters.find((c) => c.id === costCenterId);
    const resolvedCCName = resolvedCC ? `${resolvedCC.code} — ${resolvedCC.name}` : undefined;

    const linesInBaseYER: JournalEntryLine[] = lines
      .filter((l) => (l.debit || 0) > 0 || (l.credit || 0) > 0)
      .map((l) => ({
        ...l,
        costCenterId: l.costCenterId || resolvedCC?.id || undefined,
        costCenterName: l.costCenterName || resolvedCCName,
        debit:
          currencyCode === 'YER'
            ? Math.round(l.debit * 100) / 100
            : Math.round(l.debit * effectiveRate * 100) / 100,
        credit:
          currencyCode === 'YER'
            ? Math.round(l.credit * 100) / 100
            : Math.round(l.credit * effectiveRate * 100) / 100,
      }));

    const baseDebit =
      Math.round(linesInBaseYER.reduce((s, l) => s + l.debit, 0) * 100) / 100;
    const baseCredit =
      Math.round(linesInBaseYER.reduce((s, l) => s + l.credit, 0) * 100) / 100;

    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    if (editingEntry) {
      const ok = updateJournalEntry({
        ...editingEntry,
        date: entryDate,
        description: description.trim(),
        lines: linesInBaseYER,
        totalDebit: baseDebit,
        totalCredit: baseCredit,
        currencyCode,
        exchangeRate: effectiveRate,
        referenceNumber: referenceNumber.trim() || undefined,
        postingStatus: targetStatus,
        voucherType: 'daily',
        costCenterId: resolvedCC?.id || undefined,
        costCenterName: resolvedCCName,
        branchId: resolvedBranchObj?.id || editingEntry.branchId,
        branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
        fiscalYear: fiscalYear.trim() || undefined,
      });
      if (ok) {
        setActionNotice(
          `تم تحديث القيد (${editingEntry.entryNumber}) بحالة "${POSTING_BADGE[targetStatus].label}".`
        );
        resetToNew();
      } else {
        setValidationError('تعذر تحديث القيد (قد يكون مقفلاً أو معتمداً).');
      }
      return;
    }

    const created = addJournalEntry({
      date: entryDate,
      description: description.trim(),
      lines: linesInBaseYER,
      totalDebit: baseDebit,
      totalCredit: baseCredit,
      isAutoPosted: false,
      voucherType: 'daily',
      currencyCode,
      exchangeRate: effectiveRate,
      referenceNumber: referenceNumber.trim() || undefined,
      postingStatus: targetStatus,
      costCenterId: resolvedCC?.id || undefined,
      costCenterName: resolvedCCName,
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
      fiscalYear: fiscalYear.trim() || undefined,
    });
    setActionNotice(
      `تم حفظ القيد (${created.entryNumber}) بحالة "${POSTING_BADGE[targetStatus].label}".`
    );
    resetToNew();
    setTimeout(() => setActionNotice(null), 4000);
  };

  const handleQuickApprove = () => {
    if (!editingEntry) return;
    const res = postOrApproveJournalEntry(editingEntry.id, 'approved');
    if (res.ok) {
      const refreshed = journalEntries.find((j) => j.id === editingEntry.id);
      if (refreshed) {
        loadEntryIntoForm({ ...refreshed, postingStatus: 'approved', isLocked: true });
      }
      setActionNotice(res.message);
      setTimeout(() => setActionNotice(null), 3500);
    } else {
      setValidationError(res.message);
    }
  };

  const handleDeleteLoaded = () => {
    if (!editingEntry) return;
    const no = editingEntry.entryNumber;
    const ok = deleteJournalEntry(editingEntry.id);
    if (ok) {
      resetToNew();
      setActionNotice(`تم حذف القيد (${no}) وعكس أثره المحاسبي بنجاح.`);
      setTimeout(() => setActionNotice(null), 3500);
    } else {
      setValidationError('لا يمكن حذف قيد تلقائي أو معتمد نهائياً.');
    }
  };

  const filteredSearchEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return manualAndAllEntries.slice(0, 35);
    return manualAndAllEntries
      .filter(
        (j) =>
          j.entryNumber.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          (j.referenceNumber && j.referenceNumber.toLowerCase().includes(q)) ||
          j.lines.some((l) => l.accountName.toLowerCase().includes(q))
      )
      .slice(0, 35);
  }, [manualAndAllEntries, searchQuery]);

  const statusMeta = POSTING_BADGE[effectiveStatus];
  const StatusIcon = statusMeta.icon;

  return (
    <div className="space-y-3 max-w-6xl mx-auto pb-10">
      {/* Onyx Window Header + Operations Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="bg-gradient-to-l from-slate-900 via-slate-800 to-indigo-950 text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <div className="w-6 h-6 rounded-md bg-indigo-500 text-white flex items-center justify-center shrink-0">
              <Scale className="w-3.5 h-3.5" />
            </div>
            <h1 className="font-black text-xs sm:text-sm">سند القيد اليومي المزدوج — أونكس</h1>
            <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold tabular-nums">
              {autoEntryNumber}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${statusMeta.badgeClass}`}>
              <StatusIcon className="w-3 h-3" />
              <span>{statusMeta.label}</span>
            </span>
            {editingEntry?.isAutoPosted && (
              <span className="px-2 py-0.5 rounded bg-sky-500/30 text-sky-100 text-[10px] font-bold">
                قيد تلقائي من مستند ({editingEntry.sourceRef || 'مرجع آلي'})
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-200">
            <span className="hidden md:inline">
              المستخدم: <strong className="text-white">{activeUserName}</strong>
            </span>
            <span className="font-mono tabular-nums text-amber-200">{entryDate}</span>
          </div>
        </div>

        {/* Classic Onyx Toolbar */}
        <div className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={resetToNew}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSave('draft')}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>حفظ مسودة</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSave('posted')}
              className="min-h-[36px] px-3 py-1 rounded border border-indigo-700 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ وترحيل</span>
            </button>

            <button
              type="button"
              disabled={Boolean(editingEntry?.isAutoPosted) || effectiveStatus === 'approved'}
              onClick={() => (editingEntry ? handleQuickApprove() : handleSave('approved'))}
              className="min-h-[36px] px-2.5 py-1 rounded border border-amber-600 bg-amber-600 hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>اعتماد نهائي</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => setConfirmDeleteOpen((v) => !v)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-amber-600" />
              <span>بحث</span>
            </button>

            <button
              type="button"
              onClick={() => setIsPrintOpen(true)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span>معاينة / طباعة</span>
            </button>

            <DocumentViewButton
              variant="onyx"
              getPayload={() => ({
                title: `سند قيد يومية (${autoEntryNumber})`,
                subtitle: description || 'قيد محاسبي مزدوج',
                storeName: storeSettings.storeName || 'تاجر سوفت',
                storePhone: storeSettings.phone,
                storeAddress: storeSettings.address,
                vatNumber: storeSettings.vatNumber,
                currencyLabel: CURRENCY_LABEL[currencyCode] || currencyCode,
                dateLabel: entryDate,
                branchName,
                fiscalYear,
                createdBy: activeUserName,
                amountInYER: totalDebitYER,
                summaryRows: [
                  { label: 'رقم القيد', value: autoEntryNumber },
                  { label: 'إجمالي المدين', value: totalDebit.toLocaleString('en-US') },
                  { label: 'إجمالي الدائن', value: totalCredit.toLocaleString('en-US') },
                  { label: 'حالة التوازن', value: isBalanced ? 'متزن' : `فارق ${diffAmount}` },
                ],
                tableHeaders: ['الحساب', 'مدين', 'دائن', 'البيان'],
                tableRows: lines
                  .filter((l) => l.accountName || l.debit > 0 || l.credit > 0)
                  .map((l) => [
                    l.accountName || '-',
                    l.debit.toLocaleString('en-US'),
                    l.credit.toLocaleString('en-US'),
                    l.description || '-',
                  ]),
                fileName: `journal-${autoEntryNumber}`,
              })}
              onOpenOfficialPreview={() => setIsPrintOpen(true)}
              officialPreviewLabel="فتح قالب القيد اليومي للطباعة"
              title="عرض ومعاينة القيد وتصدير/فتح PDF بالعملات الثلاث"
            />
          </div>

          {/* Record Navigation |< < > >| */}
          <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
            <button
              type="button"
              disabled={manualAndAllEntries.length === 0}
              onClick={() => navigateEntry(0)}
              aria-label="أول قيد"
              className="min-h-[34px] w-8 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={manualAndAllEntries.length === 0}
              onClick={() => navigateEntry(currentIndex <= 0 ? 0 : currentIndex - 1)}
              aria-label="القيد السابق"
              className="min-h-[34px] w-8 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <span className="px-2.5 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
              {currentIndex >= 0
                ? `${currentIndex + 1}/${manualAndAllEntries.length}`
                : `${manualAndAllEntries.length}`}
            </span>
            <button
              type="button"
              disabled={manualAndAllEntries.length === 0}
              onClick={() =>
                navigateEntry(
                  currentIndex < 0 ? manualAndAllEntries.length - 1 : currentIndex + 1
                )
              }
              aria-label="القيد التالي"
              className="min-h-[34px] w-8 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={manualAndAllEntries.length === 0}
              onClick={() => navigateEntry(manualAndAllEntries.length - 1)}
              aria-label="آخر قيد"
              className="min-h-[34px] w-8 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
            >
              <ChevronsLeft className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Lock / Notice / Delete / Error Banners */}
        {isLockedRecord && (
          <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              {editingEntry?.isAutoPosted
                ? 'للقراءة فقط: هذا القيد ناتج عن ترحيل تلقائي لفاتورة أو سند أو تحويل ولا يجوز تعديله يدوياً.'
                : 'قيد معتمد ومقفل نهائياً: لا يسمح بالتعديل أو الحذف للحفاظ على سلامة المراجعة المحاسبية.'}
            </span>
          </div>
        )}

        {confirmDeleteOpen && editingEntry && !isLockedRecord && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              تأكيد حذف القيد ({editingEntry.entryNumber})؟ سيتم عكس أثره على جميع الحسابات والصناديق المرتبطة.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLoaded}
                className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                تأكيد الحذف
              </button>
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-3 py-1 rounded bg-white dark:bg-slate-800 border border-slate-300 font-bold cursor-pointer"
              >
                إلغاء
              </button>
            </div>
          </div>
        )}

        {actionNotice && (
          <div className="px-3 py-2 bg-emerald-50 dark:bg-emerald-950/50 border-b border-emerald-200 text-emerald-800 dark:text-emerald-200 text-xs font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{actionNotice}</span>
          </div>
        )}

        {validationError && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/50 border-b border-rose-200 text-rose-800 dark:text-rose-200 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Header Fields */}
        <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-[11px]">
          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              رقم القيد
            </label>
            <div className="relative">
              <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
              <input
                type="text"
                readOnly
                value={autoEntryNumber}
                className="w-full min-h-[36px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono font-bold tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              تاريخ القيد *
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
              <input
                type="date"
                disabled={isLockedRecord}
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full min-h-[36px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              العملة وسعر الصرف *
            </label>
            <div className="flex items-center gap-1">
              <div className="relative flex-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 top-2.5 pointer-events-none" />
                <select
                  disabled={isLockedRecord}
                  value={currencyCode}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="w-full min-h-[36px] pr-6 pl-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-60"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code === 'YER' ? 'يمني' : c.code === 'SAR' ? 'سعودي' : 'دولار'}
                    </option>
                  ))}
                </select>
              </div>
              <input
                type="number"
                min="1"
                step="any"
                disabled={isLockedRecord || currencyCode === 'YER'}
                value={currencyCode === 'YER' ? 1 : exchangeRate}
                onChange={(e) => setExchangeRate(Math.max(0.01, parseFloat(e.target.value) || 1))}
                className="w-20 min-h-[36px] text-center px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums disabled:bg-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              رقم المرجع / الحوالة / الشيك
            </label>
            <input
              type="text"
              disabled={isLockedRecord}
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="مثال: REF-9081 أو رقم الحوالة"
              className="w-full min-h-[36px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono disabled:opacity-60"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              حالة القيد المستهدفة
            </label>
            <select
              disabled={isLockedRecord}
              value={effectiveStatus}
              onChange={(e) => setPostingStatus(e.target.value as PostingStatus)}
              className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-60"
            >
              <option value="draft">مسودة (غير مرحل)</option>
              <option value="posted">مرحل للحسابات</option>
              <option value="approved">معتمد ومقفل نهائياً</option>
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              البيان والشرح العام للقيد *
            </label>
            <input
              type="text"
              disabled={isLockedRecord}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="مثال: قيد تسوية رواتب شهر نوفمبر أو إثبات إيجار المعرض..."
              className="w-full min-h-[36px] px-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold disabled:opacity-60"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
              مركز التكلفة (اختياري)
            </label>
            <select
              disabled={isLockedRecord}
              value={costCenterId}
              onChange={(e) => setCostCenterId(e.target.value)}
              className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-60"
            >
              <option value="">-- بدون مركز تكلفة --</option>
              {activeCostCenters.map((cc) => (
                <option key={cc.id} value={cc.id}>
                  {cc.code} — {cc.name}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 lg:col-span-5 pt-1">
            <RecordMetadataBar
              editable={!isLockedRecord}
              branchName={branchName}
              fiscalYear={fiscalYear}
              createdBy={editingEntry?.createdBy || activeUserName}
              createdAt={editingEntry?.createdAt}
              onBranchChange={setBranchName}
              onFiscalYearChange={setFiscalYear}
            />
          </div>
        </div>
      </div>

      {/* Journal Lines Grid */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        <div className="px-3 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-black text-slate-800 dark:text-white">
            <FileText className="w-4 h-4 text-indigo-600" />
            <span>سطور القيد المحاسبي ({CURRENCY_LABEL[currencyCode]})</span>
          </div>
          <div className="flex items-center gap-2">
            {!isBalanced && lines.length >= 2 && !isLockedRecord && (
              <button
                type="button"
                onClick={balanceLastLine}
                className="px-2.5 py-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-200 text-[11px] font-bold hover:bg-amber-200 cursor-pointer"
              >
                موازنة السطر الأخير تلقائياً
              </button>
            )}
            {!isLockedRecord && (
              <button
                type="button"
                onClick={addLine}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة سطر (+)</span>
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-300 dark:border-slate-700">
              <tr>
                <th className="p-2.5 w-10 text-center border-l border-slate-200 dark:border-slate-700">#</th>
                <th className="p-2.5 min-w-[200px] border-l border-slate-200 dark:border-slate-700">
                  الحساب / الصندوق / العميل / المورد
                </th>
                <th className="p-2.5 w-32 text-center border-l border-slate-200 dark:border-slate-700">
                  مدين ({currencyCode})
                </th>
                <th className="p-2.5 w-32 text-center border-l border-slate-200 dark:border-slate-700">
                  دائن ({currencyCode})
                </th>
                <th className="p-2.5 min-w-[160px] border-l border-slate-200 dark:border-slate-700">
                  البيان التفصيلي للسطر
                </th>
                <th className="p-2.5 w-12 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {lines.map((line, idx) => (
                <tr
                  key={idx}
                  className="odd:bg-white even:bg-slate-50/70 dark:odd:bg-slate-900 dark:even:bg-slate-800/40"
                >
                  <td className="p-2 text-center font-mono text-slate-400 border-l border-slate-200 dark:border-slate-700 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="p-1.5 border-l border-slate-200 dark:border-slate-700">
                    <select
                      disabled={isLockedRecord}
                      value={line.accountId}
                      onChange={(e) => handleAccountSelect(idx, e.target.value)}
                      className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-65"
                    >
                      {!accountChoices.some((c) => c.id === line.accountId) && line.accountName && (
                        <option value={line.accountId}>{line.accountName}</option>
                      )}
                      {accountChoices.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — {c.groupLabel}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="p-1.5 border-l border-slate-200 dark:border-slate-700">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      disabled={isLockedRecord}
                      value={line.debit || ''}
                      onChange={(e) => handleAmountChange(idx, 'debit', e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300 disabled:opacity-65"
                    />
                  </td>
                  <td className="p-1.5 border-l border-slate-200 dark:border-slate-700">
                    <input
                      type="number"
                      min="0"
                      step="any"
                      disabled={isLockedRecord}
                      value={line.credit || ''}
                      onChange={(e) => handleAmountChange(idx, 'credit', e.target.value)}
                      placeholder="0"
                      className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-rose-700 dark:text-rose-300 disabled:opacity-65"
                    />
                  </td>
                  <td className="p-1.5 border-l border-slate-200 dark:border-slate-700">
                    <input
                      type="text"
                      disabled={isLockedRecord}
                      value={line.description || ''}
                      onChange={(e) => handleLineNoteChange(idx, e.target.value)}
                      placeholder="شرح السطر..."
                      className="w-full min-h-[36px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-65"
                    />
                  </td>
                  <td className="p-1.5 text-center">
                    <button
                      type="button"
                      disabled={isLockedRecord || lines.length <= 2}
                      onClick={() => removeLine(idx)}
                      className="p-1.5 rounded text-slate-400 hover:text-rose-600 disabled:opacity-30 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Totals & Balance Status Footer */}
      <div className="bg-slate-900 dark:bg-slate-800 text-white rounded-xl p-4 shadow-md border border-slate-700 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">إجمالي المدين</span>
            <span className="font-mono font-black text-lg text-emerald-400 tabular-nums">
              {totalDebit.toLocaleString('en-US')} {currencyCode}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">إجمالي الدائن</span>
            <span className="font-mono font-black text-lg text-rose-400 tabular-nums">
              {totalCredit.toLocaleString('en-US')} {currencyCode}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">الفرق</span>
            <span
              className={`font-mono font-black text-lg tabular-nums ${
                isBalanced ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {diffAmount.toLocaleString('en-US')}
            </span>
          </div>
          {currencyCode !== 'YER' && (
            <div>
              <span className="text-slate-400 block text-[10px]">المعادل للترحيل</span>
              <span className="font-mono font-black text-sm text-teal-300 tabular-nums">
                {totalDebitYER.toLocaleString('en-US')} ر.ي (صرف {effectiveRate})
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`px-3 py-1.5 rounded-full text-xs font-bold inline-flex items-center gap-1.5 ${
              isBalanced
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
            }`}
          >
            {isBalanced ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>القيد متوازن وجاهز</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4" />
                <span>القيد غير متوازن</span>
              </>
            )}
          </span>

          {!isLockedRecord && (
            <button
              type="button"
              disabled={!isBalanced}
              onClick={() => handleSave(postingStatus)}
              className="min-h-[44px] px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-black inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{editingEntry ? 'حفظ تعديل القيد' : 'حفظ وترحيل القيد'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Search Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800 text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
              <span>بحث واستعلام قيود اليومية ({manualAndAllEntries.length})</span>
              <button
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="p-1 rounded hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="ابحث برقم القيد، المرجع، البيان، أو اسم الحساب..."
                  className="w-full min-h-[38px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredSearchEntries.length === 0 ? (
                <div className="p-8 text-center text-slate-500">لا توجد قيود مطابقة.</div>
              ) : (
                filteredSearchEntries.map((je) => {
                  const st = POSTING_BADGE[je.postingStatus || 'posted'];
                  return (
                    <div
                      key={je.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 dark:text-white flex flex-wrap items-center gap-1.5">
                          <span className="font-mono">{je.entryNumber}</span>
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[10px]">
                            {je.isAutoPosted ? 'تلقائي' : 'يومي'}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[10px]">
                            {st.label}
                          </span>
                          {je.referenceNumber && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-mono text-[10px]">
                              مرجع: {je.referenceNumber}
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {je.description}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums mt-0.5">
                          {je.date} · الإجمالي: {je.totalDebit.toLocaleString('en-US')} ر.ي ·{' '}
                          {je.lines.length} سطور
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          loadEntryIntoForm(je);
                          setIsSearchOpen(false);
                        }}
                        className="px-3 py-1.5 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shrink-0"
                      >
                        عرض / فتح
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Print Preview Modal */}
      {isPrintOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsPrintOpen(false)}
        >
          <div
            className="bg-white text-slate-900 rounded-xl border-2 border-slate-800 shadow-2xl w-full max-w-2xl p-6 space-y-4 print:border-0 print:shadow-none"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b-2 border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-black">{storeSettings.storeName || 'تاجر سوفت ERP'}</h2>
                <p className="text-xs text-slate-600">سند قيد يومي مزدوج</p>
              </div>
              <div className="text-left font-mono text-xs space-y-0.5">
                <div className="font-black text-sm">{autoEntryNumber}</div>
                <div>التاريخ: {entryDate}</div>
                {referenceNumber && <div>رقم المرجع: {referenceNumber}</div>}
                <div className="font-sans font-bold text-indigo-700">{statusMeta.label}</div>
              </div>
            </div>

            <div className="text-xs space-y-2">
              <div>
                <strong>البيان: </strong>
                <span>{description || '-'}</span>
              </div>
              <RecordMetadataBar
                compact
                branchName={editingEntry?.branchName || branchName}
                fiscalYear={editingEntry?.fiscalYear || fiscalYear}
                createdBy={editingEntry?.createdBy || activeUserName}
                createdAt={editingEntry?.createdAt}
              />
            </div>

            <table className="w-full text-xs text-right border border-slate-400 border-collapse">
              <thead className="bg-slate-100 font-bold border-b border-slate-400">
                <tr>
                  <th className="p-2 border-l border-slate-400">اسم الحساب</th>
                  <th className="p-2 border-l border-slate-400 text-center">مدين ({currencyCode})</th>
                  <th className="p-2 border-l border-slate-400 text-center">دائن ({currencyCode})</th>
                  <th className="p-2">ملاحظات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-300">
                {lines.map((l, idx) => (
                  <tr key={idx}>
                    <td className="p-2 border-l border-slate-300 font-bold">{l.accountName}</td>
                    <td className="p-2 border-l border-slate-300 text-center font-mono tabular-nums">
                      {l.debit.toLocaleString('en-US')}
                    </td>
                    <td className="p-2 border-l border-slate-300 text-center font-mono tabular-nums">
                      {l.credit.toLocaleString('en-US')}
                    </td>
                    <td className="p-2">{l.description || '-'}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 font-black border-t-2 border-slate-400">
                <tr>
                  <td className="p-2 border-l border-slate-400">الإجمالي</td>
                  <td className="p-2 border-l border-slate-400 text-center font-mono tabular-nums">
                    {totalDebit.toLocaleString('en-US')}
                  </td>
                  <td className="p-2 border-l border-slate-400 text-center font-mono tabular-nums">
                    {totalCredit.toLocaleString('en-US')}
                  </td>
                  <td className="p-2 font-mono">{currencyCode}</td>
                </tr>
              </tfoot>
            </table>

            <div className="flex items-center justify-end gap-2 pt-2 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة السند</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPrintOpen(false)}
                className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-bold cursor-pointer"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
