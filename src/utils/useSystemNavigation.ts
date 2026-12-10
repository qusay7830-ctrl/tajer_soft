import { useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { SystemNavigationTarget } from './tajerGuideAndSupport';

export type InternalSettingsSection =
  | 'account_login'
  | 'admin_center'
  | 'network_subscriptions'
  | 'identity'
  | 'invoices'
  | 'printing'
  | 'inventory'
  | 'accounting'
  | 'security'
  | 'notifications'
  | 'maintenance'
  | 'support'
  | 'guide';

interface UseSystemNavigationOptions {
  /** Called before navigating away from a modal or overlay (e.g. GeneralSettingsModal onClose) */
  onBeforeNavigate?: () => void;
  /** Optional handler to stay inside current settings UI when target is another settings section */
  onSwitchInternalSection?: (section: InternalSettingsSection) => void;
}

export function useSystemNavigation(options: UseSystemNavigationOptions = {}) {
  const {
    setActiveTab,
    setSalesSubView,
    setPurchaseSubView,
    openCommercialSection,
    setWarehouseInitialSubTab,
    setSettingsInitialSection,
    setOperationsInitialTool,
    setTradeInitialTool,
    openModal,
    accounts,
  } = useApp();

  const { onBeforeNavigate, onSwitchInternalSection } = options;

  const navigate = useCallback(
    (target: SystemNavigationTarget) => {
      const goInternal = (sec: InternalSettingsSection) => {
        if (onSwitchInternalSection) {
          onSwitchInternalSection(sec);
          return;
        }
        onBeforeNavigate?.();
        setSettingsInitialSection(sec);
        setActiveTab('settings');
      };

      switch (target) {
        case 'open_support':
          goInternal('support');
          return;
        case 'open_guide':
          goInternal('guide');
          return;
        case 'settings_account':
          goInternal('account_login');
          return;
        case 'settings_admin':
          goInternal('admin_center');
          return;
        case 'settings_network':
          goInternal('network_subscriptions');
          return;
        case 'settings_security':
          goInternal('security');
          return;
        case 'settings_printing':
          goInternal('printing');
          return;
        case 'settings_maintenance':
          goInternal('maintenance');
          return;
        case 'store_identity':
          if (onSwitchInternalSection && !onBeforeNavigate) {
            onSwitchInternalSection('identity');
            return;
          }
          onBeforeNavigate?.();
          setActiveTab('store_identity');
          return;
        case 'home':
          onBeforeNavigate?.();
          setActiveTab('home');
          return;
        case 'sales_new':
          onBeforeNavigate?.();
          setSalesSubView('new');
          setActiveTab('sales');
          return;
        case 'sales_list':
          onBeforeNavigate?.();
          setSalesSubView('list');
          setActiveTab('sales');
          return;
        case 'sales_return':
          onBeforeNavigate?.();
          setSalesSubView('return');
          setActiveTab('sales');
          return;
        case 'purchases_new':
          onBeforeNavigate?.();
          setPurchaseSubView('new');
          setActiveTab('purchases');
          return;
        case 'purchases_list':
          onBeforeNavigate?.();
          setPurchaseSubView('list');
          setActiveTab('purchases');
          return;
        case 'purchases_quotes':
          onBeforeNavigate?.();
          setPurchaseSubView('quotes');
          setActiveTab('purchases');
          return;
        case 'purchases_return':
          onBeforeNavigate?.();
          setPurchaseSubView('return');
          setActiveTab('purchases');
          return;
        case 'warehouse':
          onBeforeNavigate?.();
          setWarehouseInitialSubTab('inventory');
          setActiveTab('warehouse');
          return;
        case 'warehouse_alerts':
          onBeforeNavigate?.();
          setWarehouseInitialSubTab('alerts');
          setActiveTab('warehouse');
          return;
        case 'warehouse_transfers':
          onBeforeNavigate?.();
          setWarehouseInitialSubTab('transfers');
          setActiveTab('warehouse');
          return;
        case 'new_product':
          onBeforeNavigate?.();
          setWarehouseInitialSubTab('inventory');
          setActiveTab('warehouse');
          openModal('newProduct');
          return;
        case 'stock_transfer':
          onBeforeNavigate?.();
          setActiveTab('warehouse');
          openModal('stockTransfer');
          return;
        case 'accounts':
          onBeforeNavigate?.();
          setActiveTab('accounts');
          return;
        case 'customer_statement': {
          onBeforeNavigate?.();
          setActiveTab('accounts');
          const defaultParty =
            accounts.find((a) => a.type === 'customer') || accounts[0] || null;
          if (defaultParty) {
            openModal('customerStatement', defaultParty);
          }
          return;
        }
        case 'vouchers':
          onBeforeNavigate?.();
          setActiveTab('vouchers');
          return;
        case 'new_receipt':
          onBeforeNavigate?.();
          setActiveTab('vouchers');
          openModal('newVoucher', { type: 'receipt' });
          return;
        case 'new_payment':
          onBeforeNavigate?.();
          setActiveTab('vouchers');
          openModal('newVoucher', { type: 'payment' });
          return;
        case 'cash_closure':
          onBeforeNavigate?.();
          setActiveTab('cash_closure');
          return;
        case 'currencies':
          onBeforeNavigate?.();
          openModal('quickExchangeRate');
          return;
        case 'invoices':
          onBeforeNavigate?.();
          setActiveTab('invoices');
          return;
        case 'reports':
          onBeforeNavigate?.();
          setActiveTab('reports');
          return;
        case 'profit_summary':
          onBeforeNavigate?.();
          setActiveTab('profit_summary');
          return;
        case 'commercial_pos':
          onBeforeNavigate?.();
          openCommercialSection('pos');
          return;
        case 'commercial_reservations':
          onBeforeNavigate?.();
          openCommercialSection('quotes');
          return;
        case 'commercial_installments':
          onBeforeNavigate?.();
          openCommercialSection('installments');
          return;
        case 'audit_log':
          onBeforeNavigate?.();
          setActiveTab('audit_log');
          return;
        case 'operations_hub':
          onBeforeNavigate?.();
          setOperationsInitialTool(null);
          setActiveTab('operations_hub');
          return;
        case 'operations_expenses':
          onBeforeNavigate?.();
          setOperationsInitialTool('expenses');
          setActiveTab('operations_hub');
          return;
        case 'operations_payroll':
          onBeforeNavigate?.();
          setOperationsInitialTool('payroll');
          setActiveTab('operations_hub');
          return;
        case 'operations_bundles':
          onBeforeNavigate?.();
          setOperationsInitialTool('bundles');
          setActiveTab('operations_hub');
          return;
        case 'operations_catalog':
          onBeforeNavigate?.();
          setOperationsInitialTool('price_catalog');
          setActiveTab('operations_hub');
          return;
        case 'operations_fx':
          onBeforeNavigate?.();
          setOperationsInitialTool('fx_exchange');
          setActiveTab('operations_hub');
          return;
        case 'operations_margins':
          onBeforeNavigate?.();
          setOperationsInitialTool('margin_pricing');
          setActiveTab('operations_hub');
          return;
        case 'operations_aging':
          onBeforeNavigate?.();
          setOperationsInitialTool('debt_aging');
          setActiveTab('operations_hub');
          return;
        case 'operations_assets':
          onBeforeNavigate?.();
          setOperationsInitialTool('fixed_assets');
          setActiveTab('operations_hub');
          return;
        case 'operations_service':
          onBeforeNavigate?.();
          setOperationsInitialTool('service_tickets');
          setActiveTab('operations_hub');
          return;
        case 'operations_tasks':
          onBeforeNavigate?.();
          setOperationsInitialTool('tasks_scheduler');
          setActiveTab('operations_hub');
          return;
        case 'trade_hub':
          onBeforeNavigate?.();
          setTradeInitialTool(null);
          setActiveTab('trade_hub');
          return;
        case 'trade_promotions':
          onBeforeNavigate?.();
          setTradeInitialTool('promotions');
          setActiveTab('trade_hub');
          return;
        case 'trade_wholesale':
          onBeforeNavigate?.();
          setTradeInitialTool('wholesale_orders');
          setActiveTab('trade_hub');
          return;
        case 'trade_giftcards':
          onBeforeNavigate?.();
          setTradeInitialTool('gift_cards');
          setActiveTab('trade_hub');
          return;
        case 'trade_recurring':
          onBeforeNavigate?.();
          setTradeInitialTool('recurring_invoices');
          setActiveTab('trade_hub');
          return;
        case 'trade_suppliers':
          onBeforeNavigate?.();
          setTradeInitialTool('supplier_compare');
          setActiveTab('trade_hub');
          return;
        default:
          onBeforeNavigate?.();
          setActiveTab('home');
      }
    },
    [
      accounts,
      onBeforeNavigate,
      onSwitchInternalSection,
      openCommercialSection,
      openModal,
      setActiveTab,
      setOperationsInitialTool,
      setPurchaseSubView,
      setSalesSubView,
      setSettingsInitialSection,
      setTradeInitialTool,
      setWarehouseInitialSubTab,
    ]
  );

  return navigate;
}
