import React, { useState, useMemo } from 'react';
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Warehouse as WarehouseIcon,
  Printer,
  ChevronRight,
  ChevronLeft,
  Calendar,
  FileSpreadsheet,
  Download,
  Search,
  Scale,
  Package,
  FileText,
  DollarSign,
  ArrowRightLeft,
  Layers,
  ArrowDownLeft,
  ArrowUpRight,
  Users,
  Building2,
  Filter,
  CheckCircle2,
  AlertCircle,
  RotateCcw,
  Boxes,
  PieChart,
  ShoppingBag,
  ShoppingCart,
  Receipt,
  Eye,
  X,
  Sparkles,
  FileDown,
  Send,
  Mail,
  AlertTriangle,
  Share2,
  Briefcase,
  Archive,
  RotateCw,
  Trash2,
  Plus,
  ToggleLeft,
  ToggleRight,
  Landmark,
  Target,
  Wifi,
  Laptop,
  ShieldCheck,
  History,
  Lock,
  Globe,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ProductItem, Warehouse, Invoice, Voucher, AccountParty, CurrencyCode, BranchRecord } from '../../types';
import { tafqeet, formatDateWithDay } from '../../utils/tafqeet';
import { shareProfessionalDocument, buildWhatsappShareHref, PdfSharePayload } from '../../utils/pdfShare';
import { exportFinancialReportToCsv } from '../../utils/settingsTools';
import {
  OfficialLetterheadBanner,
  OfficialSignoffFooter,
  ReadingModeButton,
} from '../OfficialTaxDocument';
import { DocumentViewButton } from '../DocumentViewButton';

// 14 Other Reports List metadata
interface ReportMeta {
  id: string;
  title: string;
  category: 'محاسبية' | 'مخزنية' | 'إدارية وتجارية';
  description: string;
  icon: React.ElementType;
  badge?: string;
  badgeColor?: string;
}

const ALL_14_REPORTS: ReportMeta[] = [
  {
    id: 'rep_stock_remaining',
    title: 'المخزن المتبقي',
    category: 'مخزنية',
    description: 'كشف بأرصدة البضائع المتبقية بالمستودعات وقيمتها الإجمالية بالتكلفة وسعر البيع',
    icon: Boxes,
    badge: 'مخزني',
    badgeColor: 'amber',
  },
  {
    id: 'rep_account_balances',
    title: 'أرصدة الحسابات',
    category: 'محاسبية',
    description: 'كشف مالي بأرصدة العملاء والموردين والصناديق والبنوك وتحديد الموقف (لك / عليك)',
    icon: Scale,
    badge: 'محاسبي',
    badgeColor: 'emerald',
  },
  {
    id: 'rep_item_profits',
    title: 'أرباح الأصناف',
    category: 'إدارية وتجارية',
    description: 'تحليل هامش الربح المحقق لكل صنف على حدة ونسبة الربحية من إجمالي المبيعات',
    icon: TrendingUp,
    badge: 'أرباح',
    badgeColor: 'emerald',
  },
  {
    id: 'rep_daily_operations',
    title: 'العمليات اليومية',
    category: 'إدارية وتجارية',
    description: 'سجل زمني لجميع فواتير وسندات وحركات اليوم مرتبة حسب التوقيت والمستخدم',
    icon: Calendar,
    badge: 'يومي',
    badgeColor: 'blue',
  },
  {
    id: 'rep_daily_journals',
    title: 'القيود اليومية',
    category: 'محاسبية',
    description: 'قيود اليومية المزدوجة المتوازنة (مدين ودائن) وإثبات الحركات بالنظام المحاسبي',
    icon: FileText,
    badge: 'دفتر الأستاذ',
    badgeColor: 'purple',
  },
  {
    id: 'rep_cash_flow',
    title: 'حركة الصندوق',
    category: 'محاسبية',
    description: 'تقرير المقبوضات والمدفوعات النقدية اللحظية لحسابات الخزينة المركزية والفروع',
    icon: ArrowDownLeft,
    badge: 'سيولة',
    badgeColor: 'emerald',
  },
  {
    id: 'rep_account_movements',
    title: 'حركة الحسابات',
    category: 'محاسبية',
    description: 'كشف حركة حساب تحليلي يوضح القيود والمراجع وتاريخ العمليات والرصيد التراكمي',
    icon: Layers,
    badge: 'كشف تفصيلي',
    badgeColor: 'slate',
  },
  {
    id: 'rep_category_totals',
    title: 'إجمالي التصنيفات',
    category: 'إدارية وتجارية',
    description: 'إحصائيات المبيعات والمخزون مقسمة بحسب فئات وأقسام المنتجات المختلفة',
    icon: PieChart,
    badge: 'تحليلي',
    badgeColor: 'indigo',
  },
  {
    id: 'rep_currency_rates',
    title: 'فوارق أسعار العملات',
    category: 'محاسبية',
    description: 'تقييم فوارق أسعار الصرف والأرباح/الخسائر الناتجة عن تذبذب الريال والعملات الأجنبية',
    icon: DollarSign,
    badge: 'عملات',
    badgeColor: 'sky',
  },
  {
    id: 'rep_working_capital',
    title: 'رأس المال العامل',
    category: 'إدارية وتجارية',
    description: 'مؤشر السيولة وحجم الأصول المتداولة مقارنة بالخصوم المتداولة للمؤسسة',
    icon: Building2,
    badge: 'مؤشر مالي',
    badgeColor: 'emerald',
  },
  {
    id: 'rep_profit_by_customer',
    title: 'الربح على مستوى العميل',
    category: 'إدارية وتجارية',
    description: 'تحليل حجم المشتريات وصافي الربح المحقق من كل عميل لترتيب العملاء الأكثر ربحية',
    icon: Users,
    badge: 'عملاء',
    badgeColor: 'purple',
  },
  {
    id: 'rep_sales_by_item',
    title: 'المبيعات حسب الصنف',
    category: 'إدارية وتجارية',
    description: 'الكميات المباعة وإجمالي عوائد المبيعات لكل صنف خلال الفترة المالية',
    icon: ShoppingBag,
    badge: 'مبيعات',
    badgeColor: 'blue',
  },
  {
    id: 'rep_purchases_by_item',
    title: 'المشتريات حسب الصنف',
    category: 'إدارية وتجارية',
    description: 'الكميات المشتراة وتكلفة الشراء والموردين المعتمدين لكل صنف',
    icon: ShoppingCart,
    badge: 'مشتريات',
    badgeColor: 'amber',
  },
  {
    id: 'rep_item_movement_details',
    title: 'تفاصيل حركة الأصناف',
    category: 'مخزنية',
    description: 'بطاقة صنف شاملة لسجل دخول وخروج البضاعة وتحويلاتها عبر كافة المستودعات',
    icon: ArrowRightLeft,
    badge: 'بطاقة صنف',
    badgeColor: 'sky',
  },
  {
    id: 'rep_receivables_payables',
    title: 'كشف المديونيات والمستحقات والأعمار',
    category: 'محاسبية',
    description: 'تقرير ديون العملاء ومستحقات الموردين وأعمار الديون (0-30 / 31-60 / +90 يوماً) والحدود الائتمانية',
    icon: Users,
    badge: 'ذمم ومستحقات',
    badgeColor: 'rose',
  },
  {
    id: 'rep_user_device_activity',
    title: 'سجل حركات المستخدمين والأجهزة',
    category: 'إدارية وتجارية',
    description: 'ملخص جلسات الأجهزة المرتبطة عبر الواي فاي والسحابة وسجل حركات المستخدمين الزمنية',
    icon: ShieldCheck,
    badge: 'أمان ونشاط',
    badgeColor: 'purple',
  },
];

