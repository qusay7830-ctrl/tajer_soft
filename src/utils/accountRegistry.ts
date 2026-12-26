/**
 * نظام إدارة وعزل الحسابات في تاجر سوفت
 * Tajer Soft Multi-Account & Storage Isolation System
 * 
 * يضمن عزل التخزين بالكامل لكل حساب:
 * - مفاتيح localStorage معزولة بصيغة: `tajer_db_<accountId>_*`
 * - قواعد بيانات IndexedDB معزولة بصيغة: `tajer_db_<accountId>_relational`
 * - سجل مساعد الأعمال وإعدادات الذكاء الاصطناعي معزولة لكل حساب
 * - إعادة تهيئة كاملة ونظيفة (Clean State Reload) عند التبديل
 */

export interface AppAccountProfile {
  id: string; // 'default' أو معرّف فريد 'acc_<timestamp>' أو 'acc_google_<uid>'
  name: string; // اسم الحساب أو المنشأة
  email?: string;
  photoURL?: string;
  provider: 'local' | 'google' | 'facebook';
  createdAt: string;
  lastActiveAt: string;
  isDefault?: boolean;
  color?: string; // لون مميز للشارة
}

export const ACTIVE_ACCOUNT_STORAGE_KEY = 'tajer_active_account_id';
export const ACCOUNTS_REGISTRY_STORAGE_KEY = 'tajer_accounts_registry_v1';
export const LEGACY_STORAGE_PREFIX = 'tajer_soft_db_v1';

const DEFAULT_ACCOUNT: AppAccountProfile = {
  id: 'default',
  name: 'الحساب الرئيسي (المتجر)',
  provider: 'local',
  createdAt: new Date().toISOString(),
  lastActiveAt: new Date().toISOString(),
  isDefault: true,
  color: 'emerald',
};

/**
 * جلب معرّف الحساب النشط حالياً مع ضمان ثباته التام في localStorage
 */
export function getActiveAccountId(): string {
  if (typeof window === 'undefined') return 'default';
  try {
    const saved = localStorage.getItem(ACTIVE_ACCOUNT_STORAGE_KEY);
    if (saved && saved.trim()) {
      return saved.trim();
    }
    // تثبيت دائم لمعرف الحساب النشط لمنع رجوعه لأي قيمة عشوائية
    localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, 'default');
    return 'default';
  } catch {
    return 'default';
  }
}

/**
 * استخراج بادئة التخزين المعزولة للحساب المحدد أو النشط
 * مثال: tajer_db_default أو tajer_db_acc_google_123
 */
export function getScopedStorageKey(accountId?: string): string {
  const id = (accountId && accountId.trim()) || getActiveAccountId();
  return `tajer_db_${id}`;
}

/**
 * جلب قائمة كافة الحسابات المسجلة
 */
export function getAccountsRegistry(): AppAccountProfile[] {
  if (typeof window === 'undefined') return [DEFAULT_ACCOUNT];
  try {
    const raw = localStorage.getItem(ACCOUNTS_REGISTRY_STORAGE_KEY);
    if (raw) {
      const list: AppAccountProfile[] = JSON.parse(raw);
      if (Array.isArray(list) && list.length > 0) {
        return list;
      }
    }
  } catch {
    // ignore parse error
  }
  // تثبيت الحساب الافتراضي في السجل
  try {
    localStorage.setItem(ACCOUNTS_REGISTRY_STORAGE_KEY, JSON.stringify([DEFAULT_ACCOUNT]));
  } catch {}
  return [DEFAULT_ACCOUNT];
}

/**
 * حفظ قائمة الحسابات في السجل
 */
