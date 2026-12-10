import React from 'react';
import {
  X,
  AppWindow,
  FolderTree,
  ShoppingBag,
  ArrowDownLeft,
  ArrowUpRight,
  PackagePlus,
  ArchiveRestore,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DesktopCommandStrip: React.FC = () => {
  const {
    activeTab,
    workspaceTabs,
    activeWorkspaceTabId,
    openWorkspaceNode,
    closeWorkspaceTab,
    setIsDrawerOpen,
    openModal,
  } = useApp();

  const mobileQuickActions = [
    {
      id: 'm-sale',
      label: 'فاتورة مبيعات',
      icon: ShoppingBag,
      tone: 'text-emerald-700 dark:text-emerald-300',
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
      id: 'm-rec',
      label: 'سند قبض',
      icon: ArrowDownLeft,
      tone: 'text-teal-700 dark:text-teal-300',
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
      id: 'm-pay',
      label: 'سند صرف',
      icon: ArrowUpRight,
      tone: 'text-rose-700 dark:text-rose-300',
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
      id: 'm-prod',
      label: 'إضافة صنف',
      icon: PackagePlus,
      tone: 'text-amber-700 dark:text-amber-300',
      onClick: () => openModal('newProduct'),
    },
    {
      id: 'm-bak',
      label: 'النسخ الاحتياطي',
      icon: ArchiveRestore,
      tone: 'text-sky-700 dark:text-sky-300',
      onClick: () =>
        openWorkspaceNode({
          id: 'setup:backup',
          label: 'النسخ الاحتياطي',
          tab: 'settings',
          treeNodeId: 'setup:backup',
          subConfig: { settingsSection: 'backup_restore' },
        }),
    },
  ];

  const showOpenTabsBar = workspaceTabs.length > 1 || activeTab !== 'home';

  return (
    <div className="print:hidden">
      {/* Mobile Quick Toolbar Strip (non-sticky so viewport remains spacious) */}
      <div className="md:hidden border-b border-slate-200 dark:border-slate-800 bg-slate-50/95 dark:bg-slate-900/95 px-3 py-2 flex items-center gap-1.5 overflow-x-auto">
        {mobileQuickActions.map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.id}
              type="button"
              onClick={act.onClick}
              className={`inline-flex items-center gap-1.5 px-2.5 min-h-[38px] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${act.tone}`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{act.label}</span>
            </button>
          );
        })}
      </div>

      {/* Workspace Open Screens Tab Bar (Desktop + Tablet + Mobile) */}
      {showOpenTabsBar && (
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/95">
          <div className="px-3 sm:px-5 pt-1.5 flex items-center gap-1 overflow-x-auto w-full">
            <button
              type="button"
              onClick={() => setIsDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 mb-1 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 text-[11px] font-bold whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FolderTree className="w-3.5 h-3.5 shrink-0" />
              <span>الشجرة</span>
            </button>

            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500 pl-2 pb-1.5 whitespace-nowrap shrink-0">
              <AppWindow className="w-3.5 h-3.5" />
              <span>الشاشات المفتوحة:</span>
            </span>

            {workspaceTabs.map((tabEntry) => {
              const isActive = activeWorkspaceTabId === tabEntry.id;
              return (
                <div
                  key={tabEntry.id}
                  className={`group flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg border border-b-0 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-teal-700 dark:text-teal-300'
                      : 'bg-slate-200/60 dark:bg-slate-800/50 border-transparent text-slate-600 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-slate-800'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openWorkspaceNode(tabEntry)}
                    className="cursor-pointer whitespace-nowrap min-h-[28px] flex items-center"
                  >
                    {tabEntry.label}
                  </button>
                  {tabEntry.id !== 'home' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        closeWorkspaceTab(tabEntry.id);
                      }}
                      aria-label={`إغلاق تبويب ${tabEntry.label}`}
                      className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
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
};
