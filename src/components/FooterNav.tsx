import React from 'react';
import {
  Home,
  ShoppingBag,
  Package,
  Receipt,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FooterNav: React.FC = () => {
  const { activeTab, openWorkspaceNode, isDesktopViewportMode } = useApp();

  if (isDesktopViewportMode) return null;

  const isVouchersOrAccounts =
    activeTab === 'vouchers' ||
    activeTab === 'accounts' ||
    activeTab === 'cash_closure';
  const isSales =
    activeTab === 'sales' || activeTab === 'invoices' || activeTab === 'purchases';
  const isSettings = activeTab === 'settings' || activeTab === 'store_identity';

  return (
    <footer className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 print:hidden">
      <div className="max-w-lg mx-auto px-1.5 h-[62px] flex items-center justify-between">
        {/* 1. الرئيسية */}
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'home',
              label: 'الرئيسية',
              tab: 'home',
              treeNodeId: 'home',
            })
          }
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'home'
              ? 'app-accent-text font-black bg-emerald-50/70 dark:bg-emerald-950/35'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Home className="w-5 h-5 mb-0.5 shrink-0" />
          <span className="text-[11px] whitespace-nowrap">الرئيسية</span>
        </button>

        {/* 2. المبيعات */}
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'sales:new',
              label: 'فواتير المبيعات',
              tab: 'sales',
              treeNodeId: 'sales:new',
              subConfig: { salesSubView: 'new' },
            })
          }
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
            isSales
              ? 'app-accent-text font-black bg-emerald-50/70 dark:bg-emerald-950/35'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <ShoppingBag className="w-5 h-5 mb-0.5 shrink-0" />
          <span className="text-[11px] whitespace-nowrap">المبيعات</span>
        </button>

        {/* 3. المخزون */}
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'warehouse:products',
              label: 'الأصناف والتسعير',
              tab: 'warehouse',
              treeNodeId: 'warehouse:products',
              subConfig: { warehouseSubTab: 'inventory' },
            })
          }
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
            activeTab === 'warehouse'
              ? 'app-accent-text font-black bg-emerald-50/70 dark:bg-emerald-950/35'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Package className="w-5 h-5 mb-0.5 shrink-0" />
          <span className="text-[11px] whitespace-nowrap">المخزون</span>
        </button>

        {/* 4. السندات والحسابات */}
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'finance:vouchers',
              label: 'السندات والحسابات',
              tab: 'vouchers',
              treeNodeId: 'finance:vouchers',
              subConfig: { vouchersSubView: 'archive' },
            })
          }
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
            isVouchersOrAccounts
              ? 'app-accent-text font-black bg-emerald-50/70 dark:bg-emerald-950/35'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Receipt className="w-5 h-5 mb-0.5 shrink-0" />
          <span className="text-[10px] sm:text-[11px] whitespace-nowrap">السندات والحسابات</span>
        </button>

        {/* 5. الإعدادات */}
        <button
          type="button"
          onClick={() =>
            openWorkspaceNode({
              id: 'setup:general',
              label: 'إعدادات النظام',
              tab: 'settings',
              treeNodeId: 'setup:general',
              subConfig: { settingsSection: 'hub' },
            })
          }
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 rounded-xl transition-colors cursor-pointer ${
            isSettings
              ? 'app-accent-text font-black bg-emerald-50/70 dark:bg-emerald-950/35'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Settings className="w-5 h-5 mb-0.5 shrink-0" />
          <span className="text-[11px] whitespace-nowrap">الإعدادات</span>
        </button>
      </div>
    </footer>
  );
};
