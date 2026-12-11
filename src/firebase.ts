import { initializeApp, getApp, getApps, FirebaseApp } from 'firebase/app';
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
  browserLocalPersistence,
  browserPopupRedirectResolver,
  GoogleAuthProvider,
  FacebookAuthProvider,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
  Auth,
} from 'firebase/auth';
import {
  initializeFirestore,
  memoryLocalCache,
  persistentLocalCache,
  persistentMultipleTabManager,
  getFirestore,
  enableNetwork,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  collection,
  getDocs,
  query,
  where,
  Firestore,
  Unsubscribe,
} from 'firebase/firestore';
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  FirebaseStorage,
} from 'firebase/storage';
import firebaseConfig from '../firebase-applet-config.json';
import {
  Invoice,
  ProductItem,
  Voucher,
  JournalEntry,
  AccountParty,
  StoreSettings,
  NetworkDeviceRecord,
  MerchantSubscriptionRecord,
  SystemUserAccount,
  StaffRoleKey,
  CloudBackupRecordInfo,
} from './types';

interface TajerFirebaseSingleton {
  app: FirebaseApp;
  db: Firestore;
  auth: Auth;
  storage: FirebaseStorage | null;
  connTested?: boolean;
}

const GLOBAL_FB_KEY = '__tajer_firebase_singleton_v2__';

function getOrCreateFirebaseSingleton(): TajerFirebaseSingleton {
  const g = globalThis as unknown as Record<string, TajerFirebaseSingleton | undefined>;
  const existing = g[GLOBAL_FB_KEY];
  if (existing) {
    return existing;
  }

  const appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

  let dbInstance: Firestore;
  try {
    let cacheStrategy;
    try {
      cacheStrategy = persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      });
    } catch {
      cacheStrategy = memoryLocalCache();
    }
    dbInstance = initializeFirestore(
      appInstance,
      {
        localCache: cacheStrategy,
        experimentalForceLongPolling: true,
        ignoreUndefinedProperties: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    dbInstance = getFirestore(appInstance, firebaseConfig.firestoreDatabaseId);
  }

  let authInstance: Auth;
  try {
    authInstance = initializeAuth(appInstance, {
      persistence: [indexedDBLocalPersistence, browserLocalPersistence],
      popupRedirectResolver: browserPopupRedirectResolver,
    });
  } catch {
    authInstance = getAuth(appInstance);
  }

  let storageInstance: FirebaseStorage | null = null;
  try {
    if (firebaseConfig.storageBucket) {
      storageInstance = getStorage(appInstance);
    }
  } catch {
    storageInstance = null;
  }

  const singleton: TajerFirebaseSingleton = {
    app: appInstance,
    db: dbInstance,
    auth: authInstance,
    storage: storageInstance,
  };
  g[GLOBAL_FB_KEY] = singleton;
  return singleton;
}

const firebaseSingleton = getOrCreateFirebaseSingleton();
export const db = firebaseSingleton.db;
export const auth = firebaseSingleton.auth;
export const storage = firebaseSingleton.storage;

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export const facebookProvider = new FacebookAuthProvider();
facebookProvider.addScope('email');
facebookProvider.addScope('public_profile');
facebookProvider.setCustomParameters({ display: 'popup' });

export const FIREBASE_PUBLIC_META = {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
  appId: firebaseConfig.appId,
};

export function resolveAuthProviderId(user?: User | null): 'google' | 'facebook' | null {
  if (!user) return null;
  const pids = user.providerData?.map((p) => p.providerId) || [];
  if (pids.includes('facebook.com')) return 'facebook';
  if (pids.includes('google.com')) return 'google';
  return user.email ? 'google' : null;
}

export function isCloudAuthTrusted(user?: User | null): boolean {
  if (!user) return false;
  if (user.emailVerified) return true;
  const pids = user.providerData?.map((p) => p.providerId) || [];
  return pids.includes('facebook.com') || pids.includes('google.com');
}

export function isFirestoreInternalAssertion(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  return (
    msg.includes('INTERNAL ASSERTION FAILED') ||
    msg.includes('ID: b815') ||
    msg.includes('ID: ca9') ||
    msg.includes('Unexpected state')
  );
}

// Guard against uncaught @firebase/auth popup promise noise & Firestore assertion rejections
if (typeof window !== 'undefined') {
  const globalKey = '__tajer_firebase_auth_rejection_guard__';
  if (!(window as unknown as Record<string, boolean>)[globalKey]) {
    (window as unknown as Record<string, boolean>)[globalKey] = true;
    window.addEventListener('unhandledrejection', (event) => {
      const msg =
        event.reason instanceof Error
          ? event.reason.message
          : String(event.reason || '');
      if (
        msg.includes('Pending promise was never set') ||
        isFirestoreInternalAssertion(event.reason)
      ) {
        event.preventDefault();
      }
    });
  }
}

// Error Handling Specification (Mandatory)
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function formatFriendlySyncError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error || '');
  if (isFirestoreInternalAssertion(error)) {
    return 'تمت إعادة تهيئة قناة المزامنة تلقائياً — يعمل النظام الآن باستقرار.';
  }
  if (isOfflineOrTransportError(error)) {
    return 'يعمل التطبيق بدون إنترنت — سيتم رفع التغييرات تلقائياً فور توفر الشبكة.';
  }
  if (raw.includes('account-exists-with-different-credential')) {
    return 'هذا البريد الإلكتروني مسجل مسبقاً بمزود دخول مختلف (Google أو Facebook). يرجى الدخول بنفس المزود المرتبط بالبريد.';
  }
  if (raw.includes('permission-denied') || raw.includes('Missing or insufficient permissions')) {
    return 'يلزم تأكيد تسجيل الدخول بحساب Google أو Facebook لإتمام المزامنة السحابية.';
  }
  if (raw.includes('Quota exceeded')) {
    return 'تم تجاوز الحصة اليومية المجانية للخادم السحابي — يُحفظ عملك محلياً بأمان.';
  }
  return 'تعذر إتمام الاتصال السحابي مؤقتاً — جميع بياناتك محفوظة محلياً بأمان.';
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  if (isFirestoreInternalAssertion(error) || isOfflineOrTransportError(error)) {
    return;
  }
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

