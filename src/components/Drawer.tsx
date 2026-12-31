import React, { useState } from 'react';
import {
  X,
  Moon,
  Sun,
  Share2,
  Cloud,
  RotateCcw,
  Building2,
  Bluetooth,
  Lock,
  Search,
  Download,
  FolderTree,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OnyxTreeMenu } from './OnyxTreeMenu';

export const Drawer: React.FC = () => {
  const {
    isDrawerOpen,
    setIsDrawerOpen,
    isDark,
    toggleTheme,
    openModal,
    resetToDefaults,
    storeSettings,
    securitySettings,
    currentRolePermissions,
    lockApp,
    quickBackupToPhone,
  } = useApp();

  const [confirmReset, setConfirmReset] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<string | null>(null);
  const [showUtilities, setShowUtilities] = useState(false);

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden print:hidden">
      {/* Backdrop */}
      <div
        onClick={() => setIsDrawerOpen(false)}
        className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity animate-in fade-in"
      />

      {/* Drawer Panel (slides from right for RTL) */}
      <div className="fixed inset-y-0 right-0 max-w-xs sm:max-w-sm w-full bg-white dark:bg-slate-900 shadow-2xl flex flex-col z-50 border-l border-slate-200 dark:border-slate-800 animate-in slide-in-from-right duration-200">
        {/* Drawer Header */}
        <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {storeSettings.logoUrl ? (
              <img
                src={storeSettings.logoUrl}
                alt={storeSettings.storeName}
                className="w-9 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-lg app-accent-bg flex items-center justify-center font-bold text-base shrink-0">
                <FolderTree className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h2 className="font-extrabold text-sm text-slate-900 dark:text-white truncate">
                {storeSettings.storeName || 'تاجر سوفت'}
              </h2>
              <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                <Building2 className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
                <span className="truncate">القائمة الشجرية للنظام</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsDrawerOpen(false)}
            aria-label="إغلاق القائمة الشجرية"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Shared Onyx Hierarchical Tree Menu — auto-closes drawer upon leaf selection */}
        <div className="flex-1 min-h-0 flex flex-col">
          <OnyxTreeMenu
            compactHeader
            onAfterSelect={() => setIsDrawerOpen(false)}
          />
        </div>

        {/* Collapsible Quick Hardware & Maintenance Tools */}
        <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setShowUtilities((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <span>أدوات الصيانة والطابعة والأمان</span>
            {showUtilities ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronUp className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {showUtilities && (
            <div className="px-3 pb-3 space-y-1 max-h-60 overflow-y-auto">
              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  openModal('globalSearch');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 text-right cursor-pointer"
              >
                <Search className="w-4 h-4 text-teal-600" />
                <span>محرك البحث الفوري الشامل (Ctrl+K)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  openModal('bluetoothPrinter');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 text-right cursor-pointer"
              >
                <Bluetooth className="w-4 h-4 text-blue-600" />
                <span>الطابعة الحرارية (بلوتوث 58/80mm)</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  lockApp();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 text-right cursor-pointer"
              >
                <Lock className="w-4 h-4 text-rose-600" />
                <span>تسجيل الخروج / قفل النظام ({securitySettings.activeUserName || currentRolePermissions.name})</span>
              </button>

              <button
                type="button"
                onClick={async () => {
                  const res = await quickBackupToPhone();
                  setBackupFeedback(res.message);
                  setTimeout(() => setBackupFeedback(null), 3500);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-950/50 text-right cursor-pointer"
              >
                <Download className="w-4 h-4 text-emerald-600" />
                <span>نسخ احتياطي سريع للهاتف (.json)</span>
              </button>

              {backupFeedback && (
                <div className="px-3 py-1.5 rounded-lg bg-teal-600 text-white text-[11px] font-bold">
                  {backupFeedback}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  openModal('shareData');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 text-right cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-indigo-500" />
                <span>مشاركة وتصدير البيانات</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsDrawerOpen(false);
                  openModal('cloudSync');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800 text-right cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-sky-500" />
                <span>حالة مزامنة السحابة</span>
              </button>

              {currentRolePermissions.isAdmin &&
                (confirmReset ? (
                  <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 space-y-2">
                    <p className="text-[11px] font-bold text-amber-800 dark:text-amber-200">
                      تأكيد استعادة كافة البيانات التجريبية؟
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          resetToDefaults();
                          setConfirmReset(false);
                          setIsDrawerOpen(false);
                        }}
                        className="flex-1 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold cursor-pointer"
                      >
                        نعم، استعادة
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="px-3 py-1.5 rounded-lg bg-slate-200 dark:bg-slate-700 text-xs font-bold cursor-pointer"
                      >
                        إلغاء
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 text-right cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4 text-amber-500" />
                    <span>استعادة البيانات الافتراضية</span>
                  </button>
                ))}
            </div>
          )}

          <div className="px-3.5 pb-3 pt-1">
            <button
              type="button"
              onClick={toggleTheme}
              className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              <span className="flex items-center gap-2">
                {isDark ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-600" />
                )}
                <span>{isDark ? 'الوضع النهاري' : 'الوضع الليلي'}</span>
              </span>
              <span className="text-[11px] text-slate-400">تبديل</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
