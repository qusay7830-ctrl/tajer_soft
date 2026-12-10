import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderTree,
  BarChart3,
  FileSpreadsheet,
  Plus,
  Edit3,
  Trash2,
  Power,
  Search,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Printer,
  Share2,
  MessageCircle,
  Download,
  ChevronDown,
  ChevronLeft,
  Save,
  RotateCcw,
  Layers,
  TrendingUp,
  TrendingDown,
  Wallet,
  Building2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  CostCenterCategory,
  CostCenterRecord,
  CurrencyCode,
} from '../../types';
import { RecordMetadataBar } from '../RecordMetadataBar';
import {
  buildPrintableHtmlDocument,
  buildWhatsappShareHref,
  PdfSharePayload,
  shareProfessionalDocument,
} from '../../utils/pdfShare';

type CostCenterTab = 'tree' | 'pnl' | 'ledger';

const CATEGORY_LABELS: Record<CostCenterCategory, string> = {
  branch: 'فرع / نقطة بيع',
  department: 'قسم / إدارة',
  project: 'مشروع / عقد',
  sales_channel: 'قناة بيع وتوزيع',
  warehouse: 'مخزن / مستودع',
};

interface CenterFinancialStats {
  centerId: string;
  salesCount: number;
  purchasesCount: number;
  vouchersCount: number;
  journalsCount: number;
  txCount: number;
  netSalesYER: number;
  netPurchasesYER: number;
  receiptVouchersYER: number;
  paymentVouchersYER: number;
  manualJournalCreditYER: number;
  manualJournalDebitYER: number;
  totalRevenueYER: number;
  totalCostYER: number;
  netProfitYER: number;
}

interface LedgerRow {
  id: string;
  date: string;
  docNumber: string;
  docType: 'sales' | 'purchases' | 'vouchers' | 'journals';
  docLabel: string;
  partyOrAccount: string;
  description: string;
  costCenterId: string;
  costCenterLabel: string;
  inflowYER: number;
  outflowYER: number;
  netEffectYER: number;
  currencyNote?: string;
}

const createEmptyStats = (centerId: string): CenterFinancialStats => ({
  centerId,
  salesCount: 0,
  purchasesCount: 0,
  vouchersCount: 0,
  journalsCount: 0,
  txCount: 0,
  netSalesYER: 0,
  netPurchasesYER: 0,
  receiptVouchersYER: 0,
  paymentVouchersYER: 0,
  manualJournalCreditYER: 0,
  manualJournalDebitYER: 0,
  totalRevenueYER: 0,
  totalCostYER: 0,
  netProfitYER: 0,
});

