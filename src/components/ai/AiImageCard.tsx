import React, { useState } from 'react';
import {
  Download,
  Bookmark,
  BookmarkCheck,
  ZoomIn,
  Sparkles,
  Share2,
  Film,
  PackagePlus,
  RefreshCw,
  Check,
  Eye,
  Layers,
} from 'lucide-react';
import { AiGeneratedMedia } from '../../types';
import { useApp } from '../../context/AppContext';

interface AiImageCardProps {
  media: AiGeneratedMedia;
  onOpenVideoPromo?: (prompt: string) => void;
  onEditPrompt?: (prompt: string) => void;
  onUseForProduct?: (media: AiGeneratedMedia) => void;
  onZoom?: (url: string) => void;
}

export const AiImageCard: React.FC<AiImageCardProps> = ({
  media,
  onOpenVideoPromo,
  onEditPrompt,
  onUseForProduct,
  onZoom,
}) => {
  const { saveMediaToGallery, mediaGallery } = useApp();
  const [isSaved, setIsSaved] = useState(() =>
    mediaGallery.some((m) => m.id === media.id)
  );
  const [isDownloading, setIsDownloading] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  const handleSave = () => {
    saveMediaToGallery(media);
    setIsSaved(true);
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2500);
  };

  const handleDownload = () => {
    setIsDownloading(true);
    try {
      const link = document.createElement('a');
      link.href = media.url;
      link.download =
        media.downloadName ||
        `tajer-soft-design-${Date.now()}.${media.mimeType.includes('svg') ? 'svg' : 'png'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Download error:', err);
    } finally {
      setTimeout(() => setIsDownloading(false), 1000);
    }
  };

  return (
    <div className="my-3 rounded-2xl overflow-hidden border border-purple-200 dark:border-purple-800/80 bg-white dark:bg-slate-900 shadow-lg text-right max-w-full">
      {/* 1. ترويسة بطاقة الصورة */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-purple-50 via-indigo-50/50 to-blue-50/40 dark:from-purple-950/60 dark:via-indigo-950/40 dark:to-blue-950/30 border-b border-purple-200/80 dark:border-purple-800/60 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-black text-slate-800 dark:text-slate-100 truncate">
              {media.title || 'تصميم إعلاني بالذكاء الاصطناعي'}
            </h4>
            <div className="flex items-center gap-1.5 text-[10px] text-purple-700 dark:text-purple-300 font-semibold">
              <span>{media.aspectRatio === '16:9' ? 'عرضي (16:9)' : media.aspectRatio === '9:16' ? 'طولي (9:16)' : 'مربع (1:1)'}</span>
              <span>•</span>
              <span className="font-mono">{media.source === 'gemini' ? 'Google Gemini AI' : 'Creative Studio'}</span>
            </div>
          </div>
        </div>

        {/* شارة نوع التوليد */}
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 dark:bg-purple-900/60 text-purple-800 dark:text-purple-200 border border-purple-300 dark:border-purple-700 shrink-0">
          صورة تجارية جاهزة 🎨
        </span>
      </div>

      {/* 2. منطقة عرض الصورة مع تأثير التكبير */}
      <div className="relative group bg-slate-950 flex items-center justify-center overflow-hidden max-h-[380px] sm:max-h-[460px]">
        <img
          src={media.url}
          alt={media.title || media.prompt}
          className="w-full h-auto max-h-[440px] object-contain transition-transform duration-300 group-hover:scale-[1.02] cursor-pointer"
          onClick={() => onZoom?.(media.url)}
          loading="lazy"
        />

        {/* زر التكبير السريع في الزاوية */}
        <button
          type="button"
          onClick={() => onZoom?.(media.url)}
          className="absolute top-2.5 left-2.5 p-2 rounded-xl bg-black/60 hover:bg-black/80 text-white backdrop-blur-xs transition-transform active:scale-90 cursor-pointer shadow-md"
          title="عرض الصورة بملء الشاشة"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* إشعار تم الحفظ المنبثق */}
        {showSavedToast && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center animate-in fade-in zoom-in-95 duration-150">
            <div className="px-4 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-black flex items-center gap-2 shadow-xl">
              <Check className="w-4 h-4" />
              <span>تم حفظ الصورة في معرض وسائط المتجر! ✨</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. شريط الأزرار الرئيسية: تحميل الصورة + حفظ في المعرض */}
      <div className="p-3 bg-slate-50/80 dark:bg-slate-900/90 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
        <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
          {/* زر تحميل الصورة */}
          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isDownloading ? 'جارٍ التحميل...' : 'تحميل الصورة (PNG/SVG)'}</span>
          </button>

          {/* زر حفظ في المعرض */}
          <button
            type="button"
            onClick={handleSave}
            className={`py-2 px-3.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-all active:scale-95 cursor-pointer ${
              isSaved
                ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-purple-400 text-slate-700 dark:text-slate-200'
            }`}
          >
            {isSaved ? (
              <>
                <BookmarkCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>محفوظ بالمعرض ✓</span>
              </>
            ) : (
              <>
                <Bookmark className="w-3.5 h-3.5 text-purple-600" />
                <span>حفظ في المعرض</span>
              </>
            )}
          </button>
        </div>

        {/* 4. أزرار الإجراءات السريعة الإضافية */}
        <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800/80 flex items-center justify-between gap-1.5 flex-wrap text-[11px]">
          <div className="flex items-center gap-1.5 flex-wrap">
            {onOpenVideoPromo && (
              <button
                type="button"
                onClick={() =>
                  onOpenVideoPromo(
                    `اصنع فيديو ترويجي متحرك لنفس هذا المنتج: ${media.title || media.prompt}`
                  )
                }
                className="px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-950/40 hover:bg-purple-100 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800 font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Film className="w-3 h-3 text-purple-600" />
                <span>صناعة فيديو ترويجي لها</span>
              </button>
            )}

            {onEditPrompt && (
              <button
                type="button"
                onClick={() =>
                  onEditPrompt(
                    `عدل هذه الصورة: أضف خصم 30% وألوان أكثر إشراقاً لـ ${media.title}`
                  )
                }
                className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 font-bold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3 h-3 text-slate-500" />
                <span>تعديل الصورة</span>
              </button>
            )}
          </div>

          <span className="text-[10px] text-slate-400 font-mono">
            {media.createdAt
              ? new Date(media.createdAt).toLocaleTimeString('ar-YE', {
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : ''}
          </span>
        </div>
      </div>
    </div>
  );
};
