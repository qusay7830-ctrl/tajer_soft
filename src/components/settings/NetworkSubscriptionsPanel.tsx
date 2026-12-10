import React, { useState } from 'react';
import {
  Wifi,
  Globe,
  Server,
  Smartphone,
  RefreshCw,
  Copy,
  Check,
  ShieldCheck,
  Plus,
  Trash2,
  Cloud,
  KeyRound,
  CreditCard,
  ArrowUpRight,
  ArrowDownLeft,
  Lock,
  CheckCircle2,
  AlertTriangle,
  LogIn,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  DeviceSyncRole,
  NetworkDevicePermissions,
  SubscriptionPlanType,
} from '../../types';

interface NetworkSubscriptionsPanelProps {
  onNotify: (msg: string) => void;
}

type PanelSubTab = 'wifi_lan' | 'remote_subscription';

const PLAN_DETAILS: Array<{
  id: SubscriptionPlanType;
  title: string;
  durationLabel: string;
  maxDevices: number;
  prices: Record<'YER' | 'SAR' | 'USD', number>;
  features: string[];
}> = [
  {
    id: 'monthly',
    title: 'الباقة الشهرية المتكاملة',
    durationLabel: '30 يوماً',
    maxDevices: 5,
    prices: { YER: 15000, SAR: 100, USD: 27 },
    features: ['حتى 5 أجهزة على الشبكة', 'مزامنة سحابية عن بُعد', 'تقارير وفواتير بالعملات الثلاث'],
  },
  {
    id: 'annual',
    title: 'الباقة السنوية الاحترافية',
    durationLabel: '365 يوماً',
    maxDevices: 15,
    prices: { YER: 150000, SAR: 1000, USD: 270 },
    features: ['حتى 15 جهاز كاشير ومستودع', 'وصول مفتوح من خارج البلد', 'تخزين ومراقبة سحابية لحظية'],
  },
  {
    id: 'enterprise',
    title: 'باقة الأعمال والمؤسسات',
    durationLabel: '365 يوماً',
    maxDevices: 50,
    prices: { YER: 280000, SAR: 1850, USD: 500 },
    features: ['حتى 50 جهازاً وفروع متعددة', 'صلاحيات شبكة متقدمة لكل جهاز', 'أولوية قصوى وعزل بيانات مخصص'],
  },
];

const CURRENCY_LABELS: Record<'YER' | 'SAR' | 'USD', { name: string; symbol: string }> = {
  YER: { name: 'ريال يمني', symbol: 'ر.ي' },
  SAR: { name: 'ريال سعودي', symbol: 'ر.س' },
  USD: { name: 'دولار أمريكي', symbol: '$' },
};

