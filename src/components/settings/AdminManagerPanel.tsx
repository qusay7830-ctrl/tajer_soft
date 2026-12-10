import React, { useState, useMemo } from 'react';
import {
  ShieldCheck,
  UserCog,
  UserPlus,
  Lock,
  Unlock,
  KeyRound,
  Search,
  Edit3,
  Trash2,
  Power,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  Clock,
  Wifi,
  Fingerprint,
  Download,
  RefreshCw,
  RotateCcw,
  EyeOff,
  Warehouse as WarehouseIcon,
  Wallet,
  Save,
  X,
  ArrowLeftRight,
  Sliders,
  Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  StaffRoleKey,
  SystemUserAccount,
  SystemUserWorkPermissions,
} from '../../types';
import { exportConfidentialSecurityReport } from '../../utils/settingsTools';

interface AdminManagerPanelProps {
  onNotify: (msg: string) => void;
  onOpenAuditLog: () => void;
}

type AdminSubTab = 'users' | 'security' | 'audit_system';

const ROLE_LABELS: Record<StaffRoleKey, string> = {
  admin: 'مدير النظام (صلاحية كاملة)',
  cashier: 'كاشير / بائع مبيعات',
  accountant: 'محاسب مالي',
  warehouse_keeper: 'أمين مخزن ومستودع',
};

const WORK_PERMISSION_GROUPS: Array<{
  group: string;
  items: Array<{
    key: keyof SystemUserWorkPermissions;
    label: string;
    desc: string;
  }>;
}> = [
  {
    group: 'المبيعات والتسعير والخصومات',
    items: [
      { key: 'canCreateSales', label: 'إصدار فواتير المبيعات وPOS', desc: 'إنشاء فواتير البيع النقدي والآجل' },
      { key: 'canEditPrices', label: 'تعديل أسعار الأصناف أثناء البيع', desc: 'تغيير السعر الافتراضي للصنف في الفاتورة' },
      { key: 'canApplyDiscounts', label: 'منح خصومات على الأصناف والفاتورة', desc: 'استخدام حقل الخصم ضمن السقف المسموح' },
      { key: 'canSellBelowCost', label: 'البيع بأقل من سعر التكلفة', desc: 'تجاوز التحذير الأحمر للبيع تحت التكلفة' },
      { key: 'canEditOrDeleteInvoices', label: 'تعديل أو حذف الفواتير المعتمدة', desc: 'تعديل بيانات فاتورة سابقة أو نقلها للمحذوفات' },
    ],
  },
  {
    group: 'المشتريات والمخازن والجرد',
    items: [
      { key: 'canManagePurchases', label: 'فواتير المشتريات وعروض الموردين', desc: 'تسجيل المشتريات ومرتجعات الشراء' },
      { key: 'canManageWarehouse', label: 'إدارة الأصناف والمخازن والتحويلات', desc: 'إضافة وتعديل الأصناف والتحويل بين المخازن' },
      { key: 'canStockAdjustments', label: 'تسوية الجرد وشطب التالف', desc: 'اعتماد فروقات الجرد وإتلاف البضاعة' },
    ],
  },
  {
    group: 'المالية والسندات والتقارير',
    items: [
      { key: 'canIssueVouchers', label: 'تحرير سندات القبض والصرف', desc: 'استلام ودفع النقدية وإغلاق الوردية' },
      { key: 'canManageAccounts', label: 'إدارة حسابات العملاء والموردين', desc: 'إضافة وتعديل الحسابات والحدود الائتمانية' },
      { key: 'canViewProfitsAndCosts', label: 'الاطلاع على التكلفة وصافي الربح', desc: 'كشف أسعار الشراء وهوامش الربح الحقيقية' },
      { key: 'canViewReports', label: 'استعراض التقارير والقوائم المالية', desc: 'قائمة الدخل والميزانية وتقارير المبيعات' },
    ],
  },
  {
    group: 'الرقابة والأمان والفروع والنسخ',
    items: [
      { key: 'canExportBackup', label: 'النسخ الاحتياطي وتصدير البيانات', desc: 'تصدير واستيراد قواعد البيانات الكاملة' },
      { key: 'canViewAuditLog', label: 'الاطلاع على سجل المراقبة السري', desc: 'مراجعة سجل الحركات الحساسة للمستخدمين' },
      { key: 'canManageBranches', label: 'إدارة وتأسيس الفروع والربط السحابي', desc: 'إنشاء وتعديل الفروع وربط مخازنها وصناديقها' },
    ],
  },
];

const buildDefaultPermissions = (role: StaffRoleKey): SystemUserWorkPermissions => {
  const isAdm = role === 'admin';
  const isCashier = role === 'cashier';
  const isAccountant = role === 'accountant';
  const isKeeper = role === 'warehouse_keeper';
  return {
    canCreateSales: isAdm || isCashier,
    canEditPrices: isAdm,
    canApplyDiscounts: isAdm || isCashier,
    canSellBelowCost: isAdm,
    canEditOrDeleteInvoices: isAdm,
    canManagePurchases: isAdm || isKeeper || isAccountant,
    canIssueVouchers: isAdm || isAccountant || isCashier,
    canViewProfitsAndCosts: isAdm || isAccountant,
    canViewReports: isAdm || isAccountant,
    canManageWarehouse: isAdm || isKeeper,
    canStockAdjustments: isAdm || isKeeper,
    canManageAccounts: isAdm || isAccountant,
    canExportBackup: isAdm,
    canViewAuditLog: isAdm,
    canManageBranches: isAdm,
  };
};

interface UserFormDraft {
  id?: string;
  fullName: string;
  username: string;
  phone: string;
  jobTitle: string;
  baseRole: StaffRoleKey;
  pin: string;
  status: 'active' | 'suspended';
  assignedBranchId: string;
  canSwitchBranch: boolean;
  canViewAllBranchesReports: boolean;
  assignedWarehouseId: string;
  assignedDrawerId: string;
  workShiftStart: string;
  workShiftEnd: string;
  workDays: string;
  maxDiscountPercent: number;
  maxInvoiceAmountYER: number;
  notes: string;
  permissions: SystemUserWorkPermissions;
}

