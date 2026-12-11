import React from 'react';
import { X, FolderTree } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const DesktopCommandStrip: React.FC = () => {
  const {
    activeTab,
    workspaceTabs,
    activeWorkspaceTabId,
    openWorkspaceNode,
    closeWorkspaceTab,
    setIsDrawerOpen,
  } = useApp();

  const showOpenTabsBar = workspaceTabs.length > 1 || activeTab !== 'home';

  if (!showOpenTabsBar) {
    return null;
  }

  return (
    <nav
      aria-label="شريط الشاشات المفتوحة"
      className="border-b border-slate-200 dark:border-slate-800 bg-slate-100/80 dark:bg-slate-900/95 print:hidden"
    >
      <div className="px-3 sm:px-5 pt-1.5 flex items-center gap-1.5 overflow-x-auto flex-nowrap scroll-smooth">
        {/* Mobile/Tablet Tree Drawer Shortcut */}
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 mb-1.5 rounded-lg border border-emerald-700/25 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-[#0E5A44] dark:text-emerald-300 text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FolderTree className="w-3.5 h-3.5 shrink-0" />
          <span>الشجرة</span>
        </button>

        <span
          aria-hidden="true"
          className="lg:hidden h-5 w-px bg-slate-300 dark:bg-slate-700 mb-1.5 shrink-0"
        />

        {/* Scrollable Workspace Screen Tabs */}
        {workspaceTabs.map((tabEntry) => {
          const isActive = activeWorkspaceTabId === tabEntry.id;
          return (
            <div
              key={tabEntry.id}
              className={`group inline-flex items-center gap-1.5 px-3 py-1.5 rounded-t-lg border border-b-0 text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-[#0E5A44] dark:text-emerald-400 shadow-2xs'
                  : 'bg-slate-200/60 dark:bg-slate-800/60 border-transparent text-slate-600 dark:text-slate-400 hover:bg-white/80 dark:hover:bg-slate-800'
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
                  className="p-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
};
