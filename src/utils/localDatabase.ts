import {
  AccountParty,
  AuditLogEntry,
  BranchRecord,
  CashAccountTransferRecord,
  CashDrawer,
  CommercialQuote,
  CompanyProfile,
  CostCenterRecord,
  Currency,
  DailyClosureRecord,
  DebitCreditNoteRecord,
  FixedAssetRecord,
  InstallmentRecord,
  Invoice,
  JournalEntry,
  OpeningBalanceRecord,
  ProductBatchInfo,
  ProductItem,
  PromoCoupon,
  StockAdjustmentVoucher,
  StockTransfer,
  StoreSettings,
  SupplierQuote,
  SystemUserAccount,
  Voucher,
  Warehouse,
} from '../types';

import { getScopedStorageKey } from './accountRegistry';

const DB_VERSION = 3;

export const TABLE_STORES = [
  'products',
  'warehouses',
  'branches',
  'companies',
  'invoices',
  'vouchers',
  'accounts',
  'transfers',
  'journalEntries',
  'currencies',
  'quotes',
  'supplierQuotes',
  'installments',
  'coupons',
  'batches',
  'cashDrawers',
  'cashAccountTransfers',
  'openingBalances',
  'stockAdjustmentVouchers',
  'debitCreditNotes',
  'costCenters',
  'dailyClosures',
  'auditLogs',
  'systemUsers',
  'fixedAssets',
  'meta',
  'auto_snapshots',
] as const;

export type TableStoreName = typeof TABLE_STORES[number];

export interface RelationalWorkspaceSnapshot {
  version: string;
  exportedAt: string;
  storeSettings: StoreSettings;
  products: ProductItem[];
  warehouses: Warehouse[];
  branches?: BranchRecord[];
  companies?: CompanyProfile[];
  invoices: Invoice[];
  vouchers: Voucher[];
  accounts: AccountParty[];
  transfers: StockTransfer[];
  journalEntries: JournalEntry[];
  currencies: Currency[];
  quotes: CommercialQuote[];
  supplierQuotes?: SupplierQuote[];
  installments: InstallmentRecord[];
  coupons: PromoCoupon[];
  batches: ProductBatchInfo[];
  cashDrawers: CashDrawer[];
  cashAccountTransfers?: CashAccountTransferRecord[];
  openingBalances?: OpeningBalanceRecord[];
  stockAdjustmentVouchers?: StockAdjustmentVoucher[];
  debitCreditNotes?: DebitCreditNoteRecord[];
  costCenters?: CostCenterRecord[];
  dailyClosures: DailyClosureRecord[];
  auditLogs?: AuditLogEntry[];
  systemUsers?: SystemUserAccount[];
  fixedAssets?: FixedAssetRecord[];
}

export interface ForeignKeyIntegrityReport {
  isHealthy: boolean;
  healthScore: number;
  totalRecords: number;
  totalRelationsChecked: number;
  brokenLinks: string[];
  accountingBalanced: boolean;
  lastVerifiedAt: string;
  engineLabel: string;
  storeCounts?: Record<string, number>;
}

export interface DatabaseStorageStats {
  engine: 'IndexedDB + Cloud Firestore';
  isAvailable: boolean;
  totalRecords: number;
  storeCounts: Record<string, number>;
  localStorageUsageKB: number;
  lastVerifiedAt: string;
}

export function openRelationalDB(accountId?: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this browser environment'));
      return;
    }
    const dbName = `${getScopedStorageKey(accountId)}_relational`;
    const req = indexedDB.open(dbName, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = req.result;
      for (const storeName of TABLE_STORES) {
        if (!db.objectStoreNames.contains(storeName)) {
          db.createObjectStore(storeName, { keyPath: 'id' });
        }
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open local IndexedDB'));
  });
}

