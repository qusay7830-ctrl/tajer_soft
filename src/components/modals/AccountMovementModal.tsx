import React, { useState, useMemo } from 'react';
import {
  X,
  Printer,
  Calendar,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  Search,
  Filter,
  Download,
  Building2,
  ChevronDown,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface AccountMovementModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialAccountName?: string;
}

export const AccountMovementModal: React.FC<AccountMovementModalProps> = ({
  isOpen,
  onClose,
  initialAccountName = 'الصندوق النقدي الرئيسي',
}) => {
  const { cashDrawers, vouchers, invoices, convertToBaseYER, storeSettings } = useApp();

  const [selectedBoxId, setSelectedBoxId] = useState<string>(cashDrawers[0]?.id || 'all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | 'week' | 'month'>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const selectedDrawer = useMemo(
    () => cashDrawers.find((d) => d.id === selectedBoxId) || cashDrawers[0],
    [cashDrawers, selectedBoxId]
  );

  const previousBalance =
    selectedBoxId === 'all'
      ? cashDrawers.reduce((sum, d) => sum + (d.openingBalance || 0), 0)
      : selectedDrawer?.openingBalance || 0;

  const cashMovements = useMemo(() => {
    const items: Array<{
      id: string;
      date: string;
      time?: string;
      type: string;
      refNo: string;
      inAmount: number;
      outAmount: number;
      notes: string;
    }> = [];

    vouchers.forEach((v) => {
      if (selectedBoxId !== 'all' && selectedDrawer && v.sourceAccount && v.sourceAccount !== selectedDrawer.name) {
        return;
      }
      const amtYER = convertToBaseYER(v.amount, v.currencyCode || 'YER');
      items.push({
        id: `v-${v.id}`,
        date: v.date,
        time: (v as any).time || (v.createdAt ? v.createdAt.slice(11, 16) : '12:00'),
        type: v.type === 'receipt' ? `سند قبض (${v.partyName})` : `سند صرف (${v.partyName})`,
        refNo: v.voucherNumber,
        inAmount: v.type === 'receipt' ? amtYER : 0,
        outAmount: v.type === 'payment' ? amtYER : 0,
        notes: v.notes || v.sourceAccount || 'حركة سند نقدي',
      });
    });

    invoices.forEach((inv) => {
      const paidYER = convertToBaseYER(
        inv.paidAmount ?? (inv.paymentMethod === 'cash' ? inv.netAmount ?? inv.totalAmount : 0),
        inv.currencyCode || 'YER',
        inv.exchangeRate
      );
      if (paidYER <= 0) return;
      const isSale = inv.type === 'sale';
      const isIn = (isSale && !inv.isReturn) || (!isSale && inv.isReturn);
      items.push({
        id: `inv-${inv.id}`,
        date: inv.date,
        time: (inv as any).time || (inv.createdAt ? inv.createdAt.slice(11, 16) : '12:00'),
        type: `${isSale ? (inv.isReturn ? 'مرتجع مبيعات نقدي' : 'تحصيل فاتورة بيع') : (inv.isReturn ? 'مرتجع مشتريات نقدي' : 'سداد فاتورة شراء')} (${inv.partyName})`,
        refNo: inv.invoiceNumber,
        inAmount: isIn ? paidYER : 0,
        outAmount: !isIn ? paidYER : 0,
        notes: inv.notes || 'حركة فاتورة نقدية',
      });
    });

    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [vouchers, invoices, selectedBoxId, selectedDrawer, convertToBaseYER]);

  const processedRows = useMemo(() => {
    let currentRunning = previousBalance;
    return cashMovements.map((item) => {
      currentRunning = currentRunning + item.inAmount - item.outAmount;
      return {
        ...item,
        runningBalance: currentRunning,
      };
    });
  }, [cashMovements, previousBalance]);

  const todayIso = new Date().toISOString().split('T')[0];

  const filteredRows = useMemo(() => {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    const weekAgoIso = weekAgo.toISOString().split('T')[0];
    const monthPrefix = todayIso.slice(0, 7);

    return processedRows.filter((row) => {
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const match =
          row.notes.toLowerCase().includes(q) ||
          row.type.toLowerCase().includes(q) ||
          row.refNo.toLowerCase().includes(q);
        if (!match) return false;
      }

      if (dateFilter === 'today') return row.date === todayIso;
      if (dateFilter === 'week') return row.date >= weekAgoIso;
      if (dateFilter === 'month') return row.date.startsWith(monthPrefix);
      return true;
    });
  }, [processedRows, searchTerm, dateFilter, todayIso]);

  if (!isOpen) return null;

  const totalIn = filteredRows.reduce((a, b) => a + b.inAmount, 0);
  const totalOut = filteredRows.reduce((a, b) => a + b.outAmount, 0);
  const finalBalance = previousBalance + totalIn - totalOut;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold shadow-xs">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  شاشة حركة الصندوق / الحسابات (Account Movement)
                </h3>
                <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-2 py-0.5 rounded-md">
                  الخزينة النقدية (يمني)
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                كشف حركة المقبوضات والمدفوعات والرصيد التراكمي للحساب
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg flex items-center gap-1.5 cursor-pointer hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة الكشف</span>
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
          {/* Top Info Bar with Previous Balance */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
            {/* 1. الصندوق المختار */}
            <div>
              <span className="text-slate-400 text-[10px] block font-semibold mb-1">
                الصندوق / الحساب المالي:
              </span>
              {cashDrawers.length > 0 ? (
                <select
                  value={selectedBoxId}
                  onChange={(e) => setSelectedBoxId(e.target.value)}
                  className="w-full text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
                >
                  <option value="all">جميع الخزائن ({cashDrawers.length})</option>
                  {cashDrawers.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              ) : (
                <div className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-amber-600" />
                  <span>{initialAccountName}</span>
                </div>
              )}
              <span className="text-[11px] text-slate-400 font-mono block mt-1">
                كود الحساب: 10101 · يمني
              </span>
            </div>

            {/* 2. الرصيد الافتتاحي السابق */}
            <div className="bg-amber-50 dark:bg-amber-950/40 p-2.5 rounded-lg border border-amber-200/80 dark:border-amber-900/60 flex items-center justify-between">
              <div>
                <span className="text-amber-800 dark:text-amber-300 text-[11px] block font-bold">
                  رصيد افتتاحي / سابق:
                </span>
                <span className="text-[10px] text-slate-400">الرصيد الافتتاحي للخزينة</span>
              </div>
              <div className="text-left font-mono font-black text-base text-amber-700 dark:text-amber-300 tabular-nums">
                {previousBalance.toLocaleString('en-US')} <span className="text-xs font-sans">يمني</span>
              </div>
            </div>

            {/* 3. الرصيد الحالي المتوقع */}
            <div className="bg-emerald-50 dark:bg-emerald-950/40 p-2.5 rounded-lg border border-emerald-200/80 dark:border-emerald-900/60 flex items-center justify-between">
              <div>
                <span className="text-emerald-800 dark:text-emerald-300 text-[11px] block font-bold">
                  الرصيد النهائي الحالي:
                </span>
                <span className="text-[10px] text-slate-400">صافي السيولة النقدية المتوفرة</span>
              </div>
              <div className="text-left font-mono font-black text-base text-emerald-700 dark:text-emerald-300 tabular-nums">
                {finalBalance.toLocaleString('en-US')} <span className="text-xs font-sans">يمني</span>
              </div>
            </div>
          </div>

          {/* Search & Quick Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="بحث في الملاحظات أو رقم السند..."
                className="w-full text-xs pr-8 pl-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
              />
            </div>
            <span className="text-[11px] text-slate-400">
              عدد الحركات المعروضة: <strong>{filteredRows.length}</strong> حركة
            </span>
          </div>

          {/* Movements Table */}
          {/* العرض: جدول يعرض تاريخ الحركة، المبلغ، الملاحظات، والرصيد النهائي */}
          <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
                    <th className="py-2.5 px-3">تاريخ الحركة</th>
                    <th className="py-2.5 px-3">نوع الحركة والسند</th>
                    <th className="py-2.5 px-3 text-center font-mono">رقم السند</th>
                    <th className="py-2.5 px-3 text-left text-emerald-600 dark:text-emerald-400">
                      المبلغ (وارد +)
                    </th>
                    <th className="py-2.5 px-3 text-left text-rose-600 dark:text-rose-400">
                      المبلغ (منصرف -)
                    </th>
                    <th className="py-2.5 px-3">الملاحظات والبيان</th>
                    <th className="py-2.5 px-3 text-left font-mono font-bold">الرصيد النهائي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr className="bg-amber-50/50 dark:bg-amber-950/20 font-semibold text-amber-900 dark:text-amber-200">
                    <td className="py-2.5 px-3 font-mono text-slate-500">افتتاحي</td>
                    <td className="py-2.5 px-3 font-bold">الرصيد الافتتاحي للصندوق</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-400">-</td>
                    <td className="py-2.5 px-3 text-left font-mono font-bold text-emerald-600 tabular-nums">
                      {previousBalance.toLocaleString('en-US')}
                    </td>
                    <td className="py-2.5 px-3 text-left font-mono text-slate-400">-</td>
                    <td className="py-2.5 px-3 text-slate-500">رصيد بداية النشاط المسجل في الخزينة</td>
                    <td className="py-2.5 px-3 text-left font-mono font-black text-amber-700 dark:text-amber-300 tabular-nums">
                      {previousBalance.toLocaleString('en-US')} يمني
                    </td>
                  </tr>

                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        لا توجد حركات قبض أو صرف نقدية مسجلة حتى الآن.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-2.5 px-3 font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                          <span>{row.date}</span>
                          {storeSettings.showTimeInAccountStatement !== false && (
                            <span className="text-[10px] text-slate-400 block sm:inline sm:mr-1 font-normal">
                              {row.time || '12:00'}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-900 dark:text-white">
                          {row.type}
                        </td>
                        <td className="py-2.5 px-3 text-center font-mono font-bold text-slate-500">
                          {row.refNo}
                        </td>
                        <td className="py-2.5 px-3 text-left font-mono font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {row.inAmount > 0 ? `+${row.inAmount.toLocaleString('en-US')}` : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-left font-mono font-bold text-rose-600 dark:text-rose-400 tabular-nums">
                          {row.outAmount > 0 ? `-${row.outAmount.toLocaleString('en-US')}` : '-'}
                        </td>
                        <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">
                          {row.notes}
                        </td>
                        <td className="py-2.5 px-3 text-left font-mono font-black text-slate-900 dark:text-white tabular-nums text-sm">
                          {row.runningBalance.toLocaleString('en-US')}{' '}
                          <span className="text-[10px] font-sans font-normal text-slate-400">يمني</span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* ======================================================== */}
        {/* الشريط السفلي: إمكانية تصفح التواريخ من الشريط السفلي     */}
        {/* ملخص الموقف المالي: إجمالي الوارد | المنصرف | الرصيد     */}
        {/* ======================================================== */}
        <div className="p-4 bg-slate-900 text-white flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0">
          {/* تصفح التواريخ من الشريط السفلي */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            <span className="text-xs text-slate-400 font-bold whitespace-nowrap ml-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-amber-500" />
              <span>تصفح التواريخ:</span>
            </span>
            <button
              type="button"
              onClick={() => setDateFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                dateFilter === 'all'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
              }`}
            >
              كافة التواريخ
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('today')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                dateFilter === 'today'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
              }`}
            >
              اليوم
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('week')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                dateFilter === 'week'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
              }`}
            >
              آخر 7 أيام
            </button>
            <button
              type="button"
              onClick={() => setDateFilter('month')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                dateFilter === 'month'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-750'
              }`}
            >
              هذا الشهر
            </button>
          </div>

          {/* ملخص الأرقام والموقف المالي */}
          <div className="flex items-center gap-3 text-xs font-mono">
            <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="text-slate-400 text-[10px] block font-sans">إجمالي المقبوضات:</span>
              <span className="font-bold text-emerald-400 text-sm tabular-nums">
                +{totalIn.toLocaleString('en-US')} يمني
              </span>
            </div>

            <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700">
              <span className="text-slate-400 text-[10px] block font-sans">إجمالي المدفوعات:</span>
              <span className="font-bold text-rose-400 text-sm tabular-nums">
                -{totalOut.toLocaleString('en-US')} يمني
              </span>
            </div>

            <div className="bg-amber-950/90 px-3.5 py-1.5 rounded-lg border border-amber-700 shadow-md">
              <span className="text-amber-300 text-[10px] block font-sans font-bold">
                الرصيد النهائي:
              </span>
              <span className="font-black text-amber-400 text-base tabular-nums">
                {finalBalance.toLocaleString('en-US')} يمني
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
