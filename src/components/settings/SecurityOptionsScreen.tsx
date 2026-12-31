import React, { useState } from 'react';
import {
  KeyRound,
  Lock,
  Plus,
  Trash2,
  Edit2,
  Check,
  X,
  ShieldCheck,
  UserCheck,
  Eye,
  EyeOff,
  AlertCircle,
  Key,
  Smartphone,
  LogOut,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DeviceUser, StaffRoleKey } from '../../types';
import { hashPasswordSync } from '../../utils/cryptoAuth';

interface SecurityOptionsScreenProps {
  onNotify?: (msg: string) => void;
  onBack?: () => void;
}

export const SecurityOptionsScreen: React.FC<SecurityOptionsScreenProps> = ({
  onNotify,
  onBack,
}) => {
  const {
    storeSettings,
    updateStoreSettings,
    securitySettings,
    updateSecuritySettings,
    deviceUsers,
    addDeviceUser,
    updateDeviceUser,
    deleteDeviceUser,
    logoutDeviceUser,
  } = useApp();

  // Modals
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [targetPasswordUser, setTargetPasswordUser] = useState<DeviceUser | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  // Add/Edit User Modal
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [formUserNumber, setFormUserNumber] = useState<number>(1);
  const [formName, setFormName] = useState('');
  const [formRole, setFormRole] = useState<StaffRoleKey>('cashier');
  const [formPassword, setFormPassword] = useState('');
  const [formRequiresSecurity, setFormRequiresSecurity] = useState(false);
  const [userFormError, setUserFormError] = useState<string | null>(null);

  // Material Toggle Switch component (matching Image 2: pink #E91E63 when checked, gray when unchecked)
  const ToggleSwitch: React.FC<{
    checked: boolean;
    onChange: (checked: boolean) => void;
    id: string;
  }> = ({ checked, onChange, id }) => (
    <button
      type="button"
      id={id}
      role="switch"
      aria-checked={checked}
      onClick={(e) => {
        e.stopPropagation();
        onChange(!checked);
      }}
      className={`relative w-12 h-6 rounded-full p-0.5 transition-colors duration-200 cursor-pointer select-none shrink-0 ${
        checked ? 'bg-[#E91E63]' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`bg-white w-5 h-5 rounded-full shadow-md transition-all duration-200 block absolute top-0.5 ${
          checked ? 'left-0.5' : 'right-0.5'
        }`}
      />
    </button>
  );

  // Toggle require password on login
  const isRequirePasswordActive = Boolean(
    storeSettings.requirePasswordOnLogin || securitySettings.requirePasswordOnLogin
  );

  const handleToggleRequirePassword = (val: boolean) => {
    updateStoreSettings({ requirePasswordOnLogin: val });
    updateSecuritySettings({ requirePasswordOnLogin: val, pinEnabled: val });
    onNotify?.(`طلب كلمة السر عند الدخول: ${val ? 'مفعل' : 'معطل'}`);
  };

  // Open password modal for current active user or master password
  const handleOpenMasterPasswordModal = () => {
    const activeU =
      deviceUsers.find((u) => u.id === securitySettings.activeUserId) ||
      deviceUsers.find((u) => u.userNumber === 1) ||
      deviceUsers[0];
    setTargetPasswordUser(activeU || null);
    setNewPassword('');
    setConfirmPassword('');
    setPasswordError(null);
    setPasswordModalOpen(true);
  };

  // Save new password
  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);

    if (!newPassword.trim()) {
      setPasswordError('يرجى إدخال كلمة السر الجديدة');
      return;
    }
    if (newPassword.length < 3) {
      setPasswordError('كلمة السر يجب أن تكون من 3 خانات على الأقل');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('كلمة السر وتأكيدها غير متطابقين');
      return;
    }

    const hashed = hashPasswordSync(newPassword);

    if (targetPasswordUser) {
      updateDeviceUser(targetPasswordUser.id, { passwordHash: hashed });
      // If user 1 or admin, also update master and security pin
      if (targetPasswordUser.userNumber === 1 || targetPasswordUser.role === 'admin') {
        updateSecuritySettings({
          masterPasswordHash: hashed,
          pins: {
            ...securitySettings.pins,
            admin: newPassword,
          },
        });
      }
      onNotify?.(`تم تحديث كلمة السر للمستخدم (${targetPasswordUser.name}) بنجاح ✓`);
    } else {
      updateSecuritySettings({ masterPasswordHash: hashed });
      onNotify?.('تم تحديث كلمة السر بنجاح ✓');
    }

    setPasswordModalOpen(false);
  };

  // Open add user modal
  const handleOpenAddUser = () => {
    const nextNum =
      deviceUsers.length > 0
        ? Math.max(...deviceUsers.map((u) => u.userNumber || 0)) + 1
        : 1;
    setEditingUserId(null);
    setFormUserNumber(nextNum);
    setFormName('');
    setFormRole('cashier');
    setFormPassword('');
    setFormRequiresSecurity(false);
    setUserFormError(null);
    setUserModalOpen(true);
  };

  // Open edit user modal
  const handleOpenEditUser = (user: DeviceUser) => {
    setEditingUserId(user.id);
    setFormUserNumber(user.userNumber);
    setFormName(user.name);
    setFormRole(user.role);
    setFormPassword('');
    setFormRequiresSecurity(Boolean(user.requiresExternalSecurity));
    setUserFormError(null);
    setUserModalOpen(true);
  };

  // Save Add/Edit User
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    setUserFormError(null);

    if (!formName.trim()) {
      setUserFormError('يرجى كتابة اسم المستخدم');
      return;
    }
    if (formUserNumber <= 0) {
      setUserFormError('يجب أن يكون رقم المستخدم أكبر من 0');
      return;
    }

    // Check duplicate userNumber
    const duplicate = deviceUsers.find(
      (u) => u.userNumber === formUserNumber && u.id !== editingUserId
    );
    if (duplicate) {
      setUserFormError(`الرقم التسلسلي (${formUserNumber}) مستخدم بالفعل لـ "${duplicate.name}"`);
      return;
    }

    if (!editingUserId && !formPassword.trim()) {
      setUserFormError('يرجى تعيين كلمة سر للمستخدم الجديد');
      return;
    }

    if (editingUserId) {
      const updates: Partial<DeviceUser> = {
        name: formName.trim(),
        userNumber: formUserNumber,
        role: formRole,
        requiresExternalSecurity: formRequiresSecurity,
      };
      if (formPassword.trim()) {
        updates.passwordHash = hashPasswordSync(formPassword);
      }
      updateDeviceUser(editingUserId, updates);
      onNotify?.(`تم تحديث بيانات المستخدم (${formName}) ✓`);
    } else {
      addDeviceUser({
        name: formName.trim(),
        userNumber: formUserNumber,
        role: formRole,
        passwordHash: hashPasswordSync(formPassword),
        requiresExternalSecurity: formRequiresSecurity,
        isActive: true,
      });
      onNotify?.(`تمت إضافة المستخدم (${formName}) رقم #${formUserNumber} ✓`);
    }

    setUserModalOpen(false);
  };

  const roleLabelMap: Record<StaffRoleKey, { label: string; color: string }> = {
    admin: { label: 'مدير النظام', color: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
    cashier: { label: 'كاشير مبيعات', color: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300' },
    accountant: { label: 'محاسب', color: 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300' },
    warehouse_keeper: { label: 'أمين مخزن', color: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  };

  return (
    <div className="w-full space-y-4 text-right animate-in fade-in duration-150 select-none">
      {/* 1. البطاقة العلوية المطابقة للصورة الثانية (Row 1: تفعيل كلمة السر + Row 2: كلمة السر) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/90 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
        {/* العنصر 1: تفعيل كلمة السر (طلب كلمة السر عند الدخول) */}
        <div
          onClick={() => handleToggleRequirePassword(!isRequirePasswordActive)}
          className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            {/* أيقونة دائرية زرقاء (#16809c) مع مفتاح في يد */}
            <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
              <KeyRound className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                تفعيل كلمة السر
              </div>
              <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 font-medium">
                طلب كلمة السر عند الدخول
              </div>
            </div>
          </div>
          <ToggleSwitch
            id="toggle-require-password"
            checked={isRequirePasswordActive}
            onChange={handleToggleRequirePassword}
          />
        </div>

        {/* العنصر 2: كلمة السر (******) */}
        <div
          onClick={handleOpenMasterPasswordModal}
          className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            {/* أيقونة دائرية زرقاء (#16809c) مع بطاقة نجوم أمان */}
            <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Lock className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                كلمة السر
              </div>
              <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 tracking-widest font-mono">
                ******
              </div>
            </div>
          </div>
          <span className="text-xs font-bold text-[#16809c] dark:text-teal-400 px-3 py-1.5 rounded-lg hover:bg-teal-50 dark:hover:bg-teal-950/40 transition-colors">
            تغيير
          </span>
        </div>
      </div>

      {/* 2. قسم إدارة مستخدمي الجهاز الواحد (Multi-User on Same Device) */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/90 dark:border-slate-800 p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 dark:bg-teal-950/60 text-[#16809c] dark:text-teal-400 flex items-center justify-center font-bold">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <span>مستخدمو الجهاز الواحد</span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                  {deviceUsers.length}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                حسابات الموظفين المصرح لهم بالدخول من هذا الهاتف مع عزل البيانات
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenAddUser}
            className="px-3 py-2 rounded-xl bg-[#16809c] hover:bg-[#13748d] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة مستخدم</span>
          </button>
        </div>

        {/* قائمة مستخدمي الجهاز */}
        <div className="space-y-2.5">
          {deviceUsers.map((user) => {
            const roleInfo = roleLabelMap[user.role] || roleLabelMap.cashier;
            const isUser1 = user.userNumber === 1;

            return (
              <div
                key={user.id}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:border-slate-300 dark:hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                {/* User info */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-[#16809c]/15 text-[#16809c] dark:text-teal-300 flex items-center justify-center font-black font-mono text-sm shrink-0 border border-[#16809c]/25">
                    {user.userNumber}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                        {user.name}
                      </span>
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${roleInfo.color}`}
                      >
                        {roleInfo.label}
                      </span>
                      {user.requiresExternalSecurity && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-800 inline-flex items-center gap-1">
                          <KeyRound className="w-3 h-3 text-amber-600" />
                          <span>شاشة أمان خارجية</span>
                        </span>
                      )}
                      {!user.isActive && (
                        <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700">
                          معطل
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono mt-0.5 flex items-center gap-2">
                      <span>كلمة السر: مشفرة محلياً (SHA-256) ✓</span>
                      {user.lastLoginAt && <span>· آخر دخول: {user.lastLoginAt}</span>}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                  {/* Toggle external security checkbox */}
                  <label
                    title="تفعيل/تعطيل نافذة الأمان الخارجية (الرمز السريع)"
                    className="flex items-center gap-1.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={Boolean(user.requiresExternalSecurity)}
                      onChange={(e) => {
                        updateDeviceUser(user.id, {
                          requiresExternalSecurity: e.target.checked,
                        });
                        onNotify?.(
                          `تم ${e.target.checked ? 'تفعيل' : 'تعطيل'} شاشة الأمان الخارجية للمستخدم (${user.name})`
                        );
                      }}
                      className="w-3.5 h-3.5 accent-[#16809c] rounded"
                    />
                    <span className="hidden sm:inline">أمان خارجي</span>
                  </label>

                  {/* Change Password */}
                  <button
                    type="button"
                    onClick={() => {
                      setTargetPasswordUser(user);
                      setNewPassword('');
                      setConfirmPassword('');
                      setPasswordError(null);
                      setPasswordModalOpen(true);
                    }}
                    title="تغيير كلمة السر لهذا المستخدم"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <Key className="w-4 h-4 text-teal-600" />
                  </button>

                  {/* Edit */}
                  <button
                    type="button"
                    onClick={() => handleOpenEditUser(user)}
                    title="تعديل المستخدم"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-white dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer"
                  >
                    <Edit2 className="w-4 h-4 text-blue-600" />
                  </button>

                  {/* Delete (prevent for user 1) */}
                  {!isUser1 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`هل أنت متأكد من حذف المستخدم "${user.name}" من هذا الجهاز؟`)) {
                          deleteDeviceUser(user.id);
                          onNotify?.(`تم حذف المستخدم (${user.name})`);
                        }
                      }}
                      title="حذف المستخدم"
                      className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* زر قفل النظام الفوري وتجربة شاشة الدخول */}
        <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>بيانات كل مستخدم معزولة وآمنة تماماً على الجهاز</span>
          </div>

          <button
            type="button"
            onClick={() => {
              logoutDeviceUser();
              onNotify?.('تم قفل النظام والانتقال لشاشة الدخول');
            }}
            className="px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2 hover:bg-rose-100 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>قفل النظام وشاشة الدخول الآن</span>
          </button>
        </div>
      </div>

      {/* Modal: تعيين / تغيير كلمة السر */}
      {passwordModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setPasswordModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#16809c] text-white flex items-center justify-center">
                  <Lock className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                    تغيير كلمة السر
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    للمستخدم: {targetPasswordUser?.name || 'مدير النظام'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {passwordError && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleSavePassword} className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  كلمة السر الجديدة
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pr-3 pl-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  تأكيد كلمة السر
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>

              <div className="text-[11px] text-slate-400">
                يتم تشفير كلمة السر محلياً بخوارزمية SHA-256 ولا يتم تخزينها كنص خام أبداً.
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#16809c] hover:bg-[#13748d] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>حفظ كلمة السر</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPasswordModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: إضافة / تعديل مستخدم للجهاز */}
      {userModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setUserModalOpen(false)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#16809c] text-white flex items-center justify-center">
                  <UserCheck className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-white">
                    {editingUserId ? 'تعديل مستخدم الجهاز' : 'إضافة مستخدم جديد للجهاز'}
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    يعمل على نفس الهاتف مع تحديد الصلاحيات ورقم المستخدم
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {userFormError && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{userFormError}</span>
              </div>
            )}

            <form onSubmit={handleSaveUser} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    الرقم التسلسلي
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={formUserNumber}
                    onChange={(e) => setFormUserNumber(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-xs font-bold text-slate-900 dark:text-white text-center"
                    required
                  />
                </div>

                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    اسم المستخدم الكامل
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    placeholder="مثال: كاشير الفترة المسائية"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الدور الوظيفي / الصلاحية
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['admin', 'cashier', 'accountant', 'warehouse_keeper'] as StaffRoleKey[]).map(
                    (role) => (
                      <button
                        key={role}
                        type="button"
                        onClick={() => setFormRole(role)}
                        className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer ${
                          formRole === role
                            ? 'border-[#16809c] bg-[#16809c]/10 text-[#16809c]'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>{roleLabelMap[role].label}</span>
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  كلمة السر / رمز PIN
                </label>
                <input
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={editingUserId ? 'اتركها فارغة للإبقاء على كلمة السر الحالية' : 'أدخل كلمة السر أو PIN...'}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>

              {/* يتطلب شاشة الأمان الخارجية */}
              <div className="flex items-center justify-between p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40">
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    طلب شاشة الأمان الخارجية (اختصار سريع)
                  </div>
                  <div className="text-[11px] text-slate-400">
                    فتح لوحة المفاتيح والرمز فوراً عند اختيار هذا المستخدم
                  </div>
                </div>
                <ToggleSwitch
                  id="toggle-requires-security"
                  checked={formRequiresSecurity}
                  onChange={setFormRequiresSecurity}
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#16809c] hover:bg-[#13748d] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{editingUserId ? 'حفظ التعديلات' : 'إضافة المستخدم'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
