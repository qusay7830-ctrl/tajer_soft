import React from 'react';
import {
  Store,
  FileText,
  Printer,
  Package,
  DollarSign,
  ShieldCheck,
  Bell,
  Wrench,
  Headphones,
  BookOpen,
  UserCog,
  Wifi,
  UserCircle2,
  ArchiveRestore,
  Building2,
  Briefcase,
  Sparkles,
} from 'lucide-react';

export type SettingsSectionId =
  | 'account_login'
  | 'ai_assistant'
  | 'backup_restore'
  | 'companies'
  | 'admin_center'
  | 'branches'
  | 'network_subscriptions'
  | 'identity'
  | 'invoices'
  | 'printing'
  | 'inventory'
  | 'accounting'
  | 'security'
  | 'notifications'
  | 'maintenance'
  | 'support'
  | 'guide';

export interface SettingsSectionMeta {
  id: SettingsSectionId;
  code: string;
  label: string;
  count: number | string;
  range: string;
  description: string;
  icon: React.ElementType;
}

export const SETTINGS_SECTIONS: SettingsSectionMeta[] = [
  {
    id: 'account_login',
    code: 'G',
    label: 'تسجيل الدخول (الحساب والمزامنة)',
    count: 'Google',
    range: 'حساب جوجل والسحابة',
    description: 'تسجيل الدخول بحساب Google، بطاقة الحساب والاشتراك، المزامنة السحابية اللحظية، والعمل دون إنترنت',
    icon: UserCircle2,
  },
  {
    id: 'ai_assistant',
    code: 'AI',
    label: 'الذكاء الاصطناعي ومساعد للتطبيق',
    count: 'Gemini',
    range: 'مساعد ذكي',
    description: 'المساعد الذكي لنظام تاجر سوفت، يفهم كل اللغات واللهجات، ويساعد في الحسابات والمخزون والشبكة والمبيعات',
    icon: Sparkles,
  },
  {
    id: 'backup_restore',
    code: 'B',
    label: 'النسخ الاحتياطي والاستعادة',
    count: 'سحابي',
    range: 'حفظ واستعادة',
    description: 'حفظ نسخة احتياطية إلى حساب Google السحابي، تصدير JSON، واستعادة البيانات بعد التأكيد',
    icon: ArchiveRestore,
  },
  {
    id: 'companies',
    code: 'CO',
    label: 'الشركات والنشاطات المستقلة',
    count: 'شركات',
    range: 'عزل البيانات',
    description: 'إدارة أكثر من شركة ونشاط تجاري ببيانات معزولة تماماً في المخزون والفواتير والسحابة',
    icon: Briefcase,
  },
  {
    id: 'admin_center',
    code: '00',
    label: 'مدير النظام والمستخدمين',
    count: 'إدارة',
    range: 'صلاحيات شاملة',
    description: 'صفحة مدير النظام الموحدة: إضافة المستخدمين وتعديل تفاصيل عملهم وصلاحياتهم والأمان والرقابة',
    icon: UserCog,
  },
  {
    id: 'branches',
    code: 'BR',
    label: 'إدارة الفروع والربط السحابي',
    count: 'فروع',
    range: 'تعدد الفروع',
    description: 'تأسيس الفروع وربطها بالسحابة الموحدة مع تخصيص المخزن والصندوق وصلاحيات المستخدمين لكل فرع',
    icon: Building2,
  },
  {
    id: 'identity',
    code: '01',
    label: 'الهوية والظهور العام',
    count: 10,
    range: '01 – 10',
    description: 'اسم المحل، التاجر، الشعار، الخطوط، الألوان، وأقسام الشاشة الرئيسية',
    icon: Store,
  },
  {
    id: 'invoices',
    code: '02',
    label: 'الفواتير والمبيعات والمشتريات',
    count: 15,
    range: '11 – 25',
    description: 'الترقيم، القيود المخزنية، الضرائب، الخصومات، المسودات، والتقريب',
    icon: FileText,
  },
  {
    id: 'printing',
    code: '03',
    label: 'الطباعة وتصدير الصور',
    count: 10,
    range: '26 – 35',
    description: 'مقاسات الورق، التصدير التلقائي PNG، طابعة البلوتوث وWiFi، ورمز QR',
    icon: Printer,
  },
  {
    id: 'inventory',
    code: '04',
    label: 'المخازن والأصناف',
    count: 15,
    range: '36 – 50',
    description: 'النواقص، الصلاحية، الباركود، الوحدات، الأرشفة، وتعديل الأسعار الجماعي',
    icon: Package,
  },
  {
    id: 'accounting',
    code: '05',
    label: 'الحسابات والعملات',
    count: 15,
    range: '51 – 65',
    description: 'العملة الأساسية، الصرف، الترحيل الآلي، شجرة الحسابات، والإقفال السنوي',
    icon: DollarSign,
  },
  {
    id: 'security',
    code: '06',
    label: 'الأمان والنسخ الاحتياطي',
    count: 15,
    range: '66 – 80',
    description: 'رمز PIN، البصمة، الصلاحيات، النسخ السحابي المشفر، ووضع الصيانة',
    icon: ShieldCheck,
  },
  {
    id: 'notifications',
    code: '07',
    label: 'الإشعارات والرسائل الذكية',
    count: 10,
    range: '81 – 90',
    description: 'رسائل واتساب الآلية، تنبيهات الديون، النغمات، والتقارير البريدية',
    icon: Bell,
  },
  {
    id: 'maintenance',
    code: '08',
    label: 'الصيانة والذكاء الميداني',
    count: 10,
    range: '91 – 100',
    description: 'فحص الروابط، قياس التخزين، الاستيراد Excel/CSV، الأداء، وضبط المصنع',
    icon: Wrench,
  },
  {
    id: 'support',
    code: '09',
    label: 'فريق الدعم',
    count: 'ذكي',
    range: 'محادثة ودعم فوري',
    description: 'محادثة مباشرة مع المساعد الذكي وخيارات التواصل مع فريق الدعم مع أزرار انتقال فورية',
    icon: Headphones,
  },
  {
    id: 'guide',
    code: '10',
    label: 'تعليمات النظام',
    count: 'دليل',
    range: 'الشرح الكامل',
    description: 'الدليل الشامل المكتوب لكل أقسام النظام ومميزاته مع أزرار انتقال داخل كل فقرة',
    icon: BookOpen,
  },
  {
    id: 'network_subscriptions',
    code: '11',
    label: 'الشبكة والاشتراكات',
    count: 'شبكة',
    range: 'واي فاي وسحابة',
    description: 'ربط الأجهزة عبر شبكة الواي فاي، والعمل من خارج المحل والبلد، وإدارة الاشتراكات بالعملات الثلاث',
    icon: Wifi,
  },
];

