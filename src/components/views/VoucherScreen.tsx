import React, { useState, useEffect, useMemo } from 'react';
import {
  Save,
  Printer,
  Plus,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  DollarSign,
  Calendar,
  Hash,
  X,
  Check,
  Paperclip,
  User,
  Eye,
  AlertCircle,
  AlertTriangle,
  CreditCard,
  Banknote,
  Landmark,
  Coins,
  Edit3,
  Search,
  FileText,
  ChevronsRight,
  ChevronRight,
  ChevronLeft,
  ChevronsLeft,
  Lock,
  ShieldCheck,
  CheckCheck,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { VoucherType, VoucherEntryLine, Voucher, CurrencyCode, PostingStatus } from '../../types';
import { AddEntryModal } from '../modals/AddEntryModal';
import { VoucherPrintModal } from '../modals/VoucherPrintModal';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { DocumentViewButton } from '../DocumentViewButton';

interface VoucherScreenProps {
  isModal?: boolean;
  initialType?: VoucherType;
  onClose?: () => void;
  onSuccess?: () => void;
}

export const VoucherScreen: React.FC<VoucherScreenProps> = ({
  isModal = false,
  initialType = 'payment',
  onClose,
  onSuccess,
}) => {
  const {
    vouchers,
    accounts,
    cashDrawers,
    currencies,
    addVoucher,
    updateVoucher,
    deleteVoucher,
    postOrApproveVoucher,
    editingVoucher,
    setEditingVoucher,
    setActiveTab,
    openModal,
    getCurrencyRateInYER,
    convertToBaseYER,
    storeSettings,
    securitySettings,
    firebaseUser,
    costCenters,
    branches,
    activeBranch,
    getBranchDefaultDrawerId,
  } = useApp();

  const isEditing = Boolean(editingVoucher);
  const isLockedRecord = Boolean(
    editingVoucher && (editingVoucher.isLocked || editingVoucher.postingStatus === 'approved')
  );

  const resolveBranchDefaultBoxName = (branchOverrideId?: string): string => {
    const defId = getBranchDefaultDrawerId(branchOverrideId);
    return (
      cashDrawers.find((d) => d.id === defId)?.name ||
      cashDrawers[0]?.name ||
      'الصندوق الرئيسي'
    );
  };

  // 1. Header & Options
  const [branchName, setBranchName] = useState<string>(
    () =>
      editingVoucher?.branchName ||
      activeBranch?.name ||
      storeSettings.defaultBranchName ||
      'الفرع 1 - المركز الرئيسي'
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => editingVoucher?.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );
  const [voucherType, setVoucherType] = useState<VoucherType>(
    () => editingVoucher?.type || initialType
  );
  const [selectedBox, setSelectedBox] = useState<string>(
    () => editingVoucher?.sourceAccount || resolveBranchDefaultBoxName()
  );
  const [selectedCurrency, setSelectedCurrency] = useState<'يمني' | 'دولار' | 'سعودي'>(() => {
    const code = editingVoucher?.currencyCode;
    if (code === 'USD' || editingVoucher?.currencySymbol === 'دولار') return 'دولار';
    if (code === 'SAR' || editingVoucher?.currencySymbol === 'سعودي') return 'سعودي';
    return 'يمني';
  });
  const [exchangeRate, setExchangeRate] = useState<number>(
    () => editingVoucher?.exchangeRate || 1
  );
  const [voucherPaymentMethod, setVoucherPaymentMethod] = useState<'cash' | 'card' | 'bank_transfer'>(
    () => editingVoucher?.voucherPaymentMethod || 'cash'
  );
  const [isPettyCash, setIsPettyCash] = useState<boolean>(
    () => Boolean(editingVoucher?.isPettyCash)
  );
  const [expenseCategory, setExpenseCategory] = useState<NonNullable<Voucher['expenseCategory']>>(
    () => editingVoucher?.expenseCategory || 'general'
  );

  // 2. Voucher Core Fields
  const [voucherDate, setVoucherDate] = useState<string>(
    () => editingVoucher?.date || new Date().toISOString().split('T')[0]
  );
  const countThisType = vouchers.filter((v) => v.type === voucherType).length;
  const autoVoucherNumber = editingVoucher
    ? editingVoucher.voucherNumber
    : `رقم #${countThisType + 1}`;
  const [description, setDescription] = useState<string>(
    () => editingVoucher?.notes || ''
  );
  const [partyName, setPartyName] = useState<string>(
    () => editingVoucher?.partyName || ''
  );
  const [referenceNumber, setReferenceNumber] = useState<string>(
    () => editingVoucher?.referenceNumber || ''
  );
  const [postingStatus, setPostingStatus] = useState<PostingStatus>(
    () => editingVoucher?.postingStatus || 'posted'
  );
  const [costCenterId, setCostCenterId] = useState<string>(
    () => editingVoucher?.costCenterId || ''
  );
  const activeCostCenters = useMemo(
    () => costCenters.filter((c) => c.isActive),
    [costCenters]
  );

  // 3. Entries
  const [entries, setEntries] = useState<VoucherEntryLine[]>(() => {
    if (editingVoucher?.entries && editingVoucher.entries.length > 0) {
      return editingVoucher.entries;
    }
    if (editingVoucher) {
      return [
        {
          id: `ve-edit-${editingVoucher.id}`,
          accountId: '',
          accountName: editingVoucher.partyName,
          amount: editingVoucher.amount,
          currency: (editingVoucher.currencySymbol as 'يمني' | 'دولار' | 'سعودي') || 'يمني',
          notes: editingVoucher.notes || '',
        },
      ];
    }
    return [];
  });

  // Modals & Onyx toolbar UI states
  const [isEntryModalOpen, setIsEntryModalOpen] = useState(false);
  const [isVoucherSearchOpen, setIsVoucherSearchOpen] = useState(false);
  const [voucherSearchQuery, setVoucherSearchQuery] = useState('');
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [createdVoucherForPrint, setCreatedVoucherForPrint] = useState<Voucher | null>(null);
  const [isDraftPreviewOnly, setIsDraftPreviewOnly] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const resetFormToClean = (typeOverride?: VoucherType) => {
    setEditingVoucher(null);
    setConfirmDeleteOpen(false);
    setBranchName(activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي');
    setFiscalYear(storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setVoucherType(typeOverride ?? initialType);
    setSelectedBox(resolveBranchDefaultBoxName());
    setSelectedCurrency('يمني');
    setExchangeRate(1);
    setVoucherPaymentMethod('cash');
    setIsPettyCash(false);
    setExpenseCategory('general');
    setVoucherDate(new Date().toISOString().split('T')[0]);
    setDescription('');
    setPartyName('');
    setReferenceNumber('');
    setPostingStatus('posted');
    setCostCenterId('');
    setEntries([]);
    setValidationError(null);
  };

  useEffect(() => {
    if (isEditing) return;
    setBranchName(activeBranch.name);
    setSelectedBox(resolveBranchDefaultBoxName(activeBranch.id));
  }, [activeBranch.id, activeBranch.name, isEditing]);

  useEffect(() => {
    if (editingVoucher) {
      setConfirmDeleteOpen(false);
      setBranchName(
        editingVoucher.branchName || activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي'
      );
      setFiscalYear(
        editingVoucher.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString()
      );
      setVoucherType(editingVoucher.type);
      setSelectedBox(editingVoucher.sourceAccount || resolveBranchDefaultBoxName());
      const code = editingVoucher.currencyCode;
      const sym: 'يمني' | 'دولار' | 'سعودي' =
        code === 'USD' || editingVoucher.currencySymbol === 'دولار'
          ? 'دولار'
          : code === 'SAR' || editingVoucher.currencySymbol === 'سعودي'
          ? 'سعودي'
          : 'يمني';
      setSelectedCurrency(sym);
      setExchangeRate(editingVoucher.exchangeRate || (sym === 'يمني' ? 1 : getCurrencyRateInYER(code || 'YER')));
      setVoucherDate(editingVoucher.date);
      setDescription(editingVoucher.notes || '');
      setPartyName(editingVoucher.partyName || '');
      setReferenceNumber(editingVoucher.referenceNumber || '');
      setPostingStatus(editingVoucher.postingStatus || 'posted');
      setVoucherPaymentMethod(editingVoucher.voucherPaymentMethod || 'cash');
      setIsPettyCash(Boolean(editingVoucher.isPettyCash));
      setExpenseCategory(editingVoucher.expenseCategory || 'general');
      setCostCenterId(editingVoucher.costCenterId || '');
      if (editingVoucher.entries && editingVoucher.entries.length > 0) {
        setEntries(editingVoucher.entries);
      } else {
        setEntries([
          {
            id: `ve-edit-${editingVoucher.id}`,
            accountId: '',
            accountName: editingVoucher.partyName,
            amount: editingVoucher.amount,
            currency: sym,
            notes: editingVoucher.notes || '',
          },
        ]);
      }
    }
  }, [editingVoucher, cashDrawers, getCurrencyRateInYER]);

  useEffect(() => {
    if (entries.length > 0 && !partyName) {
      setPartyName(entries[0].accountName);
    }
  }, [entries, partyName]);

  const totalAmount = entries.reduce((acc, cur) => acc + cur.amount, 0);
  const activeCurrencyCode: CurrencyCode =
    selectedCurrency === 'يمني' ? 'YER' : selectedCurrency === 'دولار' ? 'USD' : 'SAR';
  const effectiveRate = selectedCurrency === 'يمني' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);
  const totalAmountYER = Math.round(totalAmount * effectiveRate);
  const pettyLimitYER = Math.max(0, Number(storeSettings.pettyCashDailyLimit) || 0);
  const todayPettySpendYER = vouchers
    .filter(
      (v) =>
        v.type === 'payment' &&
        v.date === voucherDate &&
        v.isPettyCash &&
        v.id !== editingVoucher?.id
    )
    .reduce((sum, v) => sum + convertToBaseYER(v.amount, (v.currencyCode as CurrencyCode) || 'YER', v.exchangeRate), 0);
  const projectedPettySpendYER = todayPettySpendYER + (voucherType === 'payment' && isPettyCash ? totalAmountYER : 0);
  const exceedsPettyLimit = voucherType === 'payment' && isPettyCash && pettyLimitYER > 0 && projectedPettySpendYER > pettyLimitYER;

  const drawerOptions = useMemo(() => {
    const map = new Map<string, { name: string; balance: number; currencyCode: CurrencyCode; currencySymbol: string }>();
    cashDrawers.forEach((d) => {
      const code: CurrencyCode =
        d.currencyCode === 'SAR' || d.currencySymbol?.includes('سعودي') || d.currencySymbol === 'ر.س'
          ? 'SAR'
          : d.currencyCode === 'USD' || d.currencySymbol?.includes('دولار') || d.currencySymbol === '$'
          ? 'USD'
          : 'YER';
      const sym = d.currencySymbol || (code === 'SAR' ? 'ر.س' : code === 'USD' ? '$' : 'ر.ي');
      map.set(d.name, { name: d.name, balance: d.currentBalance, currencyCode: code, currencySymbol: sym });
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

  const partiesList = useMemo(
    () => accounts.filter((a) => a.type === 'customer' || a.type === 'supplier'),
    [accounts]
  );

  const handleCurrencySelectChange = (val: 'يمني' | 'دولار' | 'سعودي') => {
    setSelectedCurrency(val);
    const code: CurrencyCode = val === 'يمني' ? 'YER' : val === 'دولار' ? 'USD' : 'SAR';
    setExchangeRate(val === 'يمني' ? 1 : getCurrencyRateInYER(code));
  };

  const handleDrawerChange = (boxName: string) => {
    setSelectedBox(boxName);
    const picked = drawerOptions.find((d) => d.name === boxName);
    if (picked) {
      const nextArabicCurr: 'يمني' | 'دولار' | 'سعودي' =
        picked.currencyCode === 'SAR' ? 'سعودي' : picked.currencyCode === 'USD' ? 'دولار' : 'يمني';
      setSelectedCurrency(nextArabicCurr);
      setExchangeRate(picked.currencyCode === 'YER' ? 1 : getCurrencyRateInYER(picked.currencyCode));
    }
  };

  const handleAddEntry = (newEntry: VoucherEntryLine) => {
    setValidationError(null);
    setEntries((prev) => [...prev, newEntry]);
    if (!partyName) {
      setPartyName(newEntry.accountName);
    }
  };

  const handleRemoveEntry = (id: string) => {
    setValidationError(null);
    setEntries((prev) => prev.filter((e) => e.id !== id));
  };

  const buildDraftVoucher = (statusOverride?: PostingStatus): Voucher => {
    const effectivePartyName =
      partyName.trim() ||
      entries.map((e) => e.accountName).join(' و ') ||
      'حركة نقدية';
    const nextStatus = statusOverride ?? postingStatus;
    const resolvedCC = costCenters.find((c) => c.id === costCenterId);
    const resolvedCCName = resolvedCC ? `${resolvedCC.code} — ${resolvedCC.name}` : undefined;
    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;
    return {
      id: editingVoucher?.id || `draft-${Date.now()}`,
      voucherNumber: autoVoucherNumber,
      type: voucherType,
      partyName: effectivePartyName,
      amount: totalAmount,
      date: voucherDate,
      sourceAccount: selectedBox,
      currencyCode: activeCurrencyCode,
      currencySymbol: selectedCurrency,
      exchangeRate: effectiveRate,
      notes: description.trim() || (voucherType === 'receipt' ? 'سند قبض نقدي' : 'سند صرف نقدي'),
      category: isPettyCash ? 'نثرية وعهدة يومية' : voucherType === 'receipt' ? 'تحصيل مبيعات' : 'سداد ومصاريف',
      entries,
      voucherPaymentMethod,
      isPettyCash: voucherType === 'payment' ? isPettyCash : false,
      expenseCategory: voucherType === 'payment' ? expenseCategory : undefined,
      referenceNumber: referenceNumber.trim() || undefined,
      postingStatus: nextStatus,
      costCenterId: resolvedCC?.id || undefined,
      costCenterName: resolvedCCName,
      branchId: resolvedBranchObj?.id,
      branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
      fiscalYear: fiscalYear.trim() || undefined,
    };
  };

  const handlePreviewDraft = () => {
    if (entries.length === 0 || totalAmount <= 0) {
      setValidationError('الرجاء إضافة قيد واحد بمبلغ أكبر من الصفر لمعاينة السند');
      return;
    }
    setValidationError(null);
    setIsDraftPreviewOnly(true);
    setCreatedVoucherForPrint(buildDraftVoucher());
  };

  const handleSave = (openPrintImmediately = false, statusOverride?: PostingStatus) => {
    if (isLockedRecord) {
      setValidationError('هذا السند معتمد ومقفل نهائياً ولا يمكن تعديله.');
      return;
    }
    if (entries.length === 0) {
      setValidationError('الرجاء إدراج قيد حساب واحد على الأقل في السند');
      return;
    }
    if (totalAmount <= 0) {
      setValidationError('الرجاء التأكد من أن مجموع السند أكبر من الصفر');
      return;
    }
    setValidationError(null);

    const draft = buildDraftVoucher(statusOverride);
    let savedVoucher: Voucher;
    if (editingVoucher) {
      const updatedRecord: Voucher = {
        ...editingVoucher,
        voucherNumber: draft.voucherNumber,
        type: draft.type,
        partyName: draft.partyName,
        amount: draft.amount,
        date: draft.date,
        sourceAccount: draft.sourceAccount,
        currencyCode: draft.currencyCode,
        currencySymbol: draft.currencySymbol,
        exchangeRate: draft.exchangeRate,
        notes: draft.notes,
        category: draft.category,
        entries: draft.entries,
        voucherPaymentMethod: draft.voucherPaymentMethod,
        isPettyCash: draft.isPettyCash,
        expenseCategory: draft.expenseCategory,
        referenceNumber: draft.referenceNumber,
        postingStatus: draft.postingStatus,
        costCenterId: draft.costCenterId,
        costCenterName: draft.costCenterName,
        branchId: draft.branchId || editingVoucher.branchId,
        branchName: draft.branchName,
        fiscalYear: draft.fiscalYear,
      };
      updateVoucher(updatedRecord);
      savedVoucher = updatedRecord;
      setEditingVoucher(null);
    } else {
      savedVoucher = addVoucher({
        voucherNumber: draft.voucherNumber,
        type: draft.type,
        partyName: draft.partyName,
        amount: draft.amount,
        date: draft.date,
        sourceAccount: draft.sourceAccount,
        currencyCode: draft.currencyCode,
        currencySymbol: draft.currencySymbol,
        exchangeRate: draft.exchangeRate,
        notes: draft.notes,
        category: draft.category,
        entries: draft.entries,
        voucherPaymentMethod: draft.voucherPaymentMethod,
        isPettyCash: draft.isPettyCash,
        expenseCategory: draft.expenseCategory,
        referenceNumber: draft.referenceNumber,
        postingStatus: draft.postingStatus,
        costCenterId: draft.costCenterId,
        costCenterName: draft.costCenterName,
        branchId: draft.branchId,
        branchName: draft.branchName,
        fiscalYear: draft.fiscalYear,
      });
    }

    if (openPrintImmediately) {
      setIsDraftPreviewOnly(false);
      setCreatedVoucherForPrint(savedVoucher);
      return;
    }

    if (isModal && onClose) {
      onClose();
    } else if (onSuccess) {
      onSuccess();
    } else {
      setActiveTab('vouchers');
    }
  };

  // Onyx Record Navigation & Search
  const savedVouchers = useMemo(() => [...vouchers].reverse(), [vouchers]);
  const currentRecordIndex = editingVoucher
    ? savedVouchers.findIndex((v) => v.id === editingVoucher.id)
    : -1;
  const activeUserName =
    securitySettings?.activeUserName || firebaseUser?.displayName || 'مستخدم محلي';

  const navigateToVoucher = (targetIdx: number) => {
    if (savedVouchers.length === 0) return;
    const clamped = Math.max(0, Math.min(savedVouchers.length - 1, targetIdx));
    const target = savedVouchers[clamped];
    if (target) {
      setConfirmDeleteOpen(false);
      setEditingVoucher(target);
      setActionNotice(`تم تحميل السند (${target.voucherNumber}) — يمكنك المعاينة أو التعديل والحفظ.`);
      setTimeout(() => setActionNotice(null), 2600);
    }
  };

  const handleDeleteLoadedVoucher = () => {
    if (!editingVoucher) return;
    const deletedNo = editingVoucher.voucherNumber;
    const ok = deleteVoucher(editingVoucher.id);
    if (ok) {
      resetFormToClean();
      setActionNotice(`تم حذف السند (${deletedNo}) وعكس أثره على الصندوق وحساب الجهة.`);
      setTimeout(() => setActionNotice(null), 3500);
    }
  };

  const filteredSearchVouchers = useMemo(() => {
    const q = voucherSearchQuery.trim().toLowerCase();
    const list = [...vouchers];
    if (!q) return list.slice(0, 30);
    return list
      .filter(
        (v) =>
          v.voucherNumber.toLowerCase().includes(q) ||
          v.partyName.toLowerCase().includes(q) ||
          v.notes.toLowerCase().includes(q) ||
          (v.referenceNumber && v.referenceNumber.toLowerCase().includes(q)) ||
          String(v.amount).includes(q)
      )
      .slice(0, 30);
  }, [vouchers, voucherSearchQuery]);

  const isReceipt = voucherType === 'receipt';

  return (
    <div className={`space-y-2.5 max-w-6xl mx-auto pb-10 ${isModal ? 'p-1.5' : ''}`}>
      {/* ======================================================== */}
      {/* 1. شريط نافذة أونكس + شريط العمليات الكلاسيكي للسندات     */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Onyx Window Title Bar */}
        <div
          className={`text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs bg-gradient-to-l ${
            isReceipt
              ? 'from-slate-800 via-slate-800 to-emerald-950'
              : 'from-slate-800 via-slate-800 to-rose-950'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <div
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                isReceipt ? 'bg-emerald-500 text-white' : 'bg-rose-500 text-white'
              }`}
            >
              {isReceipt ? (
                <ArrowDownLeft className="w-3.5 h-3.5" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5" />
              )}
            </div>
            <h1 className="font-black text-xs sm:text-sm truncate">
              {isReceipt ? 'سند قبض نقدي/بنكي — أونكس' : 'سند صرف نقدي/بنكي — أونكس'}
            </h1>
            <span className="px-2 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold tabular-nums">
              {autoVoucherNumber}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                isEditing ? 'bg-sky-500/30 text-sky-200' : 'bg-white/15 text-slate-100'
              }`}
            >
              {isEditing ? 'وضع التعديل' : 'سند جديد'}
            </span>
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-bold inline-flex items-center gap-1 ${
                postingStatus === 'approved'
                  ? 'bg-amber-400/30 text-amber-100'
                  : postingStatus === 'draft'
                  ? 'bg-slate-600 text-slate-100'
                  : 'bg-emerald-500/30 text-emerald-100'
              }`}
            >
              {postingStatus === 'approved' ? (
                <>
                  <ShieldCheck className="w-3 h-3" />
                  <span>معتمد ومقفل</span>
                </>
              ) : postingStatus === 'draft' ? (
                <>
                  <Clock className="w-3 h-3" />
                  <span>مسودة غير مرحلة</span>
                </>
              ) : (
                <>
                  <CheckCheck className="w-3 h-3" />
                  <span>مرحل</span>
                </>
              )}
            </span>
          </div>

          <div className="flex items-center gap-2.5 text-[10px] sm:text-[11px] text-slate-200">
            <span className="hidden md:inline">
              المستخدم: <strong className="text-white">{activeUserName}</strong>
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="font-mono tabular-nums text-amber-200">{voucherDate}</span>
            {isModal && onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="p-1 rounded-md text-slate-300 hover:text-white hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Classic Operations Toolbar + Record Navigation */}
        <div className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => resetFormToClean(voucherType)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSave(false, 'draft')}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="حفظ كمسودة غير مرحلة دون تأثير على الصندوق"
            >
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>مسودة</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSave(false, 'posted')}
              className={`min-h-[34px] px-3 py-1 rounded border text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs disabled:opacity-45 disabled:cursor-not-allowed ${
                isReceipt
                  ? 'border-emerald-700 bg-emerald-600 hover:bg-emerald-700'
                  : 'border-rose-700 bg-rose-600 hover:bg-rose-700'
              }`}
              title={isEditing ? 'حفظ التعديلات وترحيلها' : 'حفظ وترحيل السند'}
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ وترحيل</span>
            </button>

            <button
              type="button"
              disabled={postingStatus === 'approved'}
              onClick={() => {
                if (editingVoucher) {
                  const res = postOrApproveVoucher(editingVoucher.id, 'approved');
                  setActionNotice(res.message);
                  if (res.ok) setPostingStatus('approved');
                  setTimeout(() => setActionNotice(null), 3200);
                } else {
                  handleSave(false, 'approved');
                }
              }}
              className="min-h-[34px] px-2.5 py-1 rounded border border-amber-600 bg-amber-600 hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="اعتماد السند نهائياً وإقفال تعديله"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>اعتماد</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isEditing && savedVouchers.length > 0) {
                  navigateToVoucher(savedVouchers.length - 1);
                } else if (!isEditing) {
                  setIsVoucherSearchOpen(true);
                }
              }}
              className={`min-h-[34px] px-2.5 py-1 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs ${
                isEditing
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200'
                  : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100'
              }`}
            >
              <Edit3 className="w-3.5 h-3.5 text-sky-600" />
              <span>تعديل</span>
            </button>

            <button
              type="button"
              disabled={!editingVoucher || isLockedRecord}
              onClick={() => setConfirmDeleteOpen((prev) => !prev)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>

            <button
              type="button"
              onClick={() => setIsVoucherSearchOpen(true)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-amber-600" />
              <span>بحث</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span>طباعة</span>
            </button>

            <DocumentViewButton
              variant="onyx"
              getPayload={() => ({
                title: voucherType === 'receipt' ? 'سند قبض نقدي/بنكي' : 'سند صرف نقدي/بنكي',
                subtitle: `الطرف: ${partyName || entries[0]?.accountName || '-'} · الصندوق/الحساب: ${selectedBox}`,
                storeName: storeSettings.storeName || 'تاجر سوفت',
                storePhone: storeSettings.phone,
                storeAddress: storeSettings.address,
                vatNumber: storeSettings.vatNumber,
                currencyLabel: selectedCurrency,
                dateLabel: voucherDate,
                branchName,
                fiscalYear,
                amountInYER: totalAmountYER,
                summaryRows: [
                  { label: 'نوع السند', value: voucherType === 'receipt' ? 'سند قبض' : 'سند صرف' },
                  { label: 'إجمالي السند', value: `${totalAmount.toLocaleString('en-US')} ${selectedCurrency}` },
                  { label: 'رقم المرجع', value: referenceNumber || '-' },
                ],
                tableHeaders: ['الحساب / الجهة', 'العملة', 'المبلغ', 'البيان'],
                tableRows: entries.map((e) => [
                  e.accountName || '-',
                  e.currency || selectedCurrency,
                  e.amount.toLocaleString('en-US'),
                  e.notes || description || '-',
                ]),
                fileName: `voucher-${editingVoucher?.voucherNumber || 'draft'}`,
              })}
              onOpenOfficialPreview={handlePreviewDraft}
              officialPreviewLabel="فتح قالب معاينة السند الرسمي"
              title="عرض ومعاينة السند وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() =>
                openModal('transactionJournal', {
                  sourceRef: editingVoucher?.voucherNumber || '__LATEST__',
                  title: editingVoucher
                    ? `القيد المحاسبي للسند (${editingVoucher.voucherNumber})`
                    : 'سجل القيود المحاسبية التلقائية',
                  txDate: editingVoucher?.date || voucherDate,
                  partyName: editingVoucher?.partyName || partyName,
                  amount: editingVoucher ? editingVoucher.amount : totalAmount,
                  currencySymbol: editingVoucher?.currencySymbol || selectedCurrency,
                })
              }
              className="min-h-[34px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="عرض القيد المحاسبي للسند"
            >
              <FileText className="w-3.5 h-3.5 text-teal-600" />
              <span>القيد</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Switch between Receipt & Payment */}
            <div className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded border border-slate-300 dark:border-slate-600">
              <button
                type="button"
                onClick={() => setVoucherType('payment')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  voucherType === 'payment'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <ArrowUpRight className="w-3 h-3" />
                <span>سند صرف</span>
              </button>
              <button
                type="button"
                onClick={() => setVoucherType('receipt')}
                className={`flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  voucherType === 'receipt'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <ArrowDownLeft className="w-3 h-3" />
                <span>سند قبض</span>
              </button>
            </div>

            {/* Record Navigation |< < > >| */}
            <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={savedVouchers.length === 0}
                onClick={() => navigateToVoucher(0)}
                aria-label="أول سند"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={savedVouchers.length === 0}
                onClick={() => navigateToVoucher(currentRecordIndex <= 0 ? 0 : currentRecordIndex - 1)}
                aria-label="السند السابق"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {currentRecordIndex >= 0
                  ? `${currentRecordIndex + 1}/${savedVouchers.length}`
                  : `${savedVouchers.length}`}
              </span>
              <button
                type="button"
                disabled={savedVouchers.length === 0}
                onClick={() =>
                  navigateToVoucher(
                    currentRecordIndex < 0 ? savedVouchers.length - 1 : currentRecordIndex + 1
                  )
                }
                aria-label="السند التالي"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={savedVouchers.length === 0}
                onClick={() => navigateToVoucher(savedVouchers.length - 1)}
                aria-label="آخر سند"
                className="min-h-[32px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Inline Delete Confirmation */}
        {confirmDeleteOpen && editingVoucher && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              تأكيد حذف السند ({editingVoucher.voucherNumber})؟ سيتم عكس أثره على الصندوق وحساب الجهة تلقائياً.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLoadedVoucher}
                className="px-3 py-1 rounded bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                تأكيد الحذف النهائي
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

        {isLockedRecord && (
          <div className="px-3 py-2 bg-amber-50 dark:bg-amber-950/50 border-b border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              سند معتمد ومقفل نهائياً{editingVoucher?.approvedBy ? ` (بواسطة ${editingVoucher.approvedBy})` : ''}: لا يسمح بالتعديل أو الحذف.
            </span>
          </div>
        )}

        {actionNotice && (
          <div className="px-3 py-2 bg-teal-50 dark:bg-teal-950/40 border-b border-teal-200 text-teal-800 dark:text-teal-200 text-xs font-bold">
            {actionNotice}
          </div>
        )}

        {/* Header Form Grid */}
        <div className="p-3 space-y-2.5 text-[11px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {/* الصندوق / الخزينة */}
            <div className="lg:col-span-2">
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                الصندوق / الخزينة / البنك *
              </label>
              <div className="relative">
                <Wallet className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                <select
                  value={selectedBox}
                  onChange={(e) => handleDrawerChange(e.target.value)}
                  className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  {drawerOptions.length === 0 ? (
                    <option value="الصندوق الرئيسي">الصندوق الرئيسي (افتراضي)</option>
                  ) : (
                    drawerOptions.map((d) => (
                      <option key={d.name} value={d.name}>
                        {d.name} ({d.balance.toLocaleString('en-US')} {d.currencySymbol})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>

            {/* العملة وسعر الصرف */}
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                العملة (الصرف) *
              </label>
              <div className="flex items-center gap-1">
                <div className="relative flex-1">
                  <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 top-2.5 pointer-events-none" />
                  <select
                    value={selectedCurrency}
                    onChange={(e) => handleCurrencySelectChange(e.target.value as 'يمني' | 'دولار' | 'سعودي')}
                    className="w-full min-h-[34px] pr-6 pl-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                  >
                    {currencies.map((c) => {
                      const val = c.code === 'YER' ? 'يمني' : c.code === 'SAR' ? 'سعودي' : 'دولار';
                      return (
                        <option key={c.code} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                </div>
                <input
                  type="number"
                  min="1"
                  step="1"
                  readOnly={selectedCurrency === 'يمني'}
                  value={selectedCurrency === 'يمني' ? 1 : exchangeRate}
                  onChange={(e) => setExchangeRate(Math.max(1, parseFloat(e.target.value) || 1))}
                  className={`w-16 min-h-[34px] text-center px-1 rounded border font-mono font-bold tabular-nums ${
                    selectedCurrency === 'يمني'
                      ? 'border-slate-200 dark:border-slate-700 bg-slate-100 text-slate-500'
                      : 'border-amber-400 bg-amber-50/60 text-amber-900 dark:text-amber-200'
                  }`}
                />
              </div>
            </div>

            {/* رقم السند */}
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                رقم السند
              </label>
              <div className="relative">
                <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={autoVoucherNumber}
                  readOnly
                  className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono font-bold cursor-not-allowed tabular-nums"
                />
              </div>
            </div>

            {/* التاريخ */}
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                التاريخ
              </label>
              <div className="relative">
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                <input
                  type="date"
                  value={voucherDate}
                  onChange={(e) => setVoucherDate(e.target.value)}
                  className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
              </div>
            </div>

            {/* المستلم / الدافع */}
            <div className="sm:col-span-2">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <label className="font-bold text-slate-600 dark:text-slate-400">
                  {isReceipt ? 'استلمنا من السيد / الجهة' : 'يصرف للسيد / الجهة'}
                </label>
                <select
                  value=""
                  onChange={(e) => {
                    const chosen = partiesList.find((p) => p.id === e.target.value);
                    if (chosen) setPartyName(chosen.name);
                  }}
                  className="text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 rounded px-1.5 py-0.5 cursor-pointer"
                >
                  <option value="">اختيار عميل/مورد...</option>
                  {partiesList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.type === 'customer' ? 'عميل' : 'مورد'}: {Math.abs(p.balance).toLocaleString('en-US')} ر.ي)
                    </option>
                  ))}
                </select>
              </div>
              <div className="relative">
                <User className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={partyName}
                  onChange={(e) => setPartyName(e.target.value)}
                  placeholder="اسم العميل أو المورد أو المستلم..."
                  className="w-full min-h-[34px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                />
              </div>
            </div>

            {/* البيان */}
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                البيان (وصف وشرح الحركة النقدية) *
              </label>
              <input
                type="text"
                disabled={isLockedRecord}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اكتب وصف الحركة النقدية أو سبب الصرف / القبض..."
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-60"
                required
              />
            </div>

            {/* رقم المرجع / الحوالة */}
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                رقم المرجع / الحوالة / الشيك
              </label>
              <input
                type="text"
                disabled={isLockedRecord}
                value={referenceNumber}
                onChange={(e) => setReferenceNumber(e.target.value)}
                placeholder="رقم الحوالة أو المرجع البنكي"
                className="w-full min-h-[34px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono disabled:opacity-60"
              />
            </div>

            {/* مركز التكلفة (أونكس) */}
            <div>
              <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                مركز التكلفة (اختياري)
              </label>
              <select
                disabled={isLockedRecord}
                value={costCenterId}
                onChange={(e) => setCostCenterId(e.target.value)}
                className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold disabled:opacity-60"
              >
                <option value="">-- بدون مركز تكلفة --</option>
                {activeCostCenters.map((cc) => (
                  <option key={cc.id} value={cc.id}>
                    {cc.code} — {cc.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* وسيلة الدفع وتصنيف المصروفات */}
          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-500 ml-1">وسيلة التنفيذ:</span>
              {[
                { id: 'cash' as const, label: 'نقدي', icon: Banknote },
                { id: 'card' as const, label: 'شبكة / بطاقة', icon: CreditCard },
                { id: 'bank_transfer' as const, label: 'تحويل بنكي', icon: Landmark },
              ].map((m) => {
                const IconComp = m.icon;
                const active = voucherPaymentMethod === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setVoucherPaymentMethod(m.id)}
                    className={`flex items-center gap-1 px-2.5 min-h-[30px] rounded text-[11px] font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <IconComp className="w-3.5 h-3.5" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            {voucherType === 'payment' && (
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={expenseCategory}
                  onChange={(e) =>
                    setExpenseCategory(e.target.value as NonNullable<Voucher['expenseCategory']>)
                  }
                  className="min-h-[30px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold"
                >
                  <option value="general">مصروفات عامة وسداد</option>
                  <option value="rent">إيجارات المحل والمستودعات</option>
                  <option value="salaries">رواتب وأجور وعمولات</option>
                  <option value="utilities">كهرباء ومياه واتصالات</option>
                  <option value="transport">نقل وشحن ومواصلات</option>
                  <option value="hospitality">ضيافة وقرطاسية</option>
                  <option value="maintenance">صيانة وتجهيزات</option>
                </select>
                <label className="flex items-center gap-1.5 px-2.5 min-h-[30px] rounded bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isPettyCash}
                    onChange={(e) => setIsPettyCash(e.target.checked)}
                    className="w-3.5 h-3.5 accent-amber-600 rounded"
                  />
                  <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  <span>نثرية يومية (سقف {pettyLimitYER.toLocaleString('en-US')} ر.ي)</span>
                </label>
              </div>
            )}
          </div>

          {exceedsPettyLimit && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 border border-amber-300 text-amber-900 dark:text-amber-200 text-xs font-bold flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span className="tabular-nums">
                تنبيه سقف النثريات اليومي: الإجمالي سيصل إلى {projectedPettySpendYER.toLocaleString('en-US')} ر.ي متجاوزاً الحد ({pettyLimitYER.toLocaleString('en-US')} ر.ي).
              </span>
            </div>
          )}

          {validationError && (
            <div
              role="alert"
              className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          <RecordMetadataBar
            editable={!isLockedRecord}
            branchName={branchName}
            fiscalYear={fiscalYear}
            createdBy={editingVoucher?.createdBy || securitySettings.activeUserName}
            createdAt={editingVoucher?.createdAt}
            onBranchChange={(nextName) => {
              setBranchName(nextName);
              const matched = branches.find((b) => b.name === nextName);
              if (matched && !isEditing) {
                handleDrawerChange(resolveBranchDefaultBoxName(matched.id));
              }
            }}
            onFiscalYearChange={setFiscalYear}
          />
        </div>
      </div>

      {/* ======================================================== */}
      {/* 2. جدول قيود السند (Onyx Entries Grid)                   */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold text-slate-800 dark:text-slate-100">
              جدول الحسابات والمبالغ المقيدة في السند
            </h2>
            <p className="text-[11px] text-slate-500">
              أدرج الحساب المقابل (عميل، مورد، مصروف، أو حساب مالي) والمبلغ
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsEntryModalOpen(true)}
            className="min-h-[34px] flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة قيد (+)</span>
          </button>
        </div>

        <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-auto max-h-[320px]">
          <table className="w-full min-w-[600px] text-xs text-right border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700">
              <tr>
                <th className="p-2 w-10 text-center border-l border-slate-300 dark:border-slate-700">#</th>
                <th className="p-2 border-l border-slate-300 dark:border-slate-700">الحساب</th>
                <th className="p-2 w-32 text-center border-l border-slate-300 dark:border-slate-700">المبلغ</th>
                <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">العملة</th>
                <th className="p-2 border-l border-slate-300 dark:border-slate-700">ملاحظات</th>
                <th className="p-2 w-12 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
              {entries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-7 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <span className="font-semibold">لا توجد قيود مضافة في السند بعد</span>
                      <button
                        type="button"
                        onClick={() => setIsEntryModalOpen(true)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-4 h-4" />
                        <span>إضافة أول قيد للسند (+)</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className="odd:bg-white even:bg-slate-50/85 dark:odd:bg-slate-900 dark:even:bg-slate-800/40"
                  >
                    <td className="p-2 text-center font-mono text-slate-400 border-l border-slate-200 dark:border-slate-700/70 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="p-2 font-bold text-slate-900 dark:text-white border-l border-slate-200 dark:border-slate-700/70">
                      {entry.accountName}
                    </td>
                    <td className="p-2 text-center font-mono font-bold text-sm text-slate-900 dark:text-white border-l border-slate-200 dark:border-slate-700/70 tabular-nums">
                      {entry.amount.toLocaleString('en-US')}
                    </td>
                    <td className="p-2 text-center border-l border-slate-200 dark:border-slate-700/70">
                      <span className="font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 px-2 py-0.5 rounded-full text-[11px]">
                        {entry.currency}
                      </span>
                    </td>
                    <td className="p-2 text-slate-600 dark:text-slate-300 border-l border-slate-200 dark:border-slate-700/70">
                      <div className="flex items-center gap-1.5">
                        <span>{entry.notes || '-'}</span>
                        {entry.attachmentName && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded font-mono">
                            <Paperclip className="w-2.5 h-2.5" />
                            <span>{entry.attachmentName}</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-2 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveEntry(entry.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded cursor-pointer"
                        title="حذف القيد"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* 3. الملخص السفلي                                          */}
      {/* ======================================================== */}
      <div className="bg-slate-900 dark:bg-slate-800 text-white rounded-xl p-4 shadow-md border border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs text-slate-400 block font-medium">
            المجموع الكلي للسند ({entries.length} قيود مسجلة):
          </span>
          <div className="text-2xl font-black font-mono tracking-tight text-white mt-0.5 tabular-nums">
            {totalAmount.toLocaleString('en-US')}{' '}
            <span className="text-base font-sans font-bold text-amber-400">{selectedCurrency}</span>
          </div>
          {selectedCurrency !== 'يمني' && (
            <div className="text-xs font-bold text-teal-300 font-mono tabular-nums mt-0.5">
              المعادل للترحيل في الصندوق والحسابات: {totalAmountYER.toLocaleString('en-US')} ر.ي (صرف{' '}
              {effectiveRate.toLocaleString('en-US')})
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isLockedRecord}
            onClick={() => handleSave(false, 'draft')}
            className="flex items-center gap-1.5 min-h-[42px] px-3.5 py-2 rounded-lg text-xs font-bold text-slate-900 bg-slate-200 hover:bg-slate-300 disabled:opacity-45 disabled:cursor-not-allowed shadow cursor-pointer"
          >
            <Clock className="w-4 h-4 text-slate-700" />
            <span>حفظ مسودة</span>
          </button>

          <button
            type="button"
            disabled={isLockedRecord}
            onClick={() => handleSave(false, 'posted')}
            className={`flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-lg text-xs sm:text-sm font-bold text-white shadow cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
              isReceipt ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>{isEditing ? 'حفظ وترحيل التعديلات' : 'حفظ وترحيل السند'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleSave(true, postingStatus)}
            className="flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-slate-900 bg-white hover:bg-slate-100 shadow cursor-pointer"
          >
            <Printer className="w-4 h-4 text-amber-600" />
            <span>طباعة (PDF)</span>
          </button>
        </div>
      </div>

      {/* Search Saved Vouchers Modal */}
      {isVoucherSearchOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3"
          onClick={() => setIsVoucherSearchOpen(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-slate-800 text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
              <span>بحث واستعلام في السندات المحاسبية</span>
              <button
                type="button"
                onClick={() => setIsVoucherSearchOpen(false)}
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
                  value={voucherSearchQuery}
                  onChange={(e) => setVoucherSearchQuery(e.target.value)}
                  placeholder="ابحث برقم السند أو الجهة أو البيان أو المبلغ..."
                  className="w-full min-h-[36px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {filteredSearchVouchers.length === 0 ? (
                <div className="p-8 text-center text-slate-500">لا توجد سندات مطابقة.</div>
              ) : (
                filteredSearchVouchers.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                  >
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                        <span>{v.voucherNumber}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] ${
                            v.type === 'receipt'
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {v.type === 'receipt' ? 'قبض' : 'صرف'}
                        </span>
                        <span>— {v.partyName}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {v.date} · {v.sourceAccount} · {v.amount.toLocaleString('en-US')} {v.currencySymbol || 'يمني'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingVoucher(v);
                          setIsVoucherSearchOpen(false);
                        }}
                        className="px-3 py-1.5 rounded bg-teal-600 text-white font-bold cursor-pointer"
                      >
                        فتح / تعديل
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openModal('transactionJournal', {
                            sourceRef: v.voucherNumber,
                            title: `القيد المحاسبي للسند (${v.voucherNumber})`,
                            txDate: v.date,
                            partyName: v.partyName,
                            amount: v.amount,
                            currencySymbol: v.currencySymbol || 'ر.ي',
                          })
                        }
                        className="px-2.5 py-1.5 rounded border border-teal-300 text-teal-700 font-bold cursor-pointer"
                      >
                        القيد
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Entry Popup Dialog */}
      <AddEntryModal
        isOpen={isEntryModalOpen}
        onClose={() => setIsEntryModalOpen(false)}
        onAdd={handleAddEntry}
        defaultCurrency={selectedCurrency}
      />

      {/* Voucher Print Modal */}
      <VoucherPrintModal
        voucher={createdVoucherForPrint}
        onClose={() => {
          const wasDraft = isDraftPreviewOnly;
          setCreatedVoucherForPrint(null);
          setIsDraftPreviewOnly(false);
          if (wasDraft) return;
          if (isModal && onClose) {
            onClose();
          } else if (onSuccess) {
            onSuccess();
          } else {
            setActiveTab('vouchers');
          }
        }}
      />
    </div>
  );
};
