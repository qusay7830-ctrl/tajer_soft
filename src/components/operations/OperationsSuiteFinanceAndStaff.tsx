import React, { useMemo, useState } from 'react';
import {
  Receipt,
  Plus,
  Trash2,
  Users,
  DollarSign,
  ArrowLeftRight,
  Clock,
  MessageCircle,
  Wallet,
  FileText,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CurrencyCode,
  EmployeeProfile,
  ExpenseCategoryKey,
} from '../../types';
import { buildWhatsappShareHref } from '../../utils/pdfShare';

const EXPENSE_CATEGORIES: Array<{ key: ExpenseCategoryKey; label: string }> = [
  { key: 'rent', label: 'إيجار المحل والمخازن' },
  { key: 'utilities', label: 'كهرباء ومياه وإنترنت' },
  { key: 'payroll', label: 'رواتب وأجور وحوافز' },
  { key: 'transport', label: 'نقل ومواصلات وتوصيل' },
  { key: 'maintenance', label: 'صيانة وإصلاحات' },
  { key: 'telecom', label: 'اتصالات وباقات' },
  { key: 'hospitality', label: 'ضيافة ونثريات' },
  { key: 'taxes', label: 'رسوم وضرائب وتراخيص' },
  { key: 'other', label: 'مصروفات تشغيلية أخرى' },
];

