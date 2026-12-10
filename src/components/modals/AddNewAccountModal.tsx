import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  UserPlus,
  Building2,
  Phone,
  Wallet,
  Tag,
  MapPin,
  FileText,
  MessageSquare,
  Smartphone,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AccountParty, CustomerPriceTier } from '../../types';

interface AddNewAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddAccount?: (account: AccountParty) => void;
  defaultType?: 'customer' | 'supplier' | 'treasury' | 'bank';
  editingAccount?: AccountParty | null;
}

export const AddNewAccountModal: React.FC<AddNewAccountModalProps> = ({
  isOpen,
  onClose,
  onAddAccount,
  defaultType = 'treasury',
  editingAccount = null,
}) => {
  const { addAccount, updateAccount, products } = useApp();

  // 1. حقول الإدخال: الاسم، التلفون، العنوان، والرقم الضريبي
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [vatNumber, setVatNumber] = useState('');
  const [accountType, setAccountType] = useState<'customer' | 'supplier' | 'treasury' | 'bank'>(defaultType);
  const [initialBalance, setInitialBalance] = useState<number | ''>(0);
  const [creditLimit, setCreditLimit] = useState<number | ''>(0);
  const [priceTier, setPriceTier] = useState<CustomerPriceTier>('retail');
  const [blockedProductIds, setBlockedProductIds] = useState<string[]>([]);
  const [blockSearch, setBlockSearch] = useState('');
  const [notes, setNotes] = useState('');

  // 2. خيارات الإشعارات: مربعات اختيار (Checkboxes) لـ "إشعار رسالة نصية" و"إشعار واتساب"
  const [notifySms, setNotifySms] = useState<boolean>(true);
  const [notifyWhatsapp, setNotifyWhatsapp] = useState<boolean>(true);

  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormError(null);
      setToastMessage(null);
      if (editingAccount) {
        setName(editingAccount.name);
        setPhone(editingAccount.phone === '-' ? '' : editingAccount.phone || '');
        setAddress('');
        setVatNumber(editingAccount.vatNumber || '');
        setAccountType(editingAccount.type);
        setInitialBalance(editingAccount.balance);
        setCreditLimit(editingAccount.creditLimit ?? 0);
        setPriceTier(editingAccount.priceTier ?? 'retail');
        setBlockedProductIds(editingAccount.blockedProductIds || []);
        setBlockSearch('');
        setNotes(editingAccount.notes || '');
      } else {
        setName('');
        setPhone('');
        setAddress('');
        setVatNumber('');
        setAccountType(defaultType);
        setInitialBalance(0);
        setCreditLimit(0);
        setPriceTier('retail');
        setBlockedProductIds([]);
        setBlockSearch('');
        setNotes('');
      }
    }
  }, [isOpen, editingAccount, defaultType]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('الرجاء إدخال اسم الحساب أو الصندوق.');
      return;
    }
    setFormError(null);

    if (editingAccount) {
      const updatedAcc: AccountParty = {
        ...editingAccount,
        name: name.trim(),
        type: accountType,
        phone: phone.trim() || '-',
        balance: Number(initialBalance) || 0,
        vatNumber: vatNumber.trim() || undefined,
        ...(accountType === 'customer'
          ? {
              creditLimit: Number(creditLimit) || 0,
              priceTier,
              blockedProductIds,
            }
          : {}),
        notes: `${notes.trim() || 'حساب معرف بالنظام'}${address.trim() ? ` · العنوان: ${address.trim()}` : ''}`,
      };
      updateAccount(updatedAcc);
      setToastMessage(`تم حفظ تعديلات (${updatedAcc.name}) بنجاح`);
    } else {
      const newAcc: AccountParty = addAccount({
        name: name.trim(),
        type: accountType,
        phone: phone.trim() || '-',
        balance: Number(initialBalance) || 0,
        vatNumber: vatNumber.trim() || undefined,
        ...(accountType === 'customer'
          ? {
              creditLimit: Number(creditLimit) || 0,
              priceTier,
              blockedProductIds,
            }
          : {}),
        notes: `${notes.trim() || 'حساب معرف بالنظام'}${address.trim() ? ` · العنوان: ${address.trim()}` : ''}${
          notifySms || notifyWhatsapp
            ? ` · [إشعارات: ${notifySms ? 'رسائل نصية' : ''} ${notifyWhatsapp ? 'واتساب' : ''}]`
            : ''
        }`,
      });

      if (onAddAccount) {
        onAddAccount(newAcc);
      }

      setToastMessage(`تمت إضافة الحساب (${newAcc.name}) بنجاح`);
    }

    setTimeout(() => {
      setToastMessage(null);
      setName('');
      setPhone('');
      setAddress('');
      setVatNumber('');
      setInitialBalance(0);
      setCreditLimit(0);
      setPriceTier('retail');
      setNotes('');
      onClose();
    }, 550);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-lg overflow-hidden animate-in zoom-in-95">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center font-bold text-sm shadow-xs">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-slate-900 dark:text-white">
                {editingAccount ? `تعديل بيانات الحساب (${editingAccount.name})` : 'إضافة حساب / عميل / مورد / صندوق'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {editingAccount ? 'تعديل الاسم ورقم الهاتف والرصيد وسقف الدين بحرية كاملة' : 'تعريف حساب جديد بالدليل المحاسبي وتحديد خيارات التواصل والإشعارات'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 text-xs">
          {formError && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* تصنيف نوع الحساب */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              نوع الحساب:
            </label>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'treasury', label: 'صندوق نقدي', icon: Wallet },
                { id: 'bank', label: 'حساب بنكي', icon: Building2 },
                { id: 'customer', label: 'حساب عميل', icon: UserPlus },
                { id: 'supplier', label: 'حساب مورد', icon: Tag },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setAccountType(t.id as any)}
                  className={`py-2 px-1.5 rounded-xl font-bold border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                    accountType === t.id
                      ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 ring-1 ring-purple-600 shadow-xs'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  <t.icon className="w-4 h-4" />
                  <span className="text-[11px] whitespace-nowrap">{t.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 1. الاسم */}
          <div>
            <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
              الاسم (اسم الحساب أو الصندوق) *
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: الصندوق الرئيسي - الفرع الأول أو شركة النور التجارية..."
              className="w-full text-xs px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              required
            />
          </div>

          {/* 2. التلفون و 3. العنوان */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                التلفون (رقم الهاتف / الجوال)
              </label>
              <div className="relative">
                <Phone className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="05XXXXXXXX أو 77XXXXXXX"
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                العنوان (المدينة / الشارع / الفرع)
              </label>
              <div className="relative">
                <MapPin className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="مثال: صنعاء - الزبيري"
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>
          </div>

          {/* 4. الرقم الضريبي والرصيد */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                الرقم الضريبي (إن وجد)
              </label>
              <div className="relative">
                <FileText className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={vatNumber}
                  onChange={(e) => setVatNumber(e.target.value)}
                  placeholder="300XXXXXXXXXXXX"
                  className="w-full text-xs pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono focus:outline-hidden focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">
                الرصيد الافتتاحي باليمني (ر.ي)
              </label>
              <input
                type="number"
                step="any"
                value={initialBalance === 0 ? '' : initialBalance}
                onChange={(e) => setInitialBalance(e.target.value === '' ? '' : parseFloat(e.target.value))}
                placeholder="0"
                className="w-full text-xs px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-mono font-bold focus:outline-hidden focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          {/* إعدادات سقف الدين والتسعيرة والأصناف المحظورة للعميل */}
          {accountType === 'customer' && (
            <div className="space-y-3">
              <div className="p-3 rounded-xl bg-teal-50/70 dark:bg-teal-950/30 border border-teal-200 dark:border-teal-800 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-teal-900 dark:text-teal-200 mb-1">
                    فئة تسعيرة العميل
                  </label>
                  <select
                    value={priceTier}
                    onChange={(e) => setPriceTier(e.target.value as CustomerPriceTier)}
                    className="w-full text-xs px-3 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold"
                  >
                    <option value="retail">سعر التجزئة (الافتراضي)</option>
                    <option value="half_wholesale">سعر نصف الجملة</option>
                    <option value="wholesale">سعر الجملة</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-teal-900 dark:text-teal-200 mb-1">
                    سقف الدين المسموح (ر.ي) — 0 بدون سقف
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="any"
                    value={creditLimit === 0 ? '' : creditLimit}
                    onChange={(e) => setCreditLimit(e.target.value === '' ? '' : Math.max(0, parseFloat(e.target.value)))}
                    placeholder="مثال: 500000"
                    className="w-full text-xs px-3 py-2 rounded-xl border border-teal-300 dark:border-teal-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono font-bold tabular-nums"
                  />
                </div>
              </div>

              {products.length > 0 && (
                <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/50 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-800 dark:text-slate-200">
                      منع بيع أصناف محددة لهذا العميل ({blockedProductIds.length})
                    </span>
                    <input
                      type="text"
                      value={blockSearch}
                      onChange={(e) => setBlockSearch(e.target.value)}
                      placeholder="ابحث عن صنف لحجبه..."
                      className="text-[11px] px-2.5 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div className="max-h-24 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {products
                      .filter(
                        (p) =>
                          !blockSearch.trim() ||
                          p.name.toLowerCase().includes(blockSearch.trim().toLowerCase()) ||
                          p.barcode.includes(blockSearch.trim())
                      )
                      .slice(0, 20)
                      .map((p) => {
                        const isBlocked = blockedProductIds.includes(p.id);
                        return (
                          <label
                            key={p.id}
                            className={`flex items-center gap-2 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                              isBlocked
                                ? 'border-rose-300 bg-rose-50 dark:bg-rose-950/40 text-rose-800 dark:text-rose-200 font-bold'
                                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isBlocked}
                              onChange={() =>
                                setBlockedProductIds((prev) =>
                                  prev.includes(p.id) ? prev.filter((id) => id !== p.id) : [...prev, p.id]
                                )
                              }
                              className="w-3.5 h-3.5 accent-rose-600 rounded"
                            />
                            <span className="truncate">{p.name}</span>
                          </label>
                        );
                      })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* خيارات الإشعارات: مربعات اختيار (Checkboxes) لـ "إشعار رسالة نصية" و"إشعار واتساب" */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 space-y-2">
            <span className="block font-bold text-slate-700 dark:text-slate-300 text-xs">
              خيارات إرسال الإشعارات التلقائية:
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {/* Checkbox 1: إشعار رسالة نصية */}
              <label className="flex items-center gap-2.5 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-purple-400 transition-colors">
                <input
                  type="checkbox"
                  checked={notifySms}
                  onChange={(e) => setNotifySms(e.target.checked)}
                  className="w-4 h-4 text-purple-600 rounded cursor-pointer"
                />
                <div className="flex items-center gap-1.5">
                  <Smartphone className="w-4 h-4 text-purple-600" />
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                    إشعار رسالة نصية (SMS)
                  </span>
                </div>
              </label>

              {/* Checkbox 2: إشعار واتساب */}
              <label className="flex items-center gap-2.5 p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 cursor-pointer hover:border-emerald-400 transition-colors">
                <input
                  type="checkbox"
                  checked={notifyWhatsapp}
                  onChange={(e) => setNotifyWhatsapp(e.target.checked)}
                  className="w-4 h-4 text-emerald-600 rounded cursor-pointer"
                />
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                    إشعار واتساب (WhatsApp)
                  </span>
                </div>
              </label>
            </div>
            <p className="text-[10px] text-slate-400 pt-0.5">
              سيتم إرسال كشوف الحساب وسندات القبض/الصرف تلقائياً عبر القنوات المحددة.
            </p>
          </div>

          {/* أزرار الحفظ والإلغاء */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 font-bold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
            >
              إلغاء
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 px-6 py-2.5 font-bold text-white bg-purple-600 hover:bg-purple-700 active:scale-95 rounded-xl shadow-md transition-all cursor-pointer text-xs"
            >
              <Check className="w-4 h-4" />
              <span>{editingAccount ? 'حفظ التعديلات' : 'حفظ وتأكيد إضافة الحساب'}</span>
            </button>
          </div>
        </form>

        {/* Toast feedback */}
        {toastMessage && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-xl animate-in fade-in">
            {toastMessage}
          </div>
        )}
      </div>
    </div>
  );
};