async function replaceStoreRecords(
  db: IDBDatabase,
  storeName: string,
  records: Array<{ id: string }>
): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!db.objectStoreNames.contains(storeName)) {
      resolve();
      return;
    }
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);

    // حماية حيوية: منع مسح الأصناف أو المخازن إذا وصلت مصفوفة فارغة بسبب تأخر التحميل
    if ((storeName === 'products' || storeName === 'warehouses') && (!records || records.length === 0)) {
      tx.oncomplete = () => resolve();
      return;
    }

    store.clear();
    for (const rec of records) {
      if (rec && rec.id) {
        store.put(rec);
      }
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function syncTablesToIndexedDB(
  snapshot: RelationalWorkspaceSnapshot
): Promise<boolean> {
  try {
    const db = await openRelationalDB();
    await Promise.all([
      replaceStoreRecords(db, 'products', snapshot.products || []),
      replaceStoreRecords(db, 'warehouses', snapshot.warehouses || []),
      replaceStoreRecords(db, 'branches', snapshot.branches || []),
      replaceStoreRecords(db, 'companies', snapshot.companies || []),
      replaceStoreRecords(db, 'invoices', snapshot.invoices || []),
      replaceStoreRecords(db, 'vouchers', snapshot.vouchers || []),
      replaceStoreRecords(db, 'accounts', snapshot.accounts || []),
      replaceStoreRecords(db, 'transfers', snapshot.transfers || []),
      replaceStoreRecords(db, 'journalEntries', snapshot.journalEntries || []),
      replaceStoreRecords(
        db,
        'currencies',
        (snapshot.currencies || []).map((c) => ({ ...c, id: c.code }))
      ),
      replaceStoreRecords(db, 'quotes', snapshot.quotes || []),
      replaceStoreRecords(db, 'supplierQuotes', snapshot.supplierQuotes || []),
      replaceStoreRecords(db, 'installments', snapshot.installments || []),
      replaceStoreRecords(db, 'coupons', snapshot.coupons || []),
      replaceStoreRecords(db, 'batches', snapshot.batches || []),
      replaceStoreRecords(db, 'cashDrawers', snapshot.cashDrawers || []),
      replaceStoreRecords(db, 'cashAccountTransfers', snapshot.cashAccountTransfers || []),
      replaceStoreRecords(db, 'openingBalances', snapshot.openingBalances || []),
      replaceStoreRecords(db, 'stockAdjustmentVouchers', snapshot.stockAdjustmentVouchers || []),
      replaceStoreRecords(db, 'debitCreditNotes', snapshot.debitCreditNotes || []),
      replaceStoreRecords(db, 'costCenters', snapshot.costCenters || []),
      replaceStoreRecords(db, 'dailyClosures', snapshot.dailyClosures || []),
      replaceStoreRecords(db, 'auditLogs', snapshot.auditLogs || []),
      replaceStoreRecords(db, 'systemUsers', snapshot.systemUsers || []),
      replaceStoreRecords(db, 'fixedAssets', snapshot.fixedAssets || []),
      replaceStoreRecords(db, 'meta', [
        {
          id: 'store_settings',
          value: snapshot.storeSettings,
          updatedAt: snapshot.exportedAt,
        } as unknown as { id: string },
      ]),
    ]);
    db.close();
    return true;
  } catch (err) {
    console.warn('Failed to sync tables to IndexedDB:', err);
    return false;
  }
}

export async function loadWorkspaceFromIndexedDB(): Promise<Partial<RelationalWorkspaceSnapshot> | null> {
  try {
    const db = await openRelationalDB();
    const loadStore = <T>(storeName: string): Promise<T[]> => {
      return new Promise((resolve) => {
        if (!db.objectStoreNames.contains(storeName)) {
          resolve([]);
          return;
        }
        const tx = db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        const req = store.getAll();
        req.onsuccess = () => resolve((req.result as T[]) || []);
        req.onerror = () => resolve([]);
      });
    };

    const [
      products,
      warehouses,
      branches,
      companies,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      currencies,
      quotes,
      supplierQuotes,
      installments,
      coupons,
      batches,
      cashDrawers,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
      dailyClosures,
      auditLogs,
      systemUsers,
      fixedAssets,
      metaList,
    ] = await Promise.all([
      loadStore<ProductItem>('products'),
      loadStore<Warehouse>('warehouses'),
      loadStore<BranchRecord>('branches'),
      loadStore<CompanyProfile>('companies'),
      loadStore<Invoice>('invoices'),
      loadStore<Voucher>('vouchers'),
      loadStore<AccountParty>('accounts'),
      loadStore<StockTransfer>('transfers'),
      loadStore<JournalEntry>('journalEntries'),
      loadStore<Currency>('currencies'),
      loadStore<CommercialQuote>('quotes'),
      loadStore<SupplierQuote>('supplierQuotes'),
      loadStore<InstallmentRecord>('installments'),
      loadStore<PromoCoupon>('coupons'),
      loadStore<ProductBatchInfo>('batches'),
      loadStore<CashDrawer>('cashDrawers'),
      loadStore<CashAccountTransferRecord>('cashAccountTransfers'),
      loadStore<OpeningBalanceRecord>('openingBalances'),
      loadStore<StockAdjustmentVoucher>('stockAdjustmentVouchers'),
      loadStore<DebitCreditNoteRecord>('debitCreditNotes'),
      loadStore<CostCenterRecord>('costCenters'),
      loadStore<DailyClosureRecord>('dailyClosures'),
      loadStore<AuditLogEntry>('auditLogs'),
      loadStore<SystemUserAccount>('systemUsers'),
      loadStore<FixedAssetRecord>('fixedAssets'),
      loadStore<{ id: string; value: StoreSettings; updatedAt: string }>('meta'),
    ]);

    db.close();

    const hasAnyRecords =
      products.length > 0 ||
      invoices.length > 0 ||
      accounts.length > 0 ||
      vouchers.length > 0;

    if (!hasAnyRecords) {
      return null;
    }

    const settingsMeta = metaList.find((m) => m.id === 'store_settings');

    return {
      version: '3.0',
      exportedAt: settingsMeta?.updatedAt || new Date().toISOString(),
      storeSettings: settingsMeta?.value,
      products,
      warehouses,
      branches,
      companies,
      invoices,
      vouchers,
      accounts,
      transfers,
      journalEntries,
      currencies,
      quotes,
      supplierQuotes,
      installments,
      coupons,
      batches,
      cashDrawers,
      cashAccountTransfers,
      openingBalances,
      stockAdjustmentVouchers,
      debitCreditNotes,
      costCenters,
      dailyClosures,
      auditLogs,
      systemUsers,
      fixedAssets,
    };
  } catch (err) {
    console.warn('Failed to load workspace from IndexedDB:', err);
    return null;
  }
}

export async function getDatabaseStorageStats(): Promise<DatabaseStorageStats> {
  const defaultStats: DatabaseStorageStats = {
    engine: 'IndexedDB + Cloud Firestore',
    isAvailable: typeof indexedDB !== 'undefined',
    totalRecords: 0,
    storeCounts: {},
    localStorageUsageKB: 0,
    lastVerifiedAt: new Date().toLocaleTimeString('ar-YE'),
  };

  try {
    let localBytes = 0;
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k) {
          localBytes += (k.length + (localStorage.getItem(k) || '').length) * 2;
        }
      }
    }
    defaultStats.localStorageUsageKB = Math.round(localBytes / 1024);

    if (typeof indexedDB === 'undefined') return defaultStats;

    const db = await openRelationalDB();
    const counts: Record<string, number> = {};
    let total = 0;

    await Promise.all(
      TABLE_STORES.map((storeName) => {
        return new Promise<void>((resolve) => {
          if (!db.objectStoreNames.contains(storeName)) {
            counts[storeName] = 0;
            resolve();
            return;
          }
          const tx = db.transaction(storeName, 'readonly');
          const store = tx.objectStore(storeName);
          const req = store.count();
          req.onsuccess = () => {
            const c = req.result || 0;
            counts[storeName] = c;
            if (storeName !== 'meta' && storeName !== 'auto_snapshots') {
              total += c;
            }
            resolve();
          };
          req.onerror = () => {
            counts[storeName] = 0;
            resolve();
          };
        });
      })
    );

    db.close();
    defaultStats.totalRecords = total;
    defaultStats.storeCounts = counts;
    return defaultStats;
  } catch (err) {
    console.warn('Failed to calculate database storage stats:', err);
    return defaultStats;
  }
}

