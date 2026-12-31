import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Lock,
  UserCheck,
  Building2,
  Calendar,
  Globe2,
  Eye,
  EyeOff,
  Fingerprint,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  Delete,
  X,
  KeyRound,
  Store,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { DeviceUser } from '../../types';

interface LoginScreenProps {
  onSuccess?: () => void;
  onCancel?: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onSuccess, onCancel }) => {
  const {
    isAppLocked,
    storeSettings,
    updateStoreSettings,
    securitySettings,
    deviceUsers,
    loginDeviceUser,
    unlockWithBiometric,
  } = useApp();

  // Active fiscal year (default 2026 or from storeSettings)
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );

  // Branch Selection
  const [branchName, setBranchName] = useState<string>(
    () => storeSettings.defaultBranchName || '01 - المركز الرئيسي'
  );

  // User Query (accepts serial number like "1", name, or ID)
  const defaultUserNum = storeSettings.lastLoginUserNumber || 1;
  const initialUser = deviceUsers.find((u) => u.userNumber === defaultUserNum) || deviceUsers[0];

  const [userInput, setUserInput] = useState<string>(
    initialUser ? String(initialUser.userNumber) : '1'
  );

  // Password Input
  const [password, setPassword] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Language
  const [language, setLanguage] = useState<'ar' | 'en'>(
    storeSettings.loginLanguage || 'ar'
  );

  // Remember credentials
  const [rememberMe, setRememberMe] = useState<boolean>(
    storeSettings.rememberLoginCredentials !== false
  );

  // UI state
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // External Security Screen (اختصار الرقم 1 أو زر الأمان المخصص)
  const [externalSecurityOpen, setExternalSecurityOpen] = useState<boolean>(false);
  const [securityModalTarget, setSecurityModalTarget] = useState<DeviceUser | null>(null);
  const [securityPinInput, setSecurityPinInput] = useState<string>('');
  const [isBioChecking, setIsBioChecking] = useState<boolean>(false);

  // Resolved user matching current userInput
  const currentMatchedUser = useMemo(() => {
    const q = userInput.trim();
    if (!q) return null;
    return (
      deviceUsers.find(
        (u) =>
          String(u.userNumber) === q ||
          u.name.toLowerCase() === q.toLowerCase() ||
          u.id === q
      ) || null
    );
  }, [userInput, deviceUsers]);

  // Handle open external security screen for a specific user
  const openExternalSecurityModal = useCallback((targetUser: DeviceUser) => {
    setSecurityModalTarget(targetUser);
    setUserInput(String(targetUser.userNumber));
    setSecurityPinInput('');
    setErrorMsg(null);
    setExternalSecurityOpen(true);
  }, []);

  // Quick shortcut for user 1 or external security
  const handleSelectUserChip = (user: DeviceUser) => {
    setUserInput(String(user.userNumber));
    setErrorMsg(null);
    if (user.userNumber === 1 || user.requiresExternalSecurity) {
      openExternalSecurityModal(user);
    }
  };

  const handleLoginSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg(null);

    if (!userInput.trim()) {
      setErrorMsg('يرجى إدخال رقم أو اسم المستخدم');
      return;
    }

    // If password is empty and user requires external security, open security screen
    if (!password.trim()) {
      if (currentMatchedUser && (currentMatchedUser.userNumber === 1 || currentMatchedUser.requiresExternalSecurity)) {
        openExternalSecurityModal(currentMatchedUser);
        return;
      }
      setErrorMsg('يرجى إدخال كلمة السر للمتابعة');
      return;
    }

    setIsSubmitting(true);
    const result = loginDeviceUser(userInput, password);
    setIsSubmitting(false);

    if (!result.success) {
      setErrorMsg(result.message);
      return;
    }

    // Success
    if (rememberMe) {
      updateStoreSettings({
        rememberLoginCredentials: true,
        loginLanguage: language,
        lastLoginUserNumber: result.user?.userNumber || 1,
      });
    }

    onSuccess?.();
  };

  const handleClear = () => {
    setUserInput('');
    setPassword('');
    setErrorMsg(null);
    onCancel?.();
  };

  // External Security Screen Submit
  const handleSecurityPinSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!securityModalTarget) return;

    if (!securityPinInput.trim()) {
      setErrorMsg('يرجى إدخال رمز الأمان / كلمة السر');
      return;
    }

    const result = loginDeviceUser(securityModalTarget.userNumber, securityPinInput);
    if (!result.success) {
      setErrorMsg(result.message);
      setSecurityPinInput('');
      return;
    }

    setExternalSecurityOpen(false);
    onSuccess?.();
  };

  // Biometric unlock
  const handleBiometricClick = async () => {
    setIsBioChecking(true);
    setErrorMsg(null);
    const res = await unlockWithBiometric();
    setIsBioChecking(false);
    if (res.ok) {
      setExternalSecurityOpen(false);
      onSuccess?.();
    } else {
      setErrorMsg(res.message);
    }
  };

  const handleKeypadDigit = (digit: string) => {
    setErrorMsg(null);
    setSecurityPinInput((prev) => (prev.length >= 8 ? prev : prev + digit));
  };

  const handleKeypadBackspace = () => {
    setErrorMsg(null);
    setSecurityPinInput((prev) => prev.slice(0, -1));
  };

  // If app is not locked and no login requested, don't show
  if (!isAppLocked) return null;

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[100] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto select-none animate-in fade-in duration-200"
    >
      {/* Motakamel ERP Inspired Main Window */}
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden text-right">
        {/* Top Window Bar - Professional Motakamel Blue Header */}
        <div className="bg-gradient-to-r from-[#16809c] via-[#0e6e87] to-[#16809c] text-white p-4 sm:p-5 relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-white shadow-xs">
                {storeSettings.logoUrl ? (
                  <img
                    src={storeSettings.logoUrl}
                    alt="Logo"
                    className="w-full h-full object-cover rounded-xl"
                  />
                ) : (
                  <Store className="w-5 h-5 text-white" />
                )}
              </div>
              <div>
                <h2 className="text-base font-extrabold tracking-tight">
                  {storeSettings.storeName || 'تاجر سوفت ERP'}
                </h2>
                <div className="text-[11px] text-teal-100 font-medium flex items-center gap-1.5 mt-0.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>نظام إدارة المنشأة والمبيعات · الإصدار المعتمد</span>
                </div>
              </div>
            </div>

            {/* Quick 1 External Security Button */}
            <button
              type="button"
              onClick={() => {
                const u1 = deviceUsers.find((u) => u.userNumber === 1) || deviceUsers[0];
                if (u1) openExternalSecurityModal(u1);
              }}
              title="شاشة الأمان الخارجية (اختصار الرقم 1)"
              className="px-2.5 py-1.5 rounded-xl bg-white/20 hover:bg-white/30 text-white text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border border-white/25 shadow-xs"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-300" />
              <span>أمان 1</span>
            </button>
          </div>
        </div>

        {/* Login Form Body */}
        <form onSubmit={handleLoginSubmit} className="p-4 sm:p-6 space-y-4">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2 animate-in shake duration-150">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* 1. السنة المالية */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              السنة المالية
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={fiscalYear}
                onChange={(e) => setFiscalYear(e.target.value)}
                placeholder="2026"
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs sm:text-sm font-mono font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16809c]"
              />
            </div>
          </div>

          {/* 2. رقم/اسم الفرع */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              رقم الفرع
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Building2 className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={branchName}
                onChange={(e) => setBranchName(e.target.value)}
                placeholder="01 - المركز الرئيسي"
                className="w-full pr-9 pl-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16809c]"
              />
            </div>
          </div>

          {/* 3. خانة المستخدم + أزرار الاختصار السريع للمستخدمين */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
                رقم / اسم المستخدم
              </label>
              {currentMatchedUser && (
                <span className="text-[11px] font-bold text-[#16809c] dark:text-teal-400">
                  {currentMatchedUser.name} ({currentMatchedUser.role === 'admin' ? 'مدير' : currentMatchedUser.role === 'cashier' ? 'كاشير' : 'موظف'})
                </span>
              )}
            </div>

            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <UserCheck className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={userInput}
                onChange={(e) => {
                  setUserInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="أدخل 1 أو اسم المستخدم..."
                className="w-full pr-9 pl-8 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs sm:text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16809c]"
              />
              {userInput && (
                <button
                  type="button"
                  onClick={() => setUserInput('')}
                  className="absolute inset-y-0 left-0 pl-2.5 flex items-center text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Quick chips for saved device users */}
            <div className="mt-2 flex flex-wrap gap-1.5">
              {deviceUsers.map((u) => {
                const isSelected = String(u.userNumber) === userInput || u.name === userInput;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => handleSelectUserChip(u)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border ${
                      isSelected
                        ? 'bg-[#16809c] text-white border-[#16809c] shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-[#16809c]/60'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full bg-black/15 flex items-center justify-center text-[10px] font-mono">
                      {u.userNumber}
                    </span>
                    <span>{u.name}</span>
                    {(u.userNumber === 1 || u.requiresExternalSecurity) && (
                      <KeyRound className="w-3 h-3 text-amber-300 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. كلمة السر */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              كلمة السر
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="أدخل كلمة السر أو PIN..."
                className="w-full pr-9 pl-10 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs sm:text-sm font-mono text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16809c]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                title={showPassword ? 'إخفاء كلمة السر' : 'إظهار كلمة السر'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* 5. اللغة */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              اللغة
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLanguage('ar')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  language === 'ar'
                    ? 'border-[#16809c] bg-[#16809c]/10 text-[#16809c] font-black'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>العربية (Arabic)</span>
              </button>
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                  language === 'en'
                    ? 'border-[#16809c] bg-[#16809c]/10 text-[#16809c] font-black'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
                <span>English</span>
              </button>
            </div>
          </div>

          {/* 6. تذكر بياناتي */}
          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="rememberMeCheckbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="w-4 h-4 accent-[#16809c] rounded cursor-pointer"
            />
            <label
              htmlFor="rememberMeCheckbox"
              className="text-xs text-slate-600 dark:text-slate-400 font-semibold cursor-pointer select-none"
            >
              تذكر بياناتي على هذا الجهاز
            </label>
          </div>

          {/* 7. أزرار التحكم: دخول / إلغاء */}
          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 py-3 px-4 rounded-xl bg-[#16809c] hover:bg-[#13748d] active:scale-[0.99] text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>دخول للنظام</span>
            </button>

            <button
              type="button"
              onClick={handleClear}
              className="py-3 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-300 text-xs font-bold transition-colors cursor-pointer"
            >
              إلغاء / مسح
            </button>
          </div>

          {/* Security reassurance */}
          <div className="text-[11px] text-slate-400 dark:text-slate-500 text-center flex items-center justify-center gap-1.5 pt-1">
            <ShieldCheck className="w-3.5 h-3.5 text-[#16809c]" />
            <span>جلسة معزولة ومحمية ومفهرسة بحساب المنشأة النشط</span>
          </div>
        </form>
      </div>

      {/* نافذة الأمان الخارجية (External Security Verification Modal - اختصار الرقم 1) */}
      {externalSecurityOpen && securityModalTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-3 animate-in fade-in"
          onClick={() => setExternalSecurityOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#16809c] text-white flex items-center justify-center shadow-xs">
                  <KeyRound className="w-5 h-5 text-amber-300" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                    شاشة الأمان الخارجية ({securityModalTarget.name})
                  </h3>
                  <div className="text-[11px] text-slate-400">
                    رقم المستخدم: {securityModalTarget.userNumber} · دور: {securityModalTarget.role === 'admin' ? 'مدير' : 'موظف'}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExternalSecurityOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* PIN Dots */}
            <div className="flex items-center justify-center gap-3 py-2 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className={`w-3.5 h-3.5 rounded-full transition-all ${
                    idx < securityPinInput.length
                      ? 'bg-[#16809c] scale-110'
                      : 'bg-slate-300 dark:bg-slate-600'
                  }`}
                />
              ))}
              {securityPinInput.length > 4 &&
                Array.from({ length: securityPinInput.length - 4 }).map((_, i) => (
                  <div key={`ex-${i}`} className="w-3.5 h-3.5 rounded-full bg-[#16809c] scale-110" />
                ))}
            </div>

            <form onSubmit={handleSecurityPinSubmit} className="space-y-3">
              <input
                type="password"
                inputMode="numeric"
                value={securityPinInput}
                onChange={(e) => setSecurityPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder="أدخل رمز PIN من لوحة الأرقام"
                className="w-full text-center text-xs py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono tracking-widest text-slate-900 dark:text-white"
              />

              {/* Numeric Keypad */}
              <div className="grid grid-cols-3 gap-2" dir="ltr">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => handleKeypadDigit(d)}
                    className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-base font-black font-mono text-slate-900 dark:text-white transition-all cursor-pointer tabular-nums"
                  >
                    {d}
                  </button>
                ))}

                <button
                  type="button"
                  onClick={handleBiometricClick}
                  disabled={isBioChecking}
                  title="فتح ببصمة الإصبع"
                  className="py-2.5 rounded-xl bg-teal-50 dark:bg-teal-950/40 hover:bg-teal-100 text-[#16809c] dark:text-teal-300 flex items-center justify-center transition-all cursor-pointer"
                >
                  <Fingerprint className="w-5 h-5" />
                </button>

                <button
                  type="button"
                  onClick={() => handleKeypadDigit('0')}
                  className="py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-base font-black font-mono text-slate-900 dark:text-white transition-all cursor-pointer tabular-nums"
                >
                  0
                </button>

                <button
                  type="button"
                  onClick={handleKeypadBackspace}
                  title="مسح"
                  className="py-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition-all cursor-pointer"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-[#16809c] hover:bg-[#13748d] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تأكيد التحقق السريع</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExternalSecurityOpen(false)}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300"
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
