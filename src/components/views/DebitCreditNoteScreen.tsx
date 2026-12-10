import React, { useState, useMemo, useEffect } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Save,
  CheckCheck,
  ShieldCheck,
  Trash2,
  Search,
  Printer,
  Share2,
  MessageCircle,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  BookOpen,
  Lock,
  AlertCircle,
  CheckCircle2,
  X,
  ArrowUpRight,
  ArrowDownLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode, DebitCreditNoteRecord } from '../../types';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { ACCOUNT_TREE_OPTIONS } from './AccountsView';
import {
  buildPrintableHtmlDocument,
  buildWhatsappShareHref,
  shareProfessionalDocument,
} from '../../utils/pdfShare';
import { tafqeet } from '../../utils/tafqeet';

export const DebitCreditNoteScreen: React.FC = () => {
  const {
    accounts,
    customSubAccounts,
    invoices,
    currencies,
    debitCreditNotes,
    saveDebitCreditNote,
    postOrApproveDebitCreditNote,
    deleteDebitCreditNote,
    getCurrencyRateInYER,
    storeSettings,
    securitySettings,
    debitCreditInitialConfig,
    setDebitCreditInitialConfig,
    openModal,
    branches,
    activeBranch,
  } = useApp();

  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const selectedNote = useMemo(
    () => debitCreditNotes.find((n) => n.id === selectedNoteId) || null,
    [debitCreditNotes, selectedNoteId]
  );
  const isLocked = Boolean(
    selectedNote && (selectedNote.isLocked || selectedNote.postingStatus === 'approved')
  );

  // Header & fields
  const [noteType, setNoteType] = useState<'debit_note' | 'credit_note'>(
    () => debitCreditInitialConfig?.noteType || 'credit_note'
  );
  const [partyType, setPartyType] = useState<'customer' | 'supplier'>(
    () => debitCreditInitialConfig?.partyType || 'customer'
  );
  const [partyId, setPartyId] = useState<string>('');
  const [relatedInvoiceNumber, setRelatedInvoiceNumber] = useState<string>('');
  const [counterAccountId, setCounterAccountId] = useState<string>('الخصم المسموح به');
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [amount, setAmount] = useState<string>('');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [referenceNumber, setReferenceNumber] = useState<string>('');
  const [reason, setReason] = useState<string>('تسوية فرق حساب / خصم مسموح به');
  const [notes, setNotes] = useState<string>('');
  const [branchName, setBranchName] = useState<string>(
    () =>
      activeBranch?.name ||
      storeSettings.defaultBranchName ||
      (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );

  useEffect(() => {
    if (selectedNoteId) return;
    setBranchName(activeBranch.name);
  }, [activeBranch.id, activeBranch.name, selectedNoteId]);

  // Search & print modals
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTypeFilter, setSearchTypeFilter] = useState<'all' | 'debit_note' | 'credit_note'>('all');
  const [printPreviewNote, setPrintPreviewNote] = useState<DebitCreditNoteRecord | null>(null);
  const [paperSize, setPaperSize] = useState<'A4' | '80mm'>('A4');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (debitCreditInitialConfig) {
      setSelectedNoteId(null);
      if (debitCreditInitialConfig.noteType) setNoteType(debitCreditInitialConfig.noteType);
      if (debitCreditInitialConfig.partyType) setPartyType(debitCreditInitialConfig.partyType);
      setDebitCreditInitialConfig(null);
    }
  }, [debitCreditInitialConfig, setDebitCreditInitialConfig]);

  const partiesList = useMemo(
    () => accounts.filter((a) => a.type === partyType),
    [accounts, partyType]
  );

  useEffect(() => {
    if (!selectedNote && partiesList.length > 0 && !partiesList.some((p) => p.id === partyId)) {
      setPartyId(partiesList[0].id);
    }
  }, [partiesList, partyId, selectedNote]);

  const selectedParty = useMemo(
    () => partiesList.find((p) => p.id === partyId) || partiesList[0] || null,
    [partiesList, partyId]
  );

  const counterAccountOptions = useMemo(() => {
    const baseOpts = [
      { id: 'الخصم المسموح به', name: 'الخصم المسموح به / مسموحات العملاء' },
      { id: 'الخصم المكتسب', name: 'الخصم المكتسب / مسموحات الموردين' },
      { id: 'تسويات ومسموحات الفواتير', name: 'تسويات ومسموحات الفواتير' },
      { id: 'فروقات العملة والتقريب', name: 'فروقات العملة والتقريب' },
      ...ACCOUNT_TREE_OPTIONS.map((o) => ({ id: o.id, name: o.label })),
      ...customSubAccounts.map((c) => ({ id: c.id, name: `${c.code} - ${c.name}` })),
    ];
    const seen = new Set<string>();
    return baseOpts.filter((o) => {
      if (seen.has(o.id)) return false;
      seen.add(o.id);
      return true;
    });
  }, [customSubAccounts]);

  const partyInvoices = useMemo(() => {
    if (!selectedParty) return [];
    const invType = partyType === 'customer' ? 'sale' : 'purchase';
    return invoices.filter(
      (i) => i.type === invType && i.partyName === selectedParty.name && i.postingStatus !== 'draft'
    );
  }, [invoices, selectedParty, partyType]);

  const currSymbol =
    currencyCode === 'SAR' ? 'ر.س' : currencyCode === 'USD' ? '$' : 'ر.ي';
  const effectiveRate =
    currencyCode === 'YER' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);
  const numericAmount = Math.max(0, parseFloat(amount) || 0);
  const amountBaseYER = Math.round(numericAmount * effectiveRate * 100) / 100;

  const previewNoteNumber = useMemo(() => {
    if (selectedNote) return selectedNote.noteNumber;
    const prefix = noteType === 'debit_note' ? 'DN' : 'CN';
    return `${prefix}-${fiscalYear}-${String(debitCreditNotes.length + 101).padStart(4, '0')}`;
  }, [selectedNote, noteType, fiscalYear, debitCreditNotes.length]);

  const currentPartyBalance = selectedParty?.balance ?? 0;
  const deltaEffect = noteType === 'debit_note' ? -amountBaseYER : amountBaseYER;
  const projectedBalance = Math.round((currentPartyBalance + deltaEffect) * 100) / 100;

  const formatSignedPartyBalance = (bal: number) => {
    if (bal === 0) return '0 ر.ي (متزن)';
    return `${Math.abs(bal).toLocaleString('en-US')} ر.ي (${bal < 0 ? 'مدين / عليه لنا' : 'دائن / له عندنا'})`;
  };

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrencyCode(next);
    setExchangeRate(next === 'YER' ? 1 : getCurrencyRateInYER(next));
  };

  const loadNoteIntoForm = (n: DebitCreditNoteRecord) => {
    setSelectedNoteId(n.id);
    setNoteType(n.noteType);
    setPartyType(n.partyType);
    setPartyId(n.partyId);
    setRelatedInvoiceNumber(n.relatedInvoiceNumber || '');
    setCounterAccountId(n.counterAccountId);
    setDate(n.date);
    setAmount(String(n.amount));
    setCurrencyCode(n.currencyCode);
    setExchangeRate(n.exchangeRate);
    setReferenceNumber(n.referenceNumber || '');
    setReason(n.reason);
    setNotes(n.notes || '');
    setBranchName(
      n.branchName ||
        storeSettings.defaultBranchName ||
        (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
    );
    setFiscalYear(
      n.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString()
    );
    setConfirmDelete(false);
    setFeedback(null);
  };

  const handleResetNew = () => {
    setSelectedNoteId(null);
    setBranchName(activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي');
    setRelatedInvoiceNumber('');
    setDate(new Date().toISOString().split('T')[0]);
    setAmount('');
    setCurrencyCode('YER');
    setExchangeRate(1);
    setReferenceNumber('');
    setReason(
      noteType === 'credit_note'
        ? 'خصم مسموح به / تسوية دائن'
        : 'إشعار مدين / فروقات أسعار أو رسوم'
    );
    setNotes('');
    setConfirmDelete(false);
    setFeedback(null);
  };

  const handleSave = (targetStatus: 'draft' | 'posted' | 'approved') => {
    if (selectedNote) {
      if (selectedNote.postingStatus === 'draft' && targetStatus !== 'draft') {
        const res = postOrApproveDebitCreditNote(selectedNote.id, targetStatus);
        setFeedback({ ok: res.ok, text: res.message });
        return;
      }
      if (selectedNote.postingStatus === 'posted' && targetStatus === 'approved') {
        const res = postOrApproveDebitCreditNote(selectedNote.id, 'approved');
        setFeedback({ ok: res.ok, text: res.message });
        return;
      }
      setFeedback({ ok: false, text: 'لإنشاء إشعار جديد اضغط زر "جديد".' });
      return;
    }

    if (!selectedParty) {
      setFeedback({ ok: false, text: 'يرجى تحديد العميل أو المورد أولاً.' });
      return;
    }

    const counterAccName =
      counterAccountOptions.find((o) => o.id === counterAccountId)?.name || counterAccountId;
    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;

    const res = saveDebitCreditNote({
      noteType,
      partyType,
      partyId: selectedParty.id,
      partyName: selectedParty.name,
      partyPhone: selectedParty.phone,
      relatedInvoiceNumber: relatedInvoiceNumber || undefined,
      counterAccountId,
      counterAccountName: counterAccName,
      date,
      amount: numericAmount,
      currencyCode,
      exchangeRate: effectiveRate,
      referenceNumber: referenceNumber.trim() || undefined,
      reason: reason.trim() || (noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن'),
      notes: notes.trim() || undefined,
      postingStatus: targetStatus,
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name,
      fiscalYear,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok && res.note) {
      setSelectedNoteId(res.note.id);
    }
  };

  const handleDelete = () => {
    if (!selectedNote) return;
    const res = deleteDebitCreditNote(selectedNote.id);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) handleResetNew();
    setConfirmDelete(false);
  };

  // Onyx Navigator
  const currentIdx = selectedNoteId
    ? debitCreditNotes.findIndex((n) => n.id === selectedNoteId)
    : -1;
  const goFirst = () => {
    if (debitCreditNotes.length > 0) loadNoteIntoForm(debitCreditNotes[0]);
  };
  const goLast = () => {
    if (debitCreditNotes.length > 0)
      loadNoteIntoForm(debitCreditNotes[debitCreditNotes.length - 1]);
  };
  const goPrev = () => {
    if (debitCreditNotes.length === 0) return;
    const nextI = currentIdx === -1 ? 0 : Math.min(debitCreditNotes.length - 1, currentIdx + 1);
    loadNoteIntoForm(debitCreditNotes[nextI]);
  };
  const goNext = () => {
    if (debitCreditNotes.length === 0) return;
    const nextI = currentIdx <= 0 ? 0 : currentIdx - 1;
    loadNoteIntoForm(debitCreditNotes[nextI]);
  };

  const filteredSearchList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return debitCreditNotes.filter((n) => {
      if (searchTypeFilter !== 'all' && n.noteType !== searchTypeFilter) return false;
      if (!q) return true;
      return (
        n.noteNumber.toLowerCase().includes(q) ||
        n.partyName.toLowerCase().includes(q) ||
        n.reason.toLowerCase().includes(q) ||
        (n.referenceNumber || '').toLowerCase().includes(q) ||
        n.createdBy.toLowerCase().includes(q) ||
        (n.branchName || '').toLowerCase().includes(q)
      );
    });
  }, [debitCreditNotes, searchQuery, searchTypeFilter]);

  const buildPrintPayload = (n: DebitCreditNoteRecord) => ({
    title: n.noteType === 'debit_note' ? 'إشعار مدين (Debit Note)' : 'إشعار دائن (Credit Note)',
    subtitle: `رقم الإشعار: ${n.noteNumber} · الفرع: ${n.branchName || '01 - المركز الرئيسي'} · السنة المالية: ${n.fiscalYear || '2026'} · المستخدم: ${n.createdBy}`,
    storeName: storeSettings.storeName,
    storePhone: storeSettings.phone,
    storeAddress: storeSettings.address,
    currencyLabel:
      n.currencyCode === 'SAR'
        ? 'ريال سعودي (ر.س)'
        : n.currencyCode === 'USD'
        ? 'دولار ($)'
        : 'ريال يمني (ر.ي)',
    dateLabel: n.date,
    tableHeaders: ['الطرف', 'نوع الإشعار', 'الحساب المقابل', 'المبلغ', 'المعادل (ر.ي)', 'السبب'],
    tableRows: [
      [
        `${n.partyName} (${n.partyType === 'customer' ? 'عميل' : 'مورد'})`,
        n.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن',
        n.counterAccountName,
        `${n.amount.toLocaleString('en-US')} ${n.currencySymbol}`,
        `${n.amountBaseYER.toLocaleString('en-US')} ر.ي`,
        n.reason,
      ],
    ],
    summaryRows: [
      { label: 'الطرف', value: n.partyName },
      { label: 'المبلغ', value: `${n.amount.toLocaleString('en-US')} ${n.currencySymbol}` },
      { label: 'المعادل باليمني', value: `${n.amountBaseYER.toLocaleString('en-US')} ر.ي` },
      { label: 'التفقيط', value: tafqeet(n.amount, n.currencyCode === 'SAR' ? 'ريال سعودي' : n.currencyCode === 'USD' ? 'دولار' : 'ريال يمني') },
      ...(n.relatedInvoiceNumber ? [{ label: 'الفاتورة المرتبطة', value: n.relatedInvoiceNumber }] : []),
    ],
    footerNote: n.notes || `إشعار محاسبي رسمي صادر عن نظام ${storeSettings.storeName}`,
    fileName: `note-${n.noteNumber}`,
  });

  const handlePrintFromModal = (n: DebitCreditNoteRecord) => {
    if (paperSize === 'A4') {
      const html = buildPrintableHtmlDocument(buildPrintPayload(n));
      const w = window.open('', '_blank', 'width=900,height=700');
      if (w) {
        w.document.open();
        w.document.write(html);
        w.document.close();
        w.focus();
        setTimeout(() => w.print(), 250);
      }
      return;
    }

    const thermalHtml = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><style>
      body{font-family:Tahoma,Arial,sans-serif;width:76mm;margin:0 auto;padding:8px;font-size:11px;color:#000}
      .center{text-align:center}.bold{font-weight:700}.line{border-top:1px dashed #000;margin:6px 0}
    </style></head><body>
      <div class="center bold">${storeSettings.storeName}</div>
      <div class="center bold">${n.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن'}</div>
      <div class="center bold">${n.noteNumber}</div>
      <div class="line"></div>
      <div>التاريخ: ${n.date}</div>
      <div>الطرف: ${n.partyName} (${n.partyType === 'customer' ? 'عميل' : 'مورد'})</div>
      <div>الحساب المقابل: ${n.counterAccountName}</div>
      <div>الفرع: ${n.branchName || '01'} | السنة: ${n.fiscalYear || '2026'}</div>
      <div>المستخدم: ${n.createdBy}</div>
      <div class="line"></div>
      <div class="bold">المبلغ: ${n.amount.toLocaleString('en-US')} ${n.currencySymbol}</div>
      <div>المعادل: ${n.amountBaseYER.toLocaleString('en-US')} ر.ي</div>
      <div>السبب: ${n.reason}</div>
      <div class="line"></div>
      <div>${tafqeet(n.amount, n.currencyCode === 'SAR' ? 'ريال سعودي' : n.currencyCode === 'USD' ? 'دولار' : 'ريال يمني')}</div>
    </body></html>`;
    const w = window.open('', '_blank', 'width=380,height=620');
    if (w) {
      w.document.open();
      w.document.write(thermalHtml);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 250);
    }
  };

  return (
    <div className="space-y-3 pb-10">
      {/* Classic Onyx Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
            <div>
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>
                  {noteType === 'debit_note'
                    ? 'إشعار مدين (Debit Note)'
                    : 'إشعار دائن (Credit Note)'}
                </span>
                <span className="font-mono text-xs text-teal-700 dark:text-teal-400 tabular-nums">
                  {previewNoteNumber}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {selectedNote
                  ? selectedNote.postingStatus === 'draft'
                    ? 'مسودة غير مرحلة'
                    : selectedNote.postingStatus === 'approved'
                    ? 'إشعار معتمد ومقفل نهائياً'
                    : 'إشعار مرحل للطرف والقيد المحاسبي'
                  : 'تسويات مالية وإشعارات خصم وإضافة للعملاء والموردين بالعملات الثلاث'}
              </div>
            </div>
          </div>

          {/* Onyx Toolbar Actions */}
          <div className="flex flex-wrap items-center gap-1.5">
            <div className="flex items-center rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={goFirst}
                disabled={debitCreditNotes.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="الأول"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goPrev}
                disabled={debitCreditNotes.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="السابق"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                disabled={debitCreditNotes.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="التالي"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={goLast}
                disabled={debitCreditNotes.length === 0}
                className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
                title="الأخير"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleResetNew}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-800 dark:text-slate-100 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 text-sky-600" />
              <span>بحث ({debitCreditNotes.length})</span>
            </button>

            {(!selectedNote || selectedNote.postingStatus === 'draft') && (
              <>
                {!selectedNote && (
                  <button
                    type="button"
                    onClick={() => handleSave('draft')}
                    className="min-h-[40px] px-3 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs font-bold text-amber-800 dark:text-amber-300 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>مسودة</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleSave('posted')}
                  className="min-h-[40px] px-3.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-xs font-extrabold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>حفظ وترحيل</span>
                </button>
              </>
            )}

            {selectedNote && selectedNote.postingStatus !== 'approved' && (
              <button
                type="button"
                onClick={() => handleSave('approved')}
                className="min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-extrabold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>اعتماد نهائي</span>
              </button>
            )}

            {selectedNote && selectedNote.postingStatus !== 'draft' && (
              <button
                type="button"
                onClick={() => openModal('transactionJournal', { sourceRef: selectedNote.noteNumber })}
                className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                <span>القيد</span>
              </button>
            )}

            {selectedNote && (
              <button
                type="button"
                onClick={() => setPrintPreviewNote(selectedNote)}
                className="min-h-[40px] px-3 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-xs font-bold text-white inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>طباعة / مشاركة</span>
              </button>
            )}

            {selectedNote && !isLocked && (
              <button
                type="button"
                onClick={() => (confirmDelete ? handleDelete() : setConfirmDelete(true))}
                className={`min-h-[40px] px-3 rounded-lg text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
                  confirmDelete
                    ? 'bg-rose-600 text-white'
                    : 'border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{confirmDelete ? 'تأكيد الحذف؟' : 'حذف'}</span>
              </button>
            )}

            {isLocked && (
              <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 px-2">
                <Lock className="w-3.5 h-3.5" />
                <span>مقفل</span>
              </span>
            )}
          </div>
        </div>

        {/* Toggle Note Type & Party Type */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              disabled={Boolean(selectedNote)}
              onClick={() => setNoteType('credit_note')}
              className={`min-h-[42px] px-3.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
                noteType === 'credit_note'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <ArrowDownLeft className="w-4 h-4 shrink-0" />
              <span>إشعار دائن (خصم / تخفيض مديونية)</span>
            </button>
            <button
              type="button"
              disabled={Boolean(selectedNote)}
              onClick={() => setNoteType('debit_note')}
              className={`min-h-[42px] px-3.5 rounded-lg text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-70 ${
                noteType === 'debit_note'
                  ? 'bg-rose-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <ArrowUpRight className="w-4 h-4 shrink-0" />
              <span>إشعار مدين (إضافة / تحميل مبلغ)</span>
            </button>
          </div>

          <div className="flex gap-1.5">
            <button
              type="button"
              disabled={Boolean(selectedNote)}
              onClick={() => setPartyType('customer')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-70 ${
                partyType === 'customer'
                  ? 'bg-slate-900 dark:bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              عميل
            </button>
            <button
              type="button"
              disabled={Boolean(selectedNote)}
              onClick={() => setPartyType('supplier')}
              className={`min-h-[40px] px-3 rounded-lg text-xs font-bold cursor-pointer disabled:opacity-70 ${
                partyType === 'supplier'
                  ? 'bg-slate-900 dark:bg-teal-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              مورد
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              {partyType === 'customer' ? 'العميل' : 'المورد'}
            </label>
            <select
              disabled={Boolean(selectedNote)}
              value={partyId}
              onChange={(e) => setPartyId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              {partiesList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} {p.phone ? `(${p.phone})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              الحساب المقابل في القيد
            </label>
            <select
              disabled={Boolean(selectedNote)}
              value={counterAccountId}
              onChange={(e) => setCounterAccountId(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              {counterAccountOptions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              ربط بفاتورة (اختياري)
            </label>
            <select
              disabled={Boolean(selectedNote)}
              value={relatedInvoiceNumber}
              onChange={(e) => setRelatedInvoiceNumber(e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
            >
              <option value="">بدون ربط بفاتورة محددة</option>
              {partyInvoices.map((inv) => (
                <option key={inv.id} value={inv.invoiceNumber}>
                  {inv.invoiceNumber} — {inv.totalAmount.toLocaleString('en-US')} {inv.currencySymbol || 'ر.ي'} ({inv.date})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              المبلغ ({currSymbol})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              disabled={Boolean(selectedNote)}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm font-mono font-black tabular-nums text-slate-900 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              العملة وسعر الصرف
            </label>
            <div className="flex gap-1.5">
              <select
                disabled={Boolean(selectedNote)}
                value={currencyCode}
                onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                className="flex-1 min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
              >
                {currencies.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
              {currencyCode !== 'YER' && (
                <input
                  type="number"
                  step="0.01"
                  disabled={Boolean(selectedNote)}
                  value={exchangeRate}
                  onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1)}
                  className="w-24 min-h-[44px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-center"
                />
              )}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              التاريخ والمرجع
            </label>
            <div className="grid grid-cols-2 gap-1.5">
              <input
                type="date"
                disabled={Boolean(selectedNote)}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full min-h-[44px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold"
              />
              <input
                type="text"
                disabled={Boolean(selectedNote)}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="رقم المرجع"
                className="w-full min-h-[44px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-2">
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              سبب الإشعار / البيان
            </label>
            <input
              type="text"
              disabled={Boolean(selectedNote)}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="مثال: خصم كمية متفق عليه، تسوية فرق تسعير، رسوم نقل..."
              className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              ملاحظات إضافية
            </label>
            <input
              type="text"
              disabled={Boolean(selectedNote)}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="ملاحظات اختيارية..."
              className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
            />
          </div>
        </div>

        {/* Impact Preview Strip */}
        {selectedParty && (
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">الرصيد الحالي للطرف</div>
              <div className="font-mono font-extrabold tabular-nums text-slate-900 dark:text-white mt-0.5">
                {formatSignedPartyBalance(currentPartyBalance)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                قيمة الإشعار بالأساس (ر.ي)
              </div>
              <div
                className={`font-mono font-black tabular-nums mt-0.5 ${
                  noteType === 'debit_note'
                    ? 'text-rose-600 dark:text-rose-400'
                    : 'text-emerald-600 dark:text-emerald-400'
                }`}
              >
                {amountBaseYER.toLocaleString('en-US')} ر.ي ({noteType === 'debit_note' ? 'مدين' : 'دائن'})
              </div>
            </div>
            <div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                الرصيد المتوقع بعد الترحيل
              </div>
              <div className="font-mono font-black tabular-nums text-teal-700 dark:text-teal-400 mt-0.5">
                {formatSignedPartyBalance(selectedNote ? currentPartyBalance : projectedBalance)}
              </div>
            </div>
          </div>
        )}

        <RecordMetadataBar
          editable={!selectedNote}
          branchName={branchName}
          fiscalYear={fiscalYear}
          createdBy={selectedNote?.createdBy || securitySettings.activeUserName}
          createdAt={selectedNote?.createdAt}
          onBranchChange={setBranchName}
          onFiscalYearChange={setFiscalYear}
        />
      </div>

      {feedback && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Search Archive Modal */}
      {isSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsSearchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-sm font-extrabold">البحث في إشعارات المدين والدائن</span>
              <button type="button" onClick={() => setIsSearchOpen(false)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث برقم الإشعار، العميل/المورد، السبب، الفرع..."
                className="flex-1 min-w-[180px] min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              />
              <select
                value={searchTypeFilter}
                onChange={(e) => setSearchTypeFilter(e.target.value as 'all' | 'debit_note' | 'credit_note')}
                className="min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"
              >
                <option value="all">كل الإشعارات</option>
                <option value="credit_note">إشعار دائن</option>
                <option value="debit_note">إشعار مدين</option>
              </select>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2">
              {filteredSearchList.length === 0 ? (
                <p className="py-10 text-center text-xs font-bold text-slate-500">
                  لا توجد إشعارات مطابقة للبحث.
                </p>
              ) : (
                filteredSearchList.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => {
                      loadNoteIntoForm(n);
                      setIsSearchOpen(false);
                    }}
                    className="w-full text-right p-3 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-teal-500 bg-slate-50/70 dark:bg-slate-800/40 space-y-1.5 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                      <span className="font-mono text-teal-700 dark:text-teal-400">
                        {n.noteNumber} · {n.noteType === 'debit_note' ? 'مدين' : 'دائن'} · {n.partyName}
                      </span>
                      <span className="font-mono tabular-nums text-slate-900 dark:text-white">
                        {n.amount.toLocaleString('en-US')} {n.currencySymbol}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400">{n.reason}</div>
                    <RecordMetadataBar
                      compact
                      branchName={n.branchName}
                      fiscalYear={n.fiscalYear}
                      createdBy={n.createdBy}
                      createdAt={n.createdAt}
                    />
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Print / Share Preview Modal */}
      {printPreviewNote && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setPrintPreviewNote(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between">
              <span className="text-sm font-extrabold">
                معاينة وطباعة الإشعار ({printPreviewNote.noteNumber})
              </span>
              <button type="button" onClick={() => setPrintPreviewNote(null)} className="p-1 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setPaperSize('A4')}
                  className={`flex-1 min-h-[40px] rounded-lg font-bold border cursor-pointer ${
                    paperSize === 'A4'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  طباعة رسمية A4
                </button>
                <button
                  type="button"
                  onClick={() => setPaperSize('80mm')}
                  className={`flex-1 min-h-[40px] rounded-lg font-bold border cursor-pointer ${
                    paperSize === '80mm'
                      ? 'bg-teal-600 text-white border-teal-600'
                      : 'border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  حراري 80mm
                </button>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                <div className="font-extrabold text-slate-900 dark:text-white">
                  {printPreviewNote.noteType === 'debit_note' ? 'إشعار مدين' : 'إشعار دائن'} — {printPreviewNote.partyName}
                </div>
                <div className="font-mono font-bold text-teal-700 dark:text-teal-400">
                  {printPreviewNote.amount.toLocaleString('en-US')} {printPreviewNote.currencySymbol} (
                  {printPreviewNote.amountBaseYER.toLocaleString('en-US')} ر.ي)
                </div>
                <div className="text-[11px] text-slate-500">
                  {tafqeet(
                    printPreviewNote.amount,
                    printPreviewNote.currencyCode === 'SAR'
                      ? 'ريال سعودي'
                      : printPreviewNote.currencyCode === 'USD'
                      ? 'دولار'
                      : 'ريال يمني'
                  )}
                </div>
                <RecordMetadataBar
                  compact
                  branchName={printPreviewNote.branchName}
                  fiscalYear={printPreviewNote.fiscalYear}
                  createdBy={printPreviewNote.createdBy}
                  createdAt={printPreviewNote.createdAt}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintFromModal(printPreviewNote)}
                  className="min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    shareProfessionalDocument(buildPrintPayload(printPreviewNote)).then((r) =>
                      setFeedback({ ok: true, text: r.message })
                    )
                  }
                  className="min-h-[44px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-4 h-4" />
                  <span>تصدير / PDF</span>
                </button>
                <a
                  href={buildWhatsappShareHref(
                    buildPrintPayload(printPreviewNote),
                    printPreviewNote.partyPhone
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>واتساب</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
