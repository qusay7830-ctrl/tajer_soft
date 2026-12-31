import React from 'react';
import {
  ShoppingBag,
  Warehouse,
  Wallet,
  BarChart3,
  Settings,
  ChevronLeft,
  PackagePlus,
  Store,
  Sparkles,
  MonitorSmartphone,
  ShieldCheck,
  Briefcase,
  Truck,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OnyxMainPortal } from './OnyxMainPortal';
import { AccordionMenus } from './AccordionMenus';

export const HomeMenuHub: React.FC = () => {
  const {
    openWorkspaceNode,
    openModal,
    storeSettings,
    products,
    warehouses,
    invoices,
    accounts,
    vouchers,
    cashDrawers,
    firebaseUser,
    loadDemoData,
    setActiveTab,
    isDesktopViewportMode,
  } = useApp();

  const isCleanSlate =
    warehouses.length === 0 &&
    products.length === 0 &&
    invoices.length === 0 &&
    accounts.length === 0 &&
    cashDrawers.length === 0;

  const lowStockCount = products.filter(
    (p) => p.quantity <= (p.minAlertQuantity || 5)
  ).length;

  const salesCount = invoices.filter((i) => i.type === 'sale' && !i.isReturn).length;
  const purchaseCount = invoices.filter((i) => i.type === 'purchase' && !i.isReturn).length;
  const customersCount = accounts.filter((a) => a.type === 'customer').length;
  const suppliersCount = accounts.filter((a) => a.type === 'supplier').length;
  const returnsCount = invoices.filter((i) => i.type === 'sale' && i.isReturn).length;

  const branchCards: Array<{
    id: string;
    title: string;
    subtitle: string;
    statText: string;
    icon: React.ElementType;
    accentClass: string;
    onOpen: () => void;
    quickLinks: Array<{ label: string; onClick: () => void }>;
  }> = [
    {
      id: 'setup',
      title: 'تهيئة النظام والإعدادات',
      subtitle: 'بيانات النشاط، العملات وأسعار الصرف، المستخدمون، حساب Google وFacebook، والنسخ الاحتياطي',
      statText: firebaseUser ? 'حساب Google متصل' : 'جاهز للعمل محلياً',
      icon: Settings,
      accentClass:
        'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700',
      onOpen: () =>
        openWorkspaceNode({
          id: 'setup:identity',
          label: 'بيانات النشاط',
          tab: 'store_identity',
          treeNodeId: 'setup:identity',
        }),
      quickLinks: [
        {
          label: 'العملات والصرف',
          onClick: () =>
            openWorkspaceNode({
              id: 'setup:currencies',
              label: 'العملات وأسعار الصرف',
              tab: 'settings',
              treeNodeId: 'setup:currencies',
              subConfig: { settingsSection: 'accounting' },
            }),
        },
        {
          label: 'الحساب والمزامنة',
          onClick: () =>
            openWorkspaceNode({
              id: 'setup:account_sync',
              label: 'الحساب والمزامنة',
              tab: 'settings',
              treeNodeId: 'setup:account_sync',
              subConfig: { settingsSection: 'account_login' },
            }),
        },
        {
          label: 'النسخ الاحتياطي',
          onClick: () =>
            openWorkspaceNode({
              id: 'setup:backup',
              label: 'النسخ الاحتياطي',
              tab: 'settings',
              treeNodeId: 'setup:backup',
              subConfig: { settingsSection: 'backup_restore' },
            }),
        },
      ],
    },
    {
      id: 'finance',
      title: 'الحسابات والصناديق',
      subtitle: 'الصناديق وحسابات الصرافة، سند القبض والصرف، المصروفات التشغيلية، وإغلاق اليومية',
      statText: `${vouchers.length.toLocaleString('en-US')} سند · ${cashDrawers.length} صندوق`,
      icon: Wallet,
      accentClass:
        'bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border-teal-200 dark:border-teal-800/60',
      onOpen: () =>
        openWorkspaceNode({
          id: 'finance:drawers',
          label: 'الصناديق وحسابات الصرافة',
          tab: 'cash_closure',
          treeNodeId: 'finance:drawers',
          subConfig: { cashClosureFocus: 'drawers' },
        }),
      quickLinks: [
        {
          label: 'سند قبض',
          onClick: () =>
            openWorkspaceNode({
              id: 'finance:receipt',
              label: 'سند القبض',
              tab: 'vouchers',
              treeNodeId: 'finance:receipt',
              subConfig: { vouchersSubView: 'new', vouchersType: 'receipt' },
            }),
        },
        {
          label: 'سند صرف',
          onClick: () =>
            openWorkspaceNode({
              id: 'finance:payment',
              label: 'سند الصرف',
              tab: 'vouchers',
              treeNodeId: 'finance:payment',
              subConfig: { vouchersSubView: 'new', vouchersType: 'payment' },
            }),
        },
        {
          label: 'إغلاق اليومية',
          onClick: () =>
            openWorkspaceNode({
              id: 'finance:closure',
              label: 'إغلاق اليومية',
              tab: 'cash_closure',
              treeNodeId: 'finance:closure',
              subConfig: { cashClosureFocus: 'closure' },
            }),
        },
      ],
    },
    {
      id: 'warehouse',
      title: 'المخازن والأصناف',
      subtitle: 'المخازن، الأصناف وتعدد الوحدات والتسعير، التحويل المخزني، والجرد الفعلي والتنبيهات',
      statText: `${products.length.toLocaleString('en-US')} صنف · ${warehouses.length} مخزن`,
      icon: Warehouse,
      accentClass:
        'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
      onOpen: () =>
        openWorkspaceNode({
          id: 'warehouse:products',
          label: 'الأصناف والتسعير',
          tab: 'warehouse',
          treeNodeId: 'warehouse:products',
          subConfig: { warehouseSubTab: 'inventory' },
        }),
      quickLinks: [
        {
          label: '+ صنف جديد',
          onClick: () => openModal('newProduct'),
        },
        {
          label: 'التحويل المخزني',
          onClick: () =>
            openWorkspaceNode({
              id: 'warehouse:transfers',
              label: 'التحويل المخزني',
              tab: 'warehouse',
              treeNodeId: 'warehouse:transfers',
              subConfig: { warehouseSubTab: 'transfers' },
            }),
        },
        {
          label: 'الجرد الفعلي',
          onClick: () =>
            openWorkspaceNode({
              id: 'warehouse:audit_alerts',
              label: 'الجرد الفعلي',
              tab: 'warehouse',
              treeNodeId: 'warehouse:audit_alerts',
              subConfig: { warehouseSubTab: 'audit' },
            }),
        },
      ],
    },
    {
      id: 'purchases',
      title: 'الموردون والمشتريات',
      subtitle: 'دليل الموردين، فواتير المشتريات، ومردود المشتريات مع ترحيل تلقائي للمخزون والصندوق',
      statText: `${suppliersCount} مورد · ${purchaseCount} فاتورة شراء`,
      icon: Truck,
      accentClass:
        'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-indigo-200 dark:border-indigo-800/60',
      onOpen: () =>
        openWorkspaceNode({
          id: 'purchases:new',
          label: 'فواتير المشتريات',
          tab: 'purchases',
          treeNodeId: 'purchases:new',
          subConfig: { purchaseSubView: 'new' },
        }),
      quickLinks: [
        {
          label: 'دليل الموردين',
          onClick: () =>
            openWorkspaceNode({
              id: 'purchases:suppliers',
              label: 'دليل الموردين',
              tab: 'accounts',
              treeNodeId: 'purchases:suppliers',
              subConfig: { accountsMode: 'simple', accountsPartyTab: 'supplier' },
            }),
        },
        {
          label: 'فاتورة شراء',
          onClick: () =>
            openWorkspaceNode({
              id: 'purchases:new',
              label: 'فواتير المشتريات',
              tab: 'purchases',
              treeNodeId: 'purchases:new',
              subConfig: { purchaseSubView: 'new' },
            }),
        },
        {
          label: 'مردود مشتريات',
          onClick: () =>
            openWorkspaceNode({
              id: 'purchases:return',
              label: 'مردود المشتريات',
              tab: 'purchases',
              treeNodeId: 'purchases:return',
              subConfig: { purchaseSubView: 'return' },
            }),
        },
      ],
    },
    {
      id: 'sales',
      title: 'العملاء والمبيعات',
      subtitle: 'دليل العملاء، فواتير المبيعات النقد والآجل والدفع الجزئي، ومردود المبيعات',
      statText: `${customersCount} عميل · ${salesCount} فاتورة بيع`,
      icon: ShoppingBag,
      accentClass:
        'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
      onOpen: () =>
        openWorkspaceNode({
          id: 'sales:new',
          label: 'فواتير المبيعات',
          tab: 'sales',
          treeNodeId: 'sales:new',
          subConfig: { salesSubView: 'new' },
        }),
      quickLinks: [
        {
          label: 'دليل العملاء',
          onClick: () =>
            openWorkspaceNode({
              id: 'sales:customers',
              label: 'دليل العملاء',
              tab: 'accounts',
              treeNodeId: 'sales:customers',
              subConfig: { accountsMode: 'simple', accountsPartyTab: 'customer' },
            }),
        },
        {
          label: 'فاتورة مبيعات',
          onClick: () =>
            openWorkspaceNode({
              id: 'sales:new',
              label: 'فواتير المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:new',
              subConfig: { salesSubView: 'new' },
            }),
        },
        {
          label: 'مردود مبيعات',
          onClick: () =>
            openWorkspaceNode({
              id: 'sales:return',
              label: 'مردود المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:return',
              subConfig: { salesSubView: 'return' },
            }),
        },
        {
          label: 'قسم المرتجعات',
          onClick: () =>
            openWorkspaceNode({
              id: 'returns:hub',
              label: 'قسم المرتجعات',
              tab: 'returns',
              treeNodeId: 'returns:hub',
            }),
        },
      ],
    },
    {
      id: 'returns',
      title: 'قسم المرتجعات الذكي',
      subtitle: 'إرجاع مبيعات، جلب ومطابقة الفاتورة الأصلية، استرداد الصندوق أو قيد الحساب، وسجل المرتجعات',
      statText: `${returnsCount} عملية مرتجع مسجلة`,
      icon: RotateCcw,
      accentClass:
        'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
      onOpen: () =>
        openWorkspaceNode({
          id: 'returns:hub',
          label: 'قسم المرتجعات',
          tab: 'returns',
          treeNodeId: 'returns:hub',
        }),
      quickLinks: [
        {
          label: '+ مرتجع جديد',
          onClick: () =>
            openWorkspaceNode({
              id: 'returns:hub',
              label: 'قسم المرتجعات',
              tab: 'returns',
              treeNodeId: 'returns:hub',
            }),
        },
        {
          label: 'سجل المرتجعات',
          onClick: () =>
            openWorkspaceNode({
              id: 'returns:hub',
              label: 'قسم المرتجعات',
              tab: 'returns',
              treeNodeId: 'returns:hub',
            }),
        },
      ],
    },
    {
      id: 'reports',
      title: 'التقارير والكشوفات',
      subtitle: 'كشف حساب تفصيلي، حركة الأصناف، الأرباح والخسائر، وسجل العمليات والرقابة',
      statText: lowStockCount > 0 ? `${lowStockCount} صنف منخفض` : 'جميع الكشوفات جاهزة',
      icon: BarChart3,
      accentClass:
        'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800/60',
      onOpen: () =>
        openWorkspaceNode({
          id: 'reports:hub',
          label: 'مركز التقارير الشامل',
          tab: 'reports',
          treeNodeId: 'reports:hub',
          subConfig: { reportsView: 'hub' },
        }),
      quickLinks: [
        {
          label: 'كشف حساب',
          onClick: () =>
            openWorkspaceNode({
              id: 'reports:party_statement',
              label: 'كشف حساب تفصيلي',
              tab: 'reports',
              treeNodeId: 'reports:party_statement',
              subConfig: { reportsView: 'party_statement' },
            }),
        },
        {
          label: 'حركة الأصناف',
          onClick: () =>
            openWorkspaceNode({
              id: 'reports:item_movement',
              label: 'حركة الأصناف',
              tab: 'reports',
              treeNodeId: 'reports:item_movement',
              subConfig: { reportsView: 'item_movement' },
            }),
        },
        {
          label: 'الأرباح والخسائر',
          onClick: () =>
            openWorkspaceNode({
              id: 'reports:income_statement',
              label: 'الأرباح والخسائر',
              tab: 'reports',
              treeNodeId: 'reports:income_statement',
              subConfig: { reportsView: 'income_statement' },
            }),
        },
      ],
    },
  ];

  return (
    <div className="max-w-full mx-auto space-y-5 animate-in fade-in duration-200">
      {/* بوابة الدخول والواجهة الرئيسية بنمط الأونكس (TAJER SOFT) */}
      <OnyxMainPortal />

      {/* قسم القوائم المنسدلة: «عمليات المخزن» و«أصناف» وباقي الأقسام بنمط تاجر سوفت المعتمد */}
      <AccordionMenus />

      {/* بطاقة البداية النظيفة (Clean Slate) */}
      {isCleanSlate && storeSettings.showWelcomeBanner !== false && (
        <section
          aria-label="البداية النظيفة"
          className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
              <Sparkles className="w-4 h-4" />
              <span>بداية نظيفة جاهزة لتأسيس متجرك (دخول مباشر)</span>
            </div>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
              ابدأ فوراً بإضافة أصنافك وإصدار فواتيرك محلياً بدون تسجيل حساب — ويمكنك تفعيل المزامنة السحابية والربط عبر Wi-Fi من الإعدادات متى شئت.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openModal('newProduct')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl app-accent-bg text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              <PackagePlus className="w-4 h-4" />
              <span>+ إضافة أول صنف</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('store_identity')}
              className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Store className="w-4 h-4" />
              <span>بيانات المتجر</span>
            </button>
            <button
              type="button"
              onClick={loadDemoData}
              className="px-3 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              بيانات تجريبية
            </button>
          </div>
        </section>
      )}

      {/* بطاقات الفروع الرئيسية الـ 6 (للكمبيوتر والوصول البصري السريع) */}
      <div
        className={`grid gap-4 ${
          isDesktopViewportMode
            ? 'grid-cols-3'
            : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3'
        }`}
      >
        {branchCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              className="group rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-teal-500/70 dark:hover:border-teal-500/60 transition-all p-4 sm:p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div
                onClick={card.onOpen}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    card.onOpen();
                  }
                }}
                className="cursor-pointer space-y-2.5 text-right"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.accentClass}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <ChevronLeft className="w-4 h-4 text-slate-400 group-hover:text-teal-600 dark:group-hover:text-teal-400 transition-colors shrink-0 mt-1" />
                </div>

                <div>
                  <h2 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 transition-colors">
                    {card.title}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {card.subtitle}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                  {card.statText}
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
                  {card.quickLinks.map((ql) => (
                    <button
                      key={ql.label}
                      type="button"
                      onClick={ql.onClick}
                      className="px-2.5 py-1.5 min-h-[34px] rounded-lg bg-slate-50 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:text-teal-700 dark:hover:text-teal-300 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {ql.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* روابط الوحدات المساعدة */}
      <div className="pt-1 flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs">
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'sales:pos',
              label: 'نقاط البيع POS',
              tab: 'commercial',
              treeNodeId: 'sales:pos',
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 font-semibold transition-colors cursor-pointer"
        >
          <MonitorSmartphone className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>نقاط البيع POS والعروض</span>
        </button>
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'extras:operations_hub',
              label: 'التكامل التشغيلي',
              tab: 'operations_hub',
              treeNodeId: 'extras:operations_hub',
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 font-semibold transition-colors cursor-pointer"
        >
          <Briefcase className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>الأدوات التشغيلية والموظفون</span>
        </button>
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'reports:audit_log',
              label: 'سجل الرقابة والأمان',
              tab: 'audit_log',
              treeNodeId: 'reports:audit_log',
            })
          }
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-teal-500 font-semibold transition-colors cursor-pointer"
        >
          <ShieldCheck className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
          <span>سجل الرقابة والأمان</span>
        </button>
      </div>
    </div>
  );
};
