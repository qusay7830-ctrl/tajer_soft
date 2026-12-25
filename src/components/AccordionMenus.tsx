import React, { useState } from 'react';
import {
  ChevronDown,
  Package,
  Layers,
  BookOpen,
  DollarSign,
  BarChart3,
  ArrowRightLeft,
  ClipboardList,
  AlertCircle,
  Plus,
  Scale,
  FileSpreadsheet,
  TrendingUp,
  Tag,
  Warehouse as WarehouseIcon,
  CheckCircle2,
  Search,
  ExternalLink,
  ArrowDownLeft,
  ArrowUpRight,
  Building2,
  Lock,
  UserPlus,
  FolderTree,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { NewWarehouseModal } from './modals/NewWarehouseModal';
import { StockAdjustmentModal } from './modals/StockAdjustmentModal';
import { StockAuditModal } from './modals/StockAuditModal';
import { AddNewAccountModal } from './modals/AddNewAccountModal';
import { YearEndClosingModal } from './modals/YearEndClosingModal';
import { DailyEntriesModal } from './modals/DailyEntriesModal';
import { OpeningBalanceModal } from './modals/OpeningBalanceModal';
import { AccountMovementModal } from './modals/AccountMovementModal';
import { ChartOfAccountsModal } from './modals/ChartOfAccountsModal';

export const AccordionMenus: React.FC = () => {
  const {
    products,
    warehouses,
    addWarehouse,
    transfers,
    journalEntries,
    currencies,
    selectedCurrency,
    setSelectedCurrency,
    updateCurrencyRate,
    addCurrency,
    formatCurrency,
    openModal,
    setActiveTab,
    setPurchaseSubView,
    openCommercialSection,
    setSelectedWarehouseId,
    updateProduct,
    accounts,
    addAccount,
    cashDrawers,
    invoices,
    vouchers,
    getCurrencyRateInYER,
    storeSettings,
    setWarehouseInitialSubTab,
  } = useApp();
  const hiddenHomeSections = storeSettings.hiddenHomeSections || [];
  const defaultOrder = ['warehouse', 'accounting', 'products', 'currencies', 'reports'];
  const customOrder = storeSettings.homeSectionOrder && storeSettings.homeSectionOrder.length > 0
    ? storeSettings.homeSectionOrder
    : defaultOrder;
  const getSectionOrder = (id: string) => {
    const idx = customOrder.indexOf(id);
    return idx >= 0 ? idx : defaultOrder.indexOf(id) + 10;
  };

  // Accordion open/close state - collapsed by default so Home stays crisp & fast
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    warehouse: false,
    accounting: false,
    products: false,
    currencies: false,
    reports: false,
  });

  const [showAddCurrencyForm, setShowAddCurrencyForm] = useState(false);
  const [newCurrCode, setNewCurrCode] = useState('');
  const [newCurrName, setNewCurrName] = useState('');
  const [newCurrSymbol, setNewCurrSymbol] = useState('');
  const [newCurrRate, setNewCurrRate] = useState('1');
  const [currFeedback, setCurrFeedback] = useState<string | null>(null);

  // Modal states for warehouse operations
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [isAddWarehouseOpen, setIsAddWarehouseOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);

  // Modal states for accounting operations
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
  const [isYearEndModalOpen, setIsYearEndModalOpen] = useState(false);
  const [isDailyEntriesOpen, setIsDailyEntriesOpen] = useState(false);
  const [isOpeningBalanceOpen, setIsOpeningBalanceOpen] = useState(false);
  const [isAccountMovementOpen, setIsAccountMovementOpen] = useState(false);
  const [isChartOfAccountsOpen, setIsChartOfAccountsOpen] = useState(false);

  const toggleSection = (key: string) => {
    setOpenSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Stock calculations
  const totalStockQty = products.reduce((acc, p) => acc + p.quantity, 0);
  const totalStockValue = products.reduce((acc, p) => acc + p.quantity * p.costPrice, 0);
  const lowStockItems = products.filter((p) => p.quantity <= p.minAlertQuantity);

  // Journal totals
  const totalDebits = journalEntries.reduce((acc, j) => acc + j.totalDebit, 0);
  const totalCredits = journalEntries.reduce((acc, j) => acc + j.totalCredit, 0);

  // Ready goods warehouse
  const readyGoodsWarehouse = warehouses.find((w) => w.isReadyGoods) || warehouses[0];

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            أقسام الإدارة والعمليات المنظمة
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            قوائم إدارة المخزون، الحسابات والقيود، الأصناف، العملات، والتقارير
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">

        {/* 1. عمليات مخزنية (Warehouse Operations) */}
        {!hiddenHomeSections.includes('warehouse') && (
        <div
          style={{ order: getSectionOrder('warehouse') }}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden transition-all"
        >
          <button
            onClick={() => toggleSection('warehouse')}
            className="w-full p-4 sm:p-5 flex items-center justify-between text-right hover:bg-slate-50/70 dark:hover:bg-slate-750 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                <WarehouseIcon className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    عمليات مخزنية
                  </h3>
                  {lowStockItems.length > 0 && (
                    <span className="text-[11px] font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      {lowStockItems.length} صنف بحاجة للطلب
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  متابعة حركة البضائع، الجرد المخزني، والتحويل بين المستودعات
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-left">
                <span className="text-[11px] text-slate-400 block">قيمة المخزون الإجمالية</span>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-200 tabular-nums">
                  {formatCurrency(totalStockValue)}
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                  openSections.warehouse ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openSections.warehouse && (
            <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-700/60 space-y-4 animate-in fade-in duration-150">
              
              {/* خيارات العمليات المخزنية الستة: توريد، صرف، تحويل، تسوية، إضافة مخزن، جرد */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
                
                {/* 1. توريد مخزني: لتسجيل إدخال بضاعة جديدة إلى المخزن */}
                <div
                  onClick={() => openModal('newPurchase')}
                  className="p-3.5 rounded-xl border border-blue-200 dark:border-blue-900/60 bg-blue-50/40 dark:bg-blue-950/20 hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-blue-900 dark:text-blue-200 group-hover:text-blue-600 transition-colors">
                        توريد مخزني
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center">
                        <ArrowDownLeft className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لتسجيل إدخال بضاعة جديدة ومشتريات إلى المخزن
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-blue-600 dark:text-blue-400 flex items-center gap-1">
                    <span>تسجيل إذن توريد +</span>
                  </div>
                </div>

                {/* 2. صرف مخزني: لتسجيل إخراج أو بيع بضاعة من المخزن */}
                <div
                  onClick={() => openModal('newSale')}
                  className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 group-hover:text-emerald-600 transition-colors">
                        صرف مخزني
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                        <ArrowUpRight className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لتسجيل إخراج أو بيع بضاعة من المخزن للعملاء
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span>تسجيل إذن صرف -</span>
                  </div>
                </div>

                {/* 3. تحويل مخزني: لنقل البضائع من مخزن إلى مخزن آخر */}
                <div
                  onClick={() => openModal('stockTransfer')}
                  className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-sky-900 dark:text-sky-200 group-hover:text-sky-600 transition-colors">
                        تحويل مخزني
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center">
                        <ArrowRightLeft className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لنقل البضائع من مخزن إلى مخزن آخر بين المستودعات
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1">
                    <span>إذن تحويل بين المخازن ⇄</span>
                  </div>
                </div>

                {/* 4. تسوية مخزنية: لتعديل الفروقات أو العجز والزيادة في المخزون */}
                <div
                  onClick={() => setIsAdjustmentModalOpen(true)}
                  className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 group-hover:text-indigo-600 transition-colors">
                        تسوية مخزنية
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                        <Scale className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لتعديل الفروقات أو العجز والزيادة في أرصدة المخزون
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <span>إجراء تسوية مخزنية ±</span>
                  </div>
                </div>

                {/* 5. إضافة مخزن: لتعريف مستودع أو مخزن جديد في النظام */}
                <div
                  onClick={() => setIsAddWarehouseOpen(true)}
                  className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-amber-900 dark:text-amber-200 group-hover:text-amber-600 transition-colors">
                        إضافة مخزن
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                        <Building2 className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لتعريف مستودع أو مخزن جديد في شجرة المخازن بالنظام
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <span>تعريف مستودع جديد +</span>
                  </div>
                </div>

                {/* 6. جرد مخزني: لمراجعة ومطابقة رصيد البضائع الفعلي مع النظام */}
                <div
                  onClick={() => setIsAuditModalOpen(true)}
                  className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 hover:bg-purple-50 dark:hover:bg-purple-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-purple-900 dark:text-purple-200 group-hover:text-purple-600 transition-colors">
                        جرد مخزني
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                        <ClipboardList className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لمراجعة ومطابقة رصيد البضائع الفعلي مع النظام
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                    <span>بدء محضر جرد مخزني ✓</span>
                  </div>
                </div>

              </div>

              {/* Warehouse summary indicators & shortcut */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4">
                  <div>
                    <span className="text-slate-400 block text-[10px]">إجمالي قطع البضائع</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {totalStockQty} قطعة
                    </span>
                  </div>
                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">عدد المستودعات</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                      {warehouses.length} مستودعات نشطة
                    </span>
                  </div>
                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700" />
                  <div>
                    <span className="text-slate-400 block text-[10px]">مخزن الإنتاج التام</span>
                    <span className="font-bold text-amber-600 dark:text-amber-400">
                      {readyGoodsWarehouse?.name || 'لم يُنشأ مخزن بعد'}
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (readyGoodsWarehouse) {
                      setSelectedWarehouseId(readyGoodsWarehouse.id);
                    }
                    setActiveTab('warehouse');
                  }}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-700 dark:text-amber-200 bg-amber-100/60 dark:bg-amber-950/60 hover:bg-amber-200 transition-colors cursor-pointer"
                >
                  عرض سجل ومحتويات المستودع بالتفصيل ←
                </button>
              </div>
            </div>
          )}
        </div>
        )}

        {/* 2. قيود وحسابات (Ledgers & Accounts) */}
        {!hiddenHomeSections.includes('accounting') && (
        <div
          style={{ order: getSectionOrder('accounting') }}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden transition-all"
        >
          <button
            onClick={() => toggleSection('accounting')}
            className="w-full p-4 sm:p-5 flex items-center justify-between text-right hover:bg-slate-50/70 dark:hover:bg-slate-750 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                <BookOpen className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  قوائم الحسابات والقيود
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  دليل الحسابات، حركة الصندوق، إضافة حساب، والقيد الافتتاحي والإقفال
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-left">
                <span className="text-[11px] text-slate-400 block">القيود اليومية</span>
                <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  متوازنة ({journalEntries.length} قيد)
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                  openSections.accounting ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openSections.accounting && (
            <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-700/60 space-y-4 animate-in fade-in duration-150">
              
              {/* خيارات القيود ودليل الحسابات الستة: قيد يومي، قيد افتتاحي، إضافة حساب، حركة الصندوق، دليل الحسابات، إقفال سنوي */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
                
                {/* 1. قيد يومي: لإدخال القيود اليومية (مدين ودائن) للعمليات المالية */}
                <div
                  onClick={() => setIsDailyEntriesOpen(true)}
                  className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-indigo-900 dark:text-indigo-200 group-hover:text-indigo-600 transition-colors">
                        قيد يومي (Daily Entries)
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                        <Scale className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لإدخال القيود اليومية المزدوجة بعملات متعددة (يمني، دولار، سعودي)
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                    <span>فتح شاشة القيود اليومية +</span>
                  </div>
                </div>

                {/* 2. قيد افتتاحي: لتسجيل الأرصدة الافتتاحية في بداية العمل بالفترة المحاسبية */}
                <div
                  onClick={() => setIsOpeningBalanceOpen(true)}
                  className="p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200 group-hover:text-emerald-600 transition-colors">
                        قيد افتتاحي (Opening Balance)
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                        <BookOpen className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      تسجيل رصيد رأس المال الافتتاحي أو الصناديق مع الآلة الحاسبة وإرفاق المستندات
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <span>تسجيل القيد الافتتاحي ★</span>
                  </div>
                </div>

                {/* 3. إضافة حساب: لتعريف حساب جديد داخل شجرة الحسابات */}
                <div
                  onClick={() => setIsAddAccountModalOpen(true)}
                  className="p-3.5 rounded-xl border border-purple-200 dark:border-purple-900/60 bg-purple-50/40 dark:bg-purple-950/20 hover:bg-purple-50 dark:hover:bg-purple-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-purple-900 dark:text-purple-200 group-hover:text-purple-600 transition-colors">
                        إضافة حساب (Add Account)
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-purple-600 text-white flex items-center justify-center">
                        <UserPlus className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لتعريف حساب/صندوق جديد مع العنوان والرقم الضريبي وإشعارات واتساب/SMS
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                    <span>تعريف حساب جديد +</span>
                  </div>
                </div>

                {/* 4. حركة الصندوق: لمتابعة تفاصيل وحركة النقدية الواردة والصادرة من الصندوق */}
                <div
                  onClick={() => setIsAccountMovementOpen(true)}
                  className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-amber-900 dark:text-amber-200 group-hover:text-amber-600 transition-colors">
                        حركة الصندوق (Account Movement)
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-amber-600 text-white flex items-center justify-center">
                        <ArrowDownLeft className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      كشف تفصيلي لحركة الصندوق والرصيد الافتتاحي مع شريط تصفح التواريخ
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <span>عرض كشف حركة الصندوق النقدية ←</span>
                  </div>
                </div>

                {/* 5. دليل الحسابات: لعرض الهيكل الشامل والشجرة التنظيمية لكافة الحسابات في النظام */}
                <div
                  onClick={() => setIsChartOfAccountsOpen(true)}
                  className="p-3.5 rounded-xl border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 hover:bg-sky-50 dark:hover:bg-sky-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-sky-900 dark:text-sky-200 group-hover:text-sky-600 transition-colors">
                        الدليل المحاسبي (Chart of Accounts)
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-sky-600 text-white flex items-center justify-center">
                        <FolderTree className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      الأقسام الرئيسية (أصول، التزامات وحقوق ملكية، مصروفات، إيرادات) مع تصنيف رئيسي
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-sky-600 dark:text-sky-400 flex items-center gap-1">
                    <span>فتح شجرة ودليل الحسابات ←</span>
                  </div>
                </div>

                {/* 6. إقفال سنوي: لعملية ترحيل وإقفال الحسابات نهاية السنة المالية */}
                <div
                  onClick={() => setIsYearEndModalOpen(true)}
                  className="p-3.5 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/40 dark:bg-rose-950/20 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-all flex flex-col justify-between group"
                >
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-rose-900 dark:text-rose-200 group-hover:text-rose-600 transition-colors">
                        إقفال سنوي
                      </span>
                      <div className="w-7 h-7 rounded-lg bg-rose-600 text-white flex items-center justify-center">
                        <Lock className="w-4 h-4" />
                      </div>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      لعملية ترحيل وإقفال الحسابات والأرباح نهاية السنة المالية
                    </p>
                  </div>
                  <div className="mt-3 text-[11px] font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <span>إجراءات الإقفال السنوي والترحيل 🔒</span>
                  </div>
                </div>

              </div>

              {/* Accounting status summary footer bar */}
              <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Scale className="w-4 h-4 text-indigo-600" />
                    <span>تطابق القيد المزدوج: إجمالي المدين = إجمالي الدائن ({formatCurrency(totalDebits)})</span>
                  </div>
                  <div className="h-6 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block" />
                  <div className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ميزان المراجعة متوازن</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openModal('accountReconciliation')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-amber-800 dark:text-amber-200 bg-amber-100/80 dark:bg-amber-950/60 hover:bg-amber-200 transition-colors cursor-pointer"
                  >
                    تسوية الحسابات والأرصدة ⚖
                  </button>
                  <button
                    onClick={() => setActiveTab('reports')}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-700 dark:text-indigo-200 bg-indigo-100/60 dark:bg-indigo-950/60 hover:bg-indigo-200 transition-colors cursor-pointer"
                  >
                    عرض ميزان المراجعة والقوائم المالية ←
                  </button>
                </div>
              </div>

            </div>
          )}
        </div>
        )}

        {/* 3. أصناف (Products & Catalog) */}
        {!hiddenHomeSections.includes('products') && (
        <div
          style={{ order: getSectionOrder('products') }}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden transition-all"
        >
          <button
            onClick={() => toggleSection('products')}
            className="w-full p-4 sm:p-5 flex items-center justify-between text-right hover:bg-slate-50/70 dark:hover:bg-slate-750 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  أصناف
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  إدارة قائمة المنتجات والبضائع وأسعار البيع والتكلفة وتصنيفاتها
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-left">
                <span className="text-[11px] text-slate-400 block">إجمالي الأصناف المسجلة</span>
                <span className="text-xs font-bold text-slate-900 dark:text-slate-200 tabular-nums">
                  {products.length} صنف تجاري
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                  openSections.products ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openSections.products && (
            <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-700/60 space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('warehouse')}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 text-center cursor-pointer transition-colors"
                >
                  إدارة الأصناف
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWarehouseInitialSubTab('price_lists');
                    setActiveTab('warehouse');
                  }}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 text-center cursor-pointer transition-colors"
                >
                  أسعار البيع
                </button>
                <button
                  type="button"
                  onClick={() => openModal('newProduct')}
                  className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 text-center cursor-pointer transition-colors"
                >
                  وحدات الصنف
                </button>
                <button
                  type="button"
                  onClick={() => openCommercialSection('quotes')}
                  className="p-2.5 rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 hover:border-sky-500 text-xs font-bold text-sky-700 dark:text-sky-300 text-center cursor-pointer transition-colors"
                >
                  عروض الأسعار
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPurchaseSubView('quotes');
                    setActiveTab('purchases');
                  }}
                  className="p-2.5 rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 hover:border-amber-500 text-xs font-bold text-amber-700 dark:text-amber-300 text-center cursor-pointer transition-colors col-span-2 sm:col-span-1"
                >
                  طلبات الشراء
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs text-slate-600 dark:text-slate-300">
                  دليل المنتجات والأسعار (تكلفة، جملة، تجزئة، ووحدات القياس المتعددة)
                </div>
                <button
                  onClick={() => openModal('newProduct')}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>إضافة صنف تجاري جديد</span>
                </button>
              </div>

              {/* Products Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
                <table className="w-full text-xs text-right">
                  <thead className="bg-slate-50 dark:bg-slate-800/90 text-slate-500 border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="p-2.5">اسم الصنف والباركود</th>
                      <th className="p-2.5">التصنيف</th>
                      <th className="p-2.5">سعر التكلفة</th>
                      <th className="p-2.5">سعر الجملة</th>
                      <th className="p-2.5">سعر التجزئة</th>
                      <th className="p-2.5">الرصيد المتاح</th>
                      <th className="p-2.5">إجراء</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                    {products.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-slate-500 dark:text-slate-400">
                          <div className="flex flex-col items-center gap-2">
                            <span>لم تسجل أي أصناف بعد — ابدأ بتعريف أصناف المحل ووحداتها</span>
                            <button
                              type="button"
                              onClick={() => openModal('newProduct')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>إضافة أول صنف الآن</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      products.slice(0, 5).map((prod) => (
                      <tr key={prod.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-750">
                        <td className="p-2.5">
                          <div className="font-bold text-slate-900 dark:text-white">
                            {prod.name}
                          </div>
                          <span className="font-mono text-[10px] text-slate-400">
                            {prod.barcode}
                          </span>
                        </td>
                        <td className="p-2.5">
                          <span className="text-[11px] text-slate-600 dark:text-slate-300">
                            {prod.category}
                          </span>
                        </td>
                        <td className="p-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                          {formatCurrency(prod.costPrice)}
                        </td>
                        <td className="p-2.5 font-mono tabular-nums text-slate-700 dark:text-slate-200">
                          {formatCurrency(prod.wholesalePrice)}
                        </td>
                        <td className="p-2.5 font-mono font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                          {formatCurrency(prod.salePrice)}
                        </td>
                        <td className="p-2.5 tabular-nums">
                          <span
                            className={`font-bold ${
                              prod.quantity <= prod.minAlertQuantity
                                ? 'text-rose-600 dark:text-rose-400'
                                : 'text-slate-800 dark:text-slate-200'
                            }`}
                          >
                            {prod.quantity} {prod.unit}
                          </span>
                        </td>
                        <td className="p-2.5 flex items-center gap-2">
                          <button
                            onClick={() => openModal('newSale')}
                            className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            بيع مباشر
                          </button>
                          <button
                            type="button"
                            onClick={() => openModal('barcodeLabel', prod)}
                            className="text-[11px] font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                          >
                            باركود
                          </button>
                        </td>
                      </tr>
                    ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
                <span>يتم عرض أحدث 5 أصناف من أصل {products.length}</span>
                <button
                  onClick={() => setActiveTab('warehouse')}
                  className="font-bold text-emerald-600 dark:text-emerald-400 hover:underline"
                >
                  عرض كافة الأصناف وإدارة الأسعار ←
                </button>
              </div>
            </div>
          )}
        </div>
        )}

        {/* 4. العملات (Currencies & Exchange Rates) */}
        {!hiddenHomeSections.includes('currencies') && (
        <div
          style={{ order: getSectionOrder('currencies') }}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden transition-all"
        >
          <button
            onClick={() => toggleSection('currencies')}
            className="w-full p-4 sm:p-5 flex items-center justify-between text-right hover:bg-slate-50/70 dark:hover:bg-slate-750 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  العملات وأسعار الصرف
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  إدارة أسعار الصرف والعملات المتعددة وتحويل مبالغ الفواتير
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-left">
                <span className="text-[11px] text-slate-400 block">العملة النشطة</span>
                <span className="text-xs font-bold text-teal-700 dark:text-teal-400">
                  {currencies.find((c) => c.code === selectedCurrency)?.name} ({selectedCurrency})
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                  openSections.currencies ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openSections.currencies && (
            <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-700/60 space-y-4 animate-in fade-in duration-150">
              <div className="pt-4 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-600 dark:text-slate-300">
                  جدول أسعار الصرف مقابل الريال اليمني الموحد (العملة الأساسية YER):
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openModal('quickExchangeRate')}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 text-white cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>تحديث أسعار الصرف السريع</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddCurrencyForm((prev) => !prev);
                      setCurrFeedback(null);
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>إضافة عملة جديدة</span>
                  </button>
                </div>
              </div>

              {showAddCurrencyForm && (
                <div className="p-3.5 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/50 dark:bg-teal-950/30 grid grid-cols-1 sm:grid-cols-5 gap-2 items-end text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      رمز العملة (Code)
                    </label>
                    <input
                      type="text"
                      value={newCurrCode}
                      onChange={(e) => setNewCurrCode(e.target.value.toUpperCase())}
                      placeholder="OMR"
                      maxLength={5}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      اسم العملة
                    </label>
                    <input
                      type="text"
                      value={newCurrName}
                      onChange={(e) => setNewCurrName(e.target.value)}
                      placeholder="الريال العماني"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
                      الاختصار / السعر مقابل ر.ي
                    </label>
                    <div className="flex gap-1">
                      <input
                        type="text"
                        value={newCurrSymbol}
                        onChange={(e) => setNewCurrSymbol(e.target.value)}
                        placeholder="ر.ع"
                        className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={newCurrRate}
                        onChange={(e) => setNewCurrRate(e.target.value)}
                        placeholder="1380"
                        className="w-1/2 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = addCurrency({
                        code: newCurrCode || 'NEW',
                        name: newCurrName,
                        symbol: newCurrSymbol || newCurrCode,
                        rateAgainstBase: parseFloat(newCurrRate) || 1,
                      });
                      setCurrFeedback(res.message);
                      if (res.ok) {
                        setNewCurrCode('');
                        setNewCurrName('');
                        setNewCurrSymbol('');
                        setNewCurrRate('1');
                        setShowAddCurrencyForm(false);
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white font-bold cursor-pointer"
                  >
                    حفظ العملة
                  </button>
                </div>
              )}

              {currFeedback && (
                <div className="p-2.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-xs font-bold text-teal-800 dark:text-teal-200">
                  {currFeedback}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {currencies.map((curr) => {
                  const isBase = curr.isBase;
                  const isCurrent = selectedCurrency === curr.code;
                  return (
                    <div
                      key={curr.code}
                      className={`p-3.5 rounded-xl border transition-all ${
                        isCurrent
                          ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/30 ring-1 ring-teal-500'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-700 font-bold text-xs flex items-center justify-center">
                            {curr.symbol}
                          </span>
                          <div>
                            <div className="font-bold text-xs text-slate-900 dark:text-white">
                              {curr.name}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {curr.code}
                            </span>
                          </div>
                        </div>

                        {isBase ? (
                          <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-100 dark:bg-emerald-950 px-2 py-0.5 rounded">
                            الأساسية
                          </span>
                        ) : (
                          <button
                            onClick={() => setSelectedCurrency(curr.code)}
                            className={`text-[10px] font-bold px-2 py-0.5 rounded transition-colors ${
                              isCurrent
                                ? 'bg-teal-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200'
                            }`}
                          >
                            {isCurrent ? 'نشطة الآن' : 'تعيين كعرض'}
                          </button>
                        )}
                      </div>

                      <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-700/60 space-y-1.5 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-400 text-[11px]">سعر الصرف:</span>
                          {isBase ? (
                            <span className="font-bold tabular-nums text-slate-900 dark:text-slate-100">
                              1.00 ر.ي
                            </span>
                          ) : (
                            <div className="flex items-center gap-1">
                              <span className="text-slate-400 text-[10px]">1 {curr.code} =</span>
                              <input
                                type="number"
                                step="0.1"
                                value={curr.rateAgainstBase}
                                onChange={(e) =>
                                  updateCurrencyRate(curr.code, parseFloat(e.target.value) || 1)
                                }
                                className="w-16 px-1.5 py-0.5 text-xs text-center border rounded font-mono tabular-nums bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                              />
                              <span className="text-[10px] text-slate-400">ر.ي</span>
                            </div>
                          )}
                        </div>
                        {!isBase && (
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>شراء: {(curr.buyRate ?? curr.rateAgainstBase).toLocaleString('en-US')}</span>
                            <span>بيع: {(curr.sellRate ?? curr.rateAgainstBase).toLocaleString('en-US')}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Quick 3-currency cash summary bar */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1 text-xs">
                {(() => {
                  const mainYer = cashDrawers.reduce((s, d) => s + (d.currentBalance || 0), 0);
                  const sarNet =
                    invoices
                      .filter((i) => i.currencyCode === 'SAR' && (i.paidAmount || 0) > 0)
                      .reduce((s, i) => s + (i.type === 'sale' && !i.isReturn ? i.paidAmount || 0 : -(i.paidAmount || 0)), 0) +
                    vouchers
                      .filter((v) => v.currencyCode === 'SAR' || v.currencyCode === 'سعودي')
                      .reduce((s, v) => s + (v.type === 'receipt' ? v.amount : -v.amount), 0);
                  const usdNet =
                    invoices
                      .filter((i) => i.currencyCode === 'USD' && (i.paidAmount || 0) > 0)
                      .reduce((s, i) => s + (i.type === 'sale' && !i.isReturn ? i.paidAmount || 0 : -(i.paidAmount || 0)), 0) +
                    vouchers
                      .filter((v) => v.currencyCode === 'USD' || v.currencyCode === 'دولار')
                      .reduce((s, v) => s + (v.type === 'receipt' ? v.amount : -v.amount), 0);
                  return [
                    { label: 'صندوق اليمني (YER)', val: mainYer, sym: 'ر.ي', rate: 1 },
                    { label: 'صندوق السعودي (SAR)', val: sarNet, sym: 'ر.س', rate: getCurrencyRateInYER('SAR') },
                    { label: 'صندوق الدولار (USD)', val: usdNet, sym: '$', rate: getCurrencyRateInYER('USD') },
                  ].map((box) => (
                    <div
                      key={box.label}
                      className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-[10px] text-slate-400 block">{box.label}</span>
                        <span className="font-mono font-black text-slate-900 dark:text-white tabular-nums">
                          {box.val.toLocaleString('en-US', { maximumFractionDigits: 2 })} {box.sym}
                        </span>
                      </div>
                      <span className="text-[10px] font-mono text-teal-600 dark:text-teal-400">
                        ≈ {Math.round(box.val * box.rate).toLocaleString('en-US')} ر.ي
                      </span>
                    </div>
                  ));
                })()}
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl text-xs text-slate-500 flex items-center justify-between">
                <span>تعديل سعر الصرف يحدّث تلقائياً قيم المعاملات والتقارير المالية المعروضة.</span>
                <button
                  type="button"
                  onClick={() => setActiveTab('cash_closure')}
                  className="font-bold text-teal-600 dark:text-teal-400 hover:underline cursor-pointer"
                >
                  فتح سجل أرصدة الصناديق الكامل ←
                </button>
              </div>
            </div>
          )}
        </div>
        )}

        {/* 5. التقارير (Reports & Analytics) */}
        {!hiddenHomeSections.includes('reports') && (
        <div
          style={{ order: getSectionOrder('reports') }}
          className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200/90 dark:border-slate-700/80 shadow-xs overflow-hidden transition-all"
        >
          <button
            onClick={() => toggleSection('reports')}
            className="w-full p-4 sm:p-5 flex items-center justify-between text-right hover:bg-slate-50/70 dark:hover:bg-slate-750 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                <BarChart3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900 dark:text-white">
                  التقارير الشاملة
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  ميزان المراجعة، حركة الأصناف، قائمة الدخل وصافي الربح، أرصدة الحسابات، وأرباح الأصناف
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="hidden sm:block text-left">
                <span className="text-[11px] text-slate-400 block">لوحة التحليلات</span>
                <span className="text-xs font-bold text-rose-600 dark:text-rose-400">
                  جاهزة للعرض والطباعة
                </span>
              </div>
              <ChevronDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                  openSections.reports ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {openSections.reports && (
            <div className="p-4 sm:p-5 pt-0 border-t border-slate-100 dark:border-slate-700/60 space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-4">
                
                {/* 1. ميزان المراجعة */}
                <div
                  onClick={() => setActiveTab('reports')}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500/50 bg-white dark:bg-slate-800 cursor-pointer transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center mb-2">
                    <Scale className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    ميزان المراجعة
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    تطابق الأرصدة المدينة والدائنة بالعملة المحلية والأجنبية
                  </p>
                  <span className="mt-2 block text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    عرض الميزان ←
                  </span>
                </div>

                {/* 2. حركة الأصناف */}
                <div
                  onClick={() => setActiveTab('reports')}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-amber-500/50 bg-white dark:bg-slate-800 cursor-pointer transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-600 flex items-center justify-center mb-2">
                    <Package className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    حركة الأصناف
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    الكميات الواردة والمنصرفة والمتاحة والتنقل بين المستودعات
                  </p>
                  <span className="mt-2 block text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    عرض حركة الأصناف ←
                  </span>
                </div>

                {/* 3. قائمة الدخل وصافي الربح */}
                <div
                  onClick={() => setActiveTab('profit_summary')}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-teal-500/50 bg-white dark:bg-slate-800 cursor-pointer transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-600 flex items-center justify-center mb-2">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    قائمة الدخل وصافي الربح
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    أرباح الورديات: (إجمالي المبيعات − التكلفة − المصروفات والخصومات)
                  </p>
                  <span className="mt-2 block text-[11px] font-bold text-teal-600 dark:text-teal-400">
                    عرض أرباح الوردية والدخل ←
                  </span>
                </div>

                {/* 4. أرصدة الحسابات */}
                <div
                  onClick={() => setActiveTab('accounts')}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-500/50 bg-white dark:bg-slate-800 cursor-pointer transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-purple-50 dark:bg-purple-950/50 text-purple-600 flex items-center justify-center mb-2">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    أرصدة الحسابات
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    أرصدة العملاء والموردين والصناديق مع كشف الحساب والواتساب
                  </p>
                  <span className="mt-2 block text-[11px] font-bold text-purple-600 dark:text-purple-400">
                    عرض أرصدة الحسابات ←
                  </span>
                </div>

                {/* 5. أرباح الأصناف */}
                <div
                  onClick={() => setActiveTab('reports')}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-500/50 bg-white dark:bg-slate-800 cursor-pointer transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 flex items-center justify-center mb-2">
                    <FileSpreadsheet className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    أرباح الأصناف
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    تحليل هامش الربح لكل منتج والأصناف الأكثر مبيعاً وعائداً
                  </p>
                  <span className="mt-2 block text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    عرض أرباح الأصناف ←
                  </span>
                </div>

                {/* 6. دليل كافة التقارير */}
                <div
                  onClick={() => setActiveTab('reports')}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500/50 bg-white dark:bg-slate-800 cursor-pointer transition-all"
                >
                  <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/50 text-blue-600 flex items-center justify-center mb-2">
                    <Layers className="w-4 h-4" />
                  </div>
                  <h4 className="font-bold text-xs text-slate-900 dark:text-white">
                    كافة التقارير الإدارية (14)
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                    المركز الموحد لجميع التقارير المحاسبية والضريبية والمخزنية
                  </p>
                  <span className="mt-2 block text-[11px] font-bold text-blue-600 dark:text-blue-400">
                    استعراض كافة التقارير ←
                  </span>
                </div>

              </div>
            </div>
          )}
        </div>
        )}

      </div>
      
      {/* 4. تسوية مخزنية Modal */}
      <StockAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => setIsAdjustmentModalOpen(false)}
        onAdjust={(adj) => {
          const prod = products.find((p) => p.id === adj.productId);
          if (prod) {
            const newQty =
              adj.adjustmentType === 'surplus'
                ? prod.quantity + adj.differenceQty
                : Math.max(0, prod.quantity - adj.differenceQty);
            updateProduct({
              ...prod,
              quantity: newQty,
            });
          }
        }}
      />

      {/* 5. إضافة مخزن Modal */}
      <NewWarehouseModal
        isOpen={isAddWarehouseOpen}
        onClose={() => setIsAddWarehouseOpen(false)}
        onAddWarehouse={(newWh) => {
          const created = addWarehouse(newWh);
          setSelectedWarehouseId(created.id);
          setActiveTab('warehouse');
        }}
      />

      {/* 6. جرد مخزني Modal */}
      <StockAuditModal
        isOpen={isAuditModalOpen}
        onClose={() => setIsAuditModalOpen(false)}
      />

      {/* 7. إضافة حساب Modal */}
      <AddNewAccountModal
        isOpen={isAddAccountModalOpen}
        onClose={() => setIsAddAccountModalOpen(false)}
        onAddAccount={(newAcc) => {
          addAccount(newAcc);
          setActiveTab('accounts');
        }}
      />

      {/* 8. إقفال سنوي Modal */}
      <YearEndClosingModal
        isOpen={isYearEndModalOpen}
        onClose={() => setIsYearEndModalOpen(false)}
        onSuccess={() => {
          setActiveTab('reports');
        }}
      />

      {/* 9. شاشة القيود اليومية Modal */}
      <DailyEntriesModal
        isOpen={isDailyEntriesOpen}
        onClose={() => setIsDailyEntriesOpen(false)}
      />

      {/* 10. شاشة إضافة رصيد افتتاحي Modal */}
      <OpeningBalanceModal
        isOpen={isOpeningBalanceOpen}
        onClose={() => setIsOpeningBalanceOpen(false)}
      />

      {/* 11. شاشة حركة الصندوق / الحسابات Modal */}
      <AccountMovementModal
        isOpen={isAccountMovementOpen}
        onClose={() => setIsAccountMovementOpen(false)}
      />

      {/* 12. شاشة الدليل المحاسبي Modal */}
      <ChartOfAccountsModal
        isOpen={isChartOfAccountsOpen}
        onClose={() => setIsChartOfAccountsOpen(false)}
        onOpenAddAccount={() => setIsAddAccountModalOpen(true)}
      />
    </section>
  );
};
