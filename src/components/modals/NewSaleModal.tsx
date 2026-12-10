import React from 'react';
import { useApp } from '../../context/AppContext';
import { SalesScreen } from '../views/SalesScreen';

export const NewSaleModal: React.FC = () => {
  const { modalState, closeModal } = useApp();

  if (!modalState.newSale) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in">
      <div className="w-full max-w-4xl max-h-[96vh] overflow-y-auto">
        <SalesScreen isModal={true} onClose={() => closeModal('newSale')} />
      </div>
    </div>
  );
};
