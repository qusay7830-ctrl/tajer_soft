import React, { useMemo, useState, useEffect } from 'react';
import {
  Plus,
  Minus,
  Search,
  Home,
  Settings,
  Store,
  Coins,
  UserCog,
  UserCircle2,
  ArchiveRestore,
  Wifi,
  Wallet,
  ArrowDownLeft,
  ArrowUpRight,
  Receipt,
  Lock,
  BookOpen,
  Layers,
  Warehouse,
  Package,
  ArrowRightLeft,
  ClipboardCheck,
  Bell,
  Truck,
  ShoppingCart,
  RotateCcw,
  Users,
  ShoppingBag,
  MonitorSmartphone,
  BarChart3,
  FileSpreadsheet,
  TrendingUp,
  Activity,
  ShieldAlert,
  Sparkles,
  Briefcase,
  Headphones,
  X,
  ChevronsUpDown,
  Tag,
  Scale,
  PackageX,
  SlidersHorizontal,
  Calculator,
  FolderTree,
  Building2,
  Database,
  Bot,
} from 'lucide-react';
import { useApp, WorkspaceTabEntry } from '../context/AppContext';

export interface OnyxTreeLeaf {
  id: string;
  label: string;
  icon: React.ElementType;
  count?: number | string;
  entry?: WorkspaceTabEntry;
  /** Optional direct action without changing workspace tab */
  onSelect?: () => void;
  /** Optional secondary modal trigger (e.g. direct + product or exchange rates) */
  quickAction?: {
    label: string;
    onClick: () => void;
  };
}

export interface OnyxTreeBranch {
  id: string;
  label: string;
  icon: React.ElementType;
  defaultExpanded?: boolean;
  children: OnyxTreeLeaf[];
}

interface OnyxTreeMenuProps {
  onAfterSelect?: () => void;
  compactHeader?: boolean;
}

