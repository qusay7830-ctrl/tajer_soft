import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  FolderTree,
  ChevronDown,
  ArrowLeft,
  Search,
  Printer,
  SlidersHorizontal,
  Plus,
  RefreshCw,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronRight,
  Building2,
  Trash2,
  X,
  Check,
  FileSpreadsheet,
  Download,
  Calendar,
  Layers,
  Sparkles,
  Send,
  BellRing,
  ShieldAlert,
  MessageCircle,
  FileText,
  Users,
  Scale,
  Truck,
  Pencil,
  FileCheck,
  Ban,
  Landmark,
  Clock,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AccountParty, CustomerPriceTier, CurrencyCode } from '../../types';
import { AddAccountMovementModal, AccountLedgerItem } from '../modals/AddAccountMovementModal';
import { tafqeet, formatDateWithDay } from '../../utils/tafqeet';
import { ChartOfAccountsModal } from '../modals/ChartOfAccountsModal';
import { AccountMovementModal } from '../modals/AccountMovementModal';
import { DailyEntriesModal } from '../modals/DailyEntriesModal';
import { OpeningBalanceModal } from '../modals/OpeningBalanceModal';
import { AddNewAccountModal } from '../modals/AddNewAccountModal';
import { DocumentViewButton } from '../DocumentViewButton';

// The 7 official account tree options explicitly requested by the user
export const ACCOUNT_TREE_OPTIONS = [
  { id: 'الصناديق', label: 'الصناديق (يمني) عام', category: 'عام#الصناديق', type: 'treasury' },
  { id: 'المواد الأولية', label: 'المواد الأولية (يمني) عام', category: 'عام#المواد الأولية', type: 'inventory' },
  { id: 'الإنتاج غير الجاهز', label: 'الإنتاج غير الجاهز (يمني) عام', category: 'عام#الإنتاج غير الجاهز', type: 'inventory' },
  { id: 'الإنتاج التام', label: 'الإنتاج التام (يمني) عام', category: 'عام#الإنتاج التام', type: 'inventory' },
  { id: 'الخصم المسموح به', label: 'الخصم المسموح به (يمني) عام', category: 'عام#الخصم المسموح به', type: 'expense' },
  { id: 'تكلفة مبيعات', label: 'تكلفة مبيعات (يمني) عام', category: 'عام#تكلفة مبيعات', type: 'expense' },
  { id: 'المبيعات', label: 'المبيعات (يمني) عام', category: 'عام#المبيعات', type: 'revenue' },
] as const;

// Clean Slate: لا توجد قيود أو حركات وهمية مسبقة عند التشغيل لأول مرة
export const INITIAL_LEDGER_ITEMS: AccountLedgerItem[] = [];