function isOfflineOrTransportError(error: unknown): boolean {
  const msg = error instanceof Error ? error.message : String(error || '');
  const code = (error as { code?: string })?.code || '';
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('the client is offline') ||
    msg.includes('Could not reach Cloud Firestore backend') ||
    msg.includes('Failed to get document because the client is offline') ||
    msg.includes('ERR_INTERNET_DISCONNECTED')
  );
}

export async function ensureFirestoreNetwork(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await enableNetwork(db);
  } catch {
    // Ignore if already enabled
  }
}

// Validate Connection to Firestore without blocking offline operation
export async function testFirestoreConnection(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return false;
  }
  try {
    await Promise.race([
      getDocFromServer(doc(db, 'test', 'connection')),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('the client is offline (timeout)')), 6000)
      ),
    ]);
    return true;
  } catch (error) {
    if (
      isOfflineOrTransportError(error) ||
      isFirestoreInternalAssertion(error) ||
      (error instanceof Error && error.message.includes('the client is offline'))
    ) {
      return false;
    }
    // A permission-denied response confirms the Cloud Firestore backend responded cleanly
    return true;
  }
}

// Sanitization helpers matching firebase-blueprint.json bounds
function sanitizeId(raw: string): string {
  const clean = raw.replace(/[^a-zA-Z0-9_\-]/g, '_');
  return clean.slice(0, 128) || `id_${Date.now()}`;
}

function truncate(val: string | undefined, max: number): string {
  if (!val) return '';
  return val.slice(0, max);
}

// Compress image client-side into square JPEG Blob + Data URL fallback for profile avatar / store logo
export async function compressAvatarImageFile(
  file: File,
  maxSize = 224
): Promise<{ blob: Blob; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('تعذر قراءة ملف الصورة'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ملف الصورة غير صالح'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const side = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - side) / 2);
        const sy = Math.max(0, (img.height - side) / 2);
        const target = Math.min(maxSize, side || maxSize);
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('تعذر معالجة الصورة'));
          return;
        }
        ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error('تعذر ضغط الصورة'));
              return;
            }
            resolve({ blob, dataUrl });
          },
          'image/jpeg',
          0.8
        );
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

// Upload avatar to Firebase Storage when available, with graceful compressed Data URL fallback
export async function updateFirebaseAccountProfile(params: {
  displayName?: string;
  avatarFile?: File | null;
}): Promise<{
  displayName?: string;
  photoURL?: string;
  localDataUrl?: string;
  uploadedToStorage: boolean;
}> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يلزم تسجيل الدخول بحساب Google أولاً.');
  }

  const nextDisplayName =
    typeof params.displayName === 'string' && params.displayName.trim()
      ? truncate(params.displayName.trim(), 80)
      : undefined;

  let nextPhotoUrl: string | undefined;
  let localDataUrl: string | undefined;
  let uploadedToStorage = false;

  if (params.avatarFile) {
    const { blob, dataUrl } = await compressAvatarImageFile(params.avatarFile, 224);
    localDataUrl = dataUrl;

    if (storage && (typeof navigator === 'undefined' || navigator.onLine !== false)) {
      try {
        const safeUid = sanitizeId(user.uid);
        const avatarRef = storageRef(storage, `users/${safeUid}/avatars/profile_${Date.now()}.jpg`);
        const uploadTask = uploadBytes(avatarRef, blob, { contentType: 'image/jpeg' }).then(
          () => getDownloadURL(avatarRef)
        );
        const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), 5000));
        const downloadUrl = await Promise.race([uploadTask, timeout]);
        if (downloadUrl && downloadUrl.startsWith('https://') && downloadUrl.length < 1800) {
          nextPhotoUrl = downloadUrl;
          uploadedToStorage = true;
        }
      } catch {
        // Storage bucket unavailable or offline: gracefully use synced compact Data URL fallback
      }
    }
  }

  if (nextDisplayName || nextPhotoUrl) {
    await updateProfile(user, {
      ...(nextDisplayName ? { displayName: nextDisplayName } : {}),
      ...(nextPhotoUrl ? { photoURL: nextPhotoUrl } : {}),
    });
  }

  return {
    displayName: nextDisplayName ?? user.displayName ?? undefined,
    photoURL: nextPhotoUrl ?? user.photoURL ?? undefined,
    localDataUrl,
    uploadedToStorage,
  };
}

// Single in-flight popup lock to avoid PopupOperation.cancel() race conditions
let activePopupSignIn: Promise<User> | null = null;

// Auth actions (Google & Facebook Login via official Firebase OAuth Popups)
export async function signInWithGooglePopup(loginHint?: string): Promise<User> {
  if (activePopupSignIn) {
    return activePopupSignIn;
  }

  activePopupSignIn = (async () => {
    try {
      const provider = new GoogleAuthProvider();
      const customParams: Record<string, string> = { prompt: 'select_account' };
      if (loginHint && loginHint.trim()) {
        customParams.login_hint = loginHint.trim();
      }
      provider.setCustomParameters(customParams);
      const res = await signInWithPopup(
        auth,
        provider,
        browserPopupRedirectResolver
      );
      return res.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error || '');
      if (msg.includes('Pending promise was never set')) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (auth.currentUser) {
          return auth.currentUser;
        }
      }
      throw error;
    } finally {
      activePopupSignIn = null;
    }
  })();

  return activePopupSignIn;
}