export interface SettingsToolIndexItem {
  num: number;
  section: SettingsSectionId;
  title: string;
  desc: string;
}

export const ALL_SETTINGS_TOOLS_INDEX: SettingsToolIndexItem[] = [
  // 1. الهوية والظهور العام للمتجر (1-10)
  { num: 1, section: 'identity', title: 'تعديل اسم المتجر والتاجر والشعار الرسمي', desc: 'تحديث الاسم التجاري واسم المالك ورفع شعار المحل للفواتير' },
  { num: 2, section: 'identity', title: 'العنوان ورقم الهاتف الأساسي والفرعي', desc: 'إدخال بيانات الموقع الجغرافي وأرقام التواصل الرسمية' },
  { num: 3, section: 'identity', title: 'الرقم الضريبي (VAT) والسجل التجاري (CR)', desc: 'تضمين البيانات الضريبية والقانونية في ترويسة الفاتورة الضريبية' },
  { num: 4, section: 'identity', title: 'تخصيص عبارات التذييل أسفل الفاتورة', desc: 'رسالة شكر العميل أو شروط الاسترجاع والضمان أسفل المطبوعات' },
  { num: 5, section: 'identity', title: 'اختيار لغة الواجهة والخطوط العربية المفضلة', desc: 'التبديل بين خطوط Cairo و IBM Plex و Tajawal ونمط اللغة' },
  { num: 6, section: 'identity', title: 'تفعيل الوضع الليلي (Dark Mode) والنهاري', desc: 'مظهر داكن مريح للعين أو نهاري عالي التباين مع الحفظ التلقائي' },
  { num: 7, section: 'identity', title: 'تخصيص ألوان التمييز والثيم العام للنظام', desc: 'اختيار اللون الرئيسي للمفاتيح والشعارات داخل النظام' },
  { num: 8, section: 'identity', title: 'تخصيص نمط الأيقونات والعناوين', desc: 'اختيار تصميم الأيقونات المزدوج أو الرفيع أو العريض' },
  { num: 9, section: 'identity', title: 'إظهار أو إخفاء شريط البداية السريع في الرئيسية', desc: 'التحكم بظهور بطاقة التأسيس الأولية في الصفحة الرئيسية' },
  { num: 10, section: 'identity', title: 'ترتيب وإخفاء أقسام الشاشة الرئيسية', desc: 'تحديد القوائم التي تظهر في لوحة العمليات المنظمة بالصفحة الرئيسية' },

  // 2. فواتير المبيعات والمشتريات (11-25)
  { num: 11, section: 'invoices', title: 'تنبيهات سقف الديون ومنع تجاوز الائتمان للعملاء', desc: 'فحص الحد الأقصى لمديونية العميل تلقائياً عند الحفظ الآجل' },
  { num: 12, section: 'invoices', title: 'ترقيم الفواتير التلقائي أو اليدوي', desc: 'توليد رقم متسلسل آلياً أو إتاحة الترقيم الدفتري اليدوي' },
  { num: 13, section: 'invoices', title: 'قفل البيع في المخزون الصفر (منع البيع بالسالب)', desc: 'حماية المخزن من خروج كميات غير متوفرة فعلياً' },
  { num: 14, section: 'invoices', title: 'إلزام إدخال اسم العميل في فواتير المبيعات', desc: 'عدم السماح بحفظ الفاتورة بدون تحديد العميل أو النقدي' },
  { num: 15, section: 'invoices', title: 'تنبيه أحمر فوري عند البيع بأقل من سعر التكلفة', desc: 'تحذير الكاشير لحظياً قبل البيع بخسارة مع خيار الاعتماد' },
  { num: 16, section: 'invoices', title: 'طريقة إدخال الخصم (مبلغ ثابت أو نسبة %)', desc: 'تحديد أسلوب احتساب خصم الفاتورة والأصناف الافتراضي' },
  { num: 17, section: 'invoices', title: 'تفعيل حقل المرجع الخارجي في الفواتير', desc: 'إظهار خانة رقم أمر الشراء أو الفاتورة الورقية المرجعية' },
  { num: 18, section: 'invoices', title: 'تفعيل حقل اسم البائع أو المندوب الميداني', desc: 'ربط الفواتير بالمندوب أو الموظف لاحتساب العمولات' },
  { num: 19, section: 'invoices', title: 'تحديد المخزن الافتراضي للفواتير الجديدة', desc: 'اختيار المستودع الذي يُحدد تلقائياً عند فتح أي فاتورة' },
  { num: 20, section: 'invoices', title: 'تفعيل ضريبة القيمة المضافة وتحديد نسبتها (%)', desc: 'إضافة نسبة الضريبة المئوية تلقائياً على صافي المبيعات' },
  { num: 21, section: 'invoices', title: 'السماح بتعديل السعر مباشرة داخل جدول الفاتورة', desc: 'إتاحة تغيير سعر الوحدة يدوياً أثناء تحرير الفاتورة' },
  { num: 22, section: 'invoices', title: 'نظام مسودات الفواتير وحفظ الفاتورة المعلقة', desc: 'حفظ الفواتير قيد التحرير للعودة إليها وإكمالها لاحقاً' },
  { num: 23, section: 'invoices', title: 'إظهار الرصيد السابق والذمة المالية للعميل', desc: 'عرض مديونية العميل السابقة والمتبقية في الفاتورة والمطبوعات' },
  { num: 24, section: 'invoices', title: 'التقريب النقدي التلقائي لإجماليات الفواتير', desc: 'تسهيل التعامل النقدي عبر تقريب كسور الإجمالي تلقائياً' },
  { num: 25, section: 'invoices', title: 'رسالة تأكيد ومراجعة قبل حفظ الفاتورة نهائياً', desc: 'طلب تأكيد خطوة الاعتماد لتفادي الحفظ بالخطأ' },

  // 3. الطباعة وتصدير الصور (26-35)
  { num: 26, section: 'printing', title: 'مقاس ورق الطباعة الافتراضي (80mm / 58mm / A4)', desc: 'اعتماد قالب الكاشير الحراري أو الورق الرسمي للفواتير' },
  { num: 27, section: 'printing', title: 'الحفظ التلقائي للفاتورة كصورة PNG عالية الدقة', desc: 'إبراز زر التصدير التلقائي كصورة للمعرض فور حفظ الفاتورة' },
  { num: 28, section: 'printing', title: 'طباعة باركود الصنف على أسطر الفاتورة', desc: 'إظهار رقم الباركود أسفل اسم كل منتج في الفاتورة المطبوعة' },
  { num: 29, section: 'printing', title: 'إعداد وإقران طابعة البلوتوث الحرارية (POS)', desc: 'اتصال مباشر بطابعات الإيصالات المحمولة واختبار الطباعة' },
  { num: 30, section: 'printing', title: 'إعداد طابعة الشبكة WiFi / LAN (IP & Port)', desc: 'ضبط عنوان IP ومنفذ 9100 لطابعات الكاشير الشبكية' },
  { num: 31, section: 'printing', title: 'زر المشاركة الفورية عبر واتساب بضغطة واحدة', desc: 'إرسال صورة الفاتورة أو تفاصيلها للعميل مباشرة بعد الحفظ' },
  { num: 32, section: 'printing', title: 'حجم خط الطباعة في الإيصالات والتقارير', desc: 'التحكم بحجم النصوص والأرقام (صغير / متوسط / كبير)' },
  { num: 33, section: 'printing', title: 'ضبط هوامش صفحة الطباعة بالمليمتر (mm)', desc: 'تعديل المسافة البيضاء المحيطة بنموذج الفاتورة عند الطباعة' },
  { num: 34, section: 'printing', title: 'تضمين رمز الاستجابة السريع QR في الفاتورة', desc: 'إضافة رمز الفاتورة الضريبية الإلكترونية في أسفل الصفحة' },
  { num: 35, section: 'printing', title: 'طباعة نسخة إضافية + المعاينة الدائمة قبل الطباعة', desc: 'فتح نافذة المعاينة عند الحفظ وخيار طباعة نسختين تلقائياً' },

  // 4. إدارة المخازن والأصناف (36-50)
  { num: 36, section: 'inventory', title: 'تفعيل تنبيهات نقص المخزون الذكية في الرئيسية', desc: 'إظهار لوحة مراقبة الأصناف التي بلغت حد الأمان الأدنى' },
  { num: 37, section: 'inventory', title: 'تتبع تواريخ الإنتاج والصلاحية للأصناف الحساسة', desc: 'إلزام وتفعيل حقول التشغيلات وتاريخ الانتهاء للأغذية والأدوية' },
  { num: 38, section: 'inventory', title: 'بادئة توليد الباركود التلقائي للأصناف الجديدة', desc: 'تحديد الأرقام الافتتاحية (مثل 628) عند توليد باركود جديد' },
  { num: 39, section: 'inventory', title: 'نظام وحدات القياس المتعددة (حبة / كرتون / درزن)', desc: 'التحويل التلقائي للكميات والتكلفة بين الوحدات الكبرى والصغرى' },
  { num: 40, section: 'inventory', title: 'تفعيل التصنيفات الرئيسية والفرعية للمنتجات', desc: 'تنظيم دليل الأصناف في فئات ومجموعات متدرجة' },
  { num: 41, section: 'inventory', title: 'وضع الجرد السريع من الجوال عبر الكاميرا', desc: 'تسريع تعديل كميات المخزن بمسح الباركود المتواصل' },
  { num: 42, section: 'inventory', title: 'منع تكرار اسم الصنف أو الباركود عند التأسيس', desc: 'حماية الدليل من تسجيل نفس المنتج أو الكود مرتين بالخطأ' },
  { num: 43, section: 'inventory', title: 'حساب تكلفة الشراء بنظام المتوسط المرجح آلياً', desc: 'تحديث تكلفة الصنف تلقائياً بدمج كمية وتكلفة المخزون السابق مع الجديد' },
  { num: 44, section: 'inventory', title: 'إخفاء الأصناف الموقوفة من شاشات المبيعات', desc: 'منع ظهور أو اختيار الأصناف التي تم إيقاف بيعها مؤقتاً' },
  { num: 45, section: 'inventory', title: 'إظهار البطاقات المصغرة للأصناف في نقطة البيع', desc: 'عرض بطاقات سريعة بألوان وتمييز بصري واضح للكاشير' },
  { num: 46, section: 'inventory', title: 'نظام تسعيرة العملاء (جملة / نصف جملة / تجزئة)', desc: 'اختيار سعر الصنف آلياً حسب فئة السعر المعرفة في بطاقة العميل' },
  { num: 47, section: 'inventory', title: 'أرشفة الأصناف المحذوفة وإمكانية استعادتها', desc: 'حفظ سلة أرشيف آمنة للأصناف المحذوفة لاسترجاعها عند الحاجة' },
  { num: 48, section: 'inventory', title: 'أداة تعديل الأسعار الجماعي بنسبة مئوية (+/- %)', desc: 'رفع أو خفض أسعار البيع أو الجملة أو التكلفة لكافة الأصناف دفعة واحدة' },
  { num: 49, section: 'inventory', title: 'تتبع الأرقام التسلسلية للأجهزة (Serial Numbers)', desc: 'تسجيل الرقم التسلسلي IMEI/SN لكل قطعة إلكترونية مباعة' },
  { num: 50, section: 'inventory', title: 'تعيين المخزن الرئيسي الافتراضي للنظام', desc: 'تحديد المستودع المركزي لإيداع المشتريات والمرتجعات تلقائياً' },

  // 5. الحسابات والعملات (51-65)
  { num: 51, section: 'accounting', title: 'اعتماد العملة الافتراضية الأساسية للنظام', desc: 'التبديل بين الريال اليمني والسعودي والدولار كعملة رئيسية' },
  { num: 52, section: 'accounting', title: 'تفعيل نظام العملات المتعددة في الفواتير والسندات', desc: 'السماح بإصدار المعاملات بعملات مختلفة مع تحويل فوري لليمني' },
  { num: 53, section: 'accounting', title: 'إدارة العملات وتحديث أسعار الصرف والشراء والبيع', desc: 'جدول مباشر لإضافة العملات وتعديل أسعار الصرف المعتمدة' },
  { num: 54, section: 'accounting', title: 'ترحيل القيود المحاسبية التلقائي (Auto-Posting)', desc: 'إنشاء قيد مزدوج آلياً عند حفظ كل فاتورة مبيعات أو مشتريات' },
  { num: 55, section: 'accounting', title: 'احتساب فروقات أسعار الصرف وأرباح العملات', desc: 'تسجيل الفروقات الناتجة عن تغير الصرف بين تاريخ الفاتورة والسداد' },
  { num: 56, section: 'accounting', title: 'إدارة شجرة ودليل الحسابات المحاسبي', desc: 'فتح الشجرة المحاسبية الشاملة (أصول، التزامات، إيرادات، مصروفات)' },
  { num: 57, section: 'accounting', title: 'إظهار صافي ربح الفاتورة المباشر أثناء البيع', desc: 'عرض هامش الربح الفوري للكاشير أو المدير في شاشة المبيعات' },
  { num: 58, section: 'accounting', title: 'التسوية التلقائية لكسور العملات والتقريب', desc: 'معالجة الكسور الدقيقة في العملات الأجنبية ضمن حساب التسوية' },
  { num: 59, section: 'accounting', title: 'تقييد سندات الصرف والقبض النقدية حسب الصلاحية', desc: 'حصر تحرير واعتماد السندات المالية بالمحاسب ومدير النظام' },
  { num: 60, section: 'accounting', title: 'تقارير الخزينة المفصلة بالعملات الثلاث', desc: 'فصل أرصدة الصندوق لكل من اليمني والسعودي والدولار في كشوفات الخزينة' },
  { num: 61, section: 'accounting', title: 'معالج الإقفال السنوي وترحيل الأرباح المحتجزة', desc: 'أداة ترحيل أرصدة نهاية السنة المالية وإغلاق الحسابات الختامية' },
  { num: 62, section: 'accounting', title: 'تنبيه تجاوز الحد الأدنى للسيولة في الخزينة', desc: 'إصدار تنبيه مالي عندما ينخفض رصيد النقدية عن الحد المحدد' },
  { num: 63, section: 'accounting', title: 'شاشة تسوية أرصدة العملاء والموردين (بقيد رسمي)', desc: 'مطابقة الأرصدة وإقفال الفروقات البسيطة بقيد محاسبي معتمد' },
  { num: 64, section: 'accounting', title: 'تفعيل المسح السريع بالباركود في الفواتير والصناديق', desc: 'استخدام كاميرا الجوال أو قارئ الليزر في إدخال الأصناف والمراجعة' },
  { num: 65, section: 'accounting', title: 'أرشفة الحسابات الخاملة/المحذوفة واستعادتها', desc: 'حفظ الحسابات المحذوفة في أرشيف آمن مع إمكانية استرجاعها' },

  // 6. الأمان والصلاحيات والنسخ الاحتياطي (66-80)
  { num: 66, section: 'security', title: 'نظام القفل برمز PIN والحماية الحصرية للمدير', desc: 'تفعيل شاشة القفل وتخصيص رمز دخول لكل دور وظيفي' },
  { num: 67, section: 'security', title: 'القفل التلقائي عند الخمول وعدم النشاط', desc: 'قفل النظام آلياً بعد مرور دقائق محددة من عدم التفاعل' },
  { num: 68, section: 'security', title: 'فتح القفل ببصمة الإصبع الحيوية (WebAuthn)', desc: 'دعم البصمة وقفل الجهاز لفتح النظام بسرعة وأمان' },
  { num: 69, section: 'security', title: 'مصفوفة الصلاحيات وتبديل الموظفين (RBAC)', desc: 'منح أو حجب صلاحيات الفواتير والأسعار والتقارير لكل دور' },
  { num: 70, section: 'security', title: 'النسخ الاحتياطي التلقائي اليومي والنسخ السريع للهاتف', desc: 'حماية مستمرة وحفظ نسخة .json في الهاتف بضغطة واحدة' },
  { num: 71, section: 'security', title: 'إعداد المزامنة السحابية وبوت التلجرام للنسخ', desc: 'الربط مع حساب جوجل السحابي أو إعداد معرف بوت تيليجرام للنسخ' },
  { num: 72, section: 'security', title: 'نقاط الاستعادة التلقائية (IndexedDB Snapshots)', desc: 'إدارة لقطات الحالة المخزنة محلياً والاسترجاع الفوري عند الخطأ' },
  { num: 73, section: 'security', title: 'استعادة قاعدة البيانات من ملف وتهيئة البداية النظيفة', desc: 'استيراد نسخة JSON كاملة أو تفريغ قاعدة البيانات لبدء جديد' },
  { num: 74, section: 'security', title: 'تشفير ملفات النسخ الاحتياطي المصدرة محلياً', desc: 'تغليف وتشفير بيانات ملف النسخة الاحتياطية لحمايتها من القراءة العشوائية' },
  { num: 75, section: 'security', title: 'القفل التلقائي عند مغادرة أو إخفاء التطبيق', desc: 'طلب رمز PIN مجدداً بمجرد إغلاق تبويب التطبيق أو تصغيره' },
  { num: 76, section: 'security', title: 'وضع الخصوصية وإخفاء الأرقام المالية الحساسة', desc: 'حماية الشاشة من المتطفلين ومنع تحديد ونسخ النصوص المالية' },
  { num: 77, section: 'security', title: 'رصد محاولات إدخال رمز PIN الخاطئة وتنبيه المدير', desc: 'توثيق أي محاولة دخول غير مصرح بها في سجل المراقبة الأمني' },
  { num: 78, section: 'security', title: 'تصدير تقرير الأمان والمراجعة السري الكامل', desc: 'حفظ ملف سري يشمل سجل النشاطات ومصفوفة الصلاحيات وفحص الجداول' },
  { num: 79, section: 'security', title: 'إدارة سجل النشاطات والرقابة غير القابل للتعديل', desc: 'تتبع عمليات الحذف وتعديل الأسعار والبيع تحت التكلفة' },
  { num: 80, section: 'security', title: 'وضع الصيانة المؤقت لقفل العمليات الحساسة', desc: 'إظهار تنبيه صيانة أعلى الشاشة أثناء إجراء الجرد أو المراجعة' },

  // 7. الإشعارات والرسائل الذكية (81-90)
  { num: 81, section: 'notifications', title: 'الإرسال التلقائي لإشعار واتساب عند حفظ السندات', desc: 'تجهيز وفتح رسالة تأكيد استلام/صرف مبلغ للعميل أو المورد' },
  { num: 82, section: 'notifications', title: 'جدولة إرسال كشوفات الحساب الدورية', desc: 'تحديد دورية تذكير أسبوعية أو شهرية لكشوفات العملاء' },
  { num: 83, section: 'notifications', title: 'تنبيهات استحقاق الديون والذمم المتأخرة', desc: 'رصد الفواتير الآجلة التي تجاوزت مدة الاستحقاق المحددة بالأيام' },
  { num: 84, section: 'notifications', title: 'إشعار فوري عند اعتماد توريدات ومشتريات جديدة', desc: 'تنبيه موظف المستودع بوصول بضاعة جديدة للمخازن' },
  { num: 85, section: 'notifications', title: 'تخصيص رسالة الترحيب بالعملاء الجدد', desc: 'قالب نصي جاهز يُرسل عبر واتساب للعميل عند تسجيله لأول مرة' },
  { num: 86, section: 'notifications', title: 'تشغيل صوت التأكيد عند مسح الباركود', desc: 'نغمة واضحة فور قراءة كل صنف بالكاميرا أو القارئ' },
  { num: 87, section: 'notifications', title: 'اختيار نغمة التنبيهات ومعاينة الصوت مباشرة', desc: 'التبديل بين نغمات Chime و Beep و Soft مع زر تشغيل تجريبي' },
  { num: 88, section: 'notifications', title: 'تنبيه الصباح عند انخفاض السيولة النقدية', desc: 'إشعار تذكيري يومي في حالة تدني رصيد الصندوق الافتتاحي' },
  { num: 89, section: 'notifications', title: 'تقرير ملخص المبيعات والأرباح اليومي بالبريد', desc: 'ضبط البريد الإلكتروني المخصص لاستلام خلاصة نهاية اليوم' },
  { num: 90, section: 'notifications', title: 'التحكم بظهور التنبيهات السريعة المنبثقة (Toast)', desc: 'تفعيل أو كتم إشعارات التأكيد العائمة أسفل الشاشة' },
  { num: 101, section: 'notifications', title: 'إشعارات الخلفية عند إضافة الأسناد بأيقونة تاجر سوفت الأصلية', desc: 'إشعارات نظام تظهر في الخلفية فور إضافة سند قبض أو صرف أو قيد يومي أو تحويل' },

  // 8. أدوات الصيانة الشاملة والذكاء الميداني (91-100)
  { num: 91, section: 'maintenance', title: 'فحص وإصلاح سلامة الروابط العلائقية للبيانات', desc: 'معالجة أي فاتورة أو صنف يشير إلى مستودع محذوف وتوثيق النتيجة' },
  { num: 92, section: 'maintenance', title: 'قياس حجم قاعدة البيانات ومساحة التخزين المحلية', desc: 'عرض تفصيلي لحجم المساحة المستهلكة وعدد المفاتيح المحفوظة' },
  { num: 93, section: 'maintenance', title: 'إعادة احتساب ومطابقة كافة أرصدة المخازن والحسابات', desc: 'حساب كميات وقيم المستودعات ومطابقة كافة الأرصدة الفعلية' },
  { num: 94, section: 'maintenance', title: 'ضغط نقاط الاستعادة وتنظيف الذاكرة المؤقتة', desc: 'حذف ملفات الكاش المؤقتة واللقطات المتراكمة لتسريع النظام' },
  { num: 95, section: 'maintenance', title: 'تصدير جميع بيانات النظام بصيغة Excel / CSV', desc: 'تنزيل جدول شامل للأصناف، العملاء، الفواتير، السندات، والخزائن' },
  { num: 96, section: 'maintenance', title: 'الاستيراد الجماعي للأصناف والعملاء من CSV/Excel', desc: 'رفع أو لصق قائمة طويلة من الأصناف أو العملاء وتأسيسها بضغطة واحدة' },
  { num: 97, section: 'maintenance', title: 'اختبار سرعة الاستجابة ومعايرة أداء النظام', desc: 'قياس سرعة القراءة والكتابة وحسابات الفواتير بالملي ثانية' },
  { num: 98, section: 'maintenance', title: 'الدليل الإرشادي واختصارات العمل التفاعلية', desc: 'مرجع شامل لخطوات التشغيل والطباعة وإدارة المخازن والنسخ' },
  { num: 99, section: 'maintenance', title: 'سجل تشخيص الأخطاء البرمجية والتقنية (Error Log)', desc: 'مراقبة وتفريغ سجل الأخطاء التقنية لضمان استقرار التطبيق' },
  { num: 100, section: 'maintenance', title: 'إعادة ضبط المصنع الشامل (Factory Reset)', desc: 'تصفير كافة البيانات والإعدادات والرموز والعودة لحالة التثبيت الأولى' },
];

