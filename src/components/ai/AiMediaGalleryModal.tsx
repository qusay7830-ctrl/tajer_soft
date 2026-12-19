import React, { useState } from 'react';
import {
  X,
  Sparkles,
  Film,
  Image as ImageIcon,
  Download,
  Trash2,
  Copy,
  Check,
  ZoomIn,
  Play,
  Layers,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { AiGeneratedMedia } from '../../types';

interface AiMediaGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMedia?: (media: AiGeneratedMedia) => void;
}

export const AiMediaGalleryModal: React.FC<AiMediaGalleryModalProps> = ({
  isOpen,
  onClose,
  onSelectMedia,
}) => {
  const { mediaGallery, deleteMediaFromGallery } = useApp();
  const [activeTab, setActiveTab] = useState<'all' | 'image' | 'video'>('all');
  const [selectedPreviewMedia, setSelectedPreviewMedia] = useState<AiGeneratedMedia | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredMedia = mediaGallery.filter((m) =>
    activeTab === 'all' ? true : m.type === activeTab
  );

  const handleDownload = (media: AiGeneratedMedia) => {
    const link = document.createElement('a');
    link.href = media.url;
    link.download =
      media.downloadName ||
      `tajer-soft-${media.type}-${Date.now()}.${media.type === 'video' ? 'mp4' : 'png'}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCopyPrompt = (prompt: string, id: string) => {
    navigator.clipboard.writeText(prompt);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 animate-in fade-in duration-200"
      dir="rtl"
    >
      <div className="w-full max-w-4xl max-h-[90vh] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-right animate-in zoom-in-95 duration-200">
        {/* ترويسة المعرض */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-gradient-to-r from-purple-50/70 to-indigo-50/40 dark:from-purple-950/40 dark:to-indigo-950/30 shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white flex items-center justify-center shadow-md">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white flex items-center gap-2">
                <span>معرض وسائط الذكاء الاصطناعي</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-700 dark:text-purple-300">
                  {mediaGallery.length} عنصر
                </span>
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                الصور والفيديوهات الإعلانية المحفوظة لمتجرك
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-2xl hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
            title="إغلاق المعرض"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* شريط تبويبات التصنيف */}
        <div className="px-5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'all'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              الكل ({mediaGallery.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('image')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'image'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>الصور ({mediaGallery.filter((m) => m.type === 'image').length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'video'
                  ? 'bg-purple-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200'
              }`}
            >
              <Film className="w-3.5 h-3.5" />
              <span>الفيديوهات ({mediaGallery.filter((m) => m.type === 'video').length})</span>
            </button>
          </div>
        </div>

        {/* شبكة العناصر المحفوظة */}
        <div className="flex-1 p-5 overflow-y-auto">
          {filteredMedia.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-16 h-16 rounded-3xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                <Sparkles className="w-8 h-8" />
              </div>
              <h4 className="text-sm font-black text-slate-800 dark:text-slate-200">
                لا توجد وسائط محفوظة في هذا التصنيف
              </h4>
              <p className="text-xs text-slate-400 max-w-sm">
                اطلب من «مساعد الأعمال» صناعة صورة أو فيديو لمنتجك، ثم اضغط على زر «حفظ في المعرض» لتظهر هنا فوراً.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {filteredMedia.map((item) => (
                <div
                  key={item.id}
                  className="group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 hover:border-purple-300 dark:hover:border-purple-700 transition-all flex flex-col shadow-xs"
                >
                  {/* مساحة المعاينة */}
                  <div className="relative aspect-video bg-black flex items-center justify-center overflow-hidden">
                    <img
                      src={item.posterUrl || item.url}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />

                    {/* شارة النوع */}
                    <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-xs text-[10px] font-bold text-white flex items-center gap-1">
                      {item.type === 'video' ? <Film className="w-3 h-3 text-purple-400" /> : <ImageIcon className="w-3 h-3 text-emerald-400" />}
                      <span>{item.type === 'video' ? 'فيديو' : 'صورة'}</span>
                    </span>

                    {/* أزرار سريعة تظهر على المعاينة */}
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedPreviewMedia(item)}
                        className="p-2 rounded-xl bg-white/90 hover:bg-white text-slate-900 shadow-md transition-transform active:scale-90 cursor-pointer"
                        title="معاينة كاملة"
                      >
                        <ZoomIn className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownload(item)}
                        className="p-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white shadow-md transition-transform active:scale-90 cursor-pointer"
                        title="تحميل"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* تفاصيل العنصر */}
                  <div className="p-3 flex-1 flex flex-col justify-between space-y-2">
                    <div>
                      <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-[11px] text-slate-400 line-clamp-2 mt-0.5">
                        {item.prompt}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between gap-1 text-[11px]">
                      <span className="text-[10px] text-slate-400 font-mono">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString('ar-YE') : ''}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleCopyPrompt(item.prompt, item.id)}
                          className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                          title="نسخ الوصف"
                        >
                          {copiedId === item.id ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMediaFromGallery(item.id)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                          title="حذف من المعرض"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* عارض المعاينة الكاملة للعنصر عند النقر */}
        {selectedPreviewMedia && (
          <div
            className="fixed inset-0 z-60 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
            onClick={() => setSelectedPreviewMedia(null)}
          >
            <div
              className="relative max-w-2xl w-full bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl p-4 space-y-3"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <h4 className="text-sm font-black text-white truncate">
                  {selectedPreviewMedia.title}
                </h4>
                <button
                  type="button"
                  onClick={() => setSelectedPreviewMedia(null)}
                  className="p-1 rounded-xl text-slate-400 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="rounded-2xl overflow-hidden bg-black flex items-center justify-center max-h-[60vh]">
                <img
                  src={selectedPreviewMedia.posterUrl || selectedPreviewMedia.url}
                  alt={selectedPreviewMedia.title}
                  className="max-h-[58vh] object-contain"
                />
              </div>

              <div className="flex items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => handleDownload(selectedPreviewMedia)}
                  className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل بجودة عالية</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectMedia?.(selectedPreviewMedia);
                    setSelectedPreviewMedia(null);
                    onClose();
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs cursor-pointer"
                >
                  إدراج في المحادثة
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