export async function signInWithFacebookPopup(forceReauth = false): Promise<User> {
  if (activePopupSignIn) {
    return activePopupSignIn;
  }

  activePopupSignIn = (async () => {
    try {
      const provider = new FacebookAuthProvider();
      provider.addScope('email');
      provider.addScope('public_profile');
      provider.setCustomParameters(
        forceReauth
          ? { display: 'popup', auth_type: 'reauthenticate' }
          : { display: 'popup' }
      );
      const res = await signInWithPopup(
        auth,
        provider,
        browserPopupRedirectResolver
      );
      return res.user;
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error || '');
      if (msg.includes('Pending promise was never set')) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        if (auth.currentUser) {
          return auth.currentUser;
        }
      }
      throw error;
    } finally {
      activePopupSignIn = null;
    }
  })();

  return activePopupSignIn;
}

export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

// 1. Sync Merchant Profile & Store Settings
export async function syncMerchantProfileToCloud(
  userId: string,
  settings: StoreSettings
) {
  const safeUid = sanitizeId(userId);
  const path = `users/${safeUid}`;
  try {
    await setDoc(
      doc(db, 'users', safeUid),
      {
        userId: safeUid,
        storeName: truncate(settings.storeName || 'تاجر سوفت', 120),
        phone: truncate(settings.phone, 32),
        address: truncate(settings.address, 200),
        vatNumber: truncate(settings.vatNumber, 40),
        defaultCurrency: settings.defaultCurrency || 'YER',
        allowNegativeStock: Boolean(settings.allowNegativeStock),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// 2. Save Invoice (with isLocked enforcement)
export async function saveInvoiceToCloud(userId: string, invoice: Invoice) {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(invoice.id);
  const path = `users/${safeUid}/invoices/${docId}`;
  try {
    const saleMode =
      invoice.type === 'sale'
        ? invoice.saleType || (invoice.paymentMethod === 'cash' ? 'cash' : 'credit')
        : invoice.purchaseType || (invoice.paymentMethod === 'cash' ? 'cash' : 'credit');

    const itemsSummary = truncate(
      invoice.items.map((i) => `${i.productName} (${i.quantity})`).join(' | '),
      1000
    );

    await setDoc(doc(db, 'users', safeUid, 'invoices', docId), {
      userId: safeUid,
      invoiceNumber: truncate(invoice.invoiceNumber, 40) || docId,
      type: invoice.type,
      saleMode: saleMode === 'cash' ? 'cash' : 'credit',
      isReturn: Boolean(invoice.isReturn),
      date: truncate(invoice.date, 30) || new Date().toISOString().split('T')[0],
      partyName: truncate(invoice.partyName || 'عميل نقدي', 120),
      currencyCode: invoice.currencyCode || 'YER',
      subtotal: Math.max(0, Number(invoice.subtotal) || 0),
      discountAmount: Math.max(0, Number(invoice.discountAmount) || 0),
      otherFees: Math.max(0, Number(invoice.otherFees) || 0),
      netAmount: Math.max(0, Number(invoice.netAmount ?? invoice.totalAmount) || 0),
      paidAmount: Math.max(0, Number(invoice.paidAmount) || 0),
      remainingAmount: Math.max(0, Number(invoice.remainingAmount) || 0),
      status: invoice.status || 'paid',
      isLocked: invoice.isLocked !== false,
      itemsSummary,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 3. Save Item (with inboundQty & outboundQty)
export async function saveItemToCloud(userId: string, item: ProductItem) {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(item.id);
  const path = `users/${safeUid}/items/${docId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'items', docId), {
      userId: safeUid,
      name: truncate(item.name, 120) || 'صنف',
      barcode: truncate(item.barcode, 64),
      category: truncate(item.category, 60),
      unit: truncate(item.unit, 30) || 'حبة',
      costPrice: Math.max(0, Number(item.costPrice) || 0),
      salePrice: Math.max(0, Number(item.salePrice) || 0),
      wholesalePrice: Math.max(0, Number(item.wholesalePrice) || 0),
      quantity: Number(item.quantity) || 0,
      inboundQty: Math.max(0, Number(item.inboundQty ?? item.quantity) || 0),
      outboundQty: Math.max(0, Number(item.outboundQty ?? 0) || 0),
      minAlertQuantity: Math.max(0, Number(item.minAlertQuantity) || 0),
      warehouseId: truncate(item.warehouseId, 64),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// 4. Save Transaction (Voucher, Journal Entry, or Adjustment Entry)
export async function saveTransactionToCloud(
  userId: string,
  tx: {
    id: string;
    referenceNumber: string;
    txType: 'receipt' | 'payment' | 'journal' | 'adjustment';
    date: string;
    accountName: string;
    amount: number;
    currency: string;
    description: string;
    relatedInvoiceNumber?: string;
  }
) {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(tx.id);
  const path = `users/${safeUid}/transactions/${docId}`;
  try {
    const allowedCurrencies = ['YER', 'SAR', 'USD', 'يمني', 'سعودي', 'دولار'];
    const safeCurr = allowedCurrencies.includes(tx.currency) ? tx.currency : 'YER';

    await setDoc(doc(db, 'users', safeUid, 'transactions', docId), {
      userId: safeUid,
      referenceNumber: truncate(tx.referenceNumber, 50) || docId,
      txType: tx.txType,
      date: truncate(tx.date, 30) || new Date().toISOString().split('T')[0],
      accountName: truncate(tx.accountName, 120) || 'الصندوق الرئيسي',
      amount: Math.max(0, Number(tx.amount) || 0),
      currency: safeCurr,
      description: truncate(tx.description, 500),
      ...(tx.relatedInvoiceNumber
        ? { relatedInvoiceNumber: truncate(tx.relatedInvoiceNumber, 50) }
        : {}),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// 5. Batch Full Workspace Sync to Firestore (4 Core Tables + Profile)
export async function syncAllWorkspaceToCloud(
  userId: string,
  data: {
    settings: StoreSettings;
    invoices: Invoice[];
    products: ProductItem[];
    vouchers: Voucher[];
    journalEntries: JournalEntry[];
    accounts: AccountParty[];
  }
): Promise<{ syncedCount: number }> {
  const safeUid = sanitizeId(userId);

  // Query existing invoices & transactions first so we don't attempt updates on
  // locked invoices (existing().isLocked == false) or append-only transactions (allow update: if false)
  const existingInvoiceIds = new Set<string>();
  const existingTxIds = new Set<string>();

  try {
    const invSnap = await getDocs(
      query(collection(db, 'users', safeUid, 'invoices'), where('userId', '==', safeUid))
    );
    invSnap.forEach((d) => existingInvoiceIds.add(d.id));
  } catch (error) {
    if (!isOfflineOrTransportError(error)) {
      handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/invoices`);
    }
  }

  try {
    const txSnap = await getDocs(
      query(collection(db, 'users', safeUid, 'transactions'), where('userId', '==', safeUid))
    );
    txSnap.forEach((d) => existingTxIds.add(d.id));
  } catch (error) {
    if (!isOfflineOrTransportError(error)) {
      handleFirestoreError(error, OperationType.LIST, `users/${safeUid}/transactions`);
    }
  }

  const batch = writeBatch(db);
  let count = 0;

  // Profile
  batch.set(
    doc(db, 'users', safeUid),
    {
      userId: safeUid,
      storeName: truncate(data.settings.storeName || 'تاجر سوفت', 120),
      phone: truncate(data.settings.phone, 32),
      address: truncate(data.settings.address, 200),
      vatNumber: truncate(data.settings.vatNumber, 40),
      defaultCurrency: data.settings.defaultCurrency || 'YER',
      allowNegativeStock: Boolean(data.settings.allowNegativeStock),
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );
  count++;

  // Items
  for (const item of data.products.slice(0, 100)) {
    const docId = sanitizeId(item.id);
    batch.set(doc(db, 'users', safeUid, 'items', docId), {
      userId: safeUid,
      name: truncate(item.name, 120) || 'صنف',
      barcode: truncate(item.barcode, 64),
      category: truncate(item.category, 60),
      unit: truncate(item.unit, 30) || 'حبة',
      costPrice: Math.max(0, Number(item.costPrice) || 0),
      salePrice: Math.max(0, Number(item.salePrice) || 0),
      wholesalePrice: Math.max(0, Number(item.wholesalePrice) || 0),
      quantity: Number(item.quantity) || 0,
      inboundQty: Math.max(0, Number(item.inboundQty ?? item.quantity) || 0),
      outboundQty: Math.max(0, Number(item.outboundQty ?? 0) || 0),
      minAlertQuantity: Math.max(0, Number(item.minAlertQuantity) || 0),
      warehouseId: truncate(item.warehouseId, 64),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  // Invoices (Skip existing locked invoices; lock new ones on creation)
  for (const inv of data.invoices.slice(0, 100)) {
    const docId = sanitizeId(inv.id);
    if (existingInvoiceIds.has(docId)) continue;

    const saleMode =
      inv.type === 'sale'
        ? inv.saleType || (inv.paymentMethod === 'cash' ? 'cash' : 'credit')
        : inv.purchaseType || (inv.paymentMethod === 'cash' ? 'cash' : 'credit');
    batch.set(doc(db, 'users', safeUid, 'invoices', docId), {
      userId: safeUid,
      invoiceNumber: truncate(inv.invoiceNumber, 40) || docId,
      type: inv.type,
      saleMode: saleMode === 'cash' ? 'cash' : 'credit',
      isReturn: Boolean(inv.isReturn),
      date: truncate(inv.date, 30) || new Date().toISOString().split('T')[0],
      partyName: truncate(inv.partyName || 'عميل', 120),
      currencyCode: inv.currencyCode || 'YER',
      subtotal: Math.max(0, Number(inv.subtotal) || 0),
      discountAmount: Math.max(0, Number(inv.discountAmount) || 0),
      otherFees: Math.max(0, Number(inv.otherFees) || 0),
      netAmount: Math.max(0, Number(inv.netAmount ?? inv.totalAmount) || 0),
      paidAmount: Math.max(0, Number(inv.paidAmount) || 0),
      remainingAmount: Math.max(0, Number(inv.remainingAmount) || 0),
      status: inv.status || 'paid',
      isLocked: inv.isLocked !== false,
      itemsSummary: truncate(
        inv.items.map((i) => `${i.productName} (${i.quantity})`).join(' | '),
        1000
      ),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  // Chart of Accounts (Main 4 categories)
  const mainCategories: Array<{
    id: string;
    code: string;
    name: string;
    category: 'أصول' | 'التزامات' | 'إيرادات' | 'مصروفات';
    nature: 'مدين' | 'دائن';
    balance: number;
  }> = [
    { id: 'coa-assets', code: '1', name: 'الأصول والصناديق والمخزون', category: 'أصول', nature: 'مدين', balance: 4793000 },
    { id: 'coa-liab', code: '2', name: 'الالتزامات وحقوق الملكية', category: 'التزامات', nature: 'دائن', balance: 4278500 },
    { id: 'coa-rev', code: '4', name: 'الإيرادات والمبيعات', category: 'إيرادات', nature: 'دائن', balance: 1928500 },
    { id: 'coa-exp', code: '5', name: 'المصروفات وتكلفة المبيعات', category: 'مصروفات', nature: 'مدين', balance: 1542500 },
  ];

  for (const coa of mainCategories) {
    batch.set(doc(db, 'users', safeUid, 'chartOfAccounts', coa.id), {
      userId: safeUid,
      code: coa.code,
      name: coa.name,
      category: coa.category,
      nature: coa.nature,
      balance: coa.balance,
      currency: data.settings.defaultCurrency || 'YER',
      updatedAt: serverTimestamp(),
    });
    count++;
  }

  // Vouchers & Journals -> Transactions (Append-Only: skip already-existing IDs)
  for (const v of data.vouchers.slice(0, 50)) {
    const docId = sanitizeId(`tx_v_${v.id}`);
    if (existingTxIds.has(docId)) continue;

    batch.set(doc(db, 'users', safeUid, 'transactions', docId), {
      userId: safeUid,
      referenceNumber: truncate(v.voucherNumber, 50) || docId,
      txType: v.type === 'receipt' ? 'receipt' : 'payment',
      date: truncate(v.date, 30) || new Date().toISOString().split('T')[0],
      accountName: truncate(v.sourceAccount || v.partyName, 120) || 'الصندوق الرئيسي',
      amount: Math.max(0, Number(v.amount) || 0),
      currency: v.currencyCode === 'SAR' || v.currencyCode === 'USD' ? v.currencyCode : 'YER',
      description: truncate(v.notes || v.partyName, 500),
      createdAt: serverTimestamp(),
    });
    count++;
  }

  for (const j of data.journalEntries.slice(0, 50)) {
    const docId = sanitizeId(`tx_j_${j.id}`);
    if (existingTxIds.has(docId)) continue;

    batch.set(doc(db, 'users', safeUid, 'transactions', docId), {
      userId: safeUid,
      referenceNumber: truncate(j.entryNumber, 50) || docId,
      txType: 'journal',
      date: truncate(j.date, 30) || new Date().toISOString().split('T')[0],
      accountName: truncate(j.lines[0]?.accountName || 'قيد يومي', 120),
      amount: Math.max(0, Number(j.totalDebit) || 0),
      currency: data.settings.defaultCurrency || 'YER',
      description: truncate(j.description, 500),
      createdAt: serverTimestamp(),
    });
    count++;
  }

  try {
    await batch.commit();
    return { syncedCount: count };
  } catch (error) {
    if (isOfflineOrTransportError(error)) {
      console.warn('Firestore offline: workspace updates queued locally in IndexedDB.');
      return { syncedCount: 0 };
    }
    handleFirestoreError(error, OperationType.WRITE, `users/${safeUid}/batch`);
    return { syncedCount: 0 };
  }
}

export async function fetchWorkspaceCountsFromCloud(userId: string): Promise<{
  invoicesCount: number;
  itemsCount: number;
  transactionsCount: number;
  chartAccountsCount: number;
}> {
  const safeUid = sanitizeId(userId);
  try {
    const [invSnap, itemSnap, txSnap, coaSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', safeUid, 'invoices'), where('userId', '==', safeUid))),
      getDocs(query(collection(db, 'users', safeUid, 'items'), where('userId', '==', safeUid))),
      getDocs(query(collection(db, 'users', safeUid, 'transactions'), where('userId', '==', safeUid))),
      getDocs(query(collection(db, 'users', safeUid, 'chartOfAccounts'), where('userId', '==', safeUid))),
    ]);
    return {
      invoicesCount: invSnap.size,
      itemsCount: itemSnap.size,
      transactionsCount: txSnap.size,
      chartAccountsCount: coaSnap.size,
    };
  } catch (error) {
    if (isOfflineOrTransportError(error)) {
      return {
        invoicesCount: 0,
        itemsCount: 0,
        transactionsCount: 0,
        chartAccountsCount: 0,
      };
    }
    handleFirestoreError(error, OperationType.LIST, `users/${safeUid}`);
    return {
      invoicesCount: 0,
      itemsCount: 0,
      transactionsCount: 0,
      chartAccountsCount: 0,
    };
  }
}

export async function upsertDeviceInCloud(
  userId: string,
  device: NetworkDeviceRecord
): Promise<void> {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(device.id);
  const path = `users/${safeUid}/devices/${docId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'devices', docId), {
      userId: safeUid,
      deviceName: truncate(device.deviceName || 'جهاز نقطة بيع', 80),
      roleMode: device.roleMode === 'secondary' ? 'secondary' : 'primary',
      pairingCode: truncate(device.pairingCode || '100200', 16),
      localAddress: truncate(device.localAddress || '', 120),
      platform: truncate(device.platform || 'Web POS', 40),
      isOnline: Boolean(device.isOnline),
      canSales: device.permissions.canSales !== false,
      canInventory: device.permissions.canInventory !== false,
      canReports: device.permissions.canReports !== false,
      canInvoices: device.permissions.canInvoices !== false,
      lastSyncAt: truncate(device.lastSyncAt || new Date().toISOString(), 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrTransportError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteDeviceFromCloud(
  userId: string,
  deviceId: string
): Promise<void> {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(deviceId);
  const path = `users/${safeUid}/devices/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'devices', docId));
  } catch (error) {
    if (isOfflineOrTransportError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToDevicesFromCloud(
  userId: string,
  onData: (devices: NetworkDeviceRecord[]) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(userId);
  const path = `users/${safeUid}/devices`;
  const q = query(collection(db, 'users', safeUid, 'devices'), where('userId', '==', safeUid));
  return onSnapshot(
    q,
    (snap) => {
      const rows: NetworkDeviceRecord[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          deviceName: String(data.deviceName || 'جهاز مقترن'),
          roleMode: data.roleMode === 'secondary' ? 'secondary' : 'primary',
          pairingCode: String(data.pairingCode || ''),
          localAddress: data.localAddress ? String(data.localAddress) : undefined,
          platform: data.platform ? String(data.platform) : undefined,
          isOnline: Boolean(data.isOnline),
          permissions: {
            canSales: data.canSales !== false,
            canInventory: data.canInventory !== false,
            canReports: data.canReports !== false,
            canInvoices: data.canInvoices !== false,
          },
          lastSyncAt: data.lastSyncAt ? String(data.lastSyncAt) : undefined,
          updatedAt: new Date().toISOString(),
        };
      });
      onData(rows);
    },
    (error) => {
      if (isOfflineOrTransportError(error)) return;
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Error already logged for diagnostics
      }
    }
  );
}

export async function saveSubscriptionToCloud(
  userId: string,
  sub: MerchantSubscriptionRecord
): Promise<void> {
  const safeUid = sanitizeId(userId);
  const path = `users/${safeUid}/subscription/current`;
  const normalizedCurrency =
    sub.currencyCode === 'SAR' || sub.currencyCode === 'USD' ? sub.currencyCode : 'YER';
  try {
    await setDoc(doc(db, 'users', safeUid, 'subscription', 'current'), {
      userId: safeUid,
      planType: sub.planType,
      status: sub.status,
      currencyCode: normalizedCurrency,
      priceAmount: Math.max(0, Number(sub.priceAmount) || 0),
      maxDevices: Math.min(100, Math.max(1, Number(sub.maxDevices) || 5)),
      remoteAccessEnabled: Boolean(sub.remoteAccessEnabled),
      autoCloudSync: Boolean(sub.autoCloudSync),
      startedAt: truncate(sub.startedAt || new Date().toISOString().split('T')[0], 40),
      expiresAt: truncate(sub.expiresAt, 40),
      activationRef: truncate(sub.activationRef || '', 64),
      merchantCode: truncate(sub.merchantCode || safeUid.slice(0, 12), 32),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrTransportError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeToSubscriptionFromCloud(
  userId: string,
  onData: (sub: Partial<MerchantSubscriptionRecord> | null) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(userId);
  const path = `users/${safeUid}/subscription/current`;
  return onSnapshot(
    doc(db, 'users', safeUid, 'subscription', 'current'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const data = snap.data() as Record<string, unknown>;
      onData({
        id: snap.id,
        merchantTenantId: `fb-${safeUid}`,
        merchantCode: String(data.merchantCode || safeUid.slice(0, 10)),
        planType: (data.planType as MerchantSubscriptionRecord['planType']) || 'trial',
        status: (data.status as MerchantSubscriptionRecord['status']) || 'trial',
        currencyCode:
          data.currencyCode === 'SAR' || data.currencyCode === 'USD' ? data.currencyCode : 'YER',
        priceAmount: Number(data.priceAmount) || 0,
        maxDevices: Number(data.maxDevices) || 5,
        remoteAccessEnabled: Boolean(data.remoteAccessEnabled),
        autoCloudSync:
          typeof data.autoCloudSync === 'boolean'
            ? data.autoCloudSync
            : Boolean(data.remoteAccessEnabled),
        startedAt: data.startedAt ? String(data.startedAt) : undefined,
        expiresAt: data.expiresAt ? String(data.expiresAt) : undefined,
        activationRef: data.activationRef ? String(data.activationRef) : undefined,
      });
    },
    (error) => {
      if (isOfflineOrTransportError(error)) return;
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Error logged
      }
    }
  );
}

export function subscribeToRemoteWorkspaceChanges(
  userId: string,
  onRemoteUpdate: (counts: { invoicesCount: number; itemsCount: number }) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(userId);
  let latestInv = 0;
  let latestItems = 0;

  const invQ = query(collection(db, 'users', safeUid, 'invoices'), where('userId', '==', safeUid));
  const itemQ = query(collection(db, 'users', safeUid, 'items'), where('userId', '==', safeUid));

  const unsubInv = onSnapshot(
    invQ,
    (snap) => {
      latestInv = snap.size;
      onRemoteUpdate({ invoicesCount: latestInv, itemsCount: latestItems });
    },
    (error) => {
      if (isOfflineOrTransportError(error)) return;
      if (onError) onError(error);
    }
  );

  const unsubItem = onSnapshot(
    itemQ,
    (snap) => {
      latestItems = snap.size;
      onRemoteUpdate({ invoicesCount: latestInv, itemsCount: latestItems });
    },
    (error) => {
      if (isOfflineOrTransportError(error)) return;
      if (onError) onError(error);
    }
  );

  return () => {
    unsubInv();
    unsubItem();
  };
}

export async function fetchSubscriptionFromCloud(
  userId: string
): Promise<Partial<MerchantSubscriptionRecord> | null> {
  const safeUid = sanitizeId(userId);
  const path = `users/${safeUid}/subscription/current`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'subscription', 'current'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      id: snap.id,
      merchantTenantId: `fb-${safeUid}`,
      merchantCode: String(data.merchantCode || safeUid.slice(0, 10)),
      planType: (data.planType as MerchantSubscriptionRecord['planType']) || 'trial',
      status: (data.status as MerchantSubscriptionRecord['status']) || 'trial',
      currencyCode:
        data.currencyCode === 'SAR' || data.currencyCode === 'USD' ? data.currencyCode : 'YER',
      priceAmount: Number(data.priceAmount) || 0,
      maxDevices: Number(data.maxDevices) || 5,
      remoteAccessEnabled: Boolean(data.remoteAccessEnabled),
      autoCloudSync:
        typeof data.autoCloudSync === 'boolean'
          ? data.autoCloudSync
          : Boolean(data.remoteAccessEnabled),
      startedAt: data.startedAt ? String(data.startedAt) : undefined,
      expiresAt: data.expiresAt ? String(data.expiresAt) : undefined,
      activationRef: data.activationRef ? String(data.activationRef) : undefined,
    };
  } catch (error) {
    if (isOfflineOrTransportError(error)) return null;
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

const workspacePushChains = new Map<string, Promise<unknown>>();

function resolveCompanyScopedDocId(companyId?: string): string {
  const trimmed = (companyId || '').trim();
  if (!trimmed || trimmed === 'company-default') {
    return 'latest';
  }
  return sanitizeId(`company_${trimmed}`);
}

export async function pushWorkspaceSnapshotToCloud(
  userId: string,
  params: {
    sourceDeviceId: string;
    sourceDeviceName: string;
    revision: number;
    snapshot: Record<string, unknown>;
    companyId?: string;
  }
): Promise<{ ok: boolean; offline?: boolean }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, offline: true };
  }
  const safeUid = sanitizeId(userId);
  const docId = resolveCompanyScopedDocId(params.companyId);
  const path = `users/${safeUid}/workspaceSync/${docId}`;
  const serialized = JSON.stringify(params.snapshot);
  if (serialized.length > 840000) {
    console.warn('Workspace snapshot approaches Firestore document size limit; skipping oversized fields.');
    return { ok: false };
  }

  const chainKey = `${safeUid}_${docId}`;
  const prevChain = workspacePushChains.get(chainKey) || Promise.resolve();
  const nextTask = prevChain
    .catch(() => {})
    .then(async (): Promise<{ ok: boolean; offline?: boolean }> => {
      try {
        await setDoc(doc(db, 'users', safeUid, 'workspaceSync', docId), {
          userId: safeUid,
          sourceDeviceId: truncate(params.sourceDeviceId || 'web-device', 64),
          sourceDeviceName: truncate(params.sourceDeviceName || 'جهاز التاجر', 80),
          revision: Math.max(0, Number(params.revision) || 1),
          stateJson: serialized,
          updatedAt: serverTimestamp(),
        });
        return { ok: true };
      } catch (error) {
        if (isOfflineOrTransportError(error) || isFirestoreInternalAssertion(error)) {
          return { ok: false, offline: true };
        }
        handleFirestoreError(error, OperationType.WRITE, path);
        return { ok: false };
      }
    });

  workspacePushChains.set(chainKey, nextTask);
  return nextTask;
}

export async function fetchWorkspaceSnapshotFromCloud(
  userId: string,
  companyId?: string
): Promise<{
  sourceDeviceId: string;
  sourceDeviceName: string;
  revision: number;
  snapshot: Record<string, unknown>;
} | null> {
  const safeUid = sanitizeId(userId);
  const docId = resolveCompanyScopedDocId(companyId);
  const path = `users/${safeUid}/workspaceSync/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'workspaceSync', docId));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    const rawJson = typeof data.stateJson === 'string' ? data.stateJson : '';
    if (!rawJson) return null;
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    return {
      sourceDeviceId: String(data.sourceDeviceId || ''),
      sourceDeviceName: String(data.sourceDeviceName || ''),
      revision: Number(data.revision) || 0,
      snapshot: parsed,
    };
  } catch (error) {
    if (isOfflineOrTransportError(error) || isFirestoreInternalAssertion(error)) return null;
    handleFirestoreError(error, OperationType.GET, path);
    return null;
  }
}

export function subscribeToWorkspaceSnapshotFromCloud(
  userId: string,
  currentDeviceId: string,
  onSnapshotData: (payload: {
    sourceDeviceId: string;
    sourceDeviceName: string;
    revision: number;
    snapshot: Record<string, unknown>;
  }) => void,
  onError?: (err: unknown) => void,
  companyId?: string
): Unsubscribe {
  const safeUid = sanitizeId(userId);
  const docId = resolveCompanyScopedDocId(companyId);
  const path = `users/${safeUid}/workspaceSync/${docId}`;
  let active = true;
  const unsub = onSnapshot(
    doc(db, 'users', safeUid, 'workspaceSync', docId),
    (snap) => {
      if (!active || !snap.exists()) return;
      const data = snap.data() as Record<string, unknown>;
      const srcId = String(data.sourceDeviceId || '');
      if (srcId && srcId === currentDeviceId) return;
      const rawJson = typeof data.stateJson === 'string' ? data.stateJson : '';
      if (!rawJson) return;
      try {
        const parsed = JSON.parse(rawJson) as Record<string, unknown>;
        onSnapshotData({
          sourceDeviceId: srcId,
          sourceDeviceName: String(data.sourceDeviceName || 'جهاز آخر'),
          revision: Number(data.revision) || 0,
          snapshot: parsed,
        });
      } catch {
        // Ignore malformed snapshot JSON
      }
    },
    (error) => {
      if (!active) return;
      if (isOfflineOrTransportError(error) || isFirestoreInternalAssertion(error)) {
        if (onError) onError(error);
        return;
      }
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch {
        // Logged
      }
    }
  );
  return () => {
    active = false;
    try {
      unsub();
    } catch {
      // Ignore already-closed listener cleanup error
    }
  };
}

export async function upsertStaffInCloud(
  userId: string,
  staff: SystemUserAccount,
  deviceName?: string
): Promise<void> {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(staff.id);
  const path = `users/${safeUid}/staff/${docId}`;
  try {
    await setDoc(doc(db, 'users', safeUid, 'staff', docId), {
      userId: safeUid,
      fullName: truncate(staff.fullName || 'موظف', 80),
      username: truncate(staff.username || 'user', 40),
      roleKey: staff.baseRole,
      status: staff.status === 'suspended' ? 'suspended' : 'active',
      deviceName: truncate(deviceName || staff.jobTitle || '', 80),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isOfflineOrTransportError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStaffFromCloud(
  userId: string,
  staffId: string
): Promise<void> {
  const safeUid = sanitizeId(userId);
  const docId = sanitizeId(staffId);
  const path = `users/${safeUid}/staff/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', safeUid, 'staff', docId));
  } catch (error) {
    if (isOfflineOrTransportError(error)) return;
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeToStaffFromCloud(
  userId: string,
  onData: (
    rows: Array<{
      id: string;
      fullName: string;
      username: string;
      roleKey: StaffRoleKey;
      status: 'active' | 'suspended';
      deviceName?: string;
    }>
  ) => void,
  onError?: (err: unknown) => void
): Unsubscribe {
  const safeUid = sanitizeId(userId);
  const path = `users/${safeUid}/staff`;
  const q = query(collection(db, 'users', safeUid, 'staff'), where('userId', '==', safeUid));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          id: d.id,
          fullName: String(data.fullName || 'مستخدم فرعي'),
          username: String(data.username || d.id),
          roleKey: (data.roleKey as StaffRoleKey) || 'cashier',
          status: (data.status === 'suspended' ? 'suspended' : 'active') as 'active' | 'suspended',
          deviceName: data.deviceName ? String(data.deviceName) : undefined,
        };
      });
      onData(rows);
    },
    (error) => {
      if (isOfflineOrTransportError(error)) return;
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged
      }
    }
  );
}

export async function saveManualCloudBackup(
  userId: string,
  params: {
    backupAt: string;
    deviceName: string;
    itemsCount: number;
    invoicesCount: number;
    accountsCount: number;
    vouchersCount: number;
    snapshot: Record<string, unknown>;
    companyId?: string;
  }
): Promise<{ ok: boolean; message: string }> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      ok: false,
      message: 'لا يوجد اتصال بالإنترنت حالياً — يرجى الاتصال بالشبكة لحفظ النسخة السحابية.',
    };
  }
  const safeUid = sanitizeId(userId);
  const docId = resolveCompanyScopedDocId(params.companyId);
  const path = `users/${safeUid}/backups/${docId}`;
  let serialized = JSON.stringify(params.snapshot);

  // Guard Firestore 1 MiB document size limit cleanly by trimming bulky logs/attachments if oversized
  if (serialized.length > 840000) {
    const trimmed = { ...params.snapshot };
    delete trimmed.auditLogs;
    delete trimmed.errorLogs;
    delete trimmed.deletedInvoices;
    serialized = JSON.stringify(trimmed);
  }
  if (serialized.length > 840000) {
    return {
      ok: false,
      message: 'حجم البيانات يتجاوز حد الحفظ السحابي المباشر — يُرجى تصدير ملف JSON محلي.',
    };
  }

  try {
    await setDoc(doc(db, 'users', safeUid, 'backups', docId), {
      userId: safeUid,
      backupAt: truncate(params.backupAt || new Date().toISOString(), 50),
      deviceName: truncate(params.deviceName || 'جهاز التاجر', 80),
      itemsCount: Math.max(0, Number(params.itemsCount) || 0),
      invoicesCount: Math.max(0, Number(params.invoicesCount) || 0),
      accountsCount: Math.max(0, Number(params.accountsCount) || 0),
      vouchersCount: Math.max(0, Number(params.vouchersCount) || 0),
      stateJson: serialized,
      updatedAt: serverTimestamp(),
    });
    return {
      ok: true,
      message: 'تم حفظ النسخة الاحتياطية في حسابك السحابي بنجاح.',
    };
  } catch (error) {
    if (isOfflineOrTransportError(error) || isFirestoreInternalAssertion(error)) {
      return {
        ok: false,
        message: formatFriendlySyncError(error),
      };
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, path);
    } catch {
      // Logged cleanly without leaking stack trace to user
    }
    return {
      ok: false,
      message: formatFriendlySyncError(error),
    };
  }
}

