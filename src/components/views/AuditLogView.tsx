import React, { useState, useMemo } from 'react';
import {
  ShieldAlert,
  Lock,
  ArrowRight,
  Search,
  Download,
  AlertTriangle,
  Info,
  ShieldCheck,
  Clock,
  UserCheck,
  KeyRound,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AuditSeverity, AuditActionType } from '../../types';

export const AuditLogView: React.FC = () => {
  const {
    auditLogs,
    deletedInvoices,
    restoreDeletedInvoice,
    currentRolePermissions,
    verifyAdminPin,
    switchActiveRole,
    setActiveTab,
    formatCurrency,
  } = useApp();

  const [adminPinInput, setAdminPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | AuditSeverity>('all');
  const [actionFilter, setActionFilter] = useState<'all' | AuditActionType>('all');
  const [sensitiveOnly, setSensitiveOnly] = useState<boolean>(false);
  const [showDeletedRecovery, setShowDeletedRecovery] = useState<boolean>(false);
  const [restoreNotice, setRestoreNotice] = useState<string | null>(null);

  const isAdmin = currentRolePermissions.isAdmin;

  const handleVerifyAdminUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyAdminPin(adminPinInput)) {
      setPinError('رمز مرور مدير النظام غير صحيح. هذا السجل سري ومقتصر على المدير العام فقط.');
      return;
    }
    const switched = switchActiveRole('admin', adminPinInput);
    if (switched) {
      setPinError(null);
      setAdminPinInput('');
    }
  };

  const filteredLogs = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const sensitiveActions: AuditActionType[] = [
      'invoice_delete',
      'invoice_edit',
      'invoice_adjust',
      'below_cost_sale',
      'product_edit',
      'product_delete',
      'price_change',
      'product_merge',
      'voucher_edit',
      'voucher_delete',
      'journal_edit',
      'journal_delete',
      'record_post',
      'record_approve',
      'account_edit',
      'account_delete',
      'failed_pin',
    ];
    return auditLogs.filter((entry) => {
      if (sensitiveOnly && !sensitiveActions.includes(entry.actionType)) return false;
      const sevOk = severityFilter === 'all' || entry.severity === severityFilter;
      const actOk = actionFilter === 'all' || entry.actionType === actionFilter;
      const textOk =
        !q ||
        entry.description.toLowerCase().includes(q) ||
        entry.actorName.toLowerCase().includes(q) ||
        entry.entityRef.toLowerCase().includes(q) ||
        (entry.beforeSummary && entry.beforeSummary.toLowerCase().includes(q)) ||
        (entry.afterSummary && entry.afterSummary.toLowerCase().includes(q));
      return sevOk && actOk && textOk;
    });
  }, [auditLogs, searchTerm, severityFilter, actionFilter, sensitiveOnly]);

  const stats = useMemo(() => {
    return {
      total: auditLogs.length,
      critical: auditLogs.filter((l) => l.severity === 'critical').length,
      warnings: auditLogs.filter((l) => l.severity === 'warning').length,
    };
  }, [auditLogs]);

  const actionLabel = (type: AuditActionType) => {
    const map: Record<AuditActionType, string> = {
      invoice_create: 'إنشاء فاتورة',
      invoice_edit: 'تعديل فاتورة',
      invoice_delete: 'حذف فاتورة',
      invoice_restore: 'استعادة فاتورة محذوفة',
      invoice_merge: 'دمج فواتير عميل',
      invoice_adjust: 'قيد تسوية فاتورة',
      below_cost_sale: 'تحذير بيع تحت التكلفة',
      voucher_create: 'إنشاء سند',
      voucher_edit: 'تعديل سند',
      voucher_delete: 'حذف سند',
      product_add: 'إضافة صنف',
      product_edit: 'تعديل صنف',
      price_change: 'تغيير جذري للأسعار',
      product_delete: 'حذف صنف',
      stock_writeoff: 'إتلاف وشطب مخزون',
      warehouse_add: 'إضافة مخزن',
      warehouse_edit: 'تعديل مخزن',
      warehouse_delete: 'حذف مخزن',
      account_edit: 'تعديل حساب',
      account_delete: 'حذف حساب',
      currency_delete: 'حذف عملة',
      warehouse_transfer: 'تحويل مخزني',
      transfer_approve: 'اعتماد تحويل مخزني',
      transfer_reject: 'رفض تحويل مخزني',
      drawer_transfer: 'ترحيل خزينة',
      shift_closure: 'إغلاق وردية',
      cheque_status: 'حركة ومتابعة شيك',
      security_change: 'تعديل صلاحية/أمان',
      user_create: 'إضافة مستخدم نظام',
      user_edit: 'تعديل بيانات وعمل مستخدم',
      user_delete: 'حذف مستخدم نظام',
      user_switch: 'تبديل المستخدم النشط',
      failed_pin: 'محاولة PIN خاطئة',
      backup_restore: 'استعادة نسخة احتياطية',
      credit_limit_block: 'حظر تجاوز سقف الدين',
      currency_rate_update: 'تحديث سعر صرف عملة',
      sales_return: 'اعتماد مرتجع مبيعات',
      purchase_return: 'اعتماد مرتجع مشتريات',
      shipping_cost_allocate: 'توزيع تكلفة شحن ونقل',
      balance_reconciliation: 'تسوية أرصدة وحسابات',
      product_status_toggle: 'تفعيل/إيقاف صنف',
      product_merge: 'دمج أصناف مكررة',
      stock_adjustment: 'تسوية جرد مخزني',
      custody_issue: 'صرف عهدة/سلفة موظف',
      custody_settle: 'تصفية عهدة/سلفة موظف',
      journal_archive: 'أرشفة قيود يومية',
      journal_create: 'إنشاء قيد يومي',
      journal_edit: 'تعديل قيد يومي',
      journal_delete: 'حذف قيد يومي',
      record_post: 'ترحيل مستند / قيد',
      record_approve: 'اعتماد نهائي وإقفال',
      account_transfer: 'تحويل بين الصناديق والحسابات',
      debit_credit_note: 'إشعار مدين / دائن',
      opening_balance: 'تسجيل أرصدة افتتاحية',
      cost_center: 'إدارة مراكز التكلفة',
      emergency_restore: 'استعادة طوارئ فورية',
      selective_reset: 'تصفير مالي موجه',
      settings_change: 'تعديل إعدادات النظام',
      system_maintenance: 'صيانة ومطابقة النظام',
      network_sync: 'مزامنة الشبكة والأجهزة',
      subscription_update: 'تحديث الاشتراك والوصول عن بُعد',
      branch_manage: 'إدارة وتعديل الفروع',
      branch_switch: 'تبديل الفرع النشط',
    };
    return map[type] || type;
  };

  const handleExportCsv = () => {
    const headers = ['التوقيت', 'المستخدم', 'الدور', 'الحدث', 'المرجع', 'المستوى', 'المبلغ', 'التفاصيل', 'قبل التعديل', 'بعد التعديل'];
    const rows = filteredLogs.map((l) => [
      new Date(l.timestamp).toLocaleString('en-GB'),
      l.actorName,
      l.actorRole,
      actionLabel(l.actionType),
      l.entityRef,
      l.severity,
      l.amount ?? '',
      `"${(l.description || '').replace(/"/g, '""')}"`,
      `"${(l.beforeSummary || '').replace(/"/g, '""')}"`,
      `"${(l.afterSummary || '').replace(/"/g, '""')}"`,
    ]);
    const csv = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tajer-audit-trail-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Strict Admin-Only Barrier
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-8 bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-800 p-6 sm:p-8 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold border border-rose-200 dark:border-rose-800">
            <Lock className="w-3.5 h-3.5" />
            <span>منطقة محظورة — للمدير العام فقط</span>
          </span>
        </div>

        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200 dark:border-rose-800">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            سجل النشاطات والمراقبة (Audit Trail)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            أنت مسجل حالياً بصلاحية <strong className="text-slate-800 dark:text-slate-200">{currentRolePermissions.name}</strong>.
            لضمان الرقابة المالية ومنع التلاعب، يُفتح سجل النشاطات لمدير النظام الرئيسي فقط بعد إدخال رمز PIN الإداري.
          </p>
        </div>

        <form onSubmit={handleVerifyAdminUnlock} className="space-y-3">
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
            أدخل رمز PIN لمدير النظام الرئيسي (الافتراضي: 1234)
          </label>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <KeyRound className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                inputMode="numeric"
                value={adminPinInput}
                onChange={(e) => {
                  setAdminPinInput(e.target.value);
                  setPinError(null);
                }}
                placeholder="رمز مرور المدير (PIN)"
                className="w-full pr-9 pl-3 py-2.5 text-sm font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
            >
              التحقق والفتح
            </button>
          </div>
          {pinError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
              {pinError}
            </div>
          )}
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('home')}
            className="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            title="العودة للرئيسية"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <span>سجل النشاطات والمراقبة السري (Audit Trail)</span>
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              رصد آلي غير قابل للتعديل لكل عمليات الحذف، تعديل الأسعار، البيع تحت التكلفة، والنسخ الاحتياطي
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {deletedInvoices.length > 0 && (
            <button
              type="button"
              onClick={() => setShowDeletedRecovery((v) => !v)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold hover:bg-rose-100 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>فواتير محذوفة ({deletedInvoices.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير السجل (CSV)</span>
          </button>
        </div>
      </div>

      {restoreNotice && (
        <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
          {restoreNotice}
        </div>
      )}

      {showDeletedRecovery && deletedInvoices.length > 0 && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-800 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black text-rose-800 dark:text-rose-300">
              سجل الفواتير المحذوفة (إمكانية الاستعادة الفورية للنظام)
            </h3>
            <span className="text-[11px] text-slate-400">{deletedInvoices.length} سجل</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-60 overflow-y-auto text-xs">
            {deletedInvoices.map((rec) => (
              <div key={rec.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {rec.invoice.invoiceNumber} — {rec.invoice.partyName}
                  </div>
                  <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                    حُذفت في: {rec.deletedAt.slice(0, 16).replace('T', ' ')} · بواسطة: {rec.deletedBy} · القيمة:{' '}
                    {formatCurrency(rec.invoice.netAmount ?? rec.invoice.totalAmount)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const res = restoreDeletedInvoice(rec.id);
                    setRestoreNotice(res.message);
                    setTimeout(() => setRestoreNotice(null), 4000);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>استعادة الفاتورة</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-slate-500 block">إجمالي الحركات المرصودة</span>
            <span className="text-2xl font-black text-slate-900 dark:text-white tabular-nums mt-1 block">
              {stats.total}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-amber-200 dark:border-amber-800/70 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-amber-700 dark:text-amber-400 block font-bold">
              تحذيرات أسعار وتعديل فواتير
            </span>
            <span className="text-2xl font-black text-amber-700 dark:text-amber-300 tabular-nums mt-1 block">
              {stats.warnings}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 flex items-center justify-center">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-rose-200 dark:border-rose-800/70 p-4 flex items-center justify-between">
          <div>
            <span className="text-xs text-rose-700 dark:text-rose-400 block font-bold">
              أحداث حرجة (حذف / أمان / استعادة)
            </span>
            <span className="text-2xl font-black text-rose-700 dark:text-rose-300 tabular-nums mt-1 block">
              {stats.critical}
            </span>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="بحث باسم الموظف، المرجع، أو نص العملية..."
            className="w-full pr-9 pl-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value as 'all' | AuditSeverity)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
        >
          <option value="all">جميع مستويات الخطورة</option>
          <option value="critical">حرج (حذف / أمان)</option>
          <option value="warning">تحذير (أسعار / تسوية)</option>
          <option value="normal">اعتيادي</option>
        </select>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value as 'all' | AuditActionType)}
          className="px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
        >
          <option value="all">جميع أنواع العمليات</option>
          <option value="price_change">تغييرات الأسعار الجذرية (#43)</option>
          <option value="failed_pin">محاولات PIN الفاشلة (#49)</option>
          <option value="below_cost_sale">البيع بأقل من التكلفة</option>
          <option value="voucher_delete">حذف السندات</option>
          <option value="product_delete">حذف الأصناف</option>
          <option value="stock_writeoff">شطب وتلف المخزون</option>
          <option value="product_edit">تعديل بيانات الأصناف</option>
          <option value="invoice_adjust">تسوية الفواتير</option>
          <option value="invoice_create">إصدار الفواتير</option>
          <option value="invoice_edit">تعديل الفواتير</option>
          <option value="invoice_delete">حذف الفواتير</option>
          <option value="invoice_restore">استعادة الفواتير المحذوفة</option>
          <option value="invoice_merge">دمج فواتير العملاء</option>
          <option value="voucher_edit">تعديل السندات</option>
          <option value="warehouse_add">إضافة المخازن</option>
          <option value="warehouse_edit">تعديل المخازن</option>
          <option value="warehouse_delete">حذف المخازن</option>
          <option value="transfer_approve">اعتماد التحويلات المخزنية</option>
          <option value="cheque_status">حركات الشيكات</option>
          <option value="account_edit">تعديل الحسابات</option>
          <option value="account_delete">حذف الحسابات</option>
          <option value="currency_delete">حذف العملات</option>
          <option value="shift_closure">إغلاق الورديات واليومية</option>
          <option value="drawer_transfer">التحويل بين الصناديق</option>
          <option value="user_create">إضافة مستخدم نظام</option>
          <option value="user_edit">تعديل بيانات مستخدم</option>
          <option value="user_delete">حذف مستخدم نظام</option>
          <option value="user_switch">تبديل المستخدم النشط</option>
          <option value="network_sync">مزامنة الشبكة والأجهزة</option>
          <option value="subscription_update">تحديث الاشتراك والوصول عن بُعد</option>
          <option value="security_change">تغييرات الأمان والصلاحيات</option>
          <option value="backup_restore">استعادة النسخ الاحتياطية</option>
          <option value="credit_limit_block">حظر سقف الدين</option>
          <option value="currency_rate_update">تحديث أسعار الصرف</option>
          <option value="sales_return">مرتجعات المبيعات</option>
          <option value="purchase_return">مرتجعات المشتريات</option>
          <option value="shipping_cost_allocate">توزيع مصاريف الشحن</option>
          <option value="balance_reconciliation">تسوية الحسابات والأرصدة</option>
          <option value="product_status_toggle">إيقاف وتفعيل الأصناف</option>
          <option value="product_merge">دمج الأصناف المكررة</option>
          <option value="stock_adjustment">تسوية جرد المخزون</option>
          <option value="custody_issue">صرف عهد وسلف الموظفين</option>
          <option value="custody_settle">تصفية عهد الموظفين</option>
          <option value="journal_create">إنشاء قيود يومية</option>
          <option value="journal_edit">تعديل قيود يومية</option>
          <option value="journal_delete">حذف قيود يومية</option>
          <option value="record_post">ترحيل السجلات والقيود</option>
          <option value="record_approve">اعتماد نهائي وإقفال</option>
          <option value="account_transfer">التحويل بين الصناديق والحسابات</option>
          <option value="journal_archive">أرشفة القيود اليومية</option>
          <option value="emergency_restore">استعادة الطوارئ الفورية</option>
          <option value="selective_reset">تصفير مالي موجه</option>
          <option value="settings_change">تعديل إعدادات النظام</option>
          <option value="system_maintenance">صيانة ومطابقة النظام</option>
        </select>

        <button
          type="button"
          onClick={() => setActionFilter((prev) => (prev === 'price_change' ? 'all' : 'price_change'))}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            actionFilter === 'price_change'
              ? 'bg-amber-600 text-white border-amber-600'
              : 'bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100'
          }`}
          title="رصد تغييرات الأسعار الجذرية فقط (#43)"
        >
          <span>تغييرات الأسعار فقط</span>
        </button>

        <button
          type="button"
          onClick={() => setSensitiveOnly((v) => !v)}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-bold rounded-xl border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            sensitiveOnly
              ? 'bg-rose-600 text-white border-rose-600'
              : 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800 hover:bg-rose-100'
          }`}
          title="تصفية حركات التعديل والحذف والاعتماد وتغيير الأسعار"
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          <span>التعديلات والحذف والاعتماد</span>
        </button>
      </div>

      {/* Audit Log Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-right border-collapse">
            <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 font-bold border-b border-slate-200 dark:border-slate-700">
              <tr>
                <th className="p-3.5">التاريخ والوقت</th>
                <th className="p-3.5">الموظف / الدور</th>
                <th className="p-3.5">العملية والمرجع</th>
                <th className="p-3.5">التفاصيل الدقيقة</th>
                <th className="p-3.5 text-left">القيمة</th>
                <th className="p-3.5 text-center">المستوى</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-10 text-center text-slate-400">
                    لا توجد سجلات نشاط مطابقة لمعايير التصفية.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => {
                  const dt = new Date(log.timestamp);
                  const datePart = Number.isNaN(dt.getTime())
                    ? log.timestamp
                    : dt.toLocaleDateString('en-CA');
                  const timePart = Number.isNaN(dt.getTime())
                    ? ''
                    : dt.toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      });

                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="p-3.5 font-mono tabular-nums whitespace-nowrap">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{datePart}</div>
                        <div className="text-[11px] text-slate-400">{timePart}</div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                          <UserCheck className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{log.actorName}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-0.5 uppercase font-mono">
                          {log.actorRole}
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="font-bold text-slate-800 dark:text-slate-100">
                          {actionLabel(log.actionType)}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {log.entityRef}
                        </div>
                      </td>
                      <td className="p-3.5 text-slate-700 dark:text-slate-300 max-w-md space-y-1.5">
                        <div>{log.description}</div>
                        {(log.beforeSummary || log.afterSummary) && (
                          <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                            {log.beforeSummary && (
                              <span className="px-2 py-0.5 rounded bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                قبل: {log.beforeSummary}
                              </span>
                            )}
                            {log.afterSummary && (
                              <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                بعد: {log.afterSummary}
                              </span>
                            )}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-left font-mono font-bold tabular-nums whitespace-nowrap">
                        {typeof log.amount === 'number' ? formatCurrency(log.amount) : '—'}
                      </td>
                      <td className="p-3.5 text-center">
                        {log.severity === 'critical' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800 text-[10px] font-bold">
                            <ShieldAlert className="w-3 h-3" />
                            <span>حرج</span>
                          </span>
                        ) : log.severity === 'warning' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800 text-[10px] font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            <span>تحذير</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700 text-[10px] font-bold">
                            <Info className="w-3 h-3" />
                            <span>اعتيادي</span>
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
