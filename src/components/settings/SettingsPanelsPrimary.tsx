import React, { useState } from 'react';
import {
  Bluetooth,
  BluetoothConnected,
  Smartphone,
  Unplug,
  Receipt,
  Printer,
  Wifi,
  Percent,
  ArchiveRestore,
  FolderOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ThermalPaperWidth } from '../../types';
import {
  connectBluetoothPrinter,
  disconnectBluetoothPrinter,
  getConnectedPrinterState,
  getSavedPrinterPrefs,
  isWebBluetoothSupported,
  printViaBluetooth,
  savePrinterPrefs,
} from '../../utils/bluetoothPrinter';
import {
  SettingsSectionId,
  ToolRowField,
  ToolRowToggle,
  ToolSectionHeader,
} from './SettingsToolPrimitives';
import { ActiveSettingsModal } from './SettingsModalsHub';

interface PanelsPrimaryProps {
  section: SettingsSectionId;
  highlightedTool: number | null;
  onNotify: (msg: string) => void;
  onOpenSettingsModal: (modal: ActiveSettingsModal) => void;
}

export const SettingsPanelsPrimary: React.FC<PanelsPrimaryProps> = ({
  section,
  highlightedTool,
  onNotify,
  onOpenSettingsModal,
}) => {
  const {
    storeSettings,
    updateStoreSettings,
    warehouses,
    selectedCurrency,
    archivedProducts,
    invoiceDrafts,
  } = useApp();

  // Bluetooth printer state (Tool #29)
  const [paperWidth, setPaperWidth] = useState<ThermalPaperWidth>(
    () => getSavedPrinterPrefs().paperWidth
  );
  const [printerState, setPrinterState] = useState(() => getConnectedPrinterState());
  const [isConnectingBt, setIsConnectingBt] = useState(false);
  const [isTestingBt, setIsTestingBt] = useState(false);
  const [btStatus, setBtStatus] = useState<string | null>(null);
  const btSupported = isWebBluetoothSupported();

  const updateSetting = <K extends keyof typeof storeSettings>(
    key: K,
    value: (typeof storeSettings)[K],
    toast?: string
  ) => {
    updateStoreSettings({ [key]: value });
    if (toast) onNotify(toast);
  };

  const handleConnectBt = async () => {
    setIsConnectingBt(true);
    setBtStatus(null);
    const res = await connectBluetoothPrinter(paperWidth);
    setIsConnectingBt(false);
    setPrinterState(getConnectedPrinterState());
    setBtStatus(res.message);
  };

  const handleDisconnectBt = () => {
    disconnectBluetoothPrinter();
    setPrinterState(getConnectedPrinterState());
    setBtStatus('تم فصل طابعة البلوتوث الحرارية.');
  };

  const handleTestBtPrint = async () => {
    setIsTestingBt(true);
    setBtStatus(null);
    const result = await printViaBluetooth({
      storeName: storeSettings.storeName || 'تاجر سوفت',
      storePhone: storeSettings.phone || '',
      vatNumber: storeSettings.vatNumber || '',
      docTitle: 'اختبار الطابعة الحرارية',
      docNumber: 'TEST-001',
      date: new Date().toISOString().split('T')[0],
      partyLabel: 'التاجر',
      partyName: storeSettings.merchantName || storeSettings.storeName || 'تاجر سوفت',
      lines: [
        { label: 'صنف تجريبي 1', qty: 2, price: 500, total: 1000 },
        { label: 'صنف تجريبي 2', qty: 1, price: 250, total: 250 },
      ],
      totalAmount: 1250,
      currencyLabel: selectedCurrency === 'YER' ? 'يمني' : selectedCurrency,
      footerNote: storeSettings.invoiceFooterNote || '',
      paperWidth,
    });
    setIsTestingBt(false);
    setBtStatus(result.message);
  };

  // =========================================================================
  // SECTION 02: فواتير المبيعات والمشتريات (Tools 11 - 25)
  // =========================================================================
  if (section === 'invoices') {
    return (
      <div className="space-y-3.5 text-xs">
        <ToolSectionHeader
          code="02"
          title="إعدادات فواتير المبيعات والمشتريات"
          subtitle="التحكم بقيود المخزون، التسعير، الضرائب، المسودات، وطريقة الاحتساب في الفواتير"
          range="11 – 25"
        />

        <ToolRowToggle
          num={11}
          title="نظام مراقبة سقف الديون ومنع البيع الآجل عند التجاوز"
          desc="منع اعتماد أي فاتورة بيع آجلة إذا تجاوز رصيد العميل الحد الأقصى المسموح به"
          checked={storeSettings.enableCreditLimitAlerts !== false}
          onChange={(v) => updateSetting('enableCreditLimitAlerts', v, 'تم تحديث حماية سقف الديون.')}
          highlighted={highlightedTool === 11}
        />

        <ToolRowField
          num={12}
          title="نمط ترقيم الفواتير (تلقائي / يدوي)"
          desc="الاختيار بين التوليد المتسلسل الآلي أو السماح بكتابة رقم الفاتورة الدفتري يدوياً"
          highlighted={highlightedTool === 12}
        >
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'auto' as const, label: 'ترقيم تلقائي متسلسل (#1, #2...)' },
              { id: 'manual' as const, label: 'ترقيم يدوي حر' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateSetting('invoiceNumberingMode', m.id, `تم اختيار: ${m.label}`)}
                className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                  (storeSettings.invoiceNumberingMode || 'auto') === m.id
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={13}
          title="قفل البيع في المخزون الصفر (منع خروج الفواتير بالسالب)"
          desc="حظر إتمام فاتورة المبيعات إذا كانت الكمية المطلوبة غير متوفرة في المخزن"
          checked={!storeSettings.allowNegativeStock}
          onChange={(locked) =>
            updateSetting(
              'allowNegativeStock',
              !locked,
              locked ? 'تم تفعيل منع البيع بالسالب.' : 'تم السماح بالبيع بالسالب مع التنبيه.'
            )
          }
          highlighted={highlightedTool === 13}
        />

        <ToolRowToggle
          num={14}
          title="إلزام إدخال اسم العميل أو المورد قبل حفظ الفاتورة"
          desc="يضمن تسجيل كل فاتورة باسم طرف واضح في التقارير وكشوفات الحساب"
          checked={storeSettings.requireCustomerName !== false}
          onChange={(v) => updateSetting('requireCustomerName', v)}
          highlighted={highlightedTool === 14}
        />

        <ToolRowToggle
          num={15}
          title="تنبيه أحمر فوري عند البيع بسعر أقل من التكلفة"
          desc="إظهار رسالة تحذير حمراء للكاشير فور انخفاض سعر البيع عن تكلفة الصنف الأصلية"
          checked={storeSettings.warnBelowCostSale !== false}
          onChange={(v) => updateSetting('warnBelowCostSale', v)}
          highlighted={highlightedTool === 15}
        />

        <ToolRowField
          num={16}
          title="طريقة إدخال الخصم في الفواتير"
          desc="اعتماد إدخال الخصم كمبلغ مالي مباشر أو كنسبة مئوية (%) من قيمة الفاتورة"
          highlighted={highlightedTool === 16}
        >
          <div className="grid grid-cols-2 gap-2">
            {[
              { id: 'amount' as const, label: 'مبلغ مالي مباشر' },
              { id: 'percent' as const, label: 'نسبة مئوية (%)' },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => updateSetting('discountInputMode', m.id, 'تم حفظ طريقة إدخال الخصم.')}
                className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                  (storeSettings.discountInputMode || 'amount') === m.id
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={17}
          title="تفعيل حقل المرجع الخارجي وتحديث التكلفة التلقائي عند الشراء"
          desc="إضافة حقل لرقم فاتورة المورد الورقية مع إمكانية التحديث التلقائي لتكلفة الصنف عند الشراء"
          checked={Boolean(storeSettings.enableExternalRefField)}
          onChange={(v) => updateSetting('enableExternalRefField', v)}
          highlighted={highlightedTool === 17}
        >
          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={storeSettings.autoUpdateCostOnPurchase !== false}
              onChange={(e) =>
                updateSetting(
                  'autoUpdateCostOnPurchase',
                  e.target.checked,
                  'تم تحديث خيار احتساب متوسط التكلفة تلقائياً عند الشراء.'
                )
              }
              className="w-4 h-4 accent-teal-600 rounded"
            />
            <span>تحديث سعر تكلفة الصنف الافتراضي آلياً عند تسجيل فواتير المشتريات</span>
          </label>
        </ToolRowToggle>

        <ToolRowToggle
          num={18}
          title="تفعيل حقل المندوب أو البائع في فاتورة المبيعات"
          desc="تسجيل اسم المندوب أو الكاشير على مستوى كل فاتورة مبيعات"
          checked={Boolean(storeSettings.enableSalesRepField)}
          onChange={(v) => updateSetting('enableSalesRepField', v)}
          highlighted={highlightedTool === 18}
        />

        <ToolRowField
          num={19}
          title="تحديد المخزن الافتراضي للفواتير الجديدة"
          desc="المخزن الذي يُختار تلقائياً بمجرد فتح شاشة مبيعات أو مشتريات"
          highlighted={highlightedTool === 19}
        >
          <select
            value={storeSettings.defaultWarehouseId || ''}
            onChange={(e) => updateSetting('defaultWarehouseId', e.target.value, 'تم تعيين المخزن الافتراضي للفواتير.')}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
          >
            <option value="">أول مخزن متاح تلقائياً</option>
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name} {w.location ? `(${w.location})` : ''}
              </option>
            ))}
          </select>
        </ToolRowField>

        <ToolRowToggle
          num={20}
          title="تفعيل ضريبة القيمة المضافة وتحديد نسبتها (%)"
          desc="إضافة الضريبة تلقائياً على إجماليات المبيعات والمشتريات عند التفعيل"
          checked={Boolean(storeSettings.enableVatTax)}
          onChange={(v) => updateSetting('enableVatTax', v)}
          highlighted={highlightedTool === 20}
        >
          <div className="flex items-center gap-3">
            <label className="font-bold text-slate-600 dark:text-slate-300">نسبة الضريبة (%):</label>
            <input
              type="number"
              min={0}
              max={100}
              step="0.5"
              value={storeSettings.vatRatePercent ?? 15}
              onChange={(e) => updateSetting('vatRatePercent', Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-24 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center tabular-nums"
            />
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={21}
          title="السماح بتعديل السعر مباشرة داخل جدول الفاتورة"
          desc="تغيير سعر بيع الصنف مباشرة أثناء إضافة الأصناف (وفق صلاحيات المستخدم)"
          checked={storeSettings.allowInlinePriceEdit !== false}
          onChange={(v) => updateSetting('allowInlinePriceEdit', v)}
          highlighted={highlightedTool === 21}
        />

        <ToolRowToggle
          num={22}
          title="نظام حفظ مسودات الفواتير (الفواتير المعلقة)"
          desc="الاحتفاظ بالفواتير غير المكتملة للعودة إليها وإصدارها في وقت لاحق"
          checked={storeSettings.enableInvoiceDrafts !== false}
          onChange={(v) => updateSetting('enableInvoiceDrafts', v)}
          highlighted={highlightedTool === 22}
          badgeText={`${invoiceDrafts.length} مسودة`}
        >
          <button
            type="button"
            onClick={() => onOpenSettingsModal('drafts')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-teal-600" />
            <span>استعراض المسودات المحفوظة ({invoiceDrafts.length})</span>
          </button>
        </ToolRowToggle>

        <ToolRowToggle
          num={23}
          title="إظهار الرصيد السابق والمتبقي للعميل داخل الفاتورة"
          desc="عرض رصيد العميل السابق في شاشة الإدخال وفي الفاتورة المطبوعة"
          checked={storeSettings.showCustomerPrevBalance !== false}
          onChange={(v) => updateSetting('showCustomerPrevBalance', v)}
          highlighted={highlightedTool === 23}
        />

        <ToolRowToggle
          num={24}
          title="التقريب النقدي التلقائي لإجمالي الفاتورة"
          desc="تسهيل الحسابات النقدية وتقليل الفكة عند البيع الفوري للعملاء"
          checked={Boolean(storeSettings.autoRoundTotals)}
          onChange={(v) => updateSetting('autoRoundTotals', v)}
          highlighted={highlightedTool === 24}
        />

        <ToolRowToggle
          num={25}
          title="طلب رسالة تأكيد ومراجعة قبل حفظ الفاتورة نهائياً"
          desc="عرض خطوة مراجعة الصافي والمدفوع لتجنب حفظ أي فاتورة بالخطأ"
          checked={Boolean(storeSettings.confirmBeforeInvoiceSave)}
          onChange={(v) => updateSetting('confirmBeforeInvoiceSave', v)}
          highlighted={highlightedTool === 25}
        />
      </div>
    );
  }

  // =========================================================================
  // SECTION 03: الطباعة وتصدير الصور (Tools 26 - 35)
  // =========================================================================
  if (section === 'printing') {
    return (
      <div className="space-y-3.5 text-xs">
        <ToolSectionHeader
          code="03"
          title="إعدادات الطباعة وتصدير الصور"
          subtitle="قوالب الطباعة الحرارية و A4، التصدير الفوري PNG، طابعات البلوتوث والشبكة"
          range="26 – 35"
        />

        <ToolRowField
          num={26}
          title="مقاس ورق الطباعة الافتراضي"
          desc="تحديد القالب الافتراضي عند معاينة وطباعة الفواتير والايصالات"
          highlighted={highlightedTool === 26}
        >
          <div className="grid grid-cols-3 gap-2">
            {(['A4', '80mm', '58mm'] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => {
                  updateSetting('defaultPrintSize', sz, `تم اعتماد مقاس الطباعة (${sz}).`);
                  if (sz === '80mm' || sz === '58mm') {
                    setPaperWidth(sz);
                    savePrinterPrefs(sz);
                  }
                }}
                className={`py-2 px-3 rounded-xl border font-mono font-bold cursor-pointer ${
                  (storeSettings.defaultPrintSize || 'A4') === sz
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {sz === 'A4' ? 'A4 رسمي' : `حراري ${sz}`}
              </button>
            ))}
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={27}
          title="تصدير نسخة صورة (PNG) تلقائياً فور حفظ الفاتورة"
          desc="تنزيل صورة عالية الدقة للفاتورة مباشرة في معرض الجهاز عند الحفظ والاعتماد"
          checked={Boolean(storeSettings.autoSaveInvoicePng)}
          onChange={(v) => updateSetting('autoSaveInvoicePng', v, v ? 'تم تفعيل حفظ PNG التلقائي.' : 'تم إيقاف التنزيل التلقائي.')}
          highlighted={highlightedTool === 27}
        />

        <ToolRowToggle
          num={28}
          title="طباعة باركود المنتج على أسطر الفاتورة"
          desc="إظهار رمز الباركود بجانب اسم الصنف في جدول المعاينة والمطبوعات"
          checked={Boolean(storeSettings.printBarcodeOnInvoice)}
          onChange={(v) => updateSetting('printBarcodeOnInvoice', v)}
          highlighted={highlightedTool === 28}
        />

        {/* Tool 29: Bluetooth Thermal Printer */}
        <ToolRowField
          num={29}
          title="إعداد واقتران طابعة البلوتوث الحرارية (Bluetooth POS)"
          desc={btSupported ? 'Web Bluetooth مدعوم وجاهز للإقران المباشر' : 'الطباعة عبر متصفح الجهاز (58/80mm) مفعلة تلقائياً'}
          highlighted={highlightedTool === 29}
          action={
            printerState.connected ? (
              <button
                type="button"
                onClick={handleDisconnectBt}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-600 font-bold cursor-pointer"
              >
                <Unplug className="w-3.5 h-3.5" />
                <span>فصل</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConnectBt}
                disabled={isConnectingBt}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-600 text-white font-bold cursor-pointer disabled:opacity-50"
              >
                <Bluetooth className="w-3.5 h-3.5" />
                <span>{isConnectingBt ? 'جارِ البحث...' : 'بحث وإقران'}</span>
              </button>
            )
          }
        >
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                {printerState.connected ? (
                  <BluetoothConnected className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Smartphone className="w-4 h-4 text-slate-400" />
                )}
                <span>
                  {printerState.connected ? `متصلة بـ: ${printerState.deviceName}` : 'لا توجد طابعة بلوتوث مقترنة'}
                </span>
              </div>
              <button
                type="button"
                onClick={handleTestBtPrint}
                disabled={isTestingBt}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-teal-600 text-white font-bold cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{isTestingBt ? 'جارِ الإرسال...' : 'طباعة إيصال تجريبي'}</span>
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <Receipt className="w-3.5 h-3.5 text-teal-600" />
              <span>مقاس الرول النشط: <strong className="font-mono">{paperWidth}</strong></span>
            </div>
            {btStatus && (
              <div className="p-2 rounded-lg bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 font-bold">
                {btStatus}
              </div>
            )}
          </div>
        </ToolRowField>

        {/* Tool 30: Network WiFi / LAN Printer */}
        <ToolRowToggle
          num={30}
          title="طابعة الشبكة السلكية والواي فاي (WiFi / LAN Printer)"
          desc="إعداد عنوان IP والمنفذ القياسي لطابعات الكاشير الشبكية في المعارض"
          checked={Boolean(storeSettings.networkPrinterEnabled)}
          onChange={(v) => updateSetting('networkPrinterEnabled', v)}
          highlighted={highlightedTool === 30}
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-end">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">عنوان IP الطابعة</label>
              <input
                type="text"
                value={storeSettings.networkPrinterIp || '192.168.1.200'}
                onChange={(e) => updateSetting('networkPrinterIp', e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">المنفذ (Port)</label>
              <input
                type="number"
                value={storeSettings.networkPrinterPort ?? 9100}
                onChange={(e) => updateSetting('networkPrinterPort', parseInt(e.target.value) || 9100)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
              />
            </div>
            <button
              type="button"
              onClick={() => onNotify(`تم حفظ إعدادات طابعة الشبكة (${storeSettings.networkPrinterIp || '192.168.1.200'}:${storeSettings.networkPrinterPort ?? 9100}).`)}
              className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 font-bold cursor-pointer"
            >
              <Wifi className="w-3.5 h-3.5 text-teal-600" />
              <span>حفظ الإعداد</span>
            </button>
          </div>
        </ToolRowToggle>

        <ToolRowToggle
          num={31}
          title="تفعيل زر المشاركة الفورية عبر واتساب بضغطة واحدة"
          desc="تجهيز ومشاركة صورة PNG للفاتورة عبر واتساب مع رقم العميل مباشرة"
          checked={storeSettings.oneClickWhatsappShare !== false}
          onChange={(v) => updateSetting('oneClickWhatsappShare', v)}
          highlighted={highlightedTool === 31}
        />

        <ToolRowField
          num={32}
          title="حجم خط الطباعة في الإيصالات والفواتير"
          desc="اختر الحجم الأنسب لقراءة الأصناف والأرقام بوضوح على الورق"
          highlighted={highlightedTool === 32}
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'small' as const, label: 'صغير (مكثف)' },
              { id: 'medium' as const, label: 'متوسط (متوازن)' },
              { id: 'large' as const, label: 'كبير (واضح جداً)' },
            ].map((fs) => (
              <button
                key={fs.id}
                type="button"
                onClick={() => updateSetting('printFontScale', fs.id, `تم ضبط حجم خط الطباعة: ${fs.label}`)}
                className={`py-2 px-3 rounded-xl border font-bold cursor-pointer ${
                  (storeSettings.printFontScale || 'medium') === fs.id
                    ? 'border-teal-600 bg-teal-50 dark:bg-teal-950/30 text-teal-700 dark:text-teal-300'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                {fs.label}
              </button>
            ))}
          </div>
        </ToolRowField>

        <ToolRowField
          num={33}
          title="هوامش صفحة الطباعة بالمليمتر (mm)"
          desc="تعديل الهامش الخارجي حول ورقة الفاتورة لضمان عدم قص الحواف"
          highlighted={highlightedTool === 33}
        >
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={2}
              max={25}
              value={storeSettings.printMarginMm ?? 10}
              onChange={(e) => updateSetting('printMarginMm', parseInt(e.target.value) || 10)}
              className="flex-1 accent-teal-600 cursor-pointer"
            />
            <span className="font-mono font-bold tabular-nums w-14 text-center px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {storeSettings.printMarginMm ?? 10} mm
            </span>
          </div>
        </ToolRowField>

        <ToolRowToggle
          num={34}
          title="تضمين رمز الاستجابة السريع (QR Code) في الفاتورة"
          desc="عرض رمز التحقق الضريبي QR أسفل الفاتورة الرسمية والحرارية"
          checked={storeSettings.showQrOnInvoice !== false}
          onChange={(v) => updateSetting('showQrOnInvoice', v)}
          highlighted={highlightedTool === 34}
        />

        <ToolRowToggle
          num={35}
          title="طباعة نسخة ثانية للمحاسبة + معاينة إلزامية قبل الطباعة"
          desc="فتح المعاينة الرسمية دائماً قبل الإرسال للطابعة مع خيار طباعة نسخة إضافية"
          checked={storeSettings.alwaysPreviewBeforePrint !== false}
          onChange={(v) => updateSetting('alwaysPreviewBeforePrint', v)}
          highlighted={highlightedTool === 35}
        >
          <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={Boolean(storeSettings.autoPrintSecondCopy)}
              onChange={(e) => updateSetting('autoPrintSecondCopy', e.target.checked, 'تم تحديث خيار النسخة الإضافية.')}
              className="w-4 h-4 accent-teal-600 rounded"
            />
            <span>إرفاق تنبيه طباعة نسخة ثانية تلقائياً (نسخة العميل + نسخة الأرشيف)</span>
          </label>
        </ToolRowToggle>
      </div>
    );
  }

  // =========================================================================
  // SECTION 04: إدارة المخازن والأصناف (Tools 36 - 50)
  // =========================================================================
  return (
    <div className="space-y-3.5 text-xs">
      <ToolSectionHeader
        code="04"
        title="إعدادات إدارة المخازن والأصناف"
        subtitle="مراقبة النواقص، الباركود، الوحدات المتعددة، الأرشفة، وتعديل الأسعار الجماعي"
        range="36 – 50"
      />

      <ToolRowToggle
        num={36}
        title="تفعيل تنبيهات نقص المخزون الذكية"
        desc="متابعة الأصناف القريبة من النفاد داخل تبويب تنبيهات المخزون في قسم المخازن"
        checked={storeSettings.enableLowStockAlerts !== false}
        onChange={(v) => updateSetting('enableLowStockAlerts', v)}
        highlighted={highlightedTool === 36}
      />

      <ToolRowToggle
        num={37}
        title="تتبع تواريخ الإنتاج والصلاحية (Batch & Expiry)"
        desc="تفعيل تنبيهات التشغيلات والأغذية والأدوية القريبة من الانتهاء"
        checked={storeSettings.enableExpiryTracking !== false}
        onChange={(v) => updateSetting('enableExpiryTracking', v)}
        highlighted={highlightedTool === 37}
      >
        <div className="flex flex-wrap items-center gap-2">
          <label className="font-bold text-slate-600 dark:text-slate-300">
            تنبيه قبل الانتهاء بـ:
          </label>
          <select
            value={storeSettings.expiryAlertDays ?? 30}
            onChange={(e) =>
              updateSetting(
                'expiryAlertDays',
                parseInt(e.target.value, 10) || 30,
                'تم ضبط مهلة التنبيه قبل انتهاء الصلاحية.'
              )
            }
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold"
          >
            <option value={14}>14 يوماً</option>
            <option value={30}>30 يوماً (افتراضي)</option>
            <option value={60}>60 يوماً (شهرين)</option>
            <option value={90}>90 يوماً (3 أشهر)</option>
            <option value={180}>180 يوماً (6 أشهر)</option>
          </select>
        </div>
      </ToolRowToggle>

      <ToolRowField
        num={38}
        title="بادئة توليد الباركود التلقائي للأصناف الجديدة"
        desc="تُضاف تلقائياً في بداية كل رمز باركود يتم توليده للأصناف غير المرمزة"
        highlighted={highlightedTool === 38}
      >
        <input
          type="text"
          maxLength={6}
          value={storeSettings.barcodePrefix || '628'}
          onChange={(e) => updateSetting('barcodePrefix', e.target.value.replace(/\D/g, '') || '628')}
          className="w-36 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono font-bold text-center tabular-nums"
        />
      </ToolRowField>

      <ToolRowToggle
        num={39}
        title="تفعيل نظام وحدات القياس المتعددة (حبة / كرتون / درزن)"
        desc="حساب الكمية والتكلفة تلقائياً عند الشراء بالكرتون والبيع بالحبة"
        checked={storeSettings.enableMultiUnits !== false}
        onChange={(v) => updateSetting('enableMultiUnits', v)}
        highlighted={highlightedTool === 39}
      />

      <ToolRowToggle
        num={40}
        title="تفعيل التصنيفات الرئيسية والفرعية للأصناف"
        desc="إتاحة تقسيم الأصناف في مجموعات فرعية لتسهيل البحث والجرد"
        checked={storeSettings.enableSubCategories !== false}
        onChange={(v) => updateSetting('enableSubCategories', v)}
        highlighted={highlightedTool === 40}
      />

      <ToolRowToggle
        num={41}
        title="وضع الجرد السريع من الجوال وتحديث الأرصدة"
        desc="تمكين الجرد الفوري عبر مسح الباركود بكاميرا الهاتف داخل المستودع"
        checked={storeSettings.enableMobileQuickCount !== false}
        onChange={(v) => updateSetting('enableMobileQuickCount', v)}
        highlighted={highlightedTool === 41}
      />

      <ToolRowToggle
        num={42}
        title="منع تكرار اسم الصنف أو الباركود عند الإضافة"
        desc="التحقق المسبق عند حفظ صنف جديد لمنع تسجيل نفس الصنف مرتين"
        checked={storeSettings.preventDuplicateProduct !== false}
        onChange={(v) => updateSetting('preventDuplicateProduct', v)}
        highlighted={highlightedTool === 42}
      />

      <ToolRowToggle
        num={43}
        title="حساب تكلفة الشراء بالمتوسط المرجح تلقائياً"
        desc="دمج تكلفة المخزون السابق مع سعر الشراء الجديد لإعطاء أدق تكلفة للوحدة"
        checked={storeSettings.useWeightedAvgCost !== false}
        onChange={(v) => updateSetting('useWeightedAvgCost', v)}
        highlighted={highlightedTool === 43}
      />

      <ToolRowToggle
        num={44}
        title="إخفاء الأصناف الموقوفة من شاشات المبيعات"
        desc="حجب أي صنف حالته متوقفة من نتائج الاختيار في فواتير البيع ونقطة البيع"
        checked={storeSettings.hideInactiveProducts !== false}
        onChange={(v) => updateSetting('hideInactiveProducts', v)}
        highlighted={highlightedTool === 44}
      />

      <ToolRowToggle
        num={45}
        title="إظهار البطاقات المصغرة للأصناف في نقطة البيع"
        desc="عرض شبكة مرئية سريعة للأصناف الأكثر طلباً أثناء البيع الفوري"
        checked={storeSettings.enableProductThumbnails !== false}
        onChange={(v) => updateSetting('enableProductThumbnails', v)}
        highlighted={highlightedTool === 45}
      />

      <ToolRowToggle
        num={46}
        title="نظام تسعيرة العملاء (تجزئة / نصف جملة / جملة)"
        desc="تغيير سعر البيع تلقائياً في الفاتورة حسب الفئة السعرية المسجلة للعميل"
        checked={storeSettings.enableCustomerPriceTiers !== false}
        onChange={(v) => updateSetting('enableCustomerPriceTiers', v)}
        highlighted={highlightedTool === 46}
      />

      <ToolRowToggle
        num={47}
        title="أرشفة الأصناف المحذوفة مع إمكانية الاستعادة"
        desc="نقل الصنف المحذوف إلى أرشيف آمن بدلاً من مسحه نهائياً لإمكانية استعادته"
        checked={storeSettings.archiveDeletedProducts !== false}
        onChange={(v) => updateSetting('archiveDeletedProducts', v)}
        highlighted={highlightedTool === 47}
        badgeText={`${archivedProducts.length} مؤرشف`}
      >
        <button
          type="button"
          onClick={() => onOpenSettingsModal('archiveRestore')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-800 font-bold cursor-pointer"
        >
          <ArchiveRestore className="w-3.5 h-3.5" />
          <span>فتح سلة استعادة الأصناف ({archivedProducts.length})</span>
        </button>
      </ToolRowToggle>

      <ToolRowField
        num={48}
        title="أداة تعديل الأسعار الجماعي بنسبة مئوية (+/- %)"
        desc="رفع أو خفض أسعار جميع الأصناف بنسبة مئوية دفعة واحدة عند تغير الصرف أو السوق"
        highlighted={highlightedTool === 48}
        action={
          <button
            type="button"
            onClick={() => onOpenSettingsModal('bulkPrice')}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold cursor-pointer"
          >
            <Percent className="w-3.5 h-3.5" />
            <span>فتح أداة تعديل الأسعار</span>
          </button>
        }
      />

      <ToolRowToggle
        num={49}
        title="تتبع الأرقام التسلسلية للأجهزة (Serial Numbers / IMEI)"
        desc="إتاحة حقل الرقم التسلسلي في مبيعات الهواتف والأجهزة الإلكترونية"
        checked={Boolean(storeSettings.enableSerialNumbers)}
        onChange={(v) => updateSetting('enableSerialNumbers', v)}
        highlighted={highlightedTool === 49}
      />

      <ToolRowField
        num={50}
        title="تعيين المخزن الرئيسي الافتراضي للنظام"
        desc="المخزن المركزي المعتمد لعمليات الجرد العام والاستيراد والتوريد"
        highlighted={highlightedTool === 50}
      >
        <select
          value={storeSettings.mainWarehouseId || ''}
          onChange={(e) => updateSetting('mainWarehouseId', e.target.value, 'تم اعتماد المخزن الرئيسي للنظام.')}
          className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 font-bold"
        >
          <option value="">تلقائي (أول مستودع مسجل)</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.name} {w.isReadyGoods ? '· إنتاج تام' : ''}
            </option>
          ))}
        </select>
      </ToolRowField>
    </div>
  );
};
