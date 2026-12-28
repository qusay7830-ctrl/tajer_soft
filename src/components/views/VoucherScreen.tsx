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
  Scale,
  FolderTree,
  Upload,
  Download,
  Monitor,
  Smartphone,
  CheckCircle2,
  Calculator,
  Info,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  VoucherType,
  VoucherEntryLine,
  Voucher,
  CurrencyCode,
  PostingStatus,
  JournalEntry,
  JournalEntryLine,
} from '../../types';
import { AddEntryModal } from '../modals/AddEntryModal';
import { VoucherPrintModal } from '../modals/VoucherPrintModal';
import { OnyxAccountPickerModal, OnyxAccountOption } from '../modals/OnyxAccountPickerModal';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { DocumentViewButton } from '../DocumentViewButton';
import {
  readTextFileSafely,
  triggerSafeFileDownload,
  compressImageFile,
  formatPermissionOrFileError,
} from '../../utils/mediaPermissions';

export type OnyxVoucherDocumentType = VoucherType | 'journal';
type OnyxHeaderTab = 'main' | 'extra' | 'supervisory' | 'import';

interface VoucherScreenProps {
  isModal?: boolean;
  initialType?: OnyxVoucherDocumentType;
  onClose?: () => void;
  onSuccess?: () => void;
}

