import React, { useEffect, useState } from 'react';
import { ArrowLeft, Store, ShieldCheck, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

const WELCOME_SESSION_KEY = 'tajer_soft_welcome_done_v1';

export const WelcomeSplash: React.FC = () => {
  const { storeSettings, isAppLocked } = useApp();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return sessionStorage.getItem(WELCOME_SESSION_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [fadingOut, setFadingOut] = useState(false);

  const dismiss = React.useCallback(() => {
    setFadingOut(true);
    try {
      sessionStorage.setItem(WELCOME_SESSION_KEY, '1');
    } catch {
      // Ignore storage quota restrictions
    }
    setTimeout(() => setVisible(false), 260);
  }, []);

  useEffect(() => {
    if (!visible || isAppLocked) return;
    const autoTimer = setTimeout(() => {
      dismiss();
    }, 1350);
    return () => clearTimeout(autoTimer);
  }, [visible, isAppLocked, dismiss]);

  if (!visible || isAppLocked) return null;

  const displayStoreName = storeSettings.storeName?.trim() || 'تاجر سوفت';

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-label="ترحيب تاجر سوفت"
      className={`fixed inset-0 z-[90] flex items-center justify-center p-4 bg-slate-950/90 backdrop-blur-sm transition-opacity duration-300 ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-7 text-center space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Brand Emblem */}
        <div className="mx-auto w-16 h-16 rounded-2xl app-accent-bg flex items-center justify-center shadow-md overflow-hidden">
          {storeSettings.logoUrl ? (
            <img
              src={storeSettings.logoUrl}
              alt={displayStoreName}
              className="w-full h-full object-cover"
            />
          ) : (
            <Store className="w-8 h-8 text-white" />
          )}
        </div>

        {/* Title & Subtitle */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-bold text-teal-700 dark:text-teal-400 tracking-wide">
            تاجر سوفت · TAJER SOFT
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            أهلاً بك في {displayStoreName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
            نظامك المحاسبي والتجاري جاهز الآن — ابدأ إضافة الأصناف وإصدار الفواتير فوراً على جهازك دون الحاجة لتسجيل الدخول.
          </p>
        </div>

        {/* Subtle reassurance strip */}
        <div className="flex items-center justify-center gap-4 text-[11px] font-semibold text-slate-600 dark:text-slate-300 py-2 border-y border-slate-100 dark:border-slate-800">
          <span className="inline-flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>حفظ محلي فوري</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>مزامنة Google اختيارية</span>
          </span>
        </div>

        {/* Progress indicator + Instant enter button */}
        <div className="space-y-3">
          <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div className="h-full bg-teal-600 dark:bg-teal-500 rounded-full animate-[pulse_1.1s_ease-in-out_infinite] w-full" />
          </div>

          <button
            type="button"
            onClick={dismiss}
            className="w-full py-2.5 px-4 rounded-xl app-accent-bg text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer transition-opacity hover:opacity-95"
          >
            <span>الدخول المباشر للنظام</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
