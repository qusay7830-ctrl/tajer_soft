import React, { useEffect } from 'react';
import {
  AlertTriangle,
  X,
  BookOpen,
  Printer,
  WifiOff,
  RefreshCw,
  ZoomIn,
  ZoomOut,
  Smartphone,
  Maximize2,
  Monitor,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { Drawer } from './components/Drawer';
import { HomeMenuHub } from './components/HomeMenuHub';
import { CurrencyBar } from './components/CurrencyBar';
import { FooterNav } from './components/FooterNav';
import { WelcomeSplash } from './components/WelcomeSplash';
import { LoginScreen } from './components/auth/LoginScreen';

// Views
import { InvoicesView } from './components/views/InvoicesView';
import { VouchersView } from './components/views/VouchersView';
import { WarehouseView } from './components/views/WarehouseView';
import { AccountsView } from './components/views/AccountsView';
import { ReportsView } from './components/views/ReportsView';
import { CommercialSuiteView } from './components/views/CommercialSuiteView';
import { CashDrawersView } from './components/views/CashDrawersView';
import { ShiftProfitSummaryView } from './components/views/ShiftProfitSummaryView';
import { AuditLogView } from './components/views/AuditLogView';
import { SystemSettingsView } from './components/views/SystemSettingsView';
import { StoreIdentityStudio } from './components/settings/StoreIdentityStudio';
import { OperationsHubView } from './components/views/OperationsHubView';
import { TradeSystemView } from './components/views/TradeSystemView';
import { DesktopSidebar } from './components/DesktopSidebar';
import { DesktopCommandStrip } from './components/DesktopCommandStrip';

// Modals
import { NewSaleModal } from './components/modals/NewSaleModal';
import { NewPurchaseModal } from './components/modals/NewPurchaseModal';
import { NewVoucherModal } from './components/modals/NewVoucherModal';
import { StockTransferModal } from './components/modals/StockTransferModal';
import { NewProductModal } from './components/modals/NewProductModal';
import { NewJournalModal } from './components/modals/NewJournalModal';
import { InvoicePrintModal } from './components/modals/InvoicePrintModal';
import { VoucherPrintModal } from './components/modals/VoucherPrintModal';
import { ShareModal } from './components/modals/ShareModal';
import { CloudSyncModal } from './components/modals/CloudSyncModal';
import { DatabaseManagementModal } from './components/modals/DatabaseManagementModal';
import { AiAssistantModal } from './components/modals/AiAssistantModal';
import { GeneralSettingsModal } from './components/modals/GeneralSettingsModal';
import { BluetoothPrinterModal } from './components/modals/BluetoothPrinterModal';
import { GlobalSearchModal } from './components/modals/GlobalSearchModal';
import { BarcodeLabelModal } from './components/modals/BarcodeLabelModal';
import { CustomerStatementModal } from './components/modals/CustomerStatementModal';
import { QuickExchangeRateModal } from './components/modals/QuickExchangeRateModal';
import { AccountReconciliationModal } from './components/modals/AccountReconciliationModal';
import { PersonalAccountModal } from './components/modals/PersonalAccountModal';
import { AccountSwitcherModal } from './components/modals/AccountSwitcherModal';
import { TransactionJournalModal } from './components/modals/TransactionJournalModal';

import { SalesScreen } from './components/views/SalesScreen';
import { SalesListScreen } from './components/views/SalesListScreen';
import { RapidSalesReturnScreen } from './components/views/RapidSalesReturnScreen';
import { PurchasesListScreen } from './components/views/PurchasesListScreen';
import { PurchasesScreen } from './components/views/PurchasesScreen';
import { SupplierQuotesScreen } from './components/views/SupplierQuotesScreen';
import { SmartPurchaseReturnScreen } from './components/views/SmartPurchaseReturnScreen';
import { OpeningBalancesView } from './components/views/OpeningBalancesView';
import { CostCentersView } from './components/views/CostCentersView';
import { ReturnsHubView } from './components/views/ReturnsHubView';

const MainContent: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    salesSubView,
    setSalesSubView,
    purchaseSubView,
    setPurchaseSubView,
    invoices,
    negativeStockWarning,
    setNegativeStockWarning,
    isReadingMode,
    setIsReadingMode,
    storeSettings,
    firebaseUser,
    subscription,
    subscriptionCheckMessage,
    setSettingsInitialSection,
    isOnline,
    pendingCloudSync,
    cloudSyncStatus,
    isSyncing,
    refreshCloudWorkspaceNow,
  } = useApp();

  useEffect(() => {
    if (!isReadingMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsReadingMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isReadingMode, setIsReadingMode]);

  const salesCount = invoices.filter((i) => i.type === 'sale').length;
  const purchasesCount = invoices.filter((i) => i.type === 'purchase').length;

  return (
    <main
      className={`mx-auto px-4 sm:px-6 transition-colors ${
        isReadingMode
          ? 'max-w-4xl py-5 pb-12 reading-mode-paper print:max-w-none print:p-0'
          : 'w-full max-w-[1600px] py-5 pb-24 lg:pb-8'
      }`}
    >
      {!isReadingMode && (!isOnline || cloudSyncStatus === 'offline' || pendingCloudSync) && (
        <div
          role="status"
          className="mb-4 px-3.5 py-2 rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/70 dark:bg-amber-950/30 text-amber-900 dark:text-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs font-bold print:hidden"
        >
          <div className="flex items-center gap-2 min-w-0">
            {!isOnline || cloudSyncStatus === 'offline' ? (
              <WifiOff className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : (
              <RefreshCw className={`w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 ${isSyncing ? 'animate-spin' : ''}`} />
            )}
            <span className="truncate">
              {!isOnline || cloudSyncStatus === 'offline'
                ? 'يعمل بدون إنترنت — سيتم الرفع عند توفر الشبكة'
                : 'توجد تغييرات محفوظة محلياً بانتظار الرفع السحابي'}
            </span>
          </div>
          {isOnline && firebaseUser && pendingCloudSync && (
            <button
              type="button"
              onClick={() => refreshCloudWorkspaceNow()}
              disabled={isSyncing}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              رفع الآن
            </button>
          )}
        </div>
      )}

      {isReadingMode && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-2xl shadow-md print:hidden sticky top-3 z-40">
          <div className="flex items-center gap-2 text-xs font-bold">
            <BookOpen className="w-4 h-4 text-amber-400 shrink-0" />
            <span>وضع القراءة والطباعة الضريبية الرسمية — تم إخفاء القوائم والأزرار غير الضرورية</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة مباشرة / PDF</span>
            </button>
            <button
              type="button"
              onClick={() => setIsReadingMode(false)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-xs font-bold cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>خروج من وضع القراءة (Esc)</span>
            </button>
          </div>
        </div>
      )}

      {!isReadingMode && negativeStockWarning && (
        <div
          role="alert"
          className="mb-5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 shadow-xs print:hidden"
        >
          <div className="flex items-center gap-2.5 text-rose-800 dark:text-rose-200 text-xs font-bold">
            <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{negativeStockWarning}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('reports')}
              className="px-3 py-1.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-lg transition-colors cursor-pointer"
            >
              مراجعة التقارير وحركة الأصناف
            </button>
            <button
              type="button"
              onClick={() => setNegativeStockWarning(null)}
              aria-label="إغلاق التنبيه"
              className="p-1 text-rose-500 hover:text-rose-700 rounded-lg hover:bg-rose-100 dark:hover:bg-rose-900/40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {!isReadingMode && storeSettings.maintenanceMode && (
        <div
          role="status"
          className="mb-4 p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-amber-900 dark:text-amber-200 print:hidden"
        >
          <span>وضع الصيانة الميداني مفعّل حالياً (الأداة #80) — يُنصح بإتمام المراجعة قبل العمليات الحساسة.</span>
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className="px-3 py-1 rounded-lg bg-amber-600 text-white text-[11px] font-bold cursor-pointer"
          >
            إدارة وضع الصيانة
          </button>
        </div>
      )}

      {!isReadingMode &&
        firebaseUser &&
        (subscription.status === 'expired' || subscription.status === 'pending') && (
          <div
            role="status"
            className="mb-4 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-rose-900 dark:text-rose-200 print:hidden"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>
                {subscriptionCheckMessage ||
                  (subscription.status === 'expired'
                    ? `انتهت صلاحية اشتراكك (${subscription.expiresAt}) — المزامنة السحابية متوقفة مؤقتاً مع استمرار الحفظ المحلي.`
                    : 'حساب الاشتراك بانتظار التفعيل — يمكنك تفعيل الباقة الآن.')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setSettingsInitialSection('account_login');
                setActiveTab('settings');
              }}
              className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              تجديد وتفعيل الاشتراك
            </button>
          </div>
        )}

      {activeTab === 'home' && <HomeMenuHub />}

      {!isReadingMode &&
        activeTab !== 'home' &&
        activeTab !== 'settings' &&
        activeTab !== 'store_identity' && <CurrencyBar />}

      {activeTab === 'sales' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {!isReadingMode && (
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs print:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSalesSubView('new')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  salesSubView === 'new'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                شاشة فاتورة المبيعات
              </button>
              <button
                type="button"
                onClick={() => setSalesSubView('return')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  salesSubView === 'return'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                مرتجع المبيعات السريع
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('returns')}
                className="px-3 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 flex items-center gap-1"
              >
                قسم المرتجعات
              </button>
              <button
                type="button"
                onClick={() => setSalesSubView('list')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                  salesSubView === 'list'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                سجلات المبيعات ({salesCount})
              </button>
            </div>
            <div className="flex items-center gap-1.5 px-1 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setPurchaseSubView('return');
                  setActiveTab('purchases');
                }}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer whitespace-nowrap shrink-0"
              >
                مرتجع المشتريات
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('purchases')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 cursor-pointer whitespace-nowrap shrink-0"
              >
                المشتريات
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('invoices')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                كل الفواتير
              </button>
            </div>
          </div>
          )}

          {salesSubView === 'new' ? (
            <SalesScreen onOpenSalesList={() => setSalesSubView('list')} />
          ) : salesSubView === 'return' ? (
            <RapidSalesReturnScreen onSuccess={() => setSalesSubView('list')} />
          ) : (
            <SalesListScreen onOpenNewSale={() => setSalesSubView('new')} />
          )}
        </div>
      )}

      {activeTab === 'purchases' && (
        <div className="space-y-4 animate-in fade-in duration-200">
          {!isReadingMode && (
            <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-800 p-2 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xs print:hidden">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPurchaseSubView('list')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                  purchaseSubView === 'list'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                سجلات المشتريات ({purchasesCount})
              </button>
              <button
                type="button"
                onClick={() => setPurchaseSubView('new')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  purchaseSubView === 'new'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                شاشة فاتورة المشتريات
              </button>
              <button
                type="button"
                onClick={() => setPurchaseSubView('quotes')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  purchaseSubView === 'quotes'
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                عروض أسعار الموردين
              </button>
              <button
                type="button"
                onClick={() => setPurchaseSubView('return')}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  purchaseSubView === 'return'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                مرتجع المشتريات الذكي
              </button>
            </div>
            <div className="flex items-center gap-1.5 px-1 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  setSalesSubView('return');
                  setActiveTab('sales');
                }}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 cursor-pointer whitespace-nowrap shrink-0"
              >
                مرتجع المبيعات
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('sales')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 cursor-pointer whitespace-nowrap shrink-0"
              >
                المبيعات
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('invoices')}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 hover:bg-slate-200 dark:hover:bg-slate-700 cursor-pointer whitespace-nowrap shrink-0"
              >
                كل الفواتير
              </button>
            </div>
          </div>
          )}

          {purchaseSubView === 'list' ? (
            <PurchasesListScreen onOpenNewPurchase={() => setPurchaseSubView('new')} />
          ) : purchaseSubView === 'quotes' ? (
            <SupplierQuotesScreen />
          ) : purchaseSubView === 'return' ? (
            <SmartPurchaseReturnScreen onSuccess={() => setPurchaseSubView('list')} />
          ) : (
            <PurchasesScreen
              onSuccess={() => setPurchaseSubView('list')}
              onClose={() => setPurchaseSubView('list')}
            />
          )}
        </div>
      )}

      {activeTab === 'returns' && (
        <div className="animate-in fade-in duration-200">
          <ReturnsHubView onNavigateToSales={() => setActiveTab('sales')} />
        </div>
      )}

      {activeTab === 'invoices' && (
        <div className="animate-in fade-in duration-200">
          <InvoicesView />
        </div>
      )}

      {activeTab === 'vouchers' && (
        <div className="animate-in fade-in duration-200">
          <VouchersView />
        </div>
      )}

      {activeTab === 'warehouse' && (
        <div className="animate-in fade-in duration-200">
          <WarehouseView />
        </div>
      )}

      {activeTab === 'accounts' && (
        <div className="animate-in fade-in duration-200">
          <AccountsView />
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="animate-in fade-in duration-200">
          <ReportsView />
        </div>
      )}

      {activeTab === 'commercial' && (
        <div className="animate-in fade-in duration-200">
          <CommercialSuiteView />
        </div>
      )}

      {activeTab === 'cash_closure' && (
        <div className="animate-in fade-in duration-200">
          <CashDrawersView />
        </div>
      )}

      {activeTab === 'profit_summary' && (
        <div className="animate-in fade-in duration-200">
          <ShiftProfitSummaryView />
        </div>
      )}

      {activeTab === 'audit_log' && (
        <div className="animate-in fade-in duration-200">
          <AuditLogView />
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="animate-in fade-in duration-200">
          <SystemSettingsView />
        </div>
      )}

      {activeTab === 'store_identity' && (
        <div className="animate-in fade-in duration-200">
          <StoreIdentityStudio standalone />
        </div>
      )}

      {activeTab === 'operations_hub' && (
        <div className="animate-in fade-in duration-200">
          <OperationsHubView />
        </div>
      )}

      {activeTab === 'trade_hub' && (
        <div className="animate-in fade-in duration-200">
          <TradeSystemView />
        </div>
      )}

      {activeTab === 'opening_balances' && (
        <div className="animate-in fade-in duration-200">
          <OpeningBalancesView />
        </div>
      )}

      {activeTab === 'cost_centers' && (
        <div className="animate-in fade-in duration-200">
          <CostCentersView />
        </div>
      )}
    </main>
  );
};