export async function saveLocalAutoSnapshot(
  snapshot: RelationalWorkspaceSnapshot
): Promise<{ id: string; savedAt: string } | null> {
  try {
    const db = await openRelationalDB();
    const savedAt = new Date().toISOString();
    const id = `snap-${Date.now()}`;
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('auto_snapshots', 'readwrite');
      const store = tx.objectStore('auto_snapshots');
      store.put({
        id,
        savedAt,
        invoicesCount: snapshot.invoices?.length || 0,
        productsCount: snapshot.products?.length || 0,
        vouchersCount: snapshot.vouchers?.length || 0,
        accountsCount: snapshot.accounts?.length || 0,
        payload: snapshot,
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
    return { id, savedAt };
  } catch {
    return null;
  }
}

export async function listLocalAutoSnapshots(): Promise<
  Array<{
    id: string;
    savedAt: string;
    invoicesCount: number;
    productsCount: number;
    vouchersCount: number;
    accountsCount?: number;
    payload: RelationalWorkspaceSnapshot;
  }>
> {
  try {
    const db = await openRelationalDB();
    const rows = await new Promise<any[]>((resolve, reject) => {
      if (!db.objectStoreNames.contains('auto_snapshots')) {
        resolve([]);
        return;
      }
      const tx = db.transaction('auto_snapshots', 'readonly');
      const store = tx.objectStore('auto_snapshots');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || '')).slice(0, 15);
  } catch {
    return [];
  }
}

export async function clearAndResetLocalIndexedDB(): Promise<boolean> {
  try {
    const db = await openRelationalDB();
    await Promise.all(
      TABLE_STORES.map((storeName) => {
        return new Promise<void>((resolve) => {
          if (!db.objectStoreNames.contains(storeName)) {
            resolve();
            return;
          }
          const tx = db.transaction(storeName, 'readwrite');
          const store = tx.objectStore(storeName);
          store.clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        });
      })
    );
    db.close();
    return true;
  } catch {
    return false;
  }
}

export function verifyForeignKeyIntegrity(data: {
  products: ProductItem[];
  warehouses: Warehouse[];
  invoices: Invoice[];
  vouchers: Voucher[];
  accounts: AccountParty[];
  transfers: StockTransfer[];
  journalEntries: JournalEntry[];
  batches: ProductBatchInfo[];
  cashDrawers: CashDrawer[];
  dailyClosures: DailyClosureRecord[];
  cashAccountTransfers?: CashAccountTransferRecord[];
  openingBalances?: OpeningBalanceRecord[];
  stockAdjustmentVouchers?: StockAdjustmentVoucher[];
  debitCreditNotes?: DebitCreditNoteRecord[];
  costCenters?: CostCenterRecord[];
}): ForeignKeyIntegrityReport {
  const warehouseIds = new Set((data.warehouses || []).map((w) => w.id));
  const productIds = new Set((data.products || []).map((p) => p.id));
  const drawerIds = new Set((data.cashDrawers || []).map((d) => d.id));
  const accountIds = new Set((data.accounts || []).map((a) => a.id));
  const costCenterIds = new Set((data.costCenters || []).map((c) => c.id));
  const invoiceIds = new Set((data.invoices || []).map((i) => i.id));

  const brokenLinks: string[] = [];
  let relationsChecked = 0;
  let accountingBalanced = true;

  // 1. Product -> Warehouse FK
  (data.products || []).forEach((p) => {
    if (p.warehouseId) {
      relationsChecked += 1;
      if (!warehouseIds.has(p.warehouseId)) {
        brokenLinks.push(`الصنف (${p.name}) مرتبط بمستودع غير موجود (${p.warehouseId})`);
      }
    }
  });

  // 2. Invoice Line Items -> Product FK & Warehouse FK
  (data.invoices || []).forEach((inv) => {
    if (inv.warehouseId) {
      relationsChecked += 1;
      if (!warehouseIds.has(inv.warehouseId)) {
        brokenLinks.push(`الفاتورة (${inv.invoiceNumber}) تشير إلى مستودع مفقود (${inv.warehouseId})`);
      }
    }
    (inv.items || []).forEach((line) => {
      relationsChecked += 1;
      if (line.productId && !productIds.has(line.productId)) {
        brokenLinks.push(`بند (${line.productName}) في فاتورة ${inv.invoiceNumber} يشير إلى صنف غير مسجل`);
      }
    });
  });

  // 3. Transfers -> From/To Warehouse & Product FK
  (data.transfers || []).forEach((tr) => {
    relationsChecked += 3;
    if (!warehouseIds.has(tr.fromWarehouseId)) {
      brokenLinks.push(`إذن تحويل (${tr.id}) يشير لمستودع مصدر مفقود`);
    }
    if (!warehouseIds.has(tr.toWarehouseId)) {
      brokenLinks.push(`إذن تحويل (${tr.id}) يشير لمستودع وجهة مفقود`);
    }
    if (tr.productId && !productIds.has(tr.productId)) {
      brokenLinks.push(`إذن تحويل (${tr.productName}) يشير لصنف مفقود`);
    }
  });

  // 4. Batches -> Product FK
  (data.batches || []).forEach((b) => {
    relationsChecked += 1;
    if (b.productId && !productIds.has(b.productId)) {
      brokenLinks.push(`تشغيلة (${b.batchNumber}) تشير لصنف غير موجود`);
    }
  });

  // 5. Daily Closures -> Drawer FK
  (data.dailyClosures || []).forEach((c) => {
    relationsChecked += 1;
    if (c.drawerId && !drawerIds.has(c.drawerId)) {
      brokenLinks.push(`تقفيل (${c.closureNumber}) يشير لخزينة غير موجودة`);
    }
  });

  // 6. Journal Entries double-entry balance check
  (data.journalEntries || []).forEach((je) => {
    relationsChecked += 1;
    const diff = Math.abs((je.totalDebit || 0) - (je.totalCredit || 0));
    if (diff > 0.02) {
      accountingBalanced = false;
      brokenLinks.push(`القيد (${je.entryNumber}) غير متوازن محاسبياً (الفارق: ${diff.toFixed(2)})`);
    }
  });

  // 7. Stock Adjustments -> Product & Warehouse FK
  (data.stockAdjustmentVouchers || []).forEach((adj) => {
    if (adj.warehouseId) {
      relationsChecked += 1;
      if (!warehouseIds.has(adj.warehouseId)) {
        brokenLinks.push(`سند تسوية (${adj.docNumber}) يشير لمستودع مفقود`);
      }
    }
    (adj.lines || []).forEach((line) => {
      relationsChecked += 1;
      if (line.productId && !productIds.has(line.productId)) {
        brokenLinks.push(`بند تسوية (${line.productName}) يشير لصنف غير مسجل`);
      }
    });
  });

  // 8. Debit/Credit Notes -> Party / Counter Account FK
  (data.debitCreditNotes || []).forEach((note) => {
    if (note.partyId) {
      relationsChecked += 1;
      if (!accountIds.has(note.partyId)) {
        brokenLinks.push(`إشعار (${note.noteNumber}) يشير لحساب/طرف غير مسجل`);
      }
    }
    if (note.counterAccountId) {
      relationsChecked += 1;
      if (!accountIds.has(note.counterAccountId)) {
        brokenLinks.push(`إشعار (${note.noteNumber}) يشير لحساب مقابل مفقود`);
      }
    }
  });

  // 9. Cash Account Transfers -> Drawer / Account FK
  (data.cashAccountTransfers || []).forEach((cat) => {
    if (cat.fromId) {
      relationsChecked += 1;
      const validFrom = cat.fromType === 'drawer' ? drawerIds.has(cat.fromId) : accountIds.has(cat.fromId);
      if (!validFrom) {
        brokenLinks.push(`تحويل نقدي (${cat.transferNumber}) يشير لمصدر غير موجود`);
      }
    }
    if (cat.toId) {
      relationsChecked += 1;
      const validTo = cat.toType === 'drawer' ? drawerIds.has(cat.toId) : accountIds.has(cat.toId);
      if (!validTo) {
        brokenLinks.push(`تحويل نقدي (${cat.transferNumber}) يشير لمستلم غير موجود`);
      }
    }
  });

  const totalRecords =
    (data.products?.length || 0) +
    (data.warehouses?.length || 0) +
    (data.invoices?.length || 0) +
    (data.vouchers?.length || 0) +
    (data.accounts?.length || 0) +
    (data.transfers?.length || 0) +
    (data.journalEntries?.length || 0) +
    (data.cashDrawers?.length || 0) +
    (data.dailyClosures?.length || 0) +
    (data.stockAdjustmentVouchers?.length || 0) +
    (data.debitCreditNotes?.length || 0) +
    (data.cashAccountTransfers?.length || 0);

  const penaltyPerBroken = Math.min(100, brokenLinks.length * 10);
  const healthScore = Math.max(0, 100 - penaltyPerBroken);

  return {
    isHealthy: brokenLinks.length === 0,
    healthScore,
    totalRecords,
    totalRelationsChecked: relationsChecked,
    brokenLinks,
    accountingBalanced,
    lastVerifiedAt: new Date().toLocaleTimeString('ar-YE'),
    engineLabel: 'Tajer Soft High-Integrity Relational Engine (IndexedDB v3 + Firestore)',
    storeCounts: {
      الأصناف: data.products?.length || 0,
      المستودعات: data.warehouses?.length || 0,
      الفواتير: data.invoices?.length || 0,
      السندات: data.vouchers?.length || 0,
      الحسابات: data.accounts?.length || 0,
      القيود: data.journalEntries?.length || 0,
      الخزائن: data.cashDrawers?.length || 0,
      التقفيلات: data.dailyClosures?.length || 0,
    },
  };
}
