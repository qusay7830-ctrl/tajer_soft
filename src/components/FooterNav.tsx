import React from 'react';
import {
  FolderTree,
  ShoppingBag,
  Package,
  Plus,
  Settings,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const FooterNav: React.FC = () => {
  const {
    activeTab,
    openWorkspaceNode,
    openModal,
  } = useApp();

  return (
    <footer className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 print:hidden">
      <div className="max-w-md mx-auto px-2 h-[60px] flex items-center justify-between relative">
        {/* 1. الشجرة / الرئيسية */}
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
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            activeTab === 'home'
              ? 'text-teal-600 dark:text-teal-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <FolderTree className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] whitespace-nowrap">الشجرة</span>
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
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            activeTab === 'sales' || activeTab === 'invoices' || activeTab === 'purchases'
              ? 'text-teal-600 dark:text-teal-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <ShoppingBag className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] whitespace-nowrap">المبيعات</span>
        </button>

        {/* 3. زر فاتورة سريعة (+) */}
        <div className="flex-1 flex justify-center -mt-3">
          <button
            type="button"
            onClick={() => openModal('newSale')}
            className="w-12 h-12 rounded-full app-accent-bg shadow-md flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            title="فاتورة بيع جديدة"
            aria-label="فاتورة جديدة"
          >
            <Plus className="w-6 h-6" />
          </button>
        </div>

        {/* 4. المخزون */}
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
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            activeTab === 'warehouse'
              ? 'text-teal-600 dark:text-teal-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Package className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] whitespace-nowrap">المخزون</span>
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
              subConfig: { settingsSection: 'invoices' },
            })
          }
          className={`flex-1 min-h-[44px] flex flex-col items-center justify-center py-1 transition-colors cursor-pointer ${
            activeTab === 'settings' || activeTab === 'store_identity'
              ? 'text-teal-600 dark:text-teal-400 font-bold'
              : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Settings className="w-5 h-5 mb-0.5" />
          <span className="text-[11px] whitespace-nowrap">الإعدادات</span>
        </button>
      </div>
    </footer>
  );
};
