import React, { useState, useRef, useEffect } from 'react';
import {
  User,
  Building,
  Phone,
  Edit3,
  FileCheck,
  Upload,
  Trash2,
  X,
  Check,
  DollarSign,
  Eraser,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { compressImageFile } from '../../utils/mediaPermissions';

interface PersonalDataOnyxPanelProps {
  onNotify: (msg: string) => void;
  onBack: () => void;
}

type EditFieldType =
  | 'storeName'
  | 'address'
  | 'phone'
  | 'logo'
  | 'signature'
  | 'englishName'
  | 'englishAddress'
  | 'vatNumber'
  | 'verificationTemplate'
  | null;

const DEFAULT_VERIFICATION_TEMPLATE = `نموذج مصادقة على صحة الرصيد والحساب:
نرجو منكم التكرم بمطابقة رصيد حسابكم المسجل لدينا، وإفادتنا بصحته أو بأي فروقات تظهر لديكم، وذلك لإجراء المطابقة الدورية للحسابات والمصادقة على صحة الأرصدة.
شاكرين لكم حسن تعاونكم الدائم معنا.`;

export const PersonalDataOnyxPanel: React.FC<PersonalDataOnyxPanelProps> = ({
  onNotify,
}) => {
  const { storeSettings, updateStoreSettings } = useApp();

  const [activeModal, setActiveModal] = useState<EditFieldType>(null);
  const [tempValue, setTempValue] = useState<string>('');

  // Canvas ref for signature drawing
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  const openFieldModal = (field: EditFieldType) => {
    setActiveModal(field);
    switch (field) {
      case 'storeName':
        setTempValue(storeSettings.storeName || '');
        break;
      case 'address':
        setTempValue(storeSettings.address || '');
        break;
      case 'phone':
        setTempValue(storeSettings.phone || '');
        break;
      case 'englishName':
        setTempValue(storeSettings.englishName || '');
        break;
      case 'englishAddress':
        setTempValue(storeSettings.englishAddress || '');
        break;
      case 'vatNumber':
        setTempValue(storeSettings.vatNumber || '');
        break;
      case 'verificationTemplate':
        setTempValue(
          storeSettings.accountVerificationTemplate || DEFAULT_VERIFICATION_TEMPLATE
        );
        break;
      default:
        setTempValue('');
        break;
    }
  };

  const handleSaveField = () => {
    if (!activeModal) return;

    switch (activeModal) {
      case 'storeName':
        updateStoreSettings({ storeName: tempValue.trim() || 'تاجر سوفت' });
        onNotify('تم حفظ اسم المنشأة بنجاح ✓');
        break;
      case 'address':
        updateStoreSettings({ address: tempValue.trim() });
        onNotify('تم حفظ العنوان بنجاح ✓');
        break;
      case 'phone':
        updateStoreSettings({ phone: tempValue.trim() });
        onNotify('تم حفظ رقم الهاتف بنجاح ✓');
        break;
      case 'englishName':
        updateStoreSettings({ englishName: tempValue.trim() });
        onNotify('تم حفظ الاسم بالإنجليزية (Name) بنجاح ✓');
        break;
      case 'englishAddress':
        updateStoreSettings({ englishAddress: tempValue.trim() });
        onNotify('تم حفظ العنوان بالإنجليزية (Address) بنجاح ✓');
        break;
      case 'vatNumber':
        updateStoreSettings({ vatNumber: tempValue.trim() });
        onNotify('تم حفظ الرقم الضريبي بنجاح ✓');
        break;
      case 'verificationTemplate':
        updateStoreSettings({ accountVerificationTemplate: tempValue.trim() });
        onNotify('تم حفظ نموذج المصادقة على الحساب بنجاح ✓');
        break;
    }
    setActiveModal(null);
  };

  // Logo uploader
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await compressImageFile(file, { maxSide: 400, quality: 0.85 });
      if (res.ok && res.dataUrl) {
        updateStoreSettings({ logoUrl: res.dataUrl });
        onNotify('تم تحديث شعار المنشأة بنجاح ✓');
        setActiveModal(null);
      } else {
        onNotify(res.errorMessage || 'تعذر معالجة الصورة');
      }
    } catch {
      onNotify('تعذر قراءة ملف الصورة');
    }
  };

  // Signature canvas setup
  useEffect(() => {
    if (activeModal === 'signature' && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
      }
      setHasDrawn(false);
    }
  }, [activeModal]);

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = 'touches' in e ? e.touches[0].clientX - rect.left : e.clientX - rect.left;
    const y = 'touches' in e ? e.touches[0].clientY - rect.top : e.clientY - rect.top;
    ctx.lineTo(x, y);
    ctx.stroke();
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const saveSignatureFromCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) {
      onNotify('يرجى رسم التوقيع أولاً');
      return;
    }
    const dataUrl = canvas.toDataURL('image/png');
    updateStoreSettings({ signatureUrl: dataUrl });
    onNotify('تم حفظ التوقيع بنجاح ✓');
    setActiveModal(null);
  };

  return (
    <div className="w-full max-w-md mx-auto text-right select-text animate-in fade-in duration-150" dir="rtl">
      {/* 1. الأيقونة الدائرية الكبيرة العلوية (شعار الدولار/العملة) كما في الصورة */}
      <div className="flex justify-center py-5">
        <div className="w-20 h-20 rounded-full bg-white dark:bg-slate-800 shadow-md flex items-center justify-center p-2 border border-slate-100 dark:border-slate-700">
          <div className="w-full h-full rounded-full bg-[#16809c] flex items-center justify-center text-white shadow-inner">
            <DollarSign className="w-8 h-8 stroke-[2.5]" />
          </div>
        </div>
      </div>

      {/* 2. القائمة المنظمة حرفياً بنفس الترتيب والأيقونات الدائرية الزرقاء */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {/* 1. الإسم */}
        <button
          type="button"
          onClick={() => openFieldModal('storeName')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                الإسم
              </span>
              {storeSettings.storeName && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                  {storeSettings.storeName}
                </p>
              )}
            </div>
          </div>
        </button>

        {/* 2. العنوان */}
        <button
          type="button"
          onClick={() => openFieldModal('address')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <Building className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                العنوان
              </span>
              {storeSettings.address && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                  {storeSettings.address}
                </p>
              )}
            </div>
          </div>
        </button>

        {/* 3. رقم التلفون */}
        <button
          type="button"
          onClick={() => openFieldModal('phone')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <Phone className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                رقم التلفون
              </span>
              {storeSettings.phone && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5" dir="ltr">
                  {storeSettings.phone}
                </p>
              )}
            </div>
          </div>
        </button>

        {/* 4. تغيير الشعار */}
        <button
          type="button"
          onClick={() => setActiveModal('logo')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform font-black text-[11px] tracking-wider">
              LOGO
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                تغيير الشعار
              </span>
              {storeSettings.logoUrl && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 truncate mt-0.5">
                  تم تعيين الشعار ✓
                </p>
              )}
            </div>
          </div>
          {storeSettings.logoUrl && (
            <img
              src={storeSettings.logoUrl}
              alt="Logo"
              className="w-9 h-9 rounded-lg object-contain border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          )}
        </button>

        {/* 5. تغيير التوقيع */}
        <button
          type="button"
          onClick={() => setActiveModal('signature')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <Edit3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                تغيير التوقيع
              </span>
              {storeSettings.signatureUrl && (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 truncate mt-0.5">
                  تم تعيين التوقيع المعتمد ✓
                </p>
              )}
            </div>
          </div>
          {storeSettings.signatureUrl && (
            <img
              src={storeSettings.signatureUrl}
              alt="Signature"
              className="h-7 max-w-[80px] object-contain border border-slate-200 dark:border-slate-700 rounded-md bg-white"
            />
          )}
        </button>

        {/* 6. Name */}
        <button
          type="button"
          onClick={() => openFieldModal('englishName')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <User className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100 font-sans">
                Name
              </span>
              {storeSettings.englishName && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5 font-sans">
                  {storeSettings.englishName}
                </p>
              )}
            </div>
          </div>
        </button>

        {/* 7. Address */}
        <button
          type="button"
          onClick={() => openFieldModal('englishAddress')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <Building className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100 font-sans">
                Address
              </span>
              {storeSettings.englishAddress && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5 font-sans">
                  {storeSettings.englishAddress}
                </p>
              )}
            </div>
          </div>
        </button>

        {/* 8. الرقم الضريبي */}
        <button
          type="button"
          onClick={() => openFieldModal('vatNumber')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0 pr-1">
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                الرقم الضريبي
              </span>
              {storeSettings.vatNumber && (
                <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5 font-mono">
                  {storeSettings.vatNumber}
                </p>
              )}
            </div>
          </div>
        </button>

        {/* 9. نموذج المصادقة على الحساب */}
        <button
          type="button"
          onClick={() => openFieldModal('verificationTemplate')}
          className="w-full px-4 py-3.5 flex items-center justify-between text-right hover:bg-slate-50 dark:hover:bg-slate-800/60 active:bg-slate-100 transition-colors cursor-pointer group"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-[#0288d1] text-white flex items-center justify-center shrink-0 shadow-2xs group-hover:scale-105 transition-transform">
              <Edit3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="text-[15px] font-bold text-slate-800 dark:text-slate-100">
                نموذج المصادقة على الحساب
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate mt-0.5">
                تعديل صيغة خطاب المصادقة المحاسبي
              </p>
            </div>
          </div>
        </button>
      </div>

      {/* مودال تعديل النصوص البسيطة */}
      {activeModal &&
        activeModal !== 'logo' &&
        activeModal !== 'signature' && (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
          >
            <div
              className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                  {activeModal === 'storeName' && 'تعديل الإسم'}
                  {activeModal === 'address' && 'تعديل العنوان'}
                  {activeModal === 'phone' && 'تعديل رقم التلفون'}
                  {activeModal === 'englishName' && 'Edit Name'}
                  {activeModal === 'englishAddress' && 'Edit Address'}
                  {activeModal === 'vatNumber' && 'تعديل الرقم الضريبي'}
                  {activeModal === 'verificationTemplate' && 'نموذج المصادقة على الحساب'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {activeModal === 'verificationTemplate' ? (
                <textarea
                  rows={6}
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  placeholder="أدخل صيغة نموذج المصادقة..."
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm text-slate-900 dark:text-white leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#16809c]"
                />
              ) : (
                <input
                  type={activeModal === 'phone' ? 'tel' : 'text'}
                  autoFocus
                  dir={activeModal === 'englishName' || activeModal === 'englishAddress' ? 'ltr' : 'rtl'}
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  placeholder="اكتب القيمة الجديدة..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-[#16809c]"
                />
              )}

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleSaveField}
                  className="flex-1 py-2.5 rounded-xl bg-[#16809c] hover:bg-[#13768f] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  حفظ
                </button>
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </div>
        )}

      {/* مودال تغيير الشعار */}
      {activeModal === 'logo' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                تغيير شعار المنشأة
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-2">
              <div className="w-28 h-28 mx-auto rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 flex items-center justify-center overflow-hidden">
                {storeSettings.logoUrl ? (
                  <img
                    src={storeSettings.logoUrl}
                    alt="Logo preview"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <div className="text-center p-2 text-slate-400">
                    <Upload className="w-8 h-8 mx-auto mb-1 opacity-60" />
                    <span className="text-[11px]">لا يوجد شعار حالياً</span>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2">
              <label className="flex-1 py-2.5 rounded-xl bg-[#16809c] hover:bg-[#13768f] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5">
                <Upload className="w-4 h-4" />
                <span>اختيار صورة للشعار</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>

              {storeSettings.logoUrl && (
                <button
                  type="button"
                  onClick={() => {
                    updateStoreSettings({ logoUrl: '' });
                    onNotify('تم حذف الشعار');
                    setActiveModal(null);
                  }}
                  className="p-2.5 rounded-xl border border-rose-200 dark:border-rose-900 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                  title="حذف الشعار"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* مودال تغيير التوقيع (رسم أو رفع) */}
      {activeModal === 'signature' && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in"
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl p-5 shadow-2xl border border-slate-200 dark:border-slate-800 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                تغيير التوقيع المعتمد
              </h3>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              ارسم التوقيع بإصبعك داخل المربع أو ارفع صورة لتوقيعك المعتمد:
            </p>

            <div className="border-2 border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden bg-white touch-none">
              <canvas
                ref={canvasRef}
                width={320}
                height={140}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="w-full h-[140px] cursor-crosshair block"
              />
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>مسح</span>
              </button>

              <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>رفع صورة</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={async (e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const res = await compressImageFile(f, { maxSide: 400, quality: 0.85 });
                    if (res.ok && res.dataUrl) {
                      updateStoreSettings({ signatureUrl: res.dataUrl });
                      onNotify('تم رفع وحفظ صورة التوقيع ✓');
                      setActiveModal(null);
                    }
                  }}
                  className="hidden"
                />
              </label>

              <button
                type="button"
                onClick={saveSignatureFromCanvas}
                className="flex-1 py-2 rounded-xl bg-[#16809c] hover:bg-[#13768f] text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                حفظ التوقيع
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
