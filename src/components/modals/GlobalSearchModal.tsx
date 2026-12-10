import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Package,
  FileText,
  Users,
  Receipt,
  Wallet,
  ArrowLeft,
  Eye,
  Command,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { Invoice, Voucher, ProductItem, AccountParty, CashDrawer } from '../../types';

type SearchCategory = 'all' | 'products' | 'invoices' | 'accounts' | 'vouchers' | 'drawers';

interface SearchResultEntry {
  id: string;
  category: Exclude<SearchCategory, 'all'>;
  title: string;
  subtitle: string;
  meta: string;
  badge: string;
  tone: 'emerald' | 'sky' | 'amber' | 'purple' | 'rose';
  onSelect: () => void;
}

export const GlobalSearchModal: React.FC = () => {
  const {
    modalState,
    openModal,
    closeModal,
    setActiveTab,
    products,
    invoices,
    accounts,
    vouchers,
    cashDrawers,
    formatCurrency,
    globalSearchInitialQuery,
  } = useApp();

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SearchCategory>('all');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const isOpen = modalState.globalSearch;

  // Global Ctrl+K / Cmd+K shortcut
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          closeModal('globalSearch');
        } else {
          openModal('globalSearch');
        }
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [isOpen, openModal, closeModal]);

  useEffect(() => {
    if (isOpen) {
      if (globalSearchInitialQuery) {
        setQuery(globalSearchInitialQuery);
      }
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 40);
    } else {
      setQuery('');
      setCategory('all');
    }
  }, [isOpen, globalSearchInitialQuery]);

  const results = useMemo<SearchResultEntry[]>(() => {
    const q = query.trim().toLowerCase();
    const list: SearchResultEntry[] = [];

    if (category === 'all' || category === 'products') {
      products.forEach((p: ProductItem) => {
        const match =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.barcode.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q);
        if (match) {
          const isLow = p.quantity <= p.minAlertQuantity;
          list.push({
            id: `prod-${p.id}`,
            category: 'products',
            title: p.name,
            subtitle: `الباركود: ${p.barcode} · القسم: ${p.category}`,
            meta: `متاح: ${p.quantity} ${p.unit} · البيع: ${formatCurrency(p.salePrice)}`,
            badge: isLow ? 'نقص مخزون' : 'صنف مخزني',
            tone: isLow ? 'rose' : 'emerald',
            onSelect: () => {
              closeModal('globalSearch');
              setActiveTab('warehouse');
            },
          });
        }
      });
    }

    if (category === 'all' || category === 'invoices') {
      invoices.forEach((inv: Invoice) => {
        const itemsText = inv.items.map((i) => i.productName).join(' ');
        const match =
          !q ||
          inv.invoiceNumber.toLowerCase().includes(q) ||
          inv.partyName.toLowerCase().includes(q) ||
          (inv.notes || '').toLowerCase().includes(q) ||
          itemsText.toLowerCase().includes(q);
        if (match) {
          const isSale = inv.type === 'sale';
          list.push({
            id: `inv-${inv.id}`,
            category: 'invoices',
            title: `${isSale ? 'فاتورة مبيعات' : 'فاتورة مشتريات'} ${inv.invoiceNumber}`,
            subtitle: `الطرف: ${inv.partyName} · التاريخ: ${inv.date}`,
            meta: `${(inv.netAmount || inv.totalAmount).toLocaleString('en-US')} ${inv.currencySymbol || 'يمني'}`,
            badge: inv.isReturn ? 'مرتجع' : isSale ? 'مبيعات' : 'مشتريات',
            tone: isSale ? 'emerald' : 'sky',
            onSelect: () => {
              closeModal('globalSearch');
              openModal('invoicePreview', inv);
            },
          });
        }
      });
    }

    if (category === 'all' || category === 'accounts') {
      accounts.forEach((acc: AccountParty) => {
        const match =
          !q ||
          acc.name.toLowerCase().includes(q) ||
          (acc.vatNumber || '').toLowerCase().includes(q) ||
          (acc.phone || '').toLowerCase().includes(q);
        if (match) {
          const typeLabel =
            acc.type === 'customer'
              ? 'عميل'
              : acc.type === 'supplier'
              ? 'مورد'
              : acc.type === 'treasury'
              ? 'صندوق'
              : acc.type === 'bank'
              ? 'بنك'
              : 'حساب';
          list.push({
            id: `acc-${acc.id}`,
            category: 'accounts',
            title: acc.name,
            subtitle: `${typeLabel}${acc.phone ? ` · هاتف: ${acc.phone}` : ''}`,
            meta: `الرصيد: ${Math.abs(acc.balance).toLocaleString('en-US')} يمني`,
            badge: typeLabel,
            tone: 'purple',
            onSelect: () => {
              closeModal('globalSearch');
              setActiveTab('accounts');
            },
          });
        }
      });
    }

    if (category === 'all' || category === 'vouchers') {
      vouchers.forEach((vch: Voucher) => {
        const match =
          !q ||
          vch.voucherNumber.toLowerCase().includes(q) ||
          vch.partyName.toLowerCase().includes(q) ||
          (vch.notes || '').toLowerCase().includes(q) ||
          (vch.sourceAccount || '').toLowerCase().includes(q);
        if (match) {
          const isReceipt = vch.type === 'receipt';
          list.push({
            id: `vch-${vch.id}`,
            category: 'vouchers',
            title: `${isReceipt ? 'سند قبض' : 'سند صرف'} ${vch.voucherNumber}`,
            subtitle: `الجهة: ${vch.partyName} · ${vch.date}`,
            meta: `${vch.amount.toLocaleString('en-US')} ${vch.currencySymbol || 'يمني'}`,
            badge: isReceipt ? 'قبض نقدي' : 'صرف نقدي',
            tone: isReceipt ? 'emerald' : 'amber',
            onSelect: () => {
              closeModal('globalSearch');
              openModal('voucherPreview', vch);
            },
          });
        }
      });
    }

    if (category === 'all' || category === 'drawers') {
      cashDrawers.forEach((drw: CashDrawer) => {
        const match =
          !q ||
          drw.name.toLowerCase().includes(q) ||
          drw.location.toLowerCase().includes(q) ||
          drw.assignedRole.toLowerCase().includes(q);
        if (match) {
          list.push({
            id: `drw-${drw.id}`,
            category: 'drawers',
            title: drw.name,
            subtitle: `الموقع: ${drw.location} · الصلاحية: ${drw.assignedRole}`,
            meta: `${drw.currentBalance.toLocaleString('en-US')} ${drw.currencySymbol || 'يمني'}`,
            badge: 'خزينة / وردية',
            tone: 'sky',
            onSelect: () => {
              closeModal('globalSearch');
              setActiveTab('cash_closure');
            },
          });
        }
      });
    }

    return list.slice(0, q ? 40 : 16);
  }, [query, category, products, invoices, accounts, vouchers, cashDrawers, formatCurrency, closeModal, openModal, setActiveTab]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, category]);

  if (!isOpen) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      closeModal('globalSearch');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) =>
        results.length > 0 ? (prev - 1 + results.length) % results.length : 0
      );
    } else if (e.key === 'Enter' && results[selectedIndex]) {
      e.preventDefault();
      results[selectedIndex].onSelect();
    }
  };

  const categoryChips: { id: SearchCategory; label: string; icon: React.ElementType }[] = [
    { id: 'all', label: 'الكل', icon: Search },
    { id: 'products', label: 'الأصناف والمخزون', icon: Package },
    { id: 'invoices', label: 'الفواتير', icon: FileText },
    { id: 'accounts', label: 'العملاء والحسابات', icon: Users },
    { id: 'vouchers', label: 'السندات', icon: Receipt },
    { id: 'drawers', label: 'الخزائن', icon: Wallet },
  ];

  const getIcon = (cat: Exclude<SearchCategory, 'all'>) => {
    switch (cat) {
      case 'products':
        return Package;
      case 'invoices':
        return FileText;
      case 'accounts':
        return Users;
      case 'vouchers':
        return Receipt;
      case 'drawers':
        return Wallet;
    }
  };

  const toneClass = (tone: SearchResultEntry['tone']) => {
    switch (tone) {
      case 'emerald':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800';
      case 'sky':
        return 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800';
      case 'amber':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800';
      case 'purple':
        return 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/60 dark:text-purple-300 dark:border-purple-800';
      case 'rose':
        return 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-4 bg-slate-900/65 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={() => closeModal('globalSearch')}
      onKeyDown={handleKeyDown}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[82vh]"
      >
        {/* Search Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-3">
          <Search className="w-5 h-5 text-emerald-600 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="ابحث فوراً: اسم عميل، رقم فاتورة، اسم صنف، باركود، رقم سند..."
            className="flex-1 bg-transparent text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
              aria-label="مسح البحث"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => closeModal('globalSearch')}
            className="px-2 py-1 text-[11px] font-mono font-bold rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700 cursor-pointer"
          >
            ESC
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto">
          {categoryChips.map((chip) => {
            const Icon = chip.icon;
            const active = category === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                onClick={() => setCategory(chip.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{chip.label}</span>
              </button>
            );
          })}
        </div>

        {/* Instant Results List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/80">
          {results.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <Search className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
              <div className="text-sm font-bold text-slate-700 dark:text-slate-200">
                لا توجد نتائج مطابقة للبحث "{query}"
              </div>
              <p className="text-xs text-slate-400">
                جرب البحث برقم الفاتورة (#1)، اسم العميل، باركود الصنف، أو رقم السند.
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const Icon = getIcon(item.category);
              const isSelected = idx === selectedIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={item.onSelect}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full text-right px-4 py-3 flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                          {item.title}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${toneClass(
                            item.tone
                          )}`}
                        >
                          {item.tone === 'rose' && <AlertTriangle className="w-3 h-3" />}
                          {item.badge}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {item.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <span className="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums hidden sm:inline">
                      {item.meta}
                    </span>
                    <span className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-300">
                      {item.category === 'invoices' || item.category === 'vouchers' ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <ArrowLeft className="w-3.5 h-3.5" />
                      )}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span>النتائج المعروضة: <strong className="tabular-nums">{results.length}</strong></span>
            <span className="hidden sm:inline">· Enter للانتقال أو المعاينة</span>
          </div>
          <div className="flex items-center gap-1 font-mono">
            <Command className="w-3 h-3" />
            <span>K</span>
          </div>
        </div>
      </div>
    </div>
  );
};