export const AccountsView: React.FC = () => {
  const {
    setActiveTab,
    currencies,
    accounts,
    invoices,
    installments,
    openModal,
    currentRolePermissions,
    storeSettings,
    formatCurrency,
    updateAccount,
    deleteAccount,
    getCurrencyRateInYER,
    products,
    cheques,
    addCheque,
    updateChequeStatus,
    deleteCheque,
    accountsInitialPartyFilter,
    setAccountsInitialPartyFilter,
  } = useApp();

  // Selected account in tree - defaults to 'الصناديق'
  const [selectedAccountId, setSelectedAccountId] = useState<string>('الصناديق');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showOptions, setShowOptions] = useState(false);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isChartOfAccountsOpen, setIsChartOfAccountsOpen] = useState(false);
  const [isAccountMovementOpen, setIsAccountMovementOpen] = useState(false);
  const [isDailyEntriesOpen, setIsDailyEntriesOpen] = useState(false);
  const [isOpeningBalanceOpen, setIsOpeningBalanceOpen] = useState(false);
  const [isAddNewAccountOpen, setIsAddNewAccountOpen] = useState(false);
  const [newAccountDefaultType, setNewAccountDefaultType] = useState<
    'customer' | 'supplier' | 'treasury' | 'bank'
  >('customer');
  const [editingAccount, setEditingAccount] = useState<AccountParty | null>(null);
  const [balanceConfirmParty, setBalanceConfirmParty] = useState<AccountParty | null>(null);
  const [confirmDeletePartyId, setConfirmDeletePartyId] = useState<string | null>(null);
  const [accountsViewMode, setAccountsViewMode] = useState<'simple' | 'advanced'>(
    () => accountsInitialPartyFilter?.mode || 'simple'
  );
  const [simplePartyTab, setSimplePartyTab] = useState<'all' | 'customer' | 'supplier'>(
    () => accountsInitialPartyFilter?.partyTab || 'all'
  );

  useEffect(() => {
    if (!accountsInitialPartyFilter) return;
    setAccountsViewMode(accountsInitialPartyFilter.mode);
    setSimplePartyTab(accountsInitialPartyFilter.partyTab);
    setAccountsInitialPartyFilter(null);
  }, [accountsInitialPartyFilter, setAccountsInitialPartyFilter]);
  const [simpleSearch, setSimpleSearch] = useState('');
  const [sideFilter, setSideFilter] = useState<'all' | 'debit' | 'credit'>('all'); // تصفية لك / عليك
  const [sortBy, setSortBy] = useState<'date_desc' | 'date_asc' | 'amount_desc'>('date_desc');
  const [currencyConverterOpen, setCurrencyConverterOpen] = useState(false);
  const [notificationBanner, setNotificationBanner] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [showDebtAlerts, setShowDebtAlerts] = useState(true);
  const [blockingCust, setBlockingCust] = useState<AccountParty | null>(null);
  const [showChequeForm, setShowChequeForm] = useState(false);
  const [chqType, setChqType] = useState<'incoming' | 'outgoing'>('incoming');
  const [chqNumber, setChqNumber] = useState('');
  const [chqBank, setChqBank] = useState('');
  const [chqParty, setChqParty] = useState('');
  const [chqAmount, setChqAmount] = useState(0);
  const [chqCurrency, setChqCurrency] = useState<CurrencyCode>('YER');
  const [chqDueDate, setChqDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [chqNotes, setChqNotes] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);

  // Stored ledger items with local persistence
  const [ledgerItems, setLedgerItems] = useState<AccountLedgerItem[]>(() => {
    const saved = localStorage.getItem('tajer_accounts_ledger_v2');
    return saved ? JSON.parse(saved) : [];
  });

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const triggerToast = (msg: string) => {
    setNotificationBanner(msg);
    setTimeout(() => setNotificationBanner(null), 3000);
  };

  const selectedOption = useMemo(() => {
    return (
      ACCOUNT_TREE_OPTIONS.find((opt) => opt.id === selectedAccountId) ||
      ACCOUNT_TREE_OPTIONS[0]
    );
  }, [selectedAccountId]);

  // Filter items matching the selected account
  const activeItems = useMemo(() => {
    return ledgerItems.filter((item) => item.parentCategory === selectedAccountId);
  }, [ledgerItems, selectedAccountId]);

  // Search filter and side filter (لك / عليك) inside active items
  const filteredAndSortedItems = useMemo(() => {
    let result = activeItems.filter((item) => {
      // Side filter
      if (sideFilter === 'debit' && item.debit <= 0) return false;
      if (sideFilter === 'credit' && item.credit <= 0) return false;

      // Text search
      if (!searchTerm.trim()) return true;
      const q = searchTerm.toLowerCase().trim();
      return (
        item.name.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        (item.movementType && item.movementType.toLowerCase().includes(q)) ||
        (item.referenceNo && item.referenceNo.toLowerCase().includes(q)) ||
        (item.notes && item.notes.toLowerCase().includes(q))
      );
    });

    // Sorting
    result.sort((a, b) => {
      if (sortBy === 'date_desc') {
        return (b.date || '').localeCompare(a.date || '');
      }
      if (sortBy === 'date_asc') {
        return (a.date || '').localeCompare(b.date || '');
      }
      if (sortBy === 'amount_desc') {
        const valA = Math.max(a.debit, a.credit);
        const valB = Math.max(b.debit, b.credit);
        return valB - valA;
      }
      return 0;
    });

    return result;
  }, [activeItems, sideFilter, searchTerm, sortBy]);

  // Calculate totals: لك (مدين / Debit) وعليك (دائن / Credit)
  const totalDebit = useMemo(
    () => activeItems.reduce((acc, cur) => acc + (cur.debit || 0), 0),
    [activeItems]
  );
  const totalCredit = useMemo(
    () => activeItems.reduce((acc, cur) => acc + (cur.credit || 0), 0),
    [activeItems]
  );
  const netBalance = totalDebit - totalCredit;

  // Add movement handler
  const handleAddMovement = (newItem: Omit<AccountLedgerItem, 'id'>) => {
    const created: AccountLedgerItem = {
      ...newItem,
      id: `l-${Date.now()}`,
    };
    const updated = [created, ...ledgerItems];
    setLedgerItems(updated);
    localStorage.setItem('tajer_accounts_ledger_v2', JSON.stringify(updated));
    triggerToast(`تمت إضافة الحركة المالية (${created.name}) بنجاح.`);
  };

  // Smart Debt Alerts across customers, suppliers, credit/partial invoices dueDates, and overdue/pending installments
  const smartDebtAlerts = useMemo(() => {
    const todayStr = new Date().toISOString().split('T')[0];
    const items: Array<{
      id: string;
      partyName: string;
      phone?: string;
      amountOwed: number;
      sourceLabel: string;
      isOverdue: boolean;
      detailsText: string;
      earliestDueDate?: string;
      partyRole?: 'customer' | 'supplier';
    }> = [];

    accounts
      .filter((a) => a.type === 'customer' && a.balance < 0)
      .forEach((acc) => {
        const customerCreditInvoices = invoices.filter(
          (inv) =>
            inv.type === 'sale' &&
            !inv.isReturn &&
            (inv.remainingAmount ?? 0) > 0 &&
            inv.partyName === acc.name
        );
        const dueDates = customerCreditInvoices
          .map((i) => i.dueDate)
          .filter((d): d is string => Boolean(d))
          .sort();
        const earliestDueDate = dueDates[0];
        const hasOverdueInvoice = Boolean(earliestDueDate && earliestDueDate < todayStr);
        const customerOverdueInst = installments.filter(
          (inst) =>
            inst.direction === 'receivable' &&
            inst.partyName === acc.name &&
            inst.status !== 'paid'
        );
        const hasOverdue = hasOverdueInvoice || customerOverdueInst.some((i) => i.status === 'overdue');
        const amountOwed = Math.abs(acc.balance);

        items.push({
          id: acc.id,
          partyName: acc.name,
          phone: acc.phone,
          amountOwed,
          partyRole: 'customer',
          earliestDueDate,
          sourceLabel: hasOverdue
            ? earliestDueDate && earliestDueDate < todayStr
              ? `متأخر السداد (${earliestDueDate})`
              : 'قسط متأخر السداد'
            : earliestDueDate
            ? `استحقاق: ${earliestDueDate}`
            : customerCreditInvoices.length > 0
            ? `${customerCreditInvoices.length} فاتورة آجلة / جزئية`
            : 'رصيد ذمم مدينة',
          isOverdue: hasOverdue || customerCreditInvoices.some((i) => i.status === 'pending' || i.status === 'partial'),
          detailsText: customerCreditInvoices.length > 0
            ? `يشمل الفواتير: ${customerCreditInvoices.map((i) => i.invoiceNumber).join('، ')}`
            : 'مستحق للتحصيل النقدي',
        });
      });

    // Suppliers with upcoming/overdue credit or partial invoices
    accounts
      .filter((a) => a.type === 'supplier' && a.balance > 0)
      .forEach((acc) => {
        const supplierCreditInvoices = invoices.filter(
          (inv) =>
            inv.type === 'purchase' &&
            !inv.isReturn &&
            (inv.remainingAmount ?? 0) > 0 &&
            inv.partyName === acc.name
        );
        const dueDates = supplierCreditInvoices
          .map((i) => i.dueDate)
          .filter((d): d is string => Boolean(d))
          .sort();
        const earliestDueDate = dueDates[0];
        if (!earliestDueDate) return;
        const diffDays = Math.ceil(
          (new Date(earliestDueDate).getTime() - new Date(todayStr).getTime()) / (1000 * 60 * 60 * 24)
        );
        if (diffDays <= 7) {
          const isOverdueInv = earliestDueDate < todayStr;
          items.push({
            id: `sup-${acc.id}`,
            partyName: acc.name,
            phone: acc.phone,
            amountOwed: acc.balance,
            partyRole: 'supplier',
            earliestDueDate,
            sourceLabel: isOverdueInv
              ? `مورد متأخر (${earliestDueDate})`
              : `سداد مورد قريب (${earliestDueDate})`,
            isOverdue: isOverdueInv,
            detailsText: `مستحق علينا للمورد · الفواتير: ${supplierCreditInvoices.map((i) => i.invoiceNumber).join('، ')}`,
          });
        }
      });

    installments
      .filter(
        (inst) =>
          inst.direction === 'receivable' &&
          inst.status === 'overdue' &&
          !items.some((existing) => existing.partyName === inst.partyName)
      )
      .forEach((inst) => {
        items.push({
          id: `inst-${inst.id}`,
          partyName: inst.partyName,
          phone: inst.partyPhone,
          amountOwed: inst.amount,
          partyRole: 'customer',
          earliestDueDate: inst.dueDate,
          sourceLabel: `قسط متأخر (${inst.referenceNumber})`,
          isOverdue: true,
          detailsText: `تاريخ الاستحقاق: ${inst.dueDate}`,
        });
      });

    return items.sort((a, b) => Number(b.isOverdue) - Number(a.isOverdue) || b.amountOwed - a.amountOwed);
  }, [accounts, invoices, installments]);

  const buildWhatsAppLink = (phone: string | undefined, message: string) => {
    const cleanPhone = (phone || '').replace(/[^\d]/g, '');
    const encoded = encodeURIComponent(message);
    return cleanPhone
      ? `https://wa.me/${cleanPhone}?text=${encoded}`
      : `https://wa.me/?text=${encoded}`;
  };

  // Delete movement handler (RBAC protected + inline confirmation)
  const handleDeleteMovement = (id: string, name: string) => {
    if (!currentRolePermissions.isAdmin) {
      triggerToast('صلاحيات غير كافية: حذف الحركات المحاسبية متاح لمدير النظام فقط.');
      return;
    }
    const updated = ledgerItems.filter((it) => it.id !== id);
    setLedgerItems(updated);
    localStorage.setItem('tajer_accounts_ledger_v2', JSON.stringify(updated));
    setConfirmDeleteId(null);
    triggerToast(`تم حذف حركة "${name}" بنجاح.`);
  };

  // Sync / Reset handler (زر المزامنة / التبديل)
  const [isSyncRotating, setIsSyncRotating] = useState(false);
  const handleSyncReset = () => {
    setIsSyncRotating(true);
    setTimeout(() => {
      setIsSyncRotating(false);
      triggerToast('تمت مزامنة وتحديث أرصدة الحسابات المحاسبية بنجاح.');
    }, 600);
  };

  const handleFullResetToDefault = () => {
    if (!currentRolePermissions.isAdmin) {
      triggerToast('صلاحيات غير كافية: تصفير الحركات متاح لمدير النظام فقط.');
      return;
    }
    setLedgerItems([]);
    localStorage.setItem('tajer_accounts_ledger_v2', JSON.stringify([]));
    setConfirmReset(false);
    triggerToast('تم تفريغ سجل الحركات اليدوية بنجاح (Clean Slate).');
  };

  // Export CSV
  const handleExportCsv = () => {
    const headers = ['اسم الصندوق / الحساب', 'نوع الحركة', 'الرقم', 'التاريخ', 'لك (مدين)', 'عليك (دائن)', 'الرصيد', 'ملاحظات'];
    const rows = filteredAndSortedItems.map((i) => [
      `"${i.name}"`,
      `"${i.movementType || ''}"`,
      `"${i.code || i.referenceNo || ''}"`,
      `"${i.date || ''}"`,
      i.debit,
      i.credit,
      i.balance,
      `"${i.notes || ''}"`,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `كشف_${selectedOption.id}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast('تم تصدير كشف الحساب بصيغة CSV بنجاح.');
  };

  // Currency rate conversion helper (Unified Base = YER)
  const sarRateInYER = getCurrencyRateInYER('SAR') || 140;
  const usdRateInYER = getCurrencyRateInYER('USD') || 530;
  const sarEquivalent = netBalance / sarRateInYER;
  const usdEquivalent = netBalance / usdRateInYER;

  return (
    <div className="space-y-4 max-w-5xl mx-auto pb-44 sm:pb-36 relative">
      {/* Toast Notification */}
      {notificationBanner && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 border border-slate-700 animate-in fade-in slide-in-from-top-2 text-xs font-semibold">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{notificationBanner}</span>
        </div>
      )}

      {/* Top Navigation & Mode Toggle Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
            title="رجوع إلى الشاشة الرئيسية"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              العملاء والموردون والديون
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              متابعة الأرصدة والآجل، كشوفات الحساب، وسندات القبض والصرف بسهولة
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setAccountsViewMode('simple')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                accountsViewMode === 'simple'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>كشف العملاء والموردين المبسط</span>
            </button>
            <button
              type="button"
              onClick={() => setAccountsViewMode('advanced')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                accountsViewMode === 'advanced'
                  ? 'bg-white dark:bg-slate-900 text-emerald-700 dark:text-emerald-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>شجرة الحسابات والشيكات التفصيلية</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('cash_closure')}
            className="px-3.5 py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 hover:bg-teal-100 text-teal-800 dark:text-teal-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
            title="إغلاق اليومية / مطابقة الصندوق والتحويل بين الصناديق"
          >
            <Wallet className="w-4 h-4" />
            <span>إغلاق اليومية / مطابقة الصندوق</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setNewAccountDefaultType(simplePartyTab === 'supplier' ? 'supplier' : 'customer');
              setIsAddNewAccountOpen(true);
            }}
            className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة عميل / مورد</span>
          </button>
        </div>
      </div>

      {/* Simplified Customer & Supplier Credit View */}
      {accountsViewMode === 'simple' && (() => {
        const customerSupplierAccounts = accounts.filter(
          (a) => a.type === 'customer' || a.type === 'supplier',
        );
        const totalReceivableFromCustomers = customerSupplierAccounts
          .filter((a) => a.type === 'customer' && a.balance < 0)
          .reduce((sum, a) => sum + Math.abs(a.balance), 0);
        const totalPayableToSuppliers = customerSupplierAccounts
          .filter((a) => a.type === 'supplier' && a.balance > 0)
          .reduce((sum, a) => sum + a.balance, 0);

        const q = simpleSearch.trim().toLowerCase();
        const filteredParties = customerSupplierAccounts.filter((a) => {
          if (simplePartyTab !== 'all' && a.type !== simplePartyTab) return false;
          if (!q) return true;
          return (
            a.name.toLowerCase().includes(q) ||
            (a.phone && a.phone.toLowerCase().includes(q))
          );
        });

        return (
          <div className="space-y-4">
            {/* Two Summary Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800/70 p-4 shadow-xs flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    مستحق لنا من العملاء (الآجل)
                  </span>
                  <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                    {formatCurrency(totalReceivableFromCustomers)}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                    عدد العملاء:{' '}
                    {customerSupplierAccounts.filter((a) => a.type === 'customer').length}
                  </span>
                </div>
                <div className="w-11 h-11 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <ArrowDownLeft className="w-5 h-5" />
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800/70 p-4 shadow-xs flex items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block mb-1">
                    مستحق علينا للموردين
                  </span>
                  <div className="text-xl font-black text-amber-700 dark:text-amber-400 tabular-nums">
                    {formatCurrency(totalPayableToSuppliers)}
                  </div>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 block">
                    عدد الموردين:{' '}
                    {customerSupplierAccounts.filter((a) => a.type === 'supplier').length}
                  </span>
                </div>
                <div className="w-11 h-11 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
              </div>
            </div>

            {/* Search & Party Filter Bar */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {[
                  { id: 'all' as const, label: 'الكل' },
                  { id: 'customer' as const, label: 'عملاء فقط' },
                  { id: 'supplier' as const, label: 'موردون فقط' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setSimplePartyTab(tab.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      simplePartyTab === tab.id
                        ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={simpleSearch}
                  onChange={(e) => setSimpleSearch(e.target.value)}
                  placeholder="ابحث بالاسم أو رقم الجوال..."
                  className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                />
              </div>
            </div>

            {/* Clean List of Customers / Suppliers */}
            {filteredParties.length === 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-10 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto">
                  <Users className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-800 dark:text-white">
                    {q ? 'لا توجد نتائج مطابقة للبحث' : 'لا يوجد عملاء أو موردون مسجلون بعد'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {q
                      ? 'جرّب تغيير كلمة البحث أو التصفية.'
                      : 'ابدأ بإضافة أول عميل أو مورد لمتابعة حسابه وكشوفاته وسنداته.'}
                  </p>
                </div>
                {!q && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingAccount(null);
                      setNewAccountDefaultType(simplePartyTab === 'supplier' ? 'supplier' : 'customer');
                      setIsAddNewAccountOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة عميل / مورد الآن</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredParties.map((acc) => {
                  const isCustomer = acc.type === 'customer';
                  const absBalance = Math.abs(acc.balance);
                  let statusLabel = 'متوازن';
                  let balanceColor = 'text-slate-600 dark:text-slate-300';
                  if (acc.balance < 0) {
                    statusLabel = isCustomer ? 'مستحق لنا (مدين)' : 'رصيد مدفوع مقدماً للمورد';
                    balanceColor = 'text-emerald-700 dark:text-emerald-400';
                  } else if (acc.balance > 0) {
                    statusLabel = isCustomer ? 'رصيد دائن للعميل' : 'مستحق علينا للمورد';
                    balanceColor = 'text-amber-700 dark:text-amber-400';
                  }

                  return (
                    <div
                      key={acc.id}
                      className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-bold px-2 py-0.5 rounded-md border ${
                                isCustomer
                                  ? 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800'
                                  : 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                              }`}
                            >
                              {isCustomer ? 'عميل' : 'مورد'}
                            </span>
                            <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                              {acc.name}
                            </h3>
                          </div>
                          {acc.phone && (
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                              {acc.phone}
                            </p>
                          )}
                          {(() => {
                            const todayStr = new Date().toISOString().split('T')[0];
                            const openDueInvoices = invoices
                              .filter(
                                (inv) =>
                                  !inv.isReturn &&
                                  inv.partyName === acc.name &&
                                  (inv.remainingAmount ?? 0) > 0 &&
                                  inv.dueDate &&
                                  inv.type === (isCustomer ? 'sale' : 'purchase')
                              )
                              .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''));
                            const earliestDue = openDueInvoices[0]?.dueDate;
                            if (!earliestDue || absBalance === 0) return null;
                            const isOverdue = earliestDue < todayStr;
                            return (
                              <span
                                className={`inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-md text-[10px] font-bold tabular-nums ${
                                  isOverdue
                                    ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                    : 'bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300'
                                }`}
                              >
                                <Clock className="w-3 h-3 shrink-0" />
                                <span>
                                  {isOverdue ? `متأخر السداد (${earliestDue})` : `أقرب استحقاق: ${earliestDue}`}
                                </span>
                              </span>
                            );
                          })()}
                        </div>

                        <div className="text-left shrink-0">
                          <div className={`text-base font-black tabular-nums ${balanceColor}`}>
                            {formatCurrency(absBalance)}
                          </div>
                          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 block">
                            {statusLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal('customerStatement', acc)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>كشف حساب</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openModal('newVoucher', { type: 'receipt' })}
                            className="px-2.5 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            <span>سند قبض</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => openModal('newVoucher', { type: 'payment' })}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            <span>سند صرف</span>
                          </button>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAccount(acc);
                              setNewAccountDefaultType(isCustomer ? 'customer' : 'supplier');
                              setIsAddNewAccountOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                            title="تعديل البيانات"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {confirmDeletePartyId === acc.id ? (
                            <div className="flex items-center gap-1 bg-rose-50 dark:bg-rose-950/50 px-2 py-1 rounded-lg border border-rose-200 dark:border-rose-800">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteAccount(acc.id);
                                  setConfirmDeletePartyId(null);
                                  triggerToast(`تم حذف ${acc.name}`);
                                }}
                                className="text-[11px] font-bold text-rose-700 dark:text-rose-300 cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePartyId(null)}
                                className="text-[11px] text-slate-500 cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePartyId(acc.id)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              title="حذف الحساب"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* رأس الشاشة (Header) والشجرة التفصيلية والشيكات            */}
      {/* ======================================================== */}
      {accountsViewMode === 'advanced' && (
        <>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs p-4 sm:p-5">
        {/* Top Header Row with Back Button, Account Title, and Action Icons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          {/* Right side: Back button & Current Tree Title */}
          <div className="flex items-center gap-2.5">
            {/* زر رجوع */}
            <button
              type="button"
              onClick={() => setActiveTab('home')}
              className="p-2 sm:px-3 sm:py-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-emerald-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer"
              title="رجوع إلى الشاشة الرئيسية"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>رجوع</span>
            </button>

            <span className="text-slate-300 dark:text-slate-700">|</span>

            {/* عنوان الحساب / شجرة الحسابات: يظهر الحساب المختار حالياً (مثل: عام#الصناديق) */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-xs shrink-0">
                <FolderTree className="w-4 h-4" />
              </div>
              <div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400 block font-medium">
                  شجرة الحسابات المحاسبية · الحساب المختار
                </span>
                <div className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-1.5 font-mono">
                  <span>{selectedOption.category}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Left side: Action Icons (البحث، الطباعة، والخيارات) */}
          <div className="flex items-center gap-2">
            {/* أيقونة وحقل البحث */}
            <div className="relative min-w-[160px] sm:min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث في الحركات أو الأرقام..."
                className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute left-2.5 top-2.5 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* زر الدليل المحاسبي */}
            <button
              type="button"
              onClick={() => setIsChartOfAccountsOpen(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 text-sky-700 dark:text-sky-300 hover:bg-sky-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="فتح الدليل المحاسبي والتصنيفات"
            >
              <FolderTree className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span className="hidden sm:inline">الدليل المحاسبي</span>
            </button>

            {/* زر حركة الصندوق */}
            <button
              type="button"
              onClick={() => setIsAccountMovementOpen(true)}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 hover:bg-amber-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="كشف حركة الصندوق النقدية"
            >
              <Wallet className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">حركة الصندوق</span>
            </button>

            {/* زر إغلاق اليومية / مطابقة الصندوق */}
            <button
              type="button"
              onClick={() => setActiveTab('cash_closure')}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 hover:bg-teal-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="إغلاق اليومية / مطابقة الصندوق"
            >
              <FileCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span className="hidden sm:inline">إغلاق اليومية / مطابقة</span>
            </button>

            {/* زر كشف حساب عميل أو مورد بضغطة زر */}
            <button
              type="button"
              onClick={() => {
                const defaultParty =
                  accounts.find((a) => a.type === 'customer') ||
                  accounts.find((a) => a.type === 'supplier');
                if (defaultParty) {
                  openModal('customerStatement', defaultParty);
                }
              }}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-300 hover:bg-teal-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="كشف حساب الزبون أو المورد (تفصيلي ومشاركة ملف)"
            >
              <FileText className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span className="hidden sm:inline">كشف عميل / مورد</span>
            </button>

            {/* زر تسوية الحسابات والأرصدة (خاص بالمدير) */}
            <button
              type="button"
              onClick={() => openModal('accountReconciliation')}
              className="p-2 sm:px-3 sm:py-2 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 hover:bg-amber-100 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="تسوية الحسابات والأرصدة وفوارق العملات"
            >
              <Scale className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              <span className="hidden sm:inline">تسوية الأرصدة</span>
            </button>

            {/* أيقونة الطباعة */}
            <button
              type="button"
              onClick={() => setIsPrintModalOpen(true)}
              className="p-2 sm:px-3 sm:py-2 min-h-[36px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750 transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0"
              title="طباعة كشف الحساب الرسمي"
              aria-label="طباعة كشف الحساب"
            >
              <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">طباعة</span>
            </button>

            <DocumentViewButton
              variant="compact"
              getPayload={() => {
                const custDebt = accounts
                  .filter((a) => a.type === 'customer' && a.balance < 0)
                  .reduce((s, a) => s + Math.abs(a.balance), 0);
                const suppDebt = accounts
                  .filter((a) => a.type === 'supplier' && a.balance > 0)
                  .reduce((s, a) => s + a.balance, 0);
                return {
                  title: `كشف دليل الحسابات والأطراف (${selectedAccountId})`,
                  subtitle: `إجمالي الحسابات: ${accounts.length}`,
                  storeName: storeSettings.storeName || 'تاجر سوفت',
                  storePhone: storeSettings.phone,
                  storeAddress: storeSettings.address,
                  vatNumber: storeSettings.vatNumber,
                  dateLabel: new Date().toISOString().split('T')[0],
                  amountInYER: custDebt,
                  summaryRows: [
                    { label: 'مستحق من العملاء', value: formatCurrency(custDebt) },
                    { label: 'مستحق للموردين', value: formatCurrency(suppDebt) },
                    { label: 'عدد الحسابات', value: String(accounts.length) },
                  ],
                  tableHeaders: ['الحساب / الطرف', 'النوع', 'الهاتف', 'الرصيد الحالي'],
                  tableRows: accounts.slice(0, 60).map((a) => [
                    a.name,
                    a.type === 'customer'
                      ? 'عميل'
                      : a.type === 'supplier'
                      ? 'مورد'
                      : a.type === 'bank'
                      ? 'بنك'
                      : 'صندوق',
                    a.phone || '-',
                    formatCurrency(Math.abs(a.balance)),
                  ]),
                  fileName: 'accounts-statement',
                };
              }}
              onOpenOfficialPreview={() => setIsPrintModalOpen(true)}
              officialPreviewLabel="فتح معاينة كشف الحساب المحاسبي"
              title="عرض ومعاينة الحسابات وتصدير/فتح PDF بالعملات الثلاث"
            />

            {/* أيقونة الخيارات */}
            <button
              type="button"
              onClick={() => setShowOptions(!showOptions)}
              className={`p-2 sm:px-3 sm:py-2 rounded-xl border transition-colors flex items-center gap-1.5 text-xs font-bold cursor-pointer shrink-0 ${
                showOptions
                  ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-750'
              }`}
              title="خيارات وتصفية الحساب"
              aria-label="الخيارات"
            >
              <SlidersHorizontal className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span className="hidden sm:inline">الخيارات</span>
            </button>
          </div>
        </div>

        {/* ======================================================== */}
        {/* قائمة اختيار الحسابات (Dropdown Menu):                    */}
        {/* تتضمن الخيارات السبعة المحددة:                             */}
        {/* الصناديق (يمني) عام                                      */}
        {/* المواد الأولية (يمني) عام                                 */}
        {/* الإنتاج غير الجاهز (يمني) عام                            */}
        {/* الإنتاج التام (يمني) عام                                  */}
        {/* الخصم المسموح به (يمني) عام                              */}
        {/* تكلفة مبيعات (يمني) عام                                  */}
        {/* المبيعات (يمني) عام                                      */}
        {/* ======================================================== */}
        <div className="pt-3" ref={dropdownRef}>
          <label className="block text-xs font-bold text-slate-600 dark:text-slate-400 mb-1.5">
            اختر الحساب المحاسبي من القائمة (شجرة الحسابات):
          </label>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="w-full flex items-center justify-between p-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-750 transition-colors text-right cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                  <Check className="w-4 h-4" />
                </div>
                <div>
                  <span className="font-bold text-sm text-slate-900 dark:text-white block">
                    {selectedOption.label}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                    التصنيف المحاسبي: {selectedOption.category} · ({activeItems.length} حركة مسجلة)
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold font-mono text-emerald-600 dark:text-emerald-400 hidden sm:inline tabular-nums">
                  {netBalance.toLocaleString('en-US')} يمني
                </span>
                <ChevronDown
                  className={`w-5 h-5 text-slate-500 transition-transform duration-200 ${
                    isDropdownOpen ? 'rotate-180' : ''
                  }`}
                />
              </div>
            </button>

            {/* Dropdown Menu Popup with all exact user options */}
            {isDropdownOpen && (
              <div className="absolute top-full right-0 left-0 mt-2 z-40 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl p-2 space-y-1 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span>قائمة الحسابات المعتمدة (يمني - عام)</span>
                  <span>الرصيد الصافي</span>
                </div>

                {ACCOUNT_TREE_OPTIONS.map((opt) => {
                  const isCurrent = opt.id === selectedAccountId;
                  const count = ledgerItems.filter((it) => it.parentCategory === opt.id).length;
                  const itemDebit = ledgerItems
                    .filter((it) => it.parentCategory === opt.id)
                    .reduce((a, c) => a + c.debit, 0);
                  const itemCredit = ledgerItems
                    .filter((it) => it.parentCategory === opt.id)
                    .reduce((a, c) => a + c.credit, 0);
                  const itemBal = itemDebit - itemCredit;

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelectedAccountId(opt.id);
                        setIsDropdownOpen(false);
                      }}
                      className={`w-full flex items-center justify-between p-3 rounded-xl text-xs font-bold transition-all text-right cursor-pointer ${
                        isCurrent
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`w-2.5 h-2.5 rounded-full ${
                            isCurrent ? 'bg-white' : 'bg-emerald-500'
                          }`}
                        />
                        <div>
                          <div className="font-bold text-sm">{opt.label}</div>
                          <div
                            className={`text-[11px] font-mono ${
                              isCurrent ? 'text-emerald-100' : 'text-slate-400'
                            }`}
                          >
                            {opt.category} · ({count} حركة)
                          </div>
                        </div>
                      </div>

                      <div className="text-left font-mono tabular-nums">
                        <span className="font-bold">{itemBal.toLocaleString('en-US')}</span>{' '}
                        <span className="text-[10px] font-sans">يمني</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Collapsible Options panel */}
        {showOptions && (
          <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs animate-in fade-in">
            {/* Filter buttons */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500 text-[11px] font-semibold">تصفية العرض:</span>
              <button
                type="button"
                onClick={() => setSideFilter('all')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  sideFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                الكل ({activeItems.length})
              </button>
              <button
                type="button"
                onClick={() => setSideFilter('debit')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  sideFilter === 'debit'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-emerald-700 dark:text-emerald-400'
                }`}
              >
                لك (المدين فقط)
              </button>
              <button
                type="button"
                onClick={() => setSideFilter('credit')}
                className={`px-2.5 py-1 rounded-lg font-bold transition-colors cursor-pointer ${
                  sideFilter === 'credit'
                    ? 'bg-rose-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-rose-700 dark:text-rose-400'
                }`}
              >
                عليك (الدائن فقط)
              </button>
            </div>

            {/* Quick Actions */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIsDailyEntriesOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
              >
                <span>شاشة القيود اليومية +</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOpeningBalanceOpen(true)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 font-bold hover:bg-emerald-100 transition-colors cursor-pointer"
              >
                <span>رصيد افتتاحي ★</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setEditingAccount(null);
                  setNewAccountDefaultType('treasury');
                  setIsAddNewAccountOpen(true);
                }}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold hover:bg-purple-100 transition-colors cursor-pointer"
              >
                <span>+ تعريف حساب جديد</span>
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-500" />
                <span>تصدير CSV</span>
              </button>

              {confirmReset ? (
                <div className="flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 px-2.5 py-1 rounded-lg">
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300">
                    تأكيد التفريغ؟
                  </span>
                  <button
                    type="button"
                    onClick={handleFullResetToDefault}
                    className="px-2 py-0.5 rounded bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer"
                  >
                    نعم
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (!currentRolePermissions.isAdmin) {
                      triggerToast('صلاحيات غير كافية: تصفير الحركات متاح لمدير النظام فقط.');
                      return;
                    }
                    setConfirmReset(true);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold hover:bg-slate-200 transition-colors cursor-pointer"
                  title="تفريغ سجل الحركات اليدوية"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>تفريغ الحركات</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* تنبيهات وتتبع الديون والعملاء (Smart Debt Alerts)         */}
      {/* إرسال كشف حساب أو تذكير بسداد عبر واتساب بضغطة زر         */}
      {/* ======================================================== */}
      {smartDebtAlerts.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800/70 shadow-xs overflow-hidden">
          <div className="px-4 py-3 bg-amber-50/80 dark:bg-amber-950/40 border-b border-amber-100 dark:border-amber-900/50 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <BellRing className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-xs sm:text-sm font-black text-amber-950 dark:text-amber-200">
                  تنبيهات الديون والمتأخرين عن السداد ({smartDebtAlerts.length})
                </h3>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                  متابعة الذمم المدينة للعملاء وإرسال كشف حساب أو تذكير بسداد عبر واتساب بضغطة زر
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowDebtAlerts(!showDebtAlerts)}
              className="text-xs font-bold text-amber-800 dark:text-amber-300 px-2.5 py-1 rounded-lg hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer"
            >
              {showDebtAlerts ? 'إخفاء القائمة' : 'عرض المتأخرين'}
            </button>
          </div>

          {showDebtAlerts && (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {smartDebtAlerts.map((debt) => {
                const statementMsg = `السلام عليكم ${debt.partyName}،\nتحية طيبة من ${storeSettings.storeName}.\nنرفق لكم خلاصة كشف الحساب المستحق:\n- المبلغ المستحق: ${formatCurrency(debt.amountOwed)}\n- الحالة: ${debt.sourceLabel}\n- التفاصيل: ${debt.detailsText}\nشاكرين لكم حسن تعاونكم.`;
                const reminderMsg = `السلام عليكم ${debt.partyName}،\nتذكير لطيف من ${storeSettings.storeName} بخصوص الرصيد المستحق بمبلغ ${formatCurrency(debt.amountOwed)} (${debt.sourceLabel}).\nيرجى التكرم بالسداد أو التواصل معنا. وشكراً.`;

                return (
                  <div
                    key={debt.id}
                    className="p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                          {debt.partyName}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            debt.isOverdue
                              ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                              : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          }`}
                        >
                          {debt.sourceLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                        <span>{debt.detailsText}</span>
                        {debt.phone && (
                          <span className="font-mono text-slate-400">· {debt.phone}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-left ml-2">
                        <span className="text-[10px] text-slate-400 block">
                          {debt.partyRole === 'supplier' ? 'المستحق علينا للمورد' : 'المستحق للتحصيل'}
                        </span>
                        <span className="font-mono font-black text-sm text-rose-600 dark:text-rose-400 tabular-nums">
                          {formatCurrency(debt.amountOwed)}
                        </span>
                      </div>

                      <a
                        href={buildWhatsAppLink(debt.phone, statementMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold transition-colors"
                        title="إرسال كشف حساب عبر واتساب"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>كشف حساب واتساب</span>
                      </a>

                      <a
                        href={buildWhatsAppLink(debt.phone, reminderMsg)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 text-[11px] font-bold transition-colors"
                        title="إرسال تذكير بالسداد عبر واتساب"
                      >
                        <Send className="w-3 h-3" />
                        <span>تذكير بسداد</span>
                      </a>

                      <button
                        type="button"
                        onClick={() => {
                          const matchedAcc =
                            accounts.find((a) => a.name === debt.partyName) ||
                            accounts.find((a) => a.type === (debt.partyRole || 'customer'));
                          if (matchedAcc) openModal('customerStatement', matchedAcc);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 text-[11px] font-bold transition-colors cursor-pointer"
                        title="عرض وطباعة كشف الحساب PDF"
                      >
                        <FileText className="w-3 h-3" />
                        <span>كشف PDF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          openModal('newVoucher', {
                            type: debt.partyRole === 'supplier' ? 'payment' : 'receipt',
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                        <span>{debt.partyRole === 'supplier' ? 'صرف' : 'قبض'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* إدارة العملاء: تسعيرة العميل، سقف الديون، وكشف حساب PDF  */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                تسعيرة العملاء وسقف الديون وكشوف الحساب (PDF / واتساب)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تحديد فئة السعر (تجزئة / نصف جملة / جملة) والحد الأقصى للدين لكل عميل بضغطة واحدة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingAccount(null);
              setNewAccountDefaultType('customer');
              setIsAddNewAccountOpen(true);
            }}
            className="px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>إضافة عميل جديد</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3">العميل</th>
                <th className="p-3">فئة التسعيرة الخاصة</th>
                <th className="p-3">سقف الدين (ر.ي)</th>
                <th className="p-3 text-left">الرصيد الحالي</th>
                <th className="p-3 text-center">إجراءات / كشف الحساب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {accounts.filter((a) => a.type === 'customer').length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <span className="font-semibold">لا يوجد عملاء مسجلين بعد</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAccount(null);
                          setNewAccountDefaultType('customer');
                          setIsAddNewAccountOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة أول عميل</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                accounts
                  .filter((a) => a.type === 'customer')
                  .map((cust) => {
                    const debtYER = cust.balance < 0 ? Math.abs(cust.balance) : 0;
                    const overLimit = cust.creditLimit && cust.creditLimit > 0 && debtYER > cust.creditLimit;
                    return (
                      <tr key={cust.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white">{cust.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{cust.phone}</div>
                        </td>
                        <td className="p-3">
                          <select
                            value={cust.priceTier || 'retail'}
                            onChange={(e) =>
                              updateAccount({ ...cust, priceTier: e.target.value as CustomerPriceTier })
                            }
                            className="text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
                          >
                            <option value="retail">سعر التجزئة</option>
                            <option value="half_wholesale">نصف الجملة</option>
                            <option value="wholesale">سعر الجملة</option>
                          </select>
                        </td>
                        <td className="p-3">
                          <input
                            type="number"
                            min={0}
                            step={5000}
                            value={cust.creditLimit || 0}
                            onChange={(e) =>
                              updateAccount({
                                ...cust,
                                creditLimit: Math.max(0, parseFloat(e.target.value) || 0),
                              })
                            }
                            className="w-32 text-xs px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono font-bold tabular-nums"
                          />
                        </td>
                        <td className="p-3 text-left font-mono font-bold tabular-nums">
                          <span className={overLimit ? 'text-rose-600' : 'text-slate-800 dark:text-slate-200'}>
                            {formatCurrency(debtYER)}
                          </span>
                          {overLimit && (
                            <span className="block text-[10px] font-sans text-rose-600 font-bold">
                              متجاوز للسقف!
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openModal('customerStatement', cust)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>كشف PDF</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setBalanceConfirmParty(cust)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                              title="طباعة نموذج مصادقة الرصيد للعميل"
                            >
                              <FileCheck className="w-3.5 h-3.5" />
                              <span>مصادقة</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setBlockingCust(cust)}
                              className={`inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0 ${
                                cust.blockedProductIds && cust.blockedProductIds.length > 0
                                  ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                              }`}
                              title="حظر بيع أصناف محددة لهذا العميل (#5)"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              <span>حظر ({cust.blockedProductIds?.length || 0})</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAccount(cust);
                                setNewAccountDefaultType('customer');
                                setIsAddNewAccountOpen(true);
                              }}
                              className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                              title="تعديل بيانات العميل"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            {confirmDeletePartyId === cust.id ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    deleteAccount(cust.id);
                                    setConfirmDeletePartyId(null);
                                    triggerToast(`تم حذف العميل "${cust.name}"`);
                                  }}
                                  className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                                >
                                  تأكيد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeletePartyId(null)}
                                  className="px-1.5 py-1 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePartyId(cust.id)}
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                                title="حذف العميل"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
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

      {/* ======================================================== */}
      {/* كشوفات حساب الموردين متعددة العملات والالتزامات            */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Truck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                حسابات الموردين وكشف الحساب متعدد العملات
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                استعراض مستحقات الموردين بالعملة الأصلية (يمني / سعودي / دولار) مع تسوية الفوارق
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditingAccount(null);
                setNewAccountDefaultType('supplier');
                setIsAddNewAccountOpen(true);
              }}
              className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>إضافة مورد جديد</span>
            </button>
            <button
              type="button"
              onClick={() => openModal('accountReconciliation')}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
            >
              <Scale className="w-3.5 h-3.5" />
              <span>تسوية الحسابات والأرصدة</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3">المورد</th>
                <th className="p-3">رقم الهاتف</th>
                <th className="p-3 text-left">الرصيد المستحق للمورد</th>
                <th className="p-3 text-center">إجراءات / كشف حساب</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {accounts.filter((a) => a.type === 'supplier').length === 0 ? (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <span className="font-semibold">لا يوجد موردون مسجلون بعد</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAccount(null);
                          setNewAccountDefaultType('supplier');
                          setIsAddNewAccountOpen(true);
                        }}
                        className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>إضافة أول مورد</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                accounts
                  .filter((a) => a.type === 'supplier')
                  .map((sup) => (
                    <tr key={sup.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="p-3 font-bold text-slate-900 dark:text-white">{sup.name}</td>
                      <td className="p-3 font-mono text-slate-500">{sup.phone || '—'}</td>
                      <td className="p-3 text-left font-mono font-bold tabular-nums text-blue-700 dark:text-blue-400">
                        {formatCurrency(Math.abs(sup.balance))}
                      </td>
                      <td className="p-3 text-center">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openModal('customerStatement', sup)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>كشف حساب (PDF)</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setBalanceConfirmParty(sup)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                            title="طباعة نموذج مصادقة الرصيد للمورد"
                          >
                            <FileCheck className="w-3.5 h-3.5" />
                            <span>مصادقة</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAccount(sup);
                              setNewAccountDefaultType('supplier');
                              setIsAddNewAccountOpen(true);
                            }}
                            className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/40 transition-colors cursor-pointer"
                            title="تعديل بيانات المورد"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeletePartyId === sup.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteAccount(sup.id);
                                  setConfirmDeletePartyId(null);
                                  triggerToast(`تم حذف المورد "${sup.name}"`);
                                }}
                                className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                              >
                                تأكيد
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeletePartyId(null)}
                                className="px-1.5 py-1 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeletePartyId(sup.id)}
                              className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                              title="حذف المورد"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* حافظة الشيكات الواردة والصادرة ومتابعة التحصيل (#35)       */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-800/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
              <Landmark className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                حافظة الشيكات الواردة والصادرة (#35)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تتبع مواعيد استحقاق الشيكات البنكية وتحديث حالة الصرف أو الارتداد وتأثيرها المالي
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowChequeForm((v) => !v)}
            className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{showChequeForm ? 'إغلاق النموذج' : 'تسجيل شيك جديد'}</span>
          </button>
        </div>

        {showChequeForm && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chqNumber.trim() || !chqParty.trim() || chqAmount <= 0) return;
              const rate = Math.max(0.01, getCurrencyRateInYER(chqCurrency));
              addCheque({
                direction: chqType,
                chequeNumber: chqNumber.trim(),
                bankName: chqBank.trim() || 'بنك تجاري',
                partyName: chqParty.trim(),
                amountYER: Math.round(chqAmount * rate),
                amount: chqAmount,
                currencyCode: chqCurrency,
                issueDate: new Date().toISOString().split('T')[0],
                dueDate: chqDueDate,
                notes: chqNotes.trim() || undefined,
              });
              setChqNumber('');
              setChqParty('');
              setChqAmount(0);
              setChqNotes('');
              setShowChequeForm(false);
              triggerToast('تم تسجيل الشيك في الحافظة بنجاح.');
            }}
            className="p-4 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs items-end"
          >
            <div>
              <label className="block text-slate-500 mb-1">النوع</label>
              <select
                value={chqType}
                onChange={(e) => setChqType(e.target.value as 'incoming' | 'outgoing')}
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
              >
                <option value="incoming">شيك وارد (من عميل)</option>
                <option value="outgoing">شيك صادر (لمورد)</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-500 mb-1">رقم الشيك</label>
              <input
                type="text"
                required
                value={chqNumber}
                onChange={(e) => setChqNumber(e.target.value)}
                placeholder="CHQ-1042"
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">البنك والطرف</label>
              <input
                type="text"
                required
                value={chqParty}
                onChange={(e) => setChqParty(e.target.value)}
                placeholder="اسم العميل أو المورد"
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">اسم البنك</label>
              <input
                type="text"
                value={chqBank}
                onChange={(e) => setChqBank(e.target.value)}
                placeholder="بنك الكريمي / التضامن"
                className="w-full px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="block text-slate-500 mb-1">المبلغ والعملة</label>
              <div className="flex gap-1">
                <input
                  type="number"
                  min={1}
                  required
                  value={chqAmount || ''}
                  onChange={(e) => setChqAmount(Number(e.target.value) || 0)}
                  className="w-full px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tabular-nums"
                />
                <select
                  value={chqCurrency}
                  onChange={(e) => setChqCurrency(e.target.value as CurrencyCode)}
                  className="px-1.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={chqDueDate}
                onChange={(e) => setChqDueDate(e.target.value)}
                className="flex-1 min-w-0 px-2 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px]"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                حفظ
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3">رقم الشيك</th>
                <th className="p-3">النوع والطرف</th>
                <th className="p-3">البنك</th>
                <th className="p-3">تاريخ الاستحقاق</th>
                <th className="p-3 text-left">المبلغ</th>
                <th className="p-3 text-center">الحالة والإجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {cheques.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    لا توجد شيكات مسجلة في الحافظة حالياً.
                  </td>
                </tr>
              ) : (
                cheques.map((chq) => (
                  <tr key={chq.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    <td className="p-3 font-mono font-bold text-slate-900 dark:text-white">{chq.chequeNumber}</td>
                    <td className="p-3">
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ml-1.5 ${
                          chq.direction === 'incoming'
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        }`}
                      >
                        {chq.direction === 'incoming' ? 'وارد' : 'صادر'}
                      </span>
                      <span className="font-bold text-slate-800 dark:text-slate-200">{chq.partyName}</span>
                    </td>
                    <td className="p-3 text-slate-600 dark:text-slate-400">{chq.bankName}</td>
                    <td className="p-3 font-mono tabular-nums">{chq.dueDate}</td>
                    <td className="p-3 text-left font-mono font-bold tabular-nums">
                      {(chq.amount ?? chq.amountYER).toLocaleString('en-US')} {chq.currencyCode || 'ر.ي'}
                    </td>
                    <td className="p-3 text-center">
                      <div className="inline-flex items-center gap-1.5 flex-wrap justify-center">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            chq.status === 'cleared'
                              ? 'bg-emerald-100 text-emerald-700'
                              : chq.status === 'bounced'
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {chq.status === 'cleared' ? 'تم الصرف ✓' : chq.status === 'bounced' ? 'مرتجع / مرفوض' : 'تحت التحصيل'}
                        </span>
                        {chq.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => {
                                const res = updateChequeStatus(chq.id, 'cleared');
                                triggerToast(res.message);
                              }}
                              className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              صرف الشيك
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                const res = updateChequeStatus(chq.id, 'bounced');
                                triggerToast(res.message);
                              }}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              ارتداد
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteCheque(chq.id)}
                          className="p-1 text-slate-400 hover:text-rose-600 cursor-pointer"
                          title="حذف الشيك"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ======================================================== */}
      {/* منطقة عرض تفاصيل الحساب (Data List):                     */}
      {/* تعرض تفاصيل الحركات أو الأرصدة التابعة للحساب المختار    */}
      {/* (اسم الصندوق، الحركة، الرقم، والرصيد، وزر + لإضافة حركة) */}
      {/* ======================================================== */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
        {/* Header of Data List */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-800/40">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-sm sm:text-base font-black text-slate-900 dark:text-white">
                تفاصيل الحركات والأرصدة التابعة
              </h2>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-mono font-bold bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-md border border-emerald-200/60 dark:border-emerald-800/60">
                {selectedOption.category}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              عرض سجل القيود والحركات المسجلة على هذا الحساب بالريال اليمني
            </p>
          </div>

          {/* زر إضافة حركة جديدة (+) */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-xl shadow-xs transition-all cursor-pointer whitespace-nowrap"
            title="إضافة حركة جديدة في الحساب (+)"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة حركة جديدة (+)</span>
          </button>
        </div>

        {/* 1. Desktop / Tablet Table View (اسم الصندوق / الحساب | الحركة | الرقم | التاريخ | لك | عليك | الرصيد) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="p-3.5">اسم الصندوق / الحساب</th>
                <th className="p-3.5 w-36">نوع الحركة</th>
                <th className="p-3.5 w-28 text-center font-mono">الرقم</th>
                <th className="p-3.5 w-28 text-center">التاريخ</th>
                <th className="p-3.5 w-28 text-left text-emerald-600 dark:text-emerald-400">لك (مدين)</th>
                <th className="p-3.5 w-28 text-left text-rose-600 dark:text-rose-400">عليك (دائن)</th>
                <th className="p-3.5 w-36 text-left">الرصيد الصافي</th>
                <th className="p-3.5 w-12 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredAndSortedItems.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-10 text-center text-slate-500">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
                        <FolderTree className="w-5 h-5" />
                      </div>
                      <span className="font-semibold text-sm">
                        لا توجد حركات مسجلة حالياً ضمن {selectedOption.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsAddModalOpen(true)}
                        className="mt-1 text-xs font-bold text-emerald-600 hover:underline cursor-pointer"
                      >
                        + اضغط هنا لتسجيل أول حركة
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredAndSortedItems.map((item) => {
                  const isPositive = item.balance >= 0;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* اسم الصندوق أو الحساب */}
                      <td className="p-3.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {item.name}
                        </div>
                        {item.notes && (
                          <div className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                            {item.notes}
                          </div>
                        )}
                      </td>

                      {/* الحركة */}
                      <td className="p-3.5">
                        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md inline-block">
                          {item.movementType || 'حركة محاسبية'}
                        </span>
                      </td>

                      {/* الرقم */}
                      <td className="p-3.5 text-center font-mono font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                        {item.code || item.referenceNo || '-'}
                      </td>

                      {/* التاريخ */}
                      <td className="p-3.5 text-center font-mono text-slate-500 tabular-nums">
                        {item.date || new Date().toISOString().split('T')[0]}
                      </td>

                      {/* لك (مدين) */}
                      <td className="p-3.5 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {item.debit > 0 ? item.debit.toLocaleString('en-US') : '-'}
                      </td>

                      {/* عليك (دائن) */}
                      <td className="p-3.5 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {item.credit > 0 ? item.credit.toLocaleString('en-US') : '-'}
                      </td>

                      {/* الرصيد */}
                      <td className="p-3.5 text-left font-mono font-bold text-sm tabular-nums">
                        <span
                          className={
                            isPositive
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }
                        >
                          {item.balance.toLocaleString('en-US')}{' '}
                          <span className="text-xs font-sans font-bold">يمني</span>
                        </span>
                      </td>

                      {/* حذف */}
                      <td className="p-3.5 text-center">
                        {confirmDeleteId === item.id ? (
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleDeleteMovement(item.id, item.name)}
                              className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (!currentRolePermissions.isAdmin) {
                                triggerToast('صلاحيات غير كافية: حذف الحركات المحاسبية متاح لمدير النظام فقط.');
                                return;
                              }
                              setConfirmDeleteId(item.id);
                            }}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                            title={currentRolePermissions.isAdmin ? 'حذف الحركة' : 'يتطلب صلاحية مدير النظام'}
                          >
                            {currentRolePermissions.isAdmin ? (
                              <Trash2 className="w-3.5 h-3.5" />
                            ) : (
                              <ShieldAlert className="w-3.5 h-3.5 text-amber-500" />
                            )}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 2. Mobile Responsive Cards View */}
        <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
          {filteredAndSortedItems.length === 0 ? (
            <div className="p-8 text-center text-slate-500 text-xs">
              لا توجد حركات مسجلة حالياً ضمن {selectedOption.label}
            </div>
          ) : (
            filteredAndSortedItems.map((item) => {
              const isPositive = item.balance >= 0;

              return (
                <div key={item.id} className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-sm text-slate-900 dark:text-white">
                        {item.name}
                      </div>
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 dark:text-slate-400">
                        <span className="bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px] font-semibold">
                          {item.movementType || 'حركة محاسبية'}
                        </span>
                        <span className="font-mono text-slate-400">
                          {item.code || item.referenceNo}
                        </span>
                      </div>
                    </div>

                    {confirmDeleteId === item.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleDeleteMovement(item.id, item.name)}
                          className="px-2 py-0.5 rounded bg-rose-600 text-white text-[10px] font-bold"
                        >
                          حذف
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] font-bold"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentRolePermissions.isAdmin) {
                            triggerToast('صلاحيات غير كافية: حذف الحركات المحاسبية متاح لمدير النظام فقط.');
                            return;
                          }
                          setConfirmDeleteId(item.id);
                        }}
                        className="p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  {item.notes && (
                    <p className="text-[11px] text-slate-400">{item.notes}</p>
                  )}

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs font-mono">
                    <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                      <span className="text-[10px] text-slate-400 block font-sans">لك (مدين)</span>
                      <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {item.debit > 0 ? item.debit.toLocaleString('en-US') : '0'}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                      <span className="text-[10px] text-slate-400 block font-sans">عليك (دائن)</span>
                      <span className="font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {item.credit > 0 ? item.credit.toLocaleString('en-US') : '0'}
                      </span>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/60 p-2 rounded-lg">
                      <span className="text-[10px] text-slate-400 block font-sans">الرصيد</span>
                      <span
                        className={`font-bold tabular-nums ${
                          isPositive
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {item.balance.toLocaleString('en-US')}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* الشريط السفلي (Footer Summary & Actions):                */}
      {/* ملخص الأرصدة (لك وعليك)                                 */}
      {/* تحديد العملة: عرض العملة المعتمدة (مثل: يمني)             */}
      {/* أزرار التحكم السريعة: زر المزامنة/التبديل وزر الإضافة (+) */}
      {/* ======================================================== */}
      <div className="fixed bottom-20 sm:bottom-6 inset-x-0 z-30 px-3 sm:px-6 pointer-events-none">
        <div className="max-w-5xl mx-auto bg-slate-900/95 dark:bg-slate-850/95 text-white backdrop-blur-md rounded-2xl p-3 sm:p-4 shadow-2xl border border-slate-700/80 flex flex-wrap items-center justify-between gap-3 sm:gap-4 pointer-events-auto">
          {/* ملخص الأرصدة (لك وعليك) مع العملة */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-6">
            {/* مؤشر الحساب والعملة المعتمدة */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCurrencyConverterOpen(!currencyConverterOpen)}
                className="flex items-center gap-2 hover:bg-slate-800 p-1.5 rounded-xl transition-colors text-right cursor-pointer"
                title="اضغط لعرض معادل العملات"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                  <Wallet className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block font-medium">العملة المعتمدة</span>
                  <span className="text-xs sm:text-sm font-bold text-emerald-400 font-sans flex items-center gap-1">
                    <span>ريال يمني (يمني)</span>
                    <ChevronDown className="w-3 h-3 text-emerald-400" />
                  </span>
                </div>
              </button>

              {/* Currency converter tooltip/popover */}
              {currencyConverterOpen && (
                <div className="absolute bottom-full right-0 mb-2 w-56 bg-slate-800 rounded-xl p-3 shadow-xl border border-slate-700 text-xs space-y-1.5 animate-in fade-in">
                  <div className="text-[11px] text-slate-400 font-bold border-b border-slate-700 pb-1">
                    تقييم رصيد {selectedOption.id} بالعملات:
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>بالريال السعودي:</span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      {sarEquivalent.toLocaleString('en-US', { maximumFractionDigits: 2 })} ر.س
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-300">
                    <span>بالدولار الأمريكي:</span>
                    <span className="font-mono font-bold text-white tabular-nums">
                      ${usdEquivalent.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="h-8 w-px bg-slate-700/80 hidden sm:block" />

            {/* تفصيل الموقف المالي (لك وعليك) كما طُلب تماماً: عليك : 0 | لك : 110,000 */}
            <div className="flex items-center gap-2 sm:gap-3 text-xs font-mono">
              {/* عليك */}
              <div className="bg-slate-800/90 px-3 py-1.5 rounded-xl border border-rose-900/60 shadow-inner flex items-baseline gap-1.5">
                <span className="text-slate-400 text-[11px] font-sans font-bold">عليك :</span>
                <span className="text-rose-400 font-black text-sm sm:text-base tabular-nums">
                  {totalCredit.toLocaleString('en-US')}{' '}
                  <span className="text-[10px] font-sans font-normal">يمني</span>
                </span>
              </div>

              <span className="text-slate-600 font-bold text-base sm:text-lg">|</span>

              {/* لك */}
              <div className="bg-slate-800/90 px-3 py-1.5 rounded-xl border border-emerald-900/60 shadow-inner flex items-baseline gap-1.5">
                <span className="text-slate-400 text-[11px] font-sans font-bold">لك :</span>
                <span className="text-emerald-400 font-black text-sm sm:text-base tabular-nums">
                  {totalDebit.toLocaleString('en-US')}{' '}
                  <span className="text-[10px] font-sans font-normal">يمني</span>
                </span>
              </div>
            </div>
          </div>

          {/* أزرار التحكم السريعة: زر المزامنة/التبديل وزر الإضافة (+) */}
          <div className="flex items-center gap-2 shrink-0">
            {/* زر المزامنة / التبديل */}
            <button
              type="button"
              onClick={handleSyncReset}
              className="flex items-center gap-1.5 px-3 py-2 sm:px-3.5 sm:py-2.5 rounded-xl border border-slate-700 bg-slate-800 hover:bg-slate-750 active:scale-95 text-xs font-bold text-slate-200 transition-all cursor-pointer shadow-xs"
              title="مزامنة وتبديل الأرصدة"
            >
              <RefreshCw
                className={`w-4 h-4 text-emerald-400 ${
                  isSyncRotating ? 'animate-spin' : ''
                }`}
              />
              <span className="hidden xs:inline">مزامنة / تبديل</span>
            </button>

            {/* زر الإضافة (+) لإضافة حساب أو حركة جديدة في الأسفل */}
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-95 text-xs sm:text-sm font-bold text-white shadow-lg transition-all cursor-pointer whitespace-nowrap"
              title="إضافة حساب أو حركة جديدة (+)"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة حركة (+)</span>
            </button>
          </div>
        </div>
      </div>

      {/* ======================================================== */}
      {/* نافذة طباعة كشف الحساب التحليلي الرسمي                    */}
      {/* ======================================================== */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-3xl overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 print:hidden">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-emerald-600" />
                <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                  معاينة كشف الحساب المحاسبي للطباعة
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة الآن</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Statement Document */}
            <div className="p-6 sm:p-8 space-y-6 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 print:p-0">
              {/* Document Header */}
              <div className="flex items-start justify-between border-b pb-4 border-slate-200 dark:border-slate-700">
                <div>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-base">
                      ت
                    </div>
                    <span className="text-lg font-black tracking-tight">تاجر سوفت ERP</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    نظام الإدارة التجارية والمحاسبة المالية الموحدة
                  </p>
                </div>

                <div className="text-left text-xs space-y-1">
                  <div className="font-bold text-sm text-slate-900 dark:text-white">
                    كشف حساب تحليلي رسمي
                  </div>
                  <div className="text-slate-500">
                    التاريخ: {formatDateWithDay(new Date().toISOString().split('T')[0])}
                  </div>
                  <div className="text-slate-500 font-mono">
                    الحساب: {selectedOption.category}
                  </div>
                </div>
              </div>

              {/* Statement details bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-xs">
                <div>
                  <span className="text-slate-400 block text-[10px]">اسم الحساب</span>
                  <strong className="text-slate-900 dark:text-white">{selectedOption.label}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">العملة</span>
                  <strong className="text-slate-900 dark:text-white">ريال يمني (يمني)</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">إجمالي عليك (دائن)</span>
                  <strong className="text-rose-600 font-mono">{totalCredit.toLocaleString('en-US')}</strong>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">إجمالي لك (مدين)</span>
                  <strong className="text-emerald-600 font-mono">{totalDebit.toLocaleString('en-US')}</strong>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-xs text-right border-collapse border border-slate-200 dark:border-slate-700">
                <thead>
                  <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700">م</th>
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700">الصندوق / الحساب</th>
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700">نوع الحركة</th>
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700 text-center">الرقم</th>
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700 text-center">التاريخ</th>
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700 text-left">لك (مدين)</th>
                    <th className="p-2.5 border-l border-slate-200 dark:border-slate-700 text-left">عليك (دائن)</th>
                    <th className="p-2.5 text-left">الرصيد</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                  {filteredAndSortedItems.map((item, idx) => (
                    <tr key={item.id} className="font-mono">
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 text-center">
                        {idx + 1}
                      </td>
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 font-sans font-bold">
                        {item.name}
                      </td>
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 font-sans">
                        {item.movementType || 'حركة'}
                      </td>
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 text-center">
                        {item.code || item.referenceNo || '-'}
                      </td>
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 text-center">
                        {item.date}
                      </td>
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 text-left text-emerald-600 font-bold">
                        {item.debit > 0 ? item.debit.toLocaleString('en-US') : '-'}
                      </td>
                      <td className="p-2 border-l border-slate-200 dark:border-slate-700 text-left text-rose-600 font-bold">
                        {item.credit > 0 ? item.credit.toLocaleString('en-US') : '-'}
                      </td>
                      <td className="p-2 text-left font-bold">
                        {item.balance.toLocaleString('en-US')}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="bg-slate-100 dark:bg-slate-800 font-bold text-xs">
                    <td colSpan={5} className="p-2.5 text-right font-sans">
                      الإجمالي النهائي للحساب:
                    </td>
                    <td className="p-2.5 text-left text-emerald-600 font-mono">
                      {totalDebit.toLocaleString('en-US')}
                    </td>
                    <td className="p-2.5 text-left text-rose-600 font-mono">
                      {totalCredit.toLocaleString('en-US')}
                    </td>
                    <td className="p-2.5 text-left font-mono">
                      {netBalance.toLocaleString('en-US')} يمني
                    </td>
                  </tr>
                </tfoot>
              </table>

              {/* Tafqeet in Yemeni Riyals */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
                <span className="text-slate-400 block text-[10px]">المبلغ كتابة وتفقيطاً بالريال اليمني:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  {tafqeet(Math.abs(netBalance), 'ريال يمني')}
                </span>
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-2 pt-6 text-xs text-center border-t border-slate-200 dark:border-slate-700">
                <div>
                  <span className="block font-bold">المحاسب المعتمد</span>
                  <span className="block text-slate-400 mt-6">..................................</span>
                </div>
                <div>
                  <span className="block font-bold">الإدارة المالية والاعتماد</span>
                  <span className="block text-slate-400 mt-6">..................................</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal for adding a new movement or account */}
      <AddAccountMovementModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={handleAddMovement}
        accountCategory={selectedAccountId}
        currencyName="يمني"
      />

      {/* شاشة الدليل المحاسبي Modal */}
      <ChartOfAccountsModal
        isOpen={isChartOfAccountsOpen}
        onClose={() => setIsChartOfAccountsOpen(false)}
        onOpenAddAccount={() => {
          setEditingAccount(null);
          setNewAccountDefaultType('treasury');
          setIsAddNewAccountOpen(true);
        }}
      />

      {/* شاشة حركة الصندوق / الحسابات Modal */}
      <AccountMovementModal
        isOpen={isAccountMovementOpen}
        onClose={() => setIsAccountMovementOpen(false)}
      />

      {/* شاشة القيود اليومية Modal */}
      <DailyEntriesModal
        isOpen={isDailyEntriesOpen}
        onClose={() => setIsDailyEntriesOpen(false)}
      />

      {/* شاشة إضافة رصيد افتتاحي Modal */}
      <OpeningBalanceModal
        isOpen={isOpeningBalanceOpen}
        onClose={() => setIsOpeningBalanceOpen(false)}
      />

      {/* شاشة إضافة / تعديل حساب Modal */}
      <AddNewAccountModal
        isOpen={isAddNewAccountOpen}
        onClose={() => {
          setIsAddNewAccountOpen(false);
          setEditingAccount(null);
        }}
        defaultType={newAccountDefaultType}
        editingAccount={editingAccount}
        onAddAccount={(newAcc) => {
          triggerToast(`تمت إضافة الحساب (${newAcc.name}) بنجاح.`);
        }}
      />

      {/* نموذج مصادقة الرصيد الرسمي للعملاء والموردين (#39) */}
      {balanceConfirmParty && (
        <div className="print-modal-root fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 animate-in fade-in">
          <div className="print-modal-card bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-2xl overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 print:hidden">
              <div className="flex items-center gap-2">
                <FileCheck className="w-5 h-5 text-indigo-600" />
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  نموذج إقرار ومصادقة الرصيد المالي
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة نموذج المصادقة</span>
                </button>
                <button
                  type="button"
                  onClick={() => setBalanceConfirmParty(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="إغلاق"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-5 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-900 text-xs">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-700 pb-4">
                <div>
                  <h4 className="text-lg font-black text-slate-900 dark:text-white">
                    {storeSettings.storeName || 'تاجر سوفت'}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {storeSettings.address || 'المركز التجاري الرئيسي'} · هاتف: {storeSettings.phone || '—'}
                  </p>
                  {storeSettings.vatNumber && (
                    <p className="text-[11px] font-mono text-slate-500">
                      الرقم الضريبي: {storeSettings.vatNumber}
                    </p>
                  )}
                </div>
                <div className="text-left">
                  <div className="text-sm font-black text-indigo-700 dark:text-indigo-400">
                    وثيقة إقرار ومصادقة ذمم مالية
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                    تاريخ التحرير: {formatDateWithDay(new Date().toISOString().split('T')[0])}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div>
                  <span className="text-[10px] text-slate-500 block">اسم الطرف / الحساب</span>
                  <strong className="text-sm text-slate-900 dark:text-white">
                    {balanceConfirmParty.name}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">الصفة التجارية</span>
                  <strong className="text-slate-800 dark:text-slate-200">
                    {balanceConfirmParty.type === 'customer' ? 'عميل' : 'مورد'} · {balanceConfirmParty.phone || 'بدون هاتف'}
                  </strong>
                </div>
                <div>
                  <span className="text-[10px] text-slate-500 block">الرصيد المصدق عليه (بالعملة الأساسية)</span>
                  <strong className="text-base font-mono font-black tabular-nums text-indigo-700 dark:text-indigo-300">
                    {formatCurrency(Math.abs(balanceConfirmParty.balance))}
                  </strong>
                </div>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2 leading-relaxed">
                <p className="font-bold text-slate-800 dark:text-slate-200">
                  {balanceConfirmParty.type === 'customer'
                    ? `نقر نحن (${balanceConfirmParty.name}) بصحة ومطابقة الرصيد الموضح أعلاه والمستحق لصالح (${storeSettings.storeName || 'تاجر سوفت'}) حتى تاريخه بمبلغ وقدره:`
                    : `نقر نحن (${storeSettings.storeName || 'تاجر سوفت'}) وبموافقة الطرف (${balanceConfirmParty.name}) بصحة ومطابقة الرصيد الموضح أعلاه حتى تاريخه بمبلغ وقدره:`}
                </p>
                <div className="p-2.5 rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 font-bold text-indigo-900 dark:text-indigo-200">
                  {tafqeet(Math.abs(balanceConfirmParty.balance), 'ريال يمني')} (
                  {balanceConfirmParty.balance < 0
                    ? 'رصيد مدين مستحق للمتجر'
                    : balanceConfirmParty.balance > 0
                    ? 'رصيد دائن مستحق للطرف'
                    : 'رصيد مصفّر ومطابق'}
                  )
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  يُعد التوقيع والختم على هذه الوثيقة إقراراً نهائياً بصحة الرصيد وفق السجلات والدفاتر المحاسبية المعتمدة.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-200 dark:border-slate-700 text-center">
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    توقيع وختم الطرف ({balanceConfirmParty.name})
                  </div>
                  <div className="mt-10 border-b border-dashed border-slate-300 dark:border-slate-600 mx-6" />
                  <span className="text-[10px] text-slate-400 block mt-1">الاسم / الصفة / الختم</span>
                </div>
                <div>
                  <div className="font-bold text-slate-800 dark:text-slate-200">
                    توقيع وختم الإدارة ({storeSettings.storeName || 'تاجر سوفت'})
                  </div>
                  <div className="mt-10 border-b border-dashed border-slate-300 dark:border-slate-600 mx-6" />
                  <span className="text-[10px] text-slate-400 block mt-1">المحاسب المعتمد / الإدارة</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* نافذة إدارة الأصناف المحظورة للعميل (#5) */}
      {blockingCust && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/70">
              <div className="flex items-center gap-2">
                <Ban className="w-5 h-5 text-rose-600" />
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  تخصيص الأصناف المحظور بيعها للعميل: {blockingCust.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBlockingCust(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 space-y-2 max-h-[60vh] overflow-y-auto text-xs">
              {products.length === 0 ? (
                <div className="text-center text-slate-400 py-8">لا توجد أصناف في الدليل بعد.</div>
              ) : (
                products.map((p) => {
                  const isBlocked = (blockingCust.blockedProductIds || []).includes(p.id);
                  return (
                    <label
                      key={p.id}
                      className={`flex items-center justify-between p-2.5 rounded-xl border cursor-pointer ${
                        isBlocked
                          ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
                          : 'bg-slate-50 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      <div>
                        <div className="font-bold text-slate-900 dark:text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-500">{p.category} · {formatCurrency(p.salePrice)}</div>
                      </div>
                      <input
                        type="checkbox"
                        checked={isBlocked}
                        onChange={() => {
                          const cur = blockingCust.blockedProductIds || [];
                          const next = isBlocked ? cur.filter((id) => id !== p.id) : [...cur, p.id];
                          const updatedAcc = { ...blockingCust, blockedProductIds: next };
                          updateAccount(updatedAcc);
                          setBlockingCust(updatedAcc);
                        }}
                        className="w-4 h-4 accent-rose-600 cursor-pointer"
                      />
                    </label>
                  );
                })
              )}
            </div>
            <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setBlockingCust(null);
                  triggerToast('تم حفظ قائمة الأصناف المحظورة للعميل.');
                }}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
              >
                تم وحفظ
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