export const ToolSectionHeader: React.FC<{
  code: string;
  title: string;
  subtitle: string;
  range: string;
}> = ({ code, title, subtitle, range }) => (
  <div className="border-b border-slate-100 dark:border-slate-800 pb-3.5 flex flex-wrap items-center justify-between gap-2">
    <div>
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs font-black text-teal-600 dark:text-teal-400 tabular-nums">
          #{code}
        </span>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">{title}</h2>
      </div>
      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</p>
    </div>
    <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400 tabular-nums">
      الأدوات {range}
    </span>
  </div>
);

export const ToolRowToggle: React.FC<{
  num: number;
  title: string;
  desc: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
  highlighted?: boolean;
  badgeText?: string;
  children?: React.ReactNode;
}> = ({
  num,
  title,
  desc,
  checked,
  onChange,
  disabled = false,
  highlighted = false,
  badgeText,
  children,
}) => (
  <div
    id={`setting-tool-${num}`}
    className={`p-3.5 rounded-xl border transition-colors ${
      highlighted
        ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/25 ring-2 ring-teal-500/20'
        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50'
    }`}
  >
    <div className="flex items-start justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0">
        <span className="font-mono text-[11px] font-black text-teal-600 dark:text-teal-400 tabular-nums mt-0.5 shrink-0">
          {String(num).padStart(2, '0')}.
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-900 dark:text-white">{title}</span>
            {badgeText && (
              <span className="text-[10px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                · {badgeText}
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {desc}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
          checked ? 'bg-teal-600' : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
            checked ? '-translate-x-6' : '-translate-x-1'
          }`}
        />
      </button>
    </div>

    {children && (
      <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">{children}</div>
    )}
  </div>
);

export const ToolRowField: React.FC<{
  num: number;
  title: string;
  desc: string;
  highlighted?: boolean;
  action?: React.ReactNode;
  children?: React.ReactNode;
}> = ({ num, title, desc, highlighted = false, action, children }) => (
  <div
    id={`setting-tool-${num}`}
    className={`p-3.5 rounded-xl border transition-colors ${
      highlighted
        ? 'border-teal-500 bg-teal-50/40 dark:bg-teal-950/25 ring-2 ring-teal-500/20'
        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50'
    }`}
  >
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2.5 min-w-0 flex-1">
        <span className="font-mono text-[11px] font-black text-teal-600 dark:text-teal-400 tabular-nums mt-0.5 shrink-0">
          {String(num).padStart(2, '0')}.
        </span>
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 dark:text-white">{title}</div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
            {desc}
          </p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
    {children && <div className="mt-3">{children}</div>}
  </div>
);
