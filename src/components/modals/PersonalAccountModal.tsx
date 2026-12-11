import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  User,
  Camera,
  ImagePlus,
  ShieldCheck,
  Store,
  Smartphone,
  CheckCircle2,
  AlertTriangle,
  Lock,
  LogOut,
  Mail,
  KeyRound,
  Save,
  Upload,
  Cloud,
  Repeat,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { compressAvatarImageFile, isCloudAuthTrusted } from '../../firebase';
import { compressImageFile, formatPermissionOrFileError } from '../../utils/mediaPermissions';

type AccountModalTab = 'profile' | 'store' | 'security_sessions';

export const PersonalAccountModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    firebaseUser,
    activeAuthProvider,
    effectiveAvatarUrl,
    effectiveDisplayName,
    updatePersonalAccount,
    storeSettings,
    updateStoreSettings,
    setSelectedCurrency,
    subscription,
    toggleAutoCloudSync,
    networkDevices,
    lanConfig,
    revokeDeviceSession,
    switchAuthAccount,
    signOutGoogle,
    securitySettings,
    updateSecuritySettings,
    setActiveTab,
    setSettingsInitialSection,
  } = useApp();

  const isOpen = modalState.personalAccount;
  const [activeTabLocal, setActiveTabLocal] = useState<AccountModalTab>('profile');

  // Profile fields
  const [displayNameInput, setDisplayNameInput] = useState('');
  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarLoadError, setAvatarLoadError] = useState(false);

  // Store customization fields
  const [storeNameInput, setStoreNameInput] = useState('');
  const [storePhoneInput, setStorePhoneInput] = useState('');
  const [defaultCurrencyInput, setDefaultCurrencyInput] = useState<'YER' | 'SAR' | 'USD'>('YER');
  const [storeLogoInput, setStoreLogoInput] = useState<string>('');

  // Security / PIN fields
  const [pinLockEnabled, setPinLockEnabled] = useState<boolean>(false);
  const [newAdminPin, setNewAdminPin] = useState<string>('');

  // Feedback
  const [isSaving, setIsSaving] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const storeLogoFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDisplayNameInput(effectiveDisplayName || '');
    setSelectedAvatarFile(null);
    setAvatarPreviewUrl(null);
    setAvatarLoadError(false);
    setStoreNameInput(storeSettings.storeName || '');
    setStorePhoneInput(storeSettings.phone || '');
    setDefaultCurrencyInput(storeSettings.defaultCurrency || 'YER');
    setStoreLogoInput(storeSettings.logoUrl || '');
    setPinLockEnabled(Boolean(storeSettings.settingsPinLockEnabled));
    setNewAdminPin('');
    setFeedback(null);
  }, [
    isOpen,
    effectiveDisplayName,
    storeSettings.storeName,
    storeSettings.phone,
    storeSettings.defaultCurrency,
    storeSettings.logoUrl,
    storeSettings.settingsPinLockEnabled,
  ]);

  if (!isOpen) return null;

  const displayedAvatar = avatarPreviewUrl || effectiveAvatarUrl;
  const initialLetter = (displayNameInput || firebaseUser?.email || storeSettings.storeName || 'ت')
    .trim()
    .charAt(0)
    .toUpperCase();

  const joinDateFormatted = firebaseUser?.metadata?.creationTime
    ? new Date(firebaseUser.metadata.creationTime).toLocaleDateString('ar-YE', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'الحساب المحلي النشط';

  const handleChooseAvatarFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    try {
      const { dataUrl } = await compressAvatarImageFile(file, 224);
      setSelectedAvatarFile(file);
      setAvatarPreviewUrl(dataUrl);
      setAvatarLoadError(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: formatPermissionOrFileError(err, 'media'),
      });
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayNameInput.trim()) {
      setFeedback({ type: 'error', text: 'يرجى إدخال الاسم الشخصي قبل الحفظ.' });
      return;
    }
    setIsSaving(true);
    setFeedback(null);
    const res = await updatePersonalAccount({
      displayName: displayNameInput.trim(),
      avatarFile: selectedAvatarFile,
    });
    setIsSaving(false);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setSelectedAvatarFile(null);
    }
  };

  const handleChooseStoreLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFeedback(null);
    const result = await compressImageFile(file, {
      maxSide: 280,
      quality: 0.82,
      maxFileSizeMB: 8,
      maxOutputKB: 48,
      preserveAlpha: true,
    });
    if (!result.ok || !result.dataUrl) {
      setFeedback({
        type: 'error',
        text: result.errorMessage || formatPermissionOrFileError(null, 'media'),
      });
      return;
    }
    setStoreLogoInput(result.dataUrl);
    setFeedback({
      type: 'success',
      text: 'تم تجهيز وضغط الشعار — اضغط حفظ بيانات المنشأة لتثبيته في الفواتير.',
    });
  };

  const handleSaveStoreData = (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeNameInput.trim()) {
      setFeedback({ type: 'error', text: 'يرجى إدخال اسم المحل.' });
      return;
    }
    updateStoreSettings({
      storeName: storeNameInput.trim(),
      phone: storePhoneInput.trim(),
      defaultCurrency: defaultCurrencyInput,
      logoUrl: storeLogoInput,
    });
    setSelectedCurrency(defaultCurrencyInput);
    setFeedback({
      type: 'success',
      text: 'تم حفظ بيانات المتجر والعملة الافتراضية وتطبيقها على الفواتير المطبوعة.',
    });
  };

  const handleSaveSecuritySettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateStoreSettings({ settingsPinLockEnabled: pinLockEnabled });
    if (newAdminPin.trim()) {
      if (newAdminPin.trim().length < 4) {
        setFeedback({ type: 'error', text: 'يجب أن يتكون رمز PIN من 4 أرقام على الأقل.' });
        return;
      }
      updateSecuritySettings({
        pinEnabled: true,
        pins: { ...securitySettings.pins, admin: newAdminPin.trim() },
      });
      setNewAdminPin('');
    }
    setFeedback({
      type: 'success',
      text: pinLockEnabled
        ? 'تم تفعيل قفل رمز الأمان (PIN) لحماية الإعدادات وإدارة الحساب.'
        : 'تم حفظ إعدادات الأمان بنجاح.',
    });
  };

  const handleRevokeSession = async (deviceId: string) => {
    setRevokingId(deviceId);
    setFeedback(null);
    const res = await revokeDeviceSession(deviceId);
    setRevokingId(null);
    setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
    if (deviceId === lanConfig.deviceId) {
      closeModal('personalAccount');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="personal-account-title"
    >
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        {/* Top Modal Bar */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/50 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 dark:border-slate-700 bg-teal-600 text-white flex items-center justify-center font-black shrink-0">
              {displayedAvatar && !avatarLoadError ? (
                <img
                  src={displayedAvatar}
                  alt={displayNameInput || 'الملف الشخصي'}
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarLoadError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{initialLetter}</span>
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="personal-account-title"
                className="text-base font-black text-slate-900 dark:text-white truncate"
              >
                إدارة الحساب الشخصي والمتجر
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate font-mono" dir="ltr">
                {firebaseUser
                  ? `${firebaseUser.email || firebaseUser.displayName} (${
                      activeAuthProvider === 'facebook' ? 'Facebook' : 'Google'
                    })`
                  : 'حساب محلي — غير مرتبط بسحابة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => closeModal('personalAccount')}
            aria-label="إغلاق نافذة الحساب الشخصي"
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 dark:border-slate-800 flex items-center gap-2 overflow-x-auto bg-white dark:bg-slate-900">
          <button
            type="button"
            onClick={() => {
              setActiveTabLocal('profile');
              setFeedback(null);
            }}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabLocal === 'profile'
                ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <User className="w-4 h-4" />
            <span>الحساب والصورة الشخصية</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTabLocal('store');
              setFeedback(null);
            }}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabLocal === 'store'
                ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>بيانات المتجر والفواتير</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTabLocal('security_sessions');
              setFeedback(null);
            }}
            className={`px-3.5 py-2.5 text-xs font-bold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
              activeTabLocal === 'security_sessions'
                ? 'border-teal-600 text-teal-700 dark:text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>الأمان والجلسات النشطة ({networkDevices.length})</span>
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-5 max-h-[72vh] overflow-y-auto space-y-5">
          {feedback && (
            <div
              role="status"
              className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                feedback.type === 'success'
                  ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-200'
                  : 'border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400" />
              )}
              <span>{feedback.text}</span>
            </div>
          )}

          {activeTabLocal === 'profile' && (
            <form onSubmit={handleSaveProfile} className="space-y-5">
              {/* Avatar picker row */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center gap-4">
                <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-sm bg-teal-600 text-white flex items-center justify-center text-2xl font-black shrink-0">
                  {displayedAvatar && !avatarLoadError ? (
                    <img
                      src={displayedAvatar}
                      alt={displayNameInput || 'الصورة الشخصية'}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarLoadError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{initialLetter}</span>
                  )}
                </div>

                <div className="flex-1 min-w-[200px] space-y-2">
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    صورة الملف الشخصي
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    تُحدَّث الصورة تلقائياً في الشريط العلوي وكافة أجهزتك المرتبطة بالحساب.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <input
                      ref={galleryInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handleChooseAvatarFile}
                      className="hidden"
                    />
                    <input
                      ref={cameraInputRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={handleChooseAvatarFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => galleryInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <ImagePlus className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>اختيار من الجهاز</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => cameraInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                      <span>التقاط بالكاميرا</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Display Name input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  الاسم الشخصي (يظهر في ملفك الشخصي وفي كل الأجهزة)
                </label>
                <input
                  type="text"
                  value={displayNameInput}
                  onChange={(e) => setDisplayNameInput(e.target.value)}
                  placeholder="أدخل اسمك الكامل"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {/* Account & Verification Information Grid */}
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
                <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>معلومات الحساب والأمان</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1">
                      <Mail className="w-3 h-3" />
                      <span>البريد الإلكتروني ومزود الدخول</span>
                    </div>
                    <div className="font-bold font-mono text-slate-900 dark:text-white mt-0.5 truncate" dir="ltr">
                      {firebaseUser
                        ? `${firebaseUser.email || 'موثق'} · ${
                            activeAuthProvider === 'facebook' ? 'Facebook' : 'Google'
                          }`
                        : 'غير مسجل بعد'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      حالة توثيق الحساب
                    </div>
                    <div
                      className={`font-bold mt-0.5 ${
                        isCloudAuthTrusted(firebaseUser)
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-amber-700 dark:text-amber-400'
                      }`}
                    >
                      {isCloudAuthTrusted(firebaseUser)
                        ? `موثق ومعتمد عبر ${
                            activeAuthProvider === 'facebook' ? 'Facebook' : 'Google'
                          }`
                        : 'محفوظ محلياً على الجهاز (الربط السحابي اختياري)'}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      معرف المتجر المعزول (Tenant ID)
                    </div>
                    <div className="font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-0.5 truncate">
                      {firebaseUser ? `fb-${firebaseUser.uid.slice(0, 12)}` : subscription.merchantTenantId} · #{subscription.merchantCode}
                    </div>
                  </div>
                  <div className="p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      حالة الاشتراك والمزامنة
                    </div>
                    <div className="font-bold text-slate-900 dark:text-white mt-0.5 tabular-nums">
                      {subscription.status === 'active'
                        ? 'اشتراك نشط'
                        : subscription.status === 'trial'
                        ? 'فترة تجريبية'
                        : 'منتهي/معلّق'}{' '}
                      · {subscription.autoCloudSync ? 'مزامنة تلقائية' : 'مزامنة يدوية'} ({joinDateFormatted})
                    </div>
                  </div>
                </div>

                {firebaseUser && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                      <Cloud className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>وضع المزامنة السحابية:</span>
                    </div>
                    <div className="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 gap-1">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await toggleAutoCloudSync(true);
                          setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          subscription.autoCloudSync
                            ? 'bg-teal-600 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        تلقائي
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await toggleAutoCloudSync(false);
                          setFeedback({ type: res.ok ? 'success' : 'error', text: res.message });
                        }}
                        className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                          !subscription.autoCloudSync
                            ? 'bg-slate-900 dark:bg-amber-600 text-white'
                            : 'text-slate-600 dark:text-slate-300'
                        }`}
                      >
                        يدوي
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                {!firebaseUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      closeModal('personalAccount');
                      setSettingsInitialSection('account_login');
                      setActiveTab('settings');
                    }}
                    className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    الانتقال لربط حساب Google أو Facebook (اختياري)
                  </button>
                ) : (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="submit"
                      disabled={isSaving}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-xs cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Save className="w-4 h-4" />
                      <span>{isSaving ? 'جارِ الحفظ والمزامنة...' : 'حفظ بيانات الحساب'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        switchAuthAccount(activeAuthProvider === 'facebook' ? 'google' : 'facebook')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-xs font-bold text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Repeat className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>
                        تبديل إلى {activeAuthProvider === 'facebook' ? 'Google' : 'Facebook'}
                      </span>
                    </button>
                  </div>
                )}

                {firebaseUser && (
                  <button
                    type="button"
                    onClick={async () => {
                      await signOutGoogle();
                      closeModal('personalAccount');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>تسجيل الخروج الآمن</span>
                  </button>
                )}
              </div>
            </form>
          )}

          {activeTabLocal === 'store' && (
            <form onSubmit={handleSaveStoreData} className="space-y-4">
              <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 flex flex-wrap items-center gap-4">
                <div className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center shrink-0">
                  {storeLogoInput ? (
                    <img
                      src={storeLogoInput}
                      alt="شعار المتجر"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Store className="w-7 h-7 text-slate-400" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    شعار المتجر الرسمي (يظهر في ترويسة الفواتير)
                  </div>
                  <input
                    ref={storeLogoFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleChooseStoreLogo}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => storeLogoFileRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-500 text-xs font-bold text-slate-800 dark:text-slate-100 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                      <span>تغيير الشعار</span>
                    </button>
                    {storeLogoInput && (
                      <button
                        type="button"
                        onClick={() => setStoreLogoInput('')}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
                      >
                        إزالة
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    اسم المحل / النشاط التجاري
                  </label>
                  <input
                    type="text"
                    value={storeNameInput}
                    onChange={(e) => setStoreNameInput(e.target.value)}
                    placeholder="مثال: تاجر سوفت للتجارة العامة"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    رقم التواصل الرسمي
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={storePhoneInput}
                    onChange={(e) => setStorePhoneInput(e.target.value)}
                    placeholder="77xxxxxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold font-mono tabular-nums text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                  العملة الافتراضية للفواتير المطبوعة
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      { code: 'YER', label: 'الريال اليمني', sub: 'ر.ي (الأساسية)' },
                      { code: 'SAR', label: 'الريال السعودي', sub: 'ر.س' },
                      { code: 'USD', label: 'الدولار الأمريكي', sub: '$' },
                    ] as Array<{ code: 'YER' | 'SAR' | 'USD'; label: string; sub: string }>
                  ).map((item) => {
                    const active = defaultCurrencyInput === item.code;
                    return (
                      <button
                        key={item.code}
                        type="button"
                        onClick={() => setDefaultCurrencyInput(item.code)}
                        className={`p-3 rounded-xl border text-right transition-colors cursor-pointer ${
                          active
                            ? 'border-teal-600 bg-teal-50/70 dark:bg-teal-950/40 text-teal-900 dark:text-teal-200'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-black">{item.label}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">{item.sub}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-black shadow-xs cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Save className="w-4 h-4" />
                  <span>حفظ بيانات المتجر والعملة</span>
                </button>
              </div>
            </form>
          )}

          {activeTabLocal === 'security_sessions' && (
            <div className="space-y-5">
              {/* Settings PIN Lock Form */}
              <form
                onSubmit={handleSaveSecuritySettings}
                className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                      <Lock className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                      <span>قفل الإعدادات وإدارة الحساب برمز أمان (PIN)</span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      يمنع البائعين والموظفين من الدخول إلى إعدادات النظام أو تغيير الحساب بدون رمز المدير السري.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={pinLockEnabled}
                    onChange={(e) => setPinLockEnabled(e.target.checked)}
                    aria-label="تفعيل قفل الإعدادات برمز PIN"
                    className="w-5 h-5 accent-teal-600 rounded mt-0.5 cursor-pointer shrink-0"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2.5 pt-1">
                  <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                    <KeyRound className="w-4 h-4 text-slate-400 shrink-0" />
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={8}
                      value={newAdminPin}
                      onChange={(e) => setNewAdminPin(e.target.value.replace(/\D/g, ''))}
                      placeholder={`تحديث رمز PIN للمدير (الحالي محفوظ)`}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold text-slate-900 dark:text-white tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-teal-600 hover:bg-slate-800 dark:hover:bg-teal-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    حفظ قفل الأمان
                  </button>
                </div>
              </form>

              {/* Active Connected Sessions */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                    <span>الجلسات والأجهزة المتصلة بالحساب ({networkDevices.length})</span>
                  </h3>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    يمكنك إنهاء أي جلسة عن بُعد فوراً
                  </span>
                </div>

                {networkDevices.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400">
                    لا توجد جلسات أجهزة مسجلة بعد — يُسجَّل هذا الجهاز تلقائياً عند الاتصال بحساب Google.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                    {networkDevices.map((dev) => {
                      const isCurrent = dev.id === lanConfig.deviceId;
                      const lastActivity = dev.lastSyncAt
                        ? new Date(dev.lastSyncAt).toLocaleString('ar-YE', {
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })
                        : 'نشط الآن';
                      return (
                        <div
                          key={dev.id}
                          className="p-3.5 bg-white dark:bg-slate-900 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-xs font-black text-slate-900 dark:text-white">
                              <span className="truncate">{dev.deviceName}</span>
                              {isCurrent && (
                                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400">
                                  · هذا الجهاز
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                              {dev.platform || 'Web POS'} · آخر نشاط: {lastActivity}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleRevokeSession(dev.id)}
                            disabled={revokingId === dev.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-800/70 bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 text-rose-700 dark:text-rose-300 text-[11px] font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                          >
                            <LogOut className="w-3.5 h-3.5" />
                            <span>
                              {revokingId === dev.id ? 'جارِ الإنهاء...' : 'تسجيل خروج هذا الجهاز'}
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