const ModalsHost: React.FC = () => {
  const {
    modalState,
    closeModal,
    isDbModalOpen,
    setIsDbModalOpen,
    isAiAssistantOpen,
    setIsAiAssistantOpen,
  } = useApp();
  return (
    <>
      <NewSaleModal />
      <NewPurchaseModal />
      <NewVoucherModal />
      <StockTransferModal />
      <NewProductModal />
      <NewJournalModal />
      <InvoicePrintModal />
      <VoucherPrintModal
        voucher={modalState.voucherPreview}
        onClose={() => closeModal('voucherPreview')}
      />
      <ShareModal />
      <CloudSyncModal />
      <DatabaseManagementModal
        isOpen={isDbModalOpen}
        onClose={() => setIsDbModalOpen(false)}
      />
      <AiAssistantModal
        isOpen={isAiAssistantOpen}
        onClose={() => setIsAiAssistantOpen(false)}
      />
      <GeneralSettingsModal
        isOpen={modalState.generalSettings}
        onClose={() => closeModal('generalSettings')}
      />
      <BluetoothPrinterModal />
      <GlobalSearchModal />
      <BarcodeLabelModal />
      <CustomerStatementModal />
      <QuickExchangeRateModal />
      <AccountReconciliationModal />
      <PersonalAccountModal />
      <AccountSwitcherModal />
      <TransactionJournalModal />
    </>
  );
};