export function saveAccountsRegistry(list: AppAccountProfile[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(ACCOUNTS_REGISTRY_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.error('Failed to save accounts registry:', err);
  }
}

/**
 * جلب بيانات الحساب النشط حالياً بالكامل مع تسجيله تلقائياً إذا لم يكن موجوداً
 */
export function getActiveAccountProfile(): AppAccountProfile {
  const activeId = getActiveAccountId();
  const list = getAccountsRegistry();
  const found = list.find((acc) => acc.id === activeId);
  if (found) return found;

  const newProfile: AppAccountProfile = {
    id: activeId,
    name: activeId === 'default' ? 'الحساب الرئيسي (المتجر)' : `حساب (${activeId})`,
    provider: 'local',
    createdAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
    isDefault: activeId === 'default',
    color: 'emerald',
  };
  saveAccountsRegistry([...list, newProfile]);
  return newProfile;
}

/**
 * ترحيل البيانات القديمة تلقائياً إلى الحساب الافتراضي (default) لضمان عدم فقدان بيانات المستخدم السابقة
 */
export function migrateLegacyDataToDefaultAccountIfNeeded(): void {
  if (typeof window === 'undefined') return;
  try {
    const migrationDone = localStorage.getItem('tajer_account_isolation_migrated_v1');
    if (migrationDone) return;

    // فحص ما إذا كان هناك بيانات سابقة بالنظام القديم
    const hasLegacyStore = localStorage.getItem(`${LEGACY_STORAGE_PREFIX}_store_settings`);
    const hasLegacyInvoices = localStorage.getItem(`${LEGACY_STORAGE_PREFIX}_invoices`);
    const hasLegacyProducts = localStorage.getItem(`${LEGACY_STORAGE_PREFIX}_products`);

    if (hasLegacyStore || hasLegacyInvoices || hasLegacyProducts) {
      const targetPrefix = getScopedStorageKey('default');

      // ترحيل كل المفاتيح القديمة إلى الحساب الافتراضي
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith(LEGACY_STORAGE_PREFIX)) {
          const subKey = key.slice(LEGACY_STORAGE_PREFIX.length);
          const val = localStorage.getItem(key);
          if (val !== null) {
            localStorage.setItem(`${targetPrefix}${subKey}`, val);
          }
        }
      }

      // ترحيل سجل الذكاء الاصطناعي القديم
      const oldAiChat = localStorage.getItem('tajer_ai_chat_history_v1');
      if (oldAiChat) {
        localStorage.setItem(`${targetPrefix}_ai_chat_history_v1`, oldAiChat);
      }
      const oldAiGallery = localStorage.getItem('tajer_ai_media_gallery_v1');
      if (oldAiGallery) {
        localStorage.setItem(`${targetPrefix}_ai_media_gallery_v1`, oldAiGallery);
      }
    }

    localStorage.setItem('tajer_account_isolation_migrated_v1', '1');
  } catch (err) {
    console.warn('Migration warning:', err);
  }
}

/**
 * تسجيل أو تحديث حساب في السجل
 */
export function registerOrUpdateAccount(
  account: Partial<AppAccountProfile> & { id: string; name: string }
): AppAccountProfile {
  const list = getAccountsRegistry();
  const existingIdx = list.findIndex((a) => a.id === account.id);

  const updatedAccount: AppAccountProfile = {
    id: account.id,
    name: account.name.trim() || 'حساب بدون اسم',
    email: account.email,
    photoURL: account.photoURL,
    provider: account.provider || 'local',
    createdAt: existingIdx >= 0 ? list[existingIdx].createdAt : new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
    isDefault: account.isDefault ?? (existingIdx >= 0 ? list[existingIdx].isDefault : false),
    color: account.color || (existingIdx >= 0 ? list[existingIdx].color : 'blue'),
  };

  let nextList: AppAccountProfile[];
  if (existingIdx >= 0) {
    nextList = [...list];
    nextList[existingIdx] = { ...list[existingIdx], ...updatedAccount };
  } else {
    nextList = [...list, updatedAccount];
  }

  saveAccountsRegistry(nextList);
  return updatedAccount;
}

/**
 * إنشاء حساب جديد معزول تماماً
 */