export const NetworkSubscriptionsPanel: React.FC<NetworkSubscriptionsPanelProps> = ({
  onNotify,
}) => {
  const {
    lanConfig,
    networkDevices,
    lanHostInfo,
    lanConnectionStatus,
    lanConnectionMessage,
    updateLanConfig,
    refreshLanHostInfo,
    addOrPairNetworkDevice,
    updateNetworkDevicePermissions,
    removeNetworkDevice,
    triggerLanSyncNow,
    subscription,
    subscriptionDaysRemaining,
    remoteLiveStatus,
    activateOrRenewSubscription,
    updateSubscriptionCurrency,
    toggleRemoteCloudAccess,
    firebaseUser,
    signInWithGoogle,
    isSyncing,
    lastSynced,
    triggerSync,
    cloudError,
    cloudCounts,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<PanelSubTab>('wifi_lan');
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isLanSyncingNow, setIsLanSyncingNow] = useState(false);

  // New device form state
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceRole, setNewDeviceRole] = useState<DeviceSyncRole>('secondary');
  const [newDeviceCode, setNewDeviceCode] = useState(lanConfig.pairingCode);
  const [newDeviceAddress, setNewDeviceAddress] = useState('');
  const [newDevicePerms, setNewDevicePerms] = useState<NetworkDevicePermissions>({
    canSales: true,
    canInventory: true,
    canReports: false,
    canInvoices: true,
  });
  const [confirmDeleteDeviceId, setConfirmDeleteDeviceId] = useState<string | null>(null);

  // Subscription renewal state
  const [activationCodeInput, setActivationCodeInput] = useState('');
  const [selectedPlanCurrency, setSelectedPlanCurrency] = useState<'YER' | 'SAR' | 'USD'>(
    subscription.currencyCode || 'YER'
  );
  const [isSubmittingPlan, setIsSubmittingPlan] = useState(false);

  const handleCopy = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedField(key);
      onNotify(`تم نسخ ${label} بنجاح.`);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      onNotify('تعذر النسخ التلقائي — يمكنك التحديد والنسخ يدوياً.');
    }
  };

  const handleGeneratePairingCode = () => {
    const nextCode = String(Math.floor(100000 + Math.random() * 899999));
    updateLanConfig({ pairingCode: nextCode });
    setNewDeviceCode(nextCode);
    onNotify(`تم توليد رمز ربط جديد (${nextCode}).`);
  };

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await addOrPairNetworkDevice({
      deviceName: newDeviceName,
      roleMode: newDeviceRole,
      pairingCode: newDeviceCode || lanConfig.pairingCode,
      localAddress: newDeviceAddress,
      permissions: newDevicePerms,
    });
    onNotify(res.message);
    if (res.ok) {
      setNewDeviceName('');
      setNewDeviceAddress('');
    }
  };

  const handleLanSync = async (direction: 'push' | 'pull') => {
    setIsLanSyncingNow(true);
    const res = await triggerLanSyncNow(direction);
    setIsLanSyncingNow(false);
    onNotify(res.message);
  };

  const handleActivatePlan = async (planId: SubscriptionPlanType, maxDevices: number) => {
    setIsSubmittingPlan(true);
    const res = await activateOrRenewSubscription({
      planType: planId,
      currencyCode: selectedPlanCurrency,
      activationCode: activationCodeInput.trim() || undefined,
      maxDevices,
    });
    setIsSubmittingPlan(false);
    onNotify(res.message);
    if (res.ok) {
      setActivationCodeInput('');
    }
  };

  const primaryLanUrl =
    lanHostInfo?.localUrls?.[0] ||
    (typeof window !== 'undefined' ? window.location.origin : lanConfig.hostAddress);

  const subscriptionStatusLabel =
    subscription.status === 'active'
      ? 'نشط'
      : subscription.status === 'trial'
      ? 'تجريبي'
      : 'منتهي';

  const planTitleMap: Record<SubscriptionPlanType, string> = {
    trial: 'الباقة التجريبية (14 يوماً)',
    monthly: 'الباقة الشهرية المتكاملة',
    annual: 'الباقة السنوية الاحترافية',
    enterprise: 'باقة الأعمال والمؤسسات',
  };

  const statusTone =
    lanConnectionStatus === 'connected'
      ? 'text-emerald-700 dark:text-emerald-300'
      : lanConnectionStatus === 'connecting'
      ? 'text-amber-700 dark:text-amber-300'
      : lanConnectionStatus === 'error'
      ? 'text-rose-700 dark:text-rose-300'
      : 'text-slate-600 dark:text-slate-400';

  const statusDot =
    lanConnectionStatus === 'connected'
      ? 'bg-emerald-500'
      : lanConnectionStatus === 'connecting'
      ? 'bg-amber-500'
      : lanConnectionStatus === 'error'
      ? 'bg-rose-500'
      : 'bg-slate-400';

  return (
    <div className="space-y-5">
      {/* Section Header */}
      <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-black text-teal-600 dark:text-teal-400 tabular-nums">
              #11
            </span>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
              الشبكة والاشتراكات
            </h2>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            ربط أجهزة المحل عبر شبكة الواي فاي المحلية، وإدارة الوصول السحابي عن بُعد واشتراكات التجار بالعملات الثلاث
          </p>
        </div>

        {/* Sub-tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={() => setActiveSubTab('wifi_lan')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === 'wifi_lan'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            <span>شبكة الواي فاي والأجهزة</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab('remote_subscription')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              activeSubTab === 'remote_subscription'
                ? 'bg-white dark:bg-slate-900 text-teal-700 dark:text-teal-300 shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Globe className="w-3.5 h-3.5" />
            <span>الاشتراك والوصول عن بُعد</span>
          </button>
        </div>
      </div>

      {/* ================= TAB 1: WI-FI / LAN & DEVICES ================= */}
      {activeSubTab === 'wifi_lan' && (
        <div className="space-y-5">
          {/* Status + Primary Toggle Banner */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${statusDot}`} />
                  <span className={`text-xs font-black ${statusTone}`}>
                    حالة الشبكة المحلية: {lanConnectionStatus === 'connected' ? 'متصل ونشط' : lanConnectionStatus === 'connecting' ? 'جارِ الاتصال' : lanConnectionStatus === 'error' ? 'تحتاج مراجعة' : 'غير مفعّل'}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  {lanConnectionMessage}
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  تفعيل ربط الواي فاي
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={lanConfig.enabled}
                  onClick={() => {
                    const next = !lanConfig.enabled;
                    updateLanConfig({ enabled: next });
                    onNotify(
                      next
                        ? 'تم تشغيل مزامنة الشبكة المحلية عبر الواي فاي.'
                        : 'تم إيقاف مزامنة الشبكة المحلية.'
                    );
                  }}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    lanConfig.enabled ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      lanConfig.enabled ? '-translate-x-6' : '-translate-x-1'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Device Mode Selection */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  updateLanConfig({ roleMode: 'primary' });
                  onNotify('تم ضبط هذا الجهاز كـ «جهاز رئيسي» يوزع البيانات لبقية الأجهزة.');
                }}
                className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer flex items-start gap-3 ${
                  lanConfig.roleMode === 'primary'
                    ? 'border-teal-500 bg-teal-50/60 dark:bg-teal-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    lanConfig.roleMode === 'primary'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Server className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    جهاز رئيسي (خادم المحل)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    يستضيف قاعدة البيانات الرئيسية ويبث تحديثات المبيعات والمخزون للأجهزة الفرعية لحظياً.
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  updateLanConfig({ roleMode: 'secondary' });
                  onNotify('تم ضبط هذا الجهاز كـ «جهاز فرعي» متصل عبر الواي فاي.');
                }}
                className={`p-3.5 rounded-xl border text-right transition-colors cursor-pointer flex items-start gap-3 ${
                  lanConfig.roleMode === 'secondary'
                    ? 'border-teal-500 bg-teal-50/60 dark:bg-teal-950/30'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-slate-300'
                }`}
              >
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                    lanConfig.roleMode === 'secondary'
                      ? 'bg-teal-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-slate-900 dark:text-white">
                    جهاز فرعي (كاشير / مستودع)
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    يتصل بالجهاز الرئيسي عبر الواي فاي ويستقبل/يرسل الفواتير وفق الصلاحيات الممنوحة له.
                  </p>
                </div>
              </button>
            </div>

            {/* Connection Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                  اسم هذا الجهاز على الشبكة
                </label>
                <input
                  type="text"
                  value={lanConfig.deviceName}
                  onChange={(e) => updateLanConfig({ deviceName: e.target.value })}
                  placeholder="مثال: كاشير 1"
                  className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                  رمز الربط الأمني (Pairing Code)
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={lanConfig.pairingCode}
                    onChange={(e) => updateLanConfig({ pairingCode: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-xs font-mono font-black tracking-widest rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums focus:outline-none focus:ring-1 focus:ring-teal-500"
                  />
                  <button
                    type="button"
                    onClick={handleGeneratePairingCode}
                    title="توليد رمز ربط جديد"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopy('code', lanConfig.pairingCode, 'رمز الربط')}
                    title="نسخ رمز الربط"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    {copiedField === 'code' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
                <label className="text-[11px] font-bold text-slate-500 dark:text-slate-400 block">
                  العنوان المحلي المكتشف (IP / LAN URL)
                </label>
                <div className="flex items-center gap-1.5">
                  <div
                    dir="ltr"
                    className="flex-1 px-2.5 py-1.5 text-[11px] font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-teal-700 dark:text-teal-300 truncate tabular-nums"
                  >
                    {primaryLanUrl}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy('url', primaryLanUrl, 'العنوان المحلي')}
                    title="نسخ العنوان المحلي"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
                  >
                    {copiedField === 'url' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Instant Sync Action Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                <span>
                  الأجهزة المتصلة:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {lanHostInfo?.connectedCount ?? networkDevices.filter((d) => d.isOnline).length}
                  </strong>{' '}
                  / {subscription.maxDevices}
                </span>
                <span>
                  نسخة المزامنة:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    #{lanHostInfo?.snapshotVersion ?? 0}
                  </strong>
                </span>
                <span>
                  آخر مزامنة:{' '}
                  <strong className="text-slate-900 dark:text-white">
                    {lanConfig.lastLanSyncAt
                      ? new Date(lanConfig.lastLanSyncAt).toLocaleTimeString('ar-YE')
                      : 'لم تتم بعد'}
                  </strong>
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => refreshLanHostInfo()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 hover:border-teal-500 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>فحص الشبكة</span>
                </button>
                <button
                  type="button"
                  disabled={isLanSyncingNow}
                  onClick={() => handleLanSync('push')}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{isLanSyncingNow ? 'جارِ المزامنة...' : 'بث ومزامنة الآن'}</span>
                </button>
                {lanConfig.roleMode === 'secondary' && (
                  <button
                    type="button"
                    disabled={isLanSyncingNow}
                    onClick={() => handleLanSync('pull')}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                  >
                    <ArrowDownLeft className="w-3.5 h-3.5" />
                    <span>سحب من الرئيسي</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Add / Pair New Device Form */}
          <form
            onSubmit={handleAddDevice}
            className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>إضافة وإقران جهاز جديد على شبكة الواي فاي</span>
              </div>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                الحد المتاح: {networkDevices.length} / {subscription.maxDevices}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={newDeviceName}
                onChange={(e) => setNewDeviceName(e.target.value)}
                placeholder="اسم الجهاز (مثال: كاشير الدور الثاني)"
                className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <select
                value={newDeviceRole}
                onChange={(e) => setNewDeviceRole(e.target.value as DeviceSyncRole)}
                className="px-3 py-2 text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              >
                <option value="secondary">جهاز فرعي (كاشير / مستودع)</option>
                <option value="primary">جهاز رئيسي (خادم)</option>
              </select>
              <input
                type="text"
                value={newDeviceCode}
                onChange={(e) => setNewDeviceCode(e.target.value)}
                placeholder="رمز الربط"
                className="px-3 py-2 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
              <input
                type="text"
                dir="ltr"
                value={newDeviceAddress}
                onChange={(e) => setNewDeviceAddress(e.target.value)}
                placeholder="192.168.1.x (اختياري)"
                className="px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <span className="text-[11px] font-bold text-slate-500">صلاحيات الجهاز:</span>
                {(
                  [
                    ['canSales', 'المبيعات'],
                    ['canInventory', 'المخزون'],
                    ['canReports', 'التقارير'],
                    ['canInvoices', 'الفواتير'],
                  ] as Array<[keyof NetworkDevicePermissions, string]>
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newDevicePerms[key]}
                      onChange={(e) =>
                        setNewDevicePerms((prev) => ({ ...prev, [key]: e.target.checked }))
                      }
                      className="w-3.5 h-3.5 accent-teal-600 rounded"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>

              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>إضافة وإقران الجهاز</span>
              </button>
            </div>
          </form>

          {/* Paired Devices List & Live Permissions Matrix */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="text-xs font-black text-slate-900 dark:text-white">
                الأجهزة المقترنة وصلاحيات الشبكة ({networkDevices.length})
              </div>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                تحكم فوري بصلاحيات كل جهاز عبر الواي فاي
              </span>
            </div>

            {networkDevices.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
                <p className="font-bold text-slate-700 dark:text-slate-300">
                  لا توجد أجهزة مقترنة مسجلة حتى الآن.
                </p>
                <p>
                  فعّل «ربط الواي فاي» بالأعلى لتسجيل هذا الجهاز تلقائياً أو أضف أجهزة الكاشير والمستودع عبر النموذج.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {networkDevices.map((dev) => {
                  const isDeleting = confirmDeleteDeviceId === dev.id;
                  return (
                    <div
                      key={dev.id}
                      className="p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              dev.isOnline ? 'bg-emerald-500' : 'bg-slate-400'
                            }`}
                          />
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            {dev.deviceName}
                          </span>
                          <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                            · {dev.roleMode === 'primary' ? 'جهاز رئيسي' : 'جهاز فرعي'}
                          </span>
                          {dev.isCurrentDevice && (
                            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400">
                              (هذا الجهاز)
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                          <span>الرمز: {dev.pairingCode}</span>
                          {dev.localAddress && <span dir="ltr">{dev.localAddress}</span>}
                          {dev.lastSyncAt && (
                            <span>
                              مزامنة: {new Date(dev.lastSyncAt).toLocaleTimeString('ar-YE')}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {(
                          [
                            ['canSales', 'مبيعات'],
                            ['canInventory', 'مخزون'],
                            ['canReports', 'تقارير'],
                            ['canInvoices', 'فواتير'],
                          ] as Array<[keyof NetworkDevicePermissions, string]>
                        ).map(([permKey, permLabel]) => {
                          const enabled = dev.permissions[permKey];
                          return (
                            <button
                              key={permKey}
                              type="button"
                              onClick={() =>
                                updateNetworkDevicePermissions(dev.id, {
                                  ...dev.permissions,
                                  [permKey]: !enabled,
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                enabled
                                  ? 'border-teal-500 bg-teal-50 dark:bg-teal-950/40 text-teal-800 dark:text-teal-200'
                                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-400'
                              }`}
                            >
                              {permLabel}
                            </button>
                          );
                        })}

                        {isDeleting ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                removeNetworkDevice(dev.id);
                                setConfirmDeleteDeviceId(null);
                                onNotify(`تمت إزالة الجهاز "${dev.deviceName}" من الشبكة.`);
                              }}
                              className="px-2 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              تأكيد
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteDeviceId(null)}
                              className="px-2 py-1 rounded-lg bg-slate-200 dark:bg-slate-700 text-[11px] font-bold cursor-pointer"
                            >
                              إلغاء
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteDeviceId(dev.id)}
                            title="إزالة الجهاز"
                            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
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
        </div>
      )}

      {/* ================= TAB 2: REMOTE ACCESS & SUBSCRIPTIONS ================= */}
      {activeSubTab === 'remote_subscription' && (
        <div className="space-y-5">
          {/* Subscription Status Card */}
          <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <CreditCard className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <h3 className="text-sm font-black text-slate-900 dark:text-white">
                    {planTitleMap[subscription.planType]}
                  </h3>
                  <span
                    className={`text-xs font-black ${
                      subscription.status === 'active'
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : subscription.status === 'trial'
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    · الحالة: {subscriptionStatusLabel}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  معرف عزل بيانات التاجر:{' '}
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {subscription.merchantTenantId}
                  </span>{' '}
                  · رمز التاجر:{' '}
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {subscription.merchantCode}
                  </span>
                </p>
              </div>

              <div className="flex items-center gap-2 text-xs font-mono tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">الانتهاء:</span>
                <strong className="text-slate-900 dark:text-white">{subscription.expiresAt}</strong>
                <span className="text-teal-700 dark:text-teal-300 font-bold">
                  ({subscriptionDaysRemaining} يوم متبقي)
                </span>
              </div>
            </div>

            {/* Key Metrics Row */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">حالة الاشتراك</div>
                <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {subscriptionStatusLabel}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">سقف الأجهزة</div>
                <div className="text-sm font-black font-mono text-slate-900 dark:text-white mt-0.5 tabular-nums">
                  {networkDevices.length} / {subscription.maxDevices}
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">عملة الباقة والفوترة</div>
                <div className="text-sm font-black text-slate-900 dark:text-white mt-0.5">
                  {CURRENCY_LABELS[subscription.currencyCode].name} ({subscription.currencyCode})
                </div>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">العمل من خارج المحل/البلد</div>
                <div className="text-sm font-black text-teal-700 dark:text-teal-300 mt-0.5">
                  {subscription.remoteAccessEnabled ? 'مفعّل' : 'متوقف'}
                </div>
              </div>
            </div>

            {/* Tenant Isolation Notice */}
            <div className="p-3 rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/50 dark:bg-emerald-950/20 flex items-start gap-2.5 text-[11px] text-emerald-900 dark:text-emerald-200">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong>عزل بيانات كل تاجر عن الآخر بشكل آمن:</strong> تُحفظ كافة فواتيرك وأصنافك وأجهزتك واشتراكك داخل مساحة معزولة تماماً برقم حساب التاجر الموثّق في السحابة، بحيث يستحيل وصول أي مشترك آخر إليها من خارج حسابك.
              </div>
            </div>
          </div>

          {/* Remote Cloud Access Control Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <Cloud className="w-5 h-5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-xs font-black text-slate-900 dark:text-white">
                    المزامنة السحابية والعمل من خارج المحل ومن خارج البلد
                  </h3>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    متابعة الحسابات والفواتير والتقارير والأرصدة من أي دولة عبر الإنترنت مع حفظ فوري في السحابة.
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={subscription.remoteAccessEnabled}
                onClick={async () => {
                  const res = await toggleRemoteCloudAccess(!subscription.remoteAccessEnabled);
                  onNotify(res.message);
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                  subscription.remoteAccessEnabled
                    ? 'bg-teal-600'
                    : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                    subscription.remoteAccessEnabled ? '-translate-x-6' : '-translate-x-1'
                  }`}
                />
              </button>
            </div>

            {firebaseUser ? (
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900 dark:text-white">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>حساب التاجر السحابي: {firebaseUser.email}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                    حالة المزامنة: {lastSynced} · الفواتير بالسحابة:{' '}
                    {remoteLiveStatus.connected
                      ? remoteLiveStatus.invoicesCount
                      : cloudCounts?.invoicesCount ?? 0}{' '}
                    · الأصناف:{' '}
                    {remoteLiveStatus.connected
                      ? remoteLiveStatus.itemsCount
                      : cloudCounts?.itemsCount ?? 0}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={async () => {
                    await triggerSync();
                    onNotify('تمت المزامنة السحابية للبيانات والفواتير بنجاح.');
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>{isSyncing ? 'جارِ المزامنة...' : 'مزامنة سحابية الآن'}</span>
                </button>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/60 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>
                    لتفعيل المزامنة السحابية الآمنة ومتابعة المحل من خارج البلد، قم بربط حساب جوجل الخاص بك.
                  </span>
                </div>
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={signInWithGoogle}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>دخول وربط جوجل</span>
                </button>
              </div>
            )}

            {cloudError && (
              <div className="p-2.5 rounded-lg border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-[11px] font-bold text-rose-700 dark:text-rose-300">
                {cloudError}
              </div>
            )}
          </div>

          {/* Plans & Multi-Currency Activation */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-xs font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                  <span>باقات الاشتراك وخيارات التجديد والتفعيل بالعملات الثلاث</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  اختر عملة الدفع المناسبة (يمني / سعودي / دولار) وأدخل كود التفعيل أو جدد باقتك مباشرة.
                </p>
              </div>

              {/* Currency Switcher for Subscription Plans */}
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg border border-slate-200 dark:border-slate-700">
                {(['YER', 'SAR', 'USD'] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => {
                      setSelectedPlanCurrency(curr);
                      updateSubscriptionCurrency(curr);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedPlanCurrency === curr
                        ? 'bg-teal-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                    }`}
                  >
                    {CURRENCY_LABELS[curr].name}
                  </button>
                ))}
              </div>
            </div>

            {/* Activation Code Field */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[220px]">
                <Lock className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
                <input
                  type="text"
                  dir="ltr"
                  value={activationCodeInput}
                  onChange={(e) => setActivationCodeInput(e.target.value)}
                  placeholder="أدخل كود التفعيل أو رقم الإيصال (مثال: TJ-PRO-2026)"
                  className="w-full pr-9 pl-3 py-2 text-xs font-mono font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-1 focus:ring-teal-500"
                />
              </div>
              {subscription.activationRef && (
                <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  آخر مرجع تفعيل: {subscription.activationRef}
                </span>
              )}
            </div>

            {/* Plan Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {PLAN_DETAILS.map((plan) => {
                const isCurrent = subscription.planType === plan.id && subscription.status === 'active';
                const priceVal = plan.prices[selectedPlanCurrency];
                return (
                  <div
                    key={plan.id}
                    className={`p-4 rounded-xl border flex flex-col justify-between gap-4 ${
                      isCurrent
                        ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/70'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-xs font-black text-slate-900 dark:text-white">
                          {plan.title}
                        </h4>
                        <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300 whitespace-nowrap">
                          {plan.durationLabel}
                        </span>
                      </div>

                      <div className="font-mono text-lg font-black text-slate-900 dark:text-white tabular-nums">
                        {priceVal.toLocaleString('en-US')}{' '}
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                          {CURRENCY_LABELS[selectedPlanCurrency].symbol}
                        </span>
                      </div>

                      <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-center gap-1.5">
                            <Check className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400 shrink-0" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <button
                      type="button"
                      disabled={isSubmittingPlan}
                      onClick={() => handleActivatePlan(plan.id, plan.maxDevices)}
                      className={`w-full py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 ${
                        isCurrent
                          ? 'bg-slate-900 dark:bg-teal-700 hover:bg-slate-800 text-white'
                          : 'bg-teal-600 hover:bg-teal-700 text-white'
                      }`}
                    >
                      {isCurrent ? 'تجديد / تمديد الباقة' : 'تفعيل هذه الباقة'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
