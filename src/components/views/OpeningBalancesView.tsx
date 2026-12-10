import React, { useState, useMemo, useEffect } from 'react';
import {
  Package,
  Users,
  Wallet,
  History,
  Save,
  Search,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Printer,
  Share2,
  PlusCircle,
  Calculator,
  Building2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { CurrencyCode, OpeningBalanceCategory, OpeningBalanceRecord } from '../../types';
import { RecordMetadataBar } from '../RecordMetadataBar';
import { buildPrintableHtmlDocument, shareProfessionalDocument } from '../../utils/pdfShare';

type OpeningTabId = 'inventory' | 'parties' | 'treasury_accounts' | 'history';

interface DraftInventoryLine {
  quantity: string;
  unitCost: string;
}

interface DraftPartyLine {
  amount: string;
  nature: 'debit' | 'credit';
}

interface DraftTreasuryLine {
  kind: 'drawer' | 'account';
  amount: string;
  nature: 'debit' | 'credit';
}

export const OpeningBalancesView: React.FC = () => {
  const {
    products,
    warehouses,
    accounts,
    cashDrawers,
    currencies,
    openingBalances,
    recordOpeningBalanceBatch,
    getCurrencyRateInYER,
    storeSettings,
    securitySettings,
    openingBalanceInitialTab,
    setOpeningBalanceInitialTab,
    openModal,
    setActiveTab,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<OpeningTabId>(() => {
    if (openingBalanceInitialTab) return openingBalanceInitialTab;
    return 'inventory';
  });

  useEffect(() => {
    if (openingBalanceInitialTab) {
      setActiveSubTab(openingBalanceInitialTab);
      setOpeningBalanceInitialTab(null);
    }
  }, [openingBalanceInitialTab, setOpeningBalanceInitialTab]);

  // Global document header state
  const [date, setDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [mode, setMode] = useState<'set' | 'adjust'>('set');
  const [currencyCode, setCurrencyCode] = useState<CurrencyCode>('YER');
  const [exchangeRate, setExchangeRate] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');
  const [branchName, setBranchName] = useState<string>(
    () =>
      storeSettings.defaultBranchName ||
      (storeSettings.storeName ? `01 - ${storeSettings.storeName}` : '01 - المركز الرئيسي')
  );
  const [fiscalYear, setFiscalYear] = useState<string>(
    () => storeSettings.activeFiscalYear || new Date().getFullYear().toString()
  );

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [warehouseFilter, setWarehouseFilter] = useState<string>('all');
  const [partyFilter, setPartyFilter] = useState<'all' | 'customer' | 'supplier'>('all');
  const [historyFilter, setHistoryFilter] = useState<'all' | OpeningBalanceCategory>('all');
  const [historySearch, setHistorySearch] = useState<string>('');

  // Editable draft maps
  const [invDrafts, setInvDrafts] = useState<Record<string, DraftInventoryLine>>({});
  const [partyDrafts, setPartyDrafts] = useState<Record<string, DraftPartyLine>>({});
  const [treasuryDrafts, setTreasuryDrafts] = useState<Record<string, DraftTreasuryLine>>({});

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const currSymbol =
    currencyCode === 'SAR' ? 'ر.س' : currencyCode === 'USD' ? '$' : 'ر.ي';
  const effectiveRate =
    currencyCode === 'YER' ? 1 : Math.max(0.01, Number(exchangeRate) || 1);

  const handleCurrencyChange = (next: CurrencyCode) => {
    setCurrencyCode(next);
    setExchangeRate(next === 'YER' ? 1 : getCurrencyRateInYER(next));
  };

  // 1. Filtered Inventory Products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (warehouseFilter !== 'all' && p.warehouseId !== warehouseFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, warehouseFilter, searchQuery]);

  // 2. Filtered Customers & Suppliers
  const partyAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((a) => {
      if (a.type !== 'customer' && a.type !== 'supplier') return false;
      if (partyFilter !== 'all' && a.type !== partyFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        (a.phone || '').toLowerCase().includes(q)
      );
    });
  }, [accounts, partyFilter, searchQuery]);

  // 3. Drawers + General Accounts (treasury / bank)
  const treasuryRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const drawerEntries = cashDrawers.map((d) => ({
      key: `drawer:${d.id}`,
      targetId: d.id,
      kind: 'drawer' as const,
      name: d.name,
      subLabel: `صندوق / خزينة (${d.location || 'المركز الرئيسي'})`,
      currentBalanceText: `${d.currentBalance.toLocaleString('en-US')} ${d.currencySymbol}`,
      defaultNature: 'debit' as const,
    }));
    const bankOrGeneral = accounts
      .filter((a) => a.type === 'bank' || a.type === 'treasury')
      .filter((a) => !cashDrawers.some((d) => d.name === a.name))
      .map((a) => ({
        key: `account:${a.id}`,
        targetId: a.id,
        kind: 'account' as const,
        name: a.name,
        subLabel: a.type === 'bank' ? 'حساب بنكي / صرافة' : 'حساب خزينة عام',
        currentBalanceText: `${a.balance.toLocaleString('en-US')} ر.ي`,
        defaultNature: 'debit' as const,
      }));
    const combined = [...drawerEntries, ...bankOrGeneral];
    if (!q) return combined;
    return combined.filter(
      (r) => r.name.toLowerCase().includes(q) || r.subLabel.toLowerCase().includes(q)
    );
  }, [cashDrawers, accounts, searchQuery]);

  // Live totals per tab
  const inventoryTotals = useMemo(() => {
    let linesCount = 0;
    let totalCostCurr = 0;
    products.forEach((p) => {
      const d = invDrafts[p.id];
      if (!d) return;
      const qty = Math.max(0, parseFloat(d.quantity) || 0);
      const cost =
        d.unitCost !== '' && d.unitCost !== undefined
          ? Math.max(0, parseFloat(d.unitCost) || 0)
          : Math.round((p.costPrice / effectiveRate) * 100) / 100;
      if (qty > 0 || (d.quantity !== '' && parseFloat(d.quantity) >= 0 && parseFloat(d.unitCost) > 0)) {
        linesCount++;
        totalCostCurr += qty * cost;
      }
    });
    return {
      linesCount,
      totalCostCurr: Math.round(totalCostCurr * 100) / 100,
      totalCostYER: Math.round(totalCostCurr * effectiveRate * 100) / 100,
    };
  }, [products, invDrafts, effectiveRate]);

  const partyTotals = useMemo(() => {
    let linesCount = 0;
    let totalDebit = 0;
    let totalCredit = 0;
    accounts
      .filter((a) => a.type === 'customer' || a.type === 'supplier')
      .forEach((a) => {
        const d = partyDrafts[a.id];
        if (!d) return;
        const amt = Math.max(0, parseFloat(d.amount) || 0);
        if (amt <= 0) return;
        linesCount++;
        const nature = d.nature || (a.type === 'customer' ? 'debit' : 'credit');
        if (nature === 'debit') totalDebit += amt;
        else totalCredit += amt;
      });
    return {
      linesCount,
      totalDebit: Math.round(totalDebit * 100) / 100,
      totalCredit: Math.round(totalCredit * 100) / 100,
    };
  }, [accounts, partyDrafts]);

  const treasuryTotals = useMemo(() => {
    let linesCount = 0;
    let totalDebit = 0;
    let totalCredit = 0;
    treasuryRows.forEach((row) => {
      const d = treasuryDrafts[row.key];
      if (!d) return;
      const amt = Math.max(0, parseFloat(d.amount) || 0);
      if (amt <= 0) return;
      linesCount++;
      if (d.nature === 'debit') totalDebit += amt;
      else totalCredit += amt;
    });
    return {
      linesCount,
      totalDebit: Math.round(totalDebit * 100) / 100,
      totalCredit: Math.round(totalCredit * 100) / 100,
    };
  }, [treasuryRows, treasuryDrafts]);

  const handleSaveInventoryOpening = () => {
    const whMap = new Map(warehouses.map((w) => [w.id, w.name]));
    const lines = products
      .map((p) => {
        const d = invDrafts[p.id];
        if (!d) return null;
        const qty = Math.max(0, parseFloat(d.quantity) || 0);
        const unitCost =
          d.unitCost !== '' && d.unitCost !== undefined
            ? Math.max(0, parseFloat(d.unitCost) || 0)
            : Math.round((p.costPrice / effectiveRate) * 100) / 100;
        if (qty <= 0 && unitCost <= 0) return null;
        return {
          targetId: p.id,
          targetName: p.name,
          unit: p.unit,
          quantity: qty,
          unitCost,
          amount: Math.round(qty * unitCost * 100) / 100,
          nature: 'debit' as const,
          warehouseId: p.warehouseId,
          warehouseName: whMap.get(p.warehouseId) || 'المخزن الرئيسي',
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const res = recordOpeningBalanceBatch({
      category: 'inventory',
      date,
      mode,
      currencyCode,
      exchangeRate: effectiveRate,
      notes: notes.trim() || 'أرصدة افتتاحية للمخازن والأصناف',
      branchName,
      fiscalYear,
      lines,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setInvDrafts({});
  };

  const handleSavePartiesOpening = (subCategory: 'customer' | 'supplier') => {
    const targetAccs = accounts.filter((a) =>
      partyFilter === 'all' ? a.type === 'customer' || a.type === 'supplier' : a.type === subCategory
    );
    const lines = targetAccs
      .map((a) => {
        const d = partyDrafts[a.id];
        if (!d) return null;
        const amt = Math.max(0, parseFloat(d.amount) || 0);
        if (amt <= 0) return null;
        return {
          targetId: a.id,
          targetName: a.name,
          amount: amt,
          nature: d.nature || (a.type === 'customer' ? 'debit' : 'credit'),
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    const hasCustomers = targetAccs.some(
      (a) => a.type === 'customer' && (parseFloat(partyDrafts[a.id]?.amount || '0') || 0) > 0
    );
    const hasSuppliers = targetAccs.some(
      (a) => a.type === 'supplier' && (parseFloat(partyDrafts[a.id]?.amount || '0') || 0) > 0
    );

    if (hasCustomers && hasSuppliers && partyFilter === 'all') {
      const custLines = lines.filter((l) => accounts.find((a) => a.id === l.targetId)?.type === 'customer');
      const suppLines = lines.filter((l) => accounts.find((a) => a.id === l.targetId)?.type === 'supplier');
      const r1 = recordOpeningBalanceBatch({
        category: 'customer',
        date,
        mode,
        currencyCode,
        exchangeRate: effectiveRate,
        notes: notes.trim() || 'أرصدة افتتاحية للعملاء',
        branchName,
        fiscalYear,
        lines: custLines,
      });
      const r2 = recordOpeningBalanceBatch({
        category: 'supplier',
        date,
        mode,
        currencyCode,
        exchangeRate: effectiveRate,
        notes: notes.trim() || 'أرصدة افتتاحية للموردين',
        branchName,
        fiscalYear,
        lines: suppLines,
      });
      const ok = r1.ok && r2.ok;
      setFeedback({
        ok,
        text: ok
          ? `تم ترحيل الأرصدة الافتتاحية للعملاء (${r1.record?.docNumber}) والموردين (${r2.record?.docNumber}) بنجاح.`
          : r1.message || r2.message,
      });
      if (ok) setPartyDrafts({});
      return;
    }

    const cat: OpeningBalanceCategory =
      partyFilter === 'supplier' || (!hasCustomers && hasSuppliers) ? 'supplier' : 'customer';

    const res = recordOpeningBalanceBatch({
      category: cat,
      date,
      mode,
      currencyCode,
      exchangeRate: effectiveRate,
      notes: notes.trim() || `أرصدة افتتاحية (${cat === 'customer' ? 'العملاء' : 'الموردين'})`,
      branchName,
      fiscalYear,
      lines,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPartyDrafts({});
  };

  const handleSaveTreasuryOpening = () => {
    const drawerLines: Array<{ targetId: string; targetName: string; amount: number; nature: 'debit' | 'credit' }> = [];
    const accLines: Array<{ targetId: string; targetName: string; amount: number; nature: 'debit' | 'credit' }> = [];

    treasuryRows.forEach((row) => {
      const d = treasuryDrafts[row.key];
      if (!d) return;
      const amt = Math.max(0, parseFloat(d.amount) || 0);
      if (amt <= 0) return;
      const payload = {
        targetId: row.targetId,
        targetName: row.name,
        amount: amt,
        nature: d.nature || row.defaultNature,
      };
      if (row.kind === 'drawer') drawerLines.push(payload);
      else accLines.push(payload);
    });

    if (drawerLines.length === 0 && accLines.length === 0) {
      setFeedback({ ok: false, text: 'يرجى إدخال رصيد افتتاحي لصندوق أو حساب بنكي واحد على الأقل.' });
      return;
    }

    let finalOk = true;
    const msgs: string[] = [];

    if (drawerLines.length > 0) {
      const res = recordOpeningBalanceBatch({
        category: 'drawer',
        date,
        mode,
        currencyCode,
        exchangeRate: effectiveRate,
        notes: notes.trim() || 'أرصدة افتتاحية للصناديق والخزائن',
        branchName,
        fiscalYear,
        lines: drawerLines,
      });
      finalOk = finalOk && res.ok;
      msgs.push(res.message);
    }

    if (accLines.length > 0) {
      const res = recordOpeningBalanceBatch({
        category: 'account',
        date,
        mode,
        currencyCode,
        exchangeRate: effectiveRate,
        notes: notes.trim() || 'أرصدة افتتاحية للحسابات البنكية والعامة',
        branchName,
        fiscalYear,
        lines: accLines,
      });
      finalOk = finalOk && res.ok;
      msgs.push(res.message);
    }

    setFeedback({ ok: finalOk, text: msgs.join(' — ') });
    if (finalOk) setTreasuryDrafts({});
  };

  const getCategoryLabel = (cat: OpeningBalanceCategory) => {
    switch (cat) {
      case 'inventory':
        return 'المخازن والأصناف';
      case 'customer':
        return 'العملاء';
      case 'supplier':
        return 'الموردين';
      case 'drawer':
        return 'الصناديق والخزائن';
      case 'account':
        return 'البنوك والحسابات';
    }
  };

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return openingBalances.filter((rec) => {
      if (historyFilter !== 'all' && rec.category !== historyFilter) return false;
      if (!q) return true;
      return (
        rec.docNumber.toLowerCase().includes(q) ||
        (rec.notes || '').toLowerCase().includes(q) ||
        rec.createdBy.toLowerCase().includes(q) ||
        (rec.branchName || '').toLowerCase().includes(q) ||
        rec.lines.some((l) => l.targetName.toLowerCase().includes(q))
      );
    });
  }, [openingBalances, historyFilter, historySearch]);

  const handlePrintRecord = (rec: OpeningBalanceRecord, modeAction: 'print' | 'share') => {
    const payload = {
      title: `سند أرصدة افتتاحية (${getCategoryLabel(rec.category)})`,
      subtitle: `رقم المستند: ${rec.docNumber} · الفرع: ${rec.branchName || '01 - المركز الرئيسي'} · السنة المالية: ${rec.fiscalYear || '2026'} · المدخل: ${rec.createdBy}`,
      storeName: storeSettings.storeName,
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
      currencyLabel: `${rec.currencySymbol} (سعر الصرف: ${rec.exchangeRate})`,
      dateLabel: `${rec.date}`,
      tableHeaders: ['#', 'البيان / الصنف / الحساب', 'الكمية', 'الطبيعة', 'المبلغ', 'المعادل (ر.ي)'],
      tableRows: rec.lines.map((l, idx) => [
        String(idx + 1),
        l.targetName,
        l.quantity !== undefined ? `${l.quantity} ${l.unit || ''}` : '—',
        l.nature === 'debit' ? 'مدين' : 'دائن',
        `${l.amount.toLocaleString('en-US')} ${l.currencySymbol}`,
        `${l.amountBaseYER.toLocaleString('en-US')} ر.ي`,
      ]),
      summaryRows: [
        { label: 'عدد البنود', value: String(rec.lines.length) },
        { label: 'الإجمالي بالعملة الأساسية', value: `${rec.totalBaseYER.toLocaleString('en-US')} ر.ي` },
        { label: 'الفرع / السنة المالية', value: `${rec.branchName || '—'} · ${rec.fiscalYear || '—'}` },
        { label: 'المستخدم المدخل', value: rec.createdBy },
      ],
      footerNote: rec.notes || 'مستند أرصدة افتتاحية مرحل آلياً — نظام تاجر سوفت',
      fileName: `opening-${rec.docNumber}`,
    };

    if (modeAction === 'share') {
      shareProfessionalDocument(payload).then((res) =>
        setFeedback({ ok: true, text: res.message })
      );
      return;
    }

    const html = buildPrintableHtmlDocument(payload);
    const w = window.open('', '_blank', 'width=900,height=700');
    if (w) {
      w.document.open();
      w.document.write(html);
      w.document.close();
      w.focus();
      setTimeout(() => w.print(), 250);
    } else {
      setFeedback({ ok: false, text: 'يرجى السماح بالنوافذ المنبثقة لفتح معاينة الطباعة أو استخدام زر المشاركة.' });
    }
  };

  return (
    <div className="space-y-3 pb-10">
      {/* Onyx Top Header & Sub-Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
              <Building2 className="w-5 h-5 text-teal-600 dark:text-teal-400 shrink-0" />
              <span>الأرصدة الافتتاحية للمخازن والحسابات والأطراف</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              تأسيس الأرصدة الافتتاحية بالعملات الثلاث (يمني / سعودي / دولار) مع توليد القيد الافتتاحي المتوازن تلقائياً.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => openModal('newProduct')}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-teal-600" />
              <span>صنف جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('accounts')}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5 text-sky-600" />
              <span>حساب / عميل / مورد</span>
            </button>
          </div>
        </div>

        {/* 4 Category Tabs */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
          {[
            { id: 'inventory' as const, label: 'المخازن والأصناف', icon: Package },
            { id: 'parties' as const, label: 'العملاء والموردين', icon: Users },
            { id: 'treasury_accounts' as const, label: 'الصناديق والبنوك والحسابات', icon: Wallet },
            { id: 'history' as const, label: `سجل الأرصدة (${openingBalances.length})`, icon: History },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveSubTab(t.id);
                  setFeedback(null);
                }}
                className={`min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Shared Document Parameters (hidden in history) */}
        {activeSubTab !== 'history' && (
          <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  تاريخ الرصيد الافتتاحي
                </label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  طريقة الاعتماد
                </label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as 'set' | 'adjust')}
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="set">اعتماد كرصيد افتتاحي صافي (استبدال)</option>
                  <option value="adjust">إضافة فوق الرصيد الحالي</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  عملة الإدخال
                </label>
                <select
                  value={currencyCode}
                  onChange={(e) => handleCurrencyChange(e.target.value as CurrencyCode)}
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {currencies.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.name} ({c.symbol})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  سعر الصرف مقابل اليمني
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  disabled={currencyCode === 'YER'}
                  value={currencyCode === 'YER' ? 1 : exchangeRate}
                  onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1)}
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 disabled:bg-slate-100 dark:disabled:bg-slate-800/40 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                  ملاحظات المستند
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="مثال: جرد بداية العام المالي..."
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <RecordMetadataBar
              editable
              branchName={branchName}
              fiscalYear={fiscalYear}
              createdBy={securitySettings.activeUserName}
              onBranchChange={setBranchName}
              onFiscalYearChange={setFiscalYear}
            />
          </div>
        )}
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* TAB 1: INVENTORY & WAREHOUSES */}
      {activeSubTab === 'inventory' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم الصنف أو الباركود..."
                  className="w-full min-h-[42px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
                aria-label="تصفية حسب المخزن"
              >
                <option value="all">كل المخازن ({warehouses.length})</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs font-bold text-slate-600 dark:text-slate-300 flex items-center gap-2 font-mono tabular-nums">
                <span>البنود المعدلة: {inventoryTotals.linesCount}</span>
                <span>·</span>
                <span className="text-teal-700 dark:text-teal-400">
                  الإجمالي: {inventoryTotals.totalCostCurr.toLocaleString('en-US')} {currSymbol}
                </span>
                {currencyCode !== 'YER' && (
                  <>
                    <span>·</span>
                    <span className="text-slate-500">
                      ({inventoryTotals.totalCostYER.toLocaleString('en-US')} ر.ي)
                    </span>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={handleSaveInventoryOpening}
                className="min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>ترحيل افتتاحي المخازن</span>
              </button>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">الصنف / الباركود</th>
                  <th className="py-2.5 px-3">المخزن والوحدة</th>
                  <th className="py-2.5 px-3 text-center">الكمية الحالية</th>
                  <th className="py-2.5 px-3 text-center w-36">الكمية الافتتاحية</th>
                  <th className="py-2.5 px-3 text-center w-36">التكلفة ({currSymbol})</th>
                  <th className="py-2.5 px-3 text-center">القيمة الافتتاحية ({currSymbol})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredProducts.map((p) => {
                  const whName = warehouses.find((w) => w.id === p.warehouseId)?.name || 'المخزن';
                  const draft = invDrafts[p.id];
                  const qtyNum = Math.max(0, parseFloat(draft?.quantity || '0') || 0);
                  const defaultUnitCost = Math.round((p.costPrice / effectiveRate) * 100) / 100;
                  const costVal =
                    draft?.unitCost !== undefined && draft.unitCost !== ''
                      ? Math.max(0, parseFloat(draft.unitCost) || 0)
                      : defaultUnitCost;
                  const lineTotal = Math.round(qtyNum * costVal * 100) / 100;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">{p.name}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{p.barcode}</div>
                      </td>
                      <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                        <div>{whName}</div>
                        <div className="text-[11px] text-slate-400">الوحدة: {p.unit}</div>
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
                        {p.quantity.toLocaleString('en-US')} {p.unit}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft?.quantity ?? ''}
                          placeholder={String(p.quantity)}
                          onChange={(e) =>
                            setInvDrafts((prev) => ({
                              ...prev,
                              [p.id]: {
                                quantity: e.target.value,
                                unitCost: prev[p.id]?.unitCost ?? String(defaultUnitCost),
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 text-center font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft?.unitCost ?? String(defaultUnitCost)}
                          onChange={(e) =>
                            setInvDrafts((prev) => ({
                              ...prev,
                              [p.id]: {
                                quantity: prev[p.id]?.quantity ?? '',
                                unitCost: e.target.value,
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 text-center font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-black tabular-nums text-teal-700 dark:text-teal-400">
                        {lineTotal > 0 ? `${lineTotal.toLocaleString('en-US')} ${currSymbol}` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {filteredProducts.map((p) => {
              const whName = warehouses.find((w) => w.id === p.warehouseId)?.name || 'المخزن';
              const draft = invDrafts[p.id];
              const qtyNum = Math.max(0, parseFloat(draft?.quantity || '0') || 0);
              const defaultUnitCost = Math.round((p.costPrice / effectiveRate) * 100) / 100;
              const costVal =
                draft?.unitCost !== undefined && draft.unitCost !== ''
                  ? Math.max(0, parseFloat(draft.unitCost) || 0)
                  : defaultUnitCost;
              const lineTotal = Math.round(qtyNum * costVal * 100) / 100;

              return (
                <div
                  key={p.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {p.name}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono">
                        {p.barcode} · {whName} · الحالي: {p.quantity} {p.unit}
                      </div>
                    </div>
                    {lineTotal > 0 && (
                      <div className="text-xs font-mono font-black tabular-nums text-teal-700 dark:text-teal-400 shrink-0">
                        {lineTotal.toLocaleString('en-US')} {currSymbol}
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">
                        الكمية الافتتاحية ({p.unit})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft?.quantity ?? ''}
                        placeholder={String(p.quantity)}
                        onChange={(e) =>
                          setInvDrafts((prev) => ({
                            ...prev,
                            [p.id]: {
                              quantity: e.target.value,
                              unitCost: prev[p.id]?.unitCost ?? String(defaultUnitCost),
                            },
                          }))
                        }
                        className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-500 mb-1">
                        التكلفة ({currSymbol})
                      </label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={draft?.unitCost ?? String(defaultUnitCost)}
                        onChange={(e) =>
                          setInvDrafts((prev) => ({
                            ...prev,
                            [p.id]: {
                              quantity: prev[p.id]?.quantity ?? '',
                              unitCost: e.target.value,
                            },
                          }))
                        }
                        className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: CUSTOMERS & SUPPLIERS */}
      {activeSubTab === 'parties' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
              <div className="relative flex-1 min-w-[180px]">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="بحث باسم العميل أو المورد أو الهاتف..."
                  className="w-full min-h-[42px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>

              <select
                value={partyFilter}
                onChange={(e) => setPartyFilter(e.target.value as 'all' | 'customer' | 'supplier')}
                className="min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
              >
                <option value="all">العملاء والموردين</option>
                <option value="customer">العملاء فقط</option>
                <option value="supplier">الموردين فقط</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <span>البنود: {partyTotals.linesCount}</span>
                <span>·</span>
                <span className="text-rose-600 dark:text-rose-400">
                  مدين: {partyTotals.totalDebit.toLocaleString('en-US')} {currSymbol}
                </span>
                <span>·</span>
                <span className="text-emerald-600 dark:text-emerald-400">
                  دائن: {partyTotals.totalCredit.toLocaleString('en-US')} {currSymbol}
                </span>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleSavePartiesOpening(partyFilter === 'supplier' ? 'supplier' : 'customer')
                }
                className="min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>ترحيل افتتاحي العملاء والموردين</span>
              </button>
            </div>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">اسم العميل / المورد</th>
                  <th className="py-2.5 px-3">التصنيف</th>
                  <th className="py-2.5 px-3 text-center">الرصيد الحالي (ر.ي)</th>
                  <th className="py-2.5 px-3 text-center w-44">طبيعة الرصيد</th>
                  <th className="py-2.5 px-3 text-center w-40">الرصيد الافتتاحي ({currSymbol})</th>
                  <th className="py-2.5 px-3 text-center">المعادل (ر.ي)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {partyAccounts.map((acc) => {
                  const defaultNat: 'debit' | 'credit' = acc.type === 'customer' ? 'debit' : 'credit';
                  const draft = partyDrafts[acc.id];
                  const nat = draft?.nature || defaultNat;
                  const amtNum = Math.max(0, parseFloat(draft?.amount || '0') || 0);
                  const yerEq = Math.round(amtNum * effectiveRate * 100) / 100;

                  return (
                    <tr key={acc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3">
                        <div className="font-bold text-slate-900 dark:text-white">{acc.name}</div>
                        {acc.phone && (
                          <div className="text-[11px] font-mono text-slate-500">{acc.phone}</div>
                        )}
                      </td>
                      <td className="py-2 px-3 font-bold text-slate-600 dark:text-slate-300">
                        {acc.type === 'customer' ? 'عميل' : 'مورد'}
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
                        {Math.abs(acc.balance).toLocaleString('en-US')} ر.ي{' '}
                        <span className="text-[10px] text-slate-400">
                          ({acc.balance < 0 ? 'مدين' : acc.balance > 0 ? 'دائن' : 'متزن'})
                        </span>
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={nat}
                          onChange={(e) =>
                            setPartyDrafts((prev) => ({
                              ...prev,
                              [acc.id]: {
                                amount: prev[acc.id]?.amount ?? '',
                                nature: e.target.value as 'debit' | 'credit',
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          <option value="debit">مدين (عليه لنا)</option>
                          <option value="credit">دائن (له عندنا)</option>
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft?.amount ?? ''}
                          placeholder="0.00"
                          onChange={(e) =>
                            setPartyDrafts((prev) => ({
                              ...prev,
                              [acc.id]: {
                                amount: e.target.value,
                                nature: prev[acc.id]?.nature ?? defaultNat,
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 text-center font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-black tabular-nums text-teal-700 dark:text-teal-400">
                        {yerEq > 0 ? `${yerEq.toLocaleString('en-US')} ر.ي` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="md:hidden space-y-2.5">
            {partyAccounts.map((acc) => {
              const defaultNat: 'debit' | 'credit' = acc.type === 'customer' ? 'debit' : 'credit';
              const draft = partyDrafts[acc.id];
              const nat = draft?.nature || defaultNat;
              const amtNum = Math.max(0, parseFloat(draft?.amount || '0') || 0);
              const yerEq = Math.round(amtNum * effectiveRate * 100) / 100;

              return (
                <div
                  key={acc.id}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {acc.name}{' '}
                        <span className="text-[10px] font-bold text-slate-500">
                          ({acc.type === 'customer' ? 'عميل' : 'مورد'})
                        </span>
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                        الرصيد الحالي: {Math.abs(acc.balance).toLocaleString('en-US')} ر.ي
                      </div>
                    </div>
                    {yerEq > 0 && (
                      <div className="text-xs font-mono font-black tabular-nums text-teal-700 dark:text-teal-400">
                        {yerEq.toLocaleString('en-US')} ر.ي
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={nat}
                      onChange={(e) =>
                        setPartyDrafts((prev) => ({
                          ...prev,
                          [acc.id]: {
                            amount: prev[acc.id]?.amount ?? '',
                            nature: e.target.value as 'debit' | 'credit',
                          },
                        }))
                      }
                      className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="debit">مدين (عليه لنا)</option>
                      <option value="credit">دائن (له عندنا)</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft?.amount ?? ''}
                      placeholder={`المبلغ (${currSymbol})`}
                      onChange={(e) =>
                        setPartyDrafts((prev) => ({
                          ...prev,
                          [acc.id]: {
                            amount: e.target.value,
                            nature: prev[acc.id]?.nature ?? defaultNat,
                          },
                        }))
                      }
                      className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: CASH DRAWERS, BANKS & GENERAL ACCOUNTS */}
      {activeSubTab === 'treasury_accounts' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="بحث في الصناديق أو البنوك أو الحسابات..."
                className="w-full min-h-[42px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="text-xs font-mono font-bold tabular-nums text-slate-600 dark:text-slate-300 flex items-center gap-2">
                <span>الحسابات المعدلة: {treasuryTotals.linesCount}</span>
                <span>·</span>
                <span className="text-teal-700 dark:text-teal-400">
                  مدين (نقدية): {treasuryTotals.totalDebit.toLocaleString('en-US')} {currSymbol}
                </span>
              </div>

              <button
                type="button"
                onClick={handleSaveTreasuryOpening}
                className="min-h-[44px] px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
              >
                <Save className="w-4 h-4 shrink-0" />
                <span>ترحيل افتتاحي الصناديق والحسابات</span>
              </button>
            </div>
          </div>

          <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200 dark:border-slate-800">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold border-b border-slate-200 dark:border-slate-700">
                <tr>
                  <th className="py-2.5 px-3">الصندوق / الحساب</th>
                  <th className="py-2.5 px-3">التصنيف</th>
                  <th className="py-2.5 px-3 text-center">الرصيد الحالي</th>
                  <th className="py-2.5 px-3 text-center w-40">الطبيعة المحاسبية</th>
                  <th className="py-2.5 px-3 text-center w-40">الرصيد الافتتاحي ({currSymbol})</th>
                  <th className="py-2.5 px-3 text-center">المعادل (ر.ي)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {treasuryRows.map((row) => {
                  const draft = treasuryDrafts[row.key];
                  const nat = draft?.nature || row.defaultNature;
                  const amt = Math.max(0, parseFloat(draft?.amount || '0') || 0);
                  const yerEq = Math.round(amt * effectiveRate * 100) / 100;

                  return (
                    <tr key={row.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3 font-bold text-slate-900 dark:text-white">
                        {row.name}
                      </td>
                      <td className="py-2 px-3 text-slate-500 dark:text-slate-400">
                        {row.subLabel}
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-bold tabular-nums text-slate-700 dark:text-slate-300">
                        {row.currentBalanceText}
                      </td>
                      <td className="py-2 px-3">
                        <select
                          value={nat}
                          onChange={(e) =>
                            setTreasuryDrafts((prev) => ({
                              ...prev,
                              [row.key]: {
                                kind: row.kind,
                                amount: prev[row.key]?.amount ?? '',
                                nature: e.target.value as 'debit' | 'credit',
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                        >
                          <option value="debit">مدين (أصل / رصيد متاح)</option>
                          <option value="credit">دائن (التزام / سحب مكشوف)</option>
                        </select>
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={draft?.amount ?? ''}
                          placeholder="0.00"
                          onChange={(e) =>
                            setTreasuryDrafts((prev) => ({
                              ...prev,
                              [row.key]: {
                                kind: row.kind,
                                amount: e.target.value,
                                nature: prev[row.key]?.nature ?? row.defaultNature,
                              },
                            }))
                          }
                          className="w-full min-h-[38px] px-2 text-center font-mono font-bold tabular-nums rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-black tabular-nums text-teal-700 dark:text-teal-400">
                        {yerEq > 0 ? `${yerEq.toLocaleString('en-US')} ر.ي` : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden space-y-2.5">
            {treasuryRows.map((row) => {
              const draft = treasuryDrafts[row.key];
              const nat = draft?.nature || row.defaultNature;
              const amt = Math.max(0, parseFloat(draft?.amount || '0') || 0);
              const yerEq = Math.round(amt * effectiveRate * 100) / 100;

              return (
                <div
                  key={row.key}
                  className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 dark:text-white">
                        {row.name}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {row.subLabel} · الحالي: {row.currentBalanceText}
                      </div>
                    </div>
                    {yerEq > 0 && (
                      <div className="text-xs font-mono font-black tabular-nums text-teal-700 dark:text-teal-400">
                        {yerEq.toLocaleString('en-US')} ر.ي
                      </div>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={nat}
                      onChange={(e) =>
                        setTreasuryDrafts((prev) => ({
                          ...prev,
                          [row.key]: {
                            kind: row.kind,
                            amount: prev[row.key]?.amount ?? '',
                            nature: e.target.value as 'debit' | 'credit',
                          },
                        }))
                      }
                      className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-slate-900 dark:text-white"
                    >
                      <option value="debit">مدين (أصل متاح)</option>
                      <option value="credit">دائن (مكشوف/التزام)</option>
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={draft?.amount ?? ''}
                      placeholder={`المبلغ (${currSymbol})`}
                      onChange={(e) =>
                        setTreasuryDrafts((prev) => ({
                          ...prev,
                          [row.key]: {
                            kind: row.kind,
                            amount: e.target.value,
                            nature: prev[row.key]?.nature ?? row.defaultNature,
                          },
                        }))
                      }
                      className="w-full min-h-[44px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: HISTORY LOG OF OPENING BALANCES */}
      {activeSubTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="بحث برقم المستند، المستخدم، الفرع، أو اسم البند..."
                className="w-full min-h-[42px] pr-9 pl-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <select
              value={historyFilter}
              onChange={(e) => setHistoryFilter(e.target.value as 'all' | OpeningBalanceCategory)}
              className="min-h-[42px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold text-slate-800 dark:text-slate-200"
            >
              <option value="all">كل أقسام الأرصدة الافتتاحية</option>
              <option value="inventory">المخازن والأصناف</option>
              <option value="customer">العملاء</option>
              <option value="supplier">الموردين</option>
              <option value="drawer">الصناديق والخزائن</option>
              <option value="account">البنوك والحسابات</option>
            </select>
          </div>

          {filteredHistory.length === 0 ? (
            <div className="py-12 text-center space-y-2 text-slate-500 dark:text-slate-400">
              <Calculator className="w-8 h-8 mx-auto text-slate-400" />
              <p className="text-xs font-bold">لا توجد سندات أرصدة افتتاحية مسجلة مطابقة للبحث حتى الآن.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredHistory.map((rec) => (
                <div
                  key={rec.id}
                  className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/35 space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold text-slate-900 dark:text-white">
                        <span className="font-mono text-teal-700 dark:text-teal-400">{rec.docNumber}</span>
                        <span>·</span>
                        <span>{getCategoryLabel(rec.category)}</span>
                        <span>·</span>
                        <span className="text-slate-500 dark:text-slate-400 font-semibold">
                          {rec.mode === 'set' ? 'رصيد افتتاحي صافي' : 'إضافة رصيد'}
                        </span>
                      </div>
                      {rec.notes && (
                        <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                          {rec.notes}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-mono font-black tabular-nums text-slate-900 dark:text-white pl-2">
                        {rec.totalBaseYER.toLocaleString('en-US')} ر.ي ({rec.lines.length} بنود)
                      </span>
                      <button
                        type="button"
                        onClick={() => openModal('transactionJournal', { sourceRef: rec.docNumber })}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <BookOpen className="w-3.5 h-3.5 text-teal-600" />
                        <span>القيد</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintRecord(rec, 'print')}
                        className="min-h-[36px] px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 text-[11px] font-bold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5 text-sky-600" />
                        <span>طباعة</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePrintRecord(rec, 'share')}
                        className="min-h-[36px] px-2.5 rounded-lg bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-[11px] font-bold text-white inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>مشاركة</span>
                      </button>
                    </div>
                  </div>

                  <RecordMetadataBar
                    compact
                    branchName={rec.branchName}
                    fiscalYear={rec.fiscalYear}
                    createdBy={rec.createdBy}
                    createdAt={rec.createdAt}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