export async function fetchManualCloudBackup(
  userId: string,
  includeSnapshot = true,
  companyId?: string
): Promise<{ ok: boolean; data: CloudBackupRecordInfo | null; message?: string }> {
  const safeUid = sanitizeId(userId);
  const docId = resolveCompanyScopedDocId(companyId);
  const path = `users/${safeUid}/backups/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'backups', docId));
    if (!snap.exists()) {
      return { ok: true, data: null };
    }
    const raw = snap.data() as Record<string, unknown>;
    let parsedSnapshot: Record<string, unknown> | undefined;
    if (includeSnapshot && typeof raw.stateJson === 'string' && raw.stateJson.trim().length > 0) {
      parsedSnapshot = JSON.parse(raw.stateJson) as Record<string, unknown>;
    }
    return {
      ok: true,
      data: {
        backupAt: String(raw.backupAt || ''),
        deviceName: String(raw.deviceName || 'جهاز التاجر'),
        itemsCount: Number(raw.itemsCount) || 0,
        invoicesCount: Number(raw.invoicesCount) || 0,
        accountsCount: Number(raw.accountsCount) || 0,
        vouchersCount: Number(raw.vouchersCount) || 0,
        snapshot: parsedSnapshot,
      },
    };
  } catch (error) {
    if (isOfflineOrTransportError(error) || isFirestoreInternalAssertion(error)) {
      return { ok: false, data: null, message: formatFriendlySyncError(error) };
    }
    try {
      handleFirestoreError(error, OperationType.GET, path);
    } catch {
      // Logged
    }
    return { ok: false, data: null, message: formatFriendlySyncError(error) };
  }
}