export function createNewAccount(params: {
  name: string;
  provider?: 'local' | 'google' | 'facebook';
  email?: string;
  photoURL?: string;
  id?: string;
  color?: string;
}): AppAccountProfile {
  const id =
    params.id ||
    (params.provider === 'google' && params.email
      ? `acc_google_${params.email.replace(/[^a-zA-Z0-9]/g, '_')}`
      : `acc_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);

  const colors = ['emerald', 'blue', 'indigo', 'purple', 'teal', 'amber'];
  const assignedColor = params.color || colors[Math.floor(Math.random() * colors.length)];

  const newAccount: AppAccountProfile = {
    id,
    name: params.name.trim() || (params.provider === 'google' ? 'حساب Google' : 'حساب جديد'),
    email: params.email,
    photoURL: params.photoURL,
    provider: params.provider || 'local',
    createdAt: new Date().toISOString(),
    lastActiveAt: new Date().toISOString(),
    isDefault: false,
    color: assignedColor,
  };

  const list = getAccountsRegistry();
  // التأكد من عدم التكرار
  const filtered = list.filter((a) => a.id !== id);
  const nextList = [...filtered, newAccount];
  saveAccountsRegistry(nextList);

  return newAccount;
}

/**
 * حذف حساب وكافة بياناته المعزولة بالكامل
 */
export function deleteAccountDataAndRegistry(accountId: string): { ok: boolean; message: string } {
  if (typeof window === 'undefined') return { ok: false, message: 'بيئة غير صالحة' };
  if (accountId === 'default') {
    return { ok: false, message: 'لا يمكن حذف الحساب الرئيسي الافتراضي للنظام' };
  }

  try {
    const list = getAccountsRegistry();
    const target = list.find((a) => a.id === accountId);
    if (!target) {
      return { ok: false, message: 'الحساب غير موجود في السجل' };
    }

    // 1. حذف جميع مفاتيح localStorage التابعة لهذا الحساب
    const prefix = getScopedStorageKey(accountId);
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith(prefix)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => localStorage.removeItem(k));

    // 2. محاولة حذف قاعدة بيانات IndexedDB المعزولة التابعة للحساب
    if (typeof indexedDB !== 'undefined') {
      try {
        indexedDB.deleteDatabase(`${prefix}_relational`);
      } catch {
        // ignore
      }
    }

    // 3. إزالة الحساب من السجل
    const nextList = list.filter((a) => a.id !== accountId);
    saveAccountsRegistry(nextList);

    // 4. إذا كان الحساب المحذوف هو النشط، أعد تعيين الحساب النشط إلى الافتراضي
    const currentActive = getActiveAccountId();
    if (currentActive === accountId) {
      localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, 'default');
    }

    return { ok: true, message: `تم حذف الحساب (${target.name}) وجميع بياناته المعزولة بنجاح.` };
  } catch (err: any) {
    return { ok: false, message: err?.message || 'تعذر إتمام حذف الحساب' };
  }
}

/**
 * تنفيذ تبديل نظيف للحساب مع إعادة تشغيل كاملة من الصفر (Clean State Reload)
 * يحفظ حالة الحساب السابق أولاً، ثم يفرغ ذاكرة التخزين المؤقت، ويعين المعرف الجديد،
 * ويعيد تحميل الصفحة ليبدأ React وAppProvider من الصفر.
 */
export function executeCleanAccountSwitch(targetAccountId: string): void {
  if (typeof window === 'undefined') return;

  try {
    // 1. تعيين معرّف الحساب النشط الجديد
    localStorage.setItem(ACTIVE_ACCOUNT_STORAGE_KEY, targetAccountId);

    // 2. تحديث وقت آخر نشاط للحساب
    const list = getAccountsRegistry();
    const updated = list.map((acc) =>
      acc.id === targetAccountId
        ? { ...acc, lastActiveAt: new Date().toISOString() }
        : acc
    );
    saveAccountsRegistry(updated);

    // 3. تفريغ الذاكرة المؤقتة للجلسة (sessionStorage)
    try {
      sessionStorage.clear();
    } catch {
      // ignore
    }

    // 4. إظهار مؤشر تبديل في الصفحة مباشرة قبل إعادة التحميل
    const overlay = document.createElement('div');
    overlay.id = 'tajer-account-switch-overlay';
    overlay.style.position = 'fixed';
    overlay.style.inset = '0';
    overlay.style.zIndex = '999999';
    overlay.style.background = '#004D40';
    overlay.style.color = '#FFFFFF';
    overlay.style.display = 'flex';
    overlay.style.flexDirection = 'column';
    overlay.style.alignItems = 'center';
    overlay.style.justifyContent = 'center';
    overlay.style.fontFamily = 'Cairo, sans-serif';
    overlay.style.direction = 'rtl';
    overlay.style.padding = '20px';
    overlay.style.textAlign = 'center';

    overlay.innerHTML = `
      <div style="background: rgba(255,255,255,0.1); border-radius: 24px; padding: 32px; max-width: 380px; width: 100%; box-shadow: 0 20px 40px rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.2);">
        <div style="width: 56px; height: 56px; border-radius: 50%; border: 4px solid rgba(255,255,255,0.3); border-top-color: #4DB6AC; animation: spin 0.8s linear infinite; margin: 0 auto 20px;"></div>
        <h2 style="font-size: 18px; font-weight: 900; margin: 0 0 8px;">جارٍ تبديل الحساب وتهيئة النظام...</h2>
        <p style="font-size: 13px; color: #E0F2F1; margin: 0; line-height: 1.6;">يتم الآن عزل الذاكرة وبدء تشغيل التطبيق من الصفر ببيانات الحساب الجديد.</p>
      </div>
      <style>
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      </style>
    `;
    document.body.appendChild(overlay);

    // 5. إعادة تحميل كاملة من الرابط الأساسي لبدء كل السياقات من الصفر
    setTimeout(() => {
      window.location.replace(window.location.pathname);
    }, 150);
  } catch (err) {
    console.error('Switch error:', err);
    window.location.reload();
  }
}
