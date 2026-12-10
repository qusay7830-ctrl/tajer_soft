import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock,
  Fingerprint,
  ShieldCheck,
  Delete,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Store,
  Clock,
  Wifi,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { StaffRoleKey } from '../../types';

export const PinLockScreen: React.FC = () => {
  const {
    isAppLocked,
    securitySettings,
    rolePermissions,
    systemUsers,
    storeSettings,
    unlockWithPin,
    unlockWithBiometric,
  } = useApp();

  const [selectedTarget, setSelectedTarget] = useState<string>(
    securitySettings.activeUserId || securitySettings.activeRole || 'admin'
  );
  const [pinInput, setPinInput] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ type: 'error' | 'info'; text: string } | null>(null);
  const [isBioChecking, setIsBioChecking] = useState(false);

  const activeUsersList = React.useMemo(
    () => systemUsers.filter((u) => u.status === 'active'),
    [systemUsers]
  );

  const handleDigit = useCallback((digit: string) => {
    setStatusMsg(null);
    setPinInput((prev) => (prev.length >= 6 ? prev : prev + digit));
  }, []);

  const handleBackspace = useCallback(() => {
    setStatusMsg(null);
    setPinInput((prev) => prev.slice(0, -1));
  }, []);

  useEffect(() => {
    if (isAppLocked && securitySettings.adminOnlyUnlock && selectedTarget !== 'admin') {
      const selectedUser = activeUsersList.find((u) => u.id === selectedTarget);
      if (!selectedUser || selectedUser.baseRole !== 'admin') {
        setSelectedTarget('admin');
        setPinInput('');
      }
    }
  }, [isAppLocked, securitySettings.adminOnlyUnlock, selectedTarget, activeUsersList]);

  useEffect(() => {
    if (!isAppLocked) {
      setPinInput('');
      setStatusMsg(null);
      return;
    }
    const target = securitySettings.adminOnlyUnlock ? 'admin' : selectedTarget;
    const matchedUser = activeUsersList.find((u) => u.id === target);
    const expectedPin = matchedUser
      ? matchedUser.pin
      : securitySettings.pins[target as StaffRoleKey];

    if (expectedPin && pinInput.length >= 4 && pinInput === expectedPin) {
      const ok = unlockWithPin(pinInput, target);
      if (ok) {
        setPinInput('');
        setStatusMsg(null);
      }
    }
  }, [
    isAppLocked,
    pinInput,
    securitySettings.pins,
    securitySettings.adminOnlyUnlock,
    selectedTarget,
    activeUsersList,
    unlockWithPin,
  ]);

  useEffect(() => {
    if (!isAppLocked) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAppLocked, handleDigit, handleBackspace]);

  const isOutsideWorkingHours = React.useMemo(() => {
    if (!storeSettings.workingHoursLockEnabled) return false;
    const start = storeSettings.workingHoursStart || '07:00';
    const end = storeSettings.workingHoursEnd || '23:00';
    const now = new Date();
    const cur = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    if (start <= end) {
      return cur < start || cur > end;
    }
    return cur < start && cur > end;
  }, [storeSettings.workingHoursLockEnabled, storeSettings.workingHoursStart, storeSettings.workingHoursEnd]);

  const [detectedIpOrHost, setDetectedIpOrHost] = useState<string>(() =>
    typeof window !== 'undefined' ? window.location.hostname || '' : ''
  );

  const isWifiRestrictedBlocked = React.useMemo(() => {
    if (!storeSettings.wifiRestrictionEnabled || !storeSettings.allowedWifiIpPrefix?.trim()) return false;
    const prefix = storeSettings.allowedWifiIpPrefix.trim().toLowerCase();
    const current = detectedIpOrHost.trim().toLowerCase();
    if (!current || current === 'localhost' || current === '127.0.0.1') return false;
    return !current.startsWith(prefix);
  }, [storeSettings.wifiRestrictionEnabled, storeSettings.allowedWifiIpPrefix, detectedIpOrHost]);

  if (!isAppLocked) return null;

  const selectedNamedUser = activeUsersList.find((u) => u.id === selectedTarget) || null;
  const resolvedBaseRole: StaffRoleKey = selectedNamedUser
    ? selectedNamedUser.baseRole
    : ((selectedTarget as StaffRoleKey) || 'admin');

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!pinInput.trim()) {
      setStatusMsg({ type: 'error', text: 'يرجى إدخال رمز المرور السري (PIN).' });
      return;
    }
    if (resolvedBaseRole !== 'admin' && isOutsideWorkingHours) {
      setStatusMsg({
        type: 'error',
        text: `الوقت الحالي خارج أوقات الدوام الرسمي (${storeSettings.workingHoursStart || '07:00'} - ${storeSettings.workingHoursEnd || '23:00'}). الدخول متاح لمدير النظام فقط.`,
      });
      return;
    }
    if (resolvedBaseRole !== 'admin' && isWifiRestrictedBlocked) {
      setStatusMsg({
        type: 'error',
        text: `الدخول محصور على شبكة المحل المصرح بها (${storeSettings.allowedWifiIpPrefix}). يرجى الدخول بصلاحية المدير.`,
      });
      return;
    }
    const ok = unlockWithPin(pinInput, selectedTarget);
    if (!ok) {
      setStatusMsg({
        type: 'error',
        text: 'رمز المرور غير صحيح لهذا الحساب. تأكد من الرقم ثم أعد المحاولة.',
      });
      setPinInput('');
    }
  };

  const handleBiometric = async () => {
    setIsBioChecking(true);
    setStatusMsg(null);
    const res = await unlockWithBiometric();
    setIsBioChecking(false);
    if (!res.ok) {
      setStatusMsg({ type: 'info', text: res.message });
    }
  };

  const activeTargetDisplayName = selectedNamedUser
    ? selectedNamedUser.fullName
    : (
        rolePermissions.find((r) => r.role === selectedTarget) || rolePermissions[0]
      ).name
        .split('(')[0]
        .trim();

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] bg-slate-950/95 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
        {/* Top Store & Security Header */}
        <div className="p-6 bg-slate-900 text-white text-center space-y-2 border-b border-slate-800">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Lock className="w-7 h-7" />
          </div>
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-400">
            <Store className="w-3.5 h-3.5 text-emerald-400" />
            <span>{storeSettings.storeName || 'تاجر سوفت ERP'}</span>
          </div>
          <h2 className="text-lg font-black tracking-tight">بوابة الأمان وقفل النظام</h2>
          <p className="text-xs text-slate-400">
            {securitySettings.adminOnlyUnlock
              ? 'القفل الحصري مفعل: لا يفتح التطبيق إلا برمز المدير العام (PIN)'
              : 'اختر الصلاحية الوظيفية وأدخل رمز المرور السري (PIN) للدخول'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
          {/* Role & Custom User Selector */}
          {!securitySettings.adminOnlyUnlock ? (
            <div className="space-y-2.5">
              {activeUsersList.length > 0 && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                    حسابات الموظفين المضافة:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {activeUsersList.map((u) => {
                      const isSelected = selectedTarget === u.id;
                      return (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => {
                            setSelectedTarget(u.id);
                            setPinInput('');
                            setStatusMsg(null);
                          }}
                          className={`p-2 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-2 text-xs font-bold ${
                            isSelected
                              ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                              : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                          }`}
                        >
                          <UserCheck
                            className={`w-4 h-4 shrink-0 ${
                              isSelected ? 'text-emerald-600' : 'text-slate-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="truncate">{u.fullName}</div>
                            <div className="text-[10px] font-normal text-slate-500 truncate">
                              {u.jobTitle}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1.5">
                  الأدوار الوظيفية القياسية:
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {rolePermissions.map((r) => {
                    const isSelected = selectedTarget === r.role;
                    return (
                      <button
                        key={r.role}
                        type="button"
                        onClick={() => {
                          setSelectedTarget(r.role);
                          setPinInput('');
                          setStatusMsg(null);
                        }}
                        className={`p-2.5 rounded-xl border text-right transition-all cursor-pointer flex items-center gap-2 text-xs font-bold ${
                          isSelected
                            ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <UserCheck
                          className={`w-4 h-4 shrink-0 ${
                            isSelected ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <span className="truncate">{r.name.split('(')[0].trim()}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-xs font-bold flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>دخول محصور بحساب مدير النظام فقط</span>
            </div>
          )}

          {isOutsideWorkingHours && (
            <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-200 text-[11px] font-bold flex items-center gap-2">
              <Clock className="w-4 h-4 shrink-0 text-amber-600" />
              <span>
                خارج ساعات العمل ({storeSettings.workingHoursStart || '07:00'} – {storeSettings.workingHoursEnd || '23:00'}): صلاحية الدخول محصورة على المدير فقط (#42)
              </span>
            </div>
          )}

          {storeSettings.wifiRestrictionEnabled && storeSettings.allowedWifiIpPrefix && (
            <div className="p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800 text-sky-800 dark:text-sky-200 text-[11px] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-bold">
                <Wifi className="w-3.5 h-3.5 shrink-0 text-sky-600" />
                <span>نطاق شبكة المحل: {storeSettings.allowedWifiIpPrefix}</span>
              </div>
              <input
                type="text"
                value={detectedIpOrHost}
                onChange={(e) => setDetectedIpOrHost(e.target.value)}
                placeholder="تحقق IP الشبكة..."
                className="w-28 px-2 py-0.5 rounded-lg border border-sky-200 dark:border-sky-700 bg-white dark:bg-slate-900 font-mono text-[10px]"
              />
            </div>
          )}

          {/* PIN Dots Display + Direct Keyboard Input */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-slate-700 dark:text-slate-300">
                رمز المرور لـ ({activeTargetDisplayName})
              </span>
              <span className="text-[11px] text-slate-400">
                أدخل الرمز المكون من 4-6 أرقام
              </span>
            </div>

            <div className="flex items-center justify-center gap-3 py-3 bg-slate-50 dark:bg-slate-800/70 rounded-2xl border border-slate-200 dark:border-slate-700">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full transition-all ${
                    idx < pinInput.length
                      ? 'bg-emerald-600 scale-110'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                />
              ))}
              {pinInput.length > 4 &&
                Array.from({ length: pinInput.length - 4 }).map((_, i) => (
                  <div key={`ex-${i}`} className="w-4 h-4 rounded-full bg-emerald-600 scale-110" />
                ))}
            </div>

            <input
              type="password"
              inputMode="numeric"
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                setStatusMsg(null);
              }}
              placeholder="أو اكتب رمز PIN مباشرة من لوحة المفاتيح"
              className="w-full text-center text-xs py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono tracking-widest focus:outline-hidden focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {statusMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                statusMsg.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800'
                  : 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800'
              }`}
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{statusMsg.text}</span>
            </div>
          )}

          {/* Numeric Keypad */}
          <div className="grid grid-cols-3 gap-2.5" dir="ltr">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => handleDigit(d)}
                className="py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-base font-black font-mono text-slate-900 dark:text-white transition-all cursor-pointer tabular-nums"
              >
                {d}
              </button>
            ))}

            <button
              type="button"
              onClick={handleBiometric}
              disabled={isBioChecking}
              title="فتح ببصمة الإصبع أو قفل الجهاز"
              className="py-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 flex items-center justify-center gap-1 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
            >
              <Fingerprint className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => handleDigit('0')}
              className="py-3 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-base font-black font-mono text-slate-900 dark:text-white transition-all cursor-pointer tabular-nums"
            >
              0
            </button>

            <button
              type="button"
              onClick={handleBackspace}
              aria-label="مسح رقم"
              className="py-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-600 dark:text-rose-400 flex items-center justify-center transition-all cursor-pointer"
            >
              <Delete className="w-5 h-5" />
            </button>
          </div>

          {/* Unlock Submit */}
          <div className="flex items-center gap-2 pt-1">
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-98 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>تأكيد الدخول للنظام</span>
            </button>

            <button
              type="button"
              onClick={handleBiometric}
              disabled={isBioChecking}
              className="px-4 py-3 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1.5 hover:bg-indigo-100 transition-colors cursor-pointer"
            >
              <Fingerprint className="w-4 h-4" />
              <span>البصمة</span>
            </button>
          </div>

          <div className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>حماية الصلاحيات تمنع التلاعب بالفواتير والحسابات</span>
          </div>
        </form>
      </div>
    </div>
  );
};
