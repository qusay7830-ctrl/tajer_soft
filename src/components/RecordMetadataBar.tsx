import React from 'react';
import { Building2, CalendarDays, UserCheck, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface RecordMetadataBarProps {
  branchName?: string;
  fiscalYear?: string;
  createdBy?: string;
  createdAt?: string;
  editable?: boolean;
  onBranchChange?: (val: string) => void;
  onFiscalYearChange?: (val: string) => void;
  compact?: boolean;
  className?: string;
}

export const formatMetadataTimestamp = (iso?: string): string => {
  if (!iso) {
    const now = new Date();
    return `${now.toISOString().split('T')[0]} · ${now.toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const datePart = parsed.toISOString().split('T')[0];
  const timePart = parsed.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
};

export const RecordMetadataBar: React.FC<RecordMetadataBarProps> = ({
  branchName,
  fiscalYear,
  createdBy,
  createdAt,
  editable = false,
  onBranchChange,
  onFiscalYearChange,
  compact = false,
  className = '',
}) => {
  const {
    storeSettings,
    securitySettings,
    branches,
    activeBranch,
    canCurrentUserSwitchBranch,
  } = useApp();

  const effectiveBranch =
    branchName ||
    activeBranch?.name ||
    storeSettings.defaultBranchName ||
    (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : 'الفرع 1 - المركز الرئيسي');
  const effectiveYear =
    fiscalYear || storeSettings.activeFiscalYear || new Date().getFullYear().toString();
  const effectiveUser = createdBy || securitySettings.activeUserName || 'مدير النظام';
  const effectiveTime = formatMetadataTimestamp(createdAt);

  if (compact) {
    return (
      <div
        className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 border-t border-slate-200/80 dark:border-slate-800 pt-1.5 ${className}`}
      >
        <span className="inline-flex items-center gap-1 font-semibold">
          <Building2 className="w-3 h-3 text-teal-600 dark:text-teal-400 shrink-0" />
          <span className="text-slate-500 dark:text-slate-400">الفرع:</span>
          <span className="text-slate-800 dark:text-slate-200 font-bold">{effectiveBranch}</span>
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
        <span className="inline-flex items-center gap-1 font-semibold">
          <CalendarDays className="w-3 h-3 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="text-slate-500 dark:text-slate-400">السنة المالية:</span>
          <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-bold">
            {effectiveYear}
          </span>
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
        <span className="inline-flex items-center gap-1 font-semibold">
          <UserCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-slate-500 dark:text-slate-400">المستخدم:</span>
          <span className="text-slate-800 dark:text-slate-200 font-bold">{effectiveUser}</span>
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
        <span className="inline-flex items-center gap-1 font-semibold">
          <Clock className="w-3 h-3 text-slate-500 shrink-0" />
          <span className="text-slate-500 dark:text-slate-400">الإدخال:</span>
          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
            {effectiveTime}
          </span>
        </span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-900/70 px-3 py-2 ${className}`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Building2 className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
            الفرع:
          </span>
          {editable && onBranchChange && canCurrentUserSwitchBranch && branches.length > 0 ? (
            <select
              value={effectiveBranch}
              onChange={(e) => onBranchChange(e.target.value)}
              className="flex-1 min-w-0 min-h-[34px] px-2 py-1 text-xs font-bold rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
              aria-label="الفرع"
            >
              {!branches.some((b) => b.name === effectiveBranch) && (
                <option value={effectiveBranch}>{effectiveBranch}</option>
              )}
              {branches
                .filter((b) => b.isActive !== false || b.name === effectiveBranch)
                .map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
            </select>
          ) : (
            <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
              {effectiveBranch}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <CalendarDays className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
            السنة المالية:
          </span>
          {editable && onFiscalYearChange ? (
            <input
              type="text"
              value={effectiveYear}
              onChange={(e) => onFiscalYearChange(e.target.value)}
              className="w-24 min-h-[34px] px-2 py-1 text-xs font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-teal-500"
              aria-label="السنة المالية"
            />
          ) : (
            <span className="font-mono font-bold tabular-nums text-slate-800 dark:text-slate-100">
              {effectiveYear}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <UserCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
            المستخدم:
          </span>
          <span className="font-bold text-slate-800 dark:text-slate-100 truncate">
            {effectiveUser}
          </span>
        </div>

        <div className="flex items-center gap-2 min-w-0">
          <Clock className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400 shrink-0" />
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
            تاريخ الإدخال:
          </span>
          <span className="font-mono text-[11px] font-bold tabular-nums text-slate-700 dark:text-slate-300 truncate">
            {effectiveTime}
          </span>
        </div>
      </div>
    </div>
  );
};
