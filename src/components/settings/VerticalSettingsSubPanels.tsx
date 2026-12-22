import React, { useState } from 'react';
import {
  User,
  Printer,
  ShieldCheck,
  FolderTree,
  Boxes,
  Scale,
  Database,
  Receipt,
  Percent,
  Barcode,
  Bell,
  SlidersHorizontal,
  Lock,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Download,
  Trash2,
  Plus,
  RefreshCw,
  Sun,
  Moon,
  Sparkles,
  ExternalLink,
  ChevronLeft,
  QrCode,
  FileText,
  Save,
  HelpCircle,
  Headphones,
  BookOpen,
  Users,
  Pencil,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { compressImageFile } from '../../utils/mediaPermissions';
import { AiAssistantSettingsPanel } from './AiAssistantSettingsPanel';
import { SupportTeamPanel } from './SupportTeamPanel';
import { SystemGuidePanel } from './SystemGuidePanel';

interface SubPanelProps {
  onNotify: (msg: string) => void;
  onBack: () => void;
}

// 1. البيانات الشخصية (Personal / Store Profile)
export const PersonalDataPanel: React.FC<SubPanelProps> = ({ onNotify, onBack }) => {
  const {
    storeSettings,
    updateStoreSettings,
    activeAccountId,
    activeAccountProfile,
    accountsRegistry,
    openModal,
  } = useApp();
  const [storeName, setStoreName] = useState(storeSettings.storeName || 'تاجر سوفت');
  const [merchantName, setMerchantName] = useState(storeSettings.merchantName || '');
  const [phone, setPhone] = useState(storeSettings.phone || '');
  const [secondaryPhone, setSecondaryPhone] = useState(storeSettings.secondaryPhone || '');
  const [address, setAddress] = useState(storeSettings.address || '');
  const [vatNumber, setVatNumber] = useState(storeSettings.vatNumber || '');
  const [crNumber, setCrNumber] = useState(storeSettings.crNumber || '');
  const [logoUrl, setLogoUrl] = useState(storeSettings.logoUrl || '');
  const [isSaving, setIsSaving] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageFile(file, { maxSide: 400, quality: 0.85 });
      if (res.ok && res.dataUrl) {
        setLogoUrl(res.dataUrl);
        onNotify('تم تحميل الشعار بنجاح');
      } else {
        onNotify(res.errorMessage || 'تعذر معالجة ملف الصورة');
      }
    } catch {
      onNotify('تعذر قراءة ملف الصورة');
    }
  };

  const handleSave = () => {
    setIsSaving(true);
    updateStoreSettings({
      storeName,
      merchantName,
      phone,
      secondaryPhone,
      address,
      vatNumber,
      crNumber,
      logoUrl,
    });
    setTimeout(() => {
      setIsSaving(false);
      onNotify('تم حفظ البيانات الشخصية وبيانات المنشأة بنجاح ✓');
    }, 250);
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      {/* بطاقة الحساب المعزول النشط حالياً والتبديل السريع */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-teal-50 to-emerald-50 dark:from-teal-950/40 dark:to-emerald-950/40 border border-teal-200 dark:border-teal-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#00796B] text-white flex items-center justify-center font-black text-sm shrink-0 shadow-sm">
            {activeAccountProfile.name.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-black text-slate-900 dark:text-white truncate">
                {activeAccountProfile.name}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                الحساب النشط
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              قاعدة بيانات معزولة: <code className="font-mono text-teal-700 dark:text-teal-300">tajer_db_{activeAccountId}</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openModal('accountSwitcher')}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white text-xs font-bold transition-all cursor-pointer shadow-xs whitespace-nowrap shrink-0"
        >
          <Users className="w-4 h-4" />
          <span>إدارة وتبديل الحسابات ({accountsRegistry.length})</span>
        </button>
      </div>

      {/* بطاقة الشعار والاسم */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center gap-4">
          <div className="relative w-16 h-16 rounded-2xl bg-slate-100 dark:bg-slate-800 border-2 border-dashed border-slate-300 dark:border-slate-700 flex items-center justify-center overflow-hidden shrink-0 group">
            {logoUrl ? (
              <img src={logoUrl} alt="شعار المنشأة" className="w-full h-full object-cover" />
            ) : (
              <User className="w-8 h-8 text-slate-400" />
            )}
            <label className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white cursor-pointer transition-opacity">
              <Upload className="w-5 h-5" />
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">شعار المنشأة أو التاجر</h4>
            <p className="text-xs text-slate-400 mt-0.5">يظهر الشعار على الفواتير المطبوعة والمستندات الرسمية</p>
            <label className="inline-flex items-center gap-1.5 mt-2 px-3 py-1 rounded-xl text-xs font-bold bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-200 dark:border-blue-800 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>تغيير الشعار</span>
              <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
            </label>
          </div>
        </div>
      </div>

      {/* حقول الإدخال الشخصية */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            اسم المنشأة / المتجر <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={storeName}
            onChange={(e) => setStoreName(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
            placeholder="مثال: شركة النور للتجارة والتوزيع"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              اسم التاجر / المالك المسجل
            </label>
            <input
              type="text"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
              placeholder="مثال: قصي محمد"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              رقم الهاتف الأساسي
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
              placeholder="770000000"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              رقم هاتف إضافي / واتساب
            </label>
            <input
              type="tel"
              value={secondaryPhone}
              onChange={(e) => setSecondaryPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
              placeholder="730000000"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              العنوان والمدينة
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
              placeholder="صنعاء - شارع الزبيري"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              الرقم الضريبي (إن وجد)
            </label>
            <input
              type="text"
              value={vatNumber}
              onChange={(e) => setVatNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
              placeholder="300000000000003"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              رقم السجل التجاري (CR)
            </label>
            <input
              type="text"
              value={crNumber}
              onChange={(e) => setCrNumber(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
              placeholder="1010000000"
            />
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={handleSave}
        disabled={isSaving}
        className="w-full py-3.5 rounded-2xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-sm shadow-md transition-all active:scale-98 cursor-pointer flex items-center justify-center gap-2"
      >
        <Save className="w-4 h-4" />
        <span>{isSaving ? 'جارٍ الحفظ...' : 'حفظ البيانات الشخصية'}</span>
      </button>
    </div>
  );
};

// 2. خيارات الطباعة (Printing Options)
export const PrintOptionsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings, openModal, invoices } = useApp();
  const currentSize = storeSettings.defaultPrintSize || '80mm';

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      {/* مقاس الورق الافتراضي */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">مقاس طباعة الفاتورة الافتراضي</h4>
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { id: '80mm', title: '80 مم (حراري)', desc: 'إيصال كاشير نقاط البيع' },
            { id: '58mm', title: '58 مم (مصغر)', desc: 'طابعات البلوتوث المتنقلة' },
            { id: 'A4', title: 'A4 (كامل)', desc: 'فاتورة ضريبية رسمية' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                updateStoreSettings({ defaultPrintSize: item.id as any });
                onNotify(`تم تعيين مقاس الطباعة: ${item.title}`);
              }}
              className={`p-3 rounded-2xl border text-center transition-all cursor-pointer ${
                currentSize === item.id
                  ? 'border-[#00796B] bg-[#00796B]/10 text-[#00796B] dark:text-teal-400 font-bold ring-2 ring-[#00796B]/20'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300'
              }`}
            >
              <div className="text-xs sm:text-sm font-black">{item.title}</div>
              <div className="text-[10px] text-slate-400 mt-1">{item.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* ترويسة وتذييل الفاتورة */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          ملاحظة تذييل الفاتورة المطبوعة
        </label>
        <textarea
          rows={2}
          value={storeSettings.invoiceFooterNote || ''}
          onChange={(e) => updateStoreSettings({ invoiceFooterNote: e.target.value })}
          placeholder="مثال: البضاعة المباعة لا ترد ولا تستبدل بعد مرور 3 أيام. شكراً لزيارتكم!"
          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
        />
      </div>

      {/* خيارات الطباعة المتقدمة */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        {[
          {
            key: 'showQrOnInvoice',
            title: 'طباعة رمز QR السريع على الفاتورة',
            desc: 'تضمين رمز الاستجابة السريع للتحقق الإلكتروني',
            val: storeSettings.showQrOnInvoice !== false,
          },
          {
            key: 'printBarcodeOnInvoice',
            title: 'طباعة باركود رقم الفاتورة أسفل الإيصال',
            desc: 'يسهل مسح الفاتورة واسترجاعها بسرعة عند المردودات',
            val: storeSettings.printBarcodeOnInvoice !== false,
          },
          {
            key: 'autoPrintSecondCopy',
            title: 'طباعة نسخة ثانية تلقائياً للعميل',
            desc: 'إصدار نسختين متتاليتين عند تأكيد حفظ كل فاتورة',
            val: Boolean(storeSettings.autoPrintSecondCopy),
          },
          {
            key: 'autoSaveInvoicePng',
            title: 'حفظ صورة PNG للفاتورة على الهاتف تلقائياً',
            desc: 'تصدير نسخة مصورة في مجلد التنزيلات عند إصدار الفاتورة',
            val: Boolean(storeSettings.autoSaveInvoicePng),
          },
        ].map((opt) => (
          <div key={opt.key} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
            <div>
              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{opt.title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={opt.val}
              onChange={(e) => {
                updateStoreSettings({ [opt.key]: e.target.checked });
                onNotify('تم تحديث خيار الطباعة');
              }}
              className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
            />
          </div>
        ))}
      </div>

      {/* زر معاينة نموذج الفاتورة */}
      {invoices.length > 0 && (
        <button
          type="button"
          onClick={() => openModal('invoicePreview', invoices[0])}
          className="w-full py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <FileText className="w-4 h-4 text-[#00796B]" />
          <span>معاينة نموذج الفاتورة المطبوعة</span>
        </button>
      )}
    </div>
  );
};

// 3. خيارات الأمان (Security Options)
export const SecurityOptionsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings, securitySettings, updateSecuritySettings, lockApp } = useApp();
  const [newPin, setNewPin] = useState('');

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      {/* قفل الشاشة برمز PIN */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">قفل الإعدادات برمز الأمان (PIN)</h4>
            <p className="text-xs text-slate-400 mt-0.5">طلب رمز PIN السري عند فتح شاشة الإعدادات</p>
          </div>
          <input
            type="checkbox"
            checked={Boolean(storeSettings.settingsPinLockEnabled)}
            onChange={(e) => {
              updateStoreSettings({ settingsPinLockEnabled: e.target.checked });
              onNotify(e.target.checked ? 'تم تفعيل قفل الإعدادات برمز PIN' : 'تم إلغاء قفل الإعدادات');
            }}
            className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
          />
        </div>

        {storeSettings.settingsPinLockEnabled && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              تعيين رمز أمان جديد (4 إلى 6 أرقام)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="••••"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono text-base tracking-widest text-slate-900 dark:text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (newPin.length < 4) {
                    onNotify('يجب أن يتكون رمز PIN من 4 أرقام على الأقل');
                    return;
                  }
                  updateSecuritySettings({
                    pinEnabled: true,
                    pins: {
                      ...securitySettings.pins,
                      admin: newPin,
                    },
                  });
                  updateStoreSettings({ settingsPinLockEnabled: true });
                  setNewPin('');
                  onNotify('تم حفظ رمز الأمان الجديد بنجاح ✓');
                }}
                className="px-4 py-2 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                حفظ الرمز
              </button>
            </div>
          </div>
        )}
      </div>

      {/* مهلة القفل التلقائي */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">مهلة القفل التلقائي عند الخمول</h4>
        <div className="grid grid-cols-4 gap-2">
          {[
            { val: 2, label: 'دقيقتان' },
            { val: 5, label: '5 دقائق' },
            { val: 15, label: '15 دقيقة' },
            { val: 0, label: 'معطل' },
          ].map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => {
                updateStoreSettings({ idleAutoLockMinutes: item.val });
                onNotify(`تم تعيين مهلة القفل: ${item.label}`);
              }}
              className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer text-xs font-bold ${
                (storeSettings.idleAutoLockMinutes || 0) === item.val
                  ? 'border-[#00796B] bg-[#00796B]/10 text-[#00796B] dark:text-teal-400'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* خيارات حماية إضافية */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        <div className="py-3 flex items-center justify-between gap-3 first:pt-0">
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              تنبيه فوري عند محاولات PIN الخاطئة
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">تسجيل تنبيه أمني عند إدخال رمز خاطئ 3 مرات</div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(storeSettings.alertOnFailedPin)}
            onChange={(e) => {
              updateStoreSettings({ alertOnFailedPin: e.target.checked });
              onNotify('تم تحديث التنبيه الأمني');
            }}
            className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
          />
        </div>

        <div className="py-3 flex items-center justify-between gap-3 last:pb-0">
          <div>
            <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              حماية الشاشة ومنع لقطات الشاشة
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">منع حفظ صور الشاشات المحاسبية الحساسة</div>
          </div>
          <input
            type="checkbox"
            checked={Boolean(storeSettings.preventScreenshotsMode)}
            onChange={(e) => {
              updateStoreSettings({ preventScreenshotsMode: e.target.checked });
              onNotify('تم تحديث وضع حماية الشاشة');
            }}
            className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
          />
        </div>
      </div>

      <button
        type="button"
        onClick={() => {
          lockApp();
          onNotify('تم قفل النظام فوراً');
        }}
        className="w-full py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-sm transition-all active:scale-98"
      >
        <Lock className="w-4 h-4" />
        <span>قفل التطبيق الآن برمز الأمان</span>
      </button>
    </div>
  );
};

// 4. التصنيفات (Categories Management)
export const CategoriesPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { products } = useApp();
  const [newCat, setNewCat] = useState('');
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('tajer_soft_categories_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    const defaultCats = Array.from(new Set(products.map((p) => p.category).filter(Boolean)));
    return defaultCats.length > 0 ? defaultCats : ['مواد غذائية', 'مشروبات', 'منظفات', 'إلكترونيات', 'أخرى'];
  });

  const handleAdd = () => {
    const trimmed = newCat.trim();
    if (!trimmed) return;
    if (customCategories.includes(trimmed)) {
      onNotify('هذا التصنيف موجود مسبقاً');
      return;
    }
    const updated = [...customCategories, trimmed];
    setCustomCategories(updated);
    try {
      localStorage.setItem('tajer_soft_categories_v1', JSON.stringify(updated));
    } catch {}
    setNewCat('');
    onNotify(`تمت إضافة التصنيف: ${trimmed} بنجاح`);
  };

  const handleDelete = (cat: string) => {
    const updated = customCategories.filter((c) => c !== cat);
    setCustomCategories(updated);
    try {
      localStorage.setItem('tajer_soft_categories_v1', JSON.stringify(updated));
    } catch {}
    onNotify(`تم حذف التصنيف: ${cat}`);
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      {/* إضافة تصنيف جديد */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          إضافة تصنيف أصناف جديد
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newCat}
            onChange={(e) => setNewCat(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="مثال: عصائر طبيعية، حلويات، عطورات..."
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#00796B]"
          />
          <button
            type="button"
            onClick={handleAdd}
            className="px-4 py-2.5 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة</span>
          </button>
        </div>
      </div>

      {/* قائمة التصنيفات الحالية */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-slate-500">
          <span>التصنيفات المعتمدة ({customCategories.length})</span>
          <span>عدد الأصناف المرتبطة</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {customCategories.map((cat) => {
            const count = products.filter((p) => p.category === cat).length;
            return (
              <div key={cat} className="py-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center font-bold text-xs">
                    <FolderTree className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100">{cat}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    {count} صنف
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(cat)}
                    className="p-1 rounded-lg text-slate-400 hover:text-rose-500 cursor-pointer transition-colors"
                    title="حذف التصنيف"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// 5. مجموعة الصنف (Item Groups)
export const ItemGroupsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings } = useApp();

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        {[
          {
            key: 'enableSubCategories',
            title: 'تفعيل المجموعات والتصنيفات الفرعية',
            desc: 'تقسيم الصنف إلى مجموعة رئيسية وتصنيف فرعي دقيق',
            val: Boolean(storeSettings.enableSubCategories),
          },
          {
            key: 'enableCustomerPriceTiers',
            title: 'تفعيل مستويات تسعير المجموعات (تجزئة / جملة / خاص)',
            desc: 'دعم أسعار متعددة لكل مجموعة أصناف حسب شريحة العميل',
            val: Boolean(storeSettings.enableCustomerPriceTiers),
          },
          {
            key: 'enableExpiryTracking',
            title: 'تتبع تواريخ الإنتاج والصلاحية لمجموعات الأغذية والأدوية',
            desc: 'تنبيهات فورية قبل انتهاء صلاحية دفعات الأصناف المخزنة',
            val: Boolean(storeSettings.enableExpiryTracking),
          },
          {
            key: 'enableSerialNumbers',
            title: 'تتبع الأرقام التسلسلية والسيريال للأجهزة والقطع',
            desc: 'إلزام تسجيل السيريال عند الشراء والبيع للضمان',
            val: Boolean(storeSettings.enableSerialNumbers),
          },
          {
            key: 'hideInactiveProducts',
            title: 'إخفاء مجموعات الأصناف الموقوفة عن البيع في الكاشير',
            desc: 'تسهيل شاشة المبيعات ومنع بيع الأصناف المتوقفة بالخطأ',
            val: Boolean(storeSettings.hideInactiveProducts),
          },
        ].map((opt) => (
          <div key={opt.key} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
            <div>
              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{opt.title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={opt.val}
              onChange={(e) => {
                updateStoreSettings({ [opt.key]: e.target.checked });
                onNotify('تم تحديث خيارات مجموعة الصنف');
              }}
              className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

// 6. وحدات القياس (Units of Measurement)
export const UnitsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings } = useApp();
  const [newUnit, setNewUnit] = useState('');
  const [factor, setFactor] = useState(1);

  const defaultUnits: Array<{ name: string; factor: number }> = [
    { name: 'حبة (قطعة)', factor: 1 },
    { name: 'نصف كرتون', factor: 12 },
    { name: 'كرتون', factor: 24 },
    { name: 'درزن', factor: 12 },
    { name: 'باكت', factor: 10 },
    { name: 'شدة (حزمة)', factor: 6 },
    { name: 'كيلو جرام', factor: 1 },
    { name: 'لتر', factor: 1 },
  ];

  const unitsList = storeSettings.customUnitsList && storeSettings.customUnitsList.length > 0
    ? storeSettings.customUnitsList
    : defaultUnits;

  const handleAdd = () => {
    const trimmed = newUnit.trim();
    if (!trimmed) return;
    const exists = unitsList.some((u) => u.name === trimmed);
    if (exists) {
      onNotify(`الوحدة "${trimmed}" موجودة بالفعل`);
      return;
    }
    const updated = [...unitsList, { name: trimmed, factor: Math.max(1, Number(factor) || 1) }];
    updateStoreSettings({ customUnitsList: updated });
    setNewUnit('');
    setFactor(1);
    onNotify(`تمت إضافة وحدة القياس: ${trimmed} (معامل ×${factor})`);
  };

  const handleDelete = (unitName: string) => {
    if (unitName === 'حبة (قطعة)' || unitName === 'حبة') {
      onNotify('لا يمكن حذف الوحدة الأساسية (حبة)');
      return;
    }
    const updated = unitsList.filter((u) => u.name !== unitName);
    updateStoreSettings({ customUnitsList: updated });
    onNotify(`تم حذف الوحدة: ${unitName}`);
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">تفعيل تعدد وحدات القياس بالصنف</h4>
          <p className="text-xs text-slate-400 mt-0.5">إمكانية البيع والشراء بالحبة، نصف كرتون، كرتون، درزن مع الخصم التلقائي</p>
        </div>
        <input
          type="checkbox"
          checked={storeSettings.enableMultiUnits !== false}
          onChange={(e) => {
            updateStoreSettings({ enableMultiUnits: e.target.checked });
            onNotify('تم تحديث إعداد وحدات القياس');
          }}
          className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
        />
      </div>

      {/* إضافة وحدة قياس */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          إضافة وحدة قياس جديدة
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={newUnit}
            onChange={(e) => setNewUnit(e.target.value)}
            placeholder="اسم الوحدة (مثال: شدة، ربطة، رول)"
            className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={1}
              value={factor}
              onChange={(e) => setFactor(Math.max(1, Number(e.target.value) || 1))}
              placeholder="المعامل"
              className="w-20 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-center text-slate-900 dark:text-white"
              title="معامل التحويل مقابل الوحدة الأساسية (حبة)"
            />
            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 py-2.5 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs cursor-pointer shadow-xs transition-colors"
            >
              + إضافة
            </button>
          </div>
        </div>
      </div>

      {/* قائمة الوحدات المعتمدة */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-slate-500">الوحدات المعتمدة وقيم التحويل (Onyx Logic)</h4>
          <span className="text-[11px] text-[#00796B] font-medium">{unitsList.length} وحدات مسجلة</span>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {unitsList.map((u, i) => (
            <div key={i} className="py-2.5 flex items-center justify-between text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
                <span className="font-bold text-slate-800 dark:text-slate-200">{u.name}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-xs">
                  معامل: ×{u.factor}
                </span>
                {u.name !== 'حبة (قطعة)' && u.name !== 'حبة' && (
                  <button
                    type="button"
                    onClick={() => handleDelete(u.name)}
                    className="text-red-500 hover:text-red-600 text-xs p-1 hover:bg-red-50 dark:hover:bg-red-950/30 rounded cursor-pointer transition-colors"
                    title="حذف الوحدة"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// 7. خيارات حفظ البيانات (Data Backup & Save Options)
export const BackupOptionsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const {
    quickBackupToPhone,
    importDatabaseJson,
    firebaseUser,
    storeSettings,
    updateStoreSettings,
    activeAccountId,
    activeAccountProfile,
    openModal,
  } = useApp();
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    const res = await quickBackupToPhone();
    setIsExporting(false);
    onNotify(res.message);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const success = importDatabaseJson(text);
      if (success) {
        onNotify('تمت استعادة البيانات بنجاح من الملف المحدد ✓');
      } else {
        onNotify('تعذر استيراد الملف، تأكد من صحة تنسيق النسخة الاحتياطية.');
      }
    } catch {
      onNotify('الملف المحدد غير صالح');
    }
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      {/* مؤشر الحساب المستهدف بالنسخ والاستعادة */}
      <div className="p-3.5 rounded-2xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 flex items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <Users className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <div className="min-w-0">
            <span className="font-bold text-slate-800 dark:text-slate-100">
              الحساب المستهدف حالياً: {activeAccountProfile.name}
            </span>
            <span className="block text-[11px] text-slate-500 font-mono">
              معرف التخزين: tajer_db_{activeAccountId}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => openModal('accountSwitcher')}
          className="px-2.5 py-1 rounded-xl bg-white dark:bg-slate-800 border border-teal-300 dark:border-teal-700 text-teal-800 dark:text-teal-200 font-bold text-[11px] hover:bg-teal-50 cursor-pointer shrink-0"
        >
          تبديل الحساب
        </button>
      </div>

      {/* تصدير نسخة احتياطية فورية */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
            <Download className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">تصدير نسخة احتياطية فورية (JSON)</h4>
            <p className="text-xs text-slate-400 mt-0.5">حفظ ملف كامل بجميع الفواتير والمخزون والحسابات على جهازك</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={isExporting}
          className="w-full py-3 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
        >
          <Download className="w-4 h-4" />
          <span>{isExporting ? 'جارٍ التصدير...' : 'تحميل النسخة الاحتياطية الآن'}</span>
        </button>
      </div>

      {/* استعادة البيانات */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">استعادة البيانات من ملف JSON</h4>
            <p className="text-xs text-slate-400 mt-0.5">استيراد ملف نسخة احتياطية سابقة واسترجاع البيانات</p>
          </div>
        </div>
        <label className="w-full py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 text-slate-700 dark:text-slate-200 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs">
          <Upload className="w-4 h-4" />
          <span>اختيار ملف النسخة الاحتياطية (.json)</span>
          <input type="file" accept=".json" onChange={handleImport} className="hidden" />
        </label>
      </div>

      {/* النسخ اليومي التلقائي */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">النسخ الاحتياطي التلقائي اليومي</h4>
          <p className="text-xs text-slate-400 mt-0.5">حفظ لقطة أمان يومية لضمان عدم ضياع أي عملية</p>
        </div>
        <input
          type="checkbox"
          checked={storeSettings.autoBackupDaily !== false}
          onChange={(e) => {
            updateStoreSettings({ autoBackupDaily: e.target.checked });
            onNotify('تم تحديث خيار النسخ اليومي');
          }}
          className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
        />
      </div>
    </div>
  );
};

// 8. الطابعة الحرارية (Thermal Printer)
export const ThermalPrinterPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings, openModal } = useApp();

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-4">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">إعدادات طابعات الفواتير الحرارية (POS)</h4>
        
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              updateStoreSettings({ defaultPrintSize: '80mm' });
              onNotify('تم ضبط الطابعة الحرارية على مقاس 80 مم القياسي');
            }}
            className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
              (storeSettings.defaultPrintSize || '80mm') === '80mm'
                ? 'border-[#00796B] bg-[#00796B]/10 text-[#00796B] font-bold'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600'
            }`}
          >
            <Receipt className="w-6 h-6 mx-auto mb-1.5" />
            <div className="text-sm font-bold">طابعة حرارية 80 مم</div>
            <div className="text-[10px] text-slate-400">طابعات الكاشير القياسية</div>
          </button>

          <button
            type="button"
            onClick={() => {
              updateStoreSettings({ defaultPrintSize: '58mm' });
              onNotify('تم ضبط الطابعة الحرارية على مقاس 58 مم');
            }}
            className={`p-3.5 rounded-2xl border text-center transition-all cursor-pointer ${
              storeSettings.defaultPrintSize === '58mm'
                ? 'border-[#00796B] bg-[#00796B]/10 text-[#00796B] font-bold'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600'
            }`}
          >
            <Printer className="w-6 h-6 mx-auto mb-1.5" />
            <div className="text-sm font-bold">طابعة حرارية 58 مم</div>
            <div className="text-[10px] text-slate-400">طابعات البلوتوث المحمولة</div>
          </button>
        </div>

        <button
          type="button"
          onClick={() => openModal('bluetoothPrinter')}
          className="w-full py-3.5 rounded-2xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
        >
          <Receipt className="w-4 h-4" />
          <span>توصيل واقتران طابعة حرارية عبر Bluetooth أو الشبكة</span>
        </button>
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h4 className="text-xs font-bold text-slate-500">خيارات تغذية وقص الورق الحراري</h4>
        <div className="flex items-center justify-between text-xs sm:text-sm">
          <span>هوامش ترويسة وتذييل الورق الحراري (مم)</span>
          <input
            type="number"
            min={0}
            max={20}
            value={storeSettings.printMarginMm || 2}
            onChange={(e) => updateStoreSettings({ printMarginMm: Number(e.target.value) || 0 })}
            className="w-16 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-center font-mono"
          />
        </div>
      </div>
    </div>
  );
};

// 9. الضريبة (Tax & VAT)
export const TaxPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings } = useApp();
  const [vatRate, setVatRate] = useState(storeSettings.vatRatePercent ?? 15);
  const [vatNumber, setVatNumber] = useState(storeSettings.vatNumber || '');

  const handleSave = () => {
    updateStoreSettings({
      vatRatePercent: Number(vatRate),
      vatNumber,
    });
    onNotify('تم حفظ إعدادات الضريبة بنجاح ✓');
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-white">تفعيل ضريبة القيمة المضافة (VAT)</h4>
          <p className="text-xs text-slate-400 mt-0.5">حساب الضريبة وإظهارها تلقائياً على فواتير المبيعات والمشتريات</p>
        </div>
        <input
          type="checkbox"
          checked={Boolean(storeSettings.enableVatTax)}
          onChange={(e) => {
            updateStoreSettings({ enableVatTax: e.target.checked });
            onNotify(e.target.checked ? 'تم تفعيل ضريبة القيمة المضافة' : 'تم تعطيل الضريبة');
          }}
          className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
        />
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            نسبة الضريبة الافتراضية (%)
          </label>
          <div className="flex items-center gap-2">
            {[15, 5, 0].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => setVatRate(rate)}
                className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                  vatRate === rate
                    ? 'border-[#00796B] bg-[#00796B]/10 text-[#00796B]'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600'
                }`}
              >
                {rate}%
              </button>
            ))}
            <input
              type="number"
              value={vatRate}
              onChange={(e) => setVatRate(Number(e.target.value) || 0)}
              className="w-20 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-center font-mono font-bold text-xs"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
            الرقم الضريبي الرسمي للمنشأة
          </label>
          <input
            type="text"
            value={vatNumber}
            onChange={(e) => setVatNumber(e.target.value)}
            placeholder="مثال: 300000000000003"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white"
          />
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="w-full py-3 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs cursor-pointer shadow-xs"
        >
          حفظ إعدادات الضريبة
        </button>
      </div>
    </div>
  );
};

// 10. طابعة باركود الأصناف (Barcode Label Printer)
export const BarcodePrinterPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings, openModal, products } = useApp();
  const [prefix, setPrefix] = useState(storeSettings.barcodePrefix || '628');

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
          بادئة الباركود الدولية للأصناف الجديدة
        </label>
        <div className="flex items-center gap-2">
          <input
            type="text"
            maxLength={4}
            value={prefix}
            onChange={(e) => setPrefix(e.target.value.replace(/\D/g, ''))}
            className="w-24 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-mono font-bold text-sm"
          />
          <button
            type="button"
            onClick={() => {
              updateStoreSettings({ barcodePrefix: prefix });
              onNotify('تم حفظ بادئة الباركود');
            }}
            className="px-4 py-2.5 rounded-xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs cursor-pointer"
          >
            حفظ
          </button>
        </div>
      </div>

      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">مقاسات ملصقات الباركود القياسية</h4>
        <div className="grid grid-cols-3 gap-2">
          {['50x30 مم', '40x25 مم', '38x28 مم'].map((size, idx) => (
            <div
              key={idx}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center"
            >
              <Barcode className="w-5 h-5 mx-auto text-slate-500 mb-1" />
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200">{size}</div>
            </div>
          ))}
        </div>

        {products.length > 0 && (
          <button
            type="button"
            onClick={() => openModal('barcodeLabel', products[0])}
            className="w-full mt-2 py-3.5 rounded-2xl bg-[#00796B] hover:bg-[#00695c] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-md"
          >
            <Barcode className="w-4 h-4" />
            <span>فتح مصمم وطابعة ملصقات الباركود للأصناف</span>
          </button>
        )}
      </div>
    </div>
  );
};

// 11. خيارات الإشعارات (Notification Options)
export const NotificationsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const { storeSettings, updateStoreSettings } = useApp();

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        {[
          {
            key: 'enableLowStockAlerts',
            title: 'تنبيهات نواقص المخزون وحد الطلب',
            desc: 'إشعار فوري عند انخفاض كمية الصنف عن الحد الأدنى المحدد',
            val: storeSettings.enableLowStockAlerts !== false,
          },
          {
            key: 'enableBarcodeSound',
            title: 'صوت قارئ الباركود عند المسح',
            desc: 'إصدار صوت تأكيد (Beep) عند قراءة باركود الصنف بنجاح',
            val: storeSettings.enableBarcodeSound !== false,
          },
          {
            key: 'enableOverdueDebtAlerts',
            title: 'تنبيهات الديون المتأخرة للعملاء',
            desc: 'إشعار بالعملاء المتجاوزين لفترة السداد أو سقف الائتمان',
            val: Boolean(storeSettings.enableOverdueDebtAlerts),
          },
          {
            key: 'enableToastPopups',
            title: 'الإشعارات المنبثقة السريعة (Toasts)',
            desc: 'ظهور رسائل التأكيد الخضراء أسفل الشاشة عند إتمام كل عملية',
            val: storeSettings.enableToastPopups !== false,
          },
        ].map((opt) => (
          <div key={opt.key} className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0">
            <div>
              <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">{opt.title}</div>
              <div className="text-[11px] text-slate-400 mt-0.5">{opt.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={opt.val}
              onChange={(e) => {
                updateStoreSettings({ [opt.key]: e.target.checked });
                onNotify('تم تحديث إعدادات الإشعارات');
              }}
              className="w-5 h-5 accent-[#00796B] rounded cursor-pointer"
            />
          </div>
        ))}
      </div>
    </div>
  );
};

// 12. خيارات أخرى (Other Options & General Settings)
export const OtherOptionsPanel: React.FC<SubPanelProps> = ({ onNotify }) => {
  const {
    isDark,
    toggleTheme,
    storeSettings,
    updateStoreSettings,
    setIsAiAssistantOpen,
    setActiveTab,
  } = useApp();

  return (
    <div className="space-y-4 max-w-2xl mx-auto text-right">
      {/* الوضع الليلي/النهاري */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 flex items-center justify-center">
            {isDark ? <Sun className="w-5 h-5 text-amber-500" /> : <Moon className="w-5 h-5 text-[#00796B]" />}
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white">
              مظهر التطبيق ({isDark ? 'الوضع الليلي مفعّل' : 'الوضع النهاري مفعّل'})
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">تبديل فوري بين المظهر الفاتح والداكن لراحة العين</p>
          </div>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 cursor-pointer"
        >
          {isDark ? 'تبديل للنهاري' : 'تبديل لليلي'}
        </button>
      </div>

      {/* بطاقة مميزة: الذكاء الاصطناعي ومساعد للتطبيق */}
      <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white shadow-md space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-yellow-300 animate-pulse" />
            </div>
            <div>
              <h4 className="text-sm font-black">الذكاء الاصطناعي ومساعد للتطبيق</h4>
              <p className="text-[11px] text-purple-100">صناعة الصور والفيديوهات، وتحليل الفواتير والمحادثة</p>
            </div>
          </div>
          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold">نشط ✨</span>
        </div>
        <button
          type="button"
          onClick={() => setIsAiAssistantOpen(true)}
          className="w-full py-2.5 rounded-xl bg-white text-purple-900 font-bold text-xs shadow-xs hover:bg-purple-50 transition-colors cursor-pointer"
        >
          فتح مساعد تاجر سوفت الذكي الآن
        </button>
      </div>

      {/* العملة الافتراضية */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
        <h4 className="text-sm font-bold text-slate-900 dark:text-white">العملة الافتراضية للأسعار والفواتير</h4>
        <div className="grid grid-cols-3 gap-2">
          {[
            { code: 'YER', label: 'ريال يمني (YER)' },
            { code: 'SAR', label: 'ريال سعودي (SAR)' },
            { code: 'USD', label: 'دولار أمريكي (USD)' },
          ].map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => {
                updateStoreSettings({ defaultCurrency: c.code as any });
                onNotify(`تم تعيين العملة الافتراضية: ${c.label}`);
              }}
              className={`p-2.5 rounded-xl border text-center text-xs font-bold transition-all cursor-pointer ${
                (storeSettings.defaultCurrency || 'YER') === c.code
                  ? 'border-[#00796B] bg-[#00796B]/10 text-[#00796B]'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* تعليمات النظام والدعم الفني */}
      <div className="p-4 sm:p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800">
        <div className="py-3 flex items-center justify-between first:pt-0">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-[#00796B]" />
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              دليل الاستخدام والتعليمات
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('settings_guide' as any)}
            className="px-3 py-1 rounded-lg text-xs font-bold text-[#00796B] hover:bg-[#00796B]/10"
          >
            فتح الدليل
          </button>
        </div>

        <div className="py-3 flex items-center justify-between last:pb-0">
          <div className="flex items-center gap-2.5">
            <Headphones className="w-4 h-4 text-[#00796B]" />
            <span className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-200">
              الدعم الفني المباشر
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('settings_support' as any)}
            className="px-3 py-1 rounded-lg text-xs font-bold text-[#00796B] hover:bg-[#00796B]/10"
          >
            تواصل معنا
          </button>
        </div>
      </div>
    </div>
  );
};
