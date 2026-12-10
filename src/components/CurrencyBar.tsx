import React from 'react';
import { Coins, SlidersHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const CurrencyBar: React.FC = () => {
  const {
    currencies,
    selectedCurrency,
    setSelectedCurrency,
    openModal,
  } = useApp();

  const sarCurrency = currencies.find((c) => c.code === 'SAR');
  const usdCurrency = currencies.find((c) => c.code === 'USD');

  return (
    <div
      aria-label="شريط العملات وأسعار الصرف"
      className="mb-4 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5 print:hidden"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">
          <Coins className="w-4 h-4 text-teal-600 dark:text-teal-400 shrink-0" />
          <span>العملة النشطة:</span>
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {currencies.map((curr) => {
            const active = selectedCurrency === curr.code;
            return (
              <button
                key={curr.code}
                type="button"
                onClick={() => setSelectedCurrency(curr.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                  active
                    ? 'app-accent-bg border-transparent'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
                }`}
              >
                {curr.name} ({curr.symbol})
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <div className="hidden sm:flex items-center gap-2 text-slate-500 dark:text-slate-400 tabular-nums">
          <span>الأساس: يمني</span>
          {sarCurrency && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                السعودي:{' '}
                <strong className="text-slate-800 dark:text-slate-100 font-bold">
                  {sarCurrency.rateAgainstBase.toLocaleString('en-US')}
                </strong>
              </span>
            </>
          )}
          {usdCurrency && (
            <>
              <span className="text-slate-300 dark:text-slate-700">|</span>
              <span>
                الدولار:{' '}
                <strong className="text-slate-800 dark:text-slate-100 font-bold">
                  {usdCurrency.rateAgainstBase.toLocaleString('en-US')}
                </strong>
              </span>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => openModal('quickExchangeRate')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-teal-500 text-slate-700 dark:text-slate-200 font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
          <span>أسعار الصرف</span>
        </button>
      </div>
    </div>
  );
};