const createBlankLine = (
  currency: 'يمني' | 'دولار' | 'سعودي',
  costCenterId?: string,
  costCenterName?: string
): VoucherEntryLine => ({
  id: `ve-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  accountId: '',
  accountCode: '',
  accountName: '',
  analyticalAccount: '',
  amount: 0,
  debit: 0,
  credit: 0,
  currency,
  notes: '',
  referenceNumber: '',
  costCenterId: costCenterId || undefined,
  costCenterName: costCenterName || undefined,
});

export const VoucherScreen: React.FC<VoucherScreenProps> = ({
  isModal = false,
  initialType = 'payment',
  onClose,
  onSuccess,
}) => {
  const {
    vouchers,
    journalEntries,
    accounts,
    cashDrawers,
    currencies,
    addVoucher,
    updateVoucher,
    deleteVoucher,
    postOrApproveVoucher,
    addJournalEntry,
    updateJournalEntry,
    deleteJournalEntry,
    postOrApproveJournalEntry,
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
    isDesktopViewportMode,
    setViewportMode,
    triggerWideScreenFit,
  } = useApp();

  const [editingJournal, setEditingJournal] = useState<JournalEntry | null>(null);

  const isEditing = Boolean(editingVoucher || editingJournal);
  const isLockedRecord = Boolean(
    (editingVoucher && (editingVoucher.isLocked || editingVoucher.postingStatus === 'approved')) ||
      (editingJournal &&
        (editingJournal.isLocked ||
          editingJournal.postingStatus === 'approved' ||
          editingJournal.isAutoPosted))
  );

  const resolveBranchDefaultBoxName = (branchOverrideId?: string): string => {
    const defId = getBranchDefaultDrawerId(branchOverrideId);
    return (
      cashDrawers.find((d) => d.id === defId)?.name ||
      cashDrawers[0]?.name ||
      'الصندوق الرئيسي'
    );
  };

  // Document type ('payment' | 'receipt' | 'journal')
  const [docType, setDocType] = useState<OnyxVoucherDocumentType>(() =>
    editingVoucher ? editingVoucher.type : initialType
  );
  const isJournalMode = docType === 'journal';
  const isReceipt = docType === 'receipt';

  // In-screen layout mode: full Onyx multi-column grid vs compact mobile stacked cards
  const [layoutView, setLayoutView] = useState<'onyx' | 'compact'>(() => {
    if (isDesktopViewportMode) return 'onyx';
    if (typeof window !== 'undefined' && window.innerWidth < 768) return 'compact';
    return 'onyx';
  });

  useEffect(() => {
    if (isModal) return;
    triggerWideScreenFit('vouchers');
    // Only auto-fit when entering VoucherScreen so toggling back to 'عرض جوال' stays respected
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setLayoutView(isDesktopViewportMode ? 'onyx' : 'compact');
  }, [isDesktopViewportMode]);

  const [activeHeaderTab, setActiveHeaderTab] = useState<OnyxHeaderTab>('main');

  // 1. Header & Options
  const [branchName, setBranchName] = useState<string>(
    () =>
      editingVoucher?.branchName ||
      activeBranch?.name ||
      storeSettings.defaultBranchName ||
      'الفرع 1 - المركز الرئيسي'
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () =>
      editingVoucher?.fiscalYear ||
      storeSettings.activeFiscalYear ||
      new Date().getFullYear().toString()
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
  const countThisType = isJournalMode
    ? journalEntries.length
    : vouchers.filter((v) => v.type === docType).length;
  const autoVoucherNumber = editingJournal
    ? editingJournal.entryNumber
    : editingVoucher
    ? editingVoucher.voucherNumber
    : isJournalMode
    ? `JE-${new Date().getFullYear()}-${String(countThisType + 315).padStart(4, '0')}`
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
  const [headerAttachmentName, setHeaderAttachmentName] = useState<string>('');
  const [headerAttachmentData, setHeaderAttachmentData] = useState<string>('');
  const [importPasteText, setImportPasteText] = useState<string>('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const activeCostCenters = useMemo(
    () => costCenters.filter((c) => c.isActive),
    [costCenters]
  );

  // 3. Entries Grid
  const [entries, setEntries] = useState<VoucherEntryLine[]>(() => {
    if (editingVoucher?.entries && editingVoucher.entries.length > 0) {
      return editingVoucher.entries.map((line) => ({
        ...line,
        debit:
          line.debit ?? (editingVoucher.type === 'payment' ? line.amount : 0),
        credit:
          line.credit ?? (editingVoucher.type === 'receipt' ? line.amount : 0),
      }));
    }
    if (editingVoucher) {
      return [
        {
          id: `ve-edit-${editingVoucher.id}`,
          accountId: '',
          accountCode: '',
          accountName: editingVoucher.partyName,
          analyticalAccount: '',
          amount: editingVoucher.amount,
          debit: editingVoucher.type === 'payment' ? editingVoucher.amount : 0,
          credit: editingVoucher.type === 'receipt' ? editingVoucher.amount : 0,
          currency: (editingVoucher.currencySymbol as 'يمني' | 'دولار' | 'سعودي') || 'يمني',
          notes: editingVoucher.notes || '',
          referenceNumber: editingVoucher.referenceNumber || '',
          costCenterId: editingVoucher.costCenterId,
          costCenterName: editingVoucher.costCenterName,
        },
      ];
    }
    return [createBlankLine('يمني')];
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

  // Account Picker target: either a specific row index or 'party' or 'append'
  const [accountPickerState, setAccountPickerState] = useState<{
    open: boolean;
    targetRowIndex: number | 'party' | 'append';
  }>({ open: false, targetRowIndex: 'append' });

  const resetFormToClean = (typeOverride?: OnyxVoucherDocumentType) => {
    const nextType = typeOverride ?? initialType;
    setEditingVoucher(null);
    setEditingJournal(null);
    setConfirmDeleteOpen(false);
    setBranchName(activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي');
    setFiscalYear(storeSettings.activeFiscalYear || new Date().getFullYear().toString());
    setDocType(nextType);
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
    setHeaderAttachmentName('');
    setHeaderAttachmentData('');
    setEntries(
      nextType === 'journal'
        ? [createBlankLine('يمني'), createBlankLine('يمني')]
        : [createBlankLine('يمني')]
    );
    setValidationError(null);
  };

  useEffect(() => {
    if (isEditing) return;
    setBranchName(activeBranch.name);
    setSelectedBox(resolveBranchDefaultBoxName(activeBranch.id));
  }, [activeBranch.id, activeBranch.name, isEditing]);

  useEffect(() => {
    if (editingVoucher) {
      setEditingJournal(null);
      setConfirmDeleteOpen(false);
      setBranchName(
        editingVoucher.branchName ||
          activeBranch?.name ||
          storeSettings.defaultBranchName ||
          'الفرع 1 - المركز الرئيسي'
      );
      setFiscalYear(
        editingVoucher.fiscalYear ||
          storeSettings.activeFiscalYear ||
          new Date().getFullYear().toString()
      );
      setDocType(editingVoucher.type);
      setSelectedBox(editingVoucher.sourceAccount || resolveBranchDefaultBoxName());
      const code = editingVoucher.currencyCode;
      const sym: 'يمني' | 'دولار' | 'سعودي' =
        code === 'USD' || editingVoucher.currencySymbol === 'دولار'
          ? 'دولار'
          : code === 'SAR' || editingVoucher.currencySymbol === 'سعودي'
          ? 'سعودي'
          : 'يمني';
      setSelectedCurrency(sym);
      setExchangeRate(
        editingVoucher.exchangeRate || (sym === 'يمني' ? 1 : getCurrencyRateInYER(code || 'YER'))
      );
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
        setEntries(
          editingVoucher.entries.map((l) => ({
            ...l,
            debit: l.debit ?? (editingVoucher.type === 'payment' ? l.amount : 0),
            credit: l.credit ?? (editingVoucher.type === 'receipt' ? l.amount : 0),
          }))
        );
      } else {
        setEntries([
          {
            id: `ve-edit-${editingVoucher.id}`,
            accountId: '',
            accountCode: '',
            accountName: editingVoucher.partyName,
            analyticalAccount: '',
            amount: editingVoucher.amount,
            debit: editingVoucher.type === 'payment' ? editingVoucher.amount : 0,
            credit: editingVoucher.type === 'receipt' ? editingVoucher.amount : 0,
            currency: sym,
            notes: editingVoucher.notes || '',
            referenceNumber: editingVoucher.referenceNumber || '',
            costCenterId: editingVoucher.costCenterId,
            costCenterName: editingVoucher.costCenterName,
          },
        ]);
      }
    }
  }, [editingVoucher, cashDrawers, getCurrencyRateInYER]);

  const loadJournalIntoForm = (entry: JournalEntry) => {
    const code = (entry.currencyCode as CurrencyCode) || 'YER';
    const rate =
      code === 'YER'
        ? 1
        : Math.max(0.01, Number(entry.exchangeRate) || getCurrencyRateInYER(code));
    const sym: 'يمني' | 'دولار' | 'سعودي' =
      code === 'USD' ? 'دولار' : code === 'SAR' ? 'سعودي' : 'يمني';

    setEditingVoucher(null);
    setEditingJournal(entry);
    setDocType('journal');
    setConfirmDeleteOpen(false);
    setBranchName(
      entry.branchName || activeBranch?.name || storeSettings.defaultBranchName || 'الفرع 1 - المركز الرئيسي'
    );
    setFiscalYear(
      entry.fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString()
    );
    setVoucherDate(entry.date);
    setSelectedCurrency(sym);
    setExchangeRate(rate);
    setReferenceNumber(entry.referenceNumber || '');
    setDescription(entry.description || '');
    setPostingStatus(entry.postingStatus || 'posted');
    setCostCenterId(entry.costCenterId || '');
    setEntries(
      entry.lines.map((l, idx) => {
        const debitVal = code === 'YER' ? l.debit : Math.round((l.debit / rate) * 100) / 100;
        const creditVal = code === 'YER' ? l.credit : Math.round((l.credit / rate) * 100) / 100;
        return {
          id: `je-line-${entry.id}-${idx}`,
          accountId: l.accountId,
          accountCode: '',
          accountName: l.accountName,
          analyticalAccount: '',
          amount: Math.max(debitVal, creditVal),
          debit: debitVal,
          credit: creditVal,
          currency: sym,
          notes: l.description || '',
          referenceNumber: entry.referenceNumber || '',
          costCenterId: l.costCenterId,
          costCenterName: l.costCenterName,
        };
      })
    );
    setValidationError(null);
  };

  // Totals & Balance computations
  const validReceiptPaymentEntries = useMemo(
    () => entries.filter((e) => e.accountName.trim() !== '' && e.amount > 0),
    [entries]
  );

  const totalAmount = useMemo(
    () => Math.round(entries.reduce((acc, cur) => acc + (Number(cur.amount) || 0), 0) * 100) / 100,
    [entries]
  );

  const totalDebit = useMemo(() => {
    if (isJournalMode) {
      return Math.round(entries.reduce((acc, l) => acc + (Number(l.debit) || 0), 0) * 100) / 100;
    }
    return totalAmount;
  }, [entries, isJournalMode, totalAmount]);

  const totalCredit = useMemo(() => {
    if (isJournalMode) {
      return Math.round(entries.reduce((acc, l) => acc + (Number(l.credit) || 0), 0) * 100) / 100;
    }
    return totalAmount;
  }, [entries, isJournalMode, totalAmount]);

  const balanceDiff = useMemo(
    () => Math.round(Math.abs(totalDebit - totalCredit) * 100) / 100,
    [totalDebit, totalCredit]
  );

  const isBalanced = isJournalMode
    ? balanceDiff < 0.01 && totalDebit > 0
    : totalAmount > 0 && validReceiptPaymentEntries.length > 0;

  const activeCurrencyCode: CurrencyCode =
    selectedCurrency === 'يمني' ? 'YER' : selectedCurrency === 'دولار' ? 'USD' : 'SAR';
  const effectiveRate =
    selectedCurrency === 'يمني' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);
  const totalAmountYER = Math.round((isJournalMode ? totalDebit : totalAmount) * effectiveRate);
  const pettyLimitYER = Math.max(0, Number(storeSettings.pettyCashDailyLimit) || 0);
  const todayPettySpendYER = vouchers
    .filter(
      (v) =>
        v.type === 'payment' &&
        v.date === voucherDate &&
        v.isPettyCash &&
        v.id !== editingVoucher?.id
    )
    .reduce(
      (sum, v) =>
        sum + convertToBaseYER(v.amount, (v.currencyCode as CurrencyCode) || 'YER', v.exchangeRate),
      0
    );
  const projectedPettySpendYER =
    todayPettySpendYER + (docType === 'payment' && isPettyCash ? totalAmountYER : 0);
  const exceedsPettyLimit =
    docType === 'payment' && isPettyCash && pettyLimitYER > 0 && projectedPettySpendYER > pettyLimitYER;

  const drawerOptions = useMemo(() => {
    const map = new Map<
      string,
      { name: string; balance: number; currencyCode: CurrencyCode; currencySymbol: string }
    >();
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
          map.set(a.name, {
            name: a.name,
            balance: a.balance,
            currencyCode: 'YER',
            currencySymbol: 'ر.ي',
          });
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
    setEntries((prev) => prev.map((line) => ({ ...line, currency: val })));
  };

  const handleDrawerChange = (boxName: string) => {
    setSelectedBox(boxName);
    const picked = drawerOptions.find((d) => d.name === boxName);
    if (picked) {
      const nextArabicCurr: 'يمني' | 'دولار' | 'سعودي' =
        picked.currencyCode === 'SAR' ? 'سعودي' : picked.currencyCode === 'USD' ? 'دولار' : 'يمني';
      setSelectedCurrency(nextArabicCurr);
      setExchangeRate(
        picked.currencyCode === 'YER' ? 1 : getCurrencyRateInYER(picked.currencyCode)
      );
      setEntries((prev) => prev.map((line) => ({ ...line, currency: nextArabicCurr })));
    }
  };

  // Row Grid Helpers
  const handleAddInlineRow = () => {
    if (isLockedRecord) return;
    setValidationError(null);
    const resolvedCC = costCenters.find((c) => c.id === costCenterId);
    setEntries((prev) => [
      ...prev,
      createBlankLine(
        selectedCurrency,
        resolvedCC?.id,
        resolvedCC ? `${resolvedCC.code} — ${resolvedCC.name}` : undefined
      ),
    ]);
  };

  const handleAddEntryFromModal = (newEntry: VoucherEntryLine) => {
    setValidationError(null);
    const enriched: VoucherEntryLine = {
      ...newEntry,
      debit: docType === 'payment' || isJournalMode ? newEntry.amount : 0,
      credit: docType === 'receipt' ? newEntry.amount : 0,
    };
    setEntries((prev) => {
      const hasOnlyEmptyPlaceholder =
        prev.length === 1 && !prev[0].accountName.trim() && prev[0].amount === 0;
      return hasOnlyEmptyPlaceholder ? [enriched] : [...prev, enriched];
    });
    if (!partyName && !isJournalMode) {
      setPartyName(newEntry.accountName);
    }
  };

  const handleRemoveEntry = (id: string) => {
    if (isLockedRecord) return;
    setValidationError(null);
    setEntries((prev) => {
      const next = prev.filter((e) => e.id !== id);
      if (next.length === 0) return [createBlankLine(selectedCurrency)];
      return next;
    });
  };

  const updateRowField = (
    idx: number,
    patch: Partial<VoucherEntryLine>
  ) => {
    setEntries((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        return { ...row, ...patch };
      })
    );
  };

  const handleRowAmountChange = (
    idx: number,
    field: 'amount' | 'debit' | 'credit',
    rawVal: string
  ) => {
    const val = Math.max(0, parseFloat(rawVal) || 0);
    setEntries((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        if (isJournalMode) {
          if (field === 'debit') {
            return { ...row, debit: val, credit: val > 0 ? 0 : row.credit || 0, amount: val || row.credit || 0 };
          }
          if (field === 'credit') {
            return { ...row, credit: val, debit: val > 0 ? 0 : row.debit || 0, amount: val || row.debit || 0 };
          }
        }
        // Receipt / Payment mode: single amount synced with directional side
        return {
          ...row,
          amount: val,
          debit: docType === 'payment' ? val : 0,
          credit: docType === 'receipt' ? val : 0,
        };
      })
    );
  };

  const handleRowCostCenterChange = (idx: number, ccId: string) => {
    const cc = costCenters.find((c) => c.id === ccId);
    updateRowField(idx, {
      costCenterId: cc?.id || undefined,
      costCenterName: cc ? `${cc.code} — ${cc.name}` : undefined,
    });
  };

  const handlePickAccountFromModal = (opt: OnyxAccountOption) => {
    const target = accountPickerState.targetRowIndex;
    if (target === 'party') {
      setPartyName(opt.name);
      if (!isJournalMode && entries.length === 1 && !entries[0].accountName.trim()) {
        updateRowField(0, {
          accountId: opt.id,
          accountCode: opt.code,
          accountName: opt.name,
          analyticalAccount: opt.analyticalGroup,
        });
      }
      return;
    }

    if (target === 'append') {
      setEntries((prev) => {
        const emptyIdx = prev.findIndex((r) => !r.accountName.trim());
        if (emptyIdx >= 0) {
          return prev.map((r, i) =>
            i === emptyIdx
              ? {
                  ...r,
                  accountId: opt.id,
                  accountCode: opt.code,
                  accountName: opt.name,
                  analyticalAccount: opt.analyticalGroup,
                }
              : r
          );
        }
        return [
          ...prev,
          {
            ...createBlankLine(selectedCurrency),
            accountId: opt.id,
            accountCode: opt.code,
            accountName: opt.name,
            analyticalAccount: opt.analyticalGroup,
          },
        ];
      });
      if (!partyName && !isJournalMode) {
        setPartyName(opt.name);
      }
      return;
    }

    updateRowField(target, {
      accountId: opt.id,
      accountCode: opt.code,
      accountName: opt.name,
      analyticalAccount: opt.analyticalGroup,
    });
    if (target === 0 && !partyName && !isJournalMode) {
      setPartyName(opt.name);
    }
  };

  const balanceLastJournalLine = () => {
    if (!isJournalMode || entries.length < 2) return;
    const diff = totalDebit - totalCredit;
    if (Math.abs(diff) < 0.01) return;
    const lastIdx = entries.length - 1;
    setEntries((prev) =>
      prev.map((row, i) => {
        if (i !== lastIdx) return row;
        if (diff > 0) {
          const nextCredit = Math.round(((row.credit || 0) + diff) * 100) / 100;
          return { ...row, credit: nextCredit, debit: 0, amount: nextCredit };
        }
        const nextDebit = Math.round(((row.debit || 0) + Math.abs(diff)) * 100) / 100;
        return { ...row, debit: nextDebit, credit: 0, amount: nextDebit };
      })
    );
  };

  // Switch document type handler cleanly
  const handleSwitchDocType = (nextType: OnyxVoucherDocumentType) => {
    if (isEditing && editingVoucher && nextType === 'journal') {
      setActionNotice('أنت تعدل سند قبض/صرف محفوظاً؛ اضغط "جديد" أولاً لإنشاء قيد يومية.');
      setTimeout(() => setActionNotice(null), 2800);
      return;
    }
    if (isEditing && editingJournal && nextType !== 'journal') {
      setActionNotice('أنت تعدل قيد يومية محفوظاً؛ اضغط "جديد" أولاً لإنشاء سند قبض/صرف.');
      setTimeout(() => setActionNotice(null), 2800);
      return;
    }
    setDocType(nextType);
    setValidationError(null);
    if (nextType === 'journal' && entries.length < 2) {
      setEntries((prev) => [...prev, createBlankLine(selectedCurrency)]);
    }
  };

  // Header Attachment Upload (Image or PDF)
  const handleHeaderAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setValidationError(null);
    if (file.type.startsWith('image/')) {
      const res = await compressImageFile(file, {
        maxSide: 800,
        quality: 0.78,
        maxFileSizeMB: 8,
        maxOutputKB: 80,
      });
      if (!res.ok || !res.dataUrl) {
        setValidationError(res.errorMessage || formatPermissionOrFileError(null, 'media'));
        return;
      }
      setHeaderAttachmentName(file.name);
      setHeaderAttachmentData(res.dataUrl);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setValidationError('حجم المرفق يتجاوز 5 ميجابايت — يرجى اختيار ملف أصغر.');
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setValidationError(formatPermissionOrFileError(reader.error, 'files'));
    reader.onloadend = () => {
      if (reader.result) {
        setHeaderAttachmentName(file.name);
        setHeaderAttachmentData(String(reader.result));
      }
    };
    try {
      reader.readAsDataURL(file);
    } catch (err) {
      setValidationError(formatPermissionOrFileError(err, 'files'));
    }
  };

  // Parse CSV/Text rows for Import tab
  const parseAndImportLines = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setImportFeedback('يرجى اختيار ملف أو لصق صفوف البيانات أولاً.');
      return;
    }
    const rows = trimmed
      .split(/\r?\n/)
      .map((r) => r.trim())
      .filter(Boolean);
    const parsed: VoucherEntryLine[] = [];

    rows.forEach((lineStr, idx) => {
      const cols = lineStr.split(/[,\t;]/).map((c) => c.trim().replace(/^"|"$/g, ''));
      // Skip header line if detected
      if (
        idx === 0 &&
        (cols[0]?.includes('الحساب') || cols[0]?.toLowerCase() === 'code' || cols[1]?.includes('الحساب'))
      ) {
        return;
      }
      if (cols.length < 2) return;

      // Support format: code, accountName, debit/amount, credit, notes, ref
      // OR simple format: accountName, amount, notes
      const firstIsNumericCode = /^\d{2,}$/.test(cols[0]) && cols.length >= 3 && isNaN(Number(cols[1]));
      const accountCode = firstIsNumericCode ? cols[0] : '';
      const accountNameCol = firstIsNumericCode ? cols[1] : cols[0];
      const num1 = Math.max(0, parseFloat(firstIsNumericCode ? cols[2] : cols[1]) || 0);
      const num2Raw = firstIsNumericCode ? cols[3] : cols[2];
      const hasCreditCol = firstIsNumericCode ? cols.length >= 4 && !isNaN(Number(num2Raw)) : false;
      const num2 = hasCreditCol ? Math.max(0, parseFloat(num2Raw) || 0) : 0;
      const noteCol = firstIsNumericCode ? (hasCreditCol ? cols[4] : cols[3]) : cols[2];
      const refCol = firstIsNumericCode ? (hasCreditCol ? cols[5] : cols[4]) : cols[3];

      if (!accountNameCol) return;
      const matchedAcc = accounts.find(
        (a) => a.name.toLowerCase() === accountNameCol.toLowerCase()
      );
      const lineAmount = isJournalMode ? Math.max(num1, num2) : num1 || num2;

      parsed.push({
        id: `ve-imp-${Date.now()}-${idx}`,
        accountId: matchedAcc?.id || '',
        accountCode,
        accountName: accountNameCol,
        analyticalAccount: matchedAcc ? (matchedAcc.type === 'customer' ? 'عميل' : matchedAcc.type === 'supplier' ? 'مورد' : 'حساب') : '',
        amount: lineAmount,
        debit: isJournalMode ? num1 : docType === 'payment' ? lineAmount : 0,
        credit: isJournalMode ? num2 : docType === 'receipt' ? lineAmount : 0,
        currency: selectedCurrency,
        notes: noteCol || '',
        referenceNumber: refCol || '',
      });
    });

    if (parsed.length === 0) {
      setImportFeedback('لم يتم التعرف على صفوف صالحة. تأكد من الصيغة: رقم الحساب, اسم الحساب, المبلغ, البيان.');
      return;
    }

    setEntries((prev) => {
      const cleanPrev = prev.filter((r) => r.accountName.trim() !== '' || r.amount > 0);
      return [...cleanPrev, ...parsed];
    });
    setImportFeedback(`تم استيراد ${parsed.length} أسطر بنجاح إلى جدول السند.`);
    setActiveHeaderTab('main');
  };

  const handleImportCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const res = await readTextFileSafely(file, {
      allowedExtensions: ['.csv', '.tsv', '.txt'],
      maxSizeMB: 5,
    });
    if (!res.ok || !res.text) {
      setImportFeedback(res.errorMessage || formatPermissionOrFileError(null, 'files'));
      return;
    }
    setImportPasteText(res.text);
    parseAndImportLines(res.text);
  };

  const handleDownloadCsvTemplate = () => {
    const csvContent =
      '\uFEFFرقم الحساب,اسم الحساب,مدين أو المبلغ,دائن,البيان,رقم المرجع\n' +
      '51001,حـ/ المصروفات العمومية والإدارية,25000,0,قرطاسية ومطبوعات,REF-101\n' +
      '10101,الصندوق الرئيسي,0,25000,سداد نقدي,REF-101\n';
    const res = triggerSafeFileDownload(csvContent, 'tajer-voucher-template.csv', 'text/csv;charset=utf-8;');
    if (!res.ok) {
      setImportFeedback(res.errorMessage || 'تعذر تنزيل النموذج.');
    }
  };

  const buildDraftVoucher = (statusOverride?: PostingStatus): Voucher => {
    const effectiveLines = entries.filter((e) => e.accountName.trim() !== '' && e.amount > 0);
    const effectivePartyName =
      partyName.trim() ||
      effectiveLines.map((e) => e.accountName).join(' و ') ||
      'حركة نقدية';
    const nextStatus = statusOverride ?? postingStatus;
    const resolvedCC = costCenters.find((c) => c.id === costCenterId);
    const resolvedCCName = resolvedCC ? `${resolvedCC.code} — ${resolvedCC.name}` : undefined;
    const resolvedBranchObj =
      branches.find((b) => b.name === branchName.trim()) || activeBranch;
    const voucherKind: VoucherType = docType === 'receipt' ? 'receipt' : 'payment';
    return {
      id: editingVoucher?.id || `draft-${Date.now()}`,
      voucherNumber: autoVoucherNumber,
      type: voucherKind,
      partyName: effectivePartyName,
      amount: totalAmount,
      date: voucherDate,
      sourceAccount: selectedBox,
      currencyCode: activeCurrencyCode,
      currencySymbol: selectedCurrency,
      exchangeRate: effectiveRate,
      notes: description.trim() || (voucherKind === 'receipt' ? 'سند قبض نقدي' : 'سند صرف نقدي'),
      category: isPettyCash
        ? 'نثرية وعهدة يومية'
        : voucherKind === 'receipt'
        ? 'تحصيل مبيعات'
        : 'سداد ومصاريف',
      entries: effectiveLines.map((e, idx) =>
        idx === 0 && headerAttachmentName && !e.attachmentName
          ? { ...e, attachmentName: headerAttachmentName, attachmentData: headerAttachmentData }
          : e
      ),
      voucherPaymentMethod,
      isPettyCash: voucherKind === 'payment' ? isPettyCash : false,
      expenseCategory: voucherKind === 'payment' ? expenseCategory : undefined,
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
    const validLines = entries.filter((e) => e.accountName.trim() !== '' && (e.amount > 0 || (e.debit || 0) > 0 || (e.credit || 0) > 0));
    if (validLines.length === 0 || (isJournalMode ? totalDebit <= 0 : totalAmount <= 0)) {
      setValidationError('الرجاء إدراج سطر حساب واحد بمبلغ أكبر من الصفر لمعاينة السند');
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

    const targetStatus = statusOverride ?? postingStatus;

    // 1. Journal Voucher Save Path (Balanced Debit/Credit)
    if (isJournalMode) {
      const validLines = entries.filter(
        (l) => l.accountName.trim() !== '' && ((Number(l.debit) || 0) > 0 || (Number(l.credit) || 0) > 0)
      );
      if (validLines.length < 2) {
        setValidationError('قيد اليومية يتطلب سطرين محاسبيين على الأقل (مدين ودائن).');
        return;
      }
      if (!isBalanced) {
        setValidationError(
          `القيد غير متوازن! إجمالي المدين (${totalDebit}) لا يساوي إجمالي الدائن (${totalCredit}).`
        );
        return;
      }
      setValidationError(null);

      const resolvedCC = costCenters.find((c) => c.id === costCenterId);
      const resolvedCCName = resolvedCC ? `${resolvedCC.code} — ${resolvedCC.name}` : undefined;
      const resolvedBranchObj =
        branches.find((b) => b.name === branchName.trim()) || activeBranch;

      const linesInBaseYER: JournalEntryLine[] = validLines.map((l) => ({
        accountId: l.accountId || `acc-${l.accountCode || l.accountName}`,
        accountName: l.accountName.trim(),
        debit:
          activeCurrencyCode === 'YER'
            ? Math.round((Number(l.debit) || 0) * 100) / 100
            : Math.round((Number(l.debit) || 0) * effectiveRate * 100) / 100,
        credit:
          activeCurrencyCode === 'YER'
            ? Math.round((Number(l.credit) || 0) * 100) / 100
            : Math.round((Number(l.credit) || 0) * effectiveRate * 100) / 100,
        description: l.notes?.trim() || description.trim() || 'قيد يومية أونكس',
        costCenterId: l.costCenterId || resolvedCC?.id || undefined,
        costCenterName: l.costCenterName || resolvedCCName,
      }));

      const baseDebit =
        Math.round(linesInBaseYER.reduce((s, l) => s + l.debit, 0) * 100) / 100;
      const baseCredit =
        Math.round(linesInBaseYER.reduce((s, l) => s + l.credit, 0) * 100) / 100;

      if (editingJournal) {
        const ok = updateJournalEntry({
          ...editingJournal,
          date: voucherDate,
          description: description.trim() || 'قيد يومية أونكس',
          lines: linesInBaseYER,
          totalDebit: baseDebit,
          totalCredit: baseCredit,
          currencyCode: activeCurrencyCode,
          exchangeRate: effectiveRate,
          referenceNumber: referenceNumber.trim() || undefined,
          postingStatus: targetStatus,
          voucherType: 'daily',
          costCenterId: resolvedCC?.id || undefined,
          costCenterName: resolvedCCName,
          branchId: resolvedBranchObj?.id || editingJournal.branchId,
          branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
          fiscalYear: fiscalYear.trim() || undefined,
        });
        if (!ok) {
          setValidationError('تعذر تحديث القيد (قد يكون مقفلاً أو معتمداً).');
          return;
        }
        setActionNotice(`تم تحديث قيد اليومية (${editingJournal.entryNumber}) بنجاح.`);
      } else {
        const created = addJournalEntry({
          date: voucherDate,
          description: description.trim() || 'قيد يومية أونكس',
          lines: linesInBaseYER,
          totalDebit: baseDebit,
          totalCredit: baseCredit,
          isAutoPosted: false,
          voucherType: 'daily',
          currencyCode: activeCurrencyCode,
          exchangeRate: effectiveRate,
          referenceNumber: referenceNumber.trim() || undefined,
          postingStatus: targetStatus,
          costCenterId: resolvedCC?.id || undefined,
          costCenterName: resolvedCCName,
          branchId: resolvedBranchObj?.id,
          branchName: branchName.trim() || resolvedBranchObj?.name || undefined,
          fiscalYear: fiscalYear.trim() || undefined,
        });
        setActionNotice(`تم حفظ قيد اليومية (${created.entryNumber}) وترحيله بنجاح.`);
      }

      if (openPrintImmediately) {
        setIsDraftPreviewOnly(false);
        setCreatedVoucherForPrint(buildDraftVoucher(targetStatus));
        return;
      }
      resetFormToClean('journal');
      setTimeout(() => setActionNotice(null), 3500);
      return;
    }

    // 2. Receipt / Payment Voucher Save Path
    const cleanEntries = entries.filter((e) => e.accountName.trim() !== '' && e.amount > 0);
    if (cleanEntries.length === 0) {
      setValidationError('الرجاء إدراج حساب ومبلغ أكبر من الصفر في سطر واحد على الأقل.');
      return;
    }
    if (totalAmount <= 0) {
      setValidationError('الرجاء التأكد من أن مجموع السند أكبر من الصفر');
      return;
    }
    setValidationError(null);

    const draft = buildDraftVoucher(targetStatus);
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
  const savedJournals = useMemo(() => [...journalEntries], [journalEntries]);
  const currentRecordIndex = isJournalMode
    ? editingJournal
      ? savedJournals.findIndex((j) => j.id === editingJournal.id)
      : -1
    : editingVoucher
    ? savedVouchers.findIndex((v) => v.id === editingVoucher.id)
    : -1;
  const navTotalCount = isJournalMode ? savedJournals.length : savedVouchers.length;

  const activeUserName =
    securitySettings?.activeUserName || firebaseUser?.displayName || 'مستخدم محلي';

  const navigateToRecord = (targetIdx: number) => {
    if (isJournalMode) {
      if (savedJournals.length === 0) return;
      const clamped = Math.max(0, Math.min(savedJournals.length - 1, targetIdx));
      const target = savedJournals[clamped];
      if (target) {
        loadJournalIntoForm(target);
        setActionNotice(`تم تحميل قيد اليومية (${target.entryNumber}).`);
        setTimeout(() => setActionNotice(null), 2600);
      }
      return;
    }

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

  const handleDeleteLoadedRecord = () => {
    if (isJournalMode && editingJournal) {
      const no = editingJournal.entryNumber;
      const ok = deleteJournalEntry(editingJournal.id);
      if (ok) {
        resetFormToClean('journal');
        setActionNotice(`تم حذف قيد اليومية (${no}) وعكس أثره بنجاح.`);
        setTimeout(() => setActionNotice(null), 3500);
      } else {
        setValidationError('لا يمكن حذف قيد تلقائي أو معتمد نهائياً.');
      }
      return;
    }
    if (!editingVoucher) return;
    const deletedNo = editingVoucher.voucherNumber;
    const ok = deleteVoucher(editingVoucher.id);
    if (ok) {
      resetFormToClean(docType);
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

  const filteredSearchJournals = useMemo(() => {
    const q = voucherSearchQuery.trim().toLowerCase();
    const list = [...journalEntries];
    if (!q) return list.slice(0, 30);
    return list
      .filter(
        (j) =>
          j.entryNumber.toLowerCase().includes(q) ||
          j.description.toLowerCase().includes(q) ||
          (j.referenceNumber && j.referenceNumber.toLowerCase().includes(q)) ||
          j.lines.some((l) => l.accountName.toLowerCase().includes(q))
      )
      .slice(0, 30);
  }, [journalEntries, voucherSearchQuery]);

  const headerTitle = isJournalMode
    ? 'سند قيد يومية — نظام الأونكس'
    : isReceipt
    ? 'سند قبض نقدي / بنكي — نظام الأونكس'
    : 'سند صرف نقدي / بنكي — نظام الأونكس';

  return (
    <div
      className={`space-y-2.5 mx-auto pb-10 ${
        isDesktopViewportMode || layoutView === 'onyx' ? 'max-w-[1320px]' : 'max-w-6xl'
      } ${isModal ? 'p-2' : ''}`}
    >
      {/* ===================================================================== */}
      {/* 1. شريط النافذة العلوي + شريط الأدوات (Onyx Top Command Toolbar)        */}
      {/* ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm overflow-hidden">
        {/* Onyx Window Title Bar */}
        <div
          className={`text-white px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs bg-gradient-to-l ${
            isJournalMode
              ? 'from-slate-900 via-slate-800 to-indigo-950'
              : isReceipt
              ? 'from-slate-900 via-slate-800 to-emerald-950'
              : 'from-slate-900 via-slate-800 to-rose-950'
          }`}
        >
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <div
              className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 ${
                isJournalMode
                  ? 'bg-indigo-500 text-white'
                  : isReceipt
                  ? 'bg-emerald-500 text-white'
                  : 'bg-rose-500 text-white'
              }`}
            >
              {isJournalMode ? (
                <Scale className="w-3.5 h-3.5" />
              ) : isReceipt ? (
                <ArrowDownLeft className="w-3.5 h-3.5" />
              ) : (
                <ArrowUpRight className="w-3.5 h-3.5" />
              )}
            </div>
            <h1 className="font-black text-xs sm:text-sm truncate">{headerTitle}</h1>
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

          <div className="flex items-center gap-2 text-[10px] sm:text-[11px] text-slate-200">
            <button
              type="button"
              onClick={() => {
                if (layoutView === 'onyx') {
                  setViewportMode('mobile');
                  setLayoutView('compact');
                } else {
                  triggerWideScreenFit('vouchers');
                  setLayoutView('onyx');
                }
              }}
              title="التبديل بين عرض الأونكس العريض (ملاءمة تلقائية) والعرض المبسّط للجوال"
              className="min-h-[28px] px-2 rounded bg-white/15 hover:bg-white/25 text-white font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              {layoutView === 'onyx' ? (
                <>
                  <Smartphone className="w-3 h-3 shrink-0" />
                  <span>العرض المبسّط للجوال</span>
                </>
              ) : (
                <>
                  <Monitor className="w-3 h-3 shrink-0" />
                  <span>عرض الأونكس الكامل</span>
                </>
              )}
            </button>
            <span className="hidden md:inline">
              المستخدم: <strong className="text-white">{activeUserName}</strong>
            </span>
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

        {/* Classic Onyx Operations Toolbar + Document Type Switch + Navigation */}
        <div className="bg-slate-100 dark:bg-slate-800/90 border-b border-slate-300 dark:border-slate-700 px-2.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1">
            <button
              type="button"
              onClick={() => resetFormToClean(docType)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Plus className="w-3.5 h-3.5 text-teal-600" />
              <span>جديد</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSave(false, 'draft')}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="حفظ كمسودة غير مرحلة"
            >
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              <span>مسودة</span>
            </button>

            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => handleSave(false, 'posted')}
              className={`min-h-[36px] px-3 py-1 rounded border text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-2xs disabled:opacity-45 disabled:cursor-not-allowed ${
                isJournalMode
                  ? 'border-indigo-700 bg-indigo-600 hover:bg-indigo-700'
                  : isReceipt
                  ? 'border-emerald-700 bg-emerald-600 hover:bg-emerald-700'
                  : 'border-rose-700 bg-rose-600 hover:bg-rose-700'
              }`}
            >
              <Save className="w-3.5 h-3.5" />
              <span>حفظ</span>
            </button>

            <button
              type="button"
              disabled={postingStatus === 'approved' || Boolean(editingJournal?.isAutoPosted)}
              onClick={() => {
                if (isJournalMode && editingJournal) {
                  const res = postOrApproveJournalEntry(editingJournal.id, 'approved');
                  setActionNotice(res.message);
                  if (res.ok) setPostingStatus('approved');
                  setTimeout(() => setActionNotice(null), 3200);
                } else if (editingVoucher) {
                  const res = postOrApproveVoucher(editingVoucher.id, 'approved');
                  setActionNotice(res.message);
                  if (res.ok) setPostingStatus('approved');
                  setTimeout(() => setActionNotice(null), 3200);
                } else {
                  handleSave(false, 'approved');
                }
              }}
              className="min-h-[36px] px-2.5 py-1 rounded border border-amber-600 bg-amber-600 hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="اعتماد السند نهائياً وإقفال تعديله"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>اعتماد</span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (!isEditing && navTotalCount > 0) {
                  navigateToRecord(isJournalMode ? 0 : navTotalCount - 1);
                } else if (!isEditing) {
                  setIsVoucherSearchOpen(true);
                }
              }}
              className={`min-h-[36px] px-2.5 py-1 rounded border text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs ${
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
              disabled={!isEditing || isLockedRecord}
              onClick={() => setConfirmDeleteOpen((prev) => !prev)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-rose-50 disabled:opacity-45 disabled:cursor-not-allowed text-rose-700 dark:text-rose-400 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف</span>
            </button>

            <button
              type="button"
              onClick={() => setIsVoucherSearchOpen(true)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Search className="w-3.5 h-3.5 text-amber-600" />
              <span>بحث</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setAccountPickerState({ open: true, targetRowIndex: 'append' })
              }
              className="min-h-[36px] px-2.5 py-1 rounded border border-emerald-600/40 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-[#0E5A44] dark:text-emerald-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="فتح دليل الحسابات وإدراج حساب سريعاً"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>دليل الحسابات</span>
            </button>

            <button
              type="button"
              onClick={() => handleSave(true)}
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
            >
              <Printer className="w-3.5 h-3.5 text-indigo-600" />
              <span>طباعة</span>
            </button>

            <DocumentViewButton
              variant="onyx"
              getPayload={() => ({
                title: isJournalMode
                  ? `قيد يومية (${autoVoucherNumber})`
                  : isReceipt
                  ? 'سند قبض نقدي/بنكي'
                  : 'سند صرف نقدي/بنكي',
                subtitle: isJournalMode
                  ? description || 'قيد محاسبي مزدوج'
                  : `الطرف: ${partyName || entries[0]?.accountName || '-'} · الصندوق/الحساب: ${selectedBox}`,
                storeName: storeSettings.storeName || 'تاجر سوفت',
                storePhone: storeSettings.phone,
                storeAddress: storeSettings.address,
                vatNumber: storeSettings.vatNumber,
                currencyLabel: selectedCurrency,
                dateLabel: voucherDate,
                branchName,
                fiscalYear,
                amountInYER: totalAmountYER,
                summaryRows: isJournalMode
                  ? [
                      { label: 'نوع المستند', value: 'قيد يومية' },
                      { label: 'إجمالي المدين', value: `${totalDebit.toLocaleString('en-US')} ${selectedCurrency}` },
                      { label: 'إجمالي الدائن', value: `${totalCredit.toLocaleString('en-US')} ${selectedCurrency}` },
                      { label: 'الفرق', value: balanceDiff.toLocaleString('en-US') },
                    ]
                  : [
                      { label: 'نوع السند', value: isReceipt ? 'سند قبض' : 'سند صرف' },
                      { label: 'إجمالي السند', value: `${totalAmount.toLocaleString('en-US')} ${selectedCurrency}` },
                      { label: 'رقم المرجع', value: referenceNumber || '-' },
                    ],
                tableHeaders: isJournalMode
                  ? ['رقم الحساب', 'اسم الحساب', 'مدين', 'دائن', 'البيان']
                  : ['رقم الحساب', 'الحساب / الجهة', 'المبلغ', 'البيان', 'المرجع'],
                tableRows: entries
                  .filter((e) => e.accountName.trim() !== '')
                  .map((e) =>
                    isJournalMode
                      ? [
                          e.accountCode || '-',
                          e.accountName || '-',
                          (e.debit || 0).toLocaleString('en-US'),
                          (e.credit || 0).toLocaleString('en-US'),
                          e.notes || description || '-',
                        ]
                      : [
                          e.accountCode || '-',
                          e.accountName || '-',
                          `${e.amount.toLocaleString('en-US')} ${e.currency || selectedCurrency}`,
                          e.notes || description || '-',
                          e.referenceNumber || referenceNumber || '-',
                        ]
                  ),
                fileName: `voucher-${autoVoucherNumber}`,
              })}
              onOpenOfficialPreview={handlePreviewDraft}
              officialPreviewLabel="فتح قالب معاينة السند الرسمي"
              title="عرض ومعاينة السند وتصدير/فتح PDF بالعملات الثلاث"
            />

            <button
              type="button"
              onClick={() =>
                openModal('transactionJournal', {
                  sourceRef: editingJournal?.entryNumber || editingVoucher?.voucherNumber || '__LATEST__',
                  title: editingVoucher
                    ? `القيد المحاسبي للسند (${editingVoucher.voucherNumber})`
                    : 'سجل القيود المحاسبية التلقائية',
                  txDate: voucherDate,
                  partyName: editingVoucher?.partyName || partyName,
                  amount: isJournalMode ? totalDebit : totalAmount,
                  currencySymbol: selectedCurrency,
                })
              }
              className="min-h-[36px] px-2.5 py-1 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 hover:bg-teal-50 dark:hover:bg-slate-700 text-teal-800 dark:text-teal-300 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer shadow-2xs"
              title="عرض القيد المحاسبي للسند"
            >
              <FileText className="w-3.5 h-3.5 text-teal-600" />
              <span>القيد</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Switch between Payment / Receipt / Daily Journal */}
            <div className="inline-flex items-center bg-white dark:bg-slate-900 p-0.5 rounded border border-slate-300 dark:border-slate-600">
              <button
                type="button"
                onClick={() => handleSwitchDocType('payment')}
                className={`min-h-[32px] flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  docType === 'payment'
                    ? 'bg-rose-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <ArrowUpRight className="w-3 h-3" />
                <span>سند صرف</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchDocType('receipt')}
                className={`min-h-[32px] flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  docType === 'receipt'
                    ? 'bg-emerald-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <ArrowDownLeft className="w-3 h-3" />
                <span>سند قبض</span>
              </button>
              <button
                type="button"
                onClick={() => handleSwitchDocType('journal')}
                className={`min-h-[32px] flex items-center gap-1 px-2.5 py-1 rounded text-[11px] font-bold cursor-pointer ${
                  docType === 'journal'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Scale className="w-3 h-3" />
                <span>قيد يومية</span>
              </button>
            </div>

            {/* Record Navigation |< < > >| */}
            <div className="inline-flex items-center rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 overflow-hidden">
              <button
                type="button"
                disabled={navTotalCount === 0}
                onClick={() => navigateToRecord(0)}
                aria-label="أول سجل"
                className="min-h-[34px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronsRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={navTotalCount === 0}
                onClick={() =>
                  navigateToRecord(currentRecordIndex <= 0 ? 0 : currentRecordIndex - 1)
                }
                aria-label="السجل السابق"
                className="min-h-[34px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-l border-slate-200 dark:border-slate-700"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[10px] font-mono font-bold text-slate-600 dark:text-slate-300 tabular-nums">
                {currentRecordIndex >= 0
                  ? `${currentRecordIndex + 1}/${navTotalCount}`
                  : `${navTotalCount}`}
              </span>
              <button
                type="button"
                disabled={navTotalCount === 0}
                onClick={() =>
                  navigateToRecord(
                    currentRecordIndex < 0 ? navTotalCount - 1 : currentRecordIndex + 1
                  )
                }
                aria-label="السجل التالي"
                className="min-h-[34px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={navTotalCount === 0}
                onClick={() => navigateToRecord(navTotalCount - 1)}
                aria-label="آخر سجل"
                className="min-h-[34px] w-7 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 cursor-pointer border-r border-slate-200 dark:border-slate-700"
              >
                <ChevronsLeft className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* ===================================================================== */}
        {/* 2. شريط البيانات التعريفية للسند (Document Metadata Strip)            */}
        {/* ===================================================================== */}
        <div className="px-3 py-2 bg-slate-50/90 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <RecordMetadataBar
            editable={!isLockedRecord}
            branchName={branchName}
            fiscalYear={fiscalYear}
            createdBy={
              editingJournal?.createdBy ||
              editingVoucher?.createdBy ||
              securitySettings.activeUserName
            }
            createdAt={editingJournal?.createdAt || editingVoucher?.createdAt}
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

        {/* Inline Delete / Lock / Notice / Errors */}
        {confirmDeleteOpen && isEditing && (
          <div className="px-3 py-2 bg-rose-50 dark:bg-rose-950/60 border-b border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-rose-900 dark:text-rose-200">
              تأكيد حذف ({autoVoucherNumber})؟ سيتم عكس أثره المحاسبي على الصندوق والحسابات المرتبطة.
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDeleteLoadedRecord}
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
              {editingJournal?.isAutoPosted
                ? 'قيد مرحل تلقائياً من فاتورة أو سند (للقراءة فقط).'
                : `مستند معتمد ومقفل نهائياً${
                    editingVoucher?.approvedBy || editingJournal?.approvedBy
                      ? ` (بواسطة ${editingVoucher?.approvedBy || editingJournal?.approvedBy})`
                      : ''
                  }: لا يسمح بالتعديل أو الحذف.`}
            </span>
          </div>
        )}

        {actionNotice && (
          <div className="px-3 py-2 bg-teal-50 dark:bg-teal-950/40 border-b border-teal-200 text-teal-800 dark:text-teal-200 text-xs font-bold">
            {actionNotice}
          </div>
        )}

        {/* ===================================================================== */}
        {/* 3. التبويبات المنظمة للحقول الرأسية (Onyx Header Tabs)                */}
        {/* ===================================================================== */}
        <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50 px-3 pt-2 flex items-center gap-1 overflow-x-auto">
          {[
            { id: 'main' as const, label: 'البيانات الرئيسية', icon: FileText },
            { id: 'extra' as const, label: 'بيانات إضافية', icon: Info },
            { id: 'supervisory' as const, label: 'البيانات الإشرافية', icon: ShieldCheck },
            { id: 'import' as const, label: 'استيراد من ملف', icon: Upload },
          ].map((tab) => {
            const IconComp = tab.icon;
            const active = activeHeaderTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveHeaderTab(tab.id)}
                className={`min-h-[34px] px-3 py-1.5 rounded-t-lg border border-b-0 text-[11px] font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active
                    ? 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-[#0E5A44] dark:text-emerald-300'
                    : 'bg-transparent border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Header Tab Panels */}
        <div className="p-3 space-y-2.5 text-[11px]">
          {activeHeaderTab === 'main' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              {/* الصندوق / البنك (للسندات) */}
              {!isJournalMode && (
                <div className="lg:col-span-2">
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                    الصندوق / الخزينة / البنك *
                  </label>
                  <div className="relative">
                    <Wallet className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                    <select
                      disabled={isLockedRecord}
                      value={selectedBox}
                      onChange={(e) => handleDrawerChange(e.target.value)}
                      className="w-full min-h-[36px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold disabled:opacity-60"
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
              )}

              {/* العملة وسعر الصرف */}
              <div className={isJournalMode ? 'lg:col-span-2' : ''}>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  العملة وسعر الصرف *
                </label>
                <div className="flex items-center gap-1">
                  <div className="relative flex-1">
                    <DollarSign className="w-3.5 h-3.5 text-slate-400 absolute right-1.5 top-2.5 pointer-events-none" />
                    <select
                      disabled={isLockedRecord}
                      value={selectedCurrency}
                      onChange={(e) =>
                        handleCurrencySelectChange(e.target.value as 'يمني' | 'دولار' | 'سعودي')
                      }
                      className="w-full min-h-[36px] pr-6 pl-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-60"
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
                    readOnly={selectedCurrency === 'يمني' || isLockedRecord}
                    value={selectedCurrency === 'يمني' ? 1 : exchangeRate}
                    onChange={(e) => setExchangeRate(Math.max(1, parseFloat(e.target.value) || 1))}
                    className={`w-16 min-h-[36px] text-center px-1 rounded border font-mono font-bold tabular-nums ${
                      selectedCurrency === 'يمني'
                        ? 'border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 text-slate-500'
                        : 'border-amber-400 bg-amber-50/60 text-amber-900 dark:text-amber-200'
                    }`}
                  />
                </div>
              </div>

              {/* رقم السند */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  {isJournalMode ? 'رقم القيد' : 'رقم السند'}
                </label>
                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={autoVoucherNumber}
                    readOnly
                    className="w-full min-h-[36px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono font-bold cursor-not-allowed tabular-nums"
                  />
                </div>
              </div>

              {/* التاريخ */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  التاريخ *
                </label>
                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                  <input
                    type="date"
                    disabled={isLockedRecord || storeSettings.allowEditVoucherDate === false}
                    value={voucherDate}
                    onChange={(e) => setVoucherDate(e.target.value)}
                    title={storeSettings.allowEditVoucherDate === false ? 'تعديل تاريخ العملية مقفل من الإعدادات (خيارات أخرى)' : undefined}
                    className="w-full min-h-[36px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums disabled:opacity-60"
                  />
                </div>
              </div>

              {/* رقم المرجع */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  رقم المرجع / الحوالة / الشيك
                </label>
                <input
                  type="text"
                  disabled={isLockedRecord}
                  value={referenceNumber}
                  onChange={(e) => setReferenceNumber(e.target.value)}
                  placeholder="مثال: REF-9081"
                  className="w-full min-h-[36px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono disabled:opacity-60"
                />
              </div>

              {/* المستلم / الدافع الرئيسي (للسندات) */}
              {!isJournalMode && (
                <div className="sm:col-span-2 lg:col-span-2">
                  <div className="flex items-center justify-between gap-2 mb-0.5">
                    <label className="font-bold text-slate-600 dark:text-slate-400">
                      {isReceipt ? 'استلمنا من السيد / الجهة' : 'يصرف للسيد / الجهة'}
                    </label>
                    <div className="flex items-center gap-1">
                      <select
                        disabled={isLockedRecord}
                        value=""
                        onChange={(e) => {
                          const chosen = partiesList.find((p) => p.id === e.target.value);
                          if (chosen) setPartyName(chosen.name);
                        }}
                        className="text-[10px] font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 rounded px-1.5 py-0.5 cursor-pointer"
                      >
                        <option value="">عميل/مورد...</option>
                        {partiesList.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.type === 'customer' ? 'عميل' : 'مورد'}:{' '}
                            {Math.abs(p.balance).toLocaleString('en-US')} ر.ي)
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={isLockedRecord}
                        onClick={() =>
                          setAccountPickerState({ open: true, targetRowIndex: 'party' })
                        }
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-300 dark:border-emerald-800 text-[#0E5A44] dark:text-emerald-300 cursor-pointer"
                      >
                        دليل
                      </button>
                    </div>
                  </div>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-2.5 pointer-events-none" />
                    <input
                      type="text"
                      disabled={isLockedRecord}
                      value={partyName}
                      onChange={(e) => setPartyName(e.target.value)}
                      placeholder="اسم العميل أو المورد أو الجهة..."
                      className="w-full min-h-[36px] pr-7 pl-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-60"
                    />
                  </div>
                </div>
              )}

              {/* البيان العام */}
              <div className={isJournalMode ? 'sm:col-span-2 lg:col-span-5' : 'sm:col-span-2 lg:col-span-3'}>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  البيان العام (وصف وشرح المستند) *
                </label>
                <input
                  type="text"
                  disabled={isLockedRecord}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="اكتب البيان العام وشرح الحركة المالية..."
                  className="w-full min-h-[36px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold disabled:opacity-60"
                />
              </div>

              {/* المبلغ الإجمالي (للقراءة السريعة في الرأس) */}
              <div>
                <label className="block font-bold text-slate-600 dark:text-slate-400 mb-0.5">
                  إجمالي المبلغ ({selectedCurrency})
                </label>
                <div className="w-full min-h-[36px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 font-mono font-black text-sm flex items-center justify-between tabular-nums text-slate-900 dark:text-white">
                  <span>{(isJournalMode ? totalDebit : totalAmount).toLocaleString('en-US')}</span>
                  <span className="text-[10px] font-sans text-slate-500">{selectedCurrency}</span>
                </div>
              </div>
            </div>
          )}

          {activeHeaderTab === 'extra' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {/* وسيلة التنفيذ */}
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    وسيلة التنفيذ
                  </label>
                  <div className="flex flex-wrap items-center gap-1">
                    {[
                      { id: 'cash' as const, label: 'نقدي', icon: Banknote },
                      { id: 'card' as const, label: 'شبكة', icon: CreditCard },
                      { id: 'bank_transfer' as const, label: 'حوالة', icon: Landmark },
                    ].map((m) => {
                      const IconComp = m.icon;
                      const active = voucherPaymentMethod === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          disabled={isLockedRecord}
                          onClick={() => setVoucherPaymentMethod(m.id)}
                          className={`flex-1 min-h-[34px] flex items-center justify-center gap-1 px-2 rounded text-[11px] font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#0E5A44] text-white border-[#0E5A44]'
                              : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-300 dark:border-slate-700'
                          }`}
                        >
                          <IconComp className="w-3.5 h-3.5 shrink-0" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* مركز التكلفة العام */}
                <div>
                  <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                    مركز التكلفة العام
                  </label>
                  <select
                    disabled={isLockedRecord}
                    value={costCenterId}
                    onChange={(e) => setCostCenterId(e.target.value)}
                    className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold disabled:opacity-60"
                  >
                    <option value="">-- بدون مركز تكلفة --</option>
                    {activeCostCenters.map((cc) => (
                      <option key={cc.id} value={cc.id}>
                        {cc.code} — {cc.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* تصنيف المصروف والنثريات */}
                {docType === 'payment' && (
                  <>
                    <div>
                      <label className="block font-bold text-slate-600 dark:text-slate-400 mb-1">
                        تصنيف المصروف
                      </label>
                      <select
                        disabled={isLockedRecord}
                        value={expenseCategory}
                        onChange={(e) =>
                          setExpenseCategory(
                            e.target.value as NonNullable<Voucher['expenseCategory']>
                          )
                        }
                        className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
                      >
                        <option value="general">مصروفات عامة وسداد</option>
                        <option value="rent">إيجارات المحل والمستودعات</option>
                        <option value="salaries">رواتب وأجور وعمولات</option>
                        <option value="utilities">كهرباء ومياه واتصالات</option>
                        <option value="transport">نقل وشحن ومواصلات</option>
                        <option value="hospitality">ضيافة وقرطاسية</option>
                        <option value="maintenance">صيانة وتجهيزات</option>
                      </select>
                    </div>
                    <div className="flex items-end">
                      <label className="w-full flex items-center gap-2 px-2.5 min-h-[34px] rounded bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-[11px] font-bold text-amber-900 dark:text-amber-200 cursor-pointer">
                        <input
                          type="checkbox"
                          disabled={isLockedRecord}
                          checked={isPettyCash}
                          onChange={(e) => setIsPettyCash(e.target.checked)}
                          className="w-4 h-4 accent-amber-600 rounded"
                        />
                        <Coins className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>نثرية (سقف {pettyLimitYER.toLocaleString('en-US')})</span>
                      </label>
                    </div>
                  </>
                )}
              </div>

              {/* إرفاق صورة مستند أو إيصال */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-emerald-600 text-slate-700 dark:text-slate-200 font-bold cursor-pointer">
                  <Paperclip className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>إرفاق صورة أو ملف الإيصال بالسند</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleHeaderAttachmentUpload}
                    className="hidden"
                  />
                </label>
                {headerAttachmentName && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 font-bold">
                    <span className="truncate max-w-[180px]">{headerAttachmentName}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setHeaderAttachmentName('');
                        setHeaderAttachmentData('');
                      }}
                      className="text-rose-500 hover:text-rose-700 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeHeaderTab === 'supervisory' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">المُدخِل</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {editingJournal?.createdBy || editingVoucher?.createdBy || activeUserName}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">حالة المستند المستهدفة</span>
                <select
                  disabled={isLockedRecord}
                  value={postingStatus}
                  onChange={(e) => setPostingStatus(e.target.value as PostingStatus)}
                  className="mt-0.5 w-full min-h-[30px] px-2 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 font-bold"
                >
                  <option value="draft">مسودة (غير مرحلة)</option>
                  <option value="posted">مرحل للحسابات</option>
                  <option value="approved">معتمد ومقفل نهائياً</option>
                </select>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">المُعتمِد وتاريخ الاعتماد</span>
                <span className="font-bold text-slate-900 dark:text-white font-mono">
                  {editingVoucher?.approvedBy || editingJournal?.approvedBy || 'بانتظار الاعتماد'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <span className="block text-[10px] text-slate-500 dark:text-slate-400">الفرع والسنة المالية</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {branchName} · {fiscalYear}
                </span>
              </div>
            </div>
          )}

          {activeHeaderTab === 'import' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-slate-600 dark:text-slate-300 font-semibold">
                  استورد أسطر السند أو القيد مباشرة من ملف CSV / TXT أو الصقها من Excel (رقم الحساب، اسم الحساب، مدين/المبلغ، دائن، البيان، المرجع):
                </p>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleDownloadCsvTemplate}
                    className="min-h-[32px] px-2.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-indigo-600" />
                    <span>تنزيل نموذج CSV</span>
                  </button>
                  <label className="min-h-[32px] px-2.5 rounded bg-[#0E5A44] hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-1 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>اختيار ملف CSV / TXT</span>
                    <input
                      type="file"
                      accept=".csv,.tsv,.txt,text/csv,text/plain"
                      onChange={handleImportCsvFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <textarea
                  rows={3}
                  value={importPasteText}
                  onChange={(e) => setImportPasteText(e.target.value)}
                  placeholder="مثال: 51001, حـ/ المصروفات العمومية والإدارية, 25000, 0, قرطاسية, REF-101"
                  className="flex-1 p-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() => parseAndImportLines(importPasteText)}
                  className="px-4 py-2 rounded bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer self-end sm:self-stretch whitespace-nowrap"
                >
                  استيراد للجدول
                </button>
              </div>

              {importFeedback && (
                <div className="p-2 rounded bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200 font-bold">
                  {importFeedback}
                </div>
              )}
            </div>
          )}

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
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. جدول تفاصيل الأسطر بنمط الأونكس (Wide Onyx Detail Lines Grid)      */}
      {/* ===================================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-300 dark:border-slate-700 shadow-sm p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-extrabold text-slate-900 dark:text-white flex items-center gap-1.5">
              <span>جدول تفاصيل الأسطر والحسابات ({entries.length})</span>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                — اضغط F9 أو أيقونة الدليل لاختيار الحساب بسرعة
              </span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {isJournalMode && !isBalanced && entries.length >= 2 && !isLockedRecord && (
              <button
                type="button"
                onClick={balanceLastJournalLine}
                className="min-h-[34px] px-2.5 rounded-lg bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-200 text-[11px] font-bold hover:bg-amber-200 cursor-pointer"
              >
                موازنة السطر الأخير تلقائياً
              </button>
            )}
            <button
              type="button"
              disabled={isLockedRecord}
              onClick={() => setIsEntryModalOpen(true)}
              className="min-h-[34px] inline-flex items-center gap-1 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer disabled:opacity-45"
              title="إضافة سطر باستخدام الآلة الحاسبة أو مرفق صورة"
            >
              <Calculator className="w-3.5 h-3.5 text-amber-600" />
              <span>حاسبة ومرفق</span>
            </button>
            <button
              type="button"
              disabled={isLockedRecord}
              onClick={handleAddInlineRow}
              className="min-h-[34px] inline-flex items-center gap-1 px-3 rounded-lg text-xs font-bold text-white bg-[#0E5A44] hover:bg-emerald-800 cursor-pointer disabled:opacity-45"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة سطر جديد</span>
            </button>
          </div>
        </div>

        {/* Onyx Full Multi-Column Table View */}
        {layoutView === 'onyx' ? (
          <div className="border border-slate-300 dark:border-slate-700 rounded-lg overflow-auto max-h-[420px]">
            <table className="w-full min-w-[1060px] text-xs text-right border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-b border-slate-300 dark:border-slate-700">
                <tr>
                  <th className="p-2 w-10 text-center border-l border-slate-300 dark:border-slate-700">#</th>
                  <th className="p-2 w-28 border-l border-slate-300 dark:border-slate-700">رقم الحساب</th>
                  <th className="p-2 min-w-[210px] border-l border-slate-300 dark:border-slate-700">
                    اسم الحساب *
                  </th>
                  <th className="p-2 min-w-[150px] border-l border-slate-300 dark:border-slate-700">
                    الحساب التحليلي
                  </th>
                  {isJournalMode ? (
                    <>
                      <th className="p-2 w-32 text-center border-l border-slate-300 dark:border-slate-700">
                        مدين ({selectedCurrency})
                      </th>
                      <th className="p-2 w-32 text-center border-l border-slate-300 dark:border-slate-700">
                        دائن ({selectedCurrency})
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="p-2 w-32 text-center border-l border-slate-300 dark:border-slate-700">
                        المبلغ ({selectedCurrency})
                      </th>
                      <th className="p-2 w-24 text-center border-l border-slate-300 dark:border-slate-700">
                        الأثر المحاسبي
                      </th>
                    </>
                  )}
                  <th className="p-2 min-w-[170px] border-l border-slate-300 dark:border-slate-700">
                    البيان
                  </th>
                  <th className="p-2 w-28 border-l border-slate-300 dark:border-slate-700">
                    رقم المرجع
                  </th>
                  <th className="p-2 min-w-[150px] border-l border-slate-300 dark:border-slate-700">
                    مركز التكلفة
                  </th>
                  <th className="p-2 w-16 text-center">إجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700/70">
                {entries.map((entry, idx) => (
                  <tr
                    key={entry.id}
                    className="odd:bg-white even:bg-slate-50/85 dark:odd:bg-slate-900 dark:even:bg-slate-800/40"
                  >
                    <td className="p-1.5 text-center font-mono text-slate-500 border-l border-slate-200 dark:border-slate-700/70 tabular-nums">
                      {idx + 1}
                    </td>

                    {/* رقم الحساب */}
                    <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                      <input
                        type="text"
                        disabled={isLockedRecord}
                        value={entry.accountCode || ''}
                        onChange={(e) => updateRowField(idx, { accountCode: e.target.value })}
                        placeholder="الكود"
                        className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] font-bold tabular-nums disabled:opacity-60"
                      />
                    </td>

                    {/* اسم الحساب + زر الدليل */}
                    <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          disabled={isLockedRecord}
                          value={entry.accountName}
                          onChange={(e) => updateRowField(idx, { accountName: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'F9') {
                              e.preventDefault();
                              setAccountPickerState({ open: true, targetRowIndex: idx });
                            }
                          }}
                          placeholder="اكتب الحساب أو اختر من الدليل..."
                          className="flex-1 min-w-0 min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white disabled:opacity-60"
                        />
                        <button
                          type="button"
                          disabled={isLockedRecord}
                          onClick={() =>
                            setAccountPickerState({ open: true, targetRowIndex: idx })
                          }
                          title="بحث واختيار من دليل الحسابات"
                          className="min-h-[34px] px-2 rounded border border-emerald-600/35 bg-emerald-50 dark:bg-emerald-950/50 text-[#0E5A44] dark:text-emerald-300 hover:bg-emerald-100 cursor-pointer shrink-0 disabled:opacity-45"
                        >
                          <Search className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>

                    {/* الحساب التحليلي */}
                    <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                      <input
                        type="text"
                        disabled={isLockedRecord}
                        value={entry.analyticalAccount || ''}
                        onChange={(e) =>
                          updateRowField(idx, { analyticalAccount: e.target.value })
                        }
                        placeholder="تحليلي / جهة..."
                        className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] disabled:opacity-60"
                      />
                    </td>

                    {/* المبالغ: مدين / دائن أو مبلغ السند */}
                    {isJournalMode ? (
                      <>
                        <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            disabled={isLockedRecord}
                            value={entry.debit || ''}
                            onChange={(e) => handleRowAmountChange(idx, 'debit', e.target.value)}
                            placeholder="0"
                            className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-300 disabled:opacity-60"
                          />
                        </td>
                        <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            disabled={isLockedRecord}
                            value={entry.credit || ''}
                            onChange={(e) => handleRowAmountChange(idx, 'credit', e.target.value)}
                            placeholder="0"
                            className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-rose-700 dark:text-rose-300 disabled:opacity-60"
                          />
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                          <input
                            type="number"
                            min="0"
                            step="any"
                            disabled={isLockedRecord}
                            value={entry.amount || ''}
                            onChange={(e) => handleRowAmountChange(idx, 'amount', e.target.value)}
                            placeholder="0"
                            className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-mono font-bold tabular-nums text-slate-900 dark:text-white disabled:opacity-60"
                          />
                        </td>
                        <td className="p-1.5 text-center border-l border-slate-200 dark:border-slate-700/70">
                          <span
                            className={`text-[11px] font-bold ${
                              docType === 'payment'
                                ? 'text-rose-700 dark:text-rose-300'
                                : 'text-emerald-700 dark:text-emerald-300'
                            }`}
                          >
                            {docType === 'payment' ? 'مدين (صرف)' : 'دائن (قبض)'}
                          </span>
                        </td>
                      </>
                    )}

                    {/* البيان */}
                    <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                      <input
                        type="text"
                        disabled={isLockedRecord}
                        value={entry.notes || ''}
                        onChange={(e) => updateRowField(idx, { notes: e.target.value })}
                        placeholder="شرح السطر..."
                        className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:opacity-60"
                      />
                    </td>

                    {/* رقم المرجع */}
                    <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                      <input
                        type="text"
                        disabled={isLockedRecord}
                        value={entry.referenceNumber || ''}
                        onChange={(e) =>
                          updateRowField(idx, { referenceNumber: e.target.value })
                        }
                        placeholder="مرجع..."
                        className="w-full min-h-[34px] px-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-[11px] disabled:opacity-60"
                      />
                    </td>

                    {/* مركز التكلفة */}
                    <td className="p-1.5 border-l border-slate-200 dark:border-slate-700/70">
                      <select
                        disabled={isLockedRecord}
                        value={entry.costCenterId || ''}
                        onChange={(e) => handleRowCostCenterChange(idx, e.target.value)}
                        className="w-full min-h-[34px] px-1.5 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold disabled:opacity-60"
                      >
                        <option value="">-- بدون --</option>
                        {activeCostCenters.map((cc) => (
                          <option key={cc.id} value={cc.id}>
                            {cc.code} - {cc.name}
                          </option>
                        ))}
                      </select>
                    </td>

                    {/* حذف السطر */}
                    <td className="p-1.5 text-center">
                      <button
                        type="button"
                        disabled={isLockedRecord}
                        onClick={() => handleRemoveEntry(entry.id)}
                        className="min-h-[34px] w-8 inline-flex items-center justify-center text-slate-400 hover:text-rose-600 rounded cursor-pointer disabled:opacity-35"
                        title="حذف السطر"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          /* Compact Mobile Stacked Cards View */
          <div className="space-y-2.5">
            {entries.map((entry, idx) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200 dark:border-slate-700">
                  <span className="font-mono font-black text-slate-500 tabular-nums">
                    سطر #{idx + 1} {entry.accountCode ? `· ${entry.accountCode}` : ''}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isLockedRecord}
                      onClick={() =>
                        setAccountPickerState({ open: true, targetRowIndex: idx })
                      }
                      className="min-h-[36px] px-2.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <FolderTree className="w-3.5 h-3.5" />
                      <span>دليل الحسابات</span>
                    </button>
                    <button
                      type="button"
                      disabled={isLockedRecord}
                      onClick={() => handleRemoveEntry(entry.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-slate-300 dark:border-slate-600 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-0.5">
                      الحساب *
                    </label>
                    <input
                      type="text"
                      disabled={isLockedRecord}
                      value={entry.accountName}
                      onChange={(e) => updateRowField(idx, { accountName: e.target.value })}
                      placeholder="اسم الحساب..."
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                    />
                  </div>

                  {isJournalMode ? (
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300 mb-0.5">
                          مدين ({selectedCurrency})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          disabled={isLockedRecord}
                          value={entry.debit || ''}
                          onChange={(e) => handleRowAmountChange(idx, 'debit', e.target.value)}
                          placeholder="0"
                          className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums text-center"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-rose-700 dark:text-rose-300 mb-0.5">
                          دائن ({selectedCurrency})
                        </label>
                        <input
                          type="number"
                          min="0"
                          step="any"
                          disabled={isLockedRecord}
                          value={entry.credit || ''}
                          onChange={(e) => handleRowAmountChange(idx, 'credit', e.target.value)}
                          placeholder="0"
                          className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums text-center"
                        />
                      </div>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-0.5">
                        المبلغ ({selectedCurrency}) *
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="any"
                        disabled={isLockedRecord}
                        value={entry.amount || ''}
                        onChange={(e) => handleRowAmountChange(idx, 'amount', e.target.value)}
                        placeholder="0"
                        className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-black text-sm tabular-nums"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-0.5">
                      البيان
                    </label>
                    <input
                      type="text"
                      disabled={isLockedRecord}
                      value={entry.notes || ''}
                      onChange={(e) => updateRowField(idx, { notes: e.target.value })}
                      placeholder="ملاحظة أو بيان السطر..."
                      className="w-full min-h-[44px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-0.5">
                        المرجع
                      </label>
                      <input
                        type="text"
                        disabled={isLockedRecord}
                        value={entry.referenceNumber || ''}
                        onChange={(e) =>
                          updateRowField(idx, { referenceNumber: e.target.value })
                        }
                        placeholder="مرجع..."
                        className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-500 mb-0.5">
                        مركز التكلفة
                      </label>
                      <select
                        disabled={isLockedRecord}
                        value={entry.costCenterId || ''}
                        onChange={(e) => handleRowCostCenterChange(idx, e.target.value)}
                        className="w-full min-h-[44px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                      >
                        <option value="">-- بدون --</option>
                        {activeCostCenters.map((cc) => (
                          <option key={cc.id} value={cc.id}>
                            {cc.code} - {cc.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 5. شريط الإجماليات والتوازن السفلي (Bottom Totals & Balance Footer)   */}
      {/* ===================================================================== */}
      <div className="bg-slate-900 dark:bg-slate-800 text-white rounded-xl p-4 shadow-md border border-slate-700/80 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div>
            <span className="text-slate-400 block text-[10px]">إجمالي المدين</span>
            <span className="font-mono font-black text-lg text-emerald-400 tabular-nums">
              {totalDebit.toLocaleString('en-US')} {selectedCurrency}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">إجمالي الدائن</span>
            <span className="font-mono font-black text-lg text-rose-400 tabular-nums">
              {totalCredit.toLocaleString('en-US')} {selectedCurrency}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">الفرق</span>
            <span
              className={`font-mono font-black text-lg tabular-nums ${
                balanceDiff < 0.01 ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {balanceDiff.toLocaleString('en-US')}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">عدد الأسطر</span>
            <span className="font-mono font-black text-lg text-white tabular-nums">
              {entries.filter((e) => e.accountName.trim() !== '').length}
            </span>
          </div>
          {selectedCurrency !== 'يمني' && (
            <div>
              <span className="text-slate-400 block text-[10px]">المعادل باليمني</span>
              <span className="font-mono font-black text-sm text-teal-300 tabular-nums">
                {totalAmountYER.toLocaleString('en-US')} ر.ي (صرف {effectiveRate.toLocaleString('en-US')})
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className={`px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 border ${
              isBalanced
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                : 'bg-amber-500/20 text-amber-200 border-amber-500/40'
            }`}
          >
            {isBalanced ? (
              <>
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>متوازن — جاهز للترحيل</span>
              </>
            ) : (
              <>
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>
                  {isJournalMode
                    ? `غير متوازن (فارق ${balanceDiff.toLocaleString('en-US')})`
                    : 'أدخل حساباً ومبلغاً لإتمام السند'}
                </span>
              </>
            )}
          </div>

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
              isJournalMode
                ? 'bg-indigo-600 hover:bg-indigo-500'
                : isReceipt
                ? 'bg-emerald-600 hover:bg-emerald-500'
                : 'bg-rose-600 hover:bg-rose-500'
            }`}
          >
            <Check className="w-4 h-4" />
            <span>{isEditing ? 'حفظ وترحيل التعديلات' : 'حفظ وترحيل'}</span>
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

      {/* Search Saved Vouchers / Journals Modal */}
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
              <span>
                {isJournalMode
                  ? 'بحث واستعلام في قيود اليومية'
                  : 'بحث واستعلام في السندات المحاسبية'}
              </span>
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
                  placeholder="ابحث بالرقم أو الجهة أو البيان أو المبلغ..."
                  className="w-full min-h-[38px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {isJournalMode ? (
                filteredSearchJournals.length === 0 ? (
                  <div className="p-8 text-center text-slate-500">لا توجد قيود مطابقة.</div>
                ) : (
                  filteredSearchJournals.map((j) => (
                    <div
                      key={j.id}
                      className="p-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                          <span className="font-mono">{j.entryNumber}</span>
                          <span>— {j.description}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                          {j.date} · المدين: {j.totalDebit.toLocaleString('en-US')} ر.ي
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          loadJournalIntoForm(j);
                          setIsVoucherSearchOpen(false);
                        }}
                        className="px-3 py-1.5 rounded bg-indigo-600 text-white font-bold cursor-pointer"
                      >
                        فتح / عرض
                      </button>
                    </div>
                  ))
                )
              ) : filteredSearchVouchers.length === 0 ? (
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
                        {v.date} · {v.sourceAccount} · {v.amount.toLocaleString('en-US')}{' '}
                        {v.currencySymbol || 'يمني'}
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

      {/* Onyx Interactive Chart of Accounts Picker Modal */}
      <OnyxAccountPickerModal
        isOpen={accountPickerState.open}
        onClose={() => setAccountPickerState({ open: false, targetRowIndex: 'append' })}
        onSelect={handlePickAccountFromModal}
      />

      {/* Add Entry Popup Dialog (with mini-calculator & receipt attachment) */}
      <AddEntryModal
        isOpen={isEntryModalOpen}
        onClose={() => setIsEntryModalOpen(false)}
        onAdd={handleAddEntryFromModal}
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