const createEmptyUserDraft = (
  defaultBranchId = '',
  defaultWarehouseId = '',
  defaultDrawerId = ''
): UserFormDraft => ({
  fullName: '',
  username: '',
  phone: '',
  jobTitle: 'كاشير مبيعات',
  baseRole: 'cashier',
  pin: '1111',
  status: 'active',
  assignedBranchId: defaultBranchId,
  canSwitchBranch: false,
  canViewAllBranchesReports: false,
  assignedWarehouseId: defaultWarehouseId,
  assignedDrawerId: defaultDrawerId,
  workShiftStart: '08:00',
  workShiftEnd: '22:00',
  workDays: 'السبت - الخميس',
  maxDiscountPercent: 10,
  maxInvoiceAmountYER: 0,
  notes: '',
  permissions: buildDefaultPermissions('cashier'),
});

export const AdminManagerPanel: React.FC<AdminManagerPanelProps> = ({
  onNotify,
  onOpenAuditLog,
}) => {
  const {
    systemUsers,
    activeSystemUser,
    addSystemUser,
    updateSystemUser,
    deleteSystemUser,
    toggleSystemUserStatus,
    switchActiveSystemUser,
    rolePermissions,
    updateRolePermission,
    securitySettings,
    updateSecuritySettings,
    currentRolePermissions,
    verifyAdminPin,
    switchActiveRole,
    lockApp,
    warehouses,
    cashDrawers,
    branches,
    activeBranch,
    storeSettings,
    updateStoreSettings,
    auditLogs,
    failedPinAttempts,
    dismissFailedPinAlerts,
    fkReport,
    autoSnapshots,
    createLocalSnapshot,
    restoreLocalSnapshot,
    selectiveFactoryReset,
    factoryResetAll,
    resetToDefaults,
    exportDatabaseJson,
    quickBackupToPhone,
    togglePrivacyMask,
  } = useApp();

  const [subTab, setSubTab] = useState<AdminSubTab>('users');
  const [adminUnlockPin, setAdminUnlockPin] = useState('');
  const [adminUnlockError, setAdminUnlockError] = useState<string | null>(null);

  // User Directory & Editor state
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | StaffRoleKey>('all');
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);
  const [draft, setDraft] = useState<UserFormDraft>(() =>
    createEmptyUserDraft(activeBranch?.id || '', warehouses[0]?.id || '', cashDrawers[0]?.id || '')
  );

  // Critical reset states
  const [selKeepProducts, setSelKeepProducts] = useState(true);
  const [selZeroQty, setSelZeroQty] = useState(true);
  const [selKeepAccounts, setSelKeepAccounts] = useState(true);
  const [confirmSelectiveReset, setConfirmSelectiveReset] = useState(false);
  const [factoryStep, setFactoryStep] = useState<0 | 1 | 2>(0);
  const [confirmCleanSlate, setConfirmCleanSlate] = useState(false);

  const isAdmin = currentRolePermissions.isAdmin;

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return systemUsers.filter((u) => {
      const matchRole = roleFilter === 'all' || u.baseRole === roleFilter;
      const matchQ =
        !q ||
        u.fullName.toLowerCase().includes(q) ||
        u.username.toLowerCase().includes(q) ||
        u.jobTitle.toLowerCase().includes(q) ||
        (u.phone || '').includes(q);
      return matchRole && matchQ;
    });
  }, [systemUsers, userSearch, roleFilter]);

  const activeUsersCount = useMemo(
    () => systemUsers.filter((u) => u.status === 'active').length,
    [systemUsers]
  );

  const unacknowledgedFailedPins = useMemo(
    () => failedPinAttempts.filter((a) => !a.dismissed),
    [failedPinAttempts]
  );

  const handleAdminUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyAdminPin(adminUnlockPin)) {
      setAdminUnlockError('رمز مرور مدير النظام غير صحيح.');
      return;
    }
    const ok = switchActiveRole('admin', adminUnlockPin);
    if (ok) {
      setAdminUnlockPin('');
      setAdminUnlockError(null);
      onNotify('تم التحقق والدخول بصلاحيات مدير النظام.');
    }
  };

  const openAddUser = () => {
    setDraft(createEmptyUserDraft(activeBranch?.id || '', warehouses[0]?.id || '', cashDrawers[0]?.id || ''));
    setFormError(null);
    setIsEditorOpen(true);
  };

  const openEditUser = (u: SystemUserAccount) => {
    setDraft({
      id: u.id,
      fullName: u.fullName,
      username: u.username,
      phone: u.phone || '',
      jobTitle: u.jobTitle,
      baseRole: u.baseRole,
      pin: u.pin,
      status: u.status,
      assignedBranchId: u.assignedBranchId || '',
      canSwitchBranch: u.canSwitchBranch ?? u.baseRole === 'admin',
      canViewAllBranchesReports: u.canViewAllBranchesReports ?? u.baseRole === 'admin',
      assignedWarehouseId: u.assignedWarehouseId || '',
      assignedDrawerId: u.assignedDrawerId || '',
      workShiftStart: u.workShiftStart || '08:00',
      workShiftEnd: u.workShiftEnd || '22:00',
      workDays: u.workDays || 'السبت - الخميس',
      maxDiscountPercent: u.maxDiscountPercent ?? 10,
      maxInvoiceAmountYER: u.maxInvoiceAmountYER ?? 0,
      notes: u.notes || '',
      permissions: { ...buildDefaultPermissions(u.baseRole), ...u.permissions },
    });
    setFormError(null);
    setIsEditorOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = draft.fullName.trim();
    const cleanUsername = (draft.username || cleanName).trim();
    const cleanPin = draft.pin.replace(/\D/g, '').slice(0, 6);

    if (!cleanName) {
      setFormError('يرجى إدخال الاسم الكامل للمستخدم.');
      return;
    }
    if (cleanPin.length < 4) {
      setFormError('يجب أن يتكون رمز الدخول (PIN) من 4 إلى 6 أرقام.');
      return;
    }
    const duplicatePin = systemUsers.find(
      (u) => u.id !== draft.id && u.pin === cleanPin
    );
    if (duplicatePin) {
      setFormError(`رمز PIN (${cleanPin}) مستخدم بالفعل للموظف (${duplicatePin.fullName}). اختر رمزاً مختلفاً.`);
      return;
    }

    const payload = {
      fullName: cleanName,
      username: cleanUsername,
      phone: draft.phone.trim() || undefined,
      jobTitle: draft.jobTitle.trim() || ROLE_LABELS[draft.baseRole].split('(')[0].trim(),
      baseRole: draft.baseRole,
      pin: cleanPin,
      status: draft.status,
      assignedBranchId: draft.assignedBranchId || undefined,
      canSwitchBranch: draft.baseRole === 'admin' ? draft.canSwitchBranch !== false : draft.canSwitchBranch,
      canViewAllBranchesReports:
        draft.baseRole === 'admin'
          ? draft.canViewAllBranchesReports !== false
          : draft.canViewAllBranchesReports,
      assignedWarehouseId: draft.assignedWarehouseId || undefined,
      assignedDrawerId: draft.assignedDrawerId || undefined,
      workShiftStart: draft.workShiftStart || undefined,
      workShiftEnd: draft.workShiftEnd || undefined,
      workDays: draft.workDays.trim() || undefined,
      maxDiscountPercent: Math.max(0, Math.min(100, Number(draft.maxDiscountPercent) || 0)),
      maxInvoiceAmountYER: Math.max(0, Number(draft.maxInvoiceAmountYER) || 0),
      notes: draft.notes.trim() || undefined,
      permissions: draft.permissions,
    };

    if (draft.id) {
      const existing = systemUsers.find((u) => u.id === draft.id);
      if (existing) {
        updateSystemUser({
          ...existing,
          ...payload,
        });
        onNotify(`تم حفظ تعديلات المستخدم (${cleanName}) وتفاصيل عمله.`);
      }
    } else {
      addSystemUser(payload);
      onNotify(`تمت إضافة المستخدم (${cleanName}) وتفعيل صلاحياته بنجاح.`);
    }
    setIsEditorOpen(false);
    setFormError(null);
  };

  const countEnabledPerms = (p: SystemUserWorkPermissions) =>
    Object.values(p).filter(Boolean).length;

  // Strict Admin Gate when active session is not Admin
  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto my-4 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-black text-slate-900 dark:text-white">
              صفحة مدير النظام محمية
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              الجلسة الحالية ({currentRolePermissions.name}) لا تملك صلاحية مدير النظام. أدخل رمز المدير للفتح.
            </p>
          </div>
        </div>

        <form onSubmit={handleAdminUnlock} className="space-y-3">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              رمز مرور مدير النظام (PIN):
            </label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              value={adminUnlockPin}
              onChange={(e) => {
                setAdminUnlockPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                setAdminUnlockError(null);
              }}
              placeholder="••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono text-center text-base font-bold tracking-widest"
            />
          </div>
          {adminUnlockError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs font-bold text-rose-700 dark:text-rose-300">
              {adminUnlockError}
            </div>
          )}
          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Unlock className="w-4 h-4" />
            <span>دخول مدير النظام</span>
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-5 text-xs">
      {/* Unified Admin Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <UserCog className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              مركز مدير النظام وإدارة المستخدمين
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              الجلسة النشطة: {currentRolePermissions.name} · إضافة الموظفين وتعديل تفاصيل عملهم وصلاحياتهم والأمان والرقابة
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddUser}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>إضافة مستخدم جديد</span>
          </button>
          <button
            type="button"
            onClick={onOpenAuditLog}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-500 font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>سجل المراقبة ({auditLogs.length})</span>
          </button>
          <button
            type="button"
            onClick={lockApp}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Lock className="w-4 h-4" />
            <span>قفل الآن</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Strip (Flat single-elevation) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">حسابات المستخدمين</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-lg font-black text-slate-900 dark:text-white font-mono tabular-nums">
              {systemUsers.length}
            </span>
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
              {activeUsersCount} نشط
            </span>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">قفل النظام (PIN)</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-sm font-black text-slate-900 dark:text-white">
              {securitySettings.pinEnabled ? 'مفعّل' : 'معطّل'}
            </span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {securitySettings.adminOnlyUnlock ? 'حصري للمدير' : 'متعدد الحسابات'}
            </span>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">محاولات PIN خاطئة</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-lg font-black text-slate-900 dark:text-white font-mono tabular-nums">
              {unacknowledgedFailedPins.length}
            </span>
            <span className="text-[11px] text-slate-500">تنبيه جديد</span>
          </div>
        </div>
        <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40">
          <div className="text-[11px] text-slate-500 dark:text-slate-400">سلامة قاعدة البيانات</div>
          <div className="mt-1 flex items-baseline justify-between">
            <span className="text-sm font-black text-emerald-600 dark:text-emerald-400">
              {fkReport.isHealthy ? 'سليمة 100%' : 'تحتاج فحص'}
            </span>
            <span className="text-[11px] font-mono text-slate-500 tabular-nums">
              {fkReport.totalRecords} سجل
            </span>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs inside Admin Center */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 dark:border-slate-800 pb-3">
        {[
          { id: 'users' as AdminSubTab, label: `المستخدمون وتفاصيل عملهم (${systemUsers.length})`, icon: UserCog },
          { id: 'security' as AdminSubTab, label: 'سياسات الأمان والقفل والوظائف', icon: ShieldCheck },
          { id: 'audit_system' as AdminSubTab, label: 'الرقابة، النسخ، وضبط النظام', icon: Sliders },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = subTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-slate-900 dark:bg-teal-600 text-white'
                  : 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* =================================================================== */}
      {/* TAB 1: USERS CRUD & DETAILED WORK CONFIGURATION                     */}
      {/* =================================================================== */}
      {subTab === 'users' && (
        <div className="space-y-4">
          {/* Add / Edit User Detailed Workbench */}
          {isEditorOpen && (
            <form
              onSubmit={handleSaveUser}
              className="p-4 sm:p-5 rounded-2xl border border-teal-500/60 dark:border-teal-700 bg-slate-50/70 dark:bg-slate-900 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <UserPlus className="w-4 h-4 text-teal-600" />
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {draft.id ? `تعديل بيانات وتفاصيل عمل: ${draft.fullName}` : 'إضافة مستخدم جديد وتخصيص عمله'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="إغلاق المحرر"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {formError && (
                <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold">
                  {formError}
                </div>
              )}

              {/* Section A: Identity & Access */}
              <div className="space-y-2.5">
                <div className="font-extrabold text-slate-800 dark:text-slate-200">
                  1. بيانات الهوية والدخول
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      الاسم الكامل *
                    </label>
                    <input
                      type="text"
                      required
                      value={draft.fullName}
                      onChange={(e) => setDraft((p) => ({ ...p, fullName: e.target.value }))}
                      placeholder="مثال: أحمد محمد السالم"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      اسم الدخول / الكود الوظيفي
                    </label>
                    <input
                      type="text"
                      value={draft.username}
                      onChange={(e) => setDraft((p) => ({ ...p, username: e.target.value }))}
                      placeholder="مثال: ahmed_pos"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      رقم الهاتف
                    </label>
                    <input
                      type="tel"
                      value={draft.phone}
                      onChange={(e) => setDraft((p) => ({ ...p, phone: e.target.value }))}
                      placeholder="77xxxxxxx"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      الدور الأساسي في النظام
                    </label>
                    <select
                      value={draft.baseRole}
                      onChange={(e) => {
                        const nextRole = e.target.value as StaffRoleKey;
                        setDraft((p) => ({
                          ...p,
                          baseRole: nextRole,
                          canSwitchBranch: nextRole === 'admin',
                          canViewAllBranchesReports: nextRole === 'admin',
                          assignedBranchId: nextRole === 'admin' ? 'all' : p.assignedBranchId,
                          jobTitle:
                            p.id
                              ? p.jobTitle
                              : ROLE_LABELS[nextRole].split('(')[0].trim(),
                          permissions: buildDefaultPermissions(nextRole),
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    >
                      {(Object.keys(ROLE_LABELS) as StaffRoleKey[]).map((rk) => (
                        <option key={rk} value={rk}>
                          {ROLE_LABELS[rk]}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      المسمى الوظيفي الدقيق
                    </label>
                    <input
                      type="text"
                      value={draft.jobTitle}
                      onChange={(e) => setDraft((p) => ({ ...p, jobTitle: e.target.value }))}
                      placeholder="مثال: كاشير الفترة المسائية"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        رمز PIN (4-6 أرقام) *
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={draft.pin}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            pin: e.target.value.replace(/\D/g, '').slice(0, 6),
                          }))
                        }
                        className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold text-center tracking-widest"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        حالة الحساب
                      </label>
                      <select
                        value={draft.status}
                        onChange={(e) =>
                          setDraft((p) => ({
                            ...p,
                            status: e.target.value as 'active' | 'suspended',
                          }))
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                      >
                        <option value="active">نشط (يعمل)</option>
                        <option value="suspended">موقوف مؤقتاً</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Section B: Detailed Work Scope & Operational Limits */}
              <div className="space-y-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="font-extrabold text-slate-800 dark:text-slate-200">
                  2. تفاصيل العمل اليومي، الموقع، والحدود المالية
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      الفرع المخصص للمستخدم
                    </label>
                    <select
                      value={draft.assignedBranchId}
                      onChange={(e) => {
                        const nextBrId = e.target.value;
                        const matchedBr = branches.find((b) => b.id === nextBrId);
                        setDraft((p) => ({
                          ...p,
                          assignedBranchId: nextBrId,
                          assignedWarehouseId: matchedBr?.defaultWarehouseId || p.assignedWarehouseId,
                          assignedDrawerId: matchedBr?.defaultCashDrawerId || p.assignedDrawerId,
                        }));
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    >
                      <option value="all">جميع الفروع (صلاحية المدير)</option>
                      {branches.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.code} - {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      المخزن المخصص للعمل
                    </label>
                    <select
                      value={draft.assignedWarehouseId}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, assignedWarehouseId: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    >
                      <option value="">جميع المخازن (بدون تقييد)</option>
                      {warehouses.map((w) => (
                        <option key={w.id} value={w.id}>
                          {w.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      الصندوق النقدي المخصص
                    </label>
                    <select
                      value={draft.assignedDrawerId}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, assignedDrawerId: e.target.value }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                    >
                      <option value="">أي صندوق متاح</option>
                      {cashDrawers.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.currencySymbol})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      أيام الدوام / الوردية
                    </label>
                    <input
                      type="text"
                      value={draft.workDays}
                      onChange={(e) => setDraft((p) => ({ ...p, workDays: e.target.value }))}
                      placeholder="السبت - الخميس"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        بداية الدوام
                      </label>
                      <input
                        type="time"
                        value={draft.workShiftStart}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, workShiftStart: e.target.value }))
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                        نهاية الدوام
                      </label>
                      <input
                        type="time"
                        value={draft.workShiftEnd}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, workShiftEnd: e.target.value }))
                        }
                        className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      سقف الخصم المسموح (%)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={draft.maxDiscountPercent}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          maxDiscountPercent: Math.max(0, Math.min(100, parseFloat(e.target.value) || 0)),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      الحد الأقصى للفاتورة (ر.ي · 0 = مفتوح)
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={1000}
                      value={draft.maxInvoiceAmountYER}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          maxInvoiceAmountYER: Math.max(0, parseFloat(e.target.value) || 0),
                        }))
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold tabular-nums"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    مهام وتعليمات العمل المخصصة لهذا المستخدم
                  </label>
                  <input
                    type="text"
                    value={draft.notes}
                    onChange={(e) => setDraft((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="اكتب مهام الموظف أو أي قيود إضافية على الصندوق والمخزن..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.canSwitchBranch}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, canSwitchBranch: e.target.checked }))
                      }
                      className="w-4 h-4 accent-teal-600 rounded"
                    />
                    <span>السماح بتبديل الفرع على الجهاز</span>
                  </label>
                  <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.canViewAllBranchesReports}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          canViewAllBranchesReports: e.target.checked,
                        }))
                      }
                      className="w-4 h-4 accent-teal-600 rounded"
                    />
                    <span>صلاحية التقارير المجمعة لجميع الفروع</span>
                  </label>
                </div>
              </div>

              {/* Section C: 15 Granular Work Permissions */}
              <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-extrabold text-slate-800 dark:text-slate-200">
                    3. الصلاحيات التفصيلية للمهام ({countEnabledPerms(draft.permissions)} من {Object.keys(draft.permissions).length} مفعلة)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => ({
                          ...p,
                          permissions: buildDefaultPermissions(p.baseRole),
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      افتراضيات الوظيفة
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => {
                          const all = { ...p.permissions };
                          (Object.keys(all) as Array<keyof SystemUserWorkPermissions>).forEach(
                            (k) => {
                              all[k] = true;
                            }
                          );
                          return { ...p, permissions: all };
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      تفعيل الكل
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((p) => {
                          const none = { ...p.permissions };
                          (Object.keys(none) as Array<keyof SystemUserWorkPermissions>).forEach(
                            (k) => {
                              none[k] = false;
                            }
                          );
                          return { ...p, permissions: none };
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-slate-200 dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      إلغاء الكل
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {WORK_PERMISSION_GROUPS.map((grp) => (
                    <div
                      key={grp.group}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 space-y-2"
                    >
                      <div className="font-black text-teal-700 dark:text-teal-400 text-[11px] pb-1.5 border-b border-slate-100 dark:border-slate-800">
                        {grp.group}
                      </div>
                      <div className="space-y-1.5">
                        {grp.items.map((item) => {
                          const checked = draft.permissions[item.key];
                          return (
                            <label
                              key={item.key}
                              className="flex items-start gap-2.5 p-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={(e) =>
                                  setDraft((p) => ({
                                    ...p,
                                    permissions: {
                                      ...p.permissions,
                                      [item.key]: e.target.checked,
                                    },
                                  }))
                                }
                                className="w-4 h-4 accent-teal-600 rounded mt-0.5 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900 dark:text-white">
                                  {item.label}
                                </div>
                                <div className="text-[10px] text-slate-500 dark:text-slate-400">
                                  {item.desc}
                                </div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsEditorOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{draft.id ? 'حفظ تعديلات المستخدم' : 'إنشاء وتفعيل المستخدم'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Filter & Search Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="ابحث باسم المستخدم، المسمى الوظيفي، أو الهاتف..."
                className="w-full pr-9 pl-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 font-semibold"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as 'all' | StaffRoleKey)}
              className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
            >
              <option value="all">جميع الأدوار ({systemUsers.length})</option>
              {(Object.keys(ROLE_LABELS) as StaffRoleKey[]).map((rk) => (
                <option key={rk} value={rk}>
                  {ROLE_LABELS[rk].split('(')[0].trim()}
                </option>
              ))}
            </select>
            {activeSystemUser && (
              <button
                type="button"
                onClick={() => {
                  switchActiveRole('admin', securitySettings.pins.admin);
                  onNotify('تمت العودة إلى حساب المدير العام الافتراضي.');
                }}
                className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                العودة لحساب المدير الافتراضي
              </button>
            )}
          </div>

          {/* Users Directory */}
          {filteredUsers.length === 0 ? (
            <div className="p-8 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-3">
              <UserCog className="w-10 h-10 mx-auto text-slate-400" />
              <div className="text-sm font-black text-slate-800 dark:text-slate-100">
                {systemUsers.length === 0
                  ? 'لم يتم إضافة مستخدمين مخصصين بعد'
                  : 'لا توجد نتائج مطابقة للبحث'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                أضف موظفيك وحساباتهم الشخصية من هنا (كاشير، محاسب، أمين مخزن، مدير فرعي) وحدد لكل مستخدم رمزه السري، مخزنه، صندوقه، ساعات دوامه، وسقف الخصم وصلاحياته بدقة.
              </p>
              {systemUsers.length === 0 && (
                <button
                  type="button"
                  onClick={openAddUser}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>إضافة أول مستخدم الآن</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
              {filteredUsers.map((u) => {
                const brName =
                  !u.assignedBranchId || u.assignedBranchId === 'all'
                    ? 'جميع الفروع'
                    : branches.find((b) => b.id === u.assignedBranchId)?.name || 'فرع محدد';
                const whName =
                  warehouses.find((w) => w.id === u.assignedWarehouseId)?.name || 'جميع المخازن';
                const drawerName =
                  cashDrawers.find((d) => d.id === u.assignedDrawerId)?.name || 'أي صندوق';
                const isCurrentSession = securitySettings.activeUserId === u.id;
                const enabledCount = countEnabledPerms(u.permissions);

                return (
                  <div
                    key={u.id}
                    className={`p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                      isCurrentSession
                        ? 'bg-teal-50/40 dark:bg-teal-950/20'
                        : 'bg-white dark:bg-slate-900'
                    }`}
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-slate-900 dark:text-white">
                          {u.fullName}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                          {u.jobTitle} · {ROLE_LABELS[u.baseRole].split('(')[0].trim()}
                        </span>
                        <span
                          className={`text-[11px] font-bold ${
                            u.status === 'active'
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {u.status === 'active' ? 'نشط' : 'موقوف'}
                        </span>
                        {isCurrentSession && (
                          <span className="text-[11px] font-black text-teal-700 dark:text-teal-300">
                            · الجلسة النشطة الآن
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Building2 className="w-3 h-3 text-teal-600" />
                          <strong className="text-slate-800 dark:text-slate-200">{brName}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-slate-400" />
                          PIN: <strong className="font-mono text-slate-800 dark:text-slate-200">{u.pin}</strong>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <WarehouseIcon className="w-3 h-3 text-slate-400" />
                          {whName}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Wallet className="w-3 h-3 text-slate-400" />
                          {drawerName}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3 text-slate-400" />
                          {u.workShiftStart || '08:00'}–{u.workShiftEnd || '22:00'}
                        </span>
                        <span>سقف الخصم: {u.maxDiscountPercent}%</span>
                        <span>
                          حد الفاتورة:{' '}
                          {u.maxInvoiceAmountYER > 0
                            ? `${u.maxInvoiceAmountYER.toLocaleString('en-US')} ر.ي`
                            : 'مفتوح'}
                        </span>
                        <span className="font-bold text-teal-700 dark:text-teal-400">
                          {enabledCount}/{Object.keys(u.permissions).length} صلاحية
                        </span>
                      </div>

                      {u.notes && (
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          مهام: {u.notes}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {!isCurrentSession && u.status === 'active' && (
                        <button
                          type="button"
                          onClick={() => {
                            const res = switchActiveSystemUser(u.id);
                            onNotify(res.message);
                          }}
                          className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 font-bold cursor-pointer whitespace-nowrap"
                        >
                          <ArrowLeftRight className="w-3.5 h-3.5 text-teal-600" />
                          <span>تبديل الدخول</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditUser(u)}
                        className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>تعديل العمل</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleSystemUserStatus(u.id);
                          onNotify(
                            u.status === 'active'
                              ? `تم إيقاف حساب (${u.fullName}) مؤقتاً.`
                              : `تم إعادة تفعيل حساب (${u.fullName}).`
                          );
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border font-bold cursor-pointer whitespace-nowrap ${
                          u.status === 'active'
                            ? 'border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30'
                            : 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/70 dark:bg-emerald-950/30'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>{u.status === 'active' ? 'إيقاف' : 'تفعيل'}</span>
                      </button>

                      {confirmDeleteUserId === u.id ? (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              deleteSystemUser(u.id);
                              setConfirmDeleteUserId(null);
                              onNotify(`تم حذف المستخدم (${u.fullName}).`);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                          >
                            تأكيد الحذف
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUserId(null)}
                            className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUserId(u.id)}
                          aria-label={`حذف ${u.fullName}`}
                          className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 2: ADMIN SECURITY POLICIES, LOCKING, HOURS, WIFI & ROLE MATRIX  */}
      {/* =================================================================== */}
      {subTab === 'security' && (
        <div className="space-y-4">
          {/* PIN & Lock Controls */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-black text-sm text-slate-900 dark:text-white">
              سياسات القفل والدخول السريع (PIN & البصمة)
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">تفعيل قفل النظام برمز PIN</div>
                  <div className="text-[11px] text-slate-500">طلب الرمز عند تشغيل التطبيق أو القفل</div>
                </div>
                <input
                  type="checkbox"
                  checked={securitySettings.pinEnabled}
                  onChange={(e) =>
                    updateSecuritySettings({
                      pinEnabled: e.target.checked,
                      autoLockOnStart: e.target.checked,
                    })
                  }
                  className="w-4 h-4 accent-teal-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">قفل حصري لمدير النظام فقط</div>
                  <div className="text-[11px] text-slate-500">إخفاء حسابات الموظفين في شاشة القفل</div>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(securitySettings.adminOnlyUnlock)}
                  onChange={(e) => updateSecuritySettings({ adminOnlyUnlock: e.target.checked })}
                  className="w-4 h-4 accent-amber-600 rounded"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer">
                <div className="flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-teal-600 shrink-0" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">الدخول بالبصمة (WebAuthn)</div>
                    <div className="text-[11px] text-slate-500">فتح التطبيق ببصمة الجهاز أو Face ID</div>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={securitySettings.biometricEnabled}
                  onChange={(e) => updateSecuritySettings({ biometricEnabled: e.target.checked })}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
              </label>

              <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">مؤقت القفل عند الخمول</div>
                  <div className="text-[11px] text-slate-500">قفل الشاشة آلياً عند عدم النشاط</div>
                </div>
                <select
                  value={storeSettings.idleAutoLockMinutes ?? 0}
                  onChange={(e) => {
                    updateStoreSettings({ idleAutoLockMinutes: parseInt(e.target.value) || 0 });
                    onNotify('تم تحديث مؤقت القفل التلقائي.');
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
                >
                  <option value={0}>معطل</option>
                  <option value={3}>3 دقائق</option>
                  <option value={5}>5 دقائق</option>
                  <option value={15}>15 دقيقة</option>
                  <option value={30}>30 دقيقة</option>
                </select>
              </div>
            </div>

            {/* Master Role PINs */}
            <div className="pt-2">
              <div className="font-bold text-slate-700 dark:text-slate-300 mb-2">
                رموز الدخول القياسية للأدوار الافتراضية (تعمل كبديل سريع للمستخدمين):
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {rolePermissions.map((r) => (
                  <div
                    key={r.role}
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950"
                  >
                    <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                      {r.name.split('(')[0].trim()}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={securitySettings.pins[r.role]}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                        updateSecuritySettings({
                          pins: { ...securitySettings.pins, [r.role]: val },
                        });
                      }}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center tracking-widest"
                    />
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Standard Role Permission Matrix */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="font-black text-sm text-slate-900 dark:text-white">
              مصفوفة صلاحيات الأدوار القياسية (عند الدخول بدون حساب مستخدم فردي)
            </div>
            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-xs text-right">
                <thead className="bg-slate-50 dark:bg-slate-800 font-bold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="p-2.5">الدور</th>
                    <th className="p-2.5 text-center">مبيعات</th>
                    <th className="p-2.5 text-center">تعديل أسعار</th>
                    <th className="p-2.5 text-center">تقارير</th>
                    <th className="p-2.5 text-center">مستودع</th>
                    <th className="p-2.5 text-center">نسخ احتياطي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {rolePermissions.map((r) => (
                    <tr key={r.id}>
                      <td className="p-2.5 font-bold">{r.name}</td>
                      {(
                        [
                          'canCreateSales',
                          'canEditPrices',
                          'canViewReports',
                          'canManageWarehouse',
                          'canExportBackup',
                        ] as const
                      ).map((field) => (
                        <td key={field} className="p-2.5 text-center">
                          <input
                            type="checkbox"
                            checked={r[field]}
                            onChange={() => {
                              updateRolePermission(r.id, field, !r[field]);
                              onNotify(`تم تحديث صلاحية (${r.name.split('(')[0].trim()}).`);
                            }}
                            className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Working Hours, WiFi Restriction, Privacy Mask & Failed PIN Monitor */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-teal-600" />
                  <span>ساعات الدوام الرسمي للنظام</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.workingHoursLockEnabled)}
                  onChange={(e) => {
                    updateStoreSettings({ workingHoursLockEnabled: e.target.checked });
                    onNotify(e.target.checked ? 'تم تفعيل قفل ساعات العمل.' : 'تم إيقاف قفل ساعات العمل.');
                  }}
                  className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-500">من:</span>
                <input
                  type="time"
                  value={storeSettings.workingHoursStart || '07:00'}
                  onChange={(e) => updateStoreSettings({ workingHoursStart: e.target.value })}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
                <span className="text-slate-500">إلى:</span>
                <input
                  type="time"
                  value={storeSettings.workingHoursEnd || '23:00'}
                  onChange={(e) => updateStoreSettings({ workingHoursEnd: e.target.value })}
                  className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer font-semibold">
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.autoLogoutOnExit)}
                  onChange={(e) => updateStoreSettings({ autoLogoutOnExit: e.target.checked })}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>القفل التلقائي عند مغادرة نافذة المتصفح</span>
              </label>
            </div>

            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Wifi className="w-4 h-4 text-sky-600" />
                  <span>تقييد شبكة المحل والخصوصية</span>
                </span>
                <input
                  type="checkbox"
                  checked={Boolean(storeSettings.wifiRestrictionEnabled)}
                  onChange={(e) => updateStoreSettings({ wifiRestrictionEnabled: e.target.checked })}
                  className="w-4 h-4 accent-teal-600 rounded cursor-pointer"
                />
              </div>
              <input
                type="text"
                value={storeSettings.allowedWifiIpPrefix || ''}
                onChange={(e) => updateStoreSettings({ allowedWifiIpPrefix: e.target.value })}
                placeholder="بادئة IP شبكة المحل (مثال: 192.168.1.)"
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono"
              />
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(storeSettings.privacyMaskMode)}
                    onChange={togglePrivacyMask}
                    className="w-4 h-4 accent-amber-600 rounded"
                  />
                  <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                  <span>تمويه الأرقام المالية (•••••)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(storeSettings.preventScreenshotsMode)}
                    onChange={(e) => updateStoreSettings({ preventScreenshotsMode: e.target.checked })}
                    className="w-4 h-4 accent-teal-600 rounded"
                  />
                  <span>تعتيم الشاشة عند فقد التركيز</span>
                </label>
              </div>
            </div>
          </div>

          {/* Failed PIN Breach Monitor */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>سجل محاولات الدخول الخاطئة ({failedPinAttempts.length})</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={storeSettings.alertOnFailedPin !== false}
                    onChange={(e) => updateStoreSettings({ alertOnFailedPin: e.target.checked })}
                    className="w-4 h-4 accent-teal-600 rounded"
                  />
                  <span>رصد تلقائي</span>
                </label>
                {unacknowledgedFailedPins.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      dismissFailedPinAlerts();
                      onNotify('تم تصفير تنبيهات المحاولات الفاشلة.');
                    }}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                  >
                    تأكيد قراءة التنبيهات
                  </button>
                )}
              </div>
            </div>
            {failedPinAttempts.length === 0 ? (
              <div className="text-[11px] text-slate-500">
                لا توجد أي محاولات دخول فاشلة مسجلة.
              </div>
            ) : (
              <div className="max-h-36 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl">
                {failedPinAttempts.slice(0, 10).map((f) => (
                  <div
                    key={f.id}
                    className="px-3 py-2 flex items-center justify-between text-[11px]"
                  >
                    <span className="font-bold text-slate-700 dark:text-slate-300">
                      محاولة دخول فاشلة لحساب/دور: {f.attemptedRole}
                    </span>
                    <span className="font-mono text-slate-400 tabular-nums">
                      {new Date(f.timestamp).toLocaleString('ar-YE')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: AUDIT LOG, SNAPSHOTS, MAINTENANCE & CRITICAL RESETS          */}
      {/* =================================================================== */}
      {subTab === 'audit_system' && (
        <div className="space-y-4">
          {/* Audit & Confidential Export */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-black text-sm text-slate-900 dark:text-white">
                  الرقابة والتدقيق السري (Audit Trail)
                </div>
                <div className="text-[11px] text-slate-500">
                  تعقب كافة عمليات الحذف والتعديل وإدارة المستخدمين والبيع تحت التكلفة ({auditLogs.length} حدث)
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const res = exportConfidentialSecurityReport({
                      storeName: storeSettings.storeName || 'تاجر سوفت',
                      auditLogs,
                      rolePermissions,
                      isHealthy: fkReport.isHealthy,
                      totalRecords: fkReport.totalRecords,
                    });
                    onNotify(res.message);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تقرير الأمان السري</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenAuditLog}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  <span>فتح السجل الكامل</span>
                </button>
              </div>
            </div>

            {auditLogs.length > 0 && (
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl divide-y divide-slate-100 dark:divide-slate-800 max-h-48 overflow-y-auto">
                {auditLogs.slice(0, 8).map((log) => (
                  <div
                    key={log.id}
                    className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <span
                        className={`font-black ml-1.5 ${
                          log.severity === 'critical'
                            ? 'text-rose-600'
                            : log.severity === 'warning'
                            ? 'text-amber-600'
                            : 'text-teal-600'
                        }`}
                      >
                        [{log.actorName}]
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{log.description}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
                      {log.date} · {log.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Emergency Snapshots & Backup */}
          <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-black text-sm text-slate-900 dark:text-white">
                  النسخ الاحتياطي ولقطات الاستعادة الفورية
                </div>
                <div className="text-[11px] text-slate-500">
                  إنشاء لقطة محلية أو تنزيل نسخة JSON شاملة تتضمن حسابات المستخدمين
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await quickBackupToPhone();
                    onNotify(res.message);
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>نسخ سريع (.json)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const json = exportDatabaseJson();
                    const blob = new Blob([json], { type: 'application/json' });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement('a');
                    a.href = url;
                    a.download = `tajer-admin-backup-${new Date().toISOString().split('T')[0]}.json`;
                    a.click();
                    URL.revokeObjectURL(url);
                    onNotify('تم تنزيل ملف النسخة الكاملة بنجاح.');
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>تصدير قاعدة البيانات</span>
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await createLocalSnapshot();
                    onNotify(ok ? 'تم حفظ لقطة استعادة جديدة.' : 'تعذر حفظ اللقطة.');
                  }}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-600 text-white font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>+ لقطة فورية</span>
                </button>
              </div>
            </div>

            {autoSnapshots.length > 0 && (
              <div className="space-y-1.5 max-h-40 overflow-y-auto">
                {autoSnapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800"
                  >
                    <div>
                      <div className="font-mono font-bold">
                        {new Date(snap.savedAt).toLocaleString('ar-YE')}
                      </div>
                      <div className="text-[10px] text-slate-500 tabular-nums">
                        {snap.invoicesCount} فاتورة · {snap.productsCount} صنف · {snap.vouchersCount} سند
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        restoreLocalSnapshot(snap.payload);
                        onNotify('تمت استعادة اللقطة بنجاح.');
                      }}
                      className="px-3 py-1 rounded-lg bg-emerald-600 text-white font-bold cursor-pointer"
                    >
                      استعادة
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Maintenance Mode & Critical Resets */}
          <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/30 dark:bg-rose-950/10 space-y-4">
            <label className="flex items-center justify-between gap-3 cursor-pointer pb-3 border-b border-rose-200/70 dark:border-rose-900/40">
              <div>
                <div className="font-black text-slate-900 dark:text-white">
                  وضع الصيانة المؤقت لقفل الواجهات أثناء الجرد
                </div>
                <div className="text-[11px] text-slate-500">
                  يعرض تنبيهاً أعلى النظام لإيقاف الحركات مؤقتاً لحين انتهاء المراجعة
                </div>
              </div>
              <input
                type="checkbox"
                checked={Boolean(storeSettings.maintenanceMode)}
                onChange={(e) => {
                  updateStoreSettings({ maintenanceMode: e.target.checked });
                  onNotify(e.target.checked ? 'تم تفعيل وضع الصيانة.' : 'تم إنهاء وضع الصيانة.');
                }}
                className="w-4 h-4 accent-rose-600 rounded"
              />
            </label>

            {/* Selective Reset */}
            <div className="space-y-2.5">
              <div className="font-black text-amber-900 dark:text-amber-300">
                التصفير المالي الموجه (مسح الحركات مع إبقاء الدليل)
              </div>
              <div className="flex flex-wrap gap-4">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selKeepProducts}
                    onChange={(e) => setSelKeepProducts(e.target.checked)}
                    className="w-4 h-4 accent-amber-600 rounded"
                  />
                  <span>الاحتفاظ بالأصناف والمخازن</span>
                </label>
                {selKeepProducts && (
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selZeroQty}
                      onChange={(e) => setSelZeroQty(e.target.checked)}
                      className="w-4 h-4 accent-amber-600 rounded"
                    />
                    <span>تصفير كميات المخزون</span>
                  </label>
                )}
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selKeepAccounts}
                    onChange={(e) => setSelKeepAccounts(e.target.checked)}
                    className="w-4 h-4 accent-amber-600 rounded"
                  />
                  <span>الاحتفاظ بأسماء العملاء والموردين</span>
                </label>
              </div>
              {confirmSelectiveReset ? (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-rose-700 dark:text-rose-300">
                    تأكيد مسح الفواتير والسندات والقيود؟
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      selectiveFactoryReset({
                        keepProducts: selKeepProducts,
                        zeroProductQuantities: selZeroQty,
                        keepAccounts: selKeepAccounts,
                      });
                      setConfirmSelectiveReset(false);
                      onNotify('تمت إعادة التهيئة الموجهة بنجاح.');
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
                  >
                    نعم، نفّذ التصفير الموجه
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSelectiveReset(false)}
                    className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-bold cursor-pointer"
                  >
                    إلغاء
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmSelectiveReset(true)}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold cursor-pointer"
                >
                  تنفيذ تصفير مالي موجه
                </button>
              )}
            </div>

            {/* Clean Slate & Full Factory Reset */}
            <div className="pt-3 border-t border-rose-200/70 dark:border-rose-900/40 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {confirmCleanSlate ? (
                  <div className="flex items-center gap-1.5">
                    <span className="font-bold text-rose-700 dark:text-rose-300">تأكيد تصفير الجداول؟</span>
                    <button
                      type="button"
                      onClick={() => {
                        resetToDefaults();
                        setConfirmCleanSlate(false);
                        onNotify('تمت العودة لحالة البداية النظيفة (Clean Slate).');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                    >
                      تأكيد
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmCleanSlate(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmCleanSlate(true)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-rose-700 dark:text-rose-300 font-bold cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>تصفير الجداول (Clean Slate)</span>
                  </button>
                )}

                {factoryStep === 0 && (
                  <button
                    type="button"
                    onClick={() => setFactoryStep(1)}
                    className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>ضبط المصنع الشامل</span>
                  </button>
                )}
              </div>

              {factoryStep === 1 && (
                <div className="w-full p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-300 dark:border-rose-800 flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-rose-800 dark:text-rose-200">
                    تحذير (1/2): سيتم مسح جميع البيانات والإعدادات والعودة لحالة المصنع.
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFactoryStep(2)}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                    >
                      متابعة للتأكيد النهائي
                    </button>
                    <button
                      type="button"
                      onClick={() => setFactoryStep(0)}
                      className="px-3 py-1.5 rounded-lg bg-white dark:bg-slate-800 font-bold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {factoryStep === 2 && (
                <div className="w-full p-3 rounded-xl bg-rose-600 text-white flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">
                    التأكيد النهائي (2/2): اضغط تنفيذ لمسح كافة البيانات وإعادة الضبط.
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        factoryResetAll();
                        setFactoryStep(0);
                        onNotify('تم تنفيذ ضبط المصنع الشامل للنظام.');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-white text-rose-700 font-black cursor-pointer"
                    >
                      تنفيذ ضبط المصنع
                    </button>
                    <button
                      type="button"
                      onClick={() => setFactoryStep(0)}
                      className="px-3 py-1.5 rounded-lg bg-rose-800 text-white font-bold cursor-pointer"
                    >
                      تراجع
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