export const CostCentersView: React.FC = () => {
  const {
    costCenters,
    addCostCenter,
    updateCostCenter,
    toggleCostCenterActive,
    deleteCostCenter,
    seedStandardCostCenters,
    invoices,
    vouchers,
    journalEntries,
    convertToBaseYER,
    getCurrencyRateInYER,
    storeSettings,
    securitySettings,
    costCenterInitialTab,
    setCostCenterInitialTab,
    costCenterInitialSelectedId,
    setCostCenterInitialSelectedId,
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState<CostCenterTab>(
    () => costCenterInitialTab || 'tree'
  );
  const [selectedCenterId, setSelectedCenterId] = useState<string>(
    () => costCenterInitialSelectedId || ''
  );

  useEffect(() => {
    if (costCenterInitialTab) {
      setActiveSubTab(costCenterInitialTab);
      setCostCenterInitialTab(null);
    }
  }, [costCenterInitialTab, setCostCenterInitialTab]);

  useEffect(() => {
    if (costCenterInitialSelectedId) {
      setSelectedCenterId(costCenterInitialSelectedId);
      setCostCenterInitialSelectedId(null);
    }
  }, [costCenterInitialSelectedId, setCostCenterInitialSelectedId]);

  // Tree & Form State
  const [treeSearch, setTreeSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [expandedMainIds, setExpandedMainIds] = useState<Record<string, boolean>>({});
  const [editingRecord, setEditingRecord] = useState<CostCenterRecord | null>(null);
  const [centerType, setCenterType] = useState<'main' | 'sub'>('main');
  const [parentId, setParentId] = useState<string>('');
  const [code, setCode] = useState<string>('');
  const [name, setName] = useState<string>('');
  const [category, setCategory] = useState<CostCenterCategory>('department');
  const [managerName, setManagerName] = useState<string>('');
  const [budgetInput, setBudgetInput] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [isActive, setIsActive] = useState<boolean>(true);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // P&L & Ledger Filters
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [pnlSearch, setPnlSearch] = useState<string>('');
  const [pnlTypeFilter, setPnlTypeFilter] = useState<'all' | 'main' | 'sub'>('all');
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>('YER');
  const [ledgerDocFilter, setLedgerDocFilter] = useState<
    'all' | 'sales' | 'purchases' | 'vouchers' | 'journals'
  >('all');
  const [ledgerSearch, setLedgerSearch] = useState<string>('');

  // Print Modal State (no window.open)
  const [printPreviewPayload, setPrintPreviewPayload] = useState<PdfSharePayload | null>(null);
  const [paperSize, setPaperSize] = useState<'A4' | '80mm'>(
    storeSettings.customPrintPaperWidth === '80mm' ? '80mm' : 'A4'
  );
  const hiddenPrintFrameRef = useRef<HTMLIFrameElement | null>(null);

  const mainCenters = useMemo(
    () => costCenters.filter((c) => c.centerType === 'main'),
    [costCenters]
  );

  // Default expand main centers automatically when loaded
  useEffect(() => {
    setExpandedMainIds((prev) => {
      const next = { ...prev };
      let changed = false;
      mainCenters.forEach((m) => {
        if (next[m.id] === undefined) {
          next[m.id] = true;
          changed = true;
        }
      });
      return changed ? next : prev;
    });
  }, [mainCenters]);

  const showToast = (ok: boolean, text: string) => {
    setFeedback({ ok, text });
  };

  const resetForm = (presetParentId?: string) => {
    setEditingRecord(null);
    setConfirmDeleteId(null);
    if (presetParentId) {
      setCenterType('sub');
      setParentId(presetParentId);
      setCategory('sales_channel');
    } else {
      setCenterType('main');
      setParentId('');
      setCategory('department');
    }
    setCode('');
    setName('');
    setManagerName('');
    setBudgetInput('');
    setNotes('');
    setIsActive(true);
  };

  const loadCenterToForm = (rec: CostCenterRecord) => {
    setEditingRecord(rec);
    setConfirmDeleteId(null);
    setCenterType(rec.centerType);
    setParentId(rec.parentId || '');
    setCode(rec.code);
    setName(rec.name);
    setCategory(rec.category);
    setManagerName(rec.managerName || '');
    setBudgetInput(rec.budgetYER ? String(rec.budgetYER) : '');
    setNotes(rec.notes || '');
    setIsActive(rec.isActive);
    setFeedback(null);
  };

  const handleSaveCenter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast(false, 'يرجى إدخال اسم مركز التكلفة.');
      return;
    }
    if (centerType === 'sub' && !parentId && mainCenters.length > 0) {
      showToast(false, 'يرجى اختيار المركز الرئيسي الأب للمركز الفرعي.');
      return;
    }

    const parsedBudget = parseFloat(budgetInput);
    const budgetYER = !Number.isNaN(parsedBudget) && parsedBudget > 0 ? Math.round(parsedBudget) : undefined;

    if (editingRecord) {
      const res = updateCostCenter({
        ...editingRecord,
        code: code.trim() || editingRecord.code,
        name: name.trim(),
        centerType,
        parentId: centerType === 'sub' ? parentId || undefined : undefined,
        category,
        managerName: managerName.trim() || undefined,
        budgetYER,
        notes: notes.trim() || undefined,
        isActive,
      });
      showToast(res.ok, res.message);
      if (res.ok) {
        resetForm();
      }
      return;
    }

    const res = addCostCenter({
      code: code.trim() || undefined,
      name: name.trim(),
      centerType,
      parentId: centerType === 'sub' ? parentId || undefined : undefined,
      category,
      managerName: managerName.trim() || undefined,
      budgetYER,
      notes: notes.trim() || undefined,
      isActive,
    });
    showToast(res.ok, res.message);
    if (res.ok) {
      if (res.record && !selectedCenterId) {
        setSelectedCenterId(res.record.id);
      }
      resetForm(centerType === 'sub' ? parentId : undefined);
    }
  };

  const handleDeleteCenter = (id: string) => {
    const res = deleteCostCenter(id);
    showToast(res.ok, res.message);
    setConfirmDeleteId(null);
    if (res.ok && editingRecord?.id === id) {
      resetForm();
    }
    if (res.ok && selectedCenterId === id) {
      setSelectedCenterId('');
    }
  };

  const handleSeedStandards = () => {
    const res = seedStandardCostCenters();
    showToast(res.ok, res.message);
  };

  // Currency Conversion Helper for Display
  const formatMoney = (amountYER: number, targetCurrency: CurrencyCode = displayCurrency): string => {
    if (targetCurrency === 'YER') {
      return `${Math.round(amountYER).toLocaleString('en-US')} ر.ي`;
    }
    const rate = Math.max(1, getCurrencyRateInYER(targetCurrency));
    const converted = amountYER / rate;
    const symbol = targetCurrency === 'SAR' ? 'ر.س' : '$';
    return `${converted.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} ${symbol}`;
  };

  // Compute Ledger Rows & Direct Stats across Invoices, Vouchers, and Manual Journals
  const { directStatsMap, unallocatedStats, allLedgerRows } = useMemo(() => {
    const map = new Map<string, CenterFinancialStats>();
    costCenters.forEach((c) => map.set(c.id, createEmptyStats(c.id)));
    const unalloc = createEmptyStats('unallocated');
    const ledger: LedgerRow[] = [];

    const inRange = (d: string) => {
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    };

    const getBucket = (ccId?: string): CenterFinancialStats => {
      if (ccId && map.has(ccId)) return map.get(ccId)!;
      return unalloc;
    };

    const getCenterLabel = (ccId?: string, ccName?: string): string => {
      if (!ccId) return 'غير مخصص لمركز';
      const found = costCenters.find((c) => c.id === ccId);
      if (found) return `${found.code} — ${found.name}`;
      return ccName || 'مركز محذوف';
    };

    // 1. Invoices (posted / approved only)
    invoices.forEach((inv) => {
      if (inv.postingStatus === 'draft') return;
      if (!inRange(inv.date)) return;
      const baseAmt =
        inv.baseNetAmount !== undefined
          ? inv.baseNetAmount
          : convertToBaseYER(
              inv.netAmount ?? inv.totalAmount ?? 0,
              (inv.currencyCode as CurrencyCode) || 'YER',
              inv.exchangeRate
            );
      const bucket = getBucket(inv.costCenterId);
      const ccIdKey = inv.costCenterId && map.has(inv.costCenterId) ? inv.costCenterId : 'unallocated';
      const currNote =
        inv.currencyCode && inv.currencyCode !== 'YER'
          ? `${(inv.netAmount ?? inv.totalAmount).toLocaleString('en-US')} ${inv.currencySymbol || inv.currencyCode}`
          : undefined;

      if (inv.type === 'sale') {
        const signed = inv.isReturn ? -baseAmt : baseAmt;
        bucket.salesCount += 1;
        bucket.txCount += 1;
        bucket.netSalesYER += signed;
        ledger.push({
          id: `inv-${inv.id}`,
          date: inv.date,
          docNumber: inv.invoiceNumber,
          docType: 'sales',
          docLabel: inv.isReturn ? 'مرتجع مبيعات' : 'فاتورة مبيعات',
          partyOrAccount: inv.partyName || 'عميل نقدي',
          description: inv.notes || (inv.isReturn ? 'مردود فاتورة مبيعات' : 'قيمة مبيعات'),
          costCenterId: ccIdKey,
          costCenterLabel: getCenterLabel(inv.costCenterId, inv.costCenterName),
          inflowYER: inv.isReturn ? 0 : baseAmt,
          outflowYER: inv.isReturn ? baseAmt : 0,
          netEffectYER: signed,
          currencyNote: currNote,
        });
      } else {
        const signed = inv.isReturn ? -baseAmt : baseAmt;
        bucket.purchasesCount += 1;
        bucket.txCount += 1;
        bucket.netPurchasesYER += signed;
        ledger.push({
          id: `inv-${inv.id}`,
          date: inv.date,
          docNumber: inv.invoiceNumber,
          docType: 'purchases',
          docLabel: inv.isReturn ? 'مرتجع مشتريات' : 'فاتورة مشتريات',
          partyOrAccount: inv.partyName || 'مورد نقدي',
          description: inv.notes || (inv.isReturn ? 'مردود مشتريات' : 'قيمة مشتريات وتوريد'),
          costCenterId: ccIdKey,
          costCenterLabel: getCenterLabel(inv.costCenterId, inv.costCenterName),
          inflowYER: inv.isReturn ? baseAmt : 0,
          outflowYER: inv.isReturn ? 0 : baseAmt,
          netEffectYER: -signed,
          currencyNote: currNote,
        });
      }
    });

    // 2. Vouchers (posted / approved only)
    vouchers.forEach((v) => {
      if (v.postingStatus === 'draft') return;
      if (!inRange(v.date)) return;
      const codeGuess: CurrencyCode =
        v.currencyCode === 'SAR' || v.currencySymbol === 'سعودي'
          ? 'SAR'
          : v.currencyCode === 'USD' || v.currencySymbol === 'دولار'
          ? 'USD'
          : 'YER';
      const baseAmt = convertToBaseYER(v.amount, codeGuess, v.exchangeRate);
      const bucket = getBucket(v.costCenterId);
      const ccIdKey = v.costCenterId && map.has(v.costCenterId) ? v.costCenterId : 'unallocated';
      const currNote =
        codeGuess !== 'YER'
          ? `${v.amount.toLocaleString('en-US')} ${v.currencySymbol || codeGuess}`
          : undefined;

      bucket.vouchersCount += 1;
      bucket.txCount += 1;
      if (v.type === 'receipt') {
        bucket.receiptVouchersYER += baseAmt;
      } else {
        bucket.paymentVouchersYER += baseAmt;
      }

      ledger.push({
        id: `vch-${v.id}`,
        date: v.date,
        docNumber: v.voucherNumber,
        docType: 'vouchers',
        docLabel: v.type === 'receipt' ? 'سند قبض' : 'سند صرف',
        partyOrAccount: `${v.partyName} (${v.sourceAccount})`,
        description: v.notes || v.category || 'حركة سند مالي',
        costCenterId: ccIdKey,
        costCenterLabel: getCenterLabel(v.costCenterId, v.costCenterName),
        inflowYER: v.type === 'receipt' ? baseAmt : 0,
        outflowYER: v.type === 'payment' ? baseAmt : 0,
        netEffectYER: v.type === 'receipt' ? baseAmt : -baseAmt,
        currencyNote: currNote,
      });
    });

    // 3. Manual Journal Entries (avoid double-counting auto-posted invoice/voucher entries)
    journalEntries.forEach((j) => {
      if (j.isAutoPosted) return;
      if (j.postingStatus === 'draft') return;
      if (!inRange(j.date)) return;

      j.lines.forEach((line, idx) => {
        const lineCenterId = line.costCenterId || j.costCenterId;
        const lineCenterName = line.costCenterName || j.costCenterName;
        const bucket = getBucket(lineCenterId);
        const ccIdKey = lineCenterId && map.has(lineCenterId) ? lineCenterId : 'unallocated';

        const debitAmt = Number(line.debit) || 0;
        const creditAmt = Number(line.credit) || 0;
        if (debitAmt <= 0 && creditAmt <= 0) return;

        bucket.journalsCount += 1;
        bucket.txCount += 1;
        bucket.manualJournalCreditYER += creditAmt;
        bucket.manualJournalDebitYER += debitAmt;

        ledger.push({
          id: `je-${j.id}-${idx}`,
          date: j.date,
          docNumber: j.entryNumber,
          docType: 'journals',
          docLabel: 'قيد يومي يدوي',
          partyOrAccount: line.accountName,
          description: line.description || j.description,
          costCenterId: ccIdKey,
          costCenterLabel: getCenterLabel(lineCenterId, lineCenterName),
          inflowYER: creditAmt,
          outflowYER: debitAmt,
          netEffectYER: creditAmt - debitAmt,
        });
      });
    });

    const finalize = (s: CenterFinancialStats) => {
      s.totalRevenueYER = Math.round(
        s.netSalesYER + s.receiptVouchersYER + s.manualJournalCreditYER
      );
      s.totalCostYER = Math.round(
        s.netPurchasesYER + s.paymentVouchersYER + s.manualJournalDebitYER
      );
      s.netProfitYER = s.totalRevenueYER - s.totalCostYER;
    };

    map.forEach(finalize);
    finalize(unalloc);

    ledger.sort((a, b) => b.date.localeCompare(a.date));

    return {
      directStatsMap: map,
      unallocatedStats: unalloc,
      allLedgerRows: ledger,
    };
  }, [costCenters, invoices, vouchers, journalEntries, dateFrom, dateTo, convertToBaseYER]);

  // Rolled-up stats (main centers include their children sub-centers)
  const rolledStatsMap = useMemo(() => {
    const result = new Map<string, CenterFinancialStats>();
    costCenters.forEach((c) => {
      const own = directStatsMap.get(c.id) || createEmptyStats(c.id);
      if (c.centerType !== 'main') {
        result.set(c.id, { ...own });
        return;
      }
      const children = costCenters.filter((sub) => sub.parentId === c.id);
      const agg: CenterFinancialStats = { ...own };
      children.forEach((sub) => {
        const subStats = directStatsMap.get(sub.id);
        if (!subStats) return;
        agg.salesCount += subStats.salesCount;
        agg.purchasesCount += subStats.purchasesCount;
        agg.vouchersCount += subStats.vouchersCount;
        agg.journalsCount += subStats.journalsCount;
        agg.txCount += subStats.txCount;
        agg.netSalesYER += subStats.netSalesYER;
        agg.netPurchasesYER += subStats.netPurchasesYER;
        agg.receiptVouchersYER += subStats.receiptVouchersYER;
        agg.paymentVouchersYER += subStats.paymentVouchersYER;
        agg.manualJournalCreditYER += subStats.manualJournalCreditYER;
        agg.manualJournalDebitYER += subStats.manualJournalDebitYER;
        agg.totalRevenueYER += subStats.totalRevenueYER;
        agg.totalCostYER += subStats.totalCostYER;
        agg.netProfitYER += subStats.netProfitYER;
      });
      result.set(c.id, agg);
    });
    return result;
  }, [costCenters, directStatsMap]);

  // KPIs across all defined centers (direct sums to avoid double-counting parent+child)
  const kpiTotals = useMemo(() => {
    let totalBudget = 0;
    let allocatedRevenue = 0;
    let allocatedCost = 0;
    let allocatedTx = 0;
    costCenters.forEach((c) => {
      if (c.budgetYER) totalBudget += c.budgetYER;
      const d = directStatsMap.get(c.id);
      if (d) {
        allocatedRevenue += d.totalRevenueYER;
        allocatedCost += d.totalCostYER;
        allocatedTx += d.txCount;
      }
    });
    return {
      totalCenters: costCenters.length,
      mainCount: costCenters.filter((c) => c.centerType === 'main').length,
      subCount: costCenters.filter((c) => c.centerType === 'sub').length,
      totalBudget,
      allocatedRevenue,
      allocatedCost,
      allocatedNet: allocatedRevenue - allocatedCost,
      allocatedTx,
    };
  }, [costCenters, directStatsMap]);

  // Tree filtered list
  const treeHierarchy = useMemo(() => {
    const q = treeSearch.trim().toLowerCase();
    const matchesFilter = (c: CostCenterRecord) => {
      if (statusFilter === 'active' && !c.isActive) return false;
      if (statusFilter === 'inactive' && c.isActive) return false;
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        (c.managerName || '').toLowerCase().includes(q)
      );
    };

    const mains = costCenters.filter((c) => c.centerType === 'main');
    const subs = costCenters.filter((c) => c.centerType === 'sub');
    const mainIdsSet = new Set(mains.map((m) => m.id));

    const nodes = mains
      .map((m) => {
        const children = subs.filter((s) => s.parentId === m.id);
        const visibleChildren = children.filter(matchesFilter);
        const selfMatches = matchesFilter(m);
        if (!selfMatches && visibleChildren.length === 0) return null;
        return { main: m, children: selfMatches && !q && statusFilter === 'all' ? children : visibleChildren };
      })
      .filter((x): x is { main: CostCenterRecord; children: CostCenterRecord[] } => x !== null);

    // Orphaned sub-centers (if parent deleted or created standalone sub)
    const orphanSubs = subs.filter(
      (s) => (!s.parentId || !mainIdsSet.has(s.parentId)) && matchesFilter(s)
    );

    return { nodes, orphanSubs };
  }, [costCenters, treeSearch, statusFilter]);

  // P&L filtered centers
  const pnlRows = useMemo(() => {
    const q = pnlSearch.trim().toLowerCase();
    return costCenters
      .filter((c) => {
        if (pnlTypeFilter !== 'all' && c.centerType !== pnlTypeFilter) return false;
        if (!q) return true;
        return (
          c.code.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          (c.managerName || '').toLowerCase().includes(q)
        );
      })
      .map((c) => {
        const stats = rolledStatsMap.get(c.id) || createEmptyStats(c.id);
        const directStats = directStatsMap.get(c.id) || createEmptyStats(c.id);
        const hasChildren = costCenters.some((sub) => sub.parentId === c.id);
        const budget = c.budgetYER || 0;
        const budgetUsagePct =
          budget > 0 ? Math.round((stats.totalCostYER / budget) * 1000) / 10 : 0;
        return {
          center: c,
          stats,
          directStats,
          hasChildren,
          budgetUsagePct,
        };
      });
  }, [costCenters, pnlSearch, pnlTypeFilter, rolledStatsMap, directStatsMap]);

  // Ledger filtered rows
  const effectiveSelectedLedgerCenter = selectedCenterId || costCenters[0]?.id || 'unallocated';
  const filteredLedgerRows = useMemo(() => {
    const q = ledgerSearch.trim().toLowerCase();
    const selectedCenter = costCenters.find((c) => c.id === effectiveSelectedLedgerCenter);
    const childIds =
      selectedCenter?.centerType === 'main'
        ? new Set([
            selectedCenter.id,
            ...costCenters.filter((s) => s.parentId === selectedCenter.id).map((s) => s.id),
          ])
        : new Set([effectiveSelectedLedgerCenter]);

    return allLedgerRows.filter((row) => {
      if (!childIds.has(row.costCenterId)) return false;
      if (ledgerDocFilter !== 'all' && row.docType !== ledgerDocFilter) return false;
      if (!q) return true;
      return (
        row.docNumber.toLowerCase().includes(q) ||
        row.partyOrAccount.toLowerCase().includes(q) ||
        row.description.toLowerCase().includes(q) ||
        row.docLabel.toLowerCase().includes(q)
      );
    });
  }, [allLedgerRows, effectiveSelectedLedgerCenter, costCenters, ledgerDocFilter, ledgerSearch]);

  const ledgerTotals = useMemo(() => {
    let inflow = 0;
    let outflow = 0;
    filteredLedgerRows.forEach((r) => {
      inflow += r.inflowYER;
      outflow += r.outflowYER;
    });
    return { inflow, outflow, net: inflow - outflow };
  }, [filteredLedgerRows]);

  const openCenterLedger = (centerId: string) => {
    setSelectedCenterId(centerId);
    setActiveSubTab('ledger');
  };

  // Build Print Payloads
  const buildPnlPayload = (): PdfSharePayload => {
    const periodText =
      dateFrom || dateTo
        ? `الفترة من ${dateFrom || 'البداية'} إلى ${dateTo || 'اليوم'}`
        : 'كامل الفترة التشغيلية';
    return {
      title: 'تقرير أرباح وخسائر مراكز التكلفة والموازنة',
      subtitle: `${periodText} · عملة العرض: ${displayCurrency}`,
      storeName: storeSettings.storeName,
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
      vatNumber: storeSettings.vatNumber,
      currencyLabel: displayCurrency,
      branchName: storeSettings.defaultBranchName,
      fiscalYear: storeSettings.activeFiscalYear,
      createdBy: securitySettings.activeUserName,
      tableHeaders: [
        'الرمز',
        'مركز التكلفة',
        'النوع',
        'المبيعات / الإيرادات',
        'المشتريات / التكاليف',
        'صافي الربح / النتيجة',
        'الموازنة',
        'نسبة الصرف',
      ],
      tableRows: [
        ...pnlRows.map(({ center, stats, budgetUsagePct }) => [
          center.code,
          center.name,
          center.centerType === 'main' ? 'رئيسي' : 'فرعي',
          formatMoney(stats.totalRevenueYER),
          formatMoney(stats.totalCostYER),
          formatMoney(stats.netProfitYER),
          center.budgetYER ? formatMoney(center.budgetYER) : '—',
          center.budgetYER ? `${budgetUsagePct}%` : '—',
        ]),
        ...(unallocatedStats.txCount > 0
          ? [
              [
                '—',
                'عمليات غير مخصصة لمركز',
                'عام',
                formatMoney(unallocatedStats.totalRevenueYER),
                formatMoney(unallocatedStats.totalCostYER),
                formatMoney(unallocatedStats.netProfitYER),
                '—',
                '—',
              ],
            ]
          : []),
      ],
      summaryRows: [
        { label: 'عدد مراكز التكلفة', value: String(costCenters.length) },
        { label: 'إجمالي الإيرادات المخصصة', value: formatMoney(kpiTotals.allocatedRevenue) },
        { label: 'إجمالي التكاليف المخصصة', value: formatMoney(kpiTotals.allocatedCost) },
        { label: 'صافي نتيجة المراكز', value: formatMoney(kpiTotals.allocatedNet) },
      ],
      footerNote: storeSettings.invoiceFooterNote,
      fileName: 'cost-centers-pnl',
    };
  };

  const buildLedgerPayload = (): PdfSharePayload => {
    const pickedCenter = costCenters.find((c) => c.id === effectiveSelectedLedgerCenter);
    const centerTitle = pickedCenter
      ? `${pickedCenter.code} — ${pickedCenter.name}`
      : 'عمليات غير مخصصة لمركز تكلفة';
    return {
      title: 'كشف حساب وحركات مركز التكلفة',
      subtitle: `${centerTitle} · عملة العرض: ${displayCurrency}`,
      storeName: storeSettings.storeName,
      storePhone: storeSettings.phone,
      storeAddress: storeSettings.address,
      vatNumber: storeSettings.vatNumber,
      currencyLabel: displayCurrency,
      branchName: pickedCenter?.branchName || storeSettings.defaultBranchName,
      fiscalYear: pickedCenter?.fiscalYear || storeSettings.activeFiscalYear,
      createdBy: securitySettings.activeUserName,
      tableHeaders: ['التاريخ', 'رقم المستند', 'النوع', 'الحساب / الطرف', 'البيان', 'الإيراد / الداخل', 'التكلفة / الخارج', 'الصافي'],
      tableRows: filteredLedgerRows.map((r) => [
        r.date,
        r.docNumber,
        r.docLabel,
        r.partyOrAccount,
        r.description,
        r.inflowYER > 0 ? formatMoney(r.inflowYER) : '0',
        r.outflowYER > 0 ? formatMoney(r.outflowYER) : '0',
        formatMoney(r.netEffectYER),
      ]),
      summaryRows: [
        { label: 'مركز التكلفة', value: centerTitle },
        { label: 'عدد الحركات', value: String(filteredLedgerRows.length) },
        { label: 'إجمالي الإيرادات', value: formatMoney(ledgerTotals.inflow) },
        { label: 'إجمالي المصروفات والتكاليف', value: formatMoney(ledgerTotals.outflow) },
        { label: 'صافي ربح / نتيجة المركز', value: formatMoney(ledgerTotals.net) },
      ],
      footerNote: storeSettings.invoiceFooterNote,
      fileName: `cost-center-ledger-${pickedCenter?.code || 'general'}`,
    };
  };

  const handlePrintViaIframe = (payload: PdfSharePayload, size: 'A4' | '80mm') => {
    const html =
      size === 'A4'
        ? buildPrintableHtmlDocument(payload)
        : `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8"><style>
            body{font-family:Tahoma,Arial,sans-serif;width:74mm;margin:0 auto;padding:8px;font-size:11px;color:#0f172a}
            .c{text-align:center}.b{font-weight:800}.line{border-top:1px dashed #0f172a;margin:6px 0}
            .row{display:flex;justify-content:space-between;gap:6px;margin:3px 0}
            table{width:100%;border-collapse:collapse;font-size:10px;margin-top:6px}
            th,td{border-bottom:1px solid #cbd5e1;padding:4px 2px;text-align:right}
          </style></head><body>
            <div class="c b">${payload.storeName}</div>
            <div class="c b" style="margin-top:2px">${payload.title}</div>
            <div class="c" style="font-size:10px;color:#475569">${payload.subtitle || ''}</div>
            <div class="line"></div>
            ${(payload.summaryRows || [])
              .map((s) => `<div class="row"><span>${s.label}:</span><span class="b">${s.value}</span></div>`)
              .join('')}
            <div class="line"></div>
            <table>
              <thead><tr>${(payload.tableHeaders || []).slice(0, 4).map((h) => `<th>${h}</th>`).join('')}</tr></thead>
              <tbody>
                ${(payload.tableRows || [])
                  .slice(0, 40)
                  .map((r) => `<tr>${r.slice(0, 4).map((c) => `<td>${c}</td>`).join('')}</tr>`)
                  .join('')}
              </tbody>
            </table>
            <div class="line"></div>
            <div class="c" style="font-size:10px">${payload.footerNote || ''}</div>
          </body></html>`;

    const frame = hiddenPrintFrameRef.current;
    if (!frame) return;
    frame.srcdoc = html;
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        // Fallback if sandbox prevents iframe print
        shareProfessionalDocument(payload).then((res) => showToast(true, res.message));
      }
    };
  };

  const handleSharePdf = async (payload: PdfSharePayload) => {
    const res = await shareProfessionalDocument(payload);
    showToast(true, res.message);
  };

  const handleExportCsv = (payload: PdfSharePayload, filename: string) => {
    const headers = payload.tableHeaders || [];
    const rows = payload.tableRows || [];
    const csv =
      '\uFEFF' +
      [
        headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(','),
        ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(true, 'تم تصدير التقرير إلى ملف Excel (CSV) بنجاح.');
  };

  const activePayloadForPrint = activeSubTab === 'ledger' ? buildLedgerPayload() : buildPnlPayload();

  return (
    <div className="space-y-3 pb-10">
      {/* Hidden iframe for safe print without window.open */}
      <iframe
        ref={hiddenPrintFrameRef}
        title="cost-center-print-frame"
        className="hidden"
      />

      {/* Onyx Pro Header & Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-teal-600/10 dark:bg-teal-500/15 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <FolderTree className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black text-slate-900 dark:text-white truncate">
                نظام مراكز التكلفة والربحية (أونكس برو)
              </h1>
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 truncate">
                هيكلة الفروع والمشاريع والأقسام · ربط آلي مع الفواتير والسندات والقيود · تقارير الأرباح والموازنة
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {costCenters.length === 0 && (
              <button
                type="button"
                onClick={handleSeedStandards}
                className="min-h-[40px] px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>إنشاء الهيكل القياسي (أونكس)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                resetForm();
                setActiveSubTab('tree');
              }}
              className="min-h-[40px] px-3 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>مركز تكلفة جديد</span>
            </button>
            <button
              type="button"
              onClick={() => setPrintPreviewPayload(activePayloadForPrint)}
              className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>معاينة وطباعة</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs Strip */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'tree' as const, label: 'دليل وشجرة مراكز التكلفة', icon: FolderTree },
            { id: 'pnl' as const, label: 'تقرير الأرباح والخسائر والموازنة', icon: BarChart3 },
            { id: 'ledger' as const, label: 'كشف حساب وحركات المركز', icon: FileSpreadsheet },
          ].map((t) => {
            const IconComp = t.icon;
            const isTabActive = activeSubTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveSubTab(t.id)}
                className={`min-h-[42px] px-3.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  isTabActive
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <IconComp className="w-3.5 h-3.5 shrink-0" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* Unified KPI Summary Strip (Flat, Clean Hairline Dividers) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 pt-1">
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
              <span>هيكل المراكز المعرفة</span>
            </div>
            <div className="mt-1 text-base font-black text-slate-900 dark:text-white font-mono tabular-nums">
              {kpiTotals.totalCenters}{' '}
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                ({kpiTotals.mainCount} رئيسي · {kpiTotals.subCount} فرعي)
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Wallet className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>إجمالي الموازنات التقديرية</span>
            </div>
            <div className="mt-1 text-base font-black text-slate-900 dark:text-white font-mono tabular-nums">
              {formatMoney(kpiTotals.totalBudget)}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              {kpiTotals.allocatedNet >= 0 ? (
                <TrendingUp className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TrendingDown className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              )}
              <span>صافي نتيجة المراكز المرحلة</span>
            </div>
            <div
              className={`mt-1 text-base font-black font-mono tabular-nums ${
                kpiTotals.allocatedNet >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-rose-700 dark:text-rose-400'
              }`}
            >
              {formatMoney(kpiTotals.allocatedNet)}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 px-3 py-2">
            <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
              <span>الحركات المربوطة بمراكز</span>
            </div>
            <div className="mt-1 text-base font-black text-slate-900 dark:text-white font-mono tabular-nums">
              {kpiTotals.allocatedTx.toLocaleString('en-US')}{' '}
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                (غير مخصص: {unallocatedStats.txCount})
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-center justify-between gap-2 ${
            feedback.ok
              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
            aria-label="إغلاق التنبيه"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 1: HIERARCHICAL TREE & DEFINITION CARD                        */}
      {/* ================================================================= */}
      {activeSubTab === 'tree' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-start">
          {/* Right: Tree View */}
          <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-black text-slate-900 dark:text-white flex items-center gap-1.5">
                <FolderTree className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span>شجرة مراكز التكلفة الهرمية</span>
              </h2>
              <div className="flex items-center gap-1.5">
                {(['all', 'active', 'inactive'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold border cursor-pointer whitespace-nowrap ${
                      statusFilter === st
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 border-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    {st === 'all' ? 'الكل' : st === 'active' ? 'النشطة' : 'الموقفة'}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-3 pointer-events-none" />
              <input
                type="text"
                value={treeSearch}
                onChange={(e) => setTreeSearch(e.target.value)}
                placeholder="ابحث برمز المركز أو الاسم أو المسؤول..."
                className="w-full min-h-[40px] pr-9 pl-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            {costCenters.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 p-6 text-center space-y-3">
                <FolderTree className="w-9 h-9 text-teal-600 dark:text-teal-400 mx-auto" />
                <div className="space-y-1">
                  <div className="text-sm font-black text-slate-900 dark:text-white">
                    دليل مراكز التكلفة فارغ حالياً
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                    أنشئ مراكز تكلفة لفروعك ومشاريعك وقنوات البيع لقياس ربحية كل نشاط بدقة، أو أضف الهيكل القياسي المعتمد في أونكس بضغطة واحدة.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleSeedStandards}
                    className="min-h-[42px] px-4 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>إنشاء الهيكل القياسي (أونكس)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => resetForm()}
                    className="min-h-[42px] px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة أول مركز يدوياً</span>
                  </button>
                </div>
              </div>
            ) : treeHierarchy.nodes.length === 0 && treeHierarchy.orphanSubs.length === 0 ? (
              <div className="py-8 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                لا توجد مراكز تكلفة مطابقة لمعايير البحث الحالية.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {treeHierarchy.nodes.map(({ main, children }) => {
                  const isExpanded = expandedMainIds[main.id] !== false;
                  const mainStats = rolledStatsMap.get(main.id) || createEmptyStats(main.id);
                  return (
                    <div key={main.id} className="bg-white dark:bg-slate-900">
                      {/* Main Center Row */}
                      <div className="p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 dark:bg-slate-800/50">
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedMainIds((prev) => ({
                                ...prev,
                                [main.id]: !isExpanded,
                              }))
                            }
                            className="w-7 h-7 rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer shrink-0"
                            aria-label={isExpanded ? 'طي الفرع' : 'توسيع الفرع'}
                          >
                            {isExpanded ? (
                              <ChevronDown className="w-4 h-4" />
                            ) : (
                              <ChevronLeft className="w-4 h-4" />
                            )}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span className="font-mono text-xs font-black text-teal-700 dark:text-teal-300 tabular-nums">
                                [{main.code}]
                              </span>
                              <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white">
                                {main.name}
                              </span>
                              {!main.isActive && (
                                <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                                  · متوقف
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                              <span>رئيسي · {CATEGORY_LABELS[main.category]}</span>
                              {main.managerName && <span>· المسؤول: {main.managerName}</span>}
                              {main.budgetYER && (
                                <span className="font-mono tabular-nums">
                                  · الموازنة: {formatMoney(main.budgetYER, 'YER')}
                                </span>
                              )}
                              <span
                                className={`font-mono font-bold tabular-nums ${
                                  mainStats.netProfitYER >= 0
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-700 dark:text-rose-400'
                                }`}
                              >
                                · الصافي: {formatMoney(mainStats.netProfitYER, 'YER')}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => resetForm(main.id)}
                            title="إضافة مركز فرعي تابع"
                            className="min-h-[34px] px-2 rounded-lg border border-teal-200 dark:border-teal-800 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-300 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>فرعي</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openCenterLedger(main.id)}
                            title="كشف حساب المركز"
                            className="min-h-[34px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                          >
                            كشف
                          </button>
                          <button
                            type="button"
                            onClick={() => loadCenterToForm(main)}
                            title="تعديل"
                            className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleCostCenterActive(main.id)}
                            title={main.isActive ? 'إيقاف المركز' : 'تفعيل المركز'}
                            className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                              main.isActive
                                ? 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                : 'border-slate-300 dark:border-slate-700 text-slate-400 bg-slate-100 dark:bg-slate-800'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                          {confirmDeleteId === main.id ? (
                            <button
                              type="button"
                              onClick={() => handleDeleteCenter(main.id)}
                              className="min-h-[32px] px-2 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                            >
                              تأكيد
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(main.id)}
                              title="حذف المركز"
                              className="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Sub-Centers */}
                      {isExpanded && children.length > 0 && (
                        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 border-t border-slate-200/70 dark:border-slate-800">
                          {children.map((sub) => {
                            const subStats = directStatsMap.get(sub.id) || createEmptyStats(sub.id);
                            return (
                              <div
                                key={sub.id}
                                className="pr-8 sm:pr-10 pl-3 py-2.5 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50/60 dark:hover:bg-slate-800/30"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-x-2">
                                    <span className="font-mono text-[11px] font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                                      ├─ [{sub.code}]
                                    </span>
                                    <span className="text-xs font-extrabold text-slate-900 dark:text-white">
                                      {sub.name}
                                    </span>
                                    {!sub.isActive && (
                                      <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400">
                                        · متوقف
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[11px] text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2">
                                    <span>فرعي تحليلي · {CATEGORY_LABELS[sub.category]}</span>
                                    {sub.managerName && <span>· {sub.managerName}</span>}
                                    {sub.budgetYER && (
                                      <span className="font-mono tabular-nums">
                                        · موازنة: {formatMoney(sub.budgetYER, 'YER')}
                                      </span>
                                    )}
                                    <span
                                      className={`font-mono font-bold tabular-nums ${
                                        subStats.netProfitYER >= 0
                                          ? 'text-emerald-700 dark:text-emerald-400'
                                          : 'text-rose-700 dark:text-rose-400'
                                      }`}
                                    >
                                      · الصافي: {formatMoney(subStats.netProfitYER, 'YER')} ({subStats.txCount} حركة)
                                    </span>
                                  </div>
                                </div>

                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openCenterLedger(sub.id)}
                                    className="min-h-[32px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] font-bold cursor-pointer"
                                  >
                                    كشف
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => loadCenterToForm(sub)}
                                    className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex items-center justify-center cursor-pointer"
                                    title="تعديل"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => toggleCostCenterActive(sub.id)}
                                    className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer ${
                                      sub.isActive
                                        ? 'border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40'
                                        : 'border-slate-300 dark:border-slate-700 text-slate-400 bg-slate-100 dark:bg-slate-800'
                                    }`}
                                    title={sub.isActive ? 'إيقاف' : 'تفعيل'}
                                  >
                                    <Power className="w-3.5 h-3.5" />
                                  </button>
                                  {confirmDeleteId === sub.id ? (
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteCenter(sub.id)}
                                      className="min-h-[32px] px-2 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      تأكيد
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(sub.id)}
                                      className="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                                      title="حذف"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {treeHierarchy.orphanSubs.map((sub) => {
                  const subStats = directStatsMap.get(sub.id) || createEmptyStats(sub.id);
                  return (
                    <div
                      key={sub.id}
                      className="p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 bg-white dark:bg-slate-900"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-indigo-700 dark:text-indigo-300 tabular-nums">
                            [{sub.code}]
                          </span>
                          <span className="text-xs font-black text-slate-900 dark:text-white">
                            {sub.name}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          فرعي مستقل · {CATEGORY_LABELS[sub.category]} · الصافي:{' '}
                          <span className="font-mono tabular-nums">
                            {formatMoney(subStats.netProfitYER, 'YER')}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openCenterLedger(sub.id)}
                          className="min-h-[32px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          كشف
                        </button>
                        <button
                          type="button"
                          onClick={() => loadCenterToForm(sub)}
                          className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 flex items-center justify-center cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCenter(sub.id)}
                          className="w-8 h-8 rounded-lg border border-rose-200 dark:border-rose-900/60 text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Left: Add / Edit Cost Center Form */}
          <form
            onSubmit={handleSaveCenter}
            className="lg:col-span-5 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                {editingRecord
                  ? `تعديل مركز التكلفة [${editingRecord.code}]`
                  : 'بطاقة تعريف مركز تكلفة جديد'}
              </h2>
              {editingRecord && (
                <button
                  type="button"
                  onClick={() => resetForm()}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إلغاء التعديل</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setCenterType('main');
                  setParentId('');
                }}
                className={`min-h-[42px] rounded-lg border font-extrabold cursor-pointer ${
                  centerType === 'main'
                    ? 'bg-teal-600 text-white border-teal-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                مركز رئيسي (تجميعي)
              </button>
              <button
                type="button"
                onClick={() => {
                  setCenterType('sub');
                  if (!parentId && mainCenters[0]) setParentId(mainCenters[0].id);
                }}
                className={`min-h-[42px] rounded-lg border font-extrabold cursor-pointer ${
                  centerType === 'sub'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                مركز فرعي (تحليلي)
              </button>
            </div>

            {centerType === 'sub' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  المركز الرئيسي الأب
                </label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="">-- بدون أب (مركز فرعي مستقل) --</option>
                  {mainCenters
                    .filter((m) => m.id !== editingRecord?.id)
                    .map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.code} — {m.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  الرمز (تلقائي)
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder={centerType === 'sub' ? 'CC-01-01' : 'CC-01'}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold text-slate-900 dark:text-white"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  اسم مركز التكلفة *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="مثال: فرع التحرير، مشروع التجهيز، مندوب الجملة..."
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  التصنيف التحليلي
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CostCenterCategory)}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  {(Object.keys(CATEGORY_LABELS) as CostCenterCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {CATEGORY_LABELS[cat]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  المسؤول / المشرف
                </label>
                <input
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder="اسم المسؤول عن المركز"
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                الموازنة التقديرية للمصروفات والتكاليف (بالريال اليمني YER)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                placeholder="مثال: 1500000 (اختياري لقياس نسبة الاستغلال)"
                className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono font-bold tabular-nums text-slate-900 dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                ملاحظات ووصف النطاق
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="أهداف المركز أو ضوابط الصرف المربوطة به..."
                className="w-full p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
              />
            </div>

            <label className="flex items-center gap-2 min-h-[38px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="w-4 h-4 accent-teal-600 rounded"
              />
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                مركز نشط ومتاح للاختيار في الفواتير والسندات والقيود
              </span>
            </label>

            <RecordMetadataBar
              compact
              branchName={editingRecord?.branchName}
              fiscalYear={editingRecord?.fiscalYear}
              createdBy={editingRecord?.createdBy || securitySettings.activeUserName}
              createdAt={editingRecord?.createdAt}
            />

            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{editingRecord ? 'حفظ تعديلات المركز' : 'إضافة مركز التكلفة للشجرة'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: P&L & BUDGET UTILIZATION REPORT                            */}
      {/* ================================================================= */}
      {activeSubTab === 'pnl' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
          {/* Report Filter & Action Bar */}
          <div className="flex flex-wrap items-end justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 flex-1 min-w-[280px]">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  من تاريخ
                </label>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="w-full min-h-[40px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  إلى تاريخ
                </label>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="w-full min-h-[40px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  مستوى المركز
                </label>
                <select
                  value={pnlTypeFilter}
                  onChange={(e) => setPnlTypeFilter(e.target.value as 'all' | 'main' | 'sub')}
                  className="w-full min-h-[40px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="all">جميع المراكز</option>
                  <option value="main">الرئيسية (مع التجميع)</option>
                  <option value="sub">الفرعية التحليلية فقط</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  عملة التقرير
                </label>
                <select
                  value={displayCurrency}
                  onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
                  className="w-full min-h-[40px] px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="YER">ريال يمني (ر.ي)</option>
                  <option value="SAR">ريال سعودي (ر.س)</option>
                  <option value="USD">دولار أمريكي ($)</option>
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  بحث سريع
                </label>
                <input
                  type="text"
                  value={pnlSearch}
                  onChange={(e) => setPnlSearch(e.target.value)}
                  placeholder="الرمز أو الاسم..."
                  className="w-full min-h-[40px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleExportCsv(buildPnlPayload(), 'tajer-cost-centers-pnl')}
                className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => handleSharePdf(buildPnlPayload())}
                className="min-h-[40px] px-3 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
              <a
                href={buildWhatsappShareHref(buildPnlPayload())}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 dark:bg-slate-950 text-white font-bold">
                  <th className="p-2.5 whitespace-nowrap">مركز التكلفة</th>
                  <th className="p-2.5 whitespace-nowrap">المبيعات الصافية</th>
                  <th className="p-2.5 whitespace-nowrap">إجمالي الإيرادات والمقبوضات</th>
                  <th className="p-2.5 whitespace-nowrap">المشتريات والمصروفات</th>
                  <th className="p-2.5 whitespace-nowrap">صافي الربح / النتيجة</th>
                  <th className="p-2.5 whitespace-nowrap">الموازنة ونسبة الصرف</th>
                  <th className="p-2.5 whitespace-nowrap text-center">الحركات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {pnlRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-6 text-center text-slate-500 dark:text-slate-400 font-bold"
                    >
                      لا توجد مراكز تكلفة معرفة بعد. انتقل إلى "دليل وشجرة مراكز التكلفة" لإضافة مراكزك أو إنشاء الهيكل القياسي.
                    </td>
                  </tr>
                ) : (
                  pnlRows.map(({ center, stats, hasChildren, budgetUsagePct }) => {
                    const overBudget = center.budgetYER && budgetUsagePct > 100;
                    return (
                      <tr
                        key={center.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="p-2.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono font-black text-teal-700 dark:text-teal-300 tabular-nums">
                              {center.code}
                            </span>
                            <span className="font-extrabold text-slate-900 dark:text-white">
                              {center.name}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {center.centerType === 'main' ? 'رئيسي' : 'فرعي'}
                            {hasChildren ? ' · شامل الفرعية' : ''} · {CATEGORY_LABELS[center.category]}
                          </div>
                        </td>
                        <td className="p-2.5 font-mono font-bold tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {formatMoney(stats.netSalesYER)}
                        </td>
                        <td className="p-2.5 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                          {formatMoney(stats.totalRevenueYER)}
                        </td>
                        <td className="p-2.5 font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                          {formatMoney(stats.totalCostYER)}
                        </td>
                        <td
                          className={`p-2.5 font-mono font-black tabular-nums whitespace-nowrap ${
                            stats.netProfitYER >= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-rose-700 dark:text-rose-400'
                          }`}
                        >
                          {formatMoney(stats.netProfitYER)}
                        </td>
                        <td className="p-2.5 min-w-[155px]">
                          {center.budgetYER ? (
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                                <span className="text-slate-600 dark:text-slate-300">
                                  {formatMoney(center.budgetYER)}
                                </span>
                                <span
                                  className={`font-black ${
                                    overBudget
                                      ? 'text-rose-600 dark:text-rose-400'
                                      : 'text-teal-700 dark:text-teal-300'
                                  }`}
                                >
                                  {budgetUsagePct}%
                                </span>
                              </div>
                              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    overBudget ? 'bg-rose-600' : 'bg-teal-600'
                                  }`}
                                  style={{ width: `${Math.min(100, Math.max(0, budgetUsagePct))}%` }}
                                />
                              </div>
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">بدون موازنة</span>
                          )}
                        </td>
                        <td className="p-2.5 text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => openCenterLedger(center.id)}
                            className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-teal-50 dark:hover:bg-teal-950/40 text-[11px] font-bold text-slate-800 dark:text-slate-200 cursor-pointer font-mono tabular-nums"
                          >
                            {stats.txCount} حركة · عرض
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}

                {unallocatedStats.txCount > 0 && (
                  <tr className="bg-amber-50/50 dark:bg-amber-950/20 text-slate-700 dark:text-slate-300">
                    <td className="p-2.5">
                      <div className="font-extrabold">عمليات غير مخصصة لمركز تكلفة</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        فواتير أو سندات أو قيود محفوظة بدون تحديد مركز تكلفة
                      </div>
                    </td>
                    <td className="p-2.5 font-mono font-bold tabular-nums whitespace-nowrap">
                      {formatMoney(unallocatedStats.netSalesYER)}
                    </td>
                    <td className="p-2.5 font-mono font-bold tabular-nums whitespace-nowrap">
                      {formatMoney(unallocatedStats.totalRevenueYER)}
                    </td>
                    <td className="p-2.5 font-mono font-bold tabular-nums whitespace-nowrap">
                      {formatMoney(unallocatedStats.totalCostYER)}
                    </td>
                    <td className="p-2.5 font-mono font-black tabular-nums whitespace-nowrap">
                      {formatMoney(unallocatedStats.netProfitYER)}
                    </td>
                    <td className="p-2.5 text-[11px] text-slate-400">—</td>
                    <td className="p-2.5 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openCenterLedger('unallocated')}
                        className="min-h-[34px] px-2.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-white dark:bg-slate-800 text-[11px] font-bold cursor-pointer font-mono tabular-nums"
                      >
                        {unallocatedStats.txCount} حركة · عرض
                      </button>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 3: COST CENTER LEDGER / STATEMENT OF ACCOUNT                  */}
      {/* ================================================================= */}
      {activeSubTab === 'ledger' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-2.5 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 flex-1 min-w-[280px]">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  مركز التكلفة المطلوب كشفه
                </label>
                <select
                  value={effectiveSelectedLedgerCenter}
                  onChange={(e) => setSelectedCenterId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-extrabold text-slate-900 dark:text-white"
                >
                  {costCenters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code} — {c.name} ({c.centerType === 'main' ? 'رئيسي شامل الفرعية' : 'فرعي'})
                    </option>
                  ))}
                  <option value="unallocated">عمليات غير مخصصة لمركز تكلفة</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  نوع المستند
                </label>
                <select
                  value={ledgerDocFilter}
                  onChange={(e) =>
                    setLedgerDocFilter(
                      e.target.value as 'all' | 'sales' | 'purchases' | 'vouchers' | 'journals'
                    )
                  }
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="all">جميع الحركات</option>
                  <option value="sales">فواتير ومرتجعات المبيعات</option>
                  <option value="purchases">فواتير ومرتجعات المشتريات</option>
                  <option value="vouchers">سندات القبض والصرف</option>
                  <option value="journals">القيود اليومية اليدوية</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  العملة
                </label>
                <select
                  value={displayCurrency}
                  onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-900 dark:text-white"
                >
                  <option value="YER">ريال يمني (ر.ي)</option>
                  <option value="SAR">ريال سعودي (ر.س)</option>
                  <option value="USD">دولار أمريكي ($)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 mb-1">
                  بحث في الحركات
                </label>
                <input
                  type="text"
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  placeholder="رقم السند / الطرف / البيان"
                  className="w-full min-h-[42px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => handleExportCsv(buildLedgerPayload(), 'tajer-cost-center-ledger')}
                className="min-h-[40px] px-3 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Excel</span>
              </button>
              <button
                type="button"
                onClick={() => handleSharePdf(buildLedgerPayload())}
                className="min-h-[40px] px-3 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-xs font-bold text-indigo-700 dark:text-indigo-300 flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>PDF</span>
              </button>
              <a
                href={buildWhatsappShareHref(buildLedgerPayload())}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>واتساب</span>
              </a>
            </div>
          </div>

          {/* Totals bar for selected ledger */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-lg border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 px-3 py-2 flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                إجمالي الإيرادات والمقبوضات
              </span>
              <span className="text-sm font-black font-mono tabular-nums text-emerald-700 dark:text-emerald-300">
                {formatMoney(ledgerTotals.inflow)}
              </span>
            </div>
            <div className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 px-3 py-2 flex items-center justify-between">
              <span className="text-xs font-bold text-rose-900 dark:text-rose-200">
                إجمالي التكاليف والمصروفات
              </span>
              <span className="text-sm font-black font-mono tabular-nums text-rose-700 dark:text-rose-300">
                {formatMoney(ledgerTotals.outflow)}
              </span>
            </div>
            <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 px-3 py-2 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                صافي ربح / نتيجة المركز ({filteredLedgerRows.length})
              </span>
              <span
                className={`text-sm font-black font-mono tabular-nums ${
                  ledgerTotals.net >= 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {formatMoney(ledgerTotals.net)}
              </span>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-right border-collapse text-xs">
              <thead>
                <tr className="bg-slate-900 dark:bg-slate-950 text-white font-bold">
                  <th className="p-2.5 whitespace-nowrap">التاريخ</th>
                  <th className="p-2.5 whitespace-nowrap">المستند</th>
                  <th className="p-2.5 whitespace-nowrap">الطرف / الحساب</th>
                  <th className="p-2.5 whitespace-nowrap">البيان والوصف</th>
                  <th className="p-2.5 whitespace-nowrap">الإيراد / الداخل</th>
                  <th className="p-2.5 whitespace-nowrap">التكلفة / الخارج</th>
                  <th className="p-2.5 whitespace-nowrap">الأثر الصافي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredLedgerRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="p-6 text-center text-slate-500 dark:text-slate-400 font-bold"
                    >
                      لا توجد حركات محاسبية مربوطة بهذا المركز وفق الفلاتر المحددة.
                    </td>
                  </tr>
                ) : (
                  filteredLedgerRows.map((row) => (
                    <tr
                      key={row.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="p-2.5 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {row.date}
                      </td>
                      <td className="p-2.5 whitespace-nowrap">
                        <div className="font-mono font-black text-slate-900 dark:text-white">
                          {row.docNumber}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          {row.docLabel}
                        </div>
                      </td>
                      <td className="p-2.5">
                        <div className="font-bold text-slate-900 dark:text-white">
                          {row.partyOrAccount}
                        </div>
                        <div className="text-[11px] text-teal-700 dark:text-teal-300">
                          {row.costCenterLabel}
                        </div>
                      </td>
                      <td className="p-2.5 text-slate-700 dark:text-slate-300 max-w-xs">
                        <div>{row.description}</div>
                        {row.currencyNote && (
                          <div className="text-[11px] font-mono text-indigo-600 dark:text-indigo-400">
                            بأصل العملة: {row.currencyNote}
                          </div>
                        )}
                      </td>
                      <td className="p-2.5 font-mono font-bold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        {row.inflowYER > 0 ? formatMoney(row.inflowYER) : '—'}
                      </td>
                      <td className="p-2.5 font-mono font-bold tabular-nums text-rose-700 dark:text-rose-400 whitespace-nowrap">
                        {row.outflowYER > 0 ? formatMoney(row.outflowYER) : '—'}
                      </td>
                      <td
                        className={`p-2.5 font-mono font-black tabular-nums whitespace-nowrap ${
                          row.netEffectYER >= 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(row.netEffectYER)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* PRINT PREVIEW MODAL (SAFE IFRAME PRINT — A4 / 80MM)               */}
      {/* ================================================================= */}
      {printPreviewPayload && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-3xl max-h-[90vh] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-teal-600 dark:text-teal-400" />
                <span className="text-sm font-black text-slate-900 dark:text-white">
                  معاينة وطباعة: {printPreviewPayload.title}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="flex items-center rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setPaperSize('A4')}
                    className={`px-3 min-h-[34px] cursor-pointer ${
                      paperSize === 'A4'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    A4 رسمي
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaperSize('80mm')}
                    className={`px-3 min-h-[34px] cursor-pointer ${
                      paperSize === '80mm'
                        ? 'bg-teal-600 text-white'
                        : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    80mm حراري
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setPrintPreviewPayload(null)}
                  className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                  aria-label="إغلاق المعاينة"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 bg-slate-100 dark:bg-slate-950">
              <div
                className={`mx-auto bg-white text-slate-900 rounded-xl border border-slate-300 p-4 space-y-3 ${
                  paperSize === '80mm' ? 'max-w-[320px] text-[11px]' : 'max-w-2xl text-xs'
                }`}
              >
                <div className="text-center border-b border-slate-300 pb-2">
                  <div className="text-base font-black text-teal-700">
                    {printPreviewPayload.storeName}
                  </div>
                  <div className="font-extrabold text-slate-900 mt-0.5">
                    {printPreviewPayload.title}
                  </div>
                  {printPreviewPayload.subtitle && (
                    <div className="text-[11px] text-slate-600 mt-0.5">
                      {printPreviewPayload.subtitle}
                    </div>
                  )}
                </div>

                {printPreviewPayload.summaryRows && (
                  <div className="grid grid-cols-2 gap-2">
                    {printPreviewPayload.summaryRows.map((s) => (
                      <div
                        key={s.label}
                        className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1.5"
                      >
                        <div className="text-[10px] text-slate-500">{s.label}</div>
                        <div className="font-black font-mono tabular-nums text-slate-900">
                          {s.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {printPreviewPayload.tableHeaders && (
                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-right">
                      <thead>
                        <tr className="bg-slate-900 text-white">
                          {printPreviewPayload.tableHeaders.map((h) => (
                            <th key={h} className="p-1.5 border border-slate-700">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {(printPreviewPayload.tableRows || []).slice(0, 50).map((row, idx) => (
                          <tr key={idx} className="odd:bg-white even:bg-slate-50">
                            {row.map((cell, cIdx) => (
                              <td
                                key={cIdx}
                                className="p-1.5 border border-slate-300 font-mono tabular-nums"
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleSharePdf(printPreviewPayload)}
                className="min-h-[40px] px-3.5 rounded-lg border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-4 h-4" />
                <span>تصدير للطباعة / PDF</span>
              </button>
              <button
                type="button"
                onClick={() => handlePrintViaIframe(printPreviewPayload, paperSize)}
                className="min-h-[40px] px-4 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>طباعة مباشرة ({paperSize})</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
