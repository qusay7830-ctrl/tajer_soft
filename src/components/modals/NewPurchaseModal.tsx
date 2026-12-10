import React from 'react';
import { useApp } from '../../context/AppContext';
import { PurchasesScreen } from '../views/PurchasesScreen';

export const NewPurchaseModal: React.FC = () => {
  const { modalState, closeModal } = useApp();

  if (!modalState.newPurchase) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 w-full max-w-4xl max-h-[95vh] overflow-y-auto">
        <PurchasesScreen
          isModal={true}
          onClose={() => closeModal('newPurchase')}
          onSuccess={() => closeModal('newPurchase')}
        />
      </div>
    </div>
  );
};

