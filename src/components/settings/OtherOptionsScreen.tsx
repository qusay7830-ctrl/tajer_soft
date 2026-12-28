import React, { useState } from 'react';
import {
  CalendarClock,
  Landmark,
  Barcode,
  Camera,
  FileText,
  Star,
  RefreshCw,
  FileX2,
  Clock,
  Check,
  X,
  ChevronLeft,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

interface OtherOptionsScreenProps {
  onNotify?: (msg: string) => void;
  onBack?: () => void;
}

export const OtherOptionsScreen: React.FC<OtherOptionsScreenProps> = ({
  onNotify,
  onBack,
}) => {
  const {
    storeSettings,
    updateStoreSettings,
    cashDrawers,
    formatCurrency,
  } = useApp();

  const [drawerModalOpen, setDrawerModalOpen] = useState(false);
  const [scannerTypeModalOpen, setScannerTypeModalOpen] = useState(false);

  // Helper to update a setting immediately and notify
  const toggleSetting = (key: keyof typeof storeSettings, label: string) => {
    const currentVal = storeSettings[key];
    const nextVal = !currentVal;
    updateStoreSettings({ [key]: nextVal });
    if (onNotify) {
      onNotify(`${label}: ${nextVal ? 'مفعل' : 'معطل'}`);
    }
  };

  // Resolve current active default drawer name
  const currentDefaultDrawer =
    cashDrawers.find((d) => d.id === storeSettings.defaultCashDrawerId) ||
    cashDrawers[0];
  const drawerSubtitle = currentDefaultDrawer ? currentDefaultDrawer.name : 'الصندوق';

  // Resolve current barcode scanner type name
  const isExternalScanner = storeSettings.barcodeScannerType === 'external';
  const scannerSubtitle = isExternalScanner ? 'قارئ خارجي' : 'الكاميرا';

  // Toggle Switch Component matching the pink/magenta Android Material style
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
      className={`relative w-12 h-6 flex items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer select-none shrink-0 ${
        checked ? 'bg-[#E91E63]' : 'bg-slate-300 dark:bg-slate-700'
      }`}
    >
      <span
        className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-200 block ${
          checked ? '-translate-x-6' : 'translate-x-0'
        }`}
      />
    </button>
  );

  return (
    <div className="w-full bg-white dark:bg-slate-900 rounded-2xl shadow-xs border border-slate-200/90 dark:border-slate-800 overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-right select-none animate-in fade-in duration-150">
      {/* 1. تعديل تاريخ العملية في القيود */}
      <div
        onClick={() =>
          toggleSetting(
            'allowEditVoucherDate',
            'تعديل تاريخ العملية في القيود'
          )
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <CalendarClock className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            تعديل تاريخ العملية في القيود
          </span>
        </div>
        <ToggleSwitch
          id="toggle-voucher-date"
          checked={storeSettings.allowEditVoucherDate !== false}
          onChange={(val) => {
            updateStoreSettings({ allowEditVoucherDate: val });
            onNotify?.(`تعديل تاريخ العملية: ${val ? 'مسموح' : 'مغلق'}`);
          }}
        />
      </div>

      {/* 2. حساب الصندوق الإفتراضي */}
      <div
        onClick={() => setDrawerModalOpen(true)}
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Landmark className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
              حساب الصندوق الإفتراضي
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate font-medium">
              {drawerSubtitle}
            </div>
          </div>
        </div>
        <ChevronLeft className="w-5 h-5 text-slate-400 shrink-0" />
      </div>

      {/* 3. استخدام واتساب للأعمال */}
      <div
        onClick={() =>
          toggleSetting('useWhatsAppBusiness', 'استخدام واتساب للأعمال')
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            {/* أيقونة واتساب للأعمال بحرف B المعتمدة */}
            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-white">
              <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91C2.13 13.66 2.59 15.36 3.45 16.86L2.05 22L7.3 20.62C8.75 21.41 10.38 21.83 12.04 21.83C17.5 21.83 21.95 17.38 21.95 11.92C21.95 6.46 17.5 2 12.04 2M10.2 7.5H13.8C14.8 7.5 15.6 8.3 15.6 9.3C15.6 10.1 15 10.8 14.3 11.1C15.2 11.4 15.9 12.2 15.9 13.2C15.9 14.3 15 15.2 13.9 15.2H10.2V7.5M11.8 9V10.5H13.5C13.9 10.5 14.2 10.2 14.2 9.8C14.2 9.4 13.9 9 13.5 9H11.8M11.8 12.2V13.7H13.7C14.1 13.7 14.4 13.4 14.4 13C14.4 12.6 14.1 12.2 13.7 12.2H11.8Z" />
            </svg>
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            استخدام واتساب للأعمال
          </span>
        </div>
        <ToggleSwitch
          id="toggle-whatsapp-business"
          checked={Boolean(storeSettings.useWhatsAppBusiness)}
          onChange={(val) => {
            updateStoreSettings({ useWhatsAppBusiness: val });
            onNotify?.(`واتساب للأعمال: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 4. تفعيل الباركود */}
      <div
        onClick={() =>
          toggleSetting('enableBarcodeScanning', 'تفعيل الباركود')
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Barcode className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            تفعيل الباركود
          </span>
        </div>
        <ToggleSwitch
          id="toggle-enable-barcode"
          checked={Boolean(storeSettings.enableBarcodeScanning)}
          onChange={(val) => {
            updateStoreSettings({ enableBarcodeScanning: val });
            onNotify?.(`مسح الباركود: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 5. نوع الباركود */}
      <div
        onClick={() => setScannerTypeModalOpen(true)}
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Camera className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
              نوع الباركود
            </div>
            <div className="text-xs text-slate-400 dark:text-slate-500 mt-0.5 truncate font-medium">
              {scannerSubtitle}
            </div>
          </div>
        </div>
        <ChevronLeft className="w-5 h-5 text-slate-400 shrink-0" />
      </div>

      {/* 6. إضافة سعر الصنف تلقائياً في الفاتورة */}
      <div
        onClick={() =>
          toggleSetting(
            'autoFillSalePriceOnSelect',
            'إضافة سعر الصنف تلقائياً في الفاتورة'
          )
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <FileText className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            إضافة سعر الصنف تلقائياً في الفاتورة
          </span>
        </div>
        <ToggleSwitch
          id="toggle-auto-price"
          checked={storeSettings.autoFillSalePriceOnSelect !== false}
          onChange={(val) => {
            updateStoreSettings({ autoFillSalePriceOnSelect: val });
            onNotify?.(`إضافة سعر الصنف تلقائياً: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 7. إضافة الكمية(1) تلقائياً في الفاتورة */}
      <div
        onClick={() =>
          toggleSetting(
            'autoSetDefaultQtyOne',
            'إضافة الكمية(1) تلقائياً في الفاتورة'
          )
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Star className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            إضافة الكمية(1) تلقائياً في الفاتورة
          </span>
        </div>
        <ToggleSwitch
          id="toggle-auto-qty"
          checked={Boolean(storeSettings.autoSetDefaultQtyOne)}
          onChange={(val) => {
            updateStoreSettings({ autoSetDefaultQtyOne: val });
            onNotify?.(`إضافة الكمية 1 تلقائياً: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 8. تحديث أسعار البيع عند إدخال الفاتورة */}
      <div
        onClick={() =>
          toggleSetting(
            'autoUpdateSalePriceOnInvoice',
            'تحديث أسعار البيع عند إدخال الفاتورة'
          )
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <RefreshCw className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            تحديث أسعار البيع عند إدخال الفاتورة
          </span>
        </div>
        <ToggleSwitch
          id="toggle-update-sale-price"
          checked={storeSettings.autoUpdateSalePriceOnInvoice !== false}
          onChange={(val) => {
            updateStoreSettings({ autoUpdateSalePriceOnInvoice: val });
            onNotify?.(`تحديث أسعار البيع من الفاتورة: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 9. إخفاء الضريبة من المشتريات */}
      <div
        onClick={() =>
          toggleSetting(
            'hideTaxInPurchases',
            'إخفاء الضريبة من المشتريات'
          )
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <FileX2 className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            إخفاء الضريبة من المشتريات
          </span>
        </div>
        <ToggleSwitch
          id="toggle-hide-purchase-tax"
          checked={storeSettings.hideTaxInPurchases !== false}
          onChange={(val) => {
            updateStoreSettings({ hideTaxInPurchases: val });
            onNotify?.(`إخفاء الضريبة من المشتريات: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 10. إخفاء الضريبة من المبيعات */}
      <div
        onClick={() =>
          toggleSetting('hideTaxInSales', 'إخفاء الضريبة من المبيعات')
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <FileX2 className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            إخفاء الضريبة من المبيعات
          </span>
        </div>
        <ToggleSwitch
          id="toggle-hide-sale-tax"
          checked={storeSettings.hideTaxInSales !== false}
          onChange={(val) => {
            updateStoreSettings({ hideTaxInSales: val });
            onNotify?.(`إخفاء الضريبة من المبيعات: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* 11. إظهار الوقت في شاشة الحساب */}
      <div
        onClick={() =>
          toggleSetting(
            'showTimeInAccountStatement',
            'إظهار الوقت في شاشة الحساب'
          )
        }
        className="px-4 py-3.5 sm:py-4 flex items-center justify-between hover:bg-slate-50/70 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Clock className="w-6 h-6" />
          </div>
          <span className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
            إظهار الوقت في شاشة الحساب
          </span>
        </div>
        <ToggleSwitch
          id="toggle-show-time"
          checked={storeSettings.showTimeInAccountStatement !== false}
          onChange={(val) => {
            updateStoreSettings({ showTimeInAccountStatement: val });
            onNotify?.(`إظهار الوقت في شاشة الحساب: ${val ? 'مفعل' : 'معطل'}`);
          }}
        />
      </div>

      {/* نافذة اختيار حساب الصندوق الإفتراضي */}
      {drawerModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setDrawerModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                حساب الصندوق الإفتراضي
              </h3>
              <button
                type="button"
                onClick={() => setDrawerModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              اختر الصندوق الذي سيتم تعيينه تلقائياً في فواتير المبيعات، المشتريات، وسندات القبض والصرف:
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto">
              {cashDrawers.length === 0 ? (
                <div className="p-3 text-center text-xs text-slate-400">
                  لا توجد صناديق مسجلة
                </div>
              ) : (
                cashDrawers.map((drw) => {
                  const isSelected =
                    (storeSettings.defaultCashDrawerId || cashDrawers[0]?.id) === drw.id;
                  return (
                    <button
                      key={drw.id}
                      type="button"
                      onClick={() => {
                        updateStoreSettings({ defaultCashDrawerId: drw.id });
                        onNotify?.(`تم تعيين "${drw.name}" كصندوق افتراضي`);
                        setDrawerModalOpen(false);
                      }}
                      className={`w-full p-3 rounded-xl border flex items-center justify-between text-right transition-colors cursor-pointer ${
                        isSelected
                          ? 'border-[#16809c] bg-[#16809c]/10 text-[#16809c] font-bold'
                          : 'border-slate-200 dark:border-slate-700 hover:border-[#16809c]/50 text-slate-800 dark:text-slate-200'
                      }`}
                    >
                      <div>
                        <div className="text-xs sm:text-sm font-bold">{drw.name}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                          الرصيد: {formatCurrency(drw.currentBalance || 0)}
                        </div>
                      </div>
                      {isSelected && (
                        <div className="w-6 h-6 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0">
                          <Check className="w-4 h-4" />
                        </div>
                      )}
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* نافذة اختيار نوع الباركود (الكاميرا / قارئ خارجي) */}
      {scannerTypeModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150"
          onClick={() => setScannerTypeModalOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
              <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
                نوع الباركود
              </h3>
              <button
                type="button"
                onClick={() => setScannerTypeModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <p className="text-xs text-slate-500 dark:text-slate-400">
              حدد الطريقة التي ترغب بمسح الباركود بها في شاشات النظام:
            </p>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  updateStoreSettings({ barcodeScannerType: 'camera' });
                  onNotify?.('تم تحديد نوع الباركود: الكاميرا');
                  setScannerTypeModalOpen(false);
                }}
                className={`w-full p-3 rounded-xl border flex items-center justify-between text-right transition-colors cursor-pointer ${
                  storeSettings.barcodeScannerType !== 'external'
                    ? 'border-[#16809c] bg-[#16809c]/10 text-[#16809c] font-bold'
                    : 'border-slate-200 dark:border-slate-700 hover:border-[#16809c]/50 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div>
                  <div className="text-xs sm:text-sm font-bold">الكاميرا</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    استخدام كاميرا الجوال لمسح الباركود بصرياً
                  </div>
                </div>
                {storeSettings.barcodeScannerType !== 'external' && (
                  <div className="w-6 h-6 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  updateStoreSettings({ barcodeScannerType: 'external' });
                  onNotify?.('تم تحديد نوع الباركود: قارئ خارجي');
                  setScannerTypeModalOpen(false);
                }}
                className={`w-full p-3 rounded-xl border flex items-center justify-between text-right transition-colors cursor-pointer ${
                  storeSettings.barcodeScannerType === 'external'
                    ? 'border-[#16809c] bg-[#16809c]/10 text-[#16809c] font-bold'
                    : 'border-slate-200 dark:border-slate-700 hover:border-[#16809c]/50 text-slate-800 dark:text-slate-200'
                }`}
              >
                <div>
                  <div className="text-xs sm:text-sm font-bold">قارئ خارجي</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    استخدام ماسح ليزر خارجي (USB أو Bluetooth)
                  </div>
                </div>
                {storeSettings.barcodeScannerType === 'external' && (
                  <div className="w-6 h-6 rounded-full bg-[#16809c] text-white flex items-center justify-center shrink-0">
                    <Check className="w-4 h-4" />
                  </div>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
