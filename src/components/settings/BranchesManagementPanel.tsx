import React, { useState } from 'react';
import {
  Building2,
  Plus,
  Edit3,
  Trash2,
  Power,
  CheckCircle2,
  Cloud,
  RefreshCw,
  Warehouse as WarehouseIcon,
  Wallet,
  UserCheck,
  Laptop,
  Smartphone,
  BarChart3,
  ArrowLeftRight,
  Lock,
  Save,
  X,
  Phone,
  MapPin,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { BranchRecord } from '../../types';

interface BranchesManagementPanelProps {
  onNotify: (msg: string) => void;
}

interface BranchDraft {
  id?: string;
  code: string;
  name: string;
  location: string;
  phone: string;
  managerName: string;
  defaultWarehouseId: string;
  defaultCashDrawerId: string;
  isMain: boolean;
  isActive: boolean;
  createDefaultResources: boolean;
}

export const BranchesManagementPanel: React.FC<BranchesManagementPanelProps> = ({
  onNotify,
}) => {
  const {
    branches,
    activeBranch,
    canCurrentUserSwitchBranch,
    canCurrentUserViewAllBranches,
    switchActiveBranch,
    addBranch,
    updateBranch,
    deleteBranch,
    warehouses,
    cashDrawers,
    systemUsers,
    securitySettings,
    switchActiveSystemUser,
    switchActiveRole,
    networkDevices,
    firebaseUser,
    effectiveDisplayName,
    cloudSyncStatus,
    isSyncing,
    isOnline,
    lastSynced,
    refreshCloudWorkspaceNow,
    openWorkspaceNode,
    invoices,
    vouchers,
  } = useApp();

  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [pinTargetBranchId, setPinTargetBranchId] = useState<string | null>(null);

  const [draft, setDraft] = useState<BranchDraft>({
    code: '',
    name: '',
    location: '',
    phone: '',
    managerName: '',
    defaultWarehouseId: '',
    defaultCashDrawerId: '',
    isMain: false,
    isActive: true,
    createDefaultResources: true,
  });

  const openAddBranch = () => {
    const nextCode = String(branches.length + 1).padStart(2, '0');
    setDraft({
      code: nextCode,
      name: `الفرع ${branches.length + 1}`,
      location: '',
      phone: '',
      managerName: '',
      defaultWarehouseId: '',
      defaultCashDrawerId: '',
      isMain: false,
      isActive: true,
      createDefaultResources: true,
    });
    setFormError(null);
    setIsEditorOpen(true);
  };

  const openEditBranch = (b: BranchRecord) => {
    setDraft({
      id: b.id,
      code: b.code,
      name: b.name,
      location: b.location || '',
      phone: b.phone || '',
      managerName: b.managerName || '',
      defaultWarehouseId: b.defaultWarehouseId || '',
      defaultCashDrawerId: b.defaultCashDrawerId || '',
      isMain: Boolean(b.isMain),
      isActive: b.isActive !== false,
      createDefaultResources: false,
    });
    setFormError(null);
    setIsEditorOpen(true);
  };

  const handleSaveBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      setFormError('يرجى إدخال اسم الفرع.');
      return;
    }

    if (draft.id) {
      const existing = branches.find((b) => b.id === draft.id);
      if (!existing) return;
      const res = updateBranch({
        ...existing,
        code: draft.code,
        name: draft.name,
        location: draft.location,
        phone: draft.phone,
        managerName: draft.managerName,
        defaultWarehouseId: draft.defaultWarehouseId || undefined,
        defaultCashDrawerId: draft.defaultCashDrawerId || undefined,
        isMain: draft.isMain,
        isActive: draft.isActive,
      });
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      onNotify(res.message);
    } else {
      const res = addBranch({
        code: draft.code,
        name: draft.name,
        location: draft.location,
        phone: draft.phone,
        managerName: draft.managerName,
        defaultWarehouseId: draft.defaultWarehouseId || undefined,
        defaultCashDrawerId: draft.defaultCashDrawerId || undefined,
        isMain: draft.isMain,
        isActive: draft.isActive,
        createDefaultResources: draft.createDefaultResources,
      });
      if (!res.ok) {
        setFormError(res.message);
        return;
      }
      onNotify(res.message);
    }

    setIsEditorOpen(false);
    setFormError(null);
  };

  const handleSelectBranch = (branchId: string) => {
    if (branchId === activeBranch.id) return;
    if (!canCurrentUserSwitchBranch) {
      setPinTargetBranchId(branchId);
      setAdminPinInput('');
      return;
    }
    const res = switchActiveBranch(branchId);
    onNotify(res.message);
  };

  const handleConfirmPinSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinTargetBranchId) return;
    const res = switchActiveBranch(pinTargetBranchId, adminPinInput);
    onNotify(res.message);
    if (res.ok) {
      setPinTargetBranchId(null);
      setAdminPinInput('');
    }
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header */}
      <div className="pb-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              إدارة الفروع والعمل السحابي المشترك
            </h2>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              اربط الفرع 1 والفرع 2 بقاعدة بيانات سحابية موحدة للمدير مع تخصيص المخزن والصندوق والمستخدمين لكل فرع
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openAddBranch}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة فرع جديد</span>
          </button>
          <button
            type="button"
            onClick={() =>
              openWorkspaceNode({
                id: 'reports:branches',
                label: 'تقارير الفروع والعملات',
                tab: 'reports',
                treeNodeId: 'reports:branches',
                subConfig: {
                  reportsView: 'branches_summary',
                  reportsBranchFilter: canCurrentUserViewAllBranches ? 'all' : activeBranch.id,
                },
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-teal-500 font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
            <span>تقرير الفروع (مجمّع / مقارن)</span>
          </button>
        </div>
      </div>

      {/* Cloud Sync & Active Device Session Control */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
              <Building2 className="w-4 h-4 text-teal-600 dark:text-teal-400" />
              <span>جلسة العمل النشطة على هذا الجهاز</span>
            </div>
            {!canCurrentUserSwitchBranch && (
              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 dark:text-amber-300">
                <Lock className="w-3 h-3" />
                <span>الفرع مقيد للمستخدم</span>
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                الفرع النشط حالياً:
              </label>
              <select
                value={activeBranch.id}
                onChange={(e) => handleSelectBranch(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
              >
                {branches
                  .filter((b) => b.isActive !== false || b.id === activeBranch.id)
                  .map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.code} - {b.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                المستخدم النشط بالجلسة:
              </label>
              <select
                value={securitySettings.activeUserId || '__admin__'}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === '__admin__') {
                    const ok = switchActiveRole('admin');
                    if (ok) onNotify('تم التحويل إلى حساب المدير العام.');
                  } else {
                    const res = switchActiveSystemUser(val);
                    onNotify(res.message);
                  }
                }}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold text-slate-900 dark:text-white"
              >
                <option value="__admin__">
                  {securitySettings.activeRole === 'admin' && !securitySettings.activeUserId
                    ? `${securitySettings.activeUserName || 'مدير النظام'} (المدير العام)`
                    : 'مدير النظام العام'}
                </option>
                {systemUsers
                  .filter((u) => u.status === 'active')
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.fullName} — {u.jobTitle || u.baseRole}
                    </option>
                  ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1">
              <WarehouseIcon className="w-3.5 h-3.5 text-teal-600" />
              المخزن الافتراضي:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {warehouses.find((w) => w.id === activeBranch.defaultWarehouseId)?.name ||
                  warehouses[0]?.name ||
                  'المخزن الرئيسي'}
              </strong>
            </span>
            <span className="inline-flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-sky-600" />
              الصندوق الافتراضي:{' '}
              <strong className="text-slate-800 dark:text-slate-200">
                {cashDrawers.find((d) => d.id === activeBranch.defaultCashDrawerId)?.name ||
                  cashDrawers[0]?.name ||
                  'الصندوق الرئيسي'}
              </strong>
            </span>
          </div>
        </div>

        {/* Cloud Connection Status */}
        <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-black text-slate-900 dark:text-white">
              <Cloud className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>الربط السحابي الموحد لحساب المدير</span>
            </div>
            <span
              className={`text-[11px] font-bold ${
                firebaseUser && isOnline && cloudSyncStatus === 'synced'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {firebaseUser
                ? isOnline
                  ? 'متصل بالسحابة'
                  : 'وضع أوفلاين (حفظ مؤقت)'
                : 'وضع محلي فقط'}
            </span>
          </div>

          <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
            {firebaseUser
              ? `الحساب الموحد: ${effectiveDisplayName} (${firebaseUser.email || firebaseUser.uid.slice(0, 8)}) — أي جهاز يسجل بنفس حساب المدير ويختار فرعاً يعمل على نفس قاعدة البيانات لحظياً عبر الإنترنت.`
              : 'سجّل الدخول بحساب Google أو Facebook لحساب المدير في أجهزة الفروع لتبادل الفواتير والسندات والمخزون والحسابات تلقائياً عبر الإنترنت.'}
          </p>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
              آخر مزامنة: {lastSynced}
            </span>
            {firebaseUser && (
              <button
                type="button"
                disabled={isSyncing}
                onClick={async () => {
                  const res = await refreshCloudWorkspaceNow();
                  onNotify(res.message);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-700 text-white font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                <span>{isSyncing ? 'جارِ المزامنة...' : 'مزامنة وتحديث الفروع الآن'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Admin PIN prompt if restricted staff tries to switch branch */}
      {pinTargetBranchId && (
        <form
          onSubmit={handleConfirmPinSwitch}
          className="p-4 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50/70 dark:bg-amber-950/30 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2 text-amber-900 dark:text-amber-200 font-bold">
            <Lock className="w-4 h-4 shrink-0" />
            <span>
              تحويل الجهاز للفرع ({branches.find((b) => b.id === pinTargetBranchId)?.name}) يتطلب رمز مرور المدير:
            </span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={adminPinInput}
              onChange={(e) => setAdminPinInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="رمز المدير"
              className="w-28 px-3 py-1.5 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-900 text-center font-mono font-bold"
            />
            <button
              type="submit"
              className="px-3 py-1.5 rounded-lg bg-amber-600 text-white font-bold cursor-pointer"
            >
              تأكيد
            </button>
            <button
              type="button"
              onClick={() => setPinTargetBranchId(null)}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 font-bold cursor-pointer"
            >
              إلغاء
            </button>
          </div>
        </form>
      )}

      {/* Branch Add/Edit Editor */}
      {isEditorOpen && (
        <form
          onSubmit={handleSaveBranch}
          className="p-4 sm:p-5 rounded-2xl border border-teal-500/60 dark:border-teal-700 bg-slate-50/80 dark:bg-slate-900 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-600" />
              <span>{draft.id ? `تعديل بيانات: ${draft.name}` : 'تأسيس فرع جديد وربطه بالسحابة'}</span>
            </h3>
            <button
              type="button"
              onClick={() => setIsEditorOpen(false)}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {formError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 font-bold">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                كود الفرع
              </label>
              <input
                type="text"
                value={draft.code}
                onChange={(e) => setDraft((p) => ({ ...p, code: e.target.value }))}
                placeholder="02"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                اسم الفرع *
              </label>
              <input
                type="text"
                required
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="مثال: الفرع 2 - شارع الزبيري"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                مسؤول الفرع
              </label>
              <input
                type="text"
                value={draft.managerName}
                onChange={(e) => setDraft((p) => ({ ...p, managerName: e.target.value }))}
                placeholder="اسم مشرف الفرع"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                العنوان / الموقع
              </label>
              <input
                type="text"
                value={draft.location}
                onChange={(e) => setDraft((p) => ({ ...p, location: e.target.value }))}
                placeholder="المدينة / الشارع"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-semibold"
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
                المخزن الافتراضي للفرع
              </label>
              <select
                value={draft.defaultWarehouseId}
                onChange={(e) => setDraft((p) => ({ ...p, defaultWarehouseId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
              >
                <option value="">
                  {draft.id ? 'المخزن الرئيسي الافتراضي' : 'إنشاء مخزن خاص بالفرع تلقائياً'}
                </option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                الصندوق النقدي الافتراضي للفرع
              </label>
              <select
                value={draft.defaultCashDrawerId}
                onChange={(e) => setDraft((p) => ({ ...p, defaultCashDrawerId: e.target.value }))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 font-bold"
              >
                <option value="">
                  {draft.id ? 'الصندوق الرئيسي الافتراضي' : 'إنشاء صندوق نقدي للفرع تلقائياً'}
                </option>
                {cashDrawers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.currencySymbol})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-4 sm:col-span-2 pt-2">
              <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isMain}
                  onChange={(e) => setDraft((p) => ({ ...p, isMain: e.target.checked }))}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>تعيين كفرع رئيسي (مركز الإدارة)</span>
              </label>
              <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.isActive}
                  onChange={(e) => setDraft((p) => ({ ...p, isActive: e.target.checked }))}
                  className="w-4 h-4 accent-teal-600 rounded"
                />
                <span>الفرع نشط ومفتوح للعمل</span>
              </label>
              {!draft.id && (
                <label className="inline-flex items-center gap-2 font-bold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.createDefaultResources}
                    onChange={(e) =>
                      setDraft((p) => ({ ...p, createDefaultResources: e.target.checked }))
                    }
                    className="w-4 h-4 accent-teal-600 rounded"
                  />
                  <span>إنشاء مخزن وصندوق مخصصين للفرع</span>
                </label>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditorOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{draft.id ? 'حفظ التعديلات' : 'إنشاء وتفعيل الفرع'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Branches List */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-slate-900 dark:text-white text-sm">
            قائمة الفروع المسجلة ({branches.length})
          </h3>
          <span className="text-[11px] text-slate-500">
            كل فرع يرتبط بمخزنه وصندوقه الخاص ضمن نفس قاعدة بيانات المدير
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {branches.map((br) => {
            const isActiveOnDevice = br.id === activeBranch.id;
            const wh = warehouses.find((w) => w.id === br.defaultWarehouseId);
            const drw = cashDrawers.find((d) => d.id === br.defaultCashDrawerId);
            const brInvCount = invoices.filter(
              (i) => i.branchId === br.id || i.branchName === br.name
            ).length;
            const brVchCount = vouchers.filter(
              (v) => v.branchId === br.id || v.branchName === br.name
            ).length;
            const connectedDevs = networkDevices.filter(
              (d) => d.branchId === br.id || d.branchName === br.name
            ).length;

            return (
              <div
                key={br.id}
                className={`p-4 rounded-2xl border space-y-3 transition-colors ${
                  isActiveOnDevice
                    ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-black text-teal-600 dark:text-teal-400">
                        #{br.code}
                      </span>
                      <span className="text-sm font-black text-slate-900 dark:text-white">
                        {br.name}
                      </span>
                      {br.isMain && (
                        <span className="text-[10px] font-bold text-sky-700 dark:text-sky-300">
                          · فرع رئيسي
                        </span>
                      )}
                      <span
                        className={`text-[10px] font-bold ${
                          br.isActive !== false
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        · {br.isActive !== false ? 'نشط' : 'موقوف'}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      {br.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3" />
                          {br.location}
                        </span>
                      )}
                      {br.phone && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Phone className="w-3 h-3" />
                          {br.phone}
                        </span>
                      )}
                      {br.managerName && (
                        <span className="inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3" />
                          المشرف: {br.managerName}
                        </span>
                      )}
                    </div>
                  </div>

                  {isActiveOnDevice && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-black text-teal-700 dark:text-teal-300 shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>نشط على الجهاز</span>
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 p-2.5 rounded-xl">
                  <div className="flex items-center gap-1.5 truncate">
                    <WarehouseIcon className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                    <span className="truncate">{wh?.name || 'مخزن غير محدد'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 truncate">
                    <Wallet className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span className="truncate">{drw?.name || 'صندوق غير محدد'}</span>
                  </div>
                  <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    الفواتير: <strong className="text-slate-800 dark:text-slate-200">{brInvCount}</strong> · السندات:{' '}
                    <strong className="text-slate-800 dark:text-slate-200">{brVchCount}</strong>
                  </div>
                  <div className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    الأجهزة المرتبطة: <strong className="text-slate-800 dark:text-slate-200">{connectedDevs}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {!isActiveOnDevice && br.isActive !== false && (
                      <button
                        type="button"
                        onClick={() => handleSelectBranch(br.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer whitespace-nowrap"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>العمل على هذا الفرع</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditBranch(br)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-teal-500 font-bold cursor-pointer whitespace-nowrap"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-teal-600" />
                      <span>تعديل</span>
                    </button>
                    {!br.isMain && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = updateBranch({ ...br, isActive: br.isActive === false });
                          onNotify(res.message);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-bold cursor-pointer whitespace-nowrap"
                      >
                        <Power className="w-3.5 h-3.5 text-amber-600" />
                        <span>{br.isActive !== false ? 'إيقاف' : 'تفعيل'}</span>
                      </button>
                    )}
                  </div>

                  {!br.isMain && (
                    confirmDeleteId === br.id ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            const res = deleteBranch(br.id);
                            onNotify(res.message);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          تأكيد
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(br.id)}
                        className="p-1.5 rounded-lg border border-rose-200 dark:border-rose-800 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                        title="حذف الفرع"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Connected Devices Across Branches */}
      <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
        <div className="flex items-center justify-between">
          <h3 className="font-black text-slate-900 dark:text-white text-sm">
            الأجهزة المتصلة بالنظام عبر الفروع ({networkDevices.length})
          </h3>
        </div>

        {networkDevices.length === 0 ? (
          <div className="p-5 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 text-center text-slate-500 dark:text-slate-400">
            لا توجد أجهزة مسجلة على السحابة بعد — قم بتسجيل الدخول بحساب المدير ليتم ربط أجهزة الفروع تلقائياً.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden bg-white dark:bg-slate-900">
            {networkDevices.map((dev) => {
              const isMobile = (dev.platform || '').toLowerCase().includes('mobile');
              return (
                <div
                  key={dev.id}
                  className="p-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-800 text-teal-600 dark:text-teal-400 flex items-center justify-center shrink-0">
                      {isMobile ? (
                        <Smartphone className="w-4 h-4" />
                      ) : (
                        <Laptop className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-black text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                        <span>{dev.deviceName}</span>
                        {dev.isCurrentDevice && (
                          <span className="text-[10px] font-bold text-teal-600 dark:text-teal-400">
                            · هذا الجهاز
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-3">
                        <span>
                          الفرع:{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {dev.branchName || 'غير محدد'}
                          </strong>
                        </span>
                        <span>
                          المستخدم:{' '}
                          <strong className="text-slate-700 dark:text-slate-200">
                            {dev.activeUserName || 'مدير النظام'}
                          </strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] font-mono tabular-nums text-slate-500">
                    <span
                      className={`font-bold ${
                        dev.isOnline ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'
                      }`}
                    >
                      {dev.isOnline ? 'متصل' : 'غير متصل'}
                    </span>
                    {dev.lastSyncAt && (
                      <span>
                        {new Date(dev.lastSyncAt).toLocaleTimeString('ar-YE', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
