import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  Printer,
  MessageCircle,
  FileText,
  TrendingDown,
  TrendingUp,
  Wallet,
  ShieldCheck,
  Calendar,
  Share2,
  Coins,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AccountParty, CurrencyCode } from '../../types';
import { shareProfessionalDocument, buildWhatsappShareHref } from '../../utils/pdfShare';

interface StatementRow {
  id: string;
  date: string;
  refNumber: string;
  typeLabel: string;
  description: string;
  currencyCode: CurrencyCode;
  currencySymbol: string;
  debitOrig: number;
  creditOrig: number;
  debitYER: number;
  creditYER: number;
  runningBalance: number;
  originalCurrencyNote?: string;
}

export const CustomerStatementModal: React.FC = () => {
  const {
    modalState,
    closeModal,
    accounts,
    invoices,
    vouchers,
    storeSettings,
    convertToBaseYER,
    getCurrencyRateInYER,
    formatCurrency,
  } = useApp();

  const initialParty = modalState.customerStatement;
  const allParties = useMemo(
    () => accounts.filter((a) => a.type === 'customer' || a.type === 'supplier'),
    [accounts]
  );

  const [partyFilter, setPartyFilter] = useState<'all' | 'customer' | 'supplier'>('all');
  const [selectedPartyId, setSelectedPartyId] = useState<string>('');
  const [currencyFilter, setCurrencyFilter] = useState<'ALL_YER' | 'YER' | 'SAR' | 'USD'>('ALL_YER');
  const [dateFrom, setDateFrom] = useState<string>('');
  const [dateTo, setDateTo] = useState<string>('');
  const [shareToast, setShareToast] = useState<string | null>(null);

  useEffect(() => {
    if (initialParty) {
      setSelectedPartyId(initialParty.id);
      setPartyFilter(initialParty.type === 'supplier' ? 'supplier' : 'customer');
    } else if (!selectedPartyId && allParties[0]) {
      setSelectedPartyId(allParties[0].id);
    }
  }, [initialParty, allParties, selectedPartyId]);

  const selectableParties = useMemo(() => {
    if (partyFilter === 'all') return allParties;
    return allParties.filter((a) => a.type === partyFilter);
  }, [allParties, partyFilter]);

  const party: AccountParty | undefined =
    allParties.find((c) => c.id === selectedPartyId) ||
    modalState.customerStatement ||
    selectableParties[0] ||
    allParties[0];

  const isSupplier = party?.type === 'supplier';

  const statementData = useMemo(() => {
    const emptyCurrSummary = {
      YER: { debit: 0, credit: 0, net: 0, count: 0, rate: 1, symbol: 'ر.ي', name: 'ريال يمني' },
      SAR: {
        debit: 0,
        credit: 0,
        net: 0,
        count: 0,
        rate: getCurrencyRateInYER('SAR'),
        symbol: 'ر.س',
        name: 'ريال سعودي',
      },
      USD: {
        debit: 0,
        credit: 0,
        net: 0,
        count: 0,
        rate: getCurrencyRateInYER('USD'),
        symbol: '$',
        name: 'دولار أمريكي',
      },
    };

    if (!party) {
      return {
        rows: [] as StatementRow[],
        openingBalanceDisplay: 0,
        totalDebitDisplay: 0,
        totalCreditDisplay: 0,
        closingBalanceDisplay: 0,
        currentAccountNetYER: 0,
        currSummary: emptyCurrSummary,
      };
    }

    const expectedInvoiceType = isSupplier ? 'purchase' : 'sale';
    const partyInvoices = invoices.filter(
      (inv) =>
        inv.type === expectedInvoiceType &&
        inv.partyName.trim() === party.name.trim()
    );
    const partyVouchers = vouchers.filter(
      (v) => v.partyName.trim() === party.name.trim()
    );

    const allEvents: Array<Omit<StatementRow, 'runningBalance'>> = [];

    partyInvoices.forEach((inv) => {
      const code = (inv.currencyCode || 'YER') as CurrencyCode;
      const sym =
        inv.currencySymbol ||
        (code === 'SAR' ? 'ر.س' : code === 'USD' ? '$' : 'ر.ي');
      const net = inv.netAmount ?? inv.totalAmount;
      const paid = inv.paidAmount ?? (inv.paymentMethod === 'cash' ? net : 0);
      const baseNet =
        inv.baseNetAmount ?? convertToBaseYER(net, code, inv.exchangeRate);
      const basePaid = convertToBaseYER(paid, code, inv.exchangeRate);
      const isForeign = code !== 'YER';
      const origNote = isForeign
        ? `${net.toLocaleString('en-US')} ${sym} (صرف: ${inv.exchangeRate || getCurrencyRateInYER(code)})`
        : undefined;

      if (!isSupplier) {
        // Customer statement: debit = they owe us (sale), credit = paid / return
        if (inv.isReturn) {
          allEvents.push({
            id: `inv-${inv.id}`,
            date: inv.date,
            refNumber: inv.invoiceNumber,
            typeLabel: 'مرتجع مبيعات',
            description: inv.relatedInvoiceNumber
              ? `مرتجع بضاعة (مرجع ${inv.relatedInvoiceNumber})`
              : 'فاتورة مرتجع مبيعات',
            currencyCode: code,
            currencySymbol: sym,
            debitOrig: 0,
            creditOrig: net,
            debitYER: 0,
            creditYER: baseNet,
            originalCurrencyNote: origNote,
          });
        } else {
          allEvents.push({
            id: `inv-${inv.id}`,
            date: inv.date,
            refNumber: inv.invoiceNumber,
            typeLabel:
              inv.saleType === 'cash' || inv.paymentMethod === 'cash'
                ? 'فاتورة نقدية'
                : 'فاتورة آجلة',
            description: `مبيعات (${inv.items.length} أصناف) — ${inv.warehouseName || 'المستودع'}`,
            currencyCode: code,
            currencySymbol: sym,
            debitOrig: net,
            creditOrig: paid,
            debitYER: baseNet,
            creditYER: basePaid,
            originalCurrencyNote: origNote,
          });
        }
      } else {
        // Supplier statement: credit = payable increases (purchase), debit = paid / return
        if (inv.isReturn) {
          allEvents.push({
            id: `inv-${inv.id}`,
            date: inv.date,
            refNumber: inv.invoiceNumber,
            typeLabel: 'مرتجع مشتريات',
            description: inv.relatedInvoiceNumber
              ? `مرتجع توريد للمورد (مرجع ${inv.relatedInvoiceNumber})`
              : 'فاتورة مرتجع مشتريات',
            currencyCode: code,
            currencySymbol: sym,
            debitOrig: net,
            creditOrig: 0,
            debitYER: baseNet,
            creditYER: 0,
            originalCurrencyNote: origNote,
          });
        } else {
          allEvents.push({
            id: `inv-${inv.id}`,
            date: inv.date,
            refNumber: inv.invoiceNumber,
            typeLabel:
              inv.purchaseType === 'cash' || inv.paymentMethod === 'cash'
                ? 'توريد نقدي'
                : 'توريد آجل',
            description: `مشتريات (${inv.items.length} أصناف) — ${inv.warehouseName || 'المستودع'}`,
            currencyCode: code,
            currencySymbol: sym,
            debitOrig: paid,
            creditOrig: net,
            debitYER: basePaid,
            creditYER: baseNet,
            originalCurrencyNote: origNote,
          });
        }
      }
    });

    partyVouchers.forEach((v) => {
      const rawCode = v.currencyCode || 'YER';
      const code: CurrencyCode =
        rawCode === 'سعودي' || rawCode === 'SAR'
          ? 'SAR'
          : rawCode === 'دولار' || rawCode === 'USD'
          ? 'USD'
          : 'YER';
      const sym =
        v.currencySymbol ||
        (code === 'SAR' ? 'ر.س' : code === 'USD' ? '$' : 'ر.ي');
      const amtYER = convertToBaseYER(v.amount, code, v.exchangeRate);
      const isForeign = code !== 'YER';

      const isVoucherCredit = v.type === 'receipt';
      allEvents.push({
        id: `vch-${v.id}`,
        date: v.date,
        refNumber: v.voucherNumber,
        typeLabel: v.type === 'receipt' ? 'سند قبض' : 'سند صرف',
        description: v.notes || `${v.type === 'receipt' ? 'تحصيل' : 'سداد'} (${v.sourceAccount})`,
        currencyCode: code,
        currencySymbol: sym,
        debitOrig: isVoucherCredit ? 0 : v.amount,
        creditOrig: isVoucherCredit ? v.amount : 0,
        debitYER: isVoucherCredit ? 0 : amtYER,
        creditYER: isVoucherCredit ? amtYER : 0,
        originalCurrencyNote: isForeign ? `${v.amount.toLocaleString('en-US')} ${sym}` : undefined,
      });
    });

    // Calculate prior/opening balance before dateFrom + any baseline manual balance
    const matchesCurr = (evCurr: CurrencyCode) =>
      currencyFilter === 'ALL_YER' || evCurr === currencyFilter;

    const allCurrFiltered = allEvents.filter((ev) => matchesCurr(ev.currencyCode));
    const allNetFromEventsYER = allEvents.reduce((sum, ev) => {
      return sum + (!isSupplier ? ev.debitYER - ev.creditYER : ev.creditYER - ev.debitYER);
    }, 0);
    const ledgerSignedYER = !isSupplier ? -party.balance : party.balance;
    const baselineOpeningYER = Math.round((ledgerSignedYER - allNetFromEventsYER) * 100) / 100;

    const priorNet = allCurrFiltered
      .filter((ev) => Boolean(dateFrom && ev.date < dateFrom))
      .reduce((sum, ev) => {
        const dr = currencyFilter === 'ALL_YER' ? ev.debitYER : ev.debitOrig;
        const cr = currencyFilter === 'ALL_YER' ? ev.creditYER : ev.creditOrig;
        return sum + (!isSupplier ? dr - cr : cr - dr);
      }, 0);

    const openingBalanceDisplay =
      (currencyFilter === 'ALL_YER' && Math.abs(baselineOpeningYER) >= 1 ? baselineOpeningYER : 0) +
      priorNet;

    const rawEvents = allEvents.filter((ev) => {
      if (dateFrom && ev.date < dateFrom) return false;
      if (dateTo && ev.date > dateTo) return false;
      return true;
    });

    // Multi-currency 3-bucket summary over all date-filtered events
    const currSummary = {
      YER: { ...emptyCurrSummary.YER },
      SAR: { ...emptyCurrSummary.SAR },
      USD: { ...emptyCurrSummary.USD },
    };

    rawEvents.forEach((ev) => {
      const bucketKey: 'YER' | 'SAR' | 'USD' =
        ev.currencyCode === 'SAR' ? 'SAR' : ev.currencyCode === 'USD' ? 'USD' : 'YER';
      currSummary[bucketKey].debit += ev.debitOrig;
      currSummary[bucketKey].credit += ev.creditOrig;
      currSummary[bucketKey].net += !isSupplier
        ? ev.debitOrig - ev.creditOrig
        : ev.creditOrig - ev.debitOrig;
      currSummary[bucketKey].count += 1;
    });

    const filteredEvents =
      currencyFilter === 'ALL_YER'
        ? rawEvents
        : rawEvents.filter((ev) => ev.currencyCode === currencyFilter);

    filteredEvents.sort((a, b) => a.date.localeCompare(b.date));

    let running = openingBalanceDisplay;
    const rows: StatementRow[] = filteredEvents.map((ev) => {
      const dr = currencyFilter === 'ALL_YER' ? ev.debitYER : ev.debitOrig;
      const cr = currencyFilter === 'ALL_YER' ? ev.creditYER : ev.creditOrig;
      running = running + (!isSupplier ? dr - cr : cr - dr);
      return { ...ev, runningBalance: running };
    });

    const totalDebitDisplay = rows.reduce(
      (s, r) => s + (currencyFilter === 'ALL_YER' ? r.debitYER : r.debitOrig),
      0
    );
    const totalCreditDisplay = rows.reduce(
      (s, r) => s + (currencyFilter === 'ALL_YER' ? r.creditYER : r.creditOrig),
      0
    );
    const currentAccountNetYER = Math.abs(party.balance);

    return {
      rows,
      openingBalanceDisplay,
      totalDebitDisplay,
      totalCreditDisplay,
      closingBalanceDisplay: running,
      currentAccountNetYER,
      currSummary,
    };
  }, [
    invoices,
    vouchers,
    party,
    isSupplier,
    dateFrom,
    dateTo,
    currencyFilter,
    convertToBaseYER,
    getCurrencyRateInYER,
  ]);

  if (!modalState.customerStatement || !party) return null;

  const displayUnitLabel =
    currencyFilter === 'SAR' ? 'ر.س' : currencyFilter === 'USD' ? '$' : 'ر.ي';

  const formatDisplayVal = (val: number) =>
    currencyFilter === 'ALL_YER'
      ? formatCurrency(val)
      : `${val.toLocaleString('en-US', { maximumFractionDigits: 2 })} ${displayUnitLabel}`;

  const cleanPhone = (party.phone || '').replace(/[^\d]/g, '');
  const formattedWaPhone =
    cleanPhone.startsWith('05') && cleanPhone.length === 10
      ? `966${cleanPhone.slice(1)}`
      : cleanPhone.startsWith('7') && cleanPhone.length === 9
      ? `967${cleanPhone}`
      : cleanPhone;

  const pdfPayload = {
    title: `كشف حساب ${isSupplier ? 'مورد' : 'عميل'} متعدد العملات`,
    subtitle: `${party.name} · العملة المعروضة: ${
      currencyFilter === 'ALL_YER' ? 'موحد بالريال اليمني' : currencyFilter
    }`,
    storeName: storeSettings.storeName,
    storePhone: storeSettings.phone,
    storeAddress: storeSettings.address,
    dateLabel: `${dateFrom || 'البداية'} ← ${dateTo || new Date().toISOString().split('T')[0]}`,
    summaryRows: [
      { label: 'الرصيد السابق (الافتتاحي قبل الفترة)', value: formatDisplayVal(statementData.openingBalanceDisplay) },
      { label: isSupplier ? 'المسحوبات والمشتريات (دائن)' : 'إجمالي المبيعات (مدين)', value: formatDisplayVal(isSupplier ? statementData.totalCreditDisplay : statementData.totalDebitDisplay) },
      { label: isSupplier ? 'المدفوعات والمرتجعات (مدين)' : 'المقبوضات والمرتجعات (دائن)', value: formatDisplayVal(isSupplier ? statementData.totalDebitDisplay : statementData.totalCreditDisplay) },
      { label: 'الرصيد الختامي بعد الحركات', value: formatDisplayVal(statementData.closingBalanceDisplay) },
      { label: 'الرصيد الإجمالي الموحد', value: formatCurrency(statementData.currentAccountNetYER) },
    ],
    tableHeaders: ['التاريخ', 'المرجع', 'النوع', 'البيان', 'مدين', 'دائن', 'العملة', 'الرصيد التراكمي'],
    tableRows: statementData.rows.map((r) => [
      r.date,
      r.refNumber,
      r.typeLabel,
      r.description,
      (currencyFilter === 'ALL_YER' ? r.debitYER : r.debitOrig).toLocaleString('en-US'),
      (currencyFilter === 'ALL_YER' ? r.creditYER : r.creditOrig).toLocaleString('en-US'),
      r.currencySymbol,
      `${r.runningBalance.toLocaleString('en-US')} ${displayUnitLabel}`,
    ]),
    footerNote: `يمني: ${statementData.currSummary.YER.net.toLocaleString('en-US')} ر.ي | سعودي: ${statementData.currSummary.SAR.net.toLocaleString('en-US')} ر.س | دولار: $${statementData.currSummary.USD.net.toLocaleString('en-US')}`,
    fileName: `statement-${party.name}`,
  };

  const whatsappHref = buildWhatsappShareHref(pdfPayload, formattedWaPhone);

  const handleProfessionalShare = async () => {
    const res = await shareProfessionalDocument(pdfPayload);
    setShareToast(res.message);
    setTimeout(() => setShareToast(null), 4000);
  };

  const tierLabel = isSupplier
    ? 'حساب مورد'
    : party.priceTier === 'wholesale'
    ? 'سعر الجملة'
    : party.priceTier === 'half_wholesale'
    ? 'سعر نصف الجملة'
    : 'سعر التجزئة';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-5 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-5xl overflow-hidden flex flex-col max-h-[95vh] print:max-h-none print:border-0 print:shadow-none print:rounded-none">
        {/* Top Controls (Hidden on print) */}
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/80 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-slate-900 dark:text-white">
                كشف حساب مرن ومتعدد العملات (عملاء وموردين)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                تصفية بالعملة الأصلية (يمني / سعودي / دولار) مع إجمالي المدين والدائن ومشاركة PDF
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleProfessionalShare}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-teal-600 hover:bg-teal-700 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>تصدير ومشاركة ملف (PDF)</span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-xs transition-colors"
            >
              <MessageCircle className="w-4 h-4" />
              <span>واتساب</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-xl shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة / PDF</span>
            </button>

            <button
              type="button"
              onClick={() => closeModal('customerStatement')}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {shareToast && (
          <div className="mx-4 mt-3 p-3 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-teal-800 dark:text-teal-200 text-xs font-bold flex items-center gap-2 print:hidden">
            <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
            <span>{shareToast}</span>
          </div>
        )}

        {/* Filter Bar (Hidden on print) */}
        <div className="p-3.5 bg-slate-50/70 dark:bg-slate-850 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 print:hidden text-xs">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              تصنيف الطرف
            </label>
            <select
              value={partyFilter}
              onChange={(e) => {
                const nextType = e.target.value as 'all' | 'customer' | 'supplier';
                setPartyFilter(nextType);
                const first = allParties.find((a) => nextType === 'all' || a.type === nextType);
                if (first) setSelectedPartyId(first.id);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
            >
              <option value="all">العملاء والموردون</option>
              <option value="customer">العملاء فقط</option>
              <option value="supplier">الموردون فقط</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              اختيار {isSupplier ? 'المورد' : 'العميل'}
            </label>
            <select
              value={party.id}
              onChange={(e) => setSelectedPartyId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {selectableParties.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.type === 'supplier' ? 'مورد' : 'عميل'})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              عملة الكشف الأصلية
            </label>
            <select
              value={currencyFilter}
              onChange={(e) =>
                setCurrencyFilter(e.target.value as 'ALL_YER' | 'YER' | 'SAR' | 'USD')
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-bold"
            >
              <option value="ALL_YER">كل العملات (موحد باليمني)</option>
              <option value="YER">ريال يمني فقط (YER)</option>
              <option value="SAR">ريال سعودي فقط (SAR)</option>
              <option value="USD">دولار أمريكي فقط (USD)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              من تاريخ
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">
              إلى تاريخ
            </label>
            <div className="relative">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5 pointer-events-none" />
              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="w-full pr-8 pl-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white tabular-nums"
              />
            </div>
          </div>
        </div>

        {/* Statement Printable Content */}
        <div className="p-5 sm:p-7 overflow-y-auto bg-white text-slate-950 space-y-5 print:p-0">
          {/* Header Block */}
          <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b-2 border-slate-900">
            <div>
              <h2 className="text-lg font-black text-slate-950">{storeSettings.storeName}</h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {storeSettings.address} · هاتف: {storeSettings.phone}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                تاريخ استخراج الكشف: {new Date().toISOString().split('T')[0]}
              </p>
            </div>
            <div className="text-left border-2 border-slate-900 rounded-xl px-4 py-2 bg-slate-50">
              <div className="text-sm font-black text-slate-950">
                كشف حساب {isSupplier ? 'مورد' : 'عميل'} متعدد العملات
              </div>
              <div className="text-xs font-bold text-emerald-700 mt-0.5">{party.name}</div>
              <div className="text-[11px] text-slate-600">
                جوال: {party.phone || '—'} · التصنيف: {tierLabel}
              </div>
            </div>
          </div>

          {/* 3-Currency Breakdown Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            {(['YER', 'SAR', 'USD'] as const).map((code) => {
              const b = statementData.currSummary[code];
              const isSelected = currencyFilter === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() =>
                    setCurrencyFilter((prev) => (prev === code ? 'ALL_YER' : code))
                  }
                  className={`text-right p-3 rounded-xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-500'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 flex items-center gap-1.5">
                      <Coins className="w-3.5 h-3.5 text-teal-600" />
                      <span>{b.name} ({code})</span>
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">
                      {b.count} حركة
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1 mt-2 pt-2 border-t border-slate-200/70 text-[11px]">
                    <div>
                      <span className="text-slate-400 block">مدين</span>
                      <strong className="font-mono tabular-nums text-rose-700">
                        {b.debit.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">دائن</span>
                      <strong className="font-mono tabular-nums text-emerald-700">
                        {b.credit.toLocaleString('en-US', { maximumFractionDigits: 2 })}
                      </strong>
                    </div>
                    <div>
                      <span className="text-slate-400 block">الصافي</span>
                      <strong className="font-mono tabular-nums text-slate-950">
                        {b.net.toLocaleString('en-US', { maximumFractionDigits: 2 })} {b.symbol}
                      </strong>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div className="p-3 rounded-xl border border-indigo-200 bg-indigo-50/60">
              <div className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                <Wallet className="w-3.5 h-3.5" />
                <span>الرصيد السابق (الافتتاحي)</span>
              </div>
              <div className="text-base font-black text-indigo-900 font-mono tabular-nums mt-1">
                {formatDisplayVal(statementData.openingBalanceDisplay)}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
                <span>إجمالي المدين</span>
              </div>
              <div className="text-base font-black text-slate-950 font-mono tabular-nums mt-1">
                {formatDisplayVal(statementData.totalDebitDisplay)}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="flex items-center gap-1.5 text-slate-500 font-semibold">
                <TrendingDown className="w-3.5 h-3.5 text-emerald-600" />
                <span>إجمالي الدائن</span>
              </div>
              <div className="text-base font-black text-emerald-700 font-mono tabular-nums mt-1">
                {formatDisplayVal(statementData.totalCreditDisplay)}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/70">
              <div className="flex items-center gap-1.5 text-rose-700 font-semibold">
                <Wallet className="w-3.5 h-3.5" />
                <span>الرصيد الحالي (الختامي)</span>
              </div>
              <div className="text-base font-black text-rose-700 font-mono tabular-nums mt-1">
                {formatDisplayVal(statementData.closingBalanceDisplay)}
              </div>
            </div>

            <div className="p-3 rounded-xl border border-teal-200 bg-teal-50/70">
              <div className="flex items-center gap-1.5 text-teal-800 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isSupplier ? 'الرصيد الدفتري العام' : 'سقف الدين المسموح'}</span>
              </div>
              <div className="text-base font-black text-teal-800 font-mono tabular-nums mt-1">
                {isSupplier
                  ? formatCurrency(statementData.currentAccountNetYER)
                  : party.creditLimit && party.creditLimit > 0
                  ? formatCurrency(party.creditLimit)
                  : 'غير محدد'}
              </div>
            </div>
          </div>

          {/* Statement Table */}
          <div className="border border-slate-300 rounded-xl overflow-hidden">
            <table className="w-full text-xs text-right border-collapse">
              <thead className="bg-slate-900 text-white font-bold">
                <tr>
                  <th className="p-2.5">التاريخ</th>
                  <th className="p-2.5">المرجع</th>
                  <th className="p-2.5">النوع</th>
                  <th className="p-2.5">البيان والتفاصيل</th>
                  <th className="p-2.5 text-center">العملة</th>
                  <th className="p-2.5 text-left">مدين</th>
                  <th className="p-2.5 text-left">دائن</th>
                  <th className="p-2.5 text-left">الرصيد التراكمي</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {(statementData.openingBalanceDisplay !== 0 || dateFrom) && (
                  <tr className="bg-indigo-50/60 font-bold text-indigo-950">
                    <td className="p-2.5 font-mono tabular-nums">{dateFrom || 'البداية'}</td>
                    <td className="p-2.5 font-mono">OPEN-BAL</td>
                    <td className="p-2.5">
                      <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                        رصيد سابق
                      </span>
                    </td>
                    <td className="p-2.5">الرصيد الافتتاحي / السابق المرحّل قبل بداية الفترة</td>
                    <td className="p-2.5 text-center font-mono">{displayUnitLabel}</td>
                    <td className="p-2.5 text-left font-mono">-</td>
                    <td className="p-2.5 text-left font-mono">-</td>
                    <td className="p-2.5 text-left font-mono font-black tabular-nums bg-indigo-100/70">
                      {statementData.openingBalanceDisplay.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
                      {displayUnitLabel}
                    </td>
                  </tr>
                )}
                {statementData.rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-6 text-center text-slate-500">
                      لا توجد حركات مسجلة لهذا الطرف وفق معايير التصفية المختارة.
                    </td>
                  </tr>
                ) : (
                  statementData.rows.map((row) => {
                    const dr = currencyFilter === 'ALL_YER' ? row.debitYER : row.debitOrig;
                    const cr = currencyFilter === 'ALL_YER' ? row.creditYER : row.creditOrig;
                    return (
                      <tr key={row.id} className="border-b border-slate-100 hover:bg-slate-50/70">
                        <td className="p-2.5 font-mono tabular-nums text-slate-700">
                          <span>{row.date}</span>
                          {storeSettings.showTimeInAccountStatement !== false && (
                            <span className="text-[10px] text-slate-400 block sm:inline sm:mr-1.5 font-normal">
                              {(row as any).time || '12:00'}
                            </span>
                          )}
                        </td>
                        <td className="p-2.5 font-mono font-bold text-slate-900">{row.refNumber}</td>
                        <td className="p-2.5">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-bold text-[10px]">
                            {row.typeLabel}
                          </span>
                        </td>
                        <td className="p-2.5 text-slate-800">
                          <div>{row.description}</div>
                          {row.originalCurrencyNote && (
                            <div className="text-[10px] text-slate-500 font-mono">
                              أصل العملة: {row.originalCurrencyNote}
                            </div>
                          )}
                        </td>
                        <td className="p-2.5 text-center font-mono font-bold text-slate-600">
                          {row.currencySymbol}
                        </td>
                        <td className="p-2.5 text-left font-mono font-bold tabular-nums text-rose-700">
                          {dr > 0 ? dr.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '-'}
                        </td>
                        <td className="p-2.5 text-left font-mono font-bold tabular-nums text-emerald-700">
                          {cr > 0 ? cr.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '-'}
                        </td>
                        <td className="p-2.5 text-left font-mono font-black tabular-nums text-slate-950 bg-slate-50">
                          {row.runningBalance.toLocaleString('en-US', { maximumFractionDigits: 2 })}{' '}
                          {displayUnitLabel}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] text-slate-600 border-t border-slate-200">
            <span>
              نمط الكشف: {currencyFilter === 'ALL_YER' ? 'موحد بالريال اليمني (ر.ي)' : `بالعملة الأصلية (${currencyFilter})`}
            </span>
            <span>توقيع المحاسب / الإدارة: ....................................</span>
          </div>
        </div>
      </div>
    </div>
  );
};