const AppShell: React.FC = () => {
  const {
    isReadingMode,
    isDesktopViewportMode,
    setViewportMode,
    desktopZoom,
    setDesktopZoom,
    fitDesktopViewport,
    desktopScrollTick,
    activeTab,
    storeSettings,
    currentRolePermissions,
    isAppLocked,
    lockApp,
    openModal,
    setActiveTab,
  } = useApp();
  const [windowBlurred, setWindowBlurred] = React.useState(false);
  const desktopScrollContainerRef = React.useRef<HTMLDivElement | null>(null);

  // Anchor RTL horizontal scrolling to the far right edge when activating Widescreen or Fit-to-Screen
  useEffect(() => {
    if (!isDesktopViewportMode || isReadingMode) return;
    const rafId = window.requestAnimationFrame(() => {
      const el = desktopScrollContainerRef.current;
      if (!el) return;
      el.scrollLeft = 0;
      if (el.scrollLeft > 0 && el.scrollWidth > el.clientWidth) {
        // Legacy WebKit fallback where RTL rightmost position is max scrollLeft
        el.scrollLeft = el.scrollWidth - el.clientWidth;
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [isDesktopViewportMode, isReadingMode, desktopScrollTick, activeTab]);

  // Computer ERP Global Function-Key Shortcuts (F2 - F9)
  useEffect(() => {
    if (isAppLocked || isReadingMode) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        openModal('newSale');
      } else if (e.key === 'F3') {
        e.preventDefault();
        openModal('newPurchase');
      } else if (e.key === 'F4') {
        e.preventDefault();
        openModal('newVoucher', { type: 'receipt' });
      } else if (e.key === 'F5') {
        e.preventDefault();
        openModal('newVoucher', { type: 'payment' });
      } else if (e.key === 'F6') {
        e.preventDefault();
        openModal('newProduct');
      } else if (e.key === 'F7') {
        e.preventDefault();
        openModal('stockTransfer');
      } else if (e.key === 'F8') {
        e.preventDefault();
        openModal('quickExchangeRate');
      } else if (e.key === 'F9') {
        e.preventDefault();
        setActiveTab('cash_closure');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAppLocked, isReadingMode, openModal, setActiveTab]);

  useEffect(() => {
    if (!storeSettings.workingHoursLockEnabled || currentRolePermissions.isAdmin || isAppLocked) return;
    const checkHours = () => {
      const start = storeSettings.workingHoursStart || '07:00';
      const end = storeSettings.workingHoursEnd || '23:00';
      const now = new Date();
      const cur = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const outside = start <= end ? (cur < start || cur > end) : (cur < start && cur > end);
      if (outside) lockApp();
    };
    checkHours();
    const timer = setInterval(checkHours, 30000);
    return () => clearInterval(timer);
  }, [
    storeSettings.workingHoursLockEnabled,
    storeSettings.workingHoursStart,
    storeSettings.workingHoursEnd,
    currentRolePermissions.isAdmin,
    isAppLocked,
    lockApp,
  ]);

  useEffect(() => {
    if (!storeSettings.preventScreenshotsMode) {
      setWindowBlurred(false);
      return;
    }
    const onBlur = () => setWindowBlurred(true);
    const onFocus = () => setWindowBlurred(false);
    window.addEventListener('blur', onBlur);
    window.addEventListener('focus', onFocus);
    return () => {
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('focus', onFocus);
    };
  }, [storeSettings.preventScreenshotsMode]);

  return (
    <div
      className={`min-h-screen transition-all ${
        storeSettings.preventScreenshotsMode ? 'select-none' : ''
      } ${
        windowBlurred && storeSettings.preventScreenshotsMode ? 'blur-md' : ''
      } ${
        isReadingMode
          ? 'bg-white text-slate-950'
          : 'bg-slate-100/70 dark:bg-slate-950 text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Widescreen Desktop Mode Sticky Control Strip (Zoom & Quick Switch Back to Mobile) */}
      {isDesktopViewportMode && !isReadingMode && (
        <div
          dir="rtl"
          className="hidden lg:flex sticky top-0 z-50 bg-slate-900 text-slate-100 border-b border-slate-700 px-3 py-1.5 flex-wrap items-center justify-between gap-2 text-xs print:hidden"
        >
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-emerald-300 whitespace-nowrap">
              <Monitor className="w-3.5 h-3.5 shrink-0" />
              <span>وضع الشاشة العريضة (كمبيوتر 1320px)</span>
            </span>
            <span className="hidden sm:inline text-[11px] text-slate-400">
              اسحب أفقياً أو كبّر بالإصبعين لتصفح الأعمدة الكاملة
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <div className="inline-flex items-center rounded-lg border border-slate-700 bg-slate-800 overflow-hidden">
              <button
                type="button"
                onClick={() =>
                  setDesktopZoom(desktopZoom - (desktopZoom <= 0.5 ? 0.05 : 0.1))
                }
                disabled={desktopZoom <= 0.25}
                title="تصغير العرض"
                aria-label="تصغير العرض"
                className="min-h-[32px] px-2 flex items-center justify-center hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDesktopZoom(1)}
                title="إعادة الحجم إلى 100%"
                className="min-h-[32px] px-2 font-mono text-[11px] font-bold tabular-nums hover:bg-slate-700 border-x border-slate-700 cursor-pointer"
              >
                {Math.round(desktopZoom * 100)}%
              </button>
              <button
                type="button"
                onClick={() =>
                  setDesktopZoom(desktopZoom + (desktopZoom < 0.5 ? 0.05 : 0.1))
                }
                disabled={desktopZoom >= 1.45}
                title="تكبير العرض"
                aria-label="تكبير العرض"
                className="min-h-[32px] px-2 flex items-center justify-center hover:bg-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={fitDesktopViewport}
              title="ملاءمة الشاشة العريضة تلقائياً مع عرض جهازك"
              className="min-h-[32px] px-2.5 rounded-lg border border-slate-700 bg-slate-800 hover:bg-slate-700 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Maximize2 className="w-3 h-3 text-amber-300 shrink-0" />
              <span>ملاءمة</span>
            </button>

            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className="min-h-[32px] px-2.5 rounded-lg bg-[#0E5A44] hover:bg-emerald-700 text-white text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>عرض جوال</span>
            </button>
          </div>
        </div>
      )}

      <div
        ref={desktopScrollContainerRef}
        dir="rtl"
        className={
          isDesktopViewportMode && !isReadingMode
            ? 'w-full overflow-x-auto overflow-y-auto touch-pan-x touch-pan-y'
            : ''
        }
        style={isDesktopViewportMode && !isReadingMode ? { WebkitOverflowScrolling: 'touch' } : undefined}
      >
        <div
          className={`print-app-shell ${
            isDesktopViewportMode && !isReadingMode ? 'min-w-[1320px] w-full' : ''
          }`}
          style={isDesktopViewportMode && !isReadingMode ? { zoom: desktopZoom } : undefined}
        >
          {!isReadingMode && <Header />}
          {!isReadingMode && <Drawer />}
          <div className="flex min-h-[calc(100vh-3.5rem)]">
            {!isReadingMode && <DesktopSidebar />}
            <div className="flex-1 min-w-0 flex flex-col">
              {!isReadingMode && <DesktopCommandStrip />}
              <MainContent />
            </div>
          </div>
          {!isReadingMode && <FooterNav />}
        </div>
      </div>

      {/* Modals */}
      <ModalsHost />

      {/* Fast Branded Welcome Splash (Direct Local Entry) */}
      <WelcomeSplash />

      {/* Motakamel ERP Login Screen & External Security Keypad */}
      <LoginScreen />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
