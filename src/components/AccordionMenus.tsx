import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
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
  const customOrder =
    storeSettings.homeSectionOrder && storeSettings.homeSectionOrder.length > 0
      ? storeSettings.homeSectionOrder
      : defaultOrder;

  const getSectionOrder = (id: string) => {
    const idx = customOrder.indexOf(id);
    return idx >= 0 ? idx : defaultOrder.indexOf(id) + 10;
  };

  // Accordion state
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

  return (
    <section aria-label="أقسام العمليات والأصناف المنسدلة" className="space-y-3">
      <div className="flex flex-col gap-2.5">
        {/* 1. قسم «عمليات المخزن» (مطابق تماماً لصورة التطبيق المعتمدة) */}
        {!hiddenHomeSections.includes('warehouse') && (
          <div
            style={{ order: getSectionOrder('warehouse') }}
            className="rounded-xl border border-teal-700/30 dark:border-teal-900/60 shadow-xs overflow-hidden bg-white dark:bg-slate-900 transition-all"
          >
            {/* الشريط العلوي بلون أزرق مخضر #16809c */}
            <button
              type="button"
              onClick={() => toggleSection('warehouse')}
              className="w-full bg-[#16809c] hover:bg-[#13748d] dark:bg-[#13768f] text-white flex items-center justify-between px-4 py-3 sm:py-3.5 cursor-pointer font-bold text-base sm:text-lg select-none transition-colors"
            >
              <span>عمليات المخزن</span>
              {openSections.warehouse ? (
                <ChevronUp className="w-5 h-5 text-white shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white shrink-0" />
              )}
            </button>

            {/* القائمة المنسدلة النظيفة المكونة من 6 عناصر بالترتيب المطلوب */}
            {openSections.warehouse && (
              <div className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in duration-150">
                {/* 1. توريد مخزني */}
                <div
                  onClick={() => openModal('newPurchase')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>توريد مخزني</span>
                </div>

                {/* 2. صرف مخزني */}
                <div
                  onClick={() => openModal('newSale')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>صرف مخزني</span>
                </div>

                {/* 3. تحويل مخزني */}
                <div
                  onClick={() => openModal('stockTransfer')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>تحويل مخزني</span>
                </div>

                {/* 4. تسوية مخزنية */}
                <div
                  onClick={() => setIsAdjustmentModalOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>تسوية مخزنية</span>
                </div>

                {/* 5. إضافة مخزن */}
                <div
                  onClick={() => setIsAddWarehouseOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>إضافة مخزن</span>
                </div>

                {/* 6. جرد مخزني */}
                <div
                  onClick={() => setIsAuditModalOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>جرد مخزني</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. قسم «قيود وحسابات» */}
        {!hiddenHomeSections.includes('accounting') && (
          <div
            style={{ order: getSectionOrder('accounting') }}
            className="rounded-xl border border-teal-700/30 dark:border-teal-900/60 shadow-xs overflow-hidden bg-white dark:bg-slate-900 transition-all"
          >
            {/* الشريط العلوي بلون أزرق مخضر #16809c */}
            <button
              type="button"
              onClick={() => toggleSection('accounting')}
              className="w-full bg-[#16809c] hover:bg-[#13748d] dark:bg-[#13768f] text-white flex items-center justify-between px-4 py-3 sm:py-3.5 cursor-pointer font-bold text-base sm:text-lg select-none transition-colors"
            >
              <span>قيود وحسابات</span>
              {openSections.accounting ? (
                <ChevronUp className="w-5 h-5 text-white shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white shrink-0" />
              )}
            </button>

            {openSections.accounting && (
              <div className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in duration-150">
                <div
                  onClick={() => setIsDailyEntriesOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>قيد يومي</span>
                </div>
                <div
                  onClick={() => setIsOpeningBalanceOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>قيد افتتاحي</span>
                </div>
                <div
                  onClick={() => setIsAddAccountModalOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>إضافة حساب</span>
                </div>
                <div
                  onClick={() => setIsAccountMovementOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>حركة الصندوق</span>
                </div>
                <div
                  onClick={() => setIsChartOfAccountsOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>الدليل المحاسبي</span>
                </div>
                <div
                  onClick={() => setIsYearEndModalOpen(true)}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>إقفال سنوي</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. قسم «أصناف» (مطابق تماماً لصورة التطبيق المعتمدة) */}
        {!hiddenHomeSections.includes('products') && (
          <div
            style={{ order: getSectionOrder('products') }}
            className="rounded-xl border border-teal-700/30 dark:border-teal-900/60 shadow-xs overflow-hidden bg-white dark:bg-slate-900 transition-all"
          >
            {/* الشريط العلوي بلون أزرق مخضر #16809c */}
            <button
              type="button"
              onClick={() => toggleSection('products')}
              className="w-full bg-[#16809c] hover:bg-[#13748d] dark:bg-[#13768f] text-white flex items-center justify-between px-4 py-3 sm:py-3.5 cursor-pointer font-bold text-base sm:text-lg select-none transition-colors"
            >
              <span>أصناف</span>
              {openSections.products ? (
                <ChevronUp className="w-5 h-5 text-white shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white shrink-0" />
              )}
            </button>

            {/* القائمة المنسدلة النظيفة المكونة من 5 عناصر بالترتيب المطلوب */}
            {openSections.products && (
              <div className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in duration-150">
                {/* 1. الأصناف */}
                <div
                  onClick={() => {
                    setWarehouseInitialSubTab('inventory');
                    setActiveTab('warehouse');
                  }}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>الأصناف</span>
                </div>

                {/* 2. أسعار البيع */}
                <div
                  onClick={() => {
                    setWarehouseInitialSubTab('price_lists');
                    setActiveTab('warehouse');
                  }}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>أسعار البيع</span>
                </div>

                {/* 3. وحدات الصنف */}
                <div
                  onClick={() => openModal('newProduct')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>وحدات الصنف</span>
                </div>

                {/* 4. فاتورة عرض سعر */}
                <div
                  onClick={() => openCommercialSection('quotes')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>فاتورة عرض سعر</span>
                </div>

                {/* 5. طلب شراء */}
                <div
                  onClick={() => {
                    setPurchaseSubView('quotes');
                    setActiveTab('purchases');
                  }}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>طلب شراء</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 4. قسم «العملات» */}
        {!hiddenHomeSections.includes('currencies') && (
          <div
            style={{ order: getSectionOrder('currencies') }}
            className="rounded-xl border border-teal-700/30 dark:border-teal-900/60 shadow-xs overflow-hidden bg-white dark:bg-slate-900 transition-all"
          >
            {/* الشريط العلوي بلون أزرق مخضر #16809c */}
            <button
              type="button"
              onClick={() => toggleSection('currencies')}
              className="w-full bg-[#16809c] hover:bg-[#13748d] dark:bg-[#13768f] text-white flex items-center justify-between px-4 py-3 sm:py-3.5 cursor-pointer font-bold text-base sm:text-lg select-none transition-colors"
            >
              <span>العملات</span>
              {openSections.currencies ? (
                <ChevronUp className="w-5 h-5 text-white shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white shrink-0" />
              )}
            </button>

            {openSections.currencies && (
              <div className="p-4 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800 space-y-3 animate-in fade-in duration-150">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                    أسعار الصرف مقابل الريال اليمني (YER):
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openModal('quickExchangeRate')}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#16809c] text-white hover:bg-teal-700 cursor-pointer transition-colors"
                    >
                      تحديث أسعار الصرف السريع
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAddCurrencyForm((v) => !v)}
                      className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      + عملة جديدة
                    </button>
                  </div>
                </div>

                {showAddCurrencyForm && (
                  <div className="p-3 rounded-xl border border-teal-200 dark:border-teal-800 bg-teal-50/40 dark:bg-teal-950/20 grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                    <input
                      type="text"
                      value={newCurrCode}
                      onChange={(e) => setNewCurrCode(e.target.value.toUpperCase())}
                      placeholder="رمز العملة (مثال: AED)"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
                    <input
                      type="text"
                      value={newCurrName}
                      onChange={(e) => setNewCurrName(e.target.value)}
                      placeholder="اسم العملة"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                    <input
                      type="number"
                      step="0.01"
                      value={newCurrRate}
                      onChange={(e) => setNewCurrRate(e.target.value)}
                      placeholder="السعر مقابل ر.ي"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    />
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
                          setNewCurrRate('1');
                          setShowAddCurrencyForm(false);
                        }
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#16809c] text-white font-bold cursor-pointer"
                    >
                      حفظ العملة
                    </button>
                  </div>
                )}

                {currFeedback && (
                  <div className="p-2 text-xs font-bold text-teal-800 dark:text-teal-200 bg-teal-50 dark:bg-teal-950/50 rounded-lg">
                    {currFeedback}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {currencies.map((curr) => (
                    <div
                      key={curr.code}
                      className={`p-2.5 rounded-xl border ${
                        selectedCurrency === curr.code
                          ? 'border-teal-500 bg-teal-50/50 dark:bg-teal-950/30'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {curr.name}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">
                          {curr.code}
                        </span>
                      </div>
                      <div className="text-[11px] font-mono font-bold text-teal-700 dark:text-teal-300">
                        {curr.isBase
                          ? 'العملة الأساسية (1.00)'
                          : `${curr.rateAgainstBase.toLocaleString('en-US')} ر.ي`}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* 5. قسم «التقارير» */}
        {!hiddenHomeSections.includes('reports') && (
          <div
            style={{ order: getSectionOrder('reports') }}
            className="rounded-xl border border-teal-700/30 dark:border-teal-900/60 shadow-xs overflow-hidden bg-white dark:bg-slate-900 transition-all"
          >
            {/* الشريط العلوي بلون أزرق مخضر #16809c */}
            <button
              type="button"
              onClick={() => toggleSection('reports')}
              className="w-full bg-[#16809c] hover:bg-[#13748d] dark:bg-[#13768f] text-white flex items-center justify-between px-4 py-3 sm:py-3.5 cursor-pointer font-bold text-base sm:text-lg select-none transition-colors"
            >
              <span>التقارير</span>
              {openSections.reports ? (
                <ChevronUp className="w-5 h-5 text-white shrink-0" />
              ) : (
                <ChevronDown className="w-5 h-5 text-white shrink-0" />
              )}
            </button>

            {openSections.reports && (
              <div className="bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 animate-in fade-in duration-150">
                <div
                  onClick={() => setActiveTab('reports')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>ميزان المراجعة</span>
                </div>
                <div
                  onClick={() => setActiveTab('reports')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>حركة الأصناف</span>
                </div>
                <div
                  onClick={() => setActiveTab('profit_summary')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>قائمة الدخل وصافي الربح</span>
                </div>
                <div
                  onClick={() => setActiveTab('accounts')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>أرصدة الحسابات</span>
                </div>
                <div
                  onClick={() => setActiveTab('reports')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>أرباح الأصناف</span>
                </div>
                <div
                  onClick={() => setActiveTab('reports')}
                  className="w-full px-5 py-3.5 sm:py-4 flex items-center justify-between text-right text-slate-800 dark:text-slate-100 font-bold text-[15px] sm:text-base hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100/80 cursor-pointer transition-colors"
                >
                  <span>كافة التقارير الإدارية (14)</span>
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
