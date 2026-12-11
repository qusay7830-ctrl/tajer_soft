import React, { useState } from 'react';
import {
  Briefcase,
  Plus,
  CheckCircle2,
  Repeat,
  Pencil,
  Trash2,
  ShieldCheck,
  ArchiveRestore,
  X,
  Building2,
  ImagePlus,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CompanyProfile } from '../../types';
import { SettingsSectionId } from './SettingsToolPrimitives';
import { compressImageFile, formatBytesArabic } from '../../utils/mediaPermissions';

interface CompanyProfilesPanelProps {
  onNotify: (msg: string) => void;
  onSwitchSection?: (sec: SettingsSectionId) => void;
}

export const CompanyProfilesPanel: React.FC<CompanyProfilesPanelProps> = ({
  onNotify,
  onSwitchSection,
}) => {
  const {
    companies,
    activeCompanyId,
    activeCompany,
    createCompanyProfile,
    updateCompanyProfile,
    switchCompanyProfile,
    deleteCompanyProfile,
    products,
    invoices,
    accounts,
    firebaseUser,
    quickBackupToPhone,
  } = useApp();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState('');
  const [activityType, setActivityType] = useState('تجارة عامة وتوريدات');
  const [defaultCurrency, setDefaultCurrency] = useState<'YER' | 'SAR' | 'USD'>('YER');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [commercialRegister, setCommercialRegister] = useState('');
  const [createLogoUrl, setCreateLogoUrl] = useState('');
  const [createLogoNote, setCreateLogoNote] = useState<string | null>(null);
  const [createLogoError, setCreateLogoError] = useState<string | null>(null);
  const [isCompressingCreateLogo, setIsCompressingCreateLogo] = useState(false);
  const [switchImmediately, setSwitchImmediately] = useState(true);
  const [isBusy, setIsBusy] = useState(false);

  const [editingCompany, setEditingCompany] = useState<CompanyProfile | null>(null);
  const [editLogoNote, setEditLogoNote] = useState<string | null>(null);
  const [editLogoError, setEditLogoError] = useState<string | null>(null);
  const [isCompressingEditLogo, setIsCompressingEditLogo] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSelectCompanyLogo = async (
    file: File | undefined,
    mode: 'create' | 'edit'
  ) => {
    if (!file) return;
    if (mode === 'create') {
      setCreateLogoError(null);
      setCreateLogoNote(null);
      setIsCompressingCreateLogo(true);
    } else {
      setEditLogoError(null);
      setEditLogoNote(null);
      setIsCompressingEditLogo(true);
    }

    const res = await compressImageFile(file, {
      maxSide: 280,
      quality: 0.82,
      maxFileSizeMB: 8,
      maxOutputKB: 42,
      preserveAlpha: true,
    });

    if (mode === 'create') {
      setIsCompressingCreateLogo(false);
      if (!res.ok || !res.dataUrl) {
        const msg = res.errorMessage || 'تعذر قراءة أو ضغط شعار الشركة.';
        setCreateLogoError(msg);
        onNotify(msg);
        return;
      }
      setCreateLogoUrl(res.dataUrl);
      if (res.compressedBytes) {
        setCreateLogoNote(
          `تم ضغط الشعار (${formatBytesArabic(res.originalBytes)} ← ${formatBytesArabic(res.compressedBytes)})`
        );
      }
    } else {
      setIsCompressingEditLogo(false);
      if (!res.ok || !res.dataUrl) {
        const msg = res.errorMessage || 'تعذر قراءة أو ضغط شعار الشركة.';
        setEditLogoError(msg);
        onNotify(msg);
        return;
      }
      setEditingCompany((prev) => (prev ? { ...prev, logoUrl: res.dataUrl } : prev));
      if (res.compressedBytes) {
        setEditLogoNote(
          `تم ضغط الشعار (${formatBytesArabic(res.originalBytes)} ← ${formatBytesArabic(res.compressedBytes)})`
        );
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsBusy(true);
    const res = await createCompanyProfile({
      name,
      activityType,
      defaultCurrency,
      phone,
      address,
      vatNumber,
      commercialRegister,
      logoUrl: createLogoUrl,
      switchImmediately,
    });
    setIsBusy(false);
    onNotify(res.message);
    if (res.ok) {
      setName('');
      setPhone('');
      setAddress('');
      setVatNumber('');
      setCommercialRegister('');
      setCreateLogoUrl('');
      setCreateLogoNote(null);
      setCreateLogoError(null);
      setShowCreateForm(false);
    }
  };

  const handleSwitch = async (id: string) => {
    setIsBusy(true);
    const res = await switchCompanyProfile(id);
    setIsBusy(false);
    onNotify(res.message);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany || !editingCompany.name.trim()) {
      onNotify('يرجى إدخال اسم الشركة.');
      return;
    }
    updateCompanyProfile(editingCompany);
    setEditingCompany(null);
    onNotify(`تم تحديث بيانات شركة "${editingCompany.name}" بنجاح.`);
  };

  const handleDelete = (id: string) => {
    const res = deleteCompanyProfile(id);
    setConfirmDeleteId(null);
    onNotify(res.message);
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0" />
            <span>ملفات الشركات والنشاطات المستقلة</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            أدر أكثر من شركة أو نشاط تجاري بقاعدة بيانات معزولة تماماً (محلياً وسحابياً) في الحساب والفواتير والمخزون
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateForm((v) => !v)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl app-accent-bg text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          {showCreateForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showCreateForm ? 'إلغاء' : 'إنشاء ملف شركة جديدة'}</span>
        </button>
      </div>

      {/* Active Company Isolation Banner */}
      <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-11 h-11 rounded-xl app-accent-bg flex items-center justify-center shrink-0 overflow-hidden border border-emerald-300/60 dark:border-emerald-700/60">
            {activeCompany.logoUrl ? (
              <img
                src={activeCompany.logoUrl}
                alt={activeCompany.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover bg-white"
              />
            ) : (
              <Building2 className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0 space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-black text-slate-900 dark:text-white">
                {activeCompany.name}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                الشركة النشطة حالياً
              </span>
              <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                {activeCompany.defaultCurrency}
              </span>
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                بيانات معزولة بالكامل ({products.length} صنف · {invoices.length} فاتورة · {accounts.length} حساب)
              </span>
              <span>·</span>
              <span>{firebaseUser ? 'متزامنة سحابياً per-company' : 'محفوظة محلياً per-company'}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={async () => {
              const res = await quickBackupToPhone();
              onNotify(res.message);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-teal-600 text-slate-800 dark:text-slate-100 font-bold cursor-pointer"
          >
            <ArchiveRestore className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
            <span>نسخة JSON لهذه الشركة</span>
          </button>
          {onSwitchSection && (
            <button
              type="button"
              onClick={() => onSwitchSection('backup_restore')}
              className="px-3 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white font-bold cursor-pointer"
            >
              إدارة النسخ الاحتياطي
            </button>
          )}
        </div>
      </div>

      {/* Create Form */}
      {showCreateForm && (
        <form
          onSubmit={handleCreate}
          className="p-4 rounded-2xl border border-teal-300 dark:border-teal-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-3"
        >
          <div className="font-black text-sm text-slate-900 dark:text-white">
            تأسيس ملف شركة أو نشاط تجاري مستقل جديد
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                اسم الشركة / النشاط *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="مثال: شركة الرواد للتجارة"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                نوع النشاط
              </label>
              <input
                type="text"
                value={activityType}
                onChange={(e) => setActivityType(e.target.value)}
                placeholder="تجارة جملة / مواد غذائية / قطع غيار..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                العملة الأساسية
              </label>
              <select
                value={defaultCurrency}
                onChange={(e) => setDefaultCurrency(e.target.value as 'YER' | 'SAR' | 'USD')}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
              >
                <option value="YER">ريال يمني (YER)</option>
                <option value="SAR">ريال سعودي (SAR)</option>
                <option value="USD">دولار أمريكي (USD)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                رقم الهاتف
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="77xxxxxxx"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                العنوان
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="المدينة - الشارع"
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                الرقم الضريبي / السجل التجاري
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  type="text"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="الضريبي"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
                <input
                  type="text"
                  value={commercialRegister}
                  onChange={(e) => setCommercialRegister(e.target.value)}
                  placeholder="السجل"
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Create Company Logo Upload + Auto Compression */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                شعار الشركة / المنشأة (اختياري)
              </span>
              {createLogoNote && (
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {createLogoNote}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-16 h-16 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                {createLogoUrl ? (
                  <img
                    src={createLogoUrl}
                    alt="معاينة شعار الشركة"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1 bg-white"
                  />
                ) : (
                  <Building2 className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl app-accent-bg font-bold cursor-pointer">
                  {isCompressingCreateLogo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>
                    {isCompressingCreateLogo
                      ? 'جارٍ الضغط...'
                      : createLogoUrl
                      ? 'تغيير الشعار'
                      : 'اختيار شعار من الجهاز'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isCompressingCreateLogo}
                    onChange={(e) => {
                      void handleSelectCompanyLogo(e.target.files?.[0], 'create');
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
                {createLogoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setCreateLogoUrl('');
                      setCreateLogoNote(null);
                      setCreateLogoError(null);
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة الشعار</span>
                  </button>
                )}
              </div>
            </div>
            {createLogoError && (
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{createLogoError}</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <label className="inline-flex items-center gap-2 font-bold text-slate-700 dark:text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={switchImmediately}
                onChange={(e) => setSwitchImmediately(e.target.checked)}
                className="w-4 h-4 accent-teal-600 rounded"
              />
              <span>الانتقال مباشرة إلى بيئة الشركة الجديدة بعد الإنشاء</span>
            </label>

            <button
              type="submit"
              disabled={isBusy}
              className="px-4 py-2 rounded-xl app-accent-bg font-bold cursor-pointer disabled:opacity-60"
            >
              {isBusy ? 'جارٍ التأسيس...' : 'حفظ وتأسيس الشركة'}
            </button>
          </div>
        </form>
      )}

      {/* Edit Modal-style Inline Form */}
      {editingCompany && (
        <form
          onSubmit={handleSaveEdit}
          className="p-4 rounded-2xl border-2 border-teal-500 bg-white dark:bg-slate-900 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="font-black text-sm text-slate-900 dark:text-white">
              تعديل بيانات شركة: {editingCompany.name}
            </span>
            <button
              type="button"
              onClick={() => setEditingCompany(null)}
              className="p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={editingCompany.name}
              onChange={(e) =>
                setEditingCompany({ ...editingCompany, name: e.target.value })
              }
              placeholder="اسم الشركة"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
            />
            <input
              type="text"
              value={editingCompany.activityType || ''}
              onChange={(e) =>
                setEditingCompany({ ...editingCompany, activityType: e.target.value })
              }
              placeholder="النشاط"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <select
              value={editingCompany.defaultCurrency}
              onChange={(e) =>
                setEditingCompany({
                  ...editingCompany,
                  defaultCurrency: e.target.value as 'YER' | 'SAR' | 'USD',
                })
              }
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold"
            >
              <option value="YER">YER — ريال يمني</option>
              <option value="SAR">SAR — ريال سعودي</option>
              <option value="USD">USD — دولار أمريكي</option>
            </select>
            <input
              type="text"
              value={editingCompany.phone || ''}
              onChange={(e) =>
                setEditingCompany({ ...editingCompany, phone: e.target.value })
              }
              placeholder="الهاتف"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
            />
            <input
              type="text"
              value={editingCompany.address || ''}
              onChange={(e) =>
                setEditingCompany({ ...editingCompany, address: e.target.value })
              }
              placeholder="العنوان"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
            />
            <input
              type="text"
              value={editingCompany.vatNumber || ''}
              onChange={(e) =>
                setEditingCompany({ ...editingCompany, vatNumber: e.target.value })
              }
              placeholder="الرقم الضريبي"
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono"
            />
          </div>

          {/* Edit Company Logo Section */}
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-700 dark:text-slate-200">
                شعار الشركة في التقارير والفواتير
              </span>
              {editLogoNote && (
                <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                  {editLogoNote}
                </span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-14 h-14 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden flex items-center justify-center shrink-0">
                {editingCompany.logoUrl ? (
                  <img
                    src={editingCompany.logoUrl}
                    alt={editingCompany.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1 bg-white"
                  />
                ) : (
                  <Building2 className="w-6 h-6 text-slate-400" />
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <label className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl app-accent-bg font-bold cursor-pointer">
                  {isCompressingEditLogo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ImagePlus className="w-4 h-4" />
                  )}
                  <span>
                    {isCompressingEditLogo
                      ? 'جارٍ الضغط...'
                      : editingCompany.logoUrl
                      ? 'تغيير الشعار'
                      : 'اختيار شعار'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    disabled={isCompressingEditLogo}
                    onChange={(e) => {
                      void handleSelectCompanyLogo(e.target.files?.[0], 'edit');
                      e.target.value = '';
                    }}
                    className="sr-only"
                  />
                </label>
                {editingCompany.logoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCompany({ ...editingCompany, logoUrl: '' });
                      setEditLogoNote(null);
                      setEditLogoError(null);
                    }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800 font-bold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة</span>
                  </button>
                )}
              </div>
            </div>
            {editLogoError && (
              <div className="p-2 rounded-lg bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-[11px] font-bold flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{editLogoError}</span>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingCompany(null)}
              className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 font-bold cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-xl app-accent-bg font-bold cursor-pointer"
            >
              حفظ التعديلات
            </button>
          </div>
        </form>
      )}

      {/* Companies Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {companies.map((comp) => {
          const isActive = comp.id === activeCompanyId;
          const isConfirmDel = confirmDeleteId === comp.id;
          return (
            <div
              key={comp.id}
              className={`p-4 rounded-2xl border transition-colors flex flex-col justify-between gap-3 ${
                isActive
                  ? 'border-teal-600 bg-teal-50/40 dark:bg-teal-950/20'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900'
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-10 h-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 overflow-hidden flex items-center justify-center shrink-0">
                      {comp.logoUrl ? (
                        <img
                          src={comp.logoUrl}
                          alt={comp.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain p-0.5 bg-white"
                        />
                      ) : (
                        <Building2 className="w-5 h-5 text-slate-400" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm font-black text-slate-900 dark:text-white truncate">
                          {comp.name}
                        </h3>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            نشطة
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {comp.activityType || 'تجارة عامة'} · العملة الافتراضية:{' '}
                        <strong className="font-mono">{comp.defaultCurrency}</strong>
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">
                    {comp.id === 'company-default' ? 'MAIN' : comp.id.slice(-6).toUpperCase()}
                  </span>
                </div>

                {(comp.address || comp.phone || comp.vatNumber) && (
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap gap-x-3 gap-y-0.5 pt-1">
                    {comp.address && <span>العنوان: {comp.address}</span>}
                    {comp.phone && <span className="font-mono">هاتف: {comp.phone}</span>}
                    {comp.vatNumber && <span className="font-mono">ضريبي: {comp.vatNumber}</span>}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-1.5">
                  {!isActive ? (
                    <button
                      type="button"
                      onClick={() => handleSwitch(comp.id)}
                      disabled={isBusy}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl app-accent-bg font-bold cursor-pointer disabled:opacity-60"
                    >
                      <Repeat className="w-3.5 h-3.5" />
                      <span>الدخول لهذه الشركة</span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-bold text-teal-700 dark:text-teal-300">
                      قيد التشغيل الآن
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCompany(comp);
                      setEditLogoNote(null);
                      setEditLogoError(null);
                      setConfirmDeleteId(null);
                    }}
                    className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 cursor-pointer"
                    title="تعديل بيانات الشركة"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>

                  {!isActive &&
                    companies.length > 1 &&
                    (isConfirmDel ? (
                      <button
                        type="button"
                        onClick={() => handleDelete(comp.id)}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                      >
                        تأكيد الحذف
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(comp.id)}
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                        title="حذف الشركة"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
