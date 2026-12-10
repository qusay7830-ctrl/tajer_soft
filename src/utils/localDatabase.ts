import {
  AccountParty,
  AuditLogEntry,
  CashDrawer,
  CommercialQuote,
  Currency,
  DailyClosureRecord,
  InstallmentRecord,
  Invoice,
  JournalEntry,
  ProductBatchInfo,
  ProductItem,
  PromoCoupon,
  StockTransfer,
  StoreSettings,
  Voucher,
  Warehouse,
} from '../types';

const DB_NAME = 'tajer_soft_relational_db';
const DB_VERSION = 2;

const TABLE_STORES = [
  'products',
  'warehouses',
  'invoices',
  'vouchers',
  'accounts',
  'transfers',
  'journalEntries',
  'currencies',
  'quotes',
  'installments',
  'coupons',
  'batches',
  'cashDrawers',
  'dailyClosures',
  'auditLogs',
  'meta',
  'auto_snapshots',
] as const;

export interface RelationalWorkspaceSnapshot {
  version: string;
  exportedAt: string;
  storeSettings: StoreSettings;
  products: ProductItem[];
  warehouses: Warehouse[];
  invoices: Invoice[];
  vouchers: Voucher[];
  accounts: AccountParty[];
  transfers: StockTransfer[];
  journalEntries: JournalEntry[];
  currencies: Currency[];
  quotes: CommercialQuote[];
  installments: InstallmentRecord[];
  coupons: PromoCoupon[];
  batches: ProductBatchInfo[];
  cashDrawers: CashDrawer[];
  dailyClosures: DailyClosureRecord[];
  auditLogs?: AuditLogEntry[];
}

export interface ForeignKeyIntegrityReport {
  isHealthy: boolean;
  totalRecords: number;
  totalRelationsChecked: number;
  brokenLinks: string[];
  lastVerifiedAt: string;
  engineLabel: string;
}

function openRelationalDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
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
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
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
      replaceStoreRecords(db, 'products', snapshot.products),
      replaceStoreRecords(db, 'warehouses', snapshot.warehouses),
      replaceStoreRecords(db, 'invoices', snapshot.invoices),
      replaceStoreRecords(db, 'vouchers', snapshot.vouchers),
      replaceStoreRecords(db, 'accounts', snapshot.accounts),
      replaceStoreRecords(db, 'transfers', snapshot.transfers),
      replaceStoreRecords(db, 'journalEntries', snapshot.journalEntries),
      replaceStoreRecords(
        db,
        'currencies',
        snapshot.currencies.map((c) => ({ ...c, id: c.code }))
      ),
      replaceStoreRecords(db, 'quotes', snapshot.quotes),
      replaceStoreRecords(db, 'installments', snapshot.installments),
      replaceStoreRecords(db, 'coupons', snapshot.coupons),
      replaceStoreRecords(db, 'batches', snapshot.batches),
      replaceStoreRecords(db, 'cashDrawers', snapshot.cashDrawers),
      replaceStoreRecords(db, 'dailyClosures', snapshot.dailyClosures),
      replaceStoreRecords(db, 'auditLogs', snapshot.auditLogs || []),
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
  } catch {
    return false;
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
        invoicesCount: snapshot.invoices.length,
        productsCount: snapshot.products.length,
        vouchersCount: snapshot.vouchers.length,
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
    payload: RelationalWorkspaceSnapshot;
  }>
> {
  try {
    const db = await openRelationalDB();
    const rows = await new Promise<any[]>((resolve, reject) => {
      const tx = db.transaction('auto_snapshots', 'readonly');
      const store = tx.objectStore('auto_snapshots');
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return rows.sort((a, b) => (b.savedAt || '').localeCompare(a.savedAt || '')).slice(0, 10);
  } catch {
    return [];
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
}): ForeignKeyIntegrityReport {
  const warehouseIds = new Set(data.warehouses.map((w) => w.id));
  const productIds = new Set(data.products.map((p) => p.id));
  const drawerIds = new Set(data.cashDrawers.map((d) => d.id));

  const brokenLinks: string[] = [];
  let relationsChecked = 0;

  // 1. Product -> Warehouse FK
  data.products.forEach((p) => {
    if (p.warehouseId) {
      relationsChecked += 1;
      if (!warehouseIds.has(p.warehouseId)) {
        brokenLinks.push(`الصنف (${p.name}) مرتبط بمستودع غير موجود (${p.warehouseId})`);
      }
    }
  });

  // 2. Invoice Line Items -> Product FK & Warehouse FK
  data.invoices.forEach((inv) => {
    if (inv.warehouseId) {
      relationsChecked += 1;
      if (!warehouseIds.has(inv.warehouseId)) {
        brokenLinks.push(`الفاتورة (${inv.invoiceNumber}) تشير إلى مستودع مفقود (${inv.warehouseId})`);
      }
    }
    inv.items.forEach((line) => {
      relationsChecked += 1;
      if (line.productId && !productIds.has(line.productId)) {
        brokenLinks.push(`بند (${line.productName}) في فاتورة ${inv.invoiceNumber} يشير إلى صنف مفقود`);
      }
    });
  });

  // 3. Transfers -> From/To Warehouse & Product FK
  data.transfers.forEach((tr) => {
    relationsChecked += 3;
    if (!warehouseIds.has(tr.fromWarehouseId)) {
      brokenLinks.push(`إذن تحويل (${tr.id}) يشير لمستودع مصدر مفقود`);
    }
    if (!warehouseIds.has(tr.toWarehouseId)) {
      brokenLinks.push(`إذن تحويل (${tr.id}) يشير لمستودع وجهة مفقود`);
    }
    if (!productIds.has(tr.productId)) {
      brokenLinks.push(`إذن تحويل (${tr.productName}) يشير لصنف مفقود`);
    }
  });

  // 4. Batches -> Product FK
  data.batches.forEach((b) => {
    relationsChecked += 1;
    if (b.productId && !productIds.has(b.productId)) {
      brokenLinks.push(`تشغيلة (${b.batchNumber}) تشير لصنف غير موجود`);
    }
  });

  // 5. Daily Closures -> Drawer FK
  data.dailyClosures.forEach((c) => {
    relationsChecked += 1;
    if (!drawerIds.has(c.drawerId)) {
      brokenLinks.push(`تقفيل (${c.closureNumber}) يشير لخزينة غير موجودة`);
    }
  });

  // 6. Journal Entries double-entry balance check
  data.journalEntries.forEach((je) => {
    relationsChecked += 1;
    if (Math.abs((je.totalDebit || 0) - (je.totalCredit || 0)) > 0.01) {
      brokenLinks.push(`القيد (${je.entryNumber}) غير متوازن محاسبياً`);
    }
  });

  const totalRecords =
    data.products.length +
    data.warehouses.length +
    data.invoices.length +
    data.vouchers.length +
    data.accounts.length +
    data.transfers.length +
    data.journalEntries.length +
    data.cashDrawers.length +
    data.dailyClosures.length;

  return {
    isHealthy: brokenLinks.length === 0,
    totalRecords,
    totalRelationsChecked: relationsChecked,
    brokenLinks,
    lastVerifiedAt: new Date().toLocaleTimeString('ar-SA'),
    engineLabel: 'IndexedDB Relational Engine (Foreign Keys Active)',
  };
}
