import React, { useState } from 'react';
import {
  X,
  Printer,
  ChevronDown,
  ChevronUp,
  FolderTree,
  Building2,
  Layers,
  Search,
  CheckCircle2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface ChartOfAccountsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenAddAccount?: () => void;
}

interface MainAccountCategory {
  id: string;
  code: string;
  title: string;
  type: 'رئيسي';
  count: number;
  description: string;
  subAccounts: {
    code: string;
    name: string;
    nature: 'مدين' | 'دائن';
    balanceYemeni: number;
    customId?: string;
  }[];
}

export const ChartOfAccountsModal: React.FC<ChartOfAccountsModalProps> = ({
  isOpen,
  onClose,
  onOpenAddAccount,
}) => {
  const {
    cashDrawers,
    products,
    warehouses,
    accounts,
    invoices,
    vouchers,
    convertToBaseYER,
    customSubAccounts,
    addCustomSubAccount,
    deleteCustomSubAccount,
  } = useApp();

  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({
    assets: true,
    liabilities: false,
    revenues: false,
    expenses: false,
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [subCode, setSubCode] = useState('');
  const [subName, setSubName] = useState('');
  const [subParent, setSubParent] = useState<'assets' | 'liabilities' | 'equity' | 'revenue' | 'expenses'>('expenses');
  const [subSide, setSubSide] = useState<'debit' | 'credit'>('debit');
  const [subFeedback, setSubFeedback] = useState<string | null>(null);

  const mainCategories: MainAccountCategory[] = React.useMemo(() => {
    const cashSubAccounts =
      cashDrawers.length > 0
        ? cashDrawers.map((d, idx) => ({
            code: `1010${idx + 1}`,
            name: d.name,
            nature: 'مدين' as const,
            balanceYemeni: d.currentBalance || 0,
          }))
        : [
            {
              code: '10101',
              name: 'الصندوق النقدي الرئيسي (لم يُنشأ بعد)',
              nature: 'مدين' as const,
              balanceYemeni: 0,
            },
          ];

    const treasuryAccounts = accounts
      .filter((a) => a.type === 'treasury')
      .map((a, idx) => ({
        code: `1020${idx + 1}`,
        name: a.name,
        nature: 'مدين' as const,
        balanceYemeni: Math.max(0, a.balance || 0),
      }));

    const totalReceivables = accounts
      .filter((a) => a.type === 'customer' && a.balance < 0)
      .reduce((s, a) => s + Math.abs(a.balance), 0);

    const warehouseSubAccounts =
      warehouses.length > 0
        ? warehouses.map((wh, idx) => {
            const whStockVal = products
              .filter((p) => p.warehouseId === wh.id)
              .reduce((s, p) => s + p.quantity * p.costPrice, 0);
            return {
              code: `1210${idx + 1}`,
              name: wh.name,
              nature: 'مدين' as const,
              balanceYemeni: whStockVal,
            };
          })
        : [
            {
              code: '12101',
              name: 'المخزون السلعي العام',
              nature: 'مدين' as const,
              balanceYemeni: products.reduce((s, p) => s + p.quantity * p.costPrice, 0),
            },
          ];

    const assetsSubs = [
      ...cashSubAccounts,
      ...treasuryAccounts,
      {
        code: '11001',
        name: 'حسابات العملاء والمدينون التجاريون',
        nature: 'مدين' as const,
        balanceYemeni: totalReceivables,
      },
      ...warehouseSubAccounts,
    ];

    const totalPayables = accounts
      .filter((a) => a.type === 'supplier' && a.balance > 0)
      .reduce((s, a) => s + a.balance, 0);

    const capitalBalance = cashDrawers.reduce((s, d) => s + (d.openingBalance || 0), 0);

    const liabilitiesSubs = [
      {
        code: '21001',
        name: 'حسابات الموردين والدائنون التجاريون',
        nature: 'دائن' as const,
        balanceYemeni: totalPayables,
      },
      {
        code: '30001',
        name: 'الأرصدة الافتتاحية ورأس المال العامل',
        nature: 'دائن' as const,
        balanceYemeni: capitalBalance,
      },
    ];

    const salesInvoices = invoices.filter((i) => i.type === 'sale' && !i.isReturn);
    const totalSalesRev = salesInvoices.reduce(
      (s, i) => s + convertToBaseYER(i.subtotal ?? i.totalAmount, i.currencyCode || 'YER', i.exchangeRate),
      0
    );
    const totalOtherFees = salesInvoices.reduce(
      (s, i) => s + convertToBaseYER(i.otherFees || 0, i.currencyCode || 'YER', i.exchangeRate),
      0
    );

    const revenuesSubs = [
      {
        code: '40001',
        name: 'إيراد مبيعات بضائع نقدية وآجلة',
        nature: 'دائن' as const,
        balanceYemeni: totalSalesRev,
      },
      {
        code: '40002',
        name: 'إيرادات رسوم إضافية وتوصيل',
        nature: 'دائن' as const,
        balanceYemeni: totalOtherFees,
      },
    ];

    let cogsTotal = 0;
    salesInvoices.forEach((inv) => {
      inv.items.forEach((it) => {
        const prod = products.find((p) => p.id === it.productId);
        const factor = it.unitFactor && it.unitFactor > 0 ? it.unitFactor : 1;
        const baseQty = it.baseQuantity ?? it.quantity * factor;
        cogsTotal += Math.round(baseQty * (it.costPrice ?? prod?.costPrice ?? 0));
      });
    });

    const totalDiscounts = salesInvoices.reduce(
      (s, i) => s + convertToBaseYER(i.discountAmount || 0, i.currencyCode || 'YER', i.exchangeRate),
      0
    );

    const totalExpenses = vouchers
      .filter((v) => v.type === 'payment')
      .reduce((s, v) => s + convertToBaseYER(v.amount, v.currencyCode || 'YER'), 0);

    const expensesSubs = [
      {
        code: '50001',
        name: 'تكلفة المبيعات (تكلفة البضاعة المباعة)',
        nature: 'مدين' as const,
        balanceYemeni: cogsTotal,
      },
      {
        code: '41001',
        name: 'الخصم المسموح به للعملاء',
        nature: 'مدين' as const,
        balanceYemeni: totalDiscounts,
      },
      {
        code: '51001',
        name: 'المصروفات التشغيلية وسندات الصرف',
        nature: 'مدين' as const,
        balanceYemeni: totalExpenses,
      },
    ];

    const mapCustom = (cats: Array<'assets' | 'liabilities' | 'equity' | 'revenue' | 'expenses'>) =>
      customSubAccounts
        .filter((c) => cats.includes(c.parentCategory))
        .map((c) => ({
          code: c.code,
          name: c.name,
          nature: c.normalSide === 'debit' ? ('مدين' as const) : ('دائن' as const),
          balanceYemeni: 0,
          customId: c.id,
        }));

    const fullAssetsSubs = [...assetsSubs, ...mapCustom(['assets'])];
    const fullLiabilitiesSubs = [...liabilitiesSubs, ...mapCustom(['liabilities', 'equity'])];
    const fullRevenuesSubs = [...revenuesSubs, ...mapCustom(['revenue'])];
    const fullExpensesSubs = [...expensesSubs, ...mapCustom(['expenses'])];

    return [
      {
        id: 'assets',
        code: '1',
        title: 'أصول (Assets)',
        type: 'رئيسي',
        count: fullAssetsSubs.length,
        description: 'تشمل النقدية بالصناديق والبنوك، المخزون، والعملاء',
        subAccounts: fullAssetsSubs,
      },
      {
        id: 'liabilities',
        code: '2 & 3',
        title: 'التزامات وحقوق الملكية (Liabilities & Equity)',
        type: 'رئيسي',
        count: fullLiabilitiesSubs.length,
        description: 'تشمل أرصدة الموردين، الأرصدة الافتتاحية، وحقوق الملكية',
        subAccounts: fullLiabilitiesSubs,
      },
      {
        id: 'revenues',
        code: '4',
        title: 'إيرادات (Revenues)',
        type: 'رئيسي',
        count: fullRevenuesSubs.length,
        description: 'تشمل إيرادات مبيعات البضائع النقدية والآجلة والرسوم',
        subAccounts: fullRevenuesSubs,
      },
      {
        id: 'expenses',
        code: '5',
        title: 'مصروفات (Expenses)',
        type: 'رئيسي',
        count: fullExpensesSubs.length,
        description: 'تشمل تكلفة البضاعة المباعة والخصومات وسندات الصرف',
        subAccounts: fullExpensesSubs,
      },
    ];
  }, [cashDrawers, products, warehouses, accounts, invoices, vouchers, convertToBaseYER, customSubAccounts]);

  if (!isOpen) return null;

  const q = searchTerm.trim().toLowerCase();
  const visibleCategories = mainCategories.map((cat) => ({
    ...cat,
    subAccounts: !q
      ? cat.subAccounts
      : cat.subAccounts.filter(
          (s) => s.name.toLowerCase().includes(q) || s.code.includes(q)
        ),
  }));

  const totalAccountsCount = mainCategories.reduce((acc, cur) => acc + cur.count, 0);

  const toggleCategory = (id: string) => {
    setExpandedCats((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 text-white flex items-center justify-center font-bold shadow-xs">
              <FolderTree className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  شاشة الدليل المحاسبي (Chart of Accounts)
                </h3>
                <span className="text-[11px] font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-2.5 py-0.5 rounded-md">
                  الهيكل الرئيسي
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                الهيكل الشامل والتصنيفي للحسابات المحاسبية وأقسامها الرئيسية
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الدليل</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 text-xs">
          {/* Top Search & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث في أسماء الحسابات أو الأكواد..."
                className="w-full text-xs pr-8 pl-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCustomForm((prev) => !prev)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-lg shadow-xs transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة حساب فرعي في الشجرة</span>
              </button>
              {onOpenAddAccount && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAddAccount();
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 hover:bg-sky-100 rounded-lg transition-all cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>حساب عميل / مورد / صندوق</span>
                </button>
              )}
            </div>
          </div>

          {subFeedback && (
            <div className="p-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 font-bold flex items-center justify-between">
              <span>{subFeedback}</span>
              <button type="button" onClick={() => setSubFeedback(null)} className="text-teal-600 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {showCustomForm && (
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="font-bold text-slate-900 dark:text-white">تعريف حساب فرعي مخصص في شجرة الحسابات (#30)</div>
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <input
                  type="text"
                  value={subCode}
                  onChange={(e) => setSubCode(e.target.value.trim())}
                  placeholder="الكود (مثل 51009)"
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
                <input
                  type="text"
                  value={subName}
                  onChange={(e) => setSubName(e.target.value)}
                  placeholder="اسم الحساب الفرعي (مثل مصروف كهرباء)"
                  className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
                <select
                  value={subParent}
                  onChange={(e) => {
                    const v = e.target.value as typeof subParent;
                    setSubParent(v);
                    setSubSide(v === 'assets' || v === 'expenses' ? 'debit' : 'credit');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                >
                  <option value="assets">أصول (1)</option>
                  <option value="liabilities">التزامات (2)</option>
                  <option value="equity">حقوق ملكية (3)</option>
                  <option value="revenue">إيرادات (4)</option>
                  <option value="expenses">مصروفات (5)</option>
                </select>
                <div className="flex gap-1.5">
                  <select
                    value={subSide}
                    onChange={(e) => setSubSide(e.target.value as 'debit' | 'credit')}
                    className="flex-1 px-2 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
                  >
                    <option value="debit">مدين</option>
                    <option value="credit">دائن</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const res = addCustomSubAccount({
                        code: subCode,
                        name: subName,
                        parentCategory: subParent,
                        normalSide: subSide,
                      });
                      setSubFeedback(res.message);
                      if (res.ok) {
                        setSubCode('');
                        setSubName('');
                        const expandKey = subParent === 'revenue' ? 'revenues' : subParent === 'equity' ? 'liabilities' : subParent;
                        setExpandedCats((prev) => ({ ...prev, [expandKey]: true }));
                      }
                    }}
                    className="px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer whitespace-nowrap"
                  >
                    حفظ
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ======================================================== */}
          {/* جدول تصنيفي يوضح الحسابات الرئيسية:                      */}
          {/* أصول | التزامات وحقوق الملكية | مصروفات | إيرادات        */}
          {/* مع توضيح "نوع الحساب" (رئيسي) و"عدد الحسابات"            */}
          {/* ======================================================== */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <table className="w-full text-right text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                  <th className="py-3 px-4 w-20 text-center">الكود</th>
                  <th className="py-3 px-4">اسم الحساب الرئيسي</th>
                  <th className="py-3 px-4 w-32 text-center">نوع الحساب</th>
                  <th className="py-3 px-4 w-36 text-center">عدد الحسابات التابعة</th>
                  <th className="py-3 px-4">الوصف والتفاصيل</th>
                  <th className="py-3 px-4 w-20 text-center">استعراض</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {visibleCategories.map((cat) => {
                  const isExpanded = !!expandedCats[cat.id] || Boolean(q);
                  return (
                    <React.Fragment key={cat.id}>
                      {/* السطر الرئيسي للقسم */}
                      <tr
                        onClick={() => toggleCategory(cat.id)}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/60 cursor-pointer transition-colors bg-white dark:bg-slate-900"
                      >
                        <td className="py-3 px-4 text-center font-mono font-black text-sky-600">
                          {cat.code}
                        </td>
                        <td className="py-3 px-4 font-black text-sm text-slate-900 dark:text-white">
                          <div className="flex items-center gap-2">
                            <span>{cat.title}</span>
                          </div>
                        </td>
                        {/* نوع الحساب (رئيسي) */}
                        <td className="py-3 px-4 text-center">
                          <span className="font-bold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-2.5 py-0.5 rounded-md inline-block">
                            {cat.type}
                          </span>
                        </td>
                        {/* عدد الحسابات */}
                        <td className="py-3 px-4 text-center">
                          <span className="font-mono font-black text-sm text-slate-900 dark:text-white bg-slate-100 dark:bg-slate-800 px-3 py-1 rounded-lg inline-block tabular-nums">
                            {cat.count} حسابات
                          </span>
                        </td>
                        <td className="py-3 px-4 text-slate-500">{cat.description}</td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            className="p-1 text-slate-400 hover:text-slate-600"
                          >
                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-sky-600" />
                            ) : (
                              <ChevronDown className="w-4 h-4" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* الحسابات الفرعية التابعة عند التوسيع */}
                      {isExpanded && (
                        <tr>
                          <td colSpan={6} className="p-0 bg-slate-50/70 dark:bg-slate-850/60">
                            <div className="p-3 pl-8 space-y-1.5 border-t border-b border-slate-200 dark:border-slate-800">
                              <span className="text-[11px] font-bold text-slate-400 block mb-1">
                                الحسابات الفرعية التابعة لـ {cat.title}:
                              </span>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {cat.subAccounts.map((sub) => (
                                  <div
                                    key={sub.code}
                                    className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 flex items-center justify-between"
                                  >
                                    <div className="flex items-center gap-2">
                                      <span className="font-mono font-bold text-slate-400 text-[10px]">
                                        {sub.code}
                                      </span>
                                      <span className="font-bold text-slate-900 dark:text-white">
                                        {sub.name}
                                      </span>
                                    </div>
                                      <div className="flex items-center gap-2 font-mono">
                                      <span
                                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                                          sub.nature === 'مدين'
                                            ? 'text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40'
                                            : 'text-rose-700 bg-rose-50 dark:bg-rose-950/40'
                                        }`}
                                      >
                                        {sub.nature}
                                      </span>
                                      <span className="font-bold tabular-nums">
                                        {sub.balanceYemeni.toLocaleString()} يمني
                                      </span>
                                      {sub.customId && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            deleteCustomSubAccount(sub.customId!);
                                            setSubFeedback(`تم حذف الحساب الفرعي (${sub.name}).`);
                                          }}
                                          className="p-1 text-rose-500 hover:text-rose-700 cursor-pointer"
                                          title="حذف الحساب المخصص"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer Summary */}
        <div className="p-4 bg-slate-900 text-white flex items-center justify-between shrink-0 text-xs">
          <div className="flex items-center gap-4">
            <span className="text-slate-400">إجمالي الحسابات المسجلة بالدليل:</span>
            <span className="font-mono font-black text-emerald-400 text-sm">
              {totalAccountsCount} حساباً محاسبياً نشطاً
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 font-bold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg cursor-pointer"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
