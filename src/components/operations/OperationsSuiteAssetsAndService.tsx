import React, { useMemo, useState } from 'react';
import {
  Building2,
  Plus,
  Trash2,
  Wrench,
  CheckCircle2,
  ClipboardCheck,
  Wallet,
  Check,
  Circle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CommercialTaskCategory,
  FixedAssetCategory,
  ServiceTicketStatus,
} from '../../types';

const ASSET_CATEGORIES: Array<{ key: FixedAssetCategory; label: string }> = [
  { key: 'equipment', label: 'معدات وآلات المحل' },
  { key: 'computers', label: 'أجهزة كمبيوتر وكاشير' },
  { key: 'cooling', label: 'ثلاجات وتبريد' },
  { key: 'furniture', label: 'أثاث ورفوف وديكور' },
  { key: 'vehicles', label: 'سيارات ودراجات توصيل' },
  { key: 'buildings', label: 'عقارات ومباني' },
];

/* -------------------------------------------------------------------------- */
/* 8. إدارة الأصول الثابتة والإهلاك المحاسبي                                */
/* -------------------------------------------------------------------------- */
export const FixedAssetsPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const { fixedAssets, addFixedAsset, deleteFixedAsset, formatCurrency } = useApp();

  const [name, setName] = useState('');
  const [category, setCategory] = useState<FixedAssetCategory>('equipment');
  const [purchaseDate, setPurchaseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [originalCost, setOriginalCost] = useState('');
  const [salvageValue, setSalvageValue] = useState('0');
  const [usefulLifeYears, setUsefulLifeYears] = useState('5');
  const [location, setLocation] = useState('المحل الرئيسي');

  const computeAssetMetrics = (
    cost: number,
    salvage: number,
    lifeYears: number,
    pDate: string
  ) => {
    const depreciable = Math.max(0, cost - salvage);
    const annualDep = lifeYears > 0 ? depreciable / lifeYears : 0;
    const monthlyDep = annualDep / 12;
    const elapsedMonths = Math.max(
      0,
      (Date.now() - new Date(pDate).getTime()) / (1000 * 60 * 60 * 24 * 30.44)
    );
    const accumulated = Math.min(depreciable, monthlyDep * elapsedMonths);
    const netBookValue = Math.max(salvage, cost - accumulated);
    return { annualDep, monthlyDep, accumulated, netBookValue };
  };

  const totals = useMemo(() => {
    return fixedAssets.reduce(
      (acc, a) => {
        const m = computeAssetMetrics(
          a.originalCostYER,
          a.salvageValueYER,
          a.usefulLifeYears,
          a.purchaseDate
        );
        acc.original += a.originalCostYER;
        acc.book += m.netBookValue;
        acc.monthly += m.monthlyDep;
        return acc;
      },
      { original: 0, book: 0, monthly: 0 }
    );
  }, [fixedAssets]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cost = parseFloat(originalCost) || 0;
    if (!name.trim() || cost <= 0) {
      onNotify('يرجى إدخال اسم الأصل وتكلفة الشراء.');
      return;
    }
    addFixedAsset({
      name: name.trim(),
      category,
      purchaseDate,
      originalCostYER: cost,
      salvageValueYER: Math.max(0, parseFloat(salvageValue) || 0),
      usefulLifeYears: Math.max(1, parseFloat(usefulLifeYears) || 5),
      location: location.trim() || undefined,
      status: 'active',
    });
    setName('');
    setOriginalCost('');
    setSalvageValue('0');
    onNotify('تمت إضافة الأصل الثابت وحساب جدول الإهلاك بنجاح.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            <span>سجل الأصول الثابتة والإهلاك المحاسبي</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            توثيق معدات المحل والسيارات وحساب القيمة الدفترية الصافية وقسط الإهلاك الشهري والسنوي
          </p>
        </div>

        <div className="flex flex-wrap gap-4 text-xs tabular-nums">
          <div>
            <span className="text-slate-400 block text-[10px]">التكلفة الأصلية</span>
            <span className="font-black text-slate-900 dark:text-white">
              {formatCurrency(totals.original)}
            </span>
          </div>
          <div>
            <span className="text-slate-400 block text-[10px]">القيمة الدفترية الآن</span>
            <span className="font-black text-indigo-600 dark:text-indigo-400">
              {formatCurrency(totals.book)}
            </span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            اسم الأصل *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="مثلاً: ثلاجة عرض كبيرة..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            التصنيف
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as FixedAssetCategory)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            {ASSET_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            التكلفة الأصلية (ر.ي) *
          </label>
          <input
            type="number"
            min="0"
            value={originalCost}
            onChange={(e) => setOriginalCost(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            العمر الإنتاجي (سنوات)
          </label>
          <input
            type="number"
            min="1"
            value={usefulLifeYears}
            onChange={(e) => setUsefulLifeYears(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            تاريخ الشراء
          </label>
          <input
            type="date"
            value={purchaseDate}
            onChange={(e) => setPurchaseDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            القيمة التخريدية وموقع الأصل
          </label>
          <div className="flex gap-1.5">
            <input
              type="number"
              min="0"
              value={salvageValue}
              onChange={(e) => setSalvageValue(e.target.value)}
              placeholder="0"
              title="القيمة التخريدية المتوقعة (ر.ي)"
              className="w-20 px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
            />
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="الموقع..."
              className="flex-1 min-w-0 px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-6 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>تسجيل الأصل</span>
          </button>
        </div>
      </form>

      {fixedAssets.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          سجل الأصول الثابتة فارغ. أضف ممتلكات المنشأة لحساب الإهلاك والقيمة الدفترية تلقائياً.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300">
              <tr>
                <th className="p-3 font-bold">الأصل</th>
                <th className="p-3 font-bold">تاريخ الشراء</th>
                <th className="p-3 font-bold">التكلفة الأصلية</th>
                <th className="p-3 font-bold">الإهلاك الشهري</th>
                <th className="p-3 font-bold">القيمة الدفترية الصافية</th>
                <th className="p-3 font-bold text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {fixedAssets.map((asset) => {
                const m = computeAssetMetrics(
                  asset.originalCostYER,
                  asset.salvageValueYER,
                  asset.usefulLifeYears,
                  asset.purchaseDate
                );
                const catLabel =
                  ASSET_CATEGORIES.find((c) => c.key === asset.category)?.label || asset.category;

                return (
                  <tr key={asset.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="p-3">
                      <div className="font-bold text-slate-900 dark:text-white">
                        {asset.assetCode} · {asset.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {catLabel} · العمر: {asset.usefulLifeYears} سنوات
                      </div>
                    </td>
                    <td className="p-3 font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {asset.purchaseDate}
                    </td>
                    <td className="p-3 font-mono tabular-nums font-bold">
                      {formatCurrency(asset.originalCostYER)}
                    </td>
                    <td className="p-3 font-mono tabular-nums text-amber-600 dark:text-amber-400">
                      {formatCurrency(m.monthlyDep)}
                    </td>
                    <td className="p-3 font-mono tabular-nums font-black text-indigo-600 dark:text-indigo-400">
                      {formatCurrency(m.netBookValue)}
                    </td>
                    <td className="p-3 text-center">
                      <button
                        type="button"
                        onClick={() => {
                          deleteFixedAsset(asset.id);
                          onNotify('تم حذف الأصل الثابت.');
                        }}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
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

/* -------------------------------------------------------------------------- */
/* 9. تذاكر الصيانة والضمان وخدمة ما بعد البيع                                */
/* -------------------------------------------------------------------------- */
const STATUS_LABELS: Record<ServiceTicketStatus, string> = {
  inspecting: 'قيد الفحص',
  repairing: 'قيد الإصلاح',
  ready: 'جاهز للتسليم',
  delivered: 'تم التسليم',
  cancelled: 'ملغي',
};

export const ServiceTicketsPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const {
    serviceTickets,
    addServiceTicket,
    updateServiceTicket,
    deleteServiceTicket,
    settleServiceTicketPayment,
    cashDrawers,
    formatCurrency,
  } = useApp();

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [deviceName, setDeviceName] = useState('');
  const [serialOrImei, setSerialOrImei] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [warrantyClaim, setWarrantyClaim] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !deviceName.trim() || !issueDescription.trim()) {
      onNotify('يرجى إدخال اسم العميل والجهاز ووصف العطل.');
      return;
    }
    const est = warrantyClaim ? 0 : Math.max(0, parseFloat(estimatedCost) || 0);
    const created = addServiceTicket({
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      deviceName: deviceName.trim(),
      serialOrImei: serialOrImei.trim() || undefined,
      issueDescription: issueDescription.trim(),
      estimatedCostYER: est,
      finalCostYER: est,
      currencyCode: 'YER',
      dueDate,
      status: 'inspecting',
      warrantyClaim,
    });
    setCustomerName('');
    setCustomerPhone('');
    setDeviceName('');
    setSerialOrImei('');
    setIssueDescription('');
    setEstimatedCost('');
    setWarrantyClaim(false);
    onNotify(`تم فتح تذكرة الصيانة ${created.ticketNumber}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Wrench className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            <span>مركز الصيانة والضمان وخدمة ما بعد البيع</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            استلام الأجهزة وتتبع حالة الإصلاح والضمان وتحصيل الأجرة بسند قبض مباشر عند التسليم
          </p>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs"
      >
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            اسم العميل *
          </label>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="اسم صاحب الجهاز..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            هاتف العميل
          </label>
          <input
            type="text"
            value={customerPhone}
            onChange={(e) => setCustomerPhone(e.target.value)}
            placeholder="77xxxxxxx"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            الجهاز / الصنف *
          </label>
          <input
            type="text"
            value={deviceName}
            onChange={(e) => setDeviceName(e.target.value)}
            placeholder="نوع وموديل الجهاز..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            السيريال / IMEI
          </label>
          <input
            type="text"
            value={serialOrImei}
            onChange={(e) => setSerialOrImei(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-mono"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            وصف العطل أو الطلب *
          </label>
          <input
            type="text"
            value={issueDescription}
            onChange={(e) => setIssueDescription(e.target.value)}
            placeholder="توضيح العطل المطلوب صيانته..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            التكلفة التقديرية (ر.ي)
          </label>
          <input
            type="number"
            min="0"
            disabled={warrantyClaim}
            value={warrantyClaim ? '0' : estimatedCost}
            onChange={(e) => setEstimatedCost(e.target.value)}
            placeholder="0"
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums disabled:opacity-50"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            موعد التسليم المتوقع
          </label>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
          />
        </div>
        <div className="flex flex-col justify-end gap-1.5">
          <label className="flex items-center gap-1.5 font-bold cursor-pointer">
            <input
              type="checkbox"
              checked={warrantyClaim}
              onChange={(e) => setWarrantyClaim(e.target.checked)}
              className="w-4 h-4 accent-amber-600 rounded"
            />
            <span>صيانة مجانية ضمن الضمان</span>
          </label>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>استلام تذكرة</span>
          </button>
        </div>
      </form>

      {serviceTickets.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          لا توجد تذاكر صيانة مفتوحة حالياً.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {serviceTickets.map((t) => (
            <div
              key={t.id}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-black text-slate-900 dark:text-white">
                    {t.ticketNumber} · {t.deviceName}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    العميل: {t.customerName} {t.customerPhone ? `(${t.customerPhone})` : ''} ·{' '}
                    {t.warrantyClaim ? 'ضمن الضمان' : formatCurrency(t.finalCostYER)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteServiceTicket(t.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <p className="text-slate-600 dark:text-slate-300">{t.issueDescription}</p>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <select
                  value={t.status}
                  onChange={(e) =>
                    updateServiceTicket({
                      ...t,
                      status: e.target.value as ServiceTicketStatus,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
                >
                  {(Object.keys(STATUS_LABELS) as ServiceTicketStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {STATUS_LABELS[st]}
                    </option>
                  ))}
                </select>

                {t.status !== 'delivered' && t.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => {
                      const res = settleServiceTicketPayment(
                        t.id,
                        cashDrawers[0]?.name || 'الصندوق الرئيسي'
                      );
                      onNotify(res.message);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Wallet className="w-3.5 h-3.5" />
                    <span>تسليم وتحصيل بسند</span>
                  </button>
                )}

                {t.status === 'delivered' && (
                  <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    مكتمل ومسلم
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 10. جدول المهام التجارية والتنبيهات المجدولة                               */
/* -------------------------------------------------------------------------- */
const TASK_CATEGORIES: Array<{ key: CommercialTaskCategory; label: string }> = [
  { key: 'collection', label: 'متابعة وتحصيل دين' },
  { key: 'purchase', label: 'طلب شراء وتوريد' },
  { key: 'inventory', label: 'جرد ومراجعة مخزن' },
  { key: 'delivery', label: 'توصيل طلبية عميل' },
  { key: 'maintenance', label: 'صيانة وتجهيز' },
  { key: 'general', label: 'مهمة تجارية عامة' },
];

export const CommercialTasksPanel: React.FC<{ onNotify: (msg: string) => void }> = ({
  onNotify,
}) => {
  const {
    commercialTasks,
    addCommercialTask,
    toggleCommercialTaskStatus,
    deleteCommercialTask,
    accounts,
  } = useApp();

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CommercialTaskCategory>('collection');
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('high');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [relatedPartyName, setRelatedPartyName] = useState('');
  const [filter, setFilter] = useState<'all' | 'pending' | 'done'>('all');

  const visibleTasks = useMemo(
    () =>
      filter === 'all'
        ? commercialTasks
        : commercialTasks.filter((t) => t.status === filter),
    [commercialTasks, filter]
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      onNotify('يرجى كتابة عنوان المهمة.');
      return;
    }
    addCommercialTask({
      title: title.trim(),
      category,
      priority,
      dueDate,
      relatedPartyName: relatedPartyName.trim() || undefined,
    });
    setTitle('');
    setRelatedPartyName('');
    onNotify('تمت إضافة المهمة إلى جدول المتابعة اليومية.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-teal-600 dark:text-teal-400" />
            <span>مذكرة المهام التجارية وجدول المتابعة اليومية</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            تنظيم مواعيد التحصيل وطلبات الموردين والجرد وربطها بالعملاء والموردين
          </p>
        </div>

        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-bold">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1 rounded-lg cursor-pointer ${
              filter === 'all'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            الكل ({commercialTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`px-3 py-1 rounded-lg cursor-pointer ${
              filter === 'pending'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            قيد التنفيذ ({commercialTasks.filter((t) => t.status === 'pending').length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('done')}
            className={`px-3 py-1 rounded-lg cursor-pointer ${
              filter === 'done'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-500'
            }`}
          >
            منجز ({commercialTasks.filter((t) => t.status === 'done').length})
          </button>
        </div>
      </div>

      <form
        onSubmit={handleAdd}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 text-xs"
      >
        <div className="lg:col-span-2">
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            المهمة أو التذكير *
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="مثلاً: تحصيل دفعة من العميل، طلب توريد..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            التصنيف
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as CommercialTaskCategory)}
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            {TASK_CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
            العميل / المورد (اختياري)
          </label>
          <input
            type="text"
            list="tajer-tasks-parties"
            value={relatedPartyName}
            onChange={(e) => setRelatedPartyName(e.target.value)}
            placeholder="اختر أو اكتب..."
            className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <datalist id="tajer-tasks-parties">
            {accounts.map((a) => (
              <option key={a.id} value={a.name} />
            ))}
          </datalist>
        </div>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              الاستحقاق والأولوية
            </label>
            <div className="flex gap-1">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular-nums"
              />
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="px-2 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold"
              >
                <option value="high">عاجل</option>
                <option value="medium">عادي</option>
                <option value="low">لاحقاً</option>
              </select>
            </div>
          </div>
          <button
            type="submit"
            className="px-3.5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </form>

      {visibleTasks.length === 0 ? (
        <div className="p-8 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-xs text-slate-500">
          لا توجد مهام مجدولة في هذه القائمة حالياً.
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          {visibleTasks.map((task) => {
            const catLabel =
              TASK_CATEGORIES.find((c) => c.key === task.category)?.label || task.category;
            return (
              <div
                key={task.id}
                className="p-3.5 flex items-center justify-between gap-3 text-xs"
              >
                <button
                  type="button"
                  onClick={() => toggleCommercialTaskStatus(task.id)}
                  className="flex items-start gap-3 text-right flex-1 min-w-0 cursor-pointer"
                >
                  {task.status === 'done' ? (
                    <Check className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`font-bold ${
                        task.status === 'done'
                          ? 'line-through text-slate-400'
                          : 'text-slate-900 dark:text-white'
                      }`}
                    >
                      {task.title}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {catLabel} · الاستحقاق: {task.dueDate}
                      {task.relatedPartyName ? ` · الطرف: ${task.relatedPartyName}` : ''}
                      {' · '}
                      {task.priority === 'high'
                        ? 'أولوية عاجلة'
                        : task.priority === 'medium'
                        ? 'أولوية متوسطة'
                        : 'أولوية منخفضة'}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => deleteCommercialTask(task.id)}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
