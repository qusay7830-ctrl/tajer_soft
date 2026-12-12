import React from 'react';
import { FolderTree, Sun, Moon, Plus, ArrowRightLeft, ChevronsRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OnyxTreeMenu } from './OnyxTreeMenu';

export const DesktopSidebar: React.FC = () => {
  const {
    openModal,
    isDark,
    toggleTheme,
    currencies,
    selectedCurrency,
    storeSettings,
    currentRolePermissions,
    isDesktopViewportMode,
    isDesktopTreeOpen,
    setIsDesktopTreeOpen,
  } = useApp();

  if (!isDesktopTreeOpen) {
    return null;
  }

  const activeCurrencyObj = currencies.find((c) => c.code === selectedCurrency) || currencies[0];

  return (
    <aside
      aria-label="القائمة الشجرية الرئيسية لنظام تاجر سوفت"
      className={`${
        isDesktopViewportMode ? 'flex' : 'hidden lg:flex'
      } w-72 shrink-0 flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 select-none print:hidden`}
    >
      {/* Tree Header Bar */}
      <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900">
        <div className="flex items-center justify-between gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-100">
          <span className="inline-flex items-center gap-1.5 min-w-0">
            <FolderTree className="w-4 h-4 text-[#0D3B56] dark:text-sky-400 shrink-0" />
            <span className="truncate">شجرة الأنظمة والوحدات</span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 whitespace-nowrap tabular-nums">
              {activeCurrencyObj.symbol}
            </span>
            <button
              type="button"
              onClick={() => setIsDesktopTreeOpen(false)}
              title="طي وإخفاء الشجرة لتوسيع الشاشة"
              aria-label="طي وإخفاء الشجرة"
              className="p-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-600 text-slate-500 hover:text-slate-800 dark:text-slate-300 cursor-pointer"
            >
              <ChevronsRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <span className="truncate">{currentRolePermissions.name.split('(')[0].trim()}</span>
          <span className="truncate max-w-[110px]">{storeSettings.storeName || 'تاجر سوفت'}</span>
        </div>
      </div>

      {/* Expandable Onyx Tree Menu */}
      <div className="flex-1 min-h-0 flex flex-col">
        <OnyxTreeMenu />
      </div>

      {/* Compact Desktop Actions Footer */}
      <div className="p-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => openModal('quickExchangeRate')}
            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <ArrowRightLeft className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>أسعار الصرف</span>
          </button>
          <button
            type="button"
            onClick={() => openModal('newProduct')}
            className="flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 text-[11px] font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
            <span>صنف جديد</span>
          </button>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 cursor-pointer"
        >
          <span className="flex items-center gap-1.5">
            {isDark ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
            )}
            <span>{isDark ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
          </span>
          <span className="text-[10px] text-slate-400 truncate max-w-[95px]">
            {storeSettings.storeName || 'تاجر سوفت'}
          </span>
        </button>
      </div>
    </aside>
  );
};