export const OnyxTreeMenu: React.FC<OnyxTreeMenuProps> = ({
  onAfterSelect,
  compactHeader = false,
}) => {
  const {
    activeTreeNodeId,
    activeTab,
    openWorkspaceNode,
    openModal,
    warehouses,
    setSelectedWarehouseId,
    products,
    invoices,
    vouchers,
    accounts,
    cashDrawers,
    firebaseUser,
    openingBalances,
    stockAdjustmentVouchers,
    debitCreditNotes,
    costCenters,
    branches: appBranches,
    setIsDbModalOpen,
    setIsAiAssistantOpen,
  } = useApp();

  const [treeSearch, setTreeSearch] = useState('');
  const [expandedBranches, setExpandedBranches] = useState<Record<string, boolean>>({
    setup: false,
    admin: false,
    finance: true,
    warehouse: true,
    sales: true,
    purchases: false,
    treasury: false,
    reports: false,
    extras: false,
  });

  const salesCount = invoices.filter((i) => i.type === 'sale' && !i.isReturn).length;
  const salesReturnCount = invoices.filter((i) => i.type === 'sale' && i.isReturn).length;
  const purchaseCount = invoices.filter((i) => i.type === 'purchase' && !i.isReturn).length;
  const purchaseReturnCount = invoices.filter((i) => i.type === 'purchase' && i.isReturn).length;
  const customerCount = accounts.filter((a) => a.type === 'customer').length;
  const supplierCount = accounts.filter((a) => a.type === 'supplier').length;

  const branches: OnyxTreeBranch[] = useMemo(
    () => [
      {
        id: 'setup',
        label: 'تهيئة النظام',
        icon: Settings,
        children: [
          {
            id: 'setup:ai_assistant',
            label: 'الذكاء الاصطناعي ومساعد للتطبيق',
            icon: Bot,
            entry: {
              id: 'setup:ai_assistant',
              label: 'مساعد الذكاء الاصطناعي',
              tab: 'settings',
              treeNodeId: 'setup:ai_assistant',
              subConfig: { settingsSection: 'ai_assistant' },
            },
            quickAction: {
              label: 'محادثة',
              onClick: () => {
                setIsAiAssistantOpen(true);
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'setup:identity',
            label: 'بيانات النشاط والهوية الضريبية',
            icon: Store,
            entry: {
              id: 'setup:identity',
              label: 'بيانات النشاط',
              tab: 'store_identity',
              treeNodeId: 'setup:identity',
            },
          },
          {
            id: 'setup:currencies',
            label: 'العملات وأسعار الصرف (يمني/سعودي/دولار)',
            icon: Coins,
            entry: {
              id: 'setup:currencies',
              label: 'العملات وأسعار الصرف',
              tab: 'settings',
              treeNodeId: 'setup:currencies',
              subConfig: { settingsSection: 'accounting' },
            },
            quickAction: {
              label: 'صرف سريع',
              onClick: () => {
                openModal('quickExchangeRate');
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'setup:branches',
            label: 'إدارة الفروع والربط السحابي',
            icon: Building2,
            count: appBranches.length,
            entry: {
              id: 'setup:branches',
              label: 'إدارة الفروع والربط السحابي',
              tab: 'settings',
              treeNodeId: 'setup:branches',
              subConfig: { settingsSection: 'branches' },
            },
          },
          {
            id: 'setup:printing',
            label: 'تنسيق الطباعة والمشاركة (80mm / A4)',
            icon: FileSpreadsheet,
            entry: {
              id: 'setup:printing',
              label: 'تنسيق الطباعة والمشاركة',
              tab: 'settings',
              treeNodeId: 'setup:printing',
              subConfig: { settingsSection: 'printing' },
            },
          },
        ],
      },
      {
        id: 'admin',
        label: 'إدارة النظام',
        icon: UserCog,
        children: [
          {
            id: 'setup:users',
            label: 'المستخدمون والصلاحيات',
            icon: UserCog,
            entry: {
              id: 'setup:users',
              label: 'المستخدمون والصلاحيات',
              tab: 'settings',
              treeNodeId: 'setup:users',
              subConfig: { settingsSection: 'admin_center' },
            },
          },
          {
            id: 'setup:account_sync',
            label: 'إعدادات الحساب والمزامنة (Google وFacebook)',
            icon: UserCircle2,
            count: firebaseUser ? 'متصل' : undefined,
            entry: {
              id: 'setup:account_sync',
              label: 'الحساب والمزامنة',
              tab: 'settings',
              treeNodeId: 'setup:account_sync',
              subConfig: { settingsSection: 'account_login' },
            },
          },
          {
            id: 'setup:companies',
            label: 'إدارة ملفات الشركات المتعددة',
            icon: Briefcase,
            entry: {
              id: 'setup:companies',
              label: 'ملفات الشركات',
              tab: 'settings',
              treeNodeId: 'setup:companies',
              subConfig: { settingsSection: 'companies' },
            },
          },
          {
            id: 'setup:general',
            label: 'إعدادات الفواتير والطباعة والأمان',
            icon: Settings,
            entry: {
              id: 'setup:general',
              label: 'إعدادات النظام',
              tab: 'settings',
              treeNodeId: 'setup:general',
              subConfig: { settingsSection: 'invoices' },
            },
          },
        ],
      },
      {
        id: 'finance',
        label: 'أنظمة الحسابات',
        icon: BookOpen,
        defaultExpanded: true,
        children: [
          {
            id: 'finance:payment',
            label: 'سندات الصرف',
            icon: ArrowUpRight,
            entry: {
              id: 'finance:payment',
              label: 'سند الصرف',
              tab: 'vouchers',
              treeNodeId: 'finance:payment',
              subConfig: { vouchersSubView: 'new', vouchersType: 'payment' },
            },
          },
          {
            id: 'finance:receipt',
            label: 'سندات القبض',
            icon: ArrowDownLeft,
            entry: {
              id: 'finance:receipt',
              label: 'سند القبض',
              tab: 'vouchers',
              treeNodeId: 'finance:receipt',
              subConfig: { vouchersSubView: 'new', vouchersType: 'receipt' },
            },
          },
          {
            id: 'finance:journal_voucher',
            label: 'قيود اليومية',
            icon: Scale,
            entry: {
              id: 'finance:journal_voucher',
              label: 'سند قيد يومي',
              tab: 'vouchers',
              treeNodeId: 'finance:journal_voucher',
              subConfig: { vouchersSubView: 'journal' },
            },
          },
          {
            id: 'finance:journal_viewer',
            label: 'عرض القيد المحاسبي للحركات',
            icon: FileSpreadsheet,
            onSelect: () => {
              openModal('transactionJournal', {
                sourceRef: '__LATEST__',
                title: 'عارض القيود المحاسبية التلقائية واليومية',
              });
            },
            quickAction: {
              label: '+ قيد',
              onClick: () => {
                openModal('newJournal');
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'finance:debit_credit_note',
            label: 'إشعار مدين / دائن (عملاء وموردين)',
            icon: FileSpreadsheet,
            count: debitCreditNotes.length > 0 ? debitCreditNotes.length : undefined,
            entry: {
              id: 'finance:debit_credit_note',
              label: 'إشعار مدين / دائن',
              tab: 'vouchers',
              treeNodeId: 'finance:debit_credit_note',
              subConfig: {
                vouchersSubView: 'debit_credit_note',
                debitCreditPartyType: 'customer',
                debitCreditNoteType: 'credit_note',
              },
            },
            quickAction: {
              label: 'مورد',
              onClick: () => {
                openWorkspaceNode({
                  id: 'purchases:debit_credit_note',
                  label: 'إشعار مدين/دائن للمورد',
                  tab: 'vouchers',
                  treeNodeId: 'purchases:debit_credit_note',
                  subConfig: {
                    vouchersSubView: 'debit_credit_note',
                    debitCreditPartyType: 'supplier',
                    debitCreditNoteType: 'debit_note',
                  },
                });
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'finance:opening_accounts',
            label: 'الأرصدة الافتتاحية (الصناديق والحسابات)',
            icon: Calculator,
            count:
              openingBalances.filter((b) => b.category === 'drawer' || b.category === 'account').length ||
              undefined,
            entry: {
              id: 'finance:opening_accounts',
              label: 'الأرصدة الافتتاحية للحسابات',
              tab: 'opening_balances',
              treeNodeId: 'finance:opening_accounts',
              subConfig: { openingBalanceTab: 'treasury_accounts' },
            },
          },
          {
            id: 'finance:opening_parties',
            label: 'الأرصدة الافتتاحية (العملاء والموردين)',
            icon: Users,
            count:
              openingBalances.filter((b) => b.category === 'customer' || b.category === 'supplier').length ||
              undefined,
            entry: {
              id: 'finance:opening_parties',
              label: 'الأرصدة الافتتاحية للعملاء والموردين',
              tab: 'opening_balances',
              treeNodeId: 'finance:opening_parties',
              subConfig: { openingBalanceTab: 'parties' },
            },
          },
          {
            id: 'finance:chart',
            label: 'دليل الحسابات والقيود',
            icon: BookOpen,
            entry: {
              id: 'finance:chart',
              label: 'دليل الحسابات والقيود',
              tab: 'accounts',
              treeNodeId: 'finance:chart',
              subConfig: { accountsMode: 'advanced', accountsPartyTab: 'all' },
            },
          },
          {
            id: 'finance:cost_centers',
            label: 'دليل مراكز التكلفة والربحية (أونكس)',
            icon: FolderTree,
            count: costCenters.length > 0 ? costCenters.length : undefined,
            entry: {
              id: 'finance:cost_centers',
              label: 'دليل مراكز التكلفة',
              tab: 'cost_centers',
              treeNodeId: 'finance:cost_centers',
              subConfig: { costCenterTab: 'tree' },
            },
            quickAction: {
              label: 'تقرير P&L',
              onClick: () => {
                openWorkspaceNode({
                  id: 'reports:cost_centers_pnl',
                  label: 'أرباح وخسائر مراكز التكلفة',
                  tab: 'cost_centers',
                  treeNodeId: 'reports:cost_centers_pnl',
                  subConfig: { costCenterTab: 'pnl' },
                });
                onAfterSelect?.();
              },
            },
          },
        ],
      },
      {
        id: 'warehouse',
        label: 'أنظمة إدارة المخازن',
        icon: Warehouse,
        defaultExpanded: true,
        children: [
          {
            id: 'warehouse:stock_in',
            label: 'توريد مخزني',
            icon: Package,
            entry: {
              id: 'warehouse:stock_in',
              label: 'توريد مخزني',
              tab: 'warehouse',
              treeNodeId: 'warehouse:stock_in',
              subConfig: { warehouseSubTab: 'adjustments', stockAdjustmentMode: 'audit_variance' },
            },
          },
          {
            id: 'warehouse:transfers',
            label: 'صرف مخزني / تحويل مخزني',
            icon: ArrowRightLeft,
            entry: {
              id: 'warehouse:transfers',
              label: 'صرف وتحويل مخزني',
              tab: 'warehouse',
              treeNodeId: 'warehouse:transfers',
              subConfig: { warehouseSubTab: 'transfers' },
            },
          },
          {
            id: 'warehouse:audit_alerts',
            label: 'جرد المخازن',
            icon: ClipboardCheck,
            entry: {
              id: 'warehouse:audit_alerts',
              label: 'جرد المخازن',
              tab: 'warehouse',
              treeNodeId: 'warehouse:audit_alerts',
              subConfig: { warehouseSubTab: 'audit' },
            },
            quickAction: {
              label: 'التنبيهات',
              onClick: () => {
                openWorkspaceNode({
                  id: 'warehouse:alerts',
                  label: 'تنبيهات النواقص والصلاحية',
                  tab: 'warehouse',
                  treeNodeId: 'warehouse:alerts',
                  subConfig: { warehouseSubTab: 'alerts' },
                });
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'warehouse:warehouses',
            label: 'المخازن',
            icon: Warehouse,
            count: warehouses.length,
            entry: {
              id: 'warehouse:warehouses',
              label: 'إدارة المخازن',
              tab: 'warehouse',
              treeNodeId: 'warehouse:warehouses',
              subConfig: { warehouseSubTab: 'inventory' },
            },
          },
          {
            id: 'warehouse:products',
            label: 'بطاقة الصنف الكاملة والوحدات',
            icon: Package,
            count: products.length,
            entry: {
              id: 'warehouse:products',
              label: 'بطاقة الصنف والأصناف',
              tab: 'warehouse',
              treeNodeId: 'warehouse:products',
              subConfig: { warehouseSubTab: 'inventory' },
            },
            quickAction: {
              label: '+ صنف',
              onClick: () => {
                openModal('newProduct');
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'warehouse:price_lists',
            label: 'قوائم الأسعار (تجزئة / جملة)',
            icon: Tag,
            entry: {
              id: 'warehouse:price_lists',
              label: 'قوائم الأسعار (تجزئة / جملة)',
              tab: 'warehouse',
              treeNodeId: 'warehouse:price_lists',
              subConfig: { warehouseSubTab: 'price_lists' },
            },
          },
          {
            id: 'warehouse:alerts',
            label: 'تنبيهات النواقص والصلاحية',
            icon: Bell,
            entry: {
              id: 'warehouse:alerts',
              label: 'تنبيهات النواقص والصلاحية',
              tab: 'warehouse',
              treeNodeId: 'warehouse:alerts',
              subConfig: { warehouseSubTab: 'alerts' },
            },
          },
          {
            id: 'warehouse:adjustments',
            label: 'سند تسوية مخزنية (زيادة ونقص)',
            icon: SlidersHorizontal,
            count: stockAdjustmentVouchers.length > 0 ? stockAdjustmentVouchers.length : undefined,
            entry: {
              id: 'warehouse:adjustments',
              label: 'سند التسوية المخزنية',
              tab: 'warehouse',
              treeNodeId: 'warehouse:adjustments',
              subConfig: { warehouseSubTab: 'adjustments', stockAdjustmentMode: 'audit_variance' },
            },
          },
          {
            id: 'warehouse:waste_expiry',
            label: 'سند إتلاف وهالك ومنتهي الصلاحية',
            icon: PackageX,
            entry: {
              id: 'warehouse:waste_expiry',
              label: 'إتلاف الهالك والمنتهي',
              tab: 'warehouse',
              treeNodeId: 'warehouse:waste_expiry',
              subConfig: { warehouseSubTab: 'adjustments', stockAdjustmentMode: 'waste_damage' },
            },
          },
          {
            id: 'warehouse:opening_inventory',
            label: 'الأرصدة الافتتاحية للمخازن والأصناف',
            icon: Calculator,
            count: openingBalances.filter((b) => b.category === 'inventory').length || undefined,
            entry: {
              id: 'warehouse:opening_inventory',
              label: 'الأرصدة الافتتاحية للمخازن',
              tab: 'opening_balances',
              treeNodeId: 'warehouse:opening_inventory',
              subConfig: { openingBalanceTab: 'inventory' },
            },
          },
        ],
      },
      {
        id: 'sales',
        label: 'أنظمة المبيعات والعملاء',
        icon: ShoppingBag,
        defaultExpanded: true,
        children: [
          {
            id: 'sales:new',
            label: 'فواتير المبيعات',
            icon: ShoppingBag,
            count: salesCount,
            entry: {
              id: 'sales:new',
              label: 'فواتير المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:new',
              subConfig: { salesSubView: 'new' },
            },
          },
          {
            id: 'sales:return',
            label: 'مردودات المبيعات',
            icon: RotateCcw,
            count: salesReturnCount > 0 ? salesReturnCount : undefined,
            entry: {
              id: 'sales:return',
              label: 'مردود المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:return',
              subConfig: { salesSubView: 'return' },
            },
          },
          {
            id: 'sales:list',
            label: 'سجل فواتير المبيعات',
            icon: Layers,
            entry: {
              id: 'sales:list',
              label: 'سجل فواتير المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:list',
              subConfig: { salesSubView: 'list' },
            },
          },
          {
            id: 'sales:customers',
            label: 'دليل العملاء والمديونيات',
            icon: Users,
            count: customerCount,
            entry: {
              id: 'sales:customers',
              label: 'دليل العملاء والمديونيات',
              tab: 'accounts',
              treeNodeId: 'sales:customers',
              subConfig: { accountsMode: 'simple', accountsPartyTab: 'customer' },
            },
          },
          {
            id: 'sales:customer_statement',
            label: 'كشف حساب العميل',
            icon: BookOpen,
            entry: {
              id: 'sales:customer_statement',
              label: 'كشف حساب العميل',
              tab: 'reports',
              treeNodeId: 'sales:customer_statement',
              subConfig: { reportsView: 'party_statement', reportsPartyType: 'customer' },
            },
          },
          {
            id: 'sales:credit_note',
            label: 'إشعار دائن / خصم عميل',
            icon: FileSpreadsheet,
            entry: {
              id: 'sales:credit_note',
              label: 'إشعار دائن / خصم عميل',
              tab: 'vouchers',
              treeNodeId: 'sales:credit_note',
              subConfig: {
                vouchersSubView: 'debit_credit_note',
                debitCreditPartyType: 'customer',
                debitCreditNoteType: 'credit_note',
              },
            },
          },
          {
            id: 'sales:pos',
            label: 'نقاط البيع POS والعروض',
            icon: MonitorSmartphone,
            entry: {
              id: 'sales:pos',
              label: 'نقاط البيع POS',
              tab: 'commercial',
              treeNodeId: 'sales:pos',
            },
          },
          {
            id: 'sales:all_invoices',
            label: 'أرشيف كافة الفواتير',
            icon: FileSpreadsheet,
            count: invoices.length,
            entry: {
              id: 'sales:all_invoices',
              label: 'أرشيف الفواتير',
              tab: 'invoices',
              treeNodeId: 'sales:all_invoices',
            },
          },
        ],
      },
      {
        id: 'purchases',
        label: 'أنظمة المشتريات والموردين',
        icon: Truck,
        children: [
          {
            id: 'purchases:new',
            label: 'فواتير المشتريات',
            icon: ShoppingCart,
            count: purchaseCount,
            entry: {
              id: 'purchases:new',
              label: 'فاتورة المشتريات',
              tab: 'purchases',
              treeNodeId: 'purchases:new',
              subConfig: { purchaseSubView: 'new' },
            },
          },
          {
            id: 'purchases:return',
            label: 'مردودات المشتريات',
            icon: RotateCcw,
            count: purchaseReturnCount > 0 ? purchaseReturnCount : undefined,
            entry: {
              id: 'purchases:return',
              label: 'مردود المشتريات',
              tab: 'purchases',
              treeNodeId: 'purchases:return',
              subConfig: { purchaseSubView: 'return' },
            },
          },
          {
            id: 'purchases:suppliers',
            label: 'دليل الموردين',
            icon: Truck,
            count: supplierCount,
            entry: {
              id: 'purchases:suppliers',
              label: 'دليل الموردين',
              tab: 'accounts',
              treeNodeId: 'purchases:suppliers',
              subConfig: { accountsMode: 'simple', accountsPartyTab: 'supplier' },
            },
          },
          {
            id: 'purchases:supplier_statement',
            label: 'كشف حساب المورد',
            icon: BookOpen,
            entry: {
              id: 'purchases:supplier_statement',
              label: 'كشف حساب المورد',
              tab: 'reports',
              treeNodeId: 'purchases:supplier_statement',
              subConfig: { reportsView: 'party_statement', reportsPartyType: 'supplier' },
            },
          },
          {
            id: 'purchases:list',
            label: 'سجل المشتريات وعروض الأسعار',
            icon: Layers,
            entry: {
              id: 'purchases:list',
              label: 'سجل المشتريات',
              tab: 'purchases',
              treeNodeId: 'purchases:list',
              subConfig: { purchaseSubView: 'list' },
            },
          },
          {
            id: 'purchases:debit_credit_note',
            label: 'إشعار خصم / إضافة مورد',
            icon: FileSpreadsheet,
            entry: {
              id: 'purchases:debit_credit_note',
              label: 'إشعار مدين/دائن للمورد',
              tab: 'vouchers',
              treeNodeId: 'purchases:debit_credit_note',
              subConfig: {
                vouchersSubView: 'debit_credit_note',
                debitCreditPartyType: 'supplier',
                debitCreditNoteType: 'debit_note',
              },
            },
          },
        ],
      },
      {
        id: 'treasury',
        label: 'نظام إدارة الصناديق والبنوك',
        icon: Wallet,
        children: [
          {
            id: 'finance:drawers',
            label: 'الصناديق وحسابات الصرافة',
            icon: Wallet,
            count: cashDrawers.length,
            entry: {
              id: 'finance:drawers',
              label: 'الصناديق وحسابات الصرافة',
              tab: 'cash_closure',
              treeNodeId: 'finance:drawers',
              subConfig: { cashClosureFocus: 'drawers' },
            },
          },
          {
            id: 'finance:transfers',
            label: 'التحويل بين الصناديق والحسابات',
            icon: ArrowRightLeft,
            entry: {
              id: 'finance:transfers',
              label: 'التحويل بين الصناديق والحسابات',
              tab: 'vouchers',
              treeNodeId: 'finance:transfers',
              subConfig: { vouchersSubView: 'transfer' },
            },
          },
          {
            id: 'finance:expenses',
            label: 'المصروفات التشغيلية',
            icon: Receipt,
            entry: {
              id: 'finance:expenses',
              label: 'المصروفات التشغيلية',
              tab: 'vouchers',
              treeNodeId: 'finance:expenses',
              subConfig: { vouchersSubView: 'expenses' },
            },
          },
          {
            id: 'finance:closure',
            label: 'إغلاق اليومية',
            icon: Lock,
            entry: {
              id: 'finance:closure',
              label: 'إغلاق اليومية',
              tab: 'cash_closure',
              treeNodeId: 'finance:closure',
              subConfig: { cashClosureFocus: 'closure' },
            },
          },
          {
            id: 'finance:archive',
            label: 'أرشيف السندات',
            icon: Layers,
            count: vouchers.length,
            entry: {
              id: 'finance:archive',
              label: 'أرشيف السندات',
              tab: 'vouchers',
              treeNodeId: 'finance:archive',
              subConfig: { vouchersSubView: 'archive' },
            },
          },
        ],
      },
      {
        id: 'reports',
        label: 'التقارير والقوائم الختامية',
        icon: BarChart3,
        children: [
          {
            id: 'reports:branches',
            label: 'تقارير الفروع والمقارنة بالعملات الثلاث',
            icon: Building2,
            count: appBranches.length,
            entry: {
              id: 'reports:branches',
              label: 'تقارير الفروع والعملات',
              tab: 'reports',
              treeNodeId: 'reports:branches',
              subConfig: { reportsView: 'branches_summary' },
            },
          },
          {
            id: 'reports:party_statement',
            label: 'كشف حساب تفصيلي',
            icon: Users,
            entry: {
              id: 'reports:party_statement',
              label: 'كشف حساب تفصيلي',
              tab: 'reports',
              treeNodeId: 'reports:party_statement',
              subConfig: { reportsView: 'party_statement' },
            },
          },
          {
            id: 'reports:item_movement',
            label: 'حركة الأصناف',
            icon: ArrowRightLeft,
            entry: {
              id: 'reports:item_movement',
              label: 'حركة الأصناف',
              tab: 'reports',
              treeNodeId: 'reports:item_movement',
              subConfig: { reportsView: 'item_movement' },
            },
          },
          {
            id: 'reports:income_statement',
            label: 'الأرباح والخسائر',
            icon: TrendingUp,
            entry: {
              id: 'reports:income_statement',
              label: 'الأرباح والخسائر',
              tab: 'reports',
              treeNodeId: 'reports:income_statement',
              subConfig: { reportsView: 'income_statement' },
            },
          },
          {
            id: 'reports:cost_centers_pnl',
            label: 'تقرير أرباح وخسائر مراكز التكلفة',
            icon: FolderTree,
            count: costCenters.length > 0 ? costCenters.length : undefined,
            entry: {
              id: 'reports:cost_centers_pnl',
              label: 'أرباح وخسائر مراكز التكلفة',
              tab: 'cost_centers',
              treeNodeId: 'reports:cost_centers_pnl',
              subConfig: { costCenterTab: 'pnl' },
            },
            quickAction: {
              label: 'كشف مركز',
              onClick: () => {
                openWorkspaceNode({
                  id: 'reports:cost_centers_pnl',
                  label: 'كشف حساب مركز التكلفة',
                  tab: 'cost_centers',
                  treeNodeId: 'reports:cost_centers_pnl',
                  subConfig: { costCenterTab: 'ledger' },
                });
                onAfterSelect?.();
              },
            },
          },
          {
            id: 'reports:cash_currency',
            label: 'تقرير حركة الصندوق والعملات',
            icon: Coins,
            entry: {
              id: 'reports:cash_currency',
              label: 'حركة الصندوق والعملات',
              tab: 'reports',
              treeNodeId: 'reports:cash_currency',
              subConfig: { reportsView: 'cash_currency_movement' },
            },
          },
          {
            id: 'reports:dues',
            label: 'كشف المديونيات والمستحقات والأعمار',
            icon: Users,
            entry: {
              id: 'reports:dues',
              label: 'كشف المديونيات والأعمار',
              tab: 'reports',
              treeNodeId: 'reports:dues',
              subConfig: { reportsView: 'receivables_payables' },
            },
          },
          {
            id: 'reports:operations_log',
            label: 'سجل العمليات',
            icon: Activity,
            entry: {
              id: 'reports:operations_log',
              label: 'سجل العمليات',
              tab: 'reports',
              treeNodeId: 'reports:operations_log',
              subConfig: { reportsView: 'user_device_activity' },
            },
          },
          {
            id: 'reports:audit_log',
            label: 'سجل الرقابة والأمان',
            icon: ShieldAlert,
            entry: {
              id: 'reports:audit_log',
              label: 'سجل الرقابة والأمان',
              tab: 'audit_log',
              treeNodeId: 'reports:audit_log',
            },
          },
          {
            id: 'reports:hub',
            label: 'ميزان المراجعة والتقارير الشاملة',
            icon: BarChart3,
            entry: {
              id: 'reports:hub',
              label: 'مركز التقارير الشامل',
              tab: 'reports',
              treeNodeId: 'reports:hub',
              subConfig: { reportsView: 'hub' },
            },
          },
        ],
      },
      {
        id: 'extras',
        label: 'أدوات النظام والصيانة',
        icon: Sparkles,
        children: [
          {
            id: 'extras:ai_assistant',
            label: 'الذكاء الاصطناعي ومساعد للتطبيق (Gemini 2.5 Flash)',
            icon: Bot,
            onSelect: () => {
              setIsAiAssistantOpen(true);
            },
          },
          {
            id: 'extras:database_engine',
            label: 'مركز إدارة وضمان قاعدة البيانات (Firestore + IndexedDB)',
            icon: Database,
            onSelect: () => {
              setIsDbModalOpen(true);
            },
          },
          {
            id: 'setup:backup',
            label: 'النسخ الاحتياطي والاستعادة',
            icon: ArchiveRestore,
            entry: {
              id: 'setup:backup',
              label: 'النسخ الاحتياطي',
              tab: 'settings',
              treeNodeId: 'setup:backup',
              subConfig: { settingsSection: 'backup_restore' },
            },
          },
          {
            id: 'setup:network',
            label: 'الشبكة والواي فاي والاشتراكات',
            icon: Wifi,
            entry: {
              id: 'setup:network',
              label: 'الشبكة والاشتراكات',
              tab: 'settings',
              treeNodeId: 'setup:network',
              subConfig: { settingsSection: 'network_subscriptions' },
            },
          },
          {
            id: 'extras:trade_hub',
            label: 'مركز التجارة (5 ميزات)',
            icon: Sparkles,
            entry: {
              id: 'extras:trade_hub',
              label: 'مركز التجارة',
              tab: 'trade_hub',
              treeNodeId: 'extras:trade_hub',
            },
          },
          {
            id: 'extras:operations_hub',
            label: 'التكامل التشغيلي والموظفون',
            icon: Briefcase,
            entry: {
              id: 'extras:operations_hub',
              label: 'التكامل التشغيلي',
              tab: 'operations_hub',
              treeNodeId: 'extras:operations_hub',
            },
          },
          {
            id: 'extras:profit_summary',
            label: 'أرباح الورديات السريعة',
            icon: TrendingUp,
            entry: {
              id: 'extras:profit_summary',
              label: 'أرباح الورديات',
              tab: 'profit_summary',
              treeNodeId: 'extras:profit_summary',
            },
          },
          {
            id: 'extras:support',
            label: 'الدعم الفني وتعليمات النظام',
            icon: Headphones,
            entry: {
              id: 'extras:support',
              label: 'الدعم والتعليمات',
              tab: 'settings',
              treeNodeId: 'extras:support',
              subConfig: { settingsSection: 'support' },
            },
          },
        ],
      },
    ],
    [
      accounts,
      cashDrawers.length,
      firebaseUser,
      invoices,
      onAfterSelect,
      openModal,
      openWorkspaceNode,
      products.length,
      vouchers.length,
      warehouses.length,
      customerCount,
      supplierCount,
      salesCount,
      salesReturnCount,
      purchaseCount,
      purchaseReturnCount,
      openingBalances,
      stockAdjustmentVouchers.length,
      debitCreditNotes.length,
      costCenters.length,
      appBranches.length,
    ]
  );

  // Automatically expand the branch owning the active tree node
  useEffect(() => {
    if (!activeTreeNodeId) return;
    const ownerBranch = branches.find((b) =>
      b.children.some((c) => c.id === activeTreeNodeId || c.entry?.id === activeTreeNodeId)
    );
    if (ownerBranch) {
      setExpandedBranches((prev) =>
        prev[ownerBranch.id] ? prev : { ...prev, [ownerBranch.id]: true }
      );
    }
  }, [activeTreeNodeId, branches]);

  const query = treeSearch.trim().toLowerCase();

  const filteredBranches = useMemo(() => {
    if (!query) return branches;
    return branches
      .map((branch) => {
        const branchMatches = branch.label.toLowerCase().includes(query);
        const matchingChildren = branch.children.filter((child) =>
          child.label.toLowerCase().includes(query)
        );
        if (branchMatches) return branch;
        if (matchingChildren.length > 0) {
          return { ...branch, children: matchingChildren };
        }
        return null;
      })
      .filter((b): b is OnyxTreeBranch => Boolean(b));
  }, [branches, query]);

  const toggleBranch = (id: string) => {
    setExpandedBranches((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAll = () => {
    const next: Record<string, boolean> = {};
    branches.forEach((b) => {
      next[b.id] = true;
    });
    setExpandedBranches(next);
  };

  const collapseAll = () => {
    const next: Record<string, boolean> = {};
    branches.forEach((b) => {
      next[b.id] = false;
    });
    setExpandedBranches(next);
  };

  const handleSelectLeaf = (leaf: OnyxTreeLeaf) => {
    if (leaf.onSelect) {
      leaf.onSelect();
      onAfterSelect?.();
      return;
    }
    if (!leaf.entry) return;
    if (leaf.entry.tab === 'warehouse' && warehouses[0]?.id) {
      setSelectedWarehouseId(warehouses[0].id);
    }
    openWorkspaceNode(leaf.entry);
    onAfterSelect?.();
  };

  const allExpanded = branches.slice(0, 6).every((b) => expandedBranches[b.id]);

  return (
    <div className="flex flex-col h-full">
      {/* Tree Search & Expand/Collapse Controls */}
      <div className={`${compactHeader ? 'px-2 py-2' : 'px-3 py-2.5'} border-b border-slate-200 dark:border-slate-800 space-y-2`}>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={treeSearch}
            onChange={(e) => setTreeSearch(e.target.value)}
            placeholder="بحث في القائمة الشجرية..."
            className="w-full pr-8 pl-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-teal-500"
          />
          {treeSearch && (
            <button
              type="button"
              onClick={() => setTreeSearch('')}
              aria-label="مسح البحث"
              className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => {
              openWorkspaceNode({
                id: 'home',
                label: 'الرئيسية',
                tab: 'home',
                treeNodeId: 'home',
              });
              onAfterSelect?.();
            }}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 min-h-[38px] lg:min-h-[30px] rounded-lg text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === 'home'
                ? 'bg-teal-600 text-white border-teal-600'
                : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-teal-500'
            }`}
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            <span>الرئيسية</span>
          </button>

          <button
            type="button"
            onClick={allExpanded ? collapseAll : expandAll}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[38px] lg:min-h-[30px] rounded-lg text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
            title={allExpanded ? 'طي جميع الفروع' : 'فتح جميع الفروع'}
          >
            <ChevronsUpDown className="w-3 h-3 shrink-0" />
            <span>{allExpanded ? 'طي الكل' : 'فتح الكل'}</span>
          </button>
        </div>
      </div>

      {/* Hierarchical Onyx Tree Branches */}
      <nav aria-label="الشجرة المحاسبية والتشغيلية" className="flex-1 overflow-y-auto px-2 py-2.5 space-y-1.5">
        {filteredBranches.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">
            لا توجد شاشات مطابقة للبحث
          </div>
        ) : (
          filteredBranches.map((branch) => {
            const BranchIcon = branch.icon;
            const isExpanded = query ? true : Boolean(expandedBranches[branch.id]);
            const hasActiveChild = branch.children.some(
              (c) => c.id === activeTreeNodeId || c.entry?.id === activeTreeNodeId
            );

            return (
              <div
                key={branch.id}
                className="rounded-lg border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                {/* Parent Branch Row with explicit [+] / [-] toggle */}
                <button
                  type="button"
                  onClick={() => toggleBranch(branch.id)}
                  aria-expanded={isExpanded}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 min-h-[44px] lg:min-h-[38px] text-right transition-colors cursor-pointer ${
                    hasActiveChild
                      ? 'bg-teal-50/70 dark:bg-teal-950/30 text-teal-800 dark:text-teal-200'
                      : 'bg-slate-50/80 dark:bg-slate-800/40 text-slate-800 dark:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    {/* Explicit Onyx ERP [+] / [-] square box */}
                    <span
                      aria-hidden="true"
                      className={`w-4 h-4 rounded-xs border flex items-center justify-center shrink-0 transition-colors ${
                        isExpanded
                          ? 'border-teal-600 bg-teal-600 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {isExpanded ? (
                        <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                      ) : (
                        <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                      )}
                    </span>
                    <BranchIcon
                      className={`w-4 h-4 shrink-0 ${
                        hasActiveChild
                          ? 'text-teal-600 dark:text-teal-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    />
                    <span className="text-xs font-extrabold truncate">{branch.label}</span>
                  </span>

                  <span className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                    {branch.children.length}
                  </span>
                </button>

                {/* Children Tree Branch List */}
                {isExpanded && (
                  <div className="py-1.5 px-2 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800">
                    <div className="border-r border-slate-200 dark:border-slate-700/80 pr-2 mr-2 space-y-0.5">
                      {branch.children.map((leaf) => {
                        const LeafIcon = leaf.icon;
                        const isActive =
                          activeTreeNodeId === leaf.id || leaf.entry?.id === activeTreeNodeId;

                        return (
                          <div key={leaf.id} className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSelectLeaf(leaf)}
                              className={`flex-1 min-w-0 flex items-center justify-between gap-2 px-2.5 min-h-[44px] lg:min-h-[34px] rounded-md text-right transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-teal-600 text-white font-bold'
                                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 font-semibold'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <LeafIcon
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    isActive
                                      ? 'text-white'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                />
                                <span className="text-xs truncate">{leaf.label}</span>
                              </span>
                              {leaf.count !== undefined && (
                                <span
                                  className={`text-[10px] font-mono tabular-nums shrink-0 ${
                                    isActive
                                      ? 'text-teal-100'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {leaf.count}
                                </span>
                              )}
                            </button>

                            {leaf.quickAction && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  leaf.quickAction?.onClick();
                                }}
                                className="px-2 min-h-[36px] lg:min-h-[28px] rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-[10px] font-bold text-teal-700 dark:text-teal-300 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                {leaf.quickAction.label}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </nav>
    </div>
  );
};
