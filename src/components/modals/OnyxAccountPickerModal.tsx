import React, { useMemo, useState } from 'react';
import {
  X,
  Search,
  FolderTree,
  Check,
  Wallet,
  Users,
  Truck,
  Receipt,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export interface OnyxAccountOption {
  id: string;
  code: string;
  name: string;
  analyticalGroup: string;
  category: 'treasury' | 'customer' | 'supplier' | 'expense_rev' | 'custom';
  balanceYER: number;
  currencyLabel?: string;
}

interface OnyxAccountPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (account: OnyxAccountOption) => void;
  title?: string;
}

type CategoryFilter = 'all' | 'treasury' | 'customer' | 'supplier' | 'expense_rev' | 'custom';

export const OnyxAccountPickerModal: React.FC<OnyxAccountPickerModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  title = 'دليل الحسابات — اختيار الحساب',
}) => {
  const { cashDrawers, accounts, customSubAccounts } = useApp();
  const [query, setQuery] = useState('');
  const [filterCat, setFilterCat] = useState<CategoryFilter>('all');

  const allOptions = useMemo<OnyxAccountOption[]>(() => {
    const items: OnyxAccountOption[] = [];
    const seenNames = new Set<string>();

    cashDrawers.forEach((d, idx) => {
      seenNames.add(d.name);
      items.push({
        id: d.id,
        code: `101${String(idx + 1).padStart(2, '0')}`,
        name: d.name,
        analyticalGroup: `صندوق/خزينة (${d.currencySymbol || 'ر.ي'})`,
        category: 'treasury',
        balanceYER: d.currentBalance || 0,
        currencyLabel: d.currencySymbol || 'ر.ي',
      });
    });

    let custIdx = 1;
    let suppIdx = 1;
    let treasIdx = 1;
    let bankIdx = 1;

    accounts.forEach((a) => {
      if (a.type === 'customer') {
        items.push({
          id: a.id,
          code: `110${String(custIdx++).padStart(2, '0')}`,
          name: a.name,
          analyticalGroup: a.phone ? `عميل · ${a.phone}` : 'عميل / ذمم مدينة',
          category: 'customer',
          balanceYER: a.balance || 0,
          currencyLabel: 'ر.ي',
        });
      } else if (a.type === 'supplier') {
        items.push({
          id: a.id,
          code: `210${String(suppIdx++).padStart(2, '0')}`,
          name: a.name,
          analyticalGroup: a.phone ? `مورد · ${a.phone}` : 'مورد / ذمم دائنة',
          category: 'supplier',
          balanceYER: a.balance || 0,
          currencyLabel: 'ر.ي',
        });
      } else if (a.type === 'treasury' && !seenNames.has(a.name)) {
        items.push({
          id: a.id,
          code: `102${String(treasIdx++).padStart(2, '0')}`,
          name: a.name,
          analyticalGroup: 'خزينة نقدية',
          category: 'treasury',
          balanceYER: a.balance || 0,
          currencyLabel: 'ر.ي',
        });
      } else if (a.type === 'bank' && !seenNames.has(a.name)) {
        items.push({
          id: a.id,
          code: `103${String(bankIdx++).padStart(2, '0')}`,
          name: a.name,
          analyticalGroup: 'حساب بنكي / صرافة',
          category: 'treasury',
          balanceYER: a.balance || 0,
          currencyLabel: 'ر.ي',
        });
      }
    });

    customSubAccounts.forEach((c) => {
      items.push({
        id: c.id,
        code: c.code,
        name: c.name,
        analyticalGroup:
          c.parentCategory === 'expenses'
            ? 'مصروف مخصص'
            : c.parentCategory === 'revenue'
            ? 'إيراد مخصص'
            : c.parentCategory === 'assets'
            ? 'أصل مخصص'
            : c.parentCategory === 'liabilities'
            ? 'التزام مخصص'
            : 'حقوق ملكية',
        category: 'custom',
        balanceYER: 0,
        currencyLabel: 'ر.ي',
      });
    });

    const standardExpenseRev: OnyxAccountOption[] = [
      {
        id: 'exp-general',
        code: '51001',
        name: 'حـ/ المصروفات العمومية والإدارية',
        analyticalGroup: 'مصروفات تشغيلية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'exp-rent',
        code: '51002',
        name: 'حـ/ إيجار المعارض والمستودعات',
        analyticalGroup: 'مصروفات تشغيلية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'exp-salaries',
        code: '51003',
        name: 'حـ/ الرواتب والأجور والعمولات',
        analyticalGroup: 'مصروفات الموظفين',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'exp-utilities',
        code: '51004',
        name: 'حـ/ كهرباء ومياه واتصالات',
        analyticalGroup: 'مصروفات خدمية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'exp-transport',
        code: '51005',
        name: 'حـ/ نقل وشحن وتوصيل',
        analyticalGroup: 'مصروفات لوجستية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'exp-maintenance',
        code: '51006',
        name: 'حـ/ صيانة وتجهيزات',
        analyticalGroup: 'مصروفات تشغيلية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'rev-sales',
        code: '40001',
        name: 'حـ/ إيرادات مبيعات البضائع',
        analyticalGroup: 'إيرادات النشاط',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'rev-other',
        code: '41001',
        name: 'حـ/ إيرادات أخرى ومتنوعة',
        analyticalGroup: 'إيرادات غير تشغيلية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'acc-capital',
        code: '30001',
        name: 'حـ/ رأس المال وجاري الشركاء',
        analyticalGroup: 'حقوق الملكية',
        category: 'expense_rev',
        balanceYER: 0,
      },
      {
        id: 'acc-custody',
        code: '11501',
        name: 'حـ/ عهد الموظفين والسلف',
        analyticalGroup: 'ذمم عاملين',
        category: 'expense_rev',
        balanceYER: 0,
      },
    ];

    standardExpenseRev.forEach((std) => {
      if (!items.some((x) => x.name === std.name || x.id === std.id)) {
        items.push(std);
      }
    });

    return items;
  }, [cashDrawers, accounts, customSubAccounts]);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allOptions.filter((opt) => {
      if (filterCat !== 'all' && opt.category !== filterCat) return false;
      if (!q) return true;
      return (
        opt.code.toLowerCase().includes(q) ||
        opt.name.toLowerCase().includes(q) ||
        opt.analyticalGroup.toLowerCase().includes(q)
      );
    });
  }, [allOptions, query, filterCat]);

  if (!isOpen) return null;

  const filterTabs: Array<{ id: CategoryFilter; label: string; icon: React.ElementType }> = [
    { id: 'all', label: 'الكل', icon: Layers },
    { id: 'treasury', label: 'الصناديق والبنوك', icon: Wallet },
    { id: 'customer', label: 'العملاء', icon: Users },
    { id: 'supplier', label: 'الموردون', icon: Truck },
    { id: 'expense_rev', label: 'مصروفات وإيرادات', icon: Receipt },
    { id: 'custom', label: 'مخصص', icon: FolderTree },
  ];

  return (
    <div
      className="fixed inset-0 z-60 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in"
      onClick={onClose}
    >
      <div
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-300 dark:border-slate-700 shadow-2xl w-full max-w-3xl max-h-[88vh] flex flex-col overflow-hidden"
      >
        {/* Title Bar */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <FolderTree className="w-4 h-4 text-emerald-400 shrink-0" />
            <h3 className="font-black text-xs sm:text-sm truncate">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter Strip */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 space-y-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث برقم الحساب أو اسم الحساب أو الجهة..."
              className="w-full min-h-[40px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-900 dark:text-white focus:ring-2 focus:ring-emerald-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
            {filterTabs.map((t) => {
              const IconComp = t.icon;
              const active = filterCat === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFilterCat(t.id)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#0E5A44] text-white border-[#0E5A44]'
                      : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-emerald-600'
                  }`}
                >
                  <IconComp className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accounts List Table */}
        <div className="flex-1 overflow-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="sticky top-0 z-10 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700 font-bold">
              <tr>
                <th className="py-2.5 px-3 w-24 border-l border-slate-200 dark:border-slate-700">رقم الحساب</th>
                <th className="py-2.5 px-3 border-l border-slate-200 dark:border-slate-700">اسم الحساب</th>
                <th className="py-2.5 px-3 hidden sm:table-cell border-l border-slate-200 dark:border-slate-700">
                  التصنيف / التحليلي
                </th>
                <th className="py-2.5 px-3 w-32 text-left border-l border-slate-200 dark:border-slate-700">
                  الرصيد الحالي
                </th>
                <th className="py-2.5 px-3 w-20 text-center">اختيار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredOptions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-slate-500 dark:text-slate-400">
                    لا توجد حسابات مطابقة لبحثك.
                  </td>
                </tr>
              ) : (
                filteredOptions.map((opt) => (
                  <tr
                    key={`${opt.id}-${opt.code}`}
                    onDoubleClick={() => {
                      onSelect(opt);
                      onClose();
                    }}
                    onClick={() => {
                      onSelect(opt);
                      onClose();
                    }}
                    className="hover:bg-emerald-50/70 dark:hover:bg-emerald-950/30 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3 font-mono font-bold text-[#0E5A44] dark:text-emerald-400 border-l border-slate-100 dark:border-slate-800 tabular-nums">
                      {opt.code}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white border-l border-slate-100 dark:border-slate-800">
                      <div>{opt.name}</div>
                      <div className="sm:hidden text-[10px] font-normal text-slate-500 dark:text-slate-400">
                        {opt.analyticalGroup}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 hidden sm:table-cell text-slate-600 dark:text-slate-300 border-l border-slate-100 dark:border-slate-800">
                      {opt.analyticalGroup}
                    </td>
                    <td className="py-2.5 px-3 text-left font-mono font-bold text-slate-700 dark:text-slate-200 border-l border-slate-100 dark:border-slate-800 tabular-nums">
                      {opt.balanceYER !== 0
                        ? `${opt.balanceYER.toLocaleString('en-US')} ${opt.currencyLabel || 'ر.ي'}`
                        : '0'}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelect(opt);
                          onClose();
                        }}
                        className="min-h-[34px] px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>اختر</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Footer Tip */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
          <span>اضغط على أي حساب لإدراجه فوراً في سطر السند</span>
          <span className="font-mono tabular-nums">{filteredOptions.length} حساب</span>
        </div>
      </div>
    </div>
  );
};