/* -------------------------------------------------------------------------- */
/* 1. دفتر المصروفات التشغيلية اليومية                                        */
/* -------------------------------------------------------------------------- */
export const OperatingExpensesPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const {
    operatingExpenses,
    addOperatingExpense,
    deleteOperatingExpense,
    currencies,
    selectedCurrency,
    getCurrencyRateInYER,
    cashDrawers,
    formatCurrency,
  } = useApp();

  const [category, setCategory] = useState<ExpenseCategoryKey>('rent');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [currCode, setCurrCode] = useState<CurrencyCode>(selectedCurrency || 'YER');
  const [drawerName, setDrawerName] = useState(
    cashDrawers[0]?.name || 'الصندوق الرئيسي'
  );
  const [paidTo, setPaidTo] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [createVoucher, setCreateVoucher] = useState(true);
  const [filterCat, setFilterCat] = useState<'all' | ExpenseCategoryKey>('all');

  const totalExpensesYER = useMemo(
    () => operatingExpenses.reduce((s, e) => s + e.amountYER, 0),
    [operatingExpenses]
  );

  const filteredExpenses = useMemo(
    () =>
      filterCat === 'all'
        ? operatingExpenses
        : operatingExpenses.filter((e) => e.category === filterCat),
    [filterCat, operatingExpenses]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmt = parseFloat(amount) || 0;
    if (!title.trim() || numAmt <= 0) {
      onNotify('يرجى كتابة بيان المصروف وإدخال مبلغ صحيح.');
      return;
    }
    const currObj = currencies.find((c) => c.code === currCode);
    const rate = getCurrencyRateInYER(currCode);
    const catMeta = EXPENSE_CATEGORIES.find((c) => c.key === category) || EXPENSE_CATEGORIES[0];

    const created = addOperatingExpense({
      date,
      category,
      categoryLabel: catMeta.label,
      title: title.trim(),
      amount: numAmt,
      currencyCode: currCode,
      currencySymbol: currObj?.symbol || currCode,
      exchangeRate: rate,
      amountYER: Math.round(numAmt * rate * 100) / 100,
      drawerName,
      paidTo: paidTo.trim() || undefined,
      notes: notes.trim() || undefined,
      createVoucher,
    });

    setTitle('');
    setAmount('');
    setPaidTo('');
    setNotes('');
    onNotify(
      created.voucherNumber
        ? `تم تسجيل المصروف وإصدار سند صرف ${created.voucherNumber}.`
        : 'تم تسجيل المصروف بنجاح.'
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-rose-600 dark:text-rose-400" />
            <span>دفتر المصروفات اليومية والبنود التشغيلية</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            توثيق المصروفات بالعملات الثلاث وربطها مباشرة بالصندوق وسندات الصرف والأرباح
          </p>
        </div>
        <div className="text-left">
          <div className="text-[11px] text-slate-400">إجمالي المصروفات المسجلة</div>
          <div className="text-sm font-black text-rose-600 dark:text-rose-400 tabular-nums">
            {formatCurrency(totalExpensesYER)}
          </div>
        </div>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            تصنيف المصروف
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ExpenseCategoryKey)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold"
          >
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            بيان المصروف *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً: إيجار المحل لشهر مايو..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            المبلغ والعملة *
          </label>
          <div className="flex gap-1.5">
            <input
              type="number"
              min="0"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
            />
            <select
              value={currCode}
              onChange={(e) => setCurrCode(e.target.value as CurrencyCode)}
              className="px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold shrink-0"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            خصم من الخزينة / الصندوق
          </label>
          <select
            value={drawerName}
            onChange={(e) => setDrawerName(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          >
            {cashDrawers.length === 0 ? (
              <option value="الصندوق الرئيسي">الصندوق الرئيسي</option>
            ) : (
              cashDrawers.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            المستفيد / الجهة
          </label>
          <input
            type="text"
            value={paidTo}
            onChange={(e) => setPaidTo(e.target.value)}
            placeholder="اسم المؤجر أو الفني..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            التاريخ
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
          />
        </div>

        <div className="flex items-end">
          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300 pb-2">
            <input
              type="checkbox"
              checked={createVoucher}
              onChange={(e) => setCreateVoucher(e.target.checked)}
              className="w-4 h-4 accent-teal-600 rounded"
            />
            <span>إصدار سند صرف وخصم من الصندوق</span>
          </label>
        </div>

        <div className="flex items-end justify-end">
          <button
            type="submit"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold shadow-xs cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل المصروف</span>
          </button>
        </div>
      </form>

      {/* Filter Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setFilterCat('all')}
          className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
            filterCat === 'all'
              ? 'bg-slate-900 dark:bg-teal-600 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
          }`}
        >
          الكل ({operatingExpenses.length})
        </button>
        {EXPENSE_CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setFilterCat(c.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              filterCat === c.key
                ? 'bg-slate-900 dark:bg-teal-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {/* Table */}
      {filteredExpenses.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          لا توجد مصروفات مسجلة في هذا التصنيف حالياً. أضف أول مصروف تشغيلي من النموذج أعلاه.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 font-bold">التاريخ</th>
                <th className="p-3 font-bold">البيان والتصنيف</th>
                <th className="p-3 font-bold">المبلغ المدفوع</th>
                <th className="p-3 font-bold">المعادل بالأساس</th>
                <th className="p-3 font-bold">الخزينة / السند</th>
                <th className="p-3 font-bold text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredExpenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="p-3 font-mono tabular-nums text-slate-600 dark:text-slate-400">
                    {exp.date}
                  </td>
                  <td className="p-3">
                    <div className="font-bold text-slate-900 dark:text-white">{exp.title}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {exp.categoryLabel}
                      {exp.paidTo ? ` · المستفيد: ${exp.paidTo}` : ''}
                    </div>
                  </td>
                  <td className="p-3 font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    {exp.amount.toLocaleString()} {exp.currencySymbol}
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(exp.amountYER)}
                  </td>
                  <td className="p-3 text-slate-600 dark:text-slate-300">
                    {exp.drawerName}
                    {exp.voucherNumber ? ` · ${exp.voucherNumber}` : ''}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        deleteOperatingExpense(exp.id);
                        onNotify('تم حذف المصروف وعكس أثره من الخزينة والسند.');
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      title="حذف المصروف"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. شؤون الموظفين والرواتب والعمولات التلقائية                              */
/* -------------------------------------------------------------------------- */
export const PayrollAndStaffPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const {
    employees,
    addEmployee,
    updateEmployee,
    deleteEmployee,
    payEmployeeSalary,
    invoices,
    custodyRecords,
    currencies,
    getCurrencyRateInYER,
    cashDrawers,
    formatCurrency,
  } = useApp();

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('بائع / كاشير');
  const [phone, setPhone] = useState('');
  const [baseSalary, setBaseSalary] = useState('');
  const [currCode, setCurrCode] = useState<CurrencyCode>('YER');
  const [commissionPercent, setCommissionPercent] = useState('0');
  const [drawerName, setDrawerName] = useState(
    cashDrawers[0]?.name || 'الصندوق الرئيسي'
  );
  const [bonusMap, setBonusMap] = useState<Record<string, string>>({});
  const [deductMap, setDeductMap] = useState<Record<string, string>>({});

  const computeEmployeeStats = (emp: EmployeeProfile) => {
    const rate = getCurrencyRateInYER(emp.currencyCode || 'YER');
    const baseYER = Math.round(emp.baseSalary * rate * 100) / 100;

    // Auto-calculate sales attributed to this employee (via salesRep)
    const normalizedEmp = emp.name.trim().toLowerCase();
    const repInvoices = invoices.filter(
      (inv) =>
        inv.type === 'sale' &&
        !inv.isReturn &&
        (inv.salesRep || '').trim().toLowerCase() === normalizedEmp
    );
    const totalSalesYER = repInvoices.reduce(
      (s, inv) => s + (inv.baseNetAmount ?? inv.netAmount ?? inv.totalAmount),
      0
    );
    const earnedCommissionYER =
      Math.round(totalSalesYER * ((emp.commissionPercent || 0) / 100) * 100) / 100;

    const openAdvancesYER = custodyRecords
      .filter(
        (c) =>
          c.status !== 'settled' &&
          c.employeeName.trim().toLowerCase() === normalizedEmp
      )
      .reduce((s, c) => s + Math.max(0, c.amountYER - c.settledAmountYER), 0);

    return { baseYER, repInvoicesCount: repInvoices.length, totalSalesYER, earnedCommissionYER, openAdvancesYER };
  };

  const handleCreateEmployee = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      onNotify('يرجى إدخال اسم الموظف.');
      return;
    }
    addEmployee({
      name: name.trim(),
      roleTitle: roleTitle.trim() || 'موظف',
      phone: phone.trim() || undefined,
      baseSalary: Math.max(0, parseFloat(baseSalary) || 0),
      currencyCode: currCode,
      commissionPercent: Math.max(0, parseFloat(commissionPercent) || 0),
      status: 'active',
      hireDate: new Date().toISOString().split('T')[0],
    });
    setName('');
    setPhone('');
    setBaseSalary('');
    setCommissionPercent('0');
    onNotify('تم تسجيل الموظف في كشف الرواتب والعمولات بنجاح.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>شؤون الموظفين والرواتب والعمولات</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            احتساب آلي لعمولات المبيعات وخصم السلف المفتوحة وصرف الراتب بسند رسمي من الصندوق
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500">صندوق الصرف:</span>
          <select
            value={drawerName}
            onChange={(e) => setDrawerName(e.target.value)}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
          >
            {cashDrawers.length === 0 ? (
              <option value="الصندوق الرئيسي">الصندوق الرئيسي</option>
            ) : (
              cashDrawers.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Add Employee Form */}
      <form
        onSubmit={handleCreateEmployee}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            اسم الموظف *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="الاسم الكامل..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            المسمى الوظيفي
          </label>
          <input
            type="text"
            value={roleTitle}
            onChange={(e) => setRoleTitle(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            الهاتف
          </label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="77xxxxxxx"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            الراتب الأساسي والعملة
          </label>
          <div className="flex gap-1">
            <input
              type="number"
              min="0"
              value={baseSalary}
              onChange={(e) => setBaseSalary(e.target.value)}
              placeholder="0"
              className="w-full px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
            />
            <select
              value={currCode}
              onChange={(e) => setCurrCode(e.target.value as CurrencyCode)}
              className="px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
            >
              {currencies.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            عمولة المبيعات (%)
          </label>
          <input
            type="number"
            min="0"
            max="100"
            step="0.5"
            value={commissionPercent}
            onChange={(e) => setCommissionPercent(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة موظف</span>
          </button>
        </div>
      </form>

      {employees.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          قائمة الموظفين فارغة حالياً. أضف موظفيك أو مندوبي المبيعات لمتابعة رواتبهم وعمولاتهم تلقائياً.
        </div>
      ) : (
        <div className="space-y-3">
          {employees.map((emp) => {
            const st = computeEmployeeStats(emp);
            const bonus = parseFloat(bonusMap[emp.id] || '0') || 0;
            const deduct = parseFloat(deductMap[emp.id] || '0') || 0;
            const netYER = Math.max(0, st.baseYER + st.earnedCommissionYER + bonus - deduct);

            return (
              <div
                key={emp.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        {emp.name}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        · {emp.roleTitle}
                      </span>
                      {emp.phone && (
                        <span className="text-xs font-mono text-slate-500 tabular-nums">
                          · {emp.phone}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      فواتير المبيعات باسمه: {st.repInvoicesCount} ({formatCurrency(st.totalSalesYER)}) · سلف وعهد مفتوحة: {formatCurrency(st.openAdvancesYER)}
                      {emp.lastPaidDate ? ` · آخر صرف: ${emp.lastPaidDate}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        updateEmployee({
                          ...emp,
                          status: emp.status === 'active' ? 'inactive' : 'active',
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                        emp.status === 'active'
                          ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                      }`}
                    >
                      {emp.status === 'active' ? 'على رأس العمل' : 'موقوف'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        deleteEmployee(emp.id);
                        onNotify(`تم حذف ملف الموظف ${emp.name}.`);
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs items-end">
                  <div>
                    <span className="text-[11px] text-slate-400 block">الراتب الأساسي</span>
                    <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(st.baseYER)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">
                      عمولة ({emp.commissionPercent}%)
                    </span>
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {formatCurrency(st.earnedCommissionYER)}
                    </span>
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">حافز إضافي (ر.ي)</label>
                    <input
                      type="number"
                      min="0"
                      value={bonusMap[emp.id] || ''}
                      onChange={(e) =>
                        setBonusMap((p) => ({ ...p, [emp.id]: e.target.value }))
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-500 block mb-1">خصم / سلفة (ر.ي)</label>
                    <input
                      type="number"
                      min="0"
                      value={deductMap[emp.id] || ''}
                      onChange={(e) =>
                        setDeductMap((p) => ({ ...p, [emp.id]: e.target.value }))
                      }
                      placeholder="0"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular-nums"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-400 block">الصافي المستحق</span>
                    <span className="font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
                      {formatCurrency(netYER)}
                    </span>
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        const res = payEmployeeSalary({
                          employeeId: emp.id,
                          commissionsYER: st.earnedCommissionYER,
                          bonusYER: bonus,
                          deductionsYER: deduct,
                          drawerName,
                        });
                        onNotify(res.message);
                        if (res.ok) {
                          setBonusMap((p) => ({ ...p, [emp.id]: '' }));
                          setDeductMap((p) => ({ ...p, [emp.id]: '' }));
                        }
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>صرف بسند</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. مركز المصارفة وتحويل العملات بين الصناديق                               */
/* -------------------------------------------------------------------------- */
export const FxExchangeDeskPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const {
    currencies,
    cashDrawers,
    fxConversions,
    recordFxConversion,
    deleteFxConversion,
    getCurrencyRateInYER,
    formatCurrency,
  } = useApp();

  const [fromCurr, setFromCurr] = useState<CurrencyCode>('USD');
  const [toCurr, setToCurr] = useState<CurrencyCode>('YER');
  const [fromDrawerId, setFromDrawerId] = useState(cashDrawers[0]?.id || '');
  const [toDrawerId, setToDrawerId] = useState(cashDrawers[0]?.id || '');
  const [fromAmount, setFromAmount] = useState('');
  const [customRate, setCustomRate] = useState(() =>
    String(getCurrencyRateInYER('USD') / Math.max(0.0001, getCurrencyRateInYER('YER')))
  );
  const [notes, setNotes] = useState('');

  const suggestedRate = useMemo(() => {
    const f = getCurrencyRateInYER(fromCurr);
    const t = getCurrencyRateInYER(toCurr);
    return t > 0 ? Math.round((f / t) * 10000) / 10000 : 1;
  }, [fromCurr, toCurr, getCurrencyRateInYER]);

  const previewToAmount = useMemo(() => {
    const amt = parseFloat(fromAmount) || 0;
    const rate = parseFloat(customRate) || suggestedRate;
    return Math.round(amt * rate * 100) / 100;
  }, [fromAmount, customRate, suggestedRate]);

  const handleCurrChange = (nextFrom: CurrencyCode, nextTo: CurrencyCode) => {
    setFromCurr(nextFrom);
    setToCurr(nextTo);
    const f = getCurrencyRateInYER(nextFrom);
    const t = getCurrencyRateInYER(nextTo);
    if (t > 0) setCustomRate(String(Math.round((f / t) * 10000) / 10000));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = recordFxConversion({
      fromDrawerId: fromDrawerId || undefined,
      toDrawerId: toDrawerId || undefined,
      fromCurrencyCode: fromCurr,
      toCurrencyCode: toCurr,
      fromAmount: parseFloat(fromAmount) || 0,
      exchangeRate: parseFloat(customRate) || suggestedRate,
      notes: notes.trim() || undefined,
    });
    onNotify(res.message);
    if (res.ok) {
      setFromAmount('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ArrowLeftRight className="w-5 h-5 text-sky-600 dark:text-sky-400" />
            <span>مركز المصارفة وتحويل العملات بين الصناديق</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تبديل النقدية بين اليمني والسعودي والدولار وتحديث أرصدة الخزائن مع قيد محاسبي آلي
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            من عملة
          </label>
          <select
            value={fromCurr}
            onChange={(e) => handleCurrChange(e.target.value as CurrencyCode, toCurr)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
          >
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            إلى عملة
          </label>
          <select
            value={toCurr}
            onChange={(e) => handleCurrChange(fromCurr, e.target.value as CurrencyCode)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold text-slate-900 dark:text-white"
          >
            {currencies.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name} ({c.code})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            المبلغ المصروف ({fromCurr})
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={fromAmount}
            onChange={(e) => setFromAmount(e.target.value)}
            placeholder="0.00"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-bold"
          />
        </div>

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            سعر الصرف (الافتراضي: {suggestedRate})
          </label>
          <input
            type="number"
            min="0"
            step="any"
            value={customRate}
            onChange={(e) => setCustomRate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums font-bold"
          />
        </div>

        {cashDrawers.length > 0 && (
          <>
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                خزينة الخصم
              </label>
              <select
                value={fromDrawerId}
                onChange={(e) => setFromDrawerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {cashDrawers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                خزينة الإيداع
              </label>
              <select
                value={toDrawerId}
                onChange={(e) => setToDrawerId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                {cashDrawers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            البيان / الصراف
          </label>
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="مصارفة يومية..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex flex-col justify-end gap-1.5">
          <div className="text-[11px] font-bold text-sky-700 dark:text-sky-300 tabular-nums">
            المستلم الفعلي: {previewToAmount.toLocaleString()} {toCurr}
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <DollarSign className="w-4 h-4" />
            <span>اعتماد المصارفة</span>
          </button>
        </div>
      </form>

      {fxConversions.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          لم يتم تنفيذ عمليات مصارفة داخلية بعد.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 font-bold">المرجع والتاريخ</th>
                <th className="p-3 font-bold">المصروف</th>
                <th className="p-3 font-bold">سعر الصرف</th>
                <th className="p-3 font-bold">المستلم</th>
                <th className="p-3 font-bold">القيمة بالأساس</th>
                <th className="p-3 font-bold text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {fxConversions.map((fx) => (
                <tr key={fx.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="p-3 font-mono tabular-nums">
                    <div className="font-bold text-slate-900 dark:text-white">{fx.referenceNumber}</div>
                    <div className="text-[11px] text-slate-500">{fx.date}</div>
                  </td>
                  <td className="p-3 font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                    {fx.fromAmount.toLocaleString()} {fx.fromCurrencyCode}
                  </td>
                  <td className="p-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    {fx.exchangeRate}
                  </td>
                  <td className="p-3 font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {fx.toAmount.toLocaleString()} {fx.toCurrencyCode}
                  </td>
                  <td className="p-3 font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums">
                    {formatCurrency(fx.toValueYER)}
                  </td>
                  <td className="p-3 text-center">
                    <button
                      type="button"
                      onClick={() => {
                        deleteFxConversion(fx.id);
                        onNotify('تم حذف سجل المصارفة من الأرشيف.');
                      }}
                      className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 7. مراقبة الديون وأعمار الذمم والمطالبة عبر واتساب                        */
/* -------------------------------------------------------------------------- */
export const DebtAgingCenterPanel: React.FC = () => {
  const { accounts, invoices, storeSettings, formatCurrency, openModal } = useApp();
  const [partyFilter, setPartyFilter] = useState<'customers' | 'suppliers'>('customers');

  const agingRows = useMemo(() => {
    const todayMs = Date.now();
    const targetAccounts = accounts.filter((a) =>
      partyFilter === 'customers' ? a.type === 'customer' && a.balance < 0 : a.type === 'supplier' && a.balance > 0
    );

    return targetAccounts
      .map((acc) => {
        const debtAmountYER = Math.abs(acc.balance);
        const partyInvoices = invoices
          .filter(
            (inv) =>
              inv.partyName === acc.name &&
              (inv.remainingAmount || 0) > 0 &&
              (partyFilter === 'customers' ? inv.type === 'sale' : inv.type === 'purchase')
          )
          .sort((a, b) => (a.date > b.date ? 1 : -1));

        const oldestDateStr = partyInvoices[0]?.date;
        const ageDays = oldestDateStr
          ? Math.max(0, Math.floor((todayMs - new Date(oldestDateStr).getTime()) / (1000 * 60 * 60 * 24)))
          : 0;

        const bucket: '0_30' | '31_60' | '61_90' | '90_plus' =
          ageDays <= 30 ? '0_30' : ageDays <= 60 ? '31_60' : ageDays <= 90 ? '61_90' : '90_plus';

        return {
          account: acc,
          debtAmountYER,
          oldestDateStr: oldestDateStr || 'رصيد حالي',
          ageDays,
          bucket,
          openInvoicesCount: partyInvoices.length,
        };
      })
      .sort((a, b) => b.ageDays - a.ageDays || b.debtAmountYER - a.debtAmountYER);
  }, [accounts, invoices, partyFilter]);

  const totals = useMemo(() => {
    return agingRows.reduce(
      (acc, r) => {
        acc[r.bucket] += r.debtAmountYER;
        acc.total += r.debtAmountYER;
        return acc;
      },
      { '0_30': 0, '31_60': 0, '61_90': 0, '90_plus': 0, total: 0 }
    );
  }, [agingRows]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>مراقبة الديون وأعمار الذمم والمطالبة الفورية</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تصنيف الديون حسب العمر (0-30 / 31-60 / 61-90 / +90 يوماً) مع إشعار واتساب وتحصيل مباشر
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setPartyFilter('customers')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap ${
              partyFilter === 'customers'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            ديون العملاء (لنا)
          </button>
          <button
            type="button"
            onClick={() => setPartyFilter('suppliers')}
            className={`px-3 py-1.5 rounded-lg cursor-pointer whitespace-nowrap ${
              partyFilter === 'suppliers'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            مستحقات الموردين (علينا)
          </button>
        </div>
      </div>

      {/* 4 Aging Buckets Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">جاري (0 – 30 يوم)</div>
          <div className="text-sm font-black text-emerald-600 dark:text-emerald-400 mt-1 tabular-nums">
            {formatCurrency(totals['0_30'])}
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">متأخر (31 – 60 يوم)</div>
          <div className="text-sm font-black text-amber-600 dark:text-amber-400 mt-1 tabular-nums">
            {formatCurrency(totals['31_60'])}
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">حرج (61 – 90 يوم)</div>
          <div className="text-sm font-black text-orange-600 dark:text-orange-400 mt-1 tabular-nums">
            {formatCurrency(totals['61_90'])}
          </div>
        </div>
        <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="text-[11px] font-bold text-slate-500">تجاوز 90 يوماً</div>
          <div className="text-sm font-black text-rose-600 dark:text-rose-400 mt-1 tabular-nums">
            {formatCurrency(totals['90_plus'])}
          </div>
        </div>
      </div>

      {agingRows.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          لا توجد ذمم مفتوحة حالياً في هذه الفئة — الحسابات متزنة تماماً.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 font-bold">الاسم</th>
                <th className="p-3 font-bold">المبلغ المستحق</th>
                <th className="p-3 font-bold">عمر أقدم دين</th>
                <th className="p-3 font-bold">التصنيف</th>
                <th className="p-3 font-bold">إجراءات المتابعة والتحصيل</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {agingRows.map(({ account, debtAmountYER, ageDays, oldestDateStr, bucket }) => {
                const msg =
                  partyFilter === 'customers'
                    ? `الأخ الكريم ${account.name}، نود تذكيركم بلطف بوجود رصيد مستحق بقيمة ${formatCurrency(debtAmountYER)}. نشكر تعاونكم الدائم.`
                    : `الأخ الكريم ${account.name}، بخصوص مطابقة رصيد حسابكم البالغ ${formatCurrency(debtAmountYER)}.`;

                const waHref = buildWhatsappShareHref(
                  {
                    title: partyFilter === 'customers' ? 'تذكير برصيد مستحق' : 'مطابقة رصيد حساب',
                    subtitle: account.name,
                    storeName: storeSettings.storeName || 'تاجر سوفت',
                    summaryRows: [
                      { label: 'الطرف', value: account.name },
                      { label: 'المبلغ المستحق', value: formatCurrency(debtAmountYER) },
                      { label: 'عمر أقدم دين', value: `${ageDays} يوم (${oldestDateStr})` },
                    ],
                    footerNote: msg,
                  },
                  account.phone
                );

                return (
                  <tr key={account.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3">
                      <div className="font-bold text-slate-900 dark:text-white">{account.name}</div>
                      <div className="text-[11px] text-slate-500 tabular-nums">
                        {account.phone || 'بدون هاتف مسجل'}
                      </div>
                    </td>
                    <td className="p-3 font-mono font-black text-slate-900 dark:text-white tabular-nums">
                      {formatCurrency(debtAmountYER)}
                    </td>
                    <td className="p-3 tabular-nums text-slate-600 dark:text-slate-300">
                      {ageDays} يوم ({oldestDateStr})
                    </td>
                    <td className="p-3 font-bold">
                      {bucket === '90_plus' ? (
                        <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          متأخر جداً (+90)
                        </span>
                      ) : bucket === '61_90' ? (
                        <span className="text-orange-600 dark:text-orange-400">حرج (61-90)</span>
                      ) : bucket === '31_60' ? (
                        <span className="text-amber-600 dark:text-amber-400">متأخر (31-60)</span>
                      ) : (
                        <span className="text-emerald-600 dark:text-emerald-400">حديث (0-30)</span>
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold whitespace-nowrap"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>واتساب</span>
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            openModal('newVoucher', {
                              type: partyFilter === 'customers' ? 'receipt' : 'payment',
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 dark:bg-teal-950/50 text-teal-700 dark:text-teal-300 border border-teal-200 dark:border-teal-800 font-bold cursor-pointer whitespace-nowrap"
                        >
                          <Wallet className="w-3.5 h-3.5" />
                          <span>{partyFilter === 'customers' ? 'سند قبض' : 'سند صرف'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openModal('customerStatement', account)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-bold cursor-pointer whitespace-nowrap"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>كشف حساب</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
