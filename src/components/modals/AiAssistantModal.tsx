import React from 'react';
import { TajerAiAssistantView } from '../ai/TajerAiAssistantView';

interface AiAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AiAssistantModal: React.FC<AiAssistantModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="الذكاء الاصطناعي ومساعد للتطبيق - تاجر سوفت"
      className="fixed inset-0 z-[150] flex items-center justify-center p-0 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="w-full h-[100dvh] sm:h-auto max-w-4xl sm:max-h-[92dvh] flex flex-col">
        <TajerAiAssistantView isModal onBack={onClose} />
      </div>
    </div>
  );
};
