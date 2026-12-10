import React, { useState } from 'react';
import {
  ShoppingBag,
  FileCheck2,
  CalendarClock,
  ShieldAlert,
  TicketPercent,
  ChevronLeft,
  ShieldCheck,
  Tag,
  Barcode,
  RotateCcw,
  FileText,
  Truck,
  ClipboardList,
  AlertTriangle,
  ArrowRightLeft,
  Wallet,
  TrendingUp,
  DatabaseBackup,
  Receipt,
  Users,
  Layers,
  Percent,
  Clock,
  Building2,
  Wrench,
  ClipboardCheck,
  LayoutGrid,
  Sparkles,
  BadgePercent,
  Gift,
  Repeat,
  Scale,
} from 'lucide-react';
import { useApp, CommercialSection } from '../context/AppContext';
import { OperationsToolId, TradeFeatureTabId } from '../types';

type SuiteDeptId = 'sales_clients' | 'purchases_suppliers' | 'warehouse_items' | 'finance_accounts' | 'security_system';

export const CommercialAdditionsStrip: React.FC = () => {
  const {
    openCommercialSection,
    quotes,
    installments,
    batches,
    coupons,
    products,
    accounts,
    auditLogs,
    setActiveTab,
    setSalesSubView,
    setPurchaseSubView,
    openModal,
    setOperationsInitialTool,
    setTradeInitialTool,
    operatingExpenses,
    employees,
    productBundles,
    fxConversions,
    fixedAssets,
    serviceTickets,
    commercialTasks,
    seasonalPromotions,
    wholesaleOrders,
    giftCards,
    recurringContracts,
    supplierPriceEntries,
  } = useApp();

  const openOpsTool = (toolId: OperationsToolId) => {
    setOperationsInitialTool(toolId);
    setActiveTab('operations_hub');
  };

  const openTradeTool = (toolId: TradeFeatureTabId) => {
    setTradeInitialTool(toolId);
    setActiveTab('trade_hub');
  };

  const [activeDept, setActiveDept] = useState<SuiteDeptId>('sales_clients');

  const openQuotesCount = quotes.filter((q) => q.status === 'draft' || q.status === 'approved').length;
  const dueInstallmentsCount = installments.filter((i) => i.status !== 'paid').length;
  const overdueCount = installments.filter((i) => i.status === 'overdue').length;
  const expiringCount = batches.filter((b) => {
    const days = Math.ceil((new Date(b.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    return days <= 45;
  }).length;
  const activeCouponsCount = coupons.filter((c) => c.isActive).length;
  const lowStockCount = products.filter((p) => p.quantity <= p.minAlertQuantity).length;
  const firstCustomer = accounts.find((a) => a.type === 'customer') || accounts[0];
  const firstProduct = products[0];

  const modules: {
    id: CommercialSection;
    title: string;
    subtitle: string;
    metric: string;
    icon: React.ElementType;
    accentClass: string;
  }[] = [
    {
      id: 'pos',
      title: 'نقطة البيع POS والوردية',
      subtitle: 'بيع فوري بالباركود وتقرير Z-Report',
      metric: 'شاشة كاشير سريعة',
      icon: ShoppingBag,
      accentClass: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50',
    },
    {
      id: 'quotes',
      title: 'عروض الأسعار',
      subtitle: 'إصدار عروض وتحويلها لفواتير بيع',
      metric: `${openQuotesCount} عروض مفتوحة`,
      icon: FileCheck2,
      accentClass: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/50',
    },
    {
      id: 'installments',
      title: 'الأقساط والتحصيل الآجل',
      subtitle: 'جدولة الديون وتحصيلها بسندات',
      metric:
        overdueCount > 0
          ? `${dueInstallmentsCount} مستحق · ${overdueCount} متأخر`
          : `${dueInstallmentsCount} قسط قيد المتابعة`,
      icon: CalendarClock,
      accentClass: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/50',
    },
    {
      id: 'batches',
      title: 'الصلاحية والضمان',
      subtitle: 'تشغيلات البضاعة وضمان الأجهزة',
      metric:
        expiringCount > 0
          ? `${expiringCount} دفعة تنتهي قريباً`
          : `${batches.length} دفعة مسجلة`,
      icon: ShieldAlert,
      accentClass: 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50',
    },
    {
      id: 'coupons',
      title: 'الكوبونات وولاء العملاء',
      subtitle: 'أكواد الخصم الترويجية والنقاط',
      metric: `${activeCouponsCount} كوبونات فعالة`,
      icon: TicketPercent,
      accentClass: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50',
    },
  ];

  const departments: Array<{
    id: SuiteDeptId;
    title: string;
    count: number;
    items: Array<{
      num: number;
      title: string;
      desc: string;
      icon: React.ElementType;
      action: () => void;
    }>;
  }> = [
    {
      id: 'sales_clients',
      title: 'المبيعات والعملاء',
      count: 5,
      items: [
        {
          num: 1,
          title: 'سقف الديون للعملاء',
          desc: 'منع البيع الآجل تلقائياً عند تجاوز الحد الائتماني المسموح للعميل.',
          icon: ShieldCheck,
          action: () => setActiveTab('accounts'),
        },
        {
          num: 2,
          title: 'تسعيرة العملاء الخاصة',
          desc: 'تطبيق سعر الجملة أو نصف الجملة أو التجزئة تلقائياً حسب فئة العميل.',
          icon: Tag,
          action: () => {
            setSalesSubView('new');
            setActiveTab('sales');
          },
        },
        {
          num: 3,
          title: 'طباعة باركود السعر',
          desc: 'توليد وطباعة ملصقات الباركود والأسعار لتثبيتها على رفوف المحل.',
          icon: Barcode,
          action: () => {
            if (firstProduct) openModal('barcodeLabel', firstProduct);
            else setActiveTab('warehouse');
          },
        },
        {
          num: 4,
          title: 'شاشة مرتجع المبيعات المستقلة',
          desc: 'شاشة مستقلة لإرجاع الكميات للمخزن وتعديل رصيد العميل بدقة.',
          icon: RotateCcw,
          action: () => {
            setSalesSubView('return');
            setActiveTab('sales');
          },
        },
        {
          num: 5,
          title: 'كشف حساب عميل مفصل PDF',
          desc: 'إصدار كشف حساب تفصيلي بالعملات مع مشاركة PDF وواتساب.',
          icon: FileText,
          action: () => {
            if (firstCustomer) openModal('customerStatement', firstCustomer);
            else setActiveTab('accounts');
          },
        },
      ],
    },
    {
      id: 'purchases_suppliers',
      title: 'المشتريات والموردين',
      count: 3,
      items: [
        {
          num: 6,
          title: 'تكاليف النقل والشحن',
          desc: 'توزيع رسوم النقل والشحن على سعر تكلفة الأصناف الحقيقية بالمشتريات.',
          icon: Truck,
          action: () => {
            setPurchaseSubView('new');
            setActiveTab('purchases');
          },
        },
        {
          num: 7,
          title: 'أرشيف عروض أسعار الموردين',
          desc: 'حفظ ومقارنة عروض الموردين وتحويل أفضل عرض لفاتورة شراء بضغطة زر.',
          icon: ClipboardList,
          action: () => {
            setPurchaseSubView('quotes');
            setActiveTab('purchases');
          },
        },
        {
          num: 8,
          title: 'مرتجع المشتريات الذكي',
          desc: 'إرجاع البضائع المعيبة للمورد وخصمها من المخزن وحساب الموردين.',
          icon: RotateCcw,
          action: () => {
            setPurchaseSubView('return');
            setActiveTab('purchases');
          },
        },
      ],
    },
    {
      id: 'warehouse_items',
      title: 'المخازن والأصناف',
      count: 3,
      items: [
        {
          num: 9,
          title: 'تنبيه نواقص المخزن',
          desc: `مراقبة فورية للأصناف التي وصلت للحد الأدنى (${lowStockCount} صنف حالياً).`,
          icon: AlertTriangle,
          action: () => setActiveTab('warehouse'),
        },
        {
          num: 10,
          title: 'التحويل بين المخازن',
          desc: 'نقل الأصناف بين المستودعات والفروع بسند تحويل معتمد ومتوازن.',
          icon: ArrowRightLeft,
          action: () => openModal('stockTransfer'),
        },
        {
          num: 11,
          title: 'تاريخ الصلاحية ورقم الوجبة',
          desc: 'تتبع أرقام التشغيلات والوجبات وتنبيه التاجر قبل انتهاء الصلاحية.',
          icon: CalendarClock,
          action: () => openCommercialSection('batches'),
        },
      ],
    },
    {
      id: 'finance_accounts',
      title: 'المالية والحسابات',
      count: 2,
      items: [
        {
          num: 12,
          title: 'إغلاق الورديات والتقفيل اليومي',
          desc: 'جرد النقدية الفعلي في الصندوق ومطابقته وإغلاق الوردية بتقرير Z-Report.',
          icon: Wallet,
          action: () => setActiveTab('cash_closure'),
        },
        {
          num: 13,
          title: 'حساب أرباح الصنف اللحظي',
          desc: 'إظهار صافي الربح الحقيقي لكل صنف وفاتورة ووردية فوراً.',
          icon: TrendingUp,
          action: () => setActiveTab('profit_summary'),
        },
      ],
    },
    {
      id: 'security_system',
      title: 'إعدادات النظام والأمان',
      count: 2,
      items: [
        {
          num: 14,
          title: 'سجل مراقبة العمليات والحذف',
          desc: `توثيق كل تعديل أو حذف أو بيع أقل من التكلفة (${auditLogs.length} سجل).`,
          icon: ShieldAlert,
          action: () => setActiveTab('audit_log'),
        },
        {
          num: 15,
          title: 'النسخ الاحتياطي التلقائي',
          desc: 'حفظ ومزامنة البيانات محلياً وسحابياً مع استعادة فورية لملفات JSON.',
          icon: DatabaseBackup,
          action: () => openModal('cloudSync'),
        },
      ],
    },
  ];

  const selectedDepartment = departments.find((d) => d.id === activeDept) || departments[0];

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            الإضافات التجارية المتقدمة
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            نقطة البيع، عروض الأسعار، جدولة الأقساط، مراقبة الصلاحية، وبرامج الولاء
          </p>
        </div>
        <button
          type="button"
          onClick={() => openCommercialSection('pos')}
          className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>فتح مركز الإضافات التجارية</span>
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <button
              key={mod.id}
              type="button"
              onClick={() => openCommercialSection(mod.id)}
              className="group text-right bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-200/90 dark:border-slate-700/80 hover:border-emerald-500/60 transition-all flex flex-col justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-start justify-between gap-2">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${mod.accentClass}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <ChevronLeft className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white group-hover:text-emerald-600 dark:group-hover:text-emerald-400 transition-colors">
                  {mod.title}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">
                  {mod.subtitle}
                </p>
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-700/60 text-[11px] font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                {mod.metric}
              </div>
            </button>
          );
        })}
      </div>

      {/* منظومة الـ 15 إضافة التجارية مرتبة حسب الأقسام بدون أي تداخل */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/70 pb-3">
          <div>
            <h3 className="text-sm font-black text-slate-900 dark:text-white">
              دليل الـ 15 إضافة التجارية الفخمة (مرتبة حسب القسم)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              اختر القسم لعرض أدواته المتخصصة والانتقال المباشر إليها
            </p>
          </div>
        </div>

        {/* Department Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 dark:bg-slate-900/70 p-1.5 rounded-xl">
          {departments.map((dept) => {
            const isSelected = dept.id === selectedDepartment.id;
            return (
              <button
                key={dept.id}
                type="button"
                onClick={() => setActiveDept(dept.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-slate-800'
                }`}
              >
                <span>{dept.title}</span>
                <span
                  className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md ${
                    isSelected
                      ? 'bg-teal-700/80 text-white'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                  }`}
                >
                  {dept.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Department Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {selectedDepartment.items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.num}
                type="button"
                onClick={item.action}
                className="group text-right p-3.5 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/60 dark:bg-slate-900/50 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-all flex items-start gap-3 cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-teal-600/10 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-black text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 truncate">
                      {item.num}. {item.title}
                    </span>
                    <ChevronLeft className="w-3.5 h-3.5 text-slate-400 shrink-0 group-hover:text-teal-600" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* منظومة التكامل التشغيلي والمحاسبي (10 ميزات متكاملة جديدة) */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/70 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
              <LayoutGrid className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                منظومة التكامل التشغيلية والمحاسبية (10 إضافات جديدة)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                المصروفات، الرواتب والعمولات، الباقات، الكتالوج، المصارفة، الهوامش، أعمار الديون، الأصول، الصيانة، والمهام
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('operations_hub')}
            className="text-xs font-bold text-teal-600 dark:text-teal-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>فتح المركز الكامل</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            {
              id: 'expenses' as OperationsToolId,
              title: '1. المصروفات التشغيلية',
              meta: `${operatingExpenses.length} سجل`,
              icon: Receipt,
            },
            {
              id: 'payroll' as OperationsToolId,
              title: '2. الموظفون والرواتب',
              meta: `${employees.length} موظف`,
              icon: Users,
            },
            {
              id: 'bundles' as OperationsToolId,
              title: '3. الباقات المجمعة',
              meta: `${productBundles.length} باقة`,
              icon: Layers,
            },
            {
              id: 'price_catalog' as OperationsToolId,
              title: '4. الكتالوج والملصقات',
              meta: 'تصدير PNG و PDF',
              icon: Tag,
            },
            {
              id: 'fx_exchange' as OperationsToolId,
              title: '5. الصرافة بين الصناديق',
              meta: `${fxConversions.length} عملية`,
              icon: ArrowRightLeft,
            },
            {
              id: 'margin_pricing' as OperationsToolId,
              title: '6. هوامش الربح والتسعير',
              meta: 'فحص وضبط الأسعار',
              icon: Percent,
            },
            {
              id: 'debt_aging' as OperationsToolId,
              title: '7. أعمار الديون والمطالبة',
              meta: 'تحصيل وواتساب',
              icon: Clock,
            },
            {
              id: 'fixed_assets' as OperationsToolId,
              title: '8. الأصول والإهلاك',
              meta: `${fixedAssets.length} أصل`,
              icon: Building2,
            },
            {
              id: 'service_tickets' as OperationsToolId,
              title: '9. الصيانة والضمان',
              meta: `${serviceTickets.length} تذكرة`,
              icon: Wrench,
            },
            {
              id: 'tasks_scheduler' as OperationsToolId,
              title: '10. المهام والمتابعة',
              meta: `${commercialTasks.filter((t) => t.status === 'pending').length} مهام نشطة`,
              icon: ClipboardCheck,
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => openOpsTool(tool.id)}
                className="group text-right p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/50 hover:border-teal-500 hover:bg-teal-50/40 dark:hover:bg-teal-950/20 transition-all flex items-center gap-2.5 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-teal-600/10 dark:bg-teal-500/20 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-300 truncate">
                    {tool.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {tool.meta}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* مركز التجارة المتقدم (5 ميزات تجارية جديدة) */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 dark:border-slate-700/70 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                مركز التجارة المتقدم (5 ميزات تجارية جديدة)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                العروض الموسمية، طلبيات الجملة والمندوبين، بطاقات الهدايا، الفواتير الدورية، ومقارنة الموردين
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('trade_hub')}
            className="text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>فتح مركز التجارة المتقدم</span>
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {[
            {
              id: 'promotions' as TradeFeatureTabId,
              title: '1. العروض الموسمية والكميّة',
              meta: `${seasonalPromotions.filter((p) => p.isActive).length} عرض نشط`,
              icon: BadgePercent,
            },
            {
              id: 'wholesale_orders' as TradeFeatureTabId,
              title: '2. طلبيات الجملة والمندوبين',
              meta: `${wholesaleOrders.length} طلبية توزيع`,
              icon: Truck,
            },
            {
              id: 'gift_cards' as TradeFeatureTabId,
              title: '3. بطاقات الهدايا والولاء',
              meta: `${giftCards.filter((g) => g.status === 'active').length} بطاقة فعالة`,
              icon: Gift,
            },
            {
              id: 'recurring_invoices' as TradeFeatureTabId,
              title: '4. الفواتير الدورية والعقود',
              meta: `${recurringContracts.filter((c) => c.status === 'active').length} عقد مجدول`,
              icon: Repeat,
            },
            {
              id: 'supplier_compare' as TradeFeatureTabId,
              title: '5. مقارنة أسعار الموردين',
              meta: `${supplierPriceEntries.length} عرض مسجل`,
              icon: Scale,
            },
          ].map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => openTradeTool(tool.id)}
                className="group text-right p-3 rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-900/50 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 transition-all flex items-center gap-2.5 cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-600/10 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-300 truncate">
                    {tool.title}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums truncate">
                    {tool.meta}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