export const ReportsView: React.FC = () => {
  const {
    invoices,
    products,
    warehouses,
    transfers,
    vouchers,
    accounts,
    cashDrawers,
    currencies,
    formatCurrency,
    setActiveTab,
    storeSettings,
    negativeStockWarning,
    getCurrencyRateInYER,
    convertToBaseYER,
    isReadingMode,
    toggleReadingMode,
    custodyRecords,
    issueEmployeeCustody,
    settleEmployeeCustody,
    deleteEmployeeCustody,
    journalEntries,
    archivedJournalEntries,
    archiveOldJournalEntries,
    restoreArchivedJournals,
    fixedExpenses,
    addFixedExpense,
    toggleFixedExpense,
    deleteFixedExpense,
    monthlyBudgets,
    upsertMonthlyBudget,
    deleteMonthlyBudget,
    auditLogs,
    networkDevices,
    lanConfig,
    systemUsers,
    currentRolePermissions,
    reportsInitialView,
    setReportsInitialView,
    reportsInitialPartyType,
    setReportsInitialPartyType,
    reportsInitialBranchFilter,
    setReportsInitialBranchFilter,
    branches,
    activeBranch,
    canCurrentUserViewAllBranches,
    openModal,
    cashAccountTransfers,
    openWorkspaceNode,
  } = useApp();

  const [hubModalReadingMode, setHubModalReadingMode] = useState(false);

  const [activeView, setActiveView] = useState<
    | 'hub'
    | 'branches_summary'
    | 'trial_balance'
    | 'item_movement'
    | 'stock_valuation'
    | 'income_statement'
    | 'party_statement'
    | 'employee_custodies'
    | 'tax_declaration'
    | 'user_device_activity'
    | 'cash_currency_movement'
    | 'receivables_payables'
    | 'modal_report'
  >(() => reportsInitialView || 'hub');

  const [branchFilter, setBranchFilter] = useState<string>(() => {
    if (!canCurrentUserViewAllBranches) return activeBranch.id;
    return reportsInitialBranchFilter || 'all';
  });

  React.useEffect(() => {
    if (!canCurrentUserViewAllBranches) {
      setBranchFilter(activeBranch.id);
      if (reportsInitialBranchFilter) {
        setReportsInitialBranchFilter(null);
      }
      return;
    }
    if (reportsInitialBranchFilter) {
      setBranchFilter(reportsInitialBranchFilter);
      setReportsInitialBranchFilter(null);
    }
  }, [canCurrentUserViewAllBranches, activeBranch.id, reportsInitialBranchFilter, setReportsInitialBranchFilter]);

  React.useEffect(() => {
    if (!reportsInitialView) return;
    setActiveView(reportsInitialView);
    setReportsInitialView(null);
  }, [reportsInitialView, setReportsInitialView]);

  React.useEffect(() => {
    if (!reportsInitialPartyType) return;
    setPartyStatementTypeFilter(reportsInitialPartyType);
    setSelectedPartyId('');
    setReportsInitialPartyType(null);
  }, [reportsInitialPartyType, setReportsInitialPartyType]);

  const mainBranch = useMemo(
    () => branches.find((b) => b.isMain) || branches[0] || activeBranch,
    [branches, activeBranch]
  );

  const selectedFilterBranch = useMemo(() => {
    if (!canCurrentUserViewAllBranches) return activeBranch;
    if (branchFilter === 'all') return null;
    return branches.find((b) => b.id === branchFilter) || activeBranch;
  }, [canCurrentUserViewAllBranches, branchFilter, branches, activeBranch]);

  const effectiveTargetBranch = selectedFilterBranch || activeBranch;
  const isShowingAllBranches = canCurrentUserViewAllBranches && branchFilter === 'all';
  const activeBranchScopeLabel = isShowingAllBranches
    ? 'تقرير مجمّع لجميع الفروع'
    : effectiveTargetBranch.name;

  const recordMatchesBranch = React.useCallback(
    (
      rec:
        | {
            branchId?: string;
            branchName?: string;
            warehouseId?: string;
            cashDrawerId?: string;
            sourceAccount?: string;
          }
        | undefined,
      target: BranchRecord
    ): boolean => {
      if (!rec) return Boolean(target.isMain || target.id === mainBranch?.id);
      if (rec.branchId) {
        return rec.branchId === target.id;
      }
      if (rec.branchName && rec.branchName.trim()) {
        const clean = rec.branchName.trim();
        if (clean === target.name.trim()) return true;
        if (
          (target.isMain || target.id === mainBranch?.id) &&
          (clean.startsWith('01') || clean === storeSettings.defaultBranchName)
        ) {
          return true;
        }
        return false;
      }
      if (rec.warehouseId) {
        const wh = warehouses.find((w) => w.id === rec.warehouseId);
        if (wh?.branchId) return wh.branchId === target.id;
        if (rec.warehouseId === target.defaultWarehouseId) return true;
      }
      if (rec.cashDrawerId) {
        const drw = cashDrawers.find((d) => d.id === rec.cashDrawerId);
        if (drw?.branchId) return drw.branchId === target.id;
        if (rec.cashDrawerId === target.defaultCashDrawerId) return true;
      }
      return Boolean(target.isMain || target.id === mainBranch?.id);
    },
    [warehouses, cashDrawers, mainBranch?.id, storeSettings.defaultBranchName]
  );

  const matchesSelectedBranch = React.useCallback(
    (rec?: {
      branchId?: string;
      branchName?: string;
      warehouseId?: string;
      cashDrawerId?: string;
      sourceAccount?: string;
    }): boolean => {
      if (isShowingAllBranches) return true;
      return recordMatchesBranch(rec, effectiveTargetBranch);
    },
    [isShowingAllBranches, recordMatchesBranch, effectiveTargetBranch]
  );

  const scopedWarehouses = useMemo(() => {
    if (isShowingAllBranches) return warehouses;
    return warehouses.filter(
      (w) =>
        w.branchId === effectiveTargetBranch.id ||
        w.id === effectiveTargetBranch.defaultWarehouseId ||
        (!w.branchId && Boolean(effectiveTargetBranch.isMain || effectiveTargetBranch.id === mainBranch?.id))
    );
  }, [isShowingAllBranches, warehouses, effectiveTargetBranch, mainBranch?.id]);

  const scopedCashDrawers = useMemo(() => {
    if (isShowingAllBranches) return cashDrawers;
    return cashDrawers.filter(
      (d) =>
        d.branchId === effectiveTargetBranch.id ||
        d.id === effectiveTargetBranch.defaultCashDrawerId ||
        (!d.branchId && Boolean(effectiveTargetBranch.isMain || effectiveTargetBranch.id === mainBranch?.id))
    );
  }, [isShowingAllBranches, cashDrawers, effectiveTargetBranch, mainBranch?.id]);

  const scopedProducts = useMemo(() => {
    if (isShowingAllBranches) return products;
    const whIds = new Set(scopedWarehouses.map((w) => w.id));
    const isTargetMain = Boolean(effectiveTargetBranch.isMain || effectiveTargetBranch.id === mainBranch?.id);
    return products.filter((p) => (p.warehouseId ? whIds.has(p.warehouseId) : isTargetMain));
  }, [isShowingAllBranches, products, scopedWarehouses, effectiveTargetBranch, mainBranch?.id]);

  const scopedInvoices = useMemo(
    () => invoices.filter((inv) => matchesSelectedBranch(inv)),
    [invoices, matchesSelectedBranch]
  );

  const scopedVouchers = useMemo(
    () => vouchers.filter((v) => matchesSelectedBranch(v)),
    [vouchers, matchesSelectedBranch]
  );

  const scopedTransfers = useMemo(
    () => transfers.filter((t) => matchesSelectedBranch(t)),
    [transfers, matchesSelectedBranch]
  );

  const scopedCashAccountTransfers = useMemo(
    () => cashAccountTransfers.filter((t) => matchesSelectedBranch(t)),
    [cashAccountTransfers, matchesSelectedBranch]
  );

  const scopedAuditLogs = useMemo(
    () => auditLogs.filter((l) => matchesSelectedBranch(l)),
    [auditLogs, matchesSelectedBranch]
  );

  const scopedJournalEntries = useMemo(
    () => journalEntries.filter((j) => matchesSelectedBranch(j)),
    [journalEntries, matchesSelectedBranch]
  );

  // Stock Valuation, Item Movement, Income Statement & Party Statement filters
  const [valuationWarehouseFilter, setValuationWarehouseFilter] = useState<string>('all');
  const [incomeDateFrom, setIncomeDateFrom] = useState<string>('2026-01-01');
  const [incomeDateTo, setIncomeDateTo] = useState<string>('2026-12-31');
  const [itemDateFrom, setItemDateFrom] = useState<string>('');
  const [itemDateTo, setItemDateTo] = useState<string>('');
  const [partyStatementTypeFilter, setPartyStatementTypeFilter] = useState<'all' | 'customer' | 'supplier'>('all');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [partyDateFrom, setPartyDateFrom] = useState<string>('');
  const [partyDateTo, setPartyDateTo] = useState<string>('');
  const [partyCurrFilter, setPartyCurrFilter] = useState<'ALL_YER' | 'YER' | 'SAR' | 'USD'>('ALL_YER');

  // Currently selected report from the 14 list
  const [selectedHubReport, setSelectedHubReport] = useState<ReportMeta | null>(null);

  // Search in reports hub
  const [hubSearchTerm, setHubSearchTerm] = useState('');
  const [hubCategoryFilter, setHubCategoryFilter] = useState<'all' | 'محاسبية' | 'مخزنية' | 'إدارية وتجارية'>('all');
  const [activitySearchTerm, setActivitySearchTerm] = useState('');
  const [activityCategoryFilter, setActivityCategoryFilter] = useState<'all' | 'users_devices' | 'sales_cash' | 'inventory'>('all');

  // Cash & Currency Movement Report filters
  const [cashCurrencyFilter, setCashCurrencyFilter] = useState<'all' | 'YER' | 'SAR' | 'USD'>('all');
  const [cashDrawerFilter, setCashDrawerFilter] = useState<string>('all');
  const [cashDateFrom, setCashDateFrom] = useState<string>('');
  const [cashDateTo, setCashDateTo] = useState<string>('');

  // Receivables & Payables Report filters
  const [duesPartyTab, setDuesPartyTab] = useState<'all' | 'customer' | 'supplier'>('all');
  const [duesSearchTerm, setDuesSearchTerm] = useState<string>('');
  const [duesOnlyOverdue, setDuesOnlyOverdue] = useState<boolean>(false);

  // ==========================================
  // 1. DATA FOR: تقرير ميزان المراجعة
  // ==========================================
  const [trialBalanceSearch, setTrialBalanceSearch] = useState('');
  const [trialBalanceCompact, setTrialBalanceCompact] = useState(false); // #32 ميزان مختصر أم تفصيلي

  // #38 أرشفة القيود اليومية القديمة
  const [archiveCutoffDate, setArchiveCutoffDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().split('T')[0];
  });
  const [archiveFeedback, setArchiveFeedback] = useState<string | null>(null);
  const [showArchivedPanel, setShowArchivedPanel] = useState(false);

  // #33 سجل عهد وسلف الموظفين
  const [custodyEmpName, setCustodyEmpName] = useState('');
  const [custodyEmpPhone, setCustodyEmpPhone] = useState('');
  const [custodyType, setCustodyType] = useState<'custody' | 'advance'>('custody');
  const [custodyAmount, setCustodyAmount] = useState('');
  const [custodyNotes, setCustodyNotes] = useState('');
  const [settleTargetId, setSettleTargetId] = useState<string | null>(null);
  const [settleAmount, setSettleAmount] = useState('');
  const [custodyFeedback, setCustodyFeedback] = useState<string | null>(null);

  // #33 المصاريف التشغيلية الثابتة و #38 الميزانيات التقديرية
  const [fixedTitle, setFixedTitle] = useState('');
  const [fixedCategory, setFixedCategory] = useState('rent');
  const [fixedAmount, setFixedAmount] = useState('');
  const [budgetCategory, setBudgetCategory] = useState('rent');
  const [budgetLimit, setBudgetLimit] = useState('');

  // Structured Trial Balance Accounts (محسوبة لحظياً من السجلات الحية للنظام)
  const trialBalanceRows = useMemo(() => {
    const usdRate = getCurrencyRateInYER('USD') || 530;
    const rows: Array<{
      code: string;
      name: string;
      currency: string;
      debitYemeni: number;
      creditYemeni: number;
      balanceForeign: number;
      foreignSymbol: string;
    }> = [];

    const cashTotalYER =
      scopedCashDrawers.reduce((s, d) => s + (d.currentBalance || 0), 0) +
      (isShowingAllBranches
        ? accounts.filter((a) => a.type === 'treasury').reduce((s, a) => s + Math.abs(a.balance), 0)
        : 0);
    if (cashTotalYER !== 0) {
      rows.push({
        code: '10101',
        name: 'الصناديق والخزائن النقدية',
        currency: 'يمني',
        debitYemeni: cashTotalYER > 0 ? cashTotalYER : 0,
        creditYemeni: cashTotalYER < 0 ? Math.abs(cashTotalYER) : 0,
        balanceForeign: Math.round((Math.abs(cashTotalYER) / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const bankTotalYER = accounts
      .filter((a) => a.type === 'bank')
      .reduce((s, a) => s + a.balance, 0);
    if (bankTotalYER !== 0) {
      rows.push({
        code: '10201',
        name: 'الأرصدة والحسابات البنكية',
        currency: 'يمني',
        debitYemeni: bankTotalYER < 0 ? Math.abs(bankTotalYER) : bankTotalYER,
        creditYemeni: 0,
        balanceForeign: Math.round((Math.abs(bankTotalYER) / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const inventoryValueYER = scopedProducts.reduce(
      (s, p) => s + Math.max(0, p.quantity) * p.costPrice,
      0
    );
    if (inventoryValueYER !== 0) {
      rows.push({
        code: '12301',
        name: 'المخزون السلعي وبضاعة المستودعات (بالتكلفة)',
        currency: 'يمني',
        debitYemeni: inventoryValueYER,
        creditYemeni: 0,
        balanceForeign: Math.round((inventoryValueYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const customersReceivableYER = accounts
      .filter((a) => a.type === 'customer' && a.balance < 0)
      .reduce((s, a) => s + Math.abs(a.balance), 0);
    if (customersReceivableYER > 0) {
      rows.push({
        code: '11001',
        name: 'حسابات العملاء والمدينون التجاريون',
        currency: 'يمني',
        debitYemeni: customersReceivableYER,
        creditYemeni: 0,
        balanceForeign: Math.round((customersReceivableYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const saleInvoices = scopedInvoices.filter((i) => i.type === 'sale' && !i.isReturn);
    const saleReturns = scopedInvoices.filter((i) => i.type === 'sale' && i.isReturn);

    let cogsYER = 0;
    saleInvoices.forEach((inv) => {
      inv.items.forEach((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const factor = line.unitFactor && line.unitFactor > 0 ? line.unitFactor : 1;
        const baseQty = line.baseQuantity ?? line.quantity * factor;
        cogsYER += Math.round(baseQty * (line.costPrice ?? prod?.costPrice ?? 0));
      });
    });
    saleReturns.forEach((inv) => {
      inv.items.forEach((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const factor = line.unitFactor && line.unitFactor > 0 ? line.unitFactor : 1;
        const baseQty = line.baseQuantity ?? line.quantity * factor;
        cogsYER = Math.max(0, cogsYER - Math.round(baseQty * (line.costPrice ?? prod?.costPrice ?? 0)));
      });
    });
    if (cogsYER > 0) {
      rows.push({
        code: '50001',
        name: 'تكلفة المبيعات (تكلفة البضاعة المباعة)',
        currency: 'يمني',
        debitYemeni: cogsYER,
        creditYemeni: 0,
        balanceForeign: Math.round((cogsYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const discountsYER = saleInvoices.reduce(
      (s, inv) => s + convertToBaseYER(inv.discountAmount || 0, inv.currencyCode || 'YER', inv.exchangeRate),
      0
    );
    if (discountsYER > 0) {
      rows.push({
        code: '41001',
        name: 'الخصم المسموح به للعملاء',
        currency: 'يمني',
        debitYemeni: discountsYER,
        creditYemeni: 0,
        balanceForeign: Math.round((discountsYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const expensesYER = scopedVouchers
      .filter((v) => v.type === 'payment')
      .reduce((s, v) => s + convertToBaseYER(v.amount, v.currencyCode || 'YER', v.exchangeRate), 0);
    if (expensesYER > 0) {
      rows.push({
        code: '51001',
        name: 'المصروفات التشغيلية وسندات الصرف',
        currency: 'يمني',
        debitYemeni: expensesYER,
        creditYemeni: 0,
        balanceForeign: Math.round((expensesYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const salesRevYER = Math.max(
      0,
      saleInvoices.reduce(
        (s, inv) =>
          s +
          convertToBaseYER(
            inv.subtotal ?? inv.netAmount ?? inv.totalAmount,
            inv.currencyCode || 'YER',
            inv.exchangeRate
          ),
        0
      ) -
        saleReturns.reduce(
          (s, inv) =>
            s + convertToBaseYER(inv.netAmount ?? inv.totalAmount, inv.currencyCode || 'YER', inv.exchangeRate),
          0
        )
    );
    if (salesRevYER > 0) {
      rows.push({
        code: '40001',
        name: 'إيرادات المبيعات (نقدية وآجلة)',
        currency: 'يمني',
        debitYemeni: 0,
        creditYemeni: salesRevYER,
        balanceForeign: Math.round((salesRevYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const suppliersPayableYER = accounts
      .filter((a) => a.type === 'supplier' && a.balance > 0)
      .reduce((s, a) => s + a.balance, 0);
    if (suppliersPayableYER > 0) {
      rows.push({
        code: '21001',
        name: 'حسابات الموردين والدائنون التجاريون',
        currency: 'يمني',
        debitYemeni: 0,
        creditYemeni: suppliersPayableYER,
        balanceForeign: Math.round((suppliersPayableYER / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    const sumDebit = rows.reduce((s, r) => s + r.debitYemeni, 0);
    const sumCredit = rows.reduce((s, r) => s + r.creditYemeni, 0);
    const openingCapital = sumDebit - sumCredit;
    if (rows.length > 0 && openingCapital !== 0) {
      rows.push({
        code: '30001',
        name: 'رأس المال وصافي الأرصدة الافتتاحية المرجعية',
        currency: 'يمني',
        debitYemeni: openingCapital < 0 ? Math.abs(openingCapital) : 0,
        creditYemeni: openingCapital > 0 ? openingCapital : 0,
        balanceForeign: Math.round((Math.abs(openingCapital) / usdRate) * 100) / 100,
        foreignSymbol: '$',
      });
    }

    return rows;
  }, [scopedCashDrawers, isShowingAllBranches, accounts, scopedProducts, products, scopedInvoices, scopedVouchers, getCurrencyRateInYER, convertToBaseYER]);

  const totalTrialDebit = useMemo(
    () => trialBalanceRows.reduce((a, b) => a + b.debitYemeni, 0),
    [trialBalanceRows]
  );
  const totalTrialCredit = useMemo(
    () => trialBalanceRows.reduce((a, b) => a + b.creditYemeni, 0),
    [trialBalanceRows]
  );
  const trialDifference = totalTrialDebit - totalTrialCredit;

  // Filtered trial rows
  const filteredTrialRows = useMemo(() => {
    if (!trialBalanceSearch.trim()) return trialBalanceRows;
    const q = trialBalanceSearch.toLowerCase().trim();
    return trialBalanceRows.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.includes(q) ||
        r.currency.toLowerCase().includes(q)
    );
  }, [trialBalanceRows, trialBalanceSearch]);

  // #32 Compact grouped Trial Balance (الأصول / الالتزامات وحقوق الملكية / الإيرادات / المصروفات)
  const compactTrialRows = useMemo(() => {
    const usdRate = getCurrencyRateInYER('USD') || 530;
    const groups: Array<{
      code: string;
      name: string;
      currency: string;
      debitYemeni: number;
      creditYemeni: number;
      balanceForeign: number;
      foreignSymbol: string;
    }> = [
      { code: '1000', name: 'إجمالي مجموعة الأصول (النقدية، البنوك، المخزون، العملاء)', currency: 'يمني', debitYemeni: 0, creditYemeni: 0, balanceForeign: 0, foreignSymbol: '$' },
      { code: '2000', name: 'إجمالي الالتزامات وحقوق الملكية (الموردون ورأس المال)', currency: 'يمني', debitYemeni: 0, creditYemeni: 0, balanceForeign: 0, foreignSymbol: '$' },
      { code: '4000', name: 'إجمالي الإيرادات والخصومات المرتبطة بالمبيعات', currency: 'يمني', debitYemeni: 0, creditYemeni: 0, balanceForeign: 0, foreignSymbol: '$' },
      { code: '5000', name: 'إجمالي التكاليف والمصروفات التشغيلية', currency: 'يمني', debitYemeni: 0, creditYemeni: 0, balanceForeign: 0, foreignSymbol: '$' },
    ];
    filteredTrialRows.forEach((row) => {
      const idx = row.code.startsWith('1')
        ? 0
        : row.code.startsWith('2') || row.code.startsWith('3')
        ? 1
        : row.code.startsWith('4')
        ? 2
        : 3;
      groups[idx].debitYemeni += row.debitYemeni;
      groups[idx].creditYemeni += row.creditYemeni;
    });
    return groups
      .filter((g) => g.debitYemeni > 0 || g.creditYemeni > 0)
      .map((g) => ({
        ...g,
        balanceForeign: Math.round((Math.abs(g.debitYemeni - g.creditYemeni) / usdRate) * 100) / 100,
      }));
  }, [filteredTrialRows, getCurrencyRateInYER]);

  const displayedTrialRows = trialBalanceCompact ? compactTrialRows : filteredTrialRows;

  // ==========================================
  // 2. DATA FOR: تقرير حركة الأصناف
  // ==========================================
  const [selectedProductId, setSelectedProductId] = useState<string>(
    () => products[0]?.id || ''
  );

  // Selected warehouse filter in bottom strip (defaults to 'all' or specific warehouse)
  const [movementWarehouseFilter, setMovementWarehouseFilter] = useState<string>('all');

  const selectedProduct = useMemo(() => {
    if (products.length === 0) return undefined;
    return products.find((p) => p.id === selectedProductId) || products[0];
  }, [products, selectedProductId]);

  // Live movements log built from actual invoices and warehouse transfers
  const itemMovements = useMemo(() => {
    if (!selectedProduct) return [];

    type RawMov = {
      id: string;
      date: string;
      type: string;
      refNo: string;
      warehouseId: string;
      warehouseName: string;
      inQty: number;
      outQty: number;
      notes: string;
    };

    const raw: RawMov[] = [];

    scopedInvoices.forEach((inv) => {
      inv.items.forEach((line, idx) => {
        if (line.productId !== selectedProduct.id) return;
        const baseQty = line.baseQuantity ?? line.quantity * (line.unitFactor || 1);
        const isInbound =
          (inv.type === 'purchase' && !inv.isReturn) ||
          (inv.type === 'sale' && !!inv.isReturn);
        const wh = warehouses.find((w) => w.id === inv.warehouseId);
        raw.push({
          id: `inv-${inv.id}-${idx}`,
          date: inv.date,
          type:
            inv.type === 'purchase'
              ? inv.isReturn
                ? 'مرتجع مشتريات'
                : 'فاتورة شراء وتوريد بضاعة'
              : inv.isReturn
              ? 'مرتجع مبيعات'
              : 'فاتورة مبيعات معتمدة',
          refNo: inv.invoiceNumber,
          warehouseId: inv.warehouseId || selectedProduct.warehouseId || '',
          warehouseName: inv.warehouseName || wh?.name || 'المستودع الافتراضي',
          inQty: isInbound ? baseQty : 0,
          outQty: !isInbound ? baseQty : 0,
          notes: `${inv.partyName}${inv.notes ? ` — ${inv.notes}` : ''}`,
        });
      });
    });

    scopedTransfers.forEach((tr) => {
      if (tr.productId !== selectedProduct.id) return;
      const toWh = warehouses.find((w) => w.id === tr.toWarehouseId);
      raw.push({
        id: `tr-${tr.id}`,
        date: tr.date,
        type: 'تحويل مخزني داخلي بين المستودعات',
        refNo: tr.id,
        warehouseId: tr.toWarehouseId,
        warehouseName: toWh?.name || 'مستودع مستلم',
        inQty: tr.quantity,
        outQty: 0,
        notes: tr.notes || 'أمر تحويل مخزني داخلي',
      });
    });

    raw.sort((a, b) => a.date.localeCompare(b.date));

    let running = 0;
    return raw.map((r) => {
      running = running + r.inQty - r.outQty;
      return {
        ...r,
        balance: running,
      };
    });
  }, [selectedProduct, scopedInvoices, scopedTransfers, warehouses]);

  // Filtered movements based on bottom warehouse switcher & date range
  const filteredItemMovements = useMemo(() => {
    return itemMovements.filter((m) => {
      if (movementWarehouseFilter !== 'all' && m.warehouseId !== movementWarehouseFilter) return false;
      if (itemDateFrom && m.date < itemDateFrom) return false;
      if (itemDateTo && m.date > itemDateTo) return false;
      return true;
    });
  }, [itemMovements, movementWarehouseFilter, itemDateFrom, itemDateTo]);

  const totalInQty = useMemo(
    () => filteredItemMovements.reduce((a, b) => a + b.inQty, 0),
    [filteredItemMovements]
  );
  const totalOutQty = useMemo(
    () => filteredItemMovements.reduce((a, b) => a + b.outQty, 0),
    [filteredItemMovements]
  );
  const currentAvailableQty = useMemo(() => {
    if (!selectedProduct) return 0;
    if (movementWarehouseFilter === 'all') return selectedProduct.quantity;
    return selectedProduct.warehouseId === movementWarehouseFilter
      ? selectedProduct.quantity
      : Math.max(0, totalInQty - totalOutQty);
  }, [movementWarehouseFilter, selectedProduct, totalInQty, totalOutQty]);

  // ==========================================
  // 2B. DATA FOR: جرد المخزون التسعيوي
  // ==========================================
  const stockValuationData = useMemo(() => {
    const scoped = scopedProducts.filter(
      (p) => valuationWarehouseFilter === 'all' || p.warehouseId === valuationWarehouseFilter
    );
    const rows = scoped.map((p) => {
      const wh = warehouses.find((w) => w.id === p.warehouseId);
      const costTotal = p.quantity * p.costPrice;
      const retailTotal = p.quantity * p.salePrice;
      const expectedProfit = retailTotal - costTotal;
      const marginPct = retailTotal > 0 ? Math.round((expectedProfit / retailTotal) * 100) : 0;
      return {
        ...p,
        warehouseName: wh?.name || '-',
        costTotal,
        retailTotal,
        expectedProfit,
        marginPct,
      };
    });
    const totalQty = rows.reduce((s, r) => s + r.quantity, 0);
    const totalCostCapital = rows.reduce((s, r) => s + r.costTotal, 0);
    const totalRetailExpected = rows.reduce((s, r) => s + r.retailTotal, 0);
    const totalExpectedProfit = totalRetailExpected - totalCostCapital;
    // #22 تقييم قيمة مخزون أول المدة
    const openingInventoryValueYER = scoped.reduce((sum, p) => {
      const netDelta = (p.inboundQty || 0) - (p.outboundQty || 0);
      const openingQty = Math.max(0, p.quantity - netDelta);
      return sum + openingQty * p.costPrice;
    }, 0);
    return {
      rows,
      totalQty,
      totalCostCapital,
      totalRetailExpected,
      totalExpectedProfit,
      openingInventoryValueYER,
    };
  }, [scopedProducts, warehouses, valuationWarehouseFilter]);

  // ==========================================
  // 3. DATA FOR: قائمة الدخل الختامية (بيانات حية مقومة باليمني)
  // ==========================================
  const incomeStatementData = useMemo(() => {
    const inPeriod = (dateStr: string) => {
      if (incomeDateFrom && dateStr < incomeDateFrom) return false;
      if (incomeDateTo && dateStr > incomeDateTo) return false;
      return true;
    };

    const periodInvoices = scopedInvoices.filter((inv) => inPeriod(inv.date));
    const periodVouchers = scopedVouchers.filter((v) => inPeriod(v.date));

    const saleInvoices = periodInvoices.filter((i) => i.type === 'sale' && !i.isReturn);
    const saleReturns = periodInvoices.filter((i) => i.type === 'sale' && i.isReturn);

    const grossSalesYER = saleInvoices.reduce((acc, inv) => {
      const rawSubtotal = inv.subtotal ?? inv.netAmount ?? inv.totalAmount;
      return acc + convertToBaseYER(rawSubtotal, inv.currencyCode || 'YER', inv.exchangeRate);
    }, 0);

    const salesDiscountsYER = saleInvoices.reduce(
      (acc, inv) =>
        acc + convertToBaseYER(inv.discountAmount || 0, inv.currencyCode || 'YER', inv.exchangeRate),
      0
    );

    const otherRevenuesYER = saleInvoices.reduce(
      (acc, inv) =>
        acc + convertToBaseYER(inv.otherFees || 0, inv.currencyCode || 'YER', inv.exchangeRate),
      0
    );

    const salesReturnsYER = saleReturns.reduce(
      (acc, inv) =>
        acc +
        convertToBaseYER(inv.netAmount ?? inv.totalAmount, inv.currencyCode || 'YER', inv.exchangeRate),
      0
    );

    const netSalesYER = grossSalesYER - salesReturnsYER - salesDiscountsYER;

    let cogsYER = 0;
    saleInvoices.forEach((inv) => {
      inv.items.forEach((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const factor = line.unitFactor && line.unitFactor > 0 ? line.unitFactor : 1;
        const baseQty = line.baseQuantity ?? line.quantity * factor;
        const unitCost = line.costPrice ?? prod?.costPrice ?? 0;
        cogsYER += Math.round(baseQty * unitCost);
      });
    });
    saleReturns.forEach((inv) => {
      inv.items.forEach((line) => {
        const prod = products.find((p) => p.id === line.productId);
        const factor = line.unitFactor && line.unitFactor > 0 ? line.unitFactor : 1;
        const baseQty = line.baseQuantity ?? line.quantity * factor;
        const unitCost = line.costPrice ?? prod?.costPrice ?? 0;
        cogsYER = Math.max(0, cogsYER - Math.round(baseQty * unitCost));
      });
    });

    const variableExpensesYER = periodVouchers
      .filter((v) => v.type === 'payment')
      .reduce(
        (acc, v) => acc + convertToBaseYER(v.amount, v.currencyCode || 'YER', v.exchangeRate),
        0
      );

    // #33 المصاريف التشغيلية الثابتة النشطة
    const activeFixedExpenses = fixedExpenses.filter((f) => f.isActive);
    const fixedExpensesYER = activeFixedExpenses.reduce((s, f) => s + f.monthlyAmountYER, 0);

    const operatingExpensesYER = variableExpensesYER + fixedExpensesYER;

    // #37 & #38 مصفوفة المصروفات حسب التصنيف للمقارنة بالميزانيات التقديرية
    const expenseByCategory: Record<string, number> = {};
    periodVouchers
      .filter((v) => v.type === 'payment')
      .forEach((v) => {
        const key = v.expenseCategory || 'general';
        expenseByCategory[key] =
          (expenseByCategory[key] || 0) +
          convertToBaseYER(v.amount, v.currencyCode || 'YER', v.exchangeRate);
      });
    activeFixedExpenses.forEach((f) => {
      const key = f.category || 'general';
      expenseByCategory[key] = (expenseByCategory[key] || 0) + f.monthlyAmountYER;
    });

    const grossProfit = netSalesYER + otherRevenuesYER - cogsYER;
    const totalRevenues = grossSalesYER + otherRevenuesYER;
    const totalExpenses = salesReturnsYER + salesDiscountsYER + cogsYER + operatingExpensesYER;
    const netProfit = grossProfit - operatingExpensesYER;
    const effectiveSalesBase = netSalesYER + otherRevenuesYER;
    const grossMarginPercent =
      effectiveSalesBase > 0 ? Math.round((grossProfit / effectiveSalesBase) * 1000) / 10 : 0;
    const netMarginPercent =
      effectiveSalesBase > 0 ? Math.round((netProfit / effectiveSalesBase) * 1000) / 10 : 0;

    const revenueRows = [
      {
        code: '40001',
        name: 'إجمالي المبيعات (نقدية وآجلة)',
        category: 'إيرادات تشغيلية',
        debit: 0,
        credit: grossSalesYER,
        notes: `${saleInvoices.length} فاتورة مبيعات خلال الفترة`,
      },
      {
        code: '40002',
        name: 'إيرادات رسوم إضافية وشحن محصلة',
        category: 'إيرادات تشغيلية أخرى',
        debit: 0,
        credit: otherRevenuesYER,
        notes: 'رسوم إضافية مفوترة على المبيعات',
      },
    ];

    const expenseRows = [
      {
        code: '40090',
        name: 'مرتجعات المبيعات',
        category: 'مستردات المبيعات',
        debit: salesReturnsYER,
        credit: 0,
        notes: `${saleReturns.length} فاتورة مرتجع مبيعات`,
      },
      {
        code: '41001',
        name: 'الخصم المسموح به للعملاء',
        category: 'تكاليف البيع',
        debit: salesDiscountsYER,
        credit: 0,
        notes: 'إجمالي الخصومات الممنوحة بالفواتير',
      },
      {
        code: '50001',
        name: 'تكلفة البضاعة المباعة (COGS)',
        category: 'تكاليف المبيعات',
        debit: cogsYER,
        credit: 0,
        notes: 'التكلفة الفعلية للأصناف المباعة بعد خصم المرتجع',
      },
      {
        code: '51001',
        name: 'المصروفات المتغيرة وسندات الصرف',
        category: 'مصروفات عمومية',
        debit: variableExpensesYER,
        credit: 0,
        notes: `${periodVouchers.filter((v) => v.type === 'payment').length} سند صرف مسجل بالفترة`,
      },
      {
        code: '51002',
        name: 'المصاريف التشغيلية الثابتة (#33)',
        category: 'مصاريف ثابتة دورية',
        debit: fixedExpensesYER,
        credit: 0,
        notes: `${activeFixedExpenses.length} بند مصروف ثابت نشط (إيجارات/رواتب/خدمات)`,
      },
    ];

    return {
      revenueRows,
      expenseRows,
      grossSalesYER,
      salesReturnsYER,
      salesDiscountsYER,
      otherRevenuesYER,
      netSalesYER,
      cogsYER,
      variableExpensesYER,
      fixedExpensesYER,
      operatingExpensesYER,
      expenseByCategory,
      grossProfit,
      grossMarginPercent,
      netMarginPercent,
      totalRevenues,
      totalExpenses,
      netProfit,
      invoiceCount: saleInvoices.length,
    };
  }, [scopedInvoices, scopedVouchers, products, fixedExpenses, incomeDateFrom, incomeDateTo, convertToBaseYER]);

  // #40 الإقرار الضريبي والمالي المبسط بضغطة زر
  const taxDeclarationData = useMemo(() => {
    const inPeriod = (dateStr: string) => {
      if (incomeDateFrom && dateStr < incomeDateFrom) return false;
      if (incomeDateTo && dateStr > incomeDateTo) return false;
      return true;
    };
    const periodInvoices = scopedInvoices.filter((inv) => inPeriod(inv.date));
    const sales = periodInvoices.filter((i) => i.type === 'sale' && !i.isReturn);
    const salesRet = periodInvoices.filter((i) => i.type === 'sale' && i.isReturn);
    const purchases = periodInvoices.filter((i) => i.type === 'purchase' && !i.isReturn);
    const purchasesRet = periodInvoices.filter((i) => i.type === 'purchase' && i.isReturn);

    const outputVatYER =
      sales.reduce((s, i) => s + convertToBaseYER(i.taxAmount || 0, i.currencyCode || 'YER', i.exchangeRate), 0) -
      salesRet.reduce((s, i) => s + convertToBaseYER(i.taxAmount || 0, i.currencyCode || 'YER', i.exchangeRate), 0);

    const inputVatYER =
      purchases.reduce((s, i) => s + convertToBaseYER(i.taxAmount || 0, i.currencyCode || 'YER', i.exchangeRate), 0) -
      purchasesRet.reduce((s, i) => s + convertToBaseYER(i.taxAmount || 0, i.currencyCode || 'YER', i.exchangeRate), 0);

    const totalPurchasesYER =
      purchases.reduce((s, i) => s + convertToBaseYER(i.netAmount ?? i.totalAmount, i.currencyCode || 'YER', i.exchangeRate), 0) -
      purchasesRet.reduce((s, i) => s + convertToBaseYER(i.netAmount ?? i.totalAmount, i.currencyCode || 'YER', i.exchangeRate), 0);

    const netVatPayableYER = Math.round((outputVatYER - inputVatYER) * 100) / 100;

    return {
      salesCount: sales.length,
      purchasesCount: purchases.length,
      outputVatYER: Math.round(outputVatYER),
      inputVatYER: Math.round(inputVatYER),
      netVatPayableYER: Math.round(netVatPayableYER),
      totalPurchasesYER: Math.round(totalPurchasesYER),
      netSalesYER: incomeStatementData.netSalesYER,
      netProfitYER: incomeStatementData.netProfit,
    };
  }, [scopedInvoices, incomeDateFrom, incomeDateTo, convertToBaseYER, incomeStatementData]);

  // ==========================================
  // 4. DATA FOR: كشف حساب تفصيلي للعملاء والموردين
  // ==========================================
  const partyStatementData = useMemo(() => {
    const eligibleParties = accounts.filter((a) => {
      if (a.type !== 'customer' && a.type !== 'supplier') return false;
      if (partyStatementTypeFilter !== 'all' && a.type !== partyStatementTypeFilter) return false;
      return true;
    });
    const selectedParty =
      eligibleParties.find((p) => p.id === selectedPartyId) || eligibleParties[0] || null;

    if (!selectedParty) {
      return {
        eligibleParties,
        selectedParty: null as AccountParty | null,
        rows: [] as Array<{
          id: string;
          date: string;
          refNo: string;
          typeLabel: string;
          description: string;
          currencySymbol: string;
          debit: number;
          credit: number;
          balance: number;
        }>,
        totalDebit: 0,
        totalCredit: 0,
        closingBalance: 0,
      };
    }

    const isSupplier = selectedParty.type === 'supplier';
    const expectedInvType = isSupplier ? 'purchase' : 'sale';

    type RawRow = {
      id: string;
      date: string;
      refNo: string;
      typeLabel: string;
      description: string;
      currencyCode: CurrencyCode;
      currencySymbol: string;
      debit: number;
      credit: number;
    };

    const raw: RawRow[] = [];

    scopedInvoices
      .filter((inv) => inv.type === expectedInvType && inv.partyName.trim() === selectedParty.name.trim())
      .forEach((inv) => {
        const code = (inv.currencyCode || 'YER') as CurrencyCode;
        if (partyCurrFilter !== 'ALL_YER' && code !== partyCurrFilter) return;
        const sym = inv.currencySymbol || (code === 'SAR' ? 'ر.س' : code === 'USD' ? '$' : 'ر.ي');
        const net = inv.netAmount ?? inv.totalAmount;
        const paid = inv.paidAmount ?? (inv.paymentMethod === 'cash' ? net : 0);
        const valNet = partyCurrFilter === 'ALL_YER' ? (inv.baseNetAmount ?? convertToBaseYER(net, code, inv.exchangeRate)) : net;
        const valPaid = partyCurrFilter === 'ALL_YER' ? convertToBaseYER(paid, code, inv.exchangeRate) : paid;

        if (!isSupplier) {
          if (inv.isReturn) {
            raw.push({
              id: `inv-${inv.id}`,
              date: inv.date,
              refNo: inv.invoiceNumber,
              typeLabel: 'مرتجع مبيعات',
              description: inv.relatedInvoiceNumber ? `مرتجع للفاتورة ${inv.relatedInvoiceNumber}` : 'فاتورة مرتجع مبيعات',
              currencyCode: code,
              currencySymbol: sym,
              debit: valPaid,
              credit: valNet,
            });
          } else {
            raw.push({
              id: `inv-${inv.id}`,
              date: inv.date,
              refNo: inv.invoiceNumber,
              typeLabel: inv.saleType === 'cash' || inv.paymentMethod === 'cash' ? 'مبيعات نقدية' : 'مبيعات آجلة',
              description: `فاتورة مبيعات (${inv.items.length} أصناف) — ${inv.warehouseName || 'المستودع'}`,
              currencyCode: code,
              currencySymbol: sym,
              debit: valNet,
              credit: valPaid,
            });
          }
        } else {
          if (inv.isReturn) {
            raw.push({
              id: `inv-${inv.id}`,
              date: inv.date,
              refNo: inv.invoiceNumber,
              typeLabel: 'مرتجع مشتريات',
              description: inv.relatedInvoiceNumber ? `مرتجع للمورد (${inv.relatedInvoiceNumber})` : 'فاتورة مرتجع مشتريات',
              currencyCode: code,
              currencySymbol: sym,
              debit: valNet,
              credit: valPaid,
            });
          } else {
            raw.push({
              id: `inv-${inv.id}`,
              date: inv.date,
              refNo: inv.invoiceNumber,
              typeLabel: inv.purchaseType === 'cash' || inv.paymentMethod === 'cash' ? 'مشتريات نقدية' : 'مشتريات آجلة',
              description: `فاتورة مشتريات (${inv.items.length} أصناف) — ${inv.warehouseName || 'المستودع'}`,
              currencyCode: code,
              currencySymbol: sym,
              debit: valPaid,
              credit: valNet,
            });
          }
        }
      });

    scopedVouchers
      .filter((v) => v.partyName.trim() === selectedParty.name.trim())
      .forEach((v) => {
        const rawCode = v.currencyCode || v.currencySymbol || 'YER';
        const code: CurrencyCode =
          rawCode === 'سعودي' || rawCode === 'SAR'
            ? 'SAR'
            : rawCode === 'دولار' || rawCode === 'USD'
            ? 'USD'
            : 'YER';
        if (partyCurrFilter !== 'ALL_YER' && code !== partyCurrFilter) return;
        const sym = v.currencySymbol || (code === 'SAR' ? 'ر.س' : code === 'USD' ? '$' : 'ر.ي');
        const val = partyCurrFilter === 'ALL_YER' ? convertToBaseYER(v.amount, code, v.exchangeRate) : v.amount;
        const isReceipt = v.type === 'receipt';
        raw.push({
          id: `vch-${v.id}`,
          date: v.date,
          refNo: v.voucherNumber,
          typeLabel: isReceipt ? 'سند قبض' : 'سند صرف',
          description: v.notes || `${isReceipt ? 'تحصيل من' : 'صرف إلى'} (${v.sourceAccount})`,
          currencyCode: code,
          currencySymbol: sym,
          debit: isReceipt ? 0 : val,
          credit: isReceipt ? val : 0,
        });
      });

    const filteredByDate = raw
      .filter((r) => {
        if (partyDateFrom && r.date < partyDateFrom) return false;
        if (partyDateTo && r.date > partyDateTo) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));

    let running = 0;
    const rows = filteredByDate.map((r) => {
      running += isSupplier ? r.credit - r.debit : r.debit - r.credit;
      return {
        ...r,
        balance: Math.round(running * 100) / 100,
      };
    });

    const totalDebit = Math.round(rows.reduce((s, r) => s + r.debit, 0) * 100) / 100;
    const totalCredit = Math.round(rows.reduce((s, r) => s + r.credit, 0) * 100) / 100;
    const closingBalance = Math.round(running * 100) / 100;

    return {
      eligibleParties,
      selectedParty,
      rows,
      totalDebit,
      totalCredit,
      closingBalance,
    };
  }, [
    accounts,
    scopedInvoices,
    scopedVouchers,
    partyStatementTypeFilter,
    selectedPartyId,
    partyCurrFilter,
    partyDateFrom,
    partyDateTo,
    convertToBaseYER,
  ]);

  const applyIncomePreset = (preset: 'daily' | 'weekly' | 'monthly' | 'yearly') => {
    const today = new Date();
    const toStr = today.toISOString().split('T')[0];
    const fromDate = new Date(today);
    if (preset === 'daily') {
      setIncomeDateFrom(toStr);
      setIncomeDateTo(toStr);
      return;
    }
    if (preset === 'weekly') {
      fromDate.setDate(today.getDate() - 6);
      setIncomeDateFrom(fromDate.toISOString().split('T')[0]);
      setIncomeDateTo(toStr);
      return;
    }
    if (preset === 'monthly') {
      const mStart = new Date(today.getFullYear(), today.getMonth(), 1);
      setIncomeDateFrom(mStart.toISOString().split('T')[0]);
      setIncomeDateTo(toStr);
      return;
    }
    setIncomeDateFrom(`${today.getFullYear()}-01-01`);
    setIncomeDateTo(`${today.getFullYear()}-12-31`);
  };

  // Filtered 14 Hub Reports by search & category
  const filteredHubReports = useMemo(() => {
    return ALL_14_REPORTS.filter((rep) => {
      if (hubCategoryFilter !== 'all' && rep.category !== hubCategoryFilter) {
        return false;
      }
      if (hubSearchTerm.trim()) {
        const q = hubSearchTerm.toLowerCase().trim();
        return (
          rep.title.toLowerCase().includes(q) ||
          rep.description.toLowerCase().includes(q) ||
          rep.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [hubCategoryFilter, hubSearchTerm]);

  // Handler to open one of the 14 reports in modal
  const handleOpenHubReport = (rep: ReportMeta) => {
    // If it maps to one of our deep reports, switch directly:
    if (rep.id === 'rep_stock_remaining') {
      setActiveView('stock_valuation');
      return;
    }
    if (rep.id === 'rep_item_movement_details') {
      setActiveView('item_movement');
      return;
    }
    if (rep.id === 'rep_daily_journals' || rep.id === 'rep_account_balances') {
      setActiveView('trial_balance');
      return;
    }
    if (rep.id === 'rep_account_movements') {
      setActiveView('party_statement');
      return;
    }
    if (rep.id === 'rep_item_profits') {
      setActiveView('income_statement');
      return;
    }
    if (rep.id === 'rep_user_device_activity') {
      setActiveView('user_device_activity');
      return;
    }
    if (rep.id === 'rep_cash_flow') {
      setActiveView('cash_currency_movement');
      return;
    }
    if (rep.id === 'rep_receivables_payables') {
      setActiveView('receivables_payables');
      return;
    }

    // Otherwise show rich modal
    setSelectedHubReport(rep);
    setActiveView('modal_report');
  };

  // ==========================================
  // DATA FOR: تقرير حركة الصندوق والعملات
  // ==========================================
  const cashCurrencyData = useMemo(() => {
    const resolveCurr = (code?: string, sym?: string): CurrencyCode => {
      if (code === 'SAR' || sym?.includes('سعودي') || sym === 'ر.س') return 'SAR';
      if (code === 'USD' || sym?.includes('دولار') || sym === '$') return 'USD';
      return 'YER';
    };

    interface CashMoveRow {
      id: string;
      date: string;
      refNo: string;
      referenceNumber?: string;
      kindLabel: string;
      drawerName: string;
      description: string;
      currencyCode: CurrencyCode;
      inAmount: number;
      outAmount: number;
      baseInYER: number;
      baseOutYER: number;
      exchangeRate: number;
    }

    const allRows: CashMoveRow[] = [];

    scopedInvoices.forEach((inv) => {
      if (inv.postingStatus === 'draft') return;
      const net = inv.netAmount ?? inv.totalAmount;
      let cashPart = 0;
      if (inv.paymentMethod === 'cash' || inv.paymentMethod === 'card' || inv.paymentMethod === 'bank_transfer') {
        cashPart = net;
      } else if (inv.status === 'partial' || (inv.paidAmount && inv.paidAmount > 0)) {
        cashPart = Math.min(net, inv.paidAmount || 0);
      }
      if (cashPart <= 0) return;

      const curr = resolveCurr(inv.currencyCode, inv.currencySymbol);
      const rate = inv.exchangeRate || getCurrencyRateInYER(curr);
      const drwName =
        cashDrawers.find((d) => d.id === inv.cashDrawerId)?.name ||
        scopedCashDrawers[0]?.name ||
        'الصندوق الرئيسي';

      const isInflow =
        (inv.type === 'sale' && !inv.isReturn) ||
        (inv.type === 'purchase' && Boolean(inv.isReturn));

      const baseAmt = Math.round(cashPart * rate * 100) / 100;
      allRows.push({
        id: `inv-${inv.id}`,
        date: inv.date,
        refNo: inv.invoiceNumber,
        kindLabel: inv.isReturn
          ? inv.type === 'sale'
            ? 'رد نقدي لمرتجع مبيعات'
            : 'استرداد نقدي لمرتجع مشتريات'
          : inv.type === 'sale'
          ? 'مقبوض فاتورة مبيعات'
          : 'مدفوع فاتورة مشتريات',
        drawerName: drwName,
        description: `${inv.partyName} (${inv.paymentMethod === 'bank_transfer' ? 'حوالة/بنك' : inv.paymentMethod === 'card' ? 'بطاقة' : 'نقدي'})`,
        currencyCode: curr,
        inAmount: isInflow ? cashPart : 0,
        outAmount: isInflow ? 0 : cashPart,
        baseInYER: isInflow ? baseAmt : 0,
        baseOutYER: isInflow ? 0 : baseAmt,
        exchangeRate: rate,
      });
    });

    scopedVouchers.forEach((v) => {
      if (v.postingStatus === 'draft') return;
      const curr = resolveCurr(v.currencyCode, v.currencySymbol);
      const rate = v.exchangeRate || getCurrencyRateInYER(curr);
      const baseAmt = Math.round(v.amount * rate * 100) / 100;
      const isIn = v.type === 'receipt';
      allRows.push({
        id: `vch-${v.id}`,
        date: v.date,
        refNo: v.voucherNumber,
        referenceNumber: v.referenceNumber,
        kindLabel: isIn ? 'سند قبض' : v.expenseCategory ? 'مصروف تشغيلي / صرف' : 'سند صرف',
        drawerName: v.sourceAccount || scopedCashDrawers[0]?.name || 'الصندوق الرئيسي',
        description: `${v.partyName}${v.notes ? ' — ' + v.notes : ''}`,
        currencyCode: curr,
        inAmount: isIn ? v.amount : 0,
        outAmount: isIn ? 0 : v.amount,
        baseInYER: isIn ? baseAmt : 0,
        baseOutYER: isIn ? 0 : baseAmt,
        exchangeRate: rate,
      });
    });

    scopedCashAccountTransfers.forEach((trf) => {
      const curr = resolveCurr(trf.currencyCode, trf.currencySymbol);
      allRows.push({
        id: `trf-out-${trf.id}`,
        date: trf.date,
        refNo: trf.transferNumber,
        referenceNumber: trf.referenceNumber,
        kindLabel: 'تحويل صادر',
        drawerName: trf.fromName,
        description: `إلى ${trf.toName}${trf.notes ? ' — ' + trf.notes : ''}`,
        currencyCode: curr,
        inAmount: 0,
        outAmount: trf.amount,
        baseInYER: 0,
        baseOutYER: trf.baseAmountYER,
        exchangeRate: trf.exchangeRate,
      });
      allRows.push({
        id: `trf-in-${trf.id}`,
        date: trf.date,
        refNo: trf.transferNumber,
        referenceNumber: trf.referenceNumber,
        kindLabel: 'تحويل وارد',
        drawerName: trf.toName,
        description: `من ${trf.fromName}${trf.notes ? ' — ' + trf.notes : ''}`,
        currencyCode: curr,
        inAmount: trf.amount,
        outAmount: 0,
        baseInYER: trf.baseAmountYER,
        baseOutYER: 0,
        exchangeRate: trf.exchangeRate,
      });
    });

    const filteredRows = allRows
      .filter((r) => {
        if (cashCurrencyFilter !== 'all' && r.currencyCode !== cashCurrencyFilter) return false;
        if (cashDrawerFilter !== 'all' && r.drawerName !== cashDrawerFilter) return false;
        if (cashDateFrom && r.date < cashDateFrom) return false;
        if (cashDateTo && r.date > cashDateTo) return false;
        return true;
      })
      .sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : 0));

    const currencySummaries = (['YER', 'SAR', 'USD'] as CurrencyCode[]).map((code) => {
      const drawersOfCurr = scopedCashDrawers.filter((d) => resolveCurr(d.currencyCode, d.currencySymbol) === code);
      const balanceInCurr = drawersOfCurr.reduce((s, d) => s + (d.currentBalance || 0), 0);
      const rate = code === 'YER' ? 1 : getCurrencyRateInYER(code);
      const rowsOfCurr = allRows.filter((r) => r.currencyCode === code);
      const totalIn = rowsOfCurr.reduce((s, r) => s + r.inAmount, 0);
      const totalOut = rowsOfCurr.reduce((s, r) => s + r.outAmount, 0);
      return {
        code,
        label: code === 'YER' ? 'ريال يمني (ر.ي)' : code === 'SAR' ? 'ريال سعودي (ر.س)' : 'دولار أمريكي ($)',
        symbol: code === 'YER' ? 'ر.ي' : code === 'SAR' ? 'ر.س' : '$',
        drawersCount: drawersOfCurr.length,
        balanceInCurr,
        balanceYER: Math.round(balanceInCurr * rate * 100) / 100,
        totalIn,
        totalOut,
        netFlow: totalIn - totalOut,
      };
    });

    const totalBaseIn = filteredRows.reduce((s, r) => s + r.baseInYER, 0);
    const totalBaseOut = filteredRows.reduce((s, r) => s + r.baseOutYER, 0);
    const totalDrawersLiquidityYER = currencySummaries.reduce((s, c) => s + c.balanceYER, 0);

    return {
      filteredRows,
      currencySummaries,
      totalBaseIn,
      totalBaseOut,
      netBaseFlow: totalBaseIn - totalBaseOut,
      totalDrawersLiquidityYER,
    };
  }, [
    scopedInvoices,
    scopedVouchers,
    scopedCashAccountTransfers,
    cashDrawers,
    scopedCashDrawers,
    cashCurrencyFilter,
    cashDrawerFilter,
    cashDateFrom,
    cashDateTo,
    getCurrencyRateInYER,
  ]);

  // ==========================================
  // DATA FOR: كشف المديونيات والمستحقات وأعمار الديون
  // ==========================================
  const receivablesPayablesData = useMemo(() => {
    const todayMs = Date.now();
    const todayIso = new Date().toISOString().split('T')[0];

    const partyRows = accounts
      .filter((a) => a.type === 'customer' || a.type === 'supplier')
      .map((party) => {
        const isCustomer = party.type === 'customer';
        const balanceAmountYER = isCustomer
          ? party.balance < 0
            ? Math.abs(party.balance)
            : 0
          : party.balance > 0
          ? party.balance
          : 0;
        const advanceBalanceYER = isCustomer
          ? party.balance > 0
            ? party.balance
            : 0
          : party.balance < 0
          ? Math.abs(party.balance)
          : 0;

        const openInvoices = scopedInvoices.filter((inv) => {
          if (inv.postingStatus === 'draft' || inv.isReturn) return false;
          const matchesParty = inv.partyName === party.name;
          if (!matchesParty) return false;
          const expectedType = isCustomer ? 'sale' : 'purchase';
          if (inv.type !== expectedType) return false;
          const net = inv.netAmount ?? inv.totalAmount;
          const paid =
            inv.paymentMethod === 'cash' || inv.paymentMethod === 'card' || inv.paymentMethod === 'bank_transfer'
              ? net
              : inv.paidAmount || 0;
          return net - paid > 0.01;
        });

        let bucket0to30 = 0;
        let bucket31to60 = 0;
        let bucket61to90 = 0;
        let bucket90Plus = 0;
        let overdueCount = 0;
        let nextDueDate: string | null = null;

        openInvoices.forEach((inv) => {
          const net = inv.netAmount ?? inv.totalAmount;
          const paid = inv.paidAmount || 0;
          const rem = Math.max(0, net - paid);
          const rate = inv.exchangeRate || (inv.currencyCode ? getCurrencyRateInYER(inv.currencyCode) : 1);
          const remYER = Math.round(rem * rate);
          const refDate = inv.dueDate || inv.date;
          if (inv.dueDate && inv.dueDate < todayIso) overdueCount += 1;
          if (inv.dueDate && (!nextDueDate || inv.dueDate < nextDueDate)) nextDueDate = inv.dueDate;

          const parsed = new Date(refDate).getTime();
          const ageDays = Number.isNaN(parsed)
            ? 0
            : Math.max(0, Math.floor((todayMs - parsed) / (1000 * 60 * 60 * 24)));

          if (ageDays <= 30) bucket0to30 += remYER;
          else if (ageDays <= 60) bucket31to60 += remYER;
          else if (ageDays <= 90) bucket61to90 += remYER;
          else bucket90Plus += remYER;
        });

        const limit = Number(party.creditLimit) || 0;
        const limitUsagePct = limit > 0 ? Math.min(100, Math.round((balanceAmountYER / limit) * 100)) : 0;
        const exceedsLimit = isCustomer && limit > 0 && balanceAmountYER > limit;
        const isOverdue = exceedsLimit || overdueCount > 0 || bucket61to90 + bucket90Plus > 0;

        return {
          party,
          isCustomer,
          balanceAmountYER,
          advanceBalanceYER,
          creditLimit: limit,
          limitUsagePct,
          exceedsLimit,
          overdueCount,
          nextDueDate,
          openInvoicesCount: openInvoices.length,
          bucket0to30,
          bucket31to60,
          bucket61to90,
          bucket90Plus,
          isOverdue,
        };
      });

    const filtered = partyRows
      .filter((r) => {
        if (duesPartyTab !== 'all' && r.party.type !== duesPartyTab) return false;
        if (duesOnlyOverdue && !r.isOverdue) return false;
        const q = duesSearchTerm.trim().toLowerCase();
        if (q) {
          const matchName = r.party.name.toLowerCase().includes(q);
          const matchPhone = (r.party.phone || '').toLowerCase().includes(q);
          if (!matchName && !matchPhone) return false;
        }
        return r.balanceAmountYER > 0 || r.openInvoicesCount > 0 || r.creditLimit > 0;
      })
      .sort((a, b) => b.balanceAmountYER - a.balanceAmountYER);

    const totalReceivablesYER = partyRows
      .filter((r) => r.isCustomer)
      .reduce((s, r) => s + r.balanceAmountYER, 0);
    const totalPayablesYER = partyRows
      .filter((r) => !r.isCustomer)
      .reduce((s, r) => s + r.balanceAmountYER, 0);
    const totalOverdueParties = partyRows.filter((r) => r.isOverdue).length;

    return {
      filtered,
      totalReceivablesYER,
      totalPayablesYER,
      netPositionYER: totalReceivablesYER - totalPayablesYER,
      totalOverdueParties,
    };
  }, [accounts, scopedInvoices, duesPartyTab, duesSearchTerm, duesOnlyOverdue, getCurrencyRateInYER]);

  // ==========================================
  // DATA FOR: تقارير الفروع (مجمّع / مقارن بالعملات الثلاث)
  // ==========================================
  const branchesSummaryData = useMemo(() => {
    const resolveCurr = (code?: string, sym?: string): 'YER' | 'SAR' | 'USD' => {
      if (code === 'SAR' || sym?.includes('سعودي') || sym === 'ر.س') return 'SAR';
      if (code === 'USD' || sym?.includes('دولار') || sym === '$') return 'USD';
      return 'YER';
    };
    const inPeriod = (dateStr: string) => {
      if (incomeDateFrom && dateStr < incomeDateFrom) return false;
      if (incomeDateTo && dateStr > incomeDateTo) return false;
      return true;
    };

    const targetBranchesList = canCurrentUserViewAllBranches ? branches : [activeBranch];

    const makeEmptyTri = (): Record<'YER' | 'SAR' | 'USD', number> => ({ YER: 0, SAR: 0, USD: 0 });

    const branchRows = targetBranchesList.map((branch) => {
      const bInvoices = invoices.filter(
        (inv) =>
          inv.postingStatus !== 'draft' &&
          inPeriod(inv.date) &&
          recordMatchesBranch(inv, branch)
      );
      const bVouchers = vouchers.filter(
        (v) =>
          v.postingStatus !== 'draft' &&
          inPeriod(v.date) &&
          recordMatchesBranch(v, branch)
      );
      const bDrawers = cashDrawers.filter(
        (d) =>
          d.branchId === branch.id ||
          d.id === branch.defaultCashDrawerId ||
          (!d.branchId && Boolean(branch.isMain || branch.id === mainBranch?.id))
      );
      const bDevices = networkDevices.filter(
        (d) => d.branchId === branch.id || (!d.branchId && Boolean(branch.isMain || branch.id === mainBranch?.id))
      );

      const netSalesByCurr = makeEmptyTri();
      const salesReturnByCurr = makeEmptyTri();
      const purchasesByCurr = makeEmptyTri();
      const cashInByCurr = makeEmptyTri();
      const cashOutByCurr = makeEmptyTri();
      const drawerLiquidityByCurr = makeEmptyTri();

      let netSalesYER = 0;
      let cogsYER = 0;
      let expensesYER = 0;

      bInvoices.forEach((inv) => {
        const curr = resolveCurr(inv.currencyCode, inv.currencySymbol);
        const net = inv.netAmount ?? inv.totalAmount;
        const paid =
          inv.paymentMethod === 'cash' || inv.paymentMethod === 'card' || inv.paymentMethod === 'bank_transfer'
            ? net
            : inv.paidAmount || 0;
        const netYER = convertToBaseYER(net, curr, inv.exchangeRate);

        if (inv.type === 'sale') {
          if (inv.isReturn) {
            salesReturnByCurr[curr] += net;
            netSalesByCurr[curr] -= net;
            netSalesYER -= netYER;
            cashOutByCurr[curr] += paid;
            inv.items.forEach((line) => {
              const prod = products.find((p) => p.id === line.productId);
              const factor = line.unitFactor && line.unitFactor > 0 ? line.unitFactor : 1;
              const baseQty = line.baseQuantity ?? line.quantity * factor;
              cogsYER = Math.max(0, cogsYER - Math.round(baseQty * (line.costPrice ?? prod?.costPrice ?? 0)));
            });
          } else {
            netSalesByCurr[curr] += net;
            netSalesYER += netYER;
            cashInByCurr[curr] += paid;
            inv.items.forEach((line) => {
              const prod = products.find((p) => p.id === line.productId);
              const factor = line.unitFactor && line.unitFactor > 0 ? line.unitFactor : 1;
              const baseQty = line.baseQuantity ?? line.quantity * factor;
              cogsYER += Math.round(baseQty * (line.costPrice ?? prod?.costPrice ?? 0));
            });
          }
        } else if (inv.type === 'purchase') {
          if (inv.isReturn) {
            purchasesByCurr[curr] -= net;
            cashInByCurr[curr] += paid;
          } else {
            purchasesByCurr[curr] += net;
            cashOutByCurr[curr] += paid;
          }
        }
      });

      bVouchers.forEach((v) => {
        const curr = resolveCurr(v.currencyCode, v.currencySymbol);
        const vYER = convertToBaseYER(v.amount, curr, v.exchangeRate);
        if (v.type === 'receipt') {
          cashInByCurr[curr] += v.amount;
        } else {
          cashOutByCurr[curr] += v.amount;
          expensesYER += vYER;
        }
      });

      let drawerLiquidityYER = 0;
      bDrawers.forEach((d) => {
        const curr = resolveCurr(d.currencyCode, d.currencySymbol);
        const bal = d.currentBalance || 0;
        drawerLiquidityByCurr[curr] += bal;
        const rate = curr === 'YER' ? 1 : getCurrencyRateInYER(curr);
        drawerLiquidityYER += Math.round(bal * rate * 100) / 100;
      });

      const netProfitYER = Math.round(netSalesYER - cogsYER - expensesYER);

      return {
        branch,
        invoicesCount: bInvoices.length,
        vouchersCount: bVouchers.length,
        drawersCount: bDrawers.length,
        onlineDevicesCount: bDevices.filter((d) => d.isOnline).length,
        totalDevicesCount: bDevices.length,
        netSalesByCurr,
        salesReturnByCurr,
        purchasesByCurr,
        cashInByCurr,
        cashOutByCurr,
        drawerLiquidityByCurr,
        netSalesYER: Math.round(netSalesYER),
        cogsYER: Math.round(cogsYER),
        expensesYER: Math.round(expensesYER),
        netProfitYER,
        drawerLiquidityYER: Math.round(drawerLiquidityYER),
      };
    });

    const totals = {
      invoicesCount: branchRows.reduce((s, r) => s + r.invoicesCount, 0),
      vouchersCount: branchRows.reduce((s, r) => s + r.vouchersCount, 0),
      netSalesByCurr: makeEmptyTri(),
      cashInByCurr: makeEmptyTri(),
      cashOutByCurr: makeEmptyTri(),
      drawerLiquidityByCurr: makeEmptyTri(),
      netSalesYER: branchRows.reduce((s, r) => s + r.netSalesYER, 0),
      expensesYER: branchRows.reduce((s, r) => s + r.expensesYER, 0),
      netProfitYER: branchRows.reduce((s, r) => s + r.netProfitYER, 0),
      drawerLiquidityYER: branchRows.reduce((s, r) => s + r.drawerLiquidityYER, 0),
    };

    branchRows.forEach((r) => {
      (['YER', 'SAR', 'USD'] as const).forEach((c) => {
        totals.netSalesByCurr[c] += r.netSalesByCurr[c];
        totals.cashInByCurr[c] += r.cashInByCurr[c];
        totals.cashOutByCurr[c] += r.cashOutByCurr[c];
        totals.drawerLiquidityByCurr[c] += r.drawerLiquidityByCurr[c];
      });
    });

    return { branchRows, totals };
  }, [
    canCurrentUserViewAllBranches,
    branches,
    activeBranch,
    invoices,
    vouchers,
    cashDrawers,
    networkDevices,
    products,
    incomeDateFrom,
    incomeDateTo,
    mainBranch?.id,
    recordMatchesBranch,
    convertToBaseYER,
    getCurrencyRateInYER,
  ]);

  const handlePrint = () => {
    window.print();
  };

  const hasNegativeStock = useMemo(() => scopedProducts.some((p) => p.quantity < 0), [scopedProducts]);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const reportTitleForShare =
    activeView === 'branches_summary'
      ? 'تقرير الفروع المجمّع والمقارن بالعملات الثلاث'
      : activeView === 'trial_balance'
      ? 'تقرير ميزان المراجعة العام'
      : activeView === 'item_movement'
      ? `تقرير حركة الصنف: ${selectedProduct?.name || ''}`
      : activeView === 'stock_valuation'
      ? 'تقرير جرد المخزون التسعيوي'
      : activeView === 'income_statement'
      ? 'قائمة الدخل الختامية والأرباح والخسائر'
      : activeView === 'party_statement'
      ? `كشف حساب تفصيلي: ${partyStatementData.selectedParty?.name || ''}`
      : activeView === 'cash_currency_movement'
      ? 'تقرير حركة الصندوق والعملات'
      : activeView === 'receivables_payables'
      ? 'كشف المديونيات والمستحقات وأعمار الديون'
      : activeView === 'user_device_activity'
      ? 'سجل حركات المستخدمين والأجهزة'
      : selectedHubReport?.title || 'التقارير المحاسبية والمخزنية';

  const currentReportPayload = useMemo<PdfSharePayload>(() => {
    const storeName = storeSettings.storeName || 'تاجر سوفت ERP';
    const base = {
      storeName,
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
    };

    if (activeView === 'trial_balance') {
      return {
        ...base,
        title: trialBalanceCompact
          ? 'تقرير ميزان المراجعة المختصر (4 مجموعات)'
          : 'تقرير ميزان المراجعة العام',
        subtitle: 'التحقق من توازن الحسابات المالية بالريال اليمني والعملات الأجنبية',
        summaryRows: [
          { label: 'إجمالي المدين (يمني)', value: formatCurrency(totalTrialDebit) },
          { label: 'إجمالي الدائن (يمني)', value: formatCurrency(totalTrialCredit) },
          { label: 'الفارق', value: formatCurrency(trialDifference) },
        ],
        tableHeaders: ['الكود', 'اسم الحساب', 'العملة', 'مدين (ر.ي)', 'دائن (ر.ي)', 'رصيد أجنبي'],
        tableRows: displayedTrialRows.map((r) => [
          r.code,
          r.name,
          r.currency,
          r.debitYemeni > 0 ? r.debitYemeni.toLocaleString('en-US') : '-',
          r.creditYemeni > 0 ? r.creditYemeni.toLocaleString('en-US') : '-',
          `${r.balanceForeign.toLocaleString('en-US')} ${r.foreignSymbol}`,
        ]),
        fileName: 'trial-balance-report',
      };
    }

    if (activeView === 'stock_valuation') {
      return {
        ...base,
        title: 'تقرير جرد المخزون التسعيوي',
        subtitle:
          valuationWarehouseFilter === 'all'
            ? 'كافة المستودعات والمخازن'
            : warehouses.find((w) => w.id === valuationWarehouseFilter)?.name || 'مستودع محدد',
        summaryRows: [
          { label: 'إجمالي الكميات', value: stockValuationData.totalQty.toLocaleString('en-US') },
          { label: 'رأس المال بالتكلفة', value: formatCurrency(stockValuationData.totalCostCapital) },
          { label: 'القيمة البيعية المتوقعة', value: formatCurrency(stockValuationData.totalRetailExpected) },
          { label: 'الربح التقديري المتوقع', value: formatCurrency(stockValuationData.totalExpectedProfit) },
        ],
        tableHeaders: ['الصنف', 'المستودع', 'الكمية', 'سعر التكلفة', 'إجمالي التكلفة', 'سعر البيع', 'القيمة البيعية', 'الربح المتوقع'],
        tableRows: stockValuationData.rows.map((r) => [
          r.name,
          r.warehouseName,
          `${r.quantity} ${r.unit}`,
          formatCurrency(r.costPrice),
          formatCurrency(r.costTotal),
          formatCurrency(r.salePrice),
          formatCurrency(r.retailTotal),
          formatCurrency(r.expectedProfit),
        ]),
        fileName: 'stock-valuation-report',
      };
    }

    if (activeView === 'item_movement') {
      return {
        ...base,
        title: `تقرير حركة الصنف: ${selectedProduct?.name || ''}`,
        subtitle: `باركود: ${selectedProduct?.barcode || '-'}`,
        summaryRows: [
          { label: 'إجمالي الوارد', value: `+${totalInQty} ${selectedProduct?.unit || ''}` },
          { label: 'إجمالي المنصرف', value: `-${totalOutQty} ${selectedProduct?.unit || ''}` },
          { label: 'المتاح حالياً', value: `${currentAvailableQty} ${selectedProduct?.unit || ''}` },
        ],
        tableHeaders: ['التاريخ', 'البيان', 'المرجع', 'المستودع', 'وارد', 'منصرف', 'الرصيد'],
        tableRows: filteredItemMovements.map((m) => [
          m.date,
          m.type,
          m.refNo,
          m.warehouseName,
          m.inQty > 0 ? `+${m.inQty}` : '-',
          m.outQty > 0 ? `-${m.outQty}` : '-',
          String(m.balance),
        ]),
        fileName: 'item-movement-report',
      };
    }

    if (activeView === 'income_statement') {
      return {
        ...base,
        title: 'قائمة الدخل الختامية (الأرباح والخسائر)',
        subtitle: `الفترة من ${incomeDateFrom} إلى ${incomeDateTo} (مقومة بالريال اليمني)`,
        summaryRows: [
          { label: 'صافي المبيعات', value: formatCurrency(incomeStatementData.netSalesYER) },
          { label: 'تكلفة البضاعة المباعة', value: formatCurrency(incomeStatementData.cogsYER) },
          { label: 'مجمل الربح', value: formatCurrency(incomeStatementData.grossProfit) },
          { label: 'المصروفات التشغيلية', value: formatCurrency(incomeStatementData.operatingExpensesYER) },
          { label: 'صافي الربح الفعلي', value: formatCurrency(incomeStatementData.netProfit) },
        ],
        tableHeaders: ['الكود', 'اسم الحساب / البند', 'التصنيف', 'مدين (ر.ي)', 'دائن (ر.ي)', 'ملاحظات'],
        tableRows: [...incomeStatementData.revenueRows, ...incomeStatementData.expenseRows].map((r) => [
          r.code,
          r.name,
          r.category,
          r.debit > 0 ? r.debit.toLocaleString('en-US') : '-',
          r.credit > 0 ? r.credit.toLocaleString('en-US') : '-',
          r.notes,
        ]),
        fileName: 'income-statement-report',
      };
    }

    if (activeView === 'party_statement') {
      const unitLbl =
        partyCurrFilter === 'ALL_YER'
          ? 'ر.ي (موحد)'
          : partyCurrFilter === 'SAR'
          ? 'ر.س'
          : partyCurrFilter === 'USD'
          ? '$'
          : 'ر.ي';
      return {
        ...base,
        title: `كشف حساب تفصيلي: ${partyStatementData.selectedParty?.name || 'غير محدد'}`,
        subtitle: `${partyStatementData.selectedParty?.type === 'supplier' ? 'مورد' : 'عميل'} · ${partyDateFrom || 'البداية'} إلى ${partyDateTo || 'اليوم'} (${unitLbl})`,
        summaryRows: [
          { label: 'إجمالي المدين', value: `${partyStatementData.totalDebit.toLocaleString('en-US')} ${unitLbl}` },
          { label: 'إجمالي الدائن', value: `${partyStatementData.totalCredit.toLocaleString('en-US')} ${unitLbl}` },
          { label: 'الرصيد النهائي', value: `${partyStatementData.closingBalance.toLocaleString('en-US')} ${unitLbl}` },
        ],
        tableHeaders: ['التاريخ', 'نوع الحركة', 'المرجع', 'البيان', 'مدين', 'دائن', 'الرصيد التراكمي'],
        tableRows: partyStatementData.rows.map((r) => [
          r.date,
          r.typeLabel,
          r.refNo,
          r.description,
          r.debit > 0 ? r.debit.toLocaleString('en-US') : '-',
          r.credit > 0 ? r.credit.toLocaleString('en-US') : '-',
          `${r.balance.toLocaleString('en-US')} ${unitLbl}`,
        ]),
        fileName: 'party-account-statement',
      };
    }

    if (activeView === 'tax_declaration') {
      return {
        ...base,
        title: 'الإقرار الضريبي والمالي المبسط (#40)',
        subtitle: `الفترة من ${incomeDateFrom} إلى ${incomeDateTo} · الرقم الضريبي: ${storeSettings.vatNumber || 'غير مسجل'}`,
        summaryRows: [
          { label: 'صافي المبيعات الخاضعة للضريبة', value: formatCurrency(taxDeclarationData.netSalesYER) },
          { label: 'ضريبة المخرجات المحصلة (Output VAT)', value: formatCurrency(taxDeclarationData.outputVatYER) },
          { label: 'ضريبة المدخلات المخصومة (Input VAT)', value: formatCurrency(taxDeclarationData.inputVatYER) },
          { label: 'صافي الضريبة المستحقة للتوريد', value: formatCurrency(taxDeclarationData.netVatPayableYER) },
          { label: 'صافي الربح التجاري للفترة', value: formatCurrency(taxDeclarationData.netProfitYER) },
        ],
        tableHeaders: ['البند الضريبي والمالي', 'القيمة بالريال اليمني', 'ملاحظات'],
        tableRows: [
          ['صافي المبيعات بالفترة', formatCurrency(taxDeclarationData.netSalesYER), `${taxDeclarationData.salesCount} فاتورة مبيعات`],
          ['إجمالي المشتريات الصافية', formatCurrency(taxDeclarationData.totalPurchasesYER), `${taxDeclarationData.purchasesCount} فاتورة مشتريات`],
          ['ضريبة المخرجات (المبيعات)', formatCurrency(taxDeclarationData.outputVatYER), 'بعد خصم ضريبة مرتجع المبيعات'],
          ['ضريبة المدخلات (المشتريات)', formatCurrency(taxDeclarationData.inputVatYER), 'بعد خصم ضريبة مرتجع المشتريات'],
          ['صافي الضريبة المستحقة للدفع / الاسترداد', formatCurrency(taxDeclarationData.netVatPayableYER), taxDeclarationData.netVatPayableYER >= 0 ? 'مستحق التوريد للهيئة' : 'رصيد دائن للخصم مستقبلاً'],
          ['صافي الربح التشغيلي للفترة', formatCurrency(taxDeclarationData.netProfitYER), 'بعد خصم التكلفة والمصاريف الثابتة والمتغيرة'],
        ],
        fileName: 'tax-declaration-report',
      };
    }

    if (activeView === 'cash_currency_movement') {
      return {
        ...base,
        title: 'تقرير حركة الصندوق والعملات (يمني · سعودي · دولار)',
        subtitle: `إجمالي السيولة المتوفرة: ${formatCurrency(cashCurrencyData.totalDrawersLiquidityYER)} · عدد الحركات: ${cashCurrencyData.filteredRows.length}`,
        summaryRows: [
          { label: 'إجمالي السيولة بكل الصناديق', value: formatCurrency(cashCurrencyData.totalDrawersLiquidityYER) },
          { label: 'إجمالي المقبوضات والوارد', value: formatCurrency(cashCurrencyData.totalBaseIn) },
          { label: 'إجمالي المدفوعات والصادر', value: formatCurrency(cashCurrencyData.totalBaseOut) },
          { label: 'صافي التدفق النقدي', value: formatCurrency(cashCurrencyData.netBaseFlow) },
        ],
        tableHeaders: ['التاريخ', 'المرجع', 'رقم الحوالة/المرجع', 'النوع', 'الصندوق', 'البيان', 'وارد', 'صادر', 'العملة'],
        tableRows: cashCurrencyData.filteredRows.map((r) => [
          r.date,
          r.refNo,
          r.referenceNumber || '-',
          r.kindLabel,
          r.drawerName,
          r.description,
          r.inAmount > 0 ? r.inAmount.toLocaleString('en-US') : '-',
          r.outAmount > 0 ? r.outAmount.toLocaleString('en-US') : '-',
          r.currencyCode,
        ]),
        fileName: 'cash-currency-movement-report',
      };
    }

    if (activeView === 'receivables_payables') {
      return {
        ...base,
        title: 'كشف المديونيات والمستحقات وأعمار الديون',
        subtitle: `ذمم العملاء: ${formatCurrency(receivablesPayablesData.totalReceivablesYER)} · مستحقات الموردين: ${formatCurrency(receivablesPayablesData.totalPayablesYER)}`,
        summaryRows: [
          { label: 'إجمالي ذمم العملاء (لك)', value: formatCurrency(receivablesPayablesData.totalReceivablesYER) },
          { label: 'إجمالي مستحقات الموردين (عليك)', value: formatCurrency(receivablesPayablesData.totalPayablesYER) },
          { label: 'صافي الموقف المالي', value: formatCurrency(receivablesPayablesData.netPositionYER) },
          { label: 'جهات متجاوزة/متأخرة', value: String(receivablesPayablesData.totalOverdueParties) },
        ],
        tableHeaders: ['الجهة', 'التصنيف', 'الرصيد المستحق (ر.ي)', 'حد الائتمان', '0-30 يوم', '31-60 يوم', '61-90 يوم', '+90 يوم'],
        tableRows: receivablesPayablesData.filtered.map((r) => [
          r.party.name,
          r.isCustomer ? 'عميل' : 'مورد',
          formatCurrency(r.balanceAmountYER),
          r.creditLimit > 0 ? formatCurrency(r.creditLimit) : '-',
          r.bucket0to30 > 0 ? formatCurrency(r.bucket0to30) : '-',
          r.bucket31to60 > 0 ? formatCurrency(r.bucket31to60) : '-',
          r.bucket61to90 > 0 ? formatCurrency(r.bucket61to90) : '-',
          r.bucket90Plus > 0 ? formatCurrency(r.bucket90Plus) : '-',
        ]),
        fileName: 'receivables-payables-aging-report',
      };
    }

    if (activeView === 'branches_summary') {
      return {
        ...base,
        title: 'تقرير الفروع المجمّع والمقارن بالعملات الثلاث (يمني · سعودي · دولار)',
        subtitle: `${activeBranchScopeLabel} · الفترة من ${incomeDateFrom} إلى ${incomeDateTo}`,
        summaryRows: [
          {
            label: 'المبيعات المجمّعة (بالعملات الثلاث)',
            value: `${branchesSummaryData.totals.netSalesByCurr.YER.toLocaleString('en-US')} ر.ي · ${branchesSummaryData.totals.netSalesByCurr.SAR.toLocaleString('en-US')} ر.س · ${branchesSummaryData.totals.netSalesByCurr.USD.toLocaleString('en-US')} $`,
          },
          {
            label: 'إجمالي المبيعات (معادل باليمني)',
            value: formatCurrency(branchesSummaryData.totals.netSalesYER),
          },
          {
            label: 'صافي الربح التقديري المجمّع',
            value: formatCurrency(branchesSummaryData.totals.netProfitYER),
          },
          {
            label: 'إجمالي السيولة بصناديق الفروع',
            value: formatCurrency(branchesSummaryData.totals.drawerLiquidityYER),
          },
        ],
        tableHeaders: [
          'الفرع',
          'الفواتير/السندات',
          'مبيعات يمني (YER)',
          'مبيعات سعودي (SAR)',
          'مبيعات دولار ($)',
          'السيولة (يمني / سعودي / دولار)',
          'صافي الربح (ر.ي)',
        ],
        tableRows: [
          ...branchesSummaryData.branchRows.map((r) => [
            `${r.branch.code} - ${r.branch.name}`,
            `${r.invoicesCount} / ${r.vouchersCount}`,
            r.netSalesByCurr.YER.toLocaleString('en-US'),
            r.netSalesByCurr.SAR.toLocaleString('en-US'),
            r.netSalesByCurr.USD.toLocaleString('en-US'),
            `${r.drawerLiquidityByCurr.YER.toLocaleString('en-US')} ر.ي | ${r.drawerLiquidityByCurr.SAR.toLocaleString('en-US')} ر.س | ${r.drawerLiquidityByCurr.USD.toLocaleString('en-US')} $`,
            formatCurrency(r.netProfitYER),
          ]),
          [
            'الإجمالي المجمّع لجميع الفروع',
            `${branchesSummaryData.totals.invoicesCount} / ${branchesSummaryData.totals.vouchersCount}`,
            branchesSummaryData.totals.netSalesByCurr.YER.toLocaleString('en-US'),
            branchesSummaryData.totals.netSalesByCurr.SAR.toLocaleString('en-US'),
            branchesSummaryData.totals.netSalesByCurr.USD.toLocaleString('en-US'),
            `${branchesSummaryData.totals.drawerLiquidityByCurr.YER.toLocaleString('en-US')} ر.ي | ${branchesSummaryData.totals.drawerLiquidityByCurr.SAR.toLocaleString('en-US')} ر.س | ${branchesSummaryData.totals.drawerLiquidityByCurr.USD.toLocaleString('en-US')} $`,
            formatCurrency(branchesSummaryData.totals.netProfitYER),
          ],
        ],
        fileName: 'branches-tri-currency-report',
      };
    }

    if (activeView === 'user_device_activity') {
      return {
        ...base,
        title: 'سجل حركات المستخدمين والأجهزة المرتبطة',
        subtitle: `${activeBranchScopeLabel} · إجمالي الحركات: ${scopedAuditLogs.length} · الأجهزة المسجلة: ${networkDevices.length}`,
        summaryRows: [
          { label: 'عدد المستخدمين النشطين', value: String(systemUsers.length) },
          { label: 'الأجهزة المرتبطة', value: String(networkDevices.length) },
          { label: 'إجمالي الحركات المسجلة', value: String(scopedAuditLogs.length) },
        ],
        tableHeaders: ['الوقت', 'المستخدم', 'الدور', 'نوع العملية', 'المرجع', 'التفاصيل'],
        tableRows: scopedAuditLogs.slice(0, 80).map((l) => [
          new Date(l.timestamp).toLocaleString('en-GB'),
          l.actorName,
          l.actorRole,
          l.actionType,
          l.entityRef || '-',
          l.description,
        ]),
        fileName: 'user-device-activity-log',
      };
    }

    return {
      ...base,
      title: selectedHubReport?.title || 'مركز التقارير المحاسبية والمخزنية',
      subtitle: `${activeBranchScopeLabel} · ${selectedHubReport?.description || 'ملخص النظام المحاسبي والمخزني'}`,
      summaryRows: [
        { label: 'عدد الفواتير', value: String(scopedInvoices.length) },
        { label: 'عدد الأصناف', value: String(scopedProducts.length) },
        { label: 'رأس مال المخزون', value: formatCurrency(stockValuationData.totalCostCapital) },
        { label: 'صافي الربح بالفترة', value: formatCurrency(incomeStatementData.netProfit) },
      ],
      fileName: selectedHubReport?.id || 'tajer-reports-summary',
    };
  }, [
    activeView,
    activeBranchScopeLabel,
    branchesSummaryData,
    storeSettings,
    formatCurrency,
    totalTrialDebit,
    totalTrialCredit,
    trialDifference,
    displayedTrialRows,
    valuationWarehouseFilter,
    warehouses,
    stockValuationData,
    selectedProduct,
    totalInQty,
    totalOutQty,
    currentAvailableQty,
    filteredItemMovements,
    incomeDateFrom,
    incomeDateTo,
    incomeStatementData,
    partyStatementData,
    partyCurrFilter,
    partyDateFrom,
    partyDateTo,
    taxDeclarationData,
    cashCurrencyData,
    receivablesPayablesData,
    selectedHubReport,
    scopedInvoices.length,
    scopedProducts.length,
    scopedAuditLogs,
    networkDevices.length,
    systemUsers.length,
  ]);

  const reportWhatsappHref = buildWhatsappShareHref(currentReportPayload);
  const reportMailtoHref = `mailto:?subject=${encodeURIComponent(
    `${reportTitleForShare} - ${storeSettings.storeName || 'تاجر سوفت'}`
  )}&body=${encodeURIComponent(
    `${currentReportPayload.title}\n${(currentReportPayload.summaryRows || [])
      .map((r) => `${r.label}: ${r.value}`)
      .join('\n')}`
  )}`;

  const handleProfessionalPdfShare = async () => {
    const res = await shareProfessionalDocument(currentReportPayload);
    setPdfNotice(res.message);
    setTimeout(() => setPdfNotice(null), 4500);
  };

  const handleExportPdf = () => {
    setPdfNotice('يمكنك الآن حفظ التقرير بصيغة PDF عبر نافذة الطباعة (Save as PDF).');
    setTimeout(() => {
      setPdfNotice(null);
      window.print();
    }, 300);
  };

  // #46 Export current report to clean Excel / CSV
  const handleExportCurrentCsv = () => {
    const headers = currentReportPayload.tableHeaders || ['البند', 'القيمة'];
    const rows =
      currentReportPayload.tableRows && currentReportPayload.tableRows.length > 0
        ? currentReportPayload.tableRows
        : (currentReportPayload.summaryRows || []).map((r) => [r.label, r.value]);
    exportFinancialReportToCsv({
      storeName: storeSettings.storeName || 'تاجر سوفت',
      reportTitle: currentReportPayload.title,
      periodLabel: currentReportPayload.subtitle || `${incomeDateFrom} — ${incomeDateTo}`,
      headers,
      rows,
    });
    setPdfNotice('تم تصدير التقرير المالي بصيغة Excel/CSV بنجاح!');
    setTimeout(() => setPdfNotice(null), 3500);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-24">
      {!isReadingMode && (negativeStockWarning || hasNegativeStock) && (
        <div
          role="alert"
          className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 print:hidden"
        >
          <div className="flex items-center gap-2.5 text-rose-800 dark:text-rose-200 text-xs font-bold">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>توجد حركة للأصناف بالسالب.. يرجى مراجعة الفواتير وتواريخها</span>
          </div>
          <button
            type="button"
            onClick={() => setActiveView('item_movement')}
            className="px-3 py-1.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors cursor-pointer"
          >
            فحص حركة الأصناف
          </button>
        </div>
      )}

      {!isReadingMode && pdfNotice && (
        <div className="p-3 rounded-xl bg-emerald-600 text-white text-xs font-bold text-center print:hidden">
          {pdfNotice}
        </div>
      )}

      {isReadingMode && (
        <OfficialLetterheadBanner
          storeSettings={storeSettings}
          docTypeBadge="تقرير مالي وضريبي رسمي"
          title={currentReportPayload.title}
          subtitle={`${currentReportPayload.subtitle || ''} · ${activeBranchScopeLabel}`}
          periodLabel={
            activeView === 'income_statement' || activeView === 'branches_summary'
              ? `من ${incomeDateFrom} إلى ${incomeDateTo}`
              : undefined
          }
          extraMeta={(currentReportPayload.summaryRows || []).slice(0, 3)}
        />
      )}

      {/* ======================================================== */}
      {/* 1. Header & Navigation Tabs                              */}
      {/* ======================================================== */}
      {!isReadingMode && (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('home')}
                className="text-xs text-slate-500 hover:text-emerald-600 transition-colors flex items-center gap-1 cursor-pointer font-medium"
              >
                <span>الرئيسية</span>
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-slate-300 dark:text-slate-700">/</span>
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                مركز التقارير المحاسبية والإدارية
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white mt-1">
              التقارير المحاسبية والمخزنية المتكاملة
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ميزان المراجعة، حركة الأصناف والمخازن، قائمة الدخل والأرباح، ودليل التقارير الشامل
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap print:hidden">
            <ReadingModeButton active={isReadingMode} onToggle={toggleReadingMode} />

            <button
              type="button"
              onClick={handleProfessionalPdfShare}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 rounded-xl transition-colors cursor-pointer"
              title="مشاركة احترافية للتقرير بصيغة PDF"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>مشاركة احترافية (PDF)</span>
            </button>

            <a
              href={reportWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 rounded-xl transition-colors cursor-pointer"
              title="مشاركة التقرير عبر واتساب"
            >
              <Send className="w-3.5 h-3.5" />
              <span>واتساب</span>
            </a>

            <a
              href={reportMailtoHref}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 rounded-xl transition-colors cursor-pointer"
              title="إرسال التقرير عبر البريد الإلكتروني"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>بريد</span>
            </a>

            <button
              type="button"
              onClick={handleExportPdf}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 hover:bg-rose-100 rounded-xl transition-colors cursor-pointer"
              title="طباعة وحفظ كـ PDF"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>طباعة PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportCurrentCsv}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 hover:bg-teal-100 rounded-xl transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="تصدير التقرير بصيغة Excel / CSV"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>تصدير Excel (CSV)</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 rounded-xl shadow-xs transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-4 h-4 text-slate-600 dark:text-slate-300" />
              <span>طباعة التقرير</span>
            </button>

            <DocumentViewButton
              getPayload={() => ({
                ...currentReportPayload,
                amountInYER:
                  currentReportPayload.amountInYER ??
                  (activeView === 'income_statement'
                    ? incomeStatementData.netSalesYER
                    : activeView === 'stock_valuation'
                    ? stockValuationData.totalRetailExpected
                    : branchesSummaryData.totals.netSalesYER),
              })}
              onToggleReadingMode={toggleReadingMode}
              isReadingMode={isReadingMode}
              onPrintDirect={handlePrint}
              variant="modern"
              title="عرض التقرير ومعاينة الطباعة وفتح/تصدير PDF بالعملات الثلاث"
            />
          </div>
        </div>

        {/* Manager Multi-Branch Filter Bar */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span className="inline-flex items-center gap-1 font-extrabold text-slate-600 dark:text-slate-300 ml-1">
              <Building2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>نطاق الفرع في التقرير:</span>
            </span>
            {canCurrentUserViewAllBranches ? (
              <>
                <button
                  type="button"
                  onClick={() => setBranchFilter('all')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    branchFilter === 'all'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span>تقرير مجمّع لجميع الفروع ({branches.length})</span>
                </button>
                {branches.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setBranchFilter(b.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                      branchFilter === b.id
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    <span className="font-mono text-[10px] opacity-80">{b.code}</span>
                    <span>{b.name}</span>
                  </button>
                ))}
              </>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 font-bold">
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>صلاحية الفرع المحدد فقط: {activeBranch.name}</span>
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setActiveView('branches_summary')}
            className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>فتح لوحة مقارنة الفروع بالعملات الثلاث</span>
          </button>
        </div>

        {/* Primary View Switcher Tabs */}
        <div className="flex flex-wrap items-center gap-2 pt-3">
          {/* Tab 1: قائمة التقارير الأخرى (الشاشة الرئيسية للتقارير) */}
          <button
            type="button"
            onClick={() => setActiveView('hub')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'hub'
                ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-4 h-4 text-emerald-500" />
            <span>قائمة التقارير الأخرى (الدليل الشامل - 14 تقريراً)</span>
          </button>

          {/* Tab 1B: تقارير الفروع المجمعة والمقارنة بالعملات الثلاث */}
          <button
            type="button"
            onClick={() => setActiveView('branches_summary')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'branches_summary'
                ? 'bg-indigo-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>تقارير الفروع (مجمّع / عملات ثلاث)</span>
          </button>

          {/* Tab 2: تقرير ميزان المراجعة */}
          <button
            type="button"
            onClick={() => setActiveView('trial_balance')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeView === 'trial_balance'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Scale className="w-4 h-4" />
            <span>تقرير ميزان المراجعة</span>
          </button>

          {/* Tab 3: تقرير حركة الأصناف */}
          <button
            type="button"
            onClick={() => setActiveView('item_movement')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeView === 'item_movement'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>تقرير حركة الأصناف والبطاقة المخزنية</span>
          </button>

          {/* Tab 3B: جرد المخزون التسعيوي */}
          <button
            type="button"
            onClick={() => setActiveView('stock_valuation')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeView === 'stock_valuation'
                ? 'bg-teal-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Boxes className="w-4 h-4" />
            <span>جرد المخزون التسعيوي</span>
          </button>

          {/* Tab 4: قائمة الدخل الختامية */}
          <button
            type="button"
            onClick={() => setActiveView('income_statement')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
              activeView === 'income_statement'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>قائمة الدخل الختامية (الأرباح والخسائر)</span>
          </button>

          {/* Tab 4B: كشف حساب تفصيلي للعملاء والموردين */}
          <button
            type="button"
            onClick={() => setActiveView('party_statement')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'party_statement'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>كشف حساب العملاء والموردين</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('employee_custodies')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'employee_custodies'
                ? 'bg-sky-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Briefcase className="w-4 h-4" />
            <span>عهد وسلف الموظفين ({custodyRecords.filter((c) => c.status !== 'settled').length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('tax_declaration')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'tax_declaration'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Landmark className="w-4 h-4" />
            <span>الإقرار الضريبي المبسط (#40)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('cash_currency_movement')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'cash_currency_movement'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>حركة الصندوق والعملات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('receivables_payables')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'receivables_payables'
                ? 'bg-rose-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>كشف المديونيات والمستحقات</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('user_device_activity')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeView === 'user_device_activity'
                ? 'bg-purple-600 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>سجل حركات المستخدمين والأجهزة</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profit_summary')}
            className="flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>أرباح الورديات السريعة (P&L)</span>
          </button>
        </div>
      </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 0B: تقارير الفروع — المجمّع والمقارن بالعملات الثلاث  */}
      {/* ======================================================== */}
      {activeView === 'branches_summary' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Header & Period Controls */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-black text-base text-slate-900 dark:text-white">
                    تقرير المدير للفروع — المجمّع والمقارن بالعملات الثلاث
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    مقارنة فورية للمبيعات والمقبوضات والمصروفات وسيولة الصناديق لكل فرع بالريال اليمني والسعودي والدولار + الإجمالي المجمّع
                  </p>
                </div>
              </div>

              {!isReadingMode && (
                <div className="flex flex-wrap items-center gap-1.5 text-xs print:hidden">
                  {(
                    [
                      { id: 'daily', label: 'اليوم' },
                      { id: 'weekly', label: 'أسبوع' },
                      { id: 'monthly', label: 'الشهر' },
                      { id: 'yearly', label: 'السنة' },
                    ] as const
                  ).map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyIncomePreset(p.id)}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-slate-700 dark:text-slate-200 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {p.label}
                    </button>
                  ))}
                  <input
                    type="date"
                    value={incomeDateFrom}
                    onChange={(e) => setIncomeDateFrom(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                  />
                  <span className="text-slate-400">←</span>
                  <input
                    type="date"
                    value={incomeDateTo}
                    onChange={(e) => setIncomeDateTo(e.target.value)}
                    className="px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                  />
                </div>
              )}
            </div>
          </div>

          {/* 4 Tri-Currency Executive Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-800 p-4 shadow-xs space-y-1.5">
              <span className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 block">
                الإجمالي الموحّد للفروع (معادل ر.ي)
              </span>
              <div className="text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                {formatCurrency(branchesSummaryData.totals.netSalesYER)}
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center justify-between pt-1 border-t border-slate-100 dark:border-slate-800">
                <span>صافي الربح التقديري:</span>
                <strong
                  className={`font-mono tabular-nums ${
                    branchesSummaryData.totals.netProfitYER >= 0 ? 'text-emerald-600' : 'text-rose-600'
                  }`}
                >
                  {formatCurrency(branchesSummaryData.totals.netProfitYER)}
                </strong>
              </div>
            </div>

            {(['YER', 'SAR', 'USD'] as const).map((code) => {
              const title =
                code === 'YER'
                  ? 'إجمالي الفروع — يمني (ر.ي)'
                  : code === 'SAR'
                  ? 'إجمالي الفروع — سعودي (ر.س)'
                  : 'إجمالي الفروع — دولار ($)';
              const sym = code === 'YER' ? 'ر.ي' : code === 'SAR' ? 'ر.س' : '$';
              const accentClass =
                code === 'YER'
                  ? 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400'
                  : code === 'SAR'
                  ? 'border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-400'
                  : 'border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-400';

              return (
                <div
                  key={code}
                  className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-xs space-y-1.5 ${accentClass}`}
                >
                  <span className="text-[11px] font-bold block">{title}</span>
                  <div className="text-xl font-black font-mono tabular-nums text-slate-900 dark:text-white">
                    {branchesSummaryData.totals.netSalesByCurr[code].toLocaleString('en-US')} {sym}
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 text-[11px] pt-1 border-t border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    <div>
                      <span className="font-sans text-[10px] block">المقبوضات</span>
                      <strong className="text-emerald-600">
                        +{branchesSummaryData.totals.cashInByCurr[code].toLocaleString('en-US')}
                      </strong>
                    </div>
                    <div>
                      <span className="font-sans text-[10px] block">رصيد الصناديق</span>
                      <strong className="text-slate-900 dark:text-white">
                        {branchesSummaryData.totals.drawerLiquidityByCurr[code].toLocaleString('en-US')}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Comparative Branch Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50 dark:bg-slate-800/60">
              <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-indigo-600" />
                <span>جدول مقارنة الفروع التفصيلي بالعملات الثلاث (يمني · سعودي · دولار)</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                عدد الفروع المعروضة: {branchesSummaryData.branchRows.length}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3">الفرع والمسؤول</th>
                    <th className="p-3 text-center">المستندات</th>
                    <th className="p-3 text-left">صافي المبيعات (ر.ي)</th>
                    <th className="p-3 text-left">صافي المبيعات (ر.س)</th>
                    <th className="p-3 text-left">صافي المبيعات ($)</th>
                    <th className="p-3 text-left">المقبوضات / الصرف</th>
                    <th className="p-3 text-left">سيولة الصناديق الحالية</th>
                    <th className="p-3 text-left">صافي الربح (ر.ي)</th>
                    <th className="p-3 text-center print:hidden">إجراء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {branchesSummaryData.branchRows.map((row) => (
                    <tr
                      key={row.branch.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <span className="px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-mono text-[10px] font-bold">
                            {row.branch.code}
                          </span>
                          <div>
                            <div className="font-black text-slate-900 dark:text-white">
                              {row.branch.name}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {row.branch.managerName ? `المسؤول: ${row.branch.managerName}` : row.branch.location || 'فرع نشط'} ·{' '}
                              أجهزة متصلة: {row.onlineDevicesCount}/{Math.max(1, row.totalDevicesCount)}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-center font-mono tabular-nums">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {row.invoicesCount} فاتورة
                        </div>
                        <div className="text-[10px] text-slate-500">{row.vouchersCount} سند</div>
                      </td>
                      <td className="p-3 text-left font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                        {row.netSalesByCurr.YER.toLocaleString('en-US')} ر.ي
                      </td>
                      <td className="p-3 text-left font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">
                        {row.netSalesByCurr.SAR.toLocaleString('en-US')} ر.س
                      </td>
                      <td className="p-3 text-left font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400">
                        {row.netSalesByCurr.USD.toLocaleString('en-US')} $
                      </td>
                      <td className="p-3 text-left font-mono text-[11px] tabular-nums space-y-0.5">
                        <div className="text-emerald-600">
                          +{row.cashInByCurr.YER.toLocaleString('en-US')} ر.ي | {row.cashInByCurr.SAR.toLocaleString('en-US')} ر.س | {row.cashInByCurr.USD.toLocaleString('en-US')} $
                        </div>
                        <div className="text-rose-600">
                          -{row.cashOutByCurr.YER.toLocaleString('en-US')} ر.ي | {row.cashOutByCurr.SAR.toLocaleString('en-US')} ر.س | {row.cashOutByCurr.USD.toLocaleString('en-US')} $
                        </div>
                      </td>
                      <td className="p-3 text-left font-mono text-[11px] tabular-nums">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {row.drawerLiquidityByCurr.YER.toLocaleString('en-US')} ر.ي
                        </div>
                        <div className="text-slate-500">
                          {row.drawerLiquidityByCurr.SAR.toLocaleString('en-US')} ر.س · {row.drawerLiquidityByCurr.USD.toLocaleString('en-US')} $
                        </div>
                      </td>
                      <td
                        className={`p-3 text-left font-mono font-black tabular-nums ${
                          row.netProfitYER >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(row.netProfitYER)}
                      </td>
                      <td className="p-3 text-center print:hidden">
                        <button
                          type="button"
                          onClick={() => {
                            setBranchFilter(row.branch.id);
                            setActiveView('income_statement');
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 hover:bg-indigo-100 font-bold text-[11px] cursor-pointer whitespace-nowrap shrink-0"
                        >
                          تحليل الفرع
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-slate-900 text-white font-black">
                  <tr>
                    <td className="p-3.5">الإجمالي المجمّع لجميع الفروع</td>
                    <td className="p-3.5 text-center font-mono tabular-nums">
                      {branchesSummaryData.totals.invoicesCount} / {branchesSummaryData.totals.vouchersCount}
                    </td>
                    <td className="p-3.5 text-left font-mono tabular-nums text-emerald-300">
                      {branchesSummaryData.totals.netSalesByCurr.YER.toLocaleString('en-US')} ر.ي
                    </td>
                    <td className="p-3.5 text-left font-mono tabular-nums text-sky-300">
                      {branchesSummaryData.totals.netSalesByCurr.SAR.toLocaleString('en-US')} ر.س
                    </td>
                    <td className="p-3.5 text-left font-mono tabular-nums text-amber-300">
                      {branchesSummaryData.totals.netSalesByCurr.USD.toLocaleString('en-US')} $
                    </td>
                    <td className="p-3.5 text-left font-mono text-[11px] tabular-nums">
                      <div className="text-emerald-300">
                        +{branchesSummaryData.totals.cashInByCurr.YER.toLocaleString('en-US')} ر.ي | {branchesSummaryData.totals.cashInByCurr.SAR.toLocaleString('en-US')} ر.س | {branchesSummaryData.totals.cashInByCurr.USD.toLocaleString('en-US')} $
                      </div>
                      <div className="text-rose-300">
                        -{branchesSummaryData.totals.cashOutByCurr.YER.toLocaleString('en-US')} ر.ي | {branchesSummaryData.totals.cashOutByCurr.SAR.toLocaleString('en-US')} ر.س | {branchesSummaryData.totals.cashOutByCurr.USD.toLocaleString('en-US')} $
                      </div>
                    </td>
                    <td className="p-3.5 text-left font-mono text-[11px] tabular-nums">
                      <div>
                        {branchesSummaryData.totals.drawerLiquidityByCurr.YER.toLocaleString('en-US')} ر.ي
                      </div>
                      <div className="text-slate-300">
                        {branchesSummaryData.totals.drawerLiquidityByCurr.SAR.toLocaleString('en-US')} ر.س · {branchesSummaryData.totals.drawerLiquidityByCurr.USD.toLocaleString('en-US')} $
                      </div>
                    </td>
                    <td className="p-3.5 text-left font-mono tabular-nums text-emerald-300">
                      {formatCurrency(branchesSummaryData.totals.netProfitYER)}
                    </td>
                    <td className="p-3.5 print:hidden" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 1: قائمة التقارير الأخرى (الشاشة الرئيسية للتقارير)    */}
      {/* تضم الـ 14 تقريراً المطلوبة بالاسم                           */}
      {/* ======================================================== */}
      {activeView === 'hub' && (
        <div className="space-y-5 animate-in fade-in duration-150">
          {/* Executive Summary Strip: Sales (Tri-Currency), Net Profit, Low Stock */}
          {!isReadingMode && (() => {
            const sarRate = getCurrencyRateInYER('SAR') || 140;
            const usdRate = getCurrencyRateInYER('USD') || 530;
            const netSalesSAR = incomeStatementData.netSalesYER / sarRate;
            const netSalesUSD = incomeStatementData.netSalesYER / usdRate;
            const lowStockItems = scopedProducts.filter(
              (p) => p.quantity <= (p.minAlertQuantity || 5),
            );

            return (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 print:hidden">
                {/* 1. ملخص المبيعات بالعملات الثلاث */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                        ملخص المبيعات (بالعملات الثلاث)
                      </span>
                      <div className="text-lg sm:text-xl font-black text-slate-900 dark:text-white mt-1 tabular-nums">
                        {formatCurrency(incomeStatementData.netSalesYER)}
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      ر.س:{' '}
                      {netSalesSAR.toLocaleString('en-US', {
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span>
                      $:{' '}
                      {netSalesUSD.toLocaleString('en-US', {
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span>• {incomeStatementData.invoiceCount} فاتورة</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('sales')}
                    className="self-start text-xs font-bold text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                  >
                    عرض المبيعات والفواتير ←
                  </button>
                </div>

                {/* 2. ملخص الأرباح الصافية */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                        صافي الأرباح التقديري
                      </span>
                      <div
                        className={`text-lg sm:text-xl font-black mt-1 tabular-nums ${
                          incomeStatementData.netProfit >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatCurrency(incomeStatementData.netProfit)}
                      </div>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center shrink-0">
                      <DollarSign className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-400 tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>مجمل الربح: {formatCurrency(incomeStatementData.grossProfit)}</span>
                    <span>• الهامش: {incomeStatementData.netMarginPercent}%</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('income_statement')}
                    className="self-start text-xs font-bold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    فتح قائمة الدخل المفصلة ←
                  </button>
                </div>

                {/* 3. الأصناف منخفضة الكمية */}
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs flex flex-col justify-between gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-slate-500 dark:text-slate-400 block">
                        الأصناف منخفضة الكمية
                      </span>
                      <div
                        className={`text-lg sm:text-xl font-black mt-1 tabular-nums ${
                          lowStockItems.length > 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {lowStockItems.length} صنف
                      </div>
                    </div>
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                        lowStockItems.length > 0
                          ? 'bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400'
                          : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {lowStockItems.length > 0 ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                  {lowStockItems.length === 0 ? (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      جميع الأصناف متوفرة بكميات آمنة حالياً.
                    </p>
                  ) : (
                    <div className="space-y-1">
                      {lowStockItems.slice(0, 3).map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300"
                        >
                          <span className="truncate max-w-[160px]">{item.name}</span>
                          <span className="tabular-nums font-bold text-amber-700 dark:text-amber-400">
                            {item.quantity} / {item.minAlertQuantity || 5}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('warehouse')}
                    className="self-start text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline cursor-pointer"
                  >
                    إدارة المخزون والأصناف ←
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Filter Bar & Search inside Hub */}
          {!isReadingMode && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 print:hidden">
            {/* Category Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              <span className="text-xs font-bold text-slate-500 ml-1">التصنيف:</span>
              <button
                type="button"
                onClick={() => setHubCategoryFilter('all')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  hubCategoryFilter === 'all'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                كافة التقارير (14)
              </button>
              <button
                type="button"
                onClick={() => setHubCategoryFilter('محاسبية')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  hubCategoryFilter === 'محاسبية'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                التقارير المحاسبية
              </button>
              <button
                type="button"
                onClick={() => setHubCategoryFilter('مخزنية')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  hubCategoryFilter === 'مخزنية'
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                التقارير المخزنية
              </button>
              <button
                type="button"
                onClick={() => setHubCategoryFilter('إدارية وتجارية')}
                className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  hubCategoryFilter === 'إدارية وتجارية'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                إدارية وتجارية
              </button>
            </div>

            {/* Search Input */}
            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={hubSearchTerm}
                onChange={(e) => setHubSearchTerm(e.target.value)}
                placeholder="بحث في التقارير الـ 14..."
                className="w-full text-xs pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>
          )}

          {/* Grid of the 14 Reports */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredHubReports.map((report, index) => {
              const IconComp = report.icon;
              return (
                <div
                  key={report.id}
                  onClick={() => handleOpenHubReport(report)}
                  className="bg-white dark:bg-slate-900 rounded-2xl p-4 sm:p-5 border border-slate-200/90 dark:border-slate-800 shadow-xs hover:border-emerald-500/60 dark:hover:border-emerald-500/60 transition-all flex flex-col justify-between cursor-pointer group hover:shadow-md"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 group-hover:bg-emerald-50 dark:group-hover:bg-emerald-950/60 group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center justify-center font-bold">
                        <IconComp className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-mono text-slate-400">
                        #{String(index + 1).padStart(2, '0')}
                      </span>
                    </div>

                    <h3 className="font-bold text-sm text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors flex items-center justify-between">
                      <span>{report.title}</span>
                      <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </h3>

                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed line-clamp-2">
                      {report.description}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">{report.category}</span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-0.5">
                      <span>عرض التقرير</span>
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 1B: سجل حركات المستخدمين والأجهزة المرتبطة           */}
      {/* ======================================================== */}
      {activeView === 'user_device_activity' && (() => {
        const q = activitySearchTerm.trim().toLowerCase();
        const filteredActivityLogs = scopedAuditLogs.filter((entry) => {
          if (activityCategoryFilter === 'users_devices') {
            const matchesCat = [
              'user_create',
              'user_edit',
              'user_delete',
              'user_switch',
              'network_sync',
              'subscription_update',
              'security_change',
              'failed_pin',
              'settings_change',
              'backup_restore',
            ].includes(entry.actionType);
            if (!matchesCat) return false;
          } else if (activityCategoryFilter === 'sales_cash') {
            const matchesCat = [
              'invoice_create',
              'invoice_edit',
              'invoice_delete',
              'invoice_restore',
              'invoice_adjust',
              'sales_return',
              'purchase_return',
              'voucher_create',
              'voucher_edit',
              'voucher_delete',
              'drawer_transfer',
              'shift_closure',
              'cheque_status',
            ].includes(entry.actionType);
            if (!matchesCat) return false;
          } else if (activityCategoryFilter === 'inventory') {
            const matchesCat = [
              'product_add',
              'product_edit',
              'product_delete',
              'price_change',
              'stock_writeoff',
              'stock_adjustment',
              'warehouse_transfer',
              'transfer_approve',
              'transfer_reject',
            ].includes(entry.actionType);
            if (!matchesCat) return false;
          }
          if (!q) return true;
          return (
            entry.actorName.toLowerCase().includes(q) ||
            entry.description.toLowerCase().includes(q) ||
            (entry.entityRef && entry.entityRef.toLowerCase().includes(q)) ||
            entry.actionType.toLowerCase().includes(q)
          );
        });

        const onlineDevicesCount = networkDevices.filter((d) => d.isOnline).length;

        return (
          <div className="space-y-4 animate-in fade-in duration-150">
            {/* Header & KPI Strip */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <History className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="font-black text-base text-slate-900 dark:text-white">
                      سجل حركات المستخدمين والأجهزة المرتبطة
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      متابعة مختصرة لنشاط الموظفين والأجهزة المرتبطة عبر الشبكة المحلية والسحابة
                    </p>
                  </div>
                </div>

                {currentRolePermissions.workPermissions.canViewAuditLog && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('audit_log')}
                    className="px-3.5 py-2 rounded-xl border border-purple-200 dark:border-purple-800 bg-purple-50 dark:bg-purple-950/40 text-purple-800 dark:text-purple-200 hover:bg-purple-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>فتح سجل الرقابة والأمان الكامل</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-500 block">المستخدمون في النظام</span>
                  <strong className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
                    {systemUsers.length || 1}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-500 block">الأجهزة المتصلة / المسجلة</span>
                  <strong className="text-lg font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {onlineDevicesCount} / {Math.max(1, networkDevices.length)}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-500 block">وضع هذا الجهاز بالشبكة</span>
                  <strong className="text-sm font-black text-slate-900 dark:text-white">
                    {lanConfig.roleMode === 'primary' ? 'جهاز رئيسي (Host)' : 'جهاز فرعي (Terminal)'}
                  </strong>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700">
                  <span className="text-[11px] text-slate-500 block">إجمالي الحركات المرصودة</span>
                  <strong className="text-lg font-black text-purple-600 dark:text-purple-400 tabular-nums">
                    {scopedAuditLogs.length}
                  </strong>
                </div>
              </div>
            </div>

            {/* Devices Overview Cards */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-black text-slate-800 dark:text-white flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-emerald-600" />
                  <span>حالة الأجهزة المرتبطة والجلسة الحالية</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveTab('settings')}
                  className="text-[11px] font-bold text-emerald-600 hover:underline cursor-pointer"
                >
                  إدارة الأجهزة والشبكة من الإعدادات
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
                <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Laptop className="w-4 h-4 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 dark:text-white truncate">
                        {lanConfig.deviceName || 'هذا الجهاز'} (الحالي)
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {lanConfig.roleMode === 'primary' ? 'رئيسي' : 'فرعي'} · رمز {lanConfig.pairingCode || '—'}
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 text-[10px] font-bold shrink-0">
                    نشط الآن
                  </span>
                </div>

                {networkDevices
                  .filter((d) => !d.isCurrentDevice)
                  .map((dev) => (
                    <div
                      key={dev.id}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-800/40 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Laptop className="w-4 h-4 text-slate-500 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 dark:text-white truncate">
                            {dev.deviceName}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate tabular-nums">
                            {dev.roleMode === 'primary' ? 'رئيسي' : 'فرعي'} · آخر مزامنة: {dev.lastSyncAt ? dev.lastSyncAt.slice(0, 16).replace('T', ' ') : '—'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                          dev.isOnline
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300'
                            : 'bg-slate-200 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {dev.isOnline ? 'متصل' : 'غير متصل'}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Activity Search & Filter */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'all' as const, label: `جميع الحركات (${scopedAuditLogs.length})` },
                  { id: 'users_devices' as const, label: 'المستخدمون والأجهزة والمزامنة' },
                  { id: 'sales_cash' as const, label: 'الفواتير والصناديق' },
                  { id: 'inventory' as const, label: 'المخزون والأسعار' },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActivityCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold transition-colors cursor-pointer ${
                      activityCategoryFilter === cat.id
                        ? 'bg-purple-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <div className="relative flex-1 min-w-[200px] sm:max-w-xs">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={activitySearchTerm}
                  onChange={(e) => setActivitySearchTerm(e.target.value)}
                  placeholder="بحث باسم المستخدم أو الحركة أو المرجع..."
                  className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-purple-500/30"
                />
              </div>
            </div>

            {/* Concise Activity Table */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-right border-collapse">
                  <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-3.5">التوقيت</th>
                      <th className="p-3.5">المستخدم / الصلاحية</th>
                      <th className="p-3.5">الحدث والمرجع</th>
                      <th className="p-3.5">التفاصيل المختصرة</th>
                      <th className="p-3.5 text-center">الأهمية</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredActivityLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-10 text-center text-slate-400">
                          لا توجد حركات مسجلة مطابقة حالياً.
                        </td>
                      </tr>
                    ) : (
                      filteredActivityLogs.slice(0, 60).map((entry) => (
                        <tr key={entry.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                          <td className="p-3.5 font-mono text-[11px] text-slate-500 tabular-nums whitespace-nowrap">
                            {new Date(entry.timestamp).toLocaleString('en-GB', {
                              year: 'numeric',
                              month: '2-digit',
                              day: '2-digit',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="p-3.5">
                            <div className="font-bold text-slate-900 dark:text-white">{entry.actorName}</div>
                            <div className="text-[10px] text-slate-400">{entry.actorRole}</div>
                          </td>
                          <td className="p-3.5 font-mono text-[11px] text-slate-700 dark:text-slate-300">
                            <span className="font-bold block font-sans">{entry.actionType}</span>
                            {entry.entityRef && <span className="text-slate-400">#{entry.entityRef}</span>}
                          </td>
                          <td className="p-3.5 text-slate-700 dark:text-slate-200">{entry.description}</td>
                          <td className="p-3.5 text-center">
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                entry.severity === 'critical'
                                  ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                  : entry.severity === 'warning'
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                  : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                              }`}
                            >
                              {entry.severity === 'critical'
                                ? 'حرج'
                                : entry.severity === 'warning'
                                ? 'تنبيه'
                                : 'اعتيادي'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* VIEW 1C: تقرير حركة الصندوق والعملات الثلاث               */}
      {/* ======================================================== */}
      {activeView === 'cash_currency_movement' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Currency Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {cashCurrencyData.currencySummaries.map((cs) => (
              <div
                key={cs.code}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-xs space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-800 dark:text-white">{cs.label}</span>
                  <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-bold">
                    {cs.drawersCount} صناديق
                  </span>
                </div>
                <div className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {cs.balanceInCurr.toLocaleString('en-US')} {cs.symbol}
                </div>
                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  المعادل: {formatCurrency(cs.balanceYER)}
                </div>
                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-[11px] font-mono tabular-nums">
                  <div>
                    <span className="text-slate-400 block font-sans">الوارد/المقبوض</span>
                    <strong className="text-emerald-600">+{cs.totalIn.toLocaleString('en-US')}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block font-sans">الصادر/المدفوع</span>
                    <strong className="text-rose-600">-{cs.totalOut.toLocaleString('en-US')}</strong>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Filter Strip */}
          {!isReadingMode && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs print:hidden">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={cashCurrencyFilter}
                  onChange={(e) => setCashCurrencyFilter(e.target.value as 'all' | 'YER' | 'SAR' | 'USD')}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="all">جميع العملات</option>
                  <option value="YER">ريال يمني (YER)</option>
                  <option value="SAR">ريال سعودي (SAR)</option>
                  <option value="USD">دولار أمريكي (USD)</option>
                </select>
                <select
                  value={cashDrawerFilter}
                  onChange={(e) => setCashDrawerFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="all">كافة الصناديق والخزائن</option>
                  {scopedCashDrawers.map((d) => (
                    <option key={d.id} value={d.name}>
                      {d.name} ({d.currencySymbol})
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={cashDateFrom}
                  onChange={(e) => setCashDateFrom(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
                <span className="text-slate-400">←</span>
                <input
                  type="date"
                  value={cashDateTo}
                  onChange={(e) => setCashDateTo(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                />
              </div>

              <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums">
                <span className="text-emerald-600 font-bold">
                  الوارد: +{formatCurrency(cashCurrencyData.totalBaseIn)}
                </span>
                <span className="text-rose-600 font-bold">
                  الصادر: -{formatCurrency(cashCurrencyData.totalBaseOut)}
                </span>
                <span className="font-black text-slate-900 dark:text-white">
                  الصافي: {formatCurrency(cashCurrencyData.netBaseFlow)}
                </span>
              </div>
            </div>
          )}

          {/* Chronological Movement Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3">التاريخ</th>
                    <th className="p-3">المرجع</th>
                    <th className="p-3">النوع</th>
                    <th className="p-3">الصندوق / الحساب</th>
                    <th className="p-3">البيان</th>
                    <th className="p-3 text-left text-emerald-700 dark:text-emerald-400">وارد (+)</th>
                    <th className="p-3 text-left text-rose-700 dark:text-rose-400">صادر (-)</th>
                    <th className="p-3 text-center">العملة / الصرف</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cashCurrencyData.filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        لا توجد حركات نقدية أو تحويلات مطابقة لمعايير التصفية.
                      </td>
                    </tr>
                  ) : (
                    cashCurrencyData.filteredRows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="p-3 font-mono text-slate-500 tabular-nums whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="p-3 font-mono font-bold text-slate-900 dark:text-white whitespace-nowrap">
                          <div>{row.refNo}</div>
                          {row.referenceNumber && (
                            <div className="text-[10px] text-amber-700 dark:text-amber-300">
                              حوالة: {row.referenceNumber}
                            </div>
                          )}
                        </td>
                        <td className="p-3 font-semibold">{row.kindLabel}</td>
                        <td className="p-3 font-bold text-slate-700 dark:text-slate-200">
                          {row.drawerName}
                        </td>
                        <td className="p-3 text-slate-600 dark:text-slate-300 max-w-xs truncate">
                          {row.description}
                        </td>
                        <td className="p-3 text-left font-mono font-bold text-emerald-600 tabular-nums whitespace-nowrap">
                          {row.inAmount > 0 ? `+${row.inAmount.toLocaleString('en-US')}` : '—'}
                        </td>
                        <td className="p-3 text-left font-mono font-bold text-rose-600 tabular-nums whitespace-nowrap">
                          {row.outAmount > 0 ? `-${row.outAmount.toLocaleString('en-US')}` : '—'}
                        </td>
                        <td className="p-3 text-center font-mono text-[11px] whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-bold">
                            {row.currencyCode}
                          </span>
                          {row.currencyCode !== 'YER' && (
                            <div className="text-[10px] text-slate-400 mt-0.5">
                              × {row.exchangeRate}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 1D: كشف المديونيات والمستحقات وأعمار الديون           */}
      {/* ======================================================== */}
      {activeView === 'receivables_payables' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* KPI Summary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-800 p-4">
              <span className="text-xs text-slate-500 block">إجمالي ذمم العملاء (لك)</span>
              <strong className="text-lg font-mono font-black text-emerald-600 tabular-nums mt-1 block">
                {formatCurrency(receivablesPayablesData.totalReceivablesYER)}
              </strong>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-800 p-4">
              <span className="text-xs text-slate-500 block">إجمالي مستحقات الموردين (عليك)</span>
              <strong className="text-lg font-mono font-black text-rose-600 tabular-nums mt-1 block">
                {formatCurrency(receivablesPayablesData.totalPayablesYER)}
              </strong>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-800 p-4">
              <span className="text-xs text-slate-500 block">صافي الموقف (ذمم − التزامات)</span>
              <strong className="text-lg font-mono font-black text-indigo-600 tabular-nums mt-1 block">
                {formatCurrency(receivablesPayablesData.netPositionYER)}
              </strong>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800 p-4">
              <span className="text-xs text-slate-500 block">حسابات متأخرة / متجاوزة للسقف</span>
              <strong className="text-lg font-mono font-black text-amber-600 tabular-nums mt-1 block">
                {receivablesPayablesData.totalOverdueParties} حساب
              </strong>
            </div>
          </div>

          {/* Filter Strip */}
          {!isReadingMode && (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs print:hidden">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { id: 'all' as const, label: 'الكل (عملاء وموردين)' },
                  { id: 'customer' as const, label: 'مديونيات العملاء' },
                  { id: 'supplier' as const, label: 'مستحقات الموردين' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setDuesPartyTab(t.id)}
                    className={`px-3 py-1.5 rounded-xl font-bold cursor-pointer ${
                      duesPartyTab === t.id
                        ? 'bg-rose-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setDuesOnlyOverdue((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl font-bold border cursor-pointer ${
                    duesOnlyOverdue
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800'
                  }`}
                >
                  المتأخرة / المتجاوزة فقط
                </button>
              </div>
              <div className="relative min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={duesSearchTerm}
                  onChange={(e) => setDuesSearchTerm(e.target.value)}
                  placeholder="بحث باسم العميل أو المورد أو الهاتف..."
                  className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </div>
            </div>
          )}

          {/* Aging Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-3">الطرف</th>
                    <th className="p-3">النوع</th>
                    <th className="p-3 text-left">الرصيد المستحق</th>
                    <th className="p-3">السقف الائتماني</th>
                    <th className="p-3 text-left">0-30 يوم</th>
                    <th className="p-3 text-left">31-60 يوم</th>
                    <th className="p-3 text-left">61-90 يوم</th>
                    <th className="p-3 text-left">+90 يوم</th>
                    <th className="p-3 text-center print:hidden">إجراء سريع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {receivablesPayablesData.filtered.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-8 text-center text-slate-400">
                        لا توجد مديونيات أو مستحقات مفتوحة مطابقة.
                      </td>
                    </tr>
                  ) : (
                    receivablesPayablesData.filtered.map((row) => (
                      <tr key={row.party.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="p-3">
                          <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                            <span>{row.party.name}</span>
                            {row.isOverdue && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                                تنبيه استحقاق
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {row.party.phone || 'بدون هاتف'} · {row.openInvoicesCount} فواتير مفتوحة
                            {row.nextDueDate ? ` · أقرب استحقاق: ${row.nextDueDate}` : ''}
                          </div>
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              row.isCustomer
                                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            }`}
                          >
                            {row.isCustomer ? 'عميل (لك)' : 'مورد (عليك)'}
                          </span>
                        </td>
                        <td
                          className={`p-3 text-left font-mono font-black tabular-nums ${
                            row.isCustomer ? 'text-emerald-600' : 'text-rose-600'
                          }`}
                        >
                          {formatCurrency(row.balanceAmountYER)}
                        </td>
                        <td className="p-3 min-w-[130px]">
                          {row.creditLimit > 0 ? (
                            <div className="space-y-1">
                              <div className="flex justify-between text-[10px] font-mono tabular-nums">
                                <span>{formatCurrency(row.creditLimit)}</span>
                                <span className={row.exceedsLimit ? 'text-rose-600 font-bold' : ''}>
                                  {row.limitUsagePct}%
                                </span>
                              </div>
                              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div
                                  className={`h-full ${
                                    row.exceedsLimit
                                      ? 'bg-rose-600'
                                      : row.limitUsagePct >= 80
                                      ? 'bg-amber-500'
                                      : 'bg-emerald-500'
                                  }`}
                                  style={{ width: `${row.limitUsagePct}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">غير محدد</span>
                          )}
                        </td>
                        <td className="p-3 text-left font-mono tabular-nums">
                          {row.bucket0to30 > 0 ? formatCurrency(row.bucket0to30) : '—'}
                        </td>
                        <td className="p-3 text-left font-mono tabular-nums text-amber-600">
                          {row.bucket31to60 > 0 ? formatCurrency(row.bucket31to60) : '—'}
                        </td>
                        <td className="p-3 text-left font-mono tabular-nums text-orange-600">
                          {row.bucket61to90 > 0 ? formatCurrency(row.bucket61to90) : '—'}
                        </td>
                        <td className="p-3 text-left font-mono font-bold tabular-nums text-rose-600">
                          {row.bucket90Plus > 0 ? formatCurrency(row.bucket90Plus) : '—'}
                        </td>
                        <td className="p-3 text-center print:hidden">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                openWorkspaceNode({
                                  id: row.isCustomer ? 'finance:receipt' : 'finance:payment',
                                  label: row.isCustomer ? 'سند قبض' : 'سند صرف',
                                  tab: 'vouchers',
                                  treeNodeId: row.isCustomer ? 'finance:receipt' : 'finance:payment',
                                  subConfig: {
                                    vouchersSubView: 'new',
                                    vouchersType: row.isCustomer ? 'receipt' : 'payment',
                                  },
                                })
                              }
                              className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-bold cursor-pointer"
                            >
                              {row.isCustomer ? 'تحصيل' : 'سداد'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setPartyStatementTypeFilter(row.party.type as 'customer' | 'supplier');
                                setSelectedPartyId(row.party.id);
                                setActiveView('party_statement');
                              }}
                              className="px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 text-[10px] font-bold cursor-pointer"
                            >
                              كشف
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
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 2: تقرير ميزان المراجعة                              */}
      {/* جدول الحسابات: الحساب، العملة، رصيد يمني، رصيد أجنبي       */}
      {/* إظهار الفارق في الأسفل: الفارق : 0                       */}
      {/* ======================================================== */}
      {activeView === 'trial_balance' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Header Card */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs">
                  <Scale className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-slate-900 dark:text-white">
                    تقرير ميزان المراجعة العام (Trial Balance)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    التحقق من توازن الحسابات المالية (المدين والدائن) بالريال اليمني والعملات الأجنبية
                  </p>
                </div>
              </div>
            </div>

            {/* Search & Compact toggle (#32) within Trial Balance */}
            {!isReadingMode && (
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setTrialBalanceCompact(false)}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    !trialBalanceCompact
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  عرض تفصيلي
                </button>
                <button
                  type="button"
                  onClick={() => setTrialBalanceCompact(true)}
                  className={`px-3 py-1 rounded-lg cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    trialBalanceCompact
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  ميزان مختصر (4 مجموعات)
                </button>
              </div>
              {!trialBalanceCompact && (
              <div className="relative sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  value={trialBalanceSearch}
                  onChange={(e) => setTrialBalanceSearch(e.target.value)}
                  placeholder="تصفية الحسابات..."
                  className="w-full text-xs pr-8 pl-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-hidden"
                />
              </div>
              )}
            </div>
            )}
          </div>

          {/* #38 أرشفة وترحيل قيود اليومية القديمة */}
          {!isReadingMode && (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 shadow-xs space-y-3 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs">
                <Archive className="w-4 h-4 text-amber-600 shrink-0" />
                <div>
                  <span className="font-bold text-slate-900 dark:text-white">
                    أرشفة قيود اليومية القديمة لتسريع الدفتر العام
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">
                    القيود النشطة: {scopedJournalEntries.length} · القيود المؤرشفة: {archivedJournalEntries.length}
                  </span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="text-[11px] font-bold text-slate-500">أقدم من:</span>
                <input
                  type="date"
                  value={archiveCutoffDate}
                  onChange={(e) => setArchiveCutoffDate(e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    const res = archiveOldJournalEntries(archiveCutoffDate);
                    setArchiveFeedback(res.message);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  أرشفة القيود القديمة
                </button>
                {archivedJournalEntries.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowArchivedPanel((v) => !v)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      {showArchivedPanel ? 'إخفاء الأرشيف' : `عرض الأرشيف (${archivedJournalEntries.length})`}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const cnt = restoreArchivedJournals();
                        setArchiveFeedback(`تمت استعادة ${cnt} قيد من الأرشيف إلى الدفتر النشط.`);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>استعادة الكل</span>
                    </button>
                  </>
                )}
              </div>
            </div>
            {archiveFeedback && (
              <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold">
                {archiveFeedback}
              </div>
            )}
            {showArchivedPanel && archivedJournalEntries.length > 0 && (
              <div className="max-h-44 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {archivedJournalEntries.map((j) => (
                  <div key={j.id} className="p-2.5 flex items-center justify-between gap-3">
                    <div>
                      <span className="font-mono font-bold text-slate-600 dark:text-slate-300 ml-2">{j.entryNumber}</span>
                      <span className="font-bold text-slate-900 dark:text-white">{j.description}</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono text-[11px] tabular-nums text-slate-500">
                      <span>{j.date}</span>
                      <span className="font-bold text-emerald-600">{formatCurrency(j.totalDebit)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
          )}

          {/* Table Container */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4">كود الحساب</th>
                    <th className="py-3 px-4">اسم الحساب المحاسبي</th>
                    <th className="py-3 px-4 text-center">العملة</th>
                    <th className="py-3 px-4 text-left text-emerald-600 dark:text-emerald-400">
                      رصيد يمني (مدين)
                    </th>
                    <th className="py-3 px-4 text-left text-rose-600 dark:text-rose-400">
                      رصيد يمني (دائن)
                    </th>
                    <th className="py-3 px-4 text-left font-mono">رصيد أجنبي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {displayedTrialRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        لا توجد أرصدة أو قيود مالية مسجلة في ميزان المراجعة حتى الآن.
                      </td>
                    </tr>
                  ) : (
                    displayedTrialRows.map((row) => (
                      <tr
                        key={row.code}
                        className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-slate-500">
                          {row.code}
                        </td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          {row.name}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-600 dark:text-slate-400">
                          {row.currency}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.debitYemeni > 0 ? row.debitYemeni.toLocaleString('en-US') : '-'}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {row.creditYemeni > 0 ? row.creditYemeni.toLocaleString('en-US') : '-'}
                        </td>
                        <td className="py-3 px-4 text-left font-mono tabular-nums text-slate-700 dark:text-slate-300 font-semibold">
                          {row.balanceForeign.toLocaleString('en-US')} {row.foreignSymbol}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* ======================================================== */}
            {/* الشريط السفلي لميزان المراجعة: عرض الأرصدة وإظهار الفارق: */}
            {/* الفارق : 0                                               */}
            {/* ======================================================== */}
            <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-mono">
                {/* إجمالي المدين باليمني */}
                <div className="bg-slate-800/90 px-3.5 py-2 rounded-xl border border-emerald-900/60">
                  <span className="text-slate-400 block text-[11px] font-sans">
                    إجمالي المدين (يمني):
                  </span>
                  <span className="text-emerald-400 font-black text-base tabular-nums">
                    {totalTrialDebit.toLocaleString('en-US')} يمني
                  </span>
                </div>

                {/* إجمالي الدائن باليمني */}
                <div className="bg-slate-800/90 px-3.5 py-2 rounded-xl border border-rose-900/60">
                  <span className="text-slate-400 block text-[11px] font-sans">
                    إجمالي الدائن (يمني):
                  </span>
                  <span className="text-rose-400 font-black text-base tabular-nums">
                    {totalTrialCredit.toLocaleString('en-US')} يمني
                  </span>
                </div>

                {/* إظهار الفارق المطلوب: الفارق : 0 */}
                <div className="bg-slate-800/90 px-4 py-2 rounded-xl border border-slate-700 flex items-center gap-2">
                  <span className="text-slate-300 font-sans font-bold text-sm">
                    الفارق :
                  </span>
                  <span
                    className={`font-black text-lg tabular-nums ${
                      trialDifference === 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {trialDifference.toLocaleString('en-US')}
                  </span>
                  <span className="text-xs text-slate-400 font-sans">يمني</span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="flex items-center gap-2">
                {trialBalanceRows.length === 0 ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-slate-400" />
                    <span>بانتظار تسجيل الأرصدة والقيود</span>
                  </div>
                ) : trialDifference === 0 ? (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>الميزان متوازن ومطابق بنسبة 100%</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-bold">
                    <AlertCircle className="w-4 h-4" />
                    <span>يوجد فارق بين المدين والدائن بمقدار {trialDifference.toLocaleString('en-US')} يمني</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 3: تقرير حركة الأصناف                                */}
      {/* ======================================================== */}
      {activeView === 'item_movement' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {!selectedProduct ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center space-y-3">
              <Package className="w-10 h-10 text-amber-500 mx-auto" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                لم يُنشأ أي صنف في الدليل بعد
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                أضف أصنافك أولاً في قسم الأصناف والمخازن ليظهر سجل حركة كل صنف (الوارد والمنصرف والمتاح) بشكل تلقائي.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab('warehouse')}
                className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer"
              >
                الانتقال لإدارة المخازن والأصناف
              </button>
            </div>
          ) : (
            <>
              {/* Item Selector & Details Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] text-amber-600 dark:text-amber-400 font-bold block mb-1">
                      تقرير حركة وبطاقة الصنف التفصيلية
                    </span>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-black text-slate-900 dark:text-white">
                        حركة الصنف: {selectedProduct.name}
                      </h2>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                      <span>الباركود: <strong className="font-mono text-slate-700 dark:text-slate-300">{selectedProduct.barcode}</strong></span>
                      <span aria-hidden="true">·</span>
                      <span>التصنيف: {selectedProduct.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>الوحدة: {selectedProduct.unit}</span>
                      <span aria-hidden="true">·</span>
                      <span>سعر التكلفة: <strong className="font-mono tabular-nums">{formatCurrency(selectedProduct.costPrice)}</strong></span>
                      <span aria-hidden="true">·</span>
                      <span>سعر البيع: <strong className="font-mono tabular-nums">{formatCurrency(selectedProduct.salePrice)}</strong></span>
                    </div>
                  </div>

                  {/* Product Switcher & Period Filter */}
                  {!isReadingMode && (
                  <div className="flex flex-wrap items-center gap-2 print:hidden">
                    <label className="text-xs font-bold text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      الصنف:
                    </label>
                    <select
                      value={selectedProduct.id}
                      onChange={(e) => setSelectedProductId(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-amber-500 cursor-pointer"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.barcode})
                        </option>
                      ))}
                    </select>
                    <input
                      type="date"
                      value={itemDateFrom}
                      onChange={(e) => setItemDateFrom(e.target.value)}
                      title="من تاريخ"
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-mono"
                    />
                    <input
                      type="date"
                      value={itemDateTo}
                      onChange={(e) => setItemDateTo(e.target.value)}
                      title="إلى تاريخ"
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-2.5 py-2 text-xs font-mono"
                    />
                    {(itemDateFrom || itemDateTo) && (
                      <button
                        type="button"
                        onClick={() => {
                          setItemDateFrom('');
                          setItemDateTo('');
                        }}
                        className="px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                      >
                        كل الفترات
                      </button>
                    )}
                  </div>
                  )}
                </div>
              </div>

              {/* Movements Data Table */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
                <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/70 dark:bg-slate-800/40">
                  <span className="font-bold text-xs text-slate-800 dark:text-slate-200">
                    سجل القيود وحركات دخول وخروج الصنف:
                  </span>
                  <span className="text-xs text-slate-500">
                    {filteredItemMovements.length} حركة مسجلة
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-right border-collapse">
                    <thead>
                      <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                        <th className="py-3 px-4">التاريخ</th>
                        <th className="py-3 px-4">نوع الحركة والبيان</th>
                        <th className="py-3 px-4 text-center font-mono">رقم المرجع</th>
                        <th className="py-3 px-4">المستودع</th>
                        <th className="py-3 px-4 text-center text-emerald-600 dark:text-emerald-400 font-bold">
                          وارد (+)
                        </th>
                        <th className="py-3 px-4 text-center text-rose-600 dark:text-rose-400 font-bold">
                          منصرف (-)
                        </th>
                        <th className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white">
                          المتاح (الرصيد)
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredItemMovements.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-slate-400">
                            لا توجد حركات فواتير أو تحويلات مسجلة لهذا الصنف حتى الآن (الرصيد المتاح: {selectedProduct.quantity} {selectedProduct.unit}).
                          </td>
                        </tr>
                      ) : (
                        filteredItemMovements.map((mov) => (
                          <tr
                            key={mov.id}
                            className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                          >
                            <td className="py-3 px-4 font-mono text-slate-500 tabular-nums">
                              {mov.date}
                            </td>
                            <td className="py-3 px-4">
                              <div className="font-bold text-slate-900 dark:text-white">
                                {mov.type}
                              </div>
                              {mov.notes && (
                                <div className="text-[11px] text-slate-400">{mov.notes}</div>
                              )}
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-slate-600 dark:text-slate-400">
                              {mov.refNo}
                            </td>
                            <td className="py-3 px-4 font-medium text-slate-700 dark:text-slate-300">
                              {mov.warehouseName}
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums text-sm">
                              {mov.inQty > 0 ? `+${mov.inQty}` : '-'}
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums text-sm">
                              {mov.outQty > 0 ? `-${mov.outQty}` : '-'}
                            </td>
                            <td className="py-3 px-4 text-center font-mono font-bold text-slate-900 dark:text-white tabular-nums text-sm">
                              {mov.balance} {selectedProduct.unit}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* الشريط السفلي المتنقل بين المخازن */}
                <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
                    <span className="text-xs text-slate-400 font-bold whitespace-nowrap ml-1">
                      المخازن:
                    </span>
                    <button
                      type="button"
                      onClick={() => setMovementWarehouseFilter('all')}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                        movementWarehouseFilter === 'all'
                          ? 'bg-amber-600 text-white shadow-xs'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                      }`}
                    >
                      كافة المخازن
                    </button>
                    {scopedWarehouses.map((wh) => (
                      <button
                        key={wh.id}
                        type="button"
                        onClick={() => setMovementWarehouseFilter(wh.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                          movementWarehouseFilter === wh.id
                            ? 'bg-amber-600 text-white shadow-xs'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
                        }`}
                      >
                        {wh.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 sm:gap-4 text-xs font-mono">
                    <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                      <span className="text-slate-400 text-[10px] block font-sans">إجمالي الوارد</span>
                      <span className="font-bold text-emerald-400 text-sm tabular-nums">
                        +{totalInQty} {selectedProduct.unit}
                      </span>
                    </div>

                    <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
                      <span className="text-slate-400 text-[10px] block font-sans">إجمالي المنصرف</span>
                      <span className="font-bold text-rose-400 text-sm tabular-nums">
                        -{totalOutQty} {selectedProduct.unit}
                      </span>
                    </div>

                    <div className="bg-amber-950/80 px-3.5 py-1.5 rounded-lg border border-amber-800">
                      <span className="text-amber-300 text-[10px] block font-sans font-bold">
                        المتاح حالياً بالمخزن
                      </span>
                      <span className="font-black text-amber-400 text-base tabular-nums">
                        {currentAvailableQty} {selectedProduct.unit}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 3B: جرد المخزون التسعيوي (Valuation)                 */}
      {/* ======================================================== */}
      {activeView === 'stock_valuation' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center">
                <Boxes className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  تقرير جرد المخزون التسعيوي (رأس المال والقيمة البيعية)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  تقييم البضاعة المتوفرة بالتكلفة الفعلية مقابل السعر البيعي المتوقع وهامش الربح لكل صنف
                </p>
              </div>
            </div>

            {!isReadingMode && (
            <div className="flex items-center gap-2 print:hidden">
              <span className="text-xs font-bold text-slate-500">المستودع:</span>
              <select
                value={valuationWarehouseFilter}
                onChange={(e) => setValuationWarehouseFilter(e.target.value)}
                className="bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 dark:text-white cursor-pointer"
              >
                <option value="all">كافة المستودعات</option>
                {scopedWarehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">إجمالي الكميات بالمخزون</span>
              <span className="text-lg font-black font-mono tabular-nums text-slate-900 dark:text-white mt-1 block">
                {stockValuationData.totalQty.toLocaleString('en-US')} وحدة
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">قيمة مخزون أول المدة (#22)</span>
              <span className="text-lg font-black font-mono tabular-nums text-amber-700 dark:text-amber-400 mt-1 block">
                {formatCurrency(stockValuationData.openingInventoryValueYER)}
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">رأس المال الحالي بالتكلفة</span>
              <span className="text-lg font-black font-mono tabular-nums text-sky-700 dark:text-sky-400 mt-1 block">
                {formatCurrency(stockValuationData.totalCostCapital)}
              </span>
            </div>
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">القيمة البيعية المتوقعة</span>
              <span className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1 block">
                {formatCurrency(stockValuationData.totalRetailExpected)}
              </span>
            </div>
            <div className="bg-indigo-50/70 dark:bg-indigo-950/30 rounded-2xl border border-indigo-200 dark:border-indigo-800 p-4">
              <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300 block">
                الربح التقديري المتوقع
              </span>
              <span className="text-lg font-black font-mono tabular-nums text-indigo-800 dark:text-indigo-200 mt-1 block">
                {stockValuationData.totalExpectedProfit >= 0 ? '+' : ''}
                {formatCurrency(stockValuationData.totalExpectedProfit)}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4">الصنف</th>
                    <th className="py-3 px-4">المستودع</th>
                    <th className="py-3 px-4 text-center">الكمية المتوفرة</th>
                    <th className="py-3 px-4 text-left">سعر التكلفة</th>
                    <th className="py-3 px-4 text-left text-sky-700 dark:text-sky-400">إجمالي التكلفة</th>
                    <th className="py-3 px-4 text-left">سعر البيع</th>
                    <th className="py-3 px-4 text-left text-emerald-700 dark:text-emerald-400">القيمة البيعية</th>
                    <th className="py-3 px-4 text-left text-indigo-700 dark:text-indigo-300">الربح المتوقع</th>
                    <th className="py-3 px-4 text-center">حالة البيع</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stockValuationData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="p-6 text-center text-slate-400">
                        لا توجد أصناف مسجلة في المخزون بعد.
                      </td>
                    </tr>
                  ) : (
                    stockValuationData.rows.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                          <div>{row.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{row.barcode}</div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{row.warehouseName}</td>
                        <td className="py-3 px-4 text-center font-mono font-bold tabular-nums">
                          {row.quantity} {row.unit}
                        </td>
                        <td className="py-3 px-4 text-left font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCurrency(row.costPrice)}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-bold tabular-nums text-sky-700 dark:text-sky-400">
                          {formatCurrency(row.costTotal)}
                        </td>
                        <td className="py-3 px-4 text-left font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCurrency(row.salePrice)}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(row.retailTotal)}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-black tabular-nums text-indigo-700 dark:text-indigo-300">
                          {formatCurrency(row.expectedProfit)} ({row.marginPct}%)
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              row.isActive === false
                                ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                                : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                            }`}
                          >
                            {row.isActive === false ? 'متوقف عن البيع' : 'نشط'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 4: قائمة الدخل الختامية (حساب حي بالريال اليمني)    */}
      {/* ======================================================== */}
      {activeView === 'income_statement' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          {/* Header Card with Date Filter */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold text-xs">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h2 className="font-bold text-base text-slate-900 dark:text-white">
                  قائمة الدخل الختامية (مؤشر الأرباح والخسائر الفعلي)
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  المبيعات الصافية − تكلفة البضاعة المباعة − المصروفات التشغيلية = صافي الربح الفعلي (مقوم بالريال اليمني)
                </p>
              </div>
            </div>

            {!isReadingMode && (
            <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
              {/* #35 أزرار الفترات السريعة */}
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-1">
                {[
                  { id: 'daily' as const, label: 'يومي' },
                  { id: 'weekly' as const, label: 'أسبوعي' },
                  { id: 'monthly' as const, label: 'شهري' },
                  { id: 'yearly' as const, label: 'سنوي' },
                ].map((pr) => (
                  <button
                    key={pr.id}
                    type="button"
                    onClick={() => applyIncomePreset(pr.id)}
                    className="px-2.5 py-1 rounded-lg hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {pr.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-bold text-slate-500">من:</span>
                <input
                  type="date"
                  value={incomeDateFrom}
                  onChange={(e) => setIncomeDateFrom(e.target.value)}
                  className="bg-transparent font-mono font-bold text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 bg-slate-50 dark:bg-slate-800 px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700">
                <span className="font-bold text-slate-500">إلى:</span>
                <input
                  type="date"
                  value={incomeDateTo}
                  onChange={(e) => setIncomeDateTo(e.target.value)}
                  className="bg-transparent font-mono font-bold text-slate-900 dark:text-white focus:outline-none"
                />
              </div>
            </div>
            )}
          </div>

          {/* 4-Card Live P&L Equation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">صافي المبيعات (بعد المرتجع والخصم)</span>
              <span className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-400 mt-1 block">
                {formatCurrency(incomeStatementData.netSalesYER)}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                عدد الفواتير: {incomeStatementData.invoiceCount}
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">تكلفة البضاعة المباعة (COGS)</span>
              <span className="text-lg font-black font-mono tabular-nums text-sky-700 dark:text-sky-400 mt-1 block">
                − {formatCurrency(incomeStatementData.cogsYER)}
              </span>
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 mt-0.5 block font-mono tabular-nums">
                مجمل الربح: {formatCurrency(incomeStatementData.grossProfit)} ({incomeStatementData.grossMarginPercent}%)
              </span>
            </div>

            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <span className="text-xs text-slate-500 block">المصروفات التشغيلية وسندات الصرف</span>
              <span className="text-lg font-black font-mono tabular-nums text-rose-700 dark:text-rose-400 mt-1 block">
                − {formatCurrency(incomeStatementData.operatingExpensesYER)}
              </span>
              <span className="text-[11px] text-slate-400 mt-0.5 block">
                خصومات ومرتجعات: {formatCurrency(incomeStatementData.salesDiscountsYER + incomeStatementData.salesReturnsYER)}
              </span>
            </div>

            <div
              className={`rounded-2xl border p-4 ${
                incomeStatementData.netProfit >= 0
                  ? 'bg-emerald-50/80 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800'
                  : 'bg-rose-50/80 dark:bg-rose-950/30 border-rose-300 dark:border-rose-800'
              }`}
            >
              <span className="text-xs font-bold text-slate-700 dark:text-slate-200 block">
                صافي الربح / الخسارة الفعلية
              </span>
              <span
                className={`text-lg font-black font-mono tabular-nums mt-1 block ${
                  incomeStatementData.netProfit >= 0
                    ? 'text-emerald-700 dark:text-emerald-300'
                    : 'text-rose-700 dark:text-rose-300'
                }`}
              >
                {formatCurrency(incomeStatementData.netProfit)}
              </span>
              <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300 mt-0.5 block font-mono tabular-nums">
                هامش صافي الربح (#40): {incomeStatementData.netMarginPercent}%
              </span>
            </div>
          </div>

          {/* Income Statement Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4">كود الحساب</th>
                    <th className="py-3 px-4">إسم الحساب</th>
                    <th className="py-3 px-4">التصنيف المحاسبي</th>
                    <th className="py-3 px-4 text-left text-emerald-600 dark:text-emerald-400 font-bold">
                      مدين
                    </th>
                    <th className="py-3 px-4 text-left text-rose-600 dark:text-rose-400 font-bold">
                      دائن
                    </th>
                    <th className="py-3 px-4">البيان والملاحظات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {/* 1. قسم الحسابات الإيرادية */}
                  <tr className="bg-indigo-50/40 dark:bg-indigo-950/20 font-bold text-indigo-950 dark:text-indigo-200">
                    <td colSpan={6} className="py-2.5 px-4 text-xs font-black">
                      أولاً: الحسابات الإيرادية (Revenues)
                    </td>
                  </tr>
                  {incomeStatementData.revenueRows.map((row) => (
                    <tr
                      key={row.code}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-500">
                        {row.code}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {row.name}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{row.category}</td>
                      <td className="py-3 px-4 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {row.debit > 0 ? row.debit.toLocaleString('en-US') : '-'}
                      </td>
                      <td className="py-3 px-4 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {row.credit > 0 ? row.credit.toLocaleString('en-US') : '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px]">{row.notes}</td>
                    </tr>
                  ))}

                  {/* 2. قسم الحسابات المصروفية */}
                  <tr className="bg-rose-50/40 dark:bg-rose-950/20 font-bold text-rose-950 dark:text-rose-200">
                    <td colSpan={6} className="py-2.5 px-4 text-xs font-black">
                      ثانياً: المرتجعات والخصومات وتكلفة البضاعة والمصروفات (Expenses & COGS)
                    </td>
                  </tr>
                  {incomeStatementData.expenseRows.map((row) => (
                    <tr
                      key={row.code}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-slate-500">
                        {row.code}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">
                        {row.name}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{row.category}</td>
                      <td className="py-3 px-4 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                        {row.debit > 0 ? row.debit.toLocaleString('en-US') : '-'}
                      </td>
                      <td className="py-3 px-4 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                        {row.credit > 0 ? row.credit.toLocaleString('en-US') : '-'}
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-[11px]">{row.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* شريط سفلي يوضح صافي الأرباح المحسوب لحظياً */}
            <div className="bg-slate-900 text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs font-mono">
                <div className="bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-700">
                  <span className="text-slate-400 text-[11px] block font-sans">
                    صافي المبيعات + الإيرادات:
                  </span>
                  <span className="text-white font-bold text-sm tabular-nums">
                    {(incomeStatementData.netSalesYER + incomeStatementData.otherRevenuesYER).toLocaleString('en-US')} يمني
                  </span>
                </div>

                <div className="bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-700">
                  <span className="text-slate-400 text-[11px] block font-sans">
                    التكلفة + المصروفات التشغيلية:
                  </span>
                  <span className="text-slate-300 font-bold text-sm tabular-nums">
                    {(incomeStatementData.cogsYER + incomeStatementData.operatingExpensesYER).toLocaleString('en-US')} يمني
                  </span>
                </div>

                <div className="bg-slate-800 px-3.5 py-2 rounded-xl border border-slate-700">
                  <span className="text-slate-400 text-[11px] block font-sans">
                    هوامش الربحية (%):
                  </span>
                  <span className="text-indigo-300 font-bold text-sm tabular-nums">
                    إجمالي {incomeStatementData.grossMarginPercent}% · صافي {incomeStatementData.netMarginPercent}%
                  </span>
                </div>

                <div className="bg-emerald-950/90 px-5 py-2 rounded-xl border border-emerald-700 shadow-md flex items-center gap-2.5">
                  <span className="text-emerald-300 font-sans font-bold text-sm">
                    {incomeStatementData.netProfit >= 0 ? 'صافي الربح الفعلي :' : 'صافي الخسارة :'}
                  </span>
                  <span
                    className={`font-black text-xl tabular-nums ${
                      incomeStatementData.netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {incomeStatementData.netProfit.toLocaleString('en-US')}
                  </span>
                  <span className="text-xs text-emerald-200 font-sans font-bold">يمني</span>
                </div>
              </div>

              {/* Tafqeet in Arabic */}
              <div className="text-left text-xs text-slate-300">
                <span className="text-slate-400 block text-[10px]">المبلغ كتابة بالريال اليمني:</span>
                <span className="font-bold text-emerald-300">
                  {incomeStatementData.netProfit < 0
                    ? `خسارة صافية قدرها ${tafqeet(Math.abs(incomeStatementData.netProfit), 'ريال يمني')}`
                    : tafqeet(incomeStatementData.netProfit, 'ريال يمني')}
                </span>
              </div>
            </div>
          </div>

          {/* ملخص الأرباح والمصروفات التفصيلي للفترة المحددة */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-2.5">
              <div>
                <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                  ملخص الأرباح والمصروفات التشغيلية للفترة ({incomeDateFrom} — {incomeDateTo})
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  توزيع المصروفات الفعلية حسب التبويب ومقارنتها بمجمل الربح المحقق
                </p>
              </div>
              <span className="font-mono font-black text-xs text-rose-600 dark:text-rose-400 tabular-nums">
                إجمالي المصروفات: {formatCurrency(incomeStatementData.operatingExpensesYER)}
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5 text-xs">
              {[
                { key: 'rent', label: 'إيجارات' },
                { key: 'salaries', label: 'رواتب وأجور' },
                { key: 'utilities', label: 'كهرباء وإنترنت' },
                { key: 'transport', label: 'نقل وشحن' },
                { key: 'hospitality', label: 'ضيافة ونظافة' },
                { key: 'maintenance', label: 'صيانة' },
                { key: 'general', label: 'مصاريف عامة' },
              ].map((cat) => {
                const val = incomeStatementData.expenseByCategory[cat.key] || 0;
                const sharePct =
                  incomeStatementData.operatingExpensesYER > 0
                    ? Math.round((val / incomeStatementData.operatingExpensesYER) * 100)
                    : 0;
                return (
                  <div
                    key={cat.key}
                    className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700"
                  >
                    <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block truncate">
                      {cat.label}
                    </span>
                    <span className="font-mono font-black text-slate-900 dark:text-white tabular-nums mt-1 block">
                      {Math.round(val).toLocaleString('en-US')} ر.ي
                    </span>
                    <span className="text-[10px] font-mono text-amber-600 dark:text-amber-400">
                      {sharePct}% من المصاريف
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* #33 + #37 + #38 المصاريف التشغيلية الثابتة ومراقبة الميزانية الشهرية */}
          {!isReadingMode && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 print:hidden">
            {/* #33 المصاريف التشغيلية الثابتة الشهرية */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white">
                    المصاريف التشغيلية الثابتة (#33)
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    إيجار المحل، رواتب ثابتة، اشتراكات إنترنت وكهرباء تُخصم لحساب صافي الربح الحقيقي
                  </p>
                </div>
                <span className="font-mono font-black text-rose-600 tabular-nums">
                  {formatCurrency(incomeStatementData.fixedExpensesYER)}
                </span>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Math.round(parseFloat(fixedAmount) || 0);
                  if (!fixedTitle.trim() || amt <= 0) return;
                  addFixedExpense({
                    title: fixedTitle.trim(),
                    category: fixedCategory,
                    monthlyAmountYER: amt,
                    isActive: true,
                  });
                  setFixedTitle('');
                  setFixedAmount('');
                }}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2"
              >
                <input
                  type="text"
                  value={fixedTitle}
                  onChange={(e) => setFixedTitle(e.target.value)}
                  placeholder="اسم المصروف (مثال: إيجار المحل)"
                  className="sm:col-span-2 px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-semibold"
                />
                <select
                  value={fixedCategory}
                  onChange={(e) => setFixedCategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="rent">إيجارات</option>
                  <option value="salaries">رواتب</option>
                  <option value="utilities">كهرباء ومياه</option>
                  <option value="general">أخرى</option>
                </select>
                <div className="flex gap-1">
                  <input
                    type="number"
                    min={1}
                    value={fixedAmount}
                    onChange={(e) => setFixedAmount(e.target.value)}
                    placeholder="المبلغ"
                    className="w-full px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold tabular-nums"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </form>

              <div className="space-y-1.5 max-h-48 overflow-y-auto">
                {fixedExpenses.length === 0 ? (
                  <p className="text-slate-400 text-center py-4">لا توجد مصاريف ثابتة مسجلة بعد.</p>
                ) : (
                  fixedExpenses.map((fe) => (
                    <div
                      key={fe.id}
                      className={`p-2.5 rounded-xl border flex items-center justify-between gap-2 ${
                        fe.isActive
                          ? 'border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40'
                          : 'border-slate-100 dark:border-slate-800 opacity-55'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">{fe.title}</span>
                        <span className="text-[10px] text-slate-400 mr-2">({fe.category})</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-black text-rose-600 tabular-nums">
                          {formatCurrency(fe.monthlyAmountYER)}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleFixedExpense(fe.id)}
                          className="text-indigo-600 cursor-pointer"
                          title={fe.isActive ? 'إيقاف مؤقتاً' : 'تفعيل'}
                        >
                          {fe.isActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5 text-slate-400" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteFixedExpense(fe.id)}
                          className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* #37 & #38 ميزانية المصروفات الشهرية التقديرية ومقارنتها بالفعلي */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 space-y-3 text-xs">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-2.5">
                <div>
                  <h3 className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Target className="w-4 h-4 text-amber-600" />
                    <span>مراقبة ميزانية المصروفات الشهرية (#38)</span>
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    تحديد سقف شهري لكل تبويب مصروف ومراقبة الانحراف والتجاوز الفعلي
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const lim = Math.round(parseFloat(budgetLimit) || 0);
                  if (lim <= 0) return;
                  const labels: Record<string, string> = {
                    rent: 'إيجارات',
                    salaries: 'رواتب وأجور',
                    utilities: 'كهرباء ومياه',
                    transport: 'نقل وشحن',
                    hospitality: 'ضيافة وقرطاسية',
                    maintenance: 'صيانة',
                    general: 'مصروفات عامة',
                  };
                  upsertMonthlyBudget(budgetCategory, labels[budgetCategory] || budgetCategory, lim);
                  setBudgetLimit('');
                }}
                className="grid grid-cols-1 sm:grid-cols-3 gap-2"
              >
                <select
                  value={budgetCategory}
                  onChange={(e) => setBudgetCategory(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  <option value="rent">إيجارات</option>
                  <option value="salaries">رواتب وأجور</option>
                  <option value="utilities">كهرباء ومياه</option>
                  <option value="transport">نقل وشحن</option>
                  <option value="hospitality">ضيافة وقرطاسية</option>
                  <option value="maintenance">صيانة</option>
                  <option value="general">مصروفات عامة</option>
                </select>
                <input
                  type="number"
                  min={1}
                  value={budgetLimit}
                  onChange={(e) => setBudgetLimit(e.target.value)}
                  placeholder="الحد الشهري (ر.ي)"
                  className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold tabular-nums"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                >
                  تحديد / تحديث الميزانية
                </button>
              </form>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {monthlyBudgets.length === 0 ? (
                  <p className="text-slate-400 text-center py-4">لم يتم تحديد سقوف ميزانية بعد.</p>
                ) : (
                  monthlyBudgets.map((bdg) => {
                    const actual = incomeStatementData.expenseByCategory[bdg.category] || 0;
                    const pct = bdg.budgetLimitYER > 0 ? Math.min(100, Math.round((actual / bdg.budgetLimitYER) * 100)) : 0;
                    const over = actual > bdg.budgetLimitYER;
                    return (
                      <div key={bdg.id} className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-900 dark:text-white">{bdg.categoryLabel}</span>
                          <div className="flex items-center gap-2">
                            <span className={`font-mono font-bold tabular-nums ${over ? 'text-rose-600' : 'text-emerald-600'}`}>
                              {actual.toLocaleString('en-US')} / {bdg.budgetLimitYER.toLocaleString('en-US')} ر.ي
                            </span>
                            {over && (
                              <span className="px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 text-[10px] font-bold">
                                تجاوز الميزانية!
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteMonthlyBudget(bdg.id)}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all ${over ? 'bg-rose-600' : pct > 80 ? 'bg-amber-500' : 'bg-emerald-600'}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 4B: كشف حساب تفصيلي للعملاء والموردين                */}
      {/* ======================================================== */}
      {activeView === 'party_statement' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-slate-900 dark:text-white">
                    كشف حساب تفصيلي للعملاء والموردين
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    متابعة الفواتير والمرتجعات وسندات القبض والصرف والرصيد التراكمي بالعملة المطلوبة
                  </p>
                </div>
              </div>

              {!isReadingMode && (
                <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
                  <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 p-0.5 font-bold">
                    {[
                      { id: 'all' as const, label: 'الكل' },
                      { id: 'customer' as const, label: 'العملاء' },
                      { id: 'supplier' as const, label: 'الموردون' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => {
                          setPartyStatementTypeFilter(t.id);
                          setSelectedPartyId('');
                        }}
                        className={`px-3 py-1 rounded-lg cursor-pointer transition-colors ${
                          partyStatementTypeFilter === t.id
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <select
                    value={partyStatementData.selectedParty?.id || ''}
                    onChange={(e) => setSelectedPartyId(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  >
                    {partyStatementData.eligibleParties.length === 0 ? (
                      <option value="">لا توجد حسابات عملاء أو موردين</option>
                    ) : (
                      partyStatementData.eligibleParties.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.type === 'supplier' ? 'مورد' : 'عميل'})
                        </option>
                      ))
                    )}
                  </select>

                  <select
                    value={partyCurrFilter}
                    onChange={(e) => setPartyCurrFilter(e.target.value as 'ALL_YER' | 'YER' | 'SAR' | 'USD')}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                  >
                    <option value="ALL_YER">الكل مقوم باليمني</option>
                    <option value="YER">عمليات يمني فقط</option>
                    <option value="SAR">عمليات سعودي فقط</option>
                    <option value="USD">عمليات دولار فقط</option>
                  </select>

                  <input
                    type="date"
                    value={partyDateFrom}
                    onChange={(e) => setPartyDateFrom(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                  <input
                    type="date"
                    value={partyDateTo}
                    onChange={(e) => setPartyDateTo(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
                  />
                  {partyStatementData.selectedParty && (
                    <button
                      type="button"
                      onClick={() => openModal('customerStatement', partyStatementData.selectedParty)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>كشف PDF رسمي</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {partyStatementData.selectedParty && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800">
                  <span className="text-slate-600 dark:text-slate-300 block font-bold">إجمالي المدين</span>
                  <span className="text-lg font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-300 mt-1 block">
                    {partyStatementData.totalDebit.toLocaleString('en-US')}{' '}
                    {partyCurrFilter === 'ALL_YER' || partyCurrFilter === 'YER' ? 'ر.ي' : partyCurrFilter === 'SAR' ? 'ر.س' : '$'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800">
                  <span className="text-slate-600 dark:text-slate-300 block font-bold">إجمالي الدائن</span>
                  <span className="text-lg font-black font-mono tabular-nums text-rose-700 dark:text-rose-300 mt-1 block">
                    {partyStatementData.totalCredit.toLocaleString('en-US')}{' '}
                    {partyCurrFilter === 'ALL_YER' || partyCurrFilter === 'YER' ? 'ر.ي' : partyCurrFilter === 'SAR' ? 'ر.س' : '$'}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800">
                  <span className="text-slate-600 dark:text-slate-300 block font-bold">
                    الرصيد النهائي ({partyStatementData.selectedParty.type === 'supplier' ? 'مستحق للمورد' : 'رصيد العميل'})
                  </span>
                  <span className="text-lg font-black font-mono tabular-nums text-blue-700 dark:text-blue-300 mt-1 block">
                    {partyStatementData.closingBalance.toLocaleString('en-US')}{' '}
                    {partyCurrFilter === 'ALL_YER' || partyCurrFilter === 'YER' ? 'ر.ي' : partyCurrFilter === 'SAR' ? 'ر.س' : '$'}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4">التاريخ</th>
                    <th className="py-3 px-4">نوع الحركة</th>
                    <th className="py-3 px-4 font-mono">المرجع</th>
                    <th className="py-3 px-4">البيان والتفاصيل</th>
                    <th className="py-3 px-4 text-left text-emerald-600 dark:text-emerald-400">مدين</th>
                    <th className="py-3 px-4 text-left text-rose-600 dark:text-rose-400">دائن</th>
                    <th className="py-3 px-4 text-left font-mono">الرصيد التراكمي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {partyStatementData.rows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400">
                        لا توجد حركات مسجلة لهذا الحساب ضمن الفلاتر المختارة.
                      </td>
                    </tr>
                  ) : (
                    partyStatementData.rows.map((r) => (
                      <tr key={r.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-4 font-mono text-slate-500 tabular-nums">{r.date}</td>
                        <td className="py-3 px-4 font-bold text-slate-900 dark:text-white">{r.typeLabel}</td>
                        <td className="py-3 px-4 font-mono font-bold text-slate-600 dark:text-slate-300">{r.refNo}</td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300">{r.description}</td>
                        <td className="py-3 px-4 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {r.debit > 0 ? r.debit.toLocaleString('en-US') : '-'}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {r.credit > 0 ? r.credit.toLocaleString('en-US') : '-'}
                        </td>
                        <td className="py-3 px-4 text-left font-mono font-black text-slate-900 dark:text-white tabular-nums">
                          {r.balance.toLocaleString('en-US')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 6: الإقرار الضريبي والمالي المبسط (#40)              */}
      {/* ======================================================== */}
      {activeView === 'tax_declaration' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
                  <Landmark className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-slate-900 dark:text-white">
                    الإقرار الضريبي والمالي المبسط (#40)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    خلاصة ضريبة القيمة المضافة (مخرجات − مدخلات) وصافي الأرباح للفترة من {incomeDateFrom} إلى {incomeDateTo}
                  </p>
                </div>
              </div>
              {!isReadingMode && (
                <div className="flex flex-wrap items-center gap-2 text-xs print:hidden">
                  <input
                    type="date"
                    value={incomeDateFrom}
                    onChange={(e) => setIncomeDateFrom(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold"
                  />
                  <span className="text-slate-400">←</span>
                  <input
                    type="date"
                    value={incomeDateTo}
                    onChange={(e) => setIncomeDateTo(e.target.value)}
                    className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono font-bold"
                  />
                  <button
                    type="button"
                    onClick={handleExportCurrentCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>تصدير الإقرار (CSV)</span>
                  </button>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <span className="text-slate-500 block">ضريبة المخرجات (على المبيعات)</span>
                <strong className="text-lg font-mono font-black text-emerald-600 tabular-nums mt-1 block">
                  {formatCurrency(taxDeclarationData.outputVatYER)}
                </strong>
                <span className="text-[11px] text-slate-400">{taxDeclarationData.salesCount} فاتورة مبيعات</span>
              </div>
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <span className="text-slate-500 block">ضريبة المدخلات (على المشتريات)</span>
                <strong className="text-lg font-mono font-black text-sky-600 tabular-nums mt-1 block">
                  {formatCurrency(taxDeclarationData.inputVatYER)}
                </strong>
                <span className="text-[11px] text-slate-400">{taxDeclarationData.purchasesCount} فاتورة مشتريات</span>
              </div>
              <div className={`p-4 rounded-2xl border ${taxDeclarationData.netVatPayableYER >= 0 ? 'border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 dark:border-amber-800' : 'border-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-800'}`}>
                <span className="font-bold text-slate-700 dark:text-slate-200 block">صافي الضريبة المستحقة</span>
                <strong className="text-lg font-mono font-black text-amber-700 dark:text-amber-300 tabular-nums mt-1 block">
                  {formatCurrency(taxDeclarationData.netVatPayableYER)}
                </strong>
                <span className="text-[11px] text-slate-500">
                  {taxDeclarationData.netVatPayableYER >= 0 ? 'مستحق السداد' : 'رصيد دائن مسترد'}
                </span>
              </div>
              <div className="p-4 rounded-2xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/30">
                <span className="font-bold text-indigo-800 dark:text-indigo-200 block">صافي الربح التجاري الخاضع</span>
                <strong className="text-lg font-mono font-black text-indigo-700 dark:text-indigo-300 tabular-nums mt-1 block">
                  {formatCurrency(taxDeclarationData.netProfitYER)}
                </strong>
                <span className="text-[11px] text-indigo-600 dark:text-indigo-400">بعد المصاريف الثابتة والمتغيرة</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* VIEW 5: عهد وسلف الموظفين والمناديب (#33)                */}
      {/* ======================================================== */}
      {activeView === 'employee_custodies' && (
        <div className="space-y-4 animate-in fade-in duration-150">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-bold text-base text-slate-900 dark:text-white">
                    إدارة عُهد وسُلف الموظفين والمناديب
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    تسجيل صرف العُهد النقدية وسُلف الرواتب ومتابعة السداد الجزئي أو الكلي وتأثيرها على الخزينة
                  </p>
                </div>
              </div>
            </div>

            {/* KPI Totals */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
                <span className="text-[11px] text-slate-500 block">إجمالي العُهد والسُلف المصروفة</span>
                <strong className="text-base font-mono font-black tabular-nums text-slate-900 dark:text-white">
                  {formatCurrency(custodyRecords.reduce((s, r) => s + r.amountYER, 0))}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30">
                <span className="text-[11px] text-emerald-700 dark:text-emerald-300 block">إجمالي المبالغ المسددة والمصفّاة</span>
                <strong className="text-base font-mono font-black tabular-nums text-emerald-700 dark:text-emerald-300">
                  {formatCurrency(custodyRecords.reduce((s, r) => s + r.settledAmountYER, 0))}
                </strong>
              </div>
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30">
                <span className="text-[11px] text-amber-700 dark:text-amber-300 block">المتبقي المفتوح في ذمة الموظفين</span>
                <strong className="text-base font-mono font-black tabular-nums text-amber-700 dark:text-amber-300">
                  {formatCurrency(
                    custodyRecords.reduce((s, r) => s + Math.max(0, r.amountYER - r.settledAmountYER), 0)
                  )}
                </strong>
              </div>
            </div>

            {/* Issue Form */}
            {!isReadingMode && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = parseFloat(custodyAmount) || 0;
                  if (!custodyEmpName.trim() || amt <= 0) {
                    setCustodyFeedback('يرجى كتابة اسم الموظف وتحديد مبلغ صحيح.');
                    return;
                  }
                  const created = issueEmployeeCustody({
                    employeeName: custodyEmpName.trim(),
                    employeePhone: custodyEmpPhone.trim(),
                    type: custodyType,
                    amountYER: Math.round(amt),
                    currencyCode: 'YER',
                    issuedDate: new Date().toISOString().split('T')[0],
                    notes: custodyNotes.trim(),
                  });
                  setCustodyEmpName('');
                  setCustodyEmpPhone('');
                  setCustodyAmount('');
                  setCustodyNotes('');
                  setCustodyFeedback(`تم صرف ${custodyType === 'custody' ? 'عهدة' : 'سلفة'} برقم ${created.referenceNumber} للموظف ${created.employeeName}.`);
                }}
                className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-2.5 items-end text-xs print:hidden"
              >
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">اسم الموظف / المندوب *</label>
                  <input
                    type="text"
                    value={custodyEmpName}
                    onChange={(e) => setCustodyEmpName(e.target.value)}
                    placeholder="مثال: أحمد علي - مندوب التوصيل"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">النوع</label>
                  <select
                    value={custodyType}
                    onChange={(e) => setCustodyType(e.target.value as 'custody' | 'advance')}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  >
                    <option value="custody">عهدة تشغيلية</option>
                    <option value="advance">سلفة على الراتب</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">المبلغ (ر.ي) *</label>
                  <input
                    type="number"
                    min={1}
                    value={custodyAmount}
                    onChange={(e) => setCustodyAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">ملاحظات / الغرض</label>
                  <input
                    type="text"
                    value={custodyNotes}
                    onChange={(e) => setCustodyNotes(e.target.value)}
                    placeholder="مشتريات سريعة..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  + صرف عهدة / سلفة
                </button>
              </form>
            )}

            {custodyFeedback && (
              <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-xs font-bold">
                {custodyFeedback}
              </div>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-800">
                    <th className="py-3 px-4">المرجع</th>
                    <th className="py-3 px-4">الموظف</th>
                    <th className="py-3 px-4">النوع</th>
                    <th className="py-3 px-4 text-center">التاريخ</th>
                    <th className="py-3 px-4 text-left">قيمة العهدة</th>
                    <th className="py-3 px-4 text-left">المسدد</th>
                    <th className="py-3 px-4 text-left">المتبقي</th>
                    <th className="py-3 px-4 text-center">إجراء وتصفية</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {custodyRecords.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-400">
                        لا توجد عُهد أو سُلف موظفين مسجلة حالياً — استخدم النموذج أعلاه لصرف أول عهدة أو سلفة.
                      </td>
                    </tr>
                  ) : (
                    custodyRecords.map((rec) => {
                      const remaining = Math.max(0, rec.amountYER - rec.settledAmountYER);
                      return (
                        <tr key={rec.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                          <td className="py-3 px-4 font-mono font-bold text-slate-600 dark:text-slate-300">
                            {rec.referenceNumber}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 dark:text-white">{rec.employeeName}</div>
                            {rec.notes && <div className="text-[10px] text-slate-400">{rec.notes}</div>}
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-700 dark:text-slate-300">
                            {rec.type === 'custody' ? 'عهدة تشغيلية' : 'سلفة راتب'}
                          </td>
                          <td className="py-3 px-4 text-center font-mono tabular-nums text-slate-500">
                            {rec.issuedDate}
                          </td>
                          <td className="py-3 px-4 text-left font-mono font-bold tabular-nums">
                            {formatCurrency(rec.amountYER)}
                          </td>
                          <td className="py-3 px-4 text-left font-mono font-bold tabular-nums text-emerald-600">
                            {formatCurrency(rec.settledAmountYER)}
                          </td>
                          <td className="py-3 px-4 text-left font-mono font-black tabular-nums text-amber-600">
                            {formatCurrency(remaining)}
                          </td>
                          <td className="py-3 px-4 text-center">
                            {remaining === 0 ? (
                              <div className="inline-flex items-center gap-2">
                                <span className="text-[11px] font-bold text-emerald-600">مصفّاة بالكامل</span>
                                <button
                                  type="button"
                                  onClick={() => deleteEmployeeCustody(rec.id)}
                                  className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                  title="حذف السجل"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : settleTargetId === rec.id ? (
                              <div className="inline-flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={remaining}
                                  value={settleAmount}
                                  onChange={(e) => setSettleAmount(e.target.value)}
                                  placeholder={String(remaining)}
                                  className="w-24 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono text-xs"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const val = parseFloat(settleAmount) || remaining;
                                    const res = settleEmployeeCustody(rec.id, val);
                                    setCustodyFeedback(res.message);
                                    setSettleTargetId(null);
                                    setSettleAmount('');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  اعتماد
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSettleTargetId(null)}
                                  className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-bold cursor-pointer"
                                >
                                  إلغاء
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSettleTargetId(rec.id);
                                    setSettleAmount(String(remaining));
                                  }}
                                  className="px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  تسوية / إخلاء
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deleteEmployeeCustody(rec.id)}
                                  className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                                  title="حذف السجل"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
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
      )}

      {isReadingMode && !selectedHubReport && (
        <OfficialSignoffFooter storeSettings={storeSettings} />
      )}

      {/* ======================================================== */}
      {/* MODAL VIEW: FOR ANY OF THE 14 OTHER REPORTS               */}
      {/* ======================================================== */}
      {selectedHubReport && (
        <div
          className={`print-modal-root fixed inset-0 z-50 overflow-y-auto flex justify-center animate-in fade-in ${
            hubModalReadingMode
              ? 'bg-white p-2 sm:p-6 items-start'
              : 'bg-slate-900/70 backdrop-blur-xs items-center p-3 sm:p-6'
          }`}
        >
          <div
            className={`print-modal-card w-full flex flex-col overflow-hidden animate-in zoom-in-95 ${
              hubModalReadingMode
                ? 'bg-white max-w-4xl max-h-none shadow-none border-0 rounded-none'
                : 'bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 max-w-4xl max-h-[90vh]'
            }`}
          >
            {/* Modal Header */}
            <div
              className={`p-4 sm:p-5 border-b flex items-center justify-between shrink-0 print:hidden ${
                hubModalReadingMode
                  ? 'bg-slate-900 text-white rounded-2xl mb-4 border-slate-800'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  <selectedHubReport.icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className={`font-bold text-base ${hubModalReadingMode ? 'text-white' : 'text-slate-900 dark:text-white'}`}>
                    {hubModalReadingMode ? `وضع القراءة — ${selectedHubReport.title}` : selectedHubReport.title}
                  </h3>
                  {!hubModalReadingMode && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedHubReport.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <ReadingModeButton
                  active={hubModalReadingMode}
                  onToggle={() => setHubModalReadingMode((v) => !v)}
                  compact
                />
                {!hubModalReadingMode && (
                  <>
                    <button
                      type="button"
                      onClick={handleProfessionalPdfShare}
                      className="px-3 py-1.5 text-xs font-bold text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 rounded-lg flex items-center gap-1.5 cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>مشاركة احترافية (PDF)</span>
                    </button>
                    <a
                      href={reportWhatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>واتساب</span>
                    </a>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 cursor-pointer ${
                    hubModalReadingMode
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                      : 'text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700'
                  }`}
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>طباعة</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setHubModalReadingMode(false);
                    setSelectedHubReport(null);
                  }}
                  className={`p-1.5 rounded-lg cursor-pointer ${
                    hubModalReadingMode
                      ? 'text-slate-300 hover:text-white hover:bg-slate-800'
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Modal Body with Report specific data tables */}
            <div className={`print-modal-scroll overflow-y-auto space-y-4 text-xs ${hubModalReadingMode ? 'p-0 bg-white text-slate-950' : 'p-5 sm:p-6'}`}>
              {hubModalReadingMode && (
                <OfficialLetterheadBanner
                  storeSettings={storeSettings}
                  docTypeBadge={`تقرير ${selectedHubReport.category} رسمي`}
                  title={selectedHubReport.title}
                  subtitle={selectedHubReport.description}
                />
              )}
              {/* Dynamic content per report */}
              {selectedHubReport.id === 'rep_account_balances' && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    كشف أرصدة العملاء والموردين والصناديق:
                  </div>
                  <table className="w-full text-right border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2.5">اسم الطرف / الحساب</th>
                        <th className="p-2.5">النوع</th>
                        <th className="p-2.5 text-left text-emerald-600">لنا (مدين)</th>
                        <th className="p-2.5 text-left text-rose-600">علينا (دائن)</th>
                        <th className="p-2.5 text-left font-mono">الرصيد الصافي</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {accounts.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-500 dark:text-slate-400">
                            لا توجد حسابات مسجلة بعد — أضف عملاءك أو مورديك من قسم الحسابات ليظهر الكشف هنا.
                          </td>
                        </tr>
                      ) : (
                        accounts.map((acc) => (
                          <tr key={acc.id}>
                            <td className="p-2.5 font-bold">{acc.name}</td>
                            <td className="p-2.5 text-slate-500">
                              {acc.type === 'customer'
                                ? 'عميل'
                                : acc.type === 'supplier'
                                ? 'مورد'
                                : acc.type === 'treasury'
                                ? 'صندوق'
                                : 'بنك'}
                            </td>
                            <td className="p-2.5 text-left font-mono text-emerald-600 font-bold">
                              {acc.balance < 0 ? Math.abs(acc.balance).toLocaleString() : '-'}
                            </td>
                            <td className="p-2.5 text-left font-mono text-rose-600 font-bold">
                              {acc.balance > 0 ? acc.balance.toLocaleString() : '-'}
                            </td>
                            <td className="p-2.5 text-left font-mono font-bold">
                              {formatCurrency(acc.balance)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedHubReport.id === 'rep_item_profits' && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    حساب أرباح وخسائر الصنف اللحظي (ترتيب الأصناف من الأعلى ربحية بالريال اليمني):
                  </div>
                  <table className="w-full text-right border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2.5">الصنف</th>
                        <th className="p-2.5 text-center">الكمية المباعة</th>
                        <th className="p-2.5 text-left">إجمالي المبيعات (ر.ي)</th>
                        <th className="p-2.5 text-left">التكلفة (COGS)</th>
                        <th className="p-2.5 text-left">صافي الربح</th>
                        <th className="p-2.5 text-center">الهامش %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {(() => {
                        const statsMap = new Map<
                          string,
                          { name: string; unit: string; qtySold: number; revenueYER: number; cogsYER: number }
                        >();
                        products.forEach((p) => {
                          statsMap.set(p.id, {
                            name: p.name,
                            unit: p.unit,
                            qtySold: 0,
                            revenueYER: 0,
                            cogsYER: 0,
                          });
                        });
                        scopedInvoices
                          .filter((inv) => inv.type === 'sale' && !inv.isReturn)
                          .forEach((inv) => {
                            const rate =
                              inv.exchangeRate ||
                              (inv.currencyCode ? getCurrencyRateInYER(inv.currencyCode) : 1);
                            inv.items.forEach((line) => {
                              const prod = products.find((p) => p.id === line.productId);
                              const existing = statsMap.get(line.productId) || {
                                name: line.productName,
                                unit: line.unit || 'حبة',
                                qtySold: 0,
                                revenueYER: 0,
                                cogsYER: 0,
                              };
                              const baseQty =
                                line.baseQuantity ?? line.quantity * (line.unitFactor || 1);
                              const revYER = Math.round(line.subtotal * rate);
                              const cogsYER = Math.round(
                                baseQty * (prod?.costPrice ?? line.costPrice ?? 0)
                              );
                              existing.qtySold += baseQty;
                              existing.revenueYER += revYER;
                              existing.cogsYER += cogsYER;
                              statsMap.set(line.productId, existing);
                            });
                          });
                        const rows = Array.from(statsMap.entries())
                          .map(([id, st]) => ({
                            id,
                            ...st,
                            profitYER: st.revenueYER - st.cogsYER,
                            marginPct:
                              st.revenueYER > 0
                                ? Math.round(((st.revenueYER - st.cogsYER) / st.revenueYER) * 100)
                                : 0,
                          }))
                          .sort((a, b) => b.profitYER - a.profitYER);
                        if (rows.length === 0) {
                          return (
                            <tr>
                              <td colSpan={6} className="p-6 text-center text-slate-500 dark:text-slate-400">
                                لا توجد أصناف أو مبيعات مسجلة بعد — أضف أصنافك وفواتيرك لحساب هوامش الربح تلقائياً.
                              </td>
                            </tr>
                          );
                        }
                        return rows.map((row) => (
                            <tr key={row.id}>
                              <td className="p-2.5 font-bold text-slate-900 dark:text-white">
                                {row.name}
                              </td>
                              <td className="p-2.5 text-center font-mono tabular-nums">
                                {row.qtySold.toLocaleString('en-US')} {row.unit}
                              </td>
                              <td className="p-2.5 text-left font-mono font-bold tabular-nums">
                                {formatCurrency(row.revenueYER)}
                              </td>
                              <td className="p-2.5 text-left font-mono tabular-nums text-slate-500">
                                {formatCurrency(row.cogsYER)}
                              </td>
                              <td
                                className={`p-2.5 text-left font-mono font-black tabular-nums ${
                                  row.profitYER >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                }`}
                              >
                                {row.profitYER >= 0 ? '+' : ''}
                                {formatCurrency(row.profitYER)}
                              </td>
                              <td className="p-2.5 text-center font-mono font-bold tabular-nums">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    row.marginPct >= 15
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : row.marginPct >= 0
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-rose-100 text-rose-700'
                                  }`}
                                >
                                  {row.marginPct}%
                                </span>
                              </td>
                            </tr>
                          ));
                      })()}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedHubReport.id === 'rep_daily_operations' && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    كافة الفواتير والعمليات التجارية المسجلة:
                  </div>
                  <table className="w-full text-right border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2.5">رقم الفاتورة</th>
                        <th className="p-2.5">النوع</th>
                        <th className="p-2.5">الطرف التجاري</th>
                        <th className="p-2.5 text-center">التاريخ</th>
                        <th className="p-2.5 text-left">المبلغ الإجمالي</th>
                        <th className="p-2.5 text-center">طريقة السداد</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {scopedInvoices.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="p-6 text-center text-slate-500 dark:text-slate-400">
                            لا توجد فواتير أو عمليات يومية مسجلة بعد — ابدأ بإنشاء أول فاتورة مبيعات أو مشتريات.
                          </td>
                        </tr>
                      ) : (
                        scopedInvoices.map((inv) => (
                          <tr key={inv.id}>
                            <td className="p-2.5 font-mono font-bold text-emerald-600">{inv.invoiceNumber}</td>
                            <td className="p-2.5 font-bold">
                              {inv.type === 'sale' ? 'فاتورة مبيعات' : 'فاتورة مشتريات'}
                            </td>
                            <td className="p-2.5">{inv.partyName}</td>
                            <td className="p-2.5 text-center font-mono">{inv.date}</td>
                            <td className="p-2.5 text-left font-mono font-bold">
                              {inv.currencySymbol
                                ? `${inv.totalAmount.toLocaleString()} ${inv.currencySymbol}`
                                : formatCurrency(inv.totalAmount)}
                            </td>
                            <td className="p-2.5 text-center">{inv.paymentMethod}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedHubReport.id === 'rep_currency_rates' && (
                <div className="space-y-4">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    أسعار الصرف المعتمدة مقابل العملة الأساسية للنظام (الريال اليمني YER):
                  </div>
                  <table className="w-full text-right border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2.5">العملة</th>
                        <th className="p-2.5">الرمز</th>
                        <th className="p-2.5">الاسم</th>
                        <th className="p-2.5 text-left">قيمة 1 وحدة باليمني (ر.ي)</th>
                        <th className="p-2.5 text-left font-mono">معادل 10,000 ريال يمني</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {currencies.map((c) => (
                        <tr key={c.code}>
                          <td className="p-2.5 font-bold font-mono">{c.code}</td>
                          <td className="p-2.5 font-bold">{c.symbol}</td>
                          <td className="p-2.5">{c.name}</td>
                          <td className="p-2.5 text-left font-mono font-bold tabular-nums">
                            {c.rateAgainstBase.toLocaleString('en-US')} ر.ي
                          </td>
                          <td className="p-2.5 text-left font-mono tabular-nums">
                            {(10000 / (c.rateAgainstBase || 1)).toFixed(2)} {c.symbol}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  <div className="pt-2 space-y-2">
                    <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                      تحليل فوارق الصرف الفعلية للفواتير الصادرة بعملات أجنبية (مقارنة سعر الفاتورة التاريخي بالسعر الحالي):
                    </div>
                    <table className="w-full text-right border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                      <thead className="bg-slate-50 dark:bg-slate-800 font-bold">
                        <tr>
                          <th className="p-2.5">الفاتورة</th>
                          <th className="p-2.5">الطرف</th>
                          <th className="p-2.5 text-center">القيمة الأصلية</th>
                          <th className="p-2.5 text-center">سعر الفاتورة</th>
                          <th className="p-2.5 text-center">السعر الحالي</th>
                          <th className="p-2.5 text-left">فارق الصرف (ر.ي)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {scopedInvoices.filter((i) => i.currencyCode && i.currencyCode !== 'YER').length === 0 ? (
                          <tr>
                            <td colSpan={6} className="p-4 text-center text-slate-400">
                              لا توجد فواتير مسجلة بعملات أجنبية غير الريال اليمني حتى الآن.
                            </td>
                          </tr>
                        ) : (
                          scopedInvoices
                            .filter((i) => i.currencyCode && i.currencyCode !== 'YER')
                            .map((inv) => {
                              const amt = inv.netAmount ?? inv.totalAmount;
                              const histRate = inv.exchangeRate || getCurrencyRateInYER(inv.currencyCode || 'YER');
                              const currRate = getCurrencyRateInYER(inv.currencyCode || 'YER');
                              const histYER = Math.round(amt * histRate);
                              const currYER = Math.round(amt * currRate);
                              const fxDiff = inv.type === 'sale' ? currYER - histYER : histYER - currYER;
                              return (
                                <tr key={inv.id}>
                                  <td className="p-2.5 font-mono font-bold text-blue-600">{inv.invoiceNumber}</td>
                                  <td className="p-2.5 font-semibold">{inv.partyName}</td>
                                  <td className="p-2.5 text-center font-mono tabular-nums">
                                    {amt.toLocaleString('en-US')} {inv.currencySymbol || inv.currencyCode}
                                  </td>
                                  <td className="p-2.5 text-center font-mono tabular-nums">{histRate} ر.ي</td>
                                  <td className="p-2.5 text-center font-mono tabular-nums">{currRate} ر.ي</td>
                                  <td
                                    className={`p-2.5 text-left font-mono font-black tabular-nums ${
                                      fxDiff >= 0 ? 'text-emerald-600' : 'text-rose-600'
                                    }`}
                                  >
                                    {fxDiff >= 0 ? '+' : ''}
                                    {fxDiff.toLocaleString('en-US')} ر.ي
                                  </td>
                                </tr>
                              );
                            })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {selectedHubReport.id === 'rep_working_capital' && (() => {
                const inventoryYER = products.reduce(
                  (a, b) => a + Math.max(0, b.costPrice * b.quantity),
                  0
                );
                const liquidityAndReceivablesYER =
                  cashDrawers.reduce((s, d) => s + (d.currentBalance || 0), 0) +
                  accounts
                    .filter((a) => a.type === 'treasury' || a.type === 'bank')
                    .reduce((s, a) => s + Math.abs(a.balance), 0) +
                  accounts
                    .filter((a) => a.type === 'customer' && a.balance < 0)
                    .reduce((s, a) => s + Math.abs(a.balance), 0);
                const currentAssetsYER = inventoryYER + liquidityAndReceivablesYER;
                const currentLiabilitiesYER = accounts
                  .filter((a) => a.type === 'supplier' && a.balance > 0)
                  .reduce((s, a) => s + a.balance, 0);
                const netWorkingCapitalYER = currentAssetsYER - currentLiabilitiesYER;

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
                        <span className="text-emerald-800 dark:text-emerald-300 text-[11px] block">
                          الأصول المتداولة (المخزون + السيولة + المدينون)
                        </span>
                        <span className="font-bold text-base font-mono text-emerald-600 tabular-nums">
                          {formatCurrency(currentAssetsYER)}
                        </span>
                      </div>

                      <div className="p-3 bg-rose-50 dark:bg-rose-950/40 rounded-xl border border-rose-200 dark:border-rose-800">
                        <span className="text-rose-800 dark:text-rose-300 text-[11px] block">
                          الخصوم المتداولة (الموردون والدائنون)
                        </span>
                        <span className="font-bold text-base font-mono text-rose-600 tabular-nums">
                          {formatCurrency(currentLiabilitiesYER)}
                        </span>
                      </div>

                      <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-800">
                        <span className="text-indigo-800 dark:text-indigo-300 text-[11px] block">
                          صافي رأس المال العامل
                        </span>
                        <span className="font-bold text-base font-mono text-indigo-600 tabular-nums">
                          {formatCurrency(netWorkingCapitalYER)}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}

              {/* Default detailed fallback table for any remaining hub report */}
              {['rep_sales_by_item', 'rep_purchases_by_item', 'rep_profit_by_customer', 'rep_category_totals', 'rep_account_movements'].includes(selectedHubReport.id) && (
                <div className="space-y-3">
                  <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                    بيانات {selectedHubReport.title} المستخرجة من قيود النظام:
                  </div>
                  <table className="w-full text-right border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    <thead className="bg-slate-50 dark:bg-slate-800 font-bold">
                      <tr>
                        <th className="p-2.5">البند / البيان</th>
                        <th className="p-2.5">التصنيف</th>
                        <th className="p-2.5 text-center">الكمية / العدد</th>
                        <th className="p-2.5 text-left">القيمة المالية</th>
                        <th className="p-2.5 text-center">الحالة</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {products.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="p-6 text-center text-slate-400">
                            لا توجد أصناف أو حركات مسجلة لعرضها في هذا التقرير حتى الآن.
                          </td>
                        </tr>
                      ) : (
                        products.slice(0, 6).map((p) => (
                          <tr key={p.id}>
                            <td className="p-2.5 font-bold">{p.name}</td>
                            <td className="p-2.5 text-slate-500">{p.category}</td>
                            <td className="p-2.5 text-center font-mono font-bold">
                              {p.quantity} {p.unit}
                            </td>
                            <td className="p-2.5 text-left font-mono font-bold text-emerald-600">
                              {formatCurrency(p.quantity * p.salePrice)}
                            </td>
                            <td className="p-2.5 text-center">
                              <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded">
                                نشط
                              </span>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
              {hubModalReadingMode && (
                <OfficialSignoffFooter storeSettings={storeSettings} />
              )}
            </div>

            {/* Modal Footer */}
            {!hubModalReadingMode && (
            <div className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between shrink-0 print:hidden">
              <span className="text-[11px] text-slate-400">
                تاجر سوفت ERP · تم توليد التقرير بنجاح
              </span>
              <button
                type="button"
                onClick={() => {
                  setHubModalReadingMode(false);
                  setSelectedHubReport(null);
                }}
                className="px-4 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-700 hover:bg-slate-100 rounded-lg border border-slate-300 dark:border-slate-600 cursor-pointer"
              >
                إغلاق
              </button>
            </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
