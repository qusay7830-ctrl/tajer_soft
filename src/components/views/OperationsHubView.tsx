import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Receipt,
  Users,
  Layers,
  Tag,
  ArrowLeftRight,
  Percent,
  Clock,
  Building2,
  Wrench,
  ClipboardCheck,
  CheckCircle2,
  LayoutGrid,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { OperationsToolId } from '../../types';
import {
  DebtAgingCenterPanel,
  FxExchangeDeskPanel,
  OperatingExpensesPanel,
  PayrollAndStaffPanel,
} from '../operations/OperationsSuiteFinanceAndStaff';
import {
  PriceCatalogAndTagsPanel,
  ProductBundlesPanel,
  SmartMarginPricingPanel,
} from '../operations/OperationsSuiteCatalogAndPricing';
import {
  CommercialTasksPanel,
  FixedAssetsPanel,
  ServiceTicketsPanel,
} from '../operations/OperationsSuiteAssetsAndService';

const OPERATIONS_TOOLS: Array<{
  id: OperationsToolId;
  num: string;
  label: string;
  desc: string;
  icon: React.ElementType;
}> = [
  {
    id: 'expenses',
    num: '01',
    label: 'المصروفات التشغيلية',
    desc: 'إيجار، كهرباء، صيانة مع سند الصرف',
    icon: Receipt,
  },
  {
    id: 'payroll',
    num: '02',
    label: 'الموظفون والرواتب',
    desc: 'الرواتب والعمولات وصرف المستحقات',
    icon: Users,
  },
  {
    id: 'bundles',
    num: '03',
    label: 'الباقات المجمعة',
    desc: 'عروض مجمعة تخصم المكونات آلياً',
    icon: Layers,
  },
  {
    id: 'price_catalog',
    num: '04',
    label: 'الكتالوج والملصقات',
    desc: 'تصدير ملصقات الأسعار PNG/PDF',
    icon: Tag,
  },
  {
    id: 'fx_exchange',
    num: '05',
    label: 'الصرافة بين الصناديق',
    desc: 'تحويل يمني/سعودي/دولار مع قيد',
    icon: ArrowLeftRight,
  },
  {
    id: 'margin_pricing',
    num: '06',
    label: 'هوامش الربح والتسعير',
    desc: 'كشف النواقص الربحية وتحديث السعر',
    icon: Percent,
  },
  {
    id: 'debt_aging',
    num: '07',
    label: 'أعمار الديون والتحصيل',
    desc: 'تصنيف المتأخرات ومطالبة واتساب',
    icon: Clock,
  },
  {
    id: 'fixed_assets',
    num: '08',
    label: 'الأصول والإهلاك',
    desc: 'حساب القيمة الدفترية للمعدات',
    icon: Building2,
  },
  {
    id: 'service_tickets',
    num: '09',
    label: 'تذاكر الصيانة والضمان',
    desc: 'متابعة الأعطال والتسليم بسند قبض',
    icon: Wrench,
  },
  {
    id: 'tasks_scheduler',
    num: '10',
    label: 'جدول المهام والمتابعة',
    desc: 'مواعيد التحصيل وطلبات التوريد',
    icon: ClipboardCheck,
  },
];

export const OperationsHubView: React.FC = () => {
  const { setActiveTab, operationsInitialTool, setOperationsInitialTool } = useApp();
  const [activeTool, setActiveTool] = useState<OperationsToolId>('expenses');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    if (operationsInitialTool) {
      setActiveTool(operationsInitialTool);
      setOperationsInitialTool(null);
    }
  }, [operationsInitialTool, setOperationsInitialTool]);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer"
            aria-label="العودة للرئيسية"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div className="w-11 h-11 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <LayoutGrid className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
              منظومة التكامل والعمليات الشاملة
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              10 إضافات محاسبية وتجارية مترابطة مع المخازن والصناديق والفواتير والعملات الثلاث
            </p>
          </div>
        </div>
      </div>

      {/* Responsive Split: Sidebar on Desktop / Scrollable Strip on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <aside className="lg:col-span-4 xl:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-2.5 lg:sticky lg:top-4">
          <div className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0 no-scrollbar">
            {OPERATIONS_TOOLS.map((tool) => {
              const Icon = tool.icon;
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => setActiveTool(tool.id)}
                  className={`flex items-center gap-2.5 p-3 rounded-xl text-right transition-colors cursor-pointer whitespace-nowrap lg:whitespace-normal shrink-0 lg:w-full ${
                    active
                      ? 'bg-teal-600 text-white shadow-xs'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">
                      {tool.num}. {tool.label}
                    </div>
                    <div
                      className={`hidden lg:block text-[11px] truncate ${
                        active ? 'text-white/85' : 'text-slate-400'
                      }`}
                    >
                      {tool.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className="lg:col-span-8 xl:col-span-9 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-6">
          {activeTool === 'expenses' && <OperatingExpensesPanel onNotify={setToastMsg} />}
          {activeTool === 'payroll' && <PayrollAndStaffPanel onNotify={setToastMsg} />}
          {activeTool === 'bundles' && <ProductBundlesPanel onNotify={setToastMsg} />}
          {activeTool === 'price_catalog' && <PriceCatalogAndTagsPanel onNotify={setToastMsg} />}
          {activeTool === 'fx_exchange' && <FxExchangeDeskPanel onNotify={setToastMsg} />}
          {activeTool === 'margin_pricing' && <SmartMarginPricingPanel onNotify={setToastMsg} />}
          {activeTool === 'debt_aging' && <DebtAgingCenterPanel />}
          {activeTool === 'fixed_assets' && <FixedAssetsPanel onNotify={setToastMsg} />}
          {activeTool === 'service_tickets' && <ServiceTicketsPanel onNotify={setToastMsg} />}
          {activeTool === 'tasks_scheduler' && <CommercialTasksPanel onNotify={setToastMsg} />}
        </section>
      </div>

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 dark:bg-teal-700 text-white px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 dark:border-teal-500 flex items-center gap-2 text-xs font-bold"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
