import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize2,
  Download,
  Bookmark,
  BookmarkCheck,
  Sparkles,
  Film,
  Check,
  RefreshCw,
} from 'lucide-react';
import { AiGeneratedMedia } from '../../types';
import { useApp } from '../../context/AppContext';

interface AiVideoPlayerProps {
  media: AiGeneratedMedia;
  onEditVideo?: (prompt: string) => void;
}

export const AiVideoPlayer: React.FC<AiVideoPlayerProps> = ({ media, onEditVideo }) => {
  const { saveMediaToGallery, mediaGallery } = useApp();
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(media.duration || 5);
  const [isMuted, setIsMuted] = useState(false);
  const [isLooping, setIsLooping] = useState(true);
  const [isSaved, setIsSaved] = useState(() =>
    mediaGallery.some((m) => m.id === media.id)
  );
  const [isDownloading, setIsDownloading] = useState(false);
  const [showSavedToast, setShowSavedToast] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [synthesizedVideoUrl, setSynthesizedVideoUrl] = useState<string | null>(
    media.url && !media.url.includes('image/svg') ? media.url : null
  );

  // If media.source === 'creative_engine' and we have videoSpec, synthesize a dynamic video on the canvas
  useEffect(() => {
    if (media.url && !media.url.includes('image/svg')) {
      setSynthesizedVideoUrl(media.url);
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let startTime = performance.now();
    const totalDurationMs = (media.duration || 5) * 1000;

    const renderFrame = (now: number) => {
      const elapsed = (now - startTime) % totalDurationMs;
      const progress = elapsed / totalDurationMs; // 0 to 1

      const w = canvas.width;
      const h = canvas.height;

      // 1. Dynamic background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, w, h);
      if (media.videoSpec?.theme === 'amber') {
        bgGrad.addColorStop(0, '#2d1804');
        bgGrad.addColorStop(0.5, '#78350f');
        bgGrad.addColorStop(1, '#170a02');
      } else if (media.videoSpec?.theme === 'emerald') {
        bgGrad.addColorStop(0, '#04281f');
        bgGrad.addColorStop(0.5, '#065f46');
        bgGrad.addColorStop(1, '#021e16');
      } else {
        bgGrad.addColorStop(0, '#1e1035');
        bgGrad.addColorStop(0.5, '#3b0764');
        bgGrad.addColorStop(1, '#090514');
      }
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      // 2. Animated floating ambient particles
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      for (let i = 0; i < 25; i++) {
        const px = (Math.sin(i * 133 + progress * 8) * 0.5 + 0.5) * w;
        const py = ((i * 47 + progress * 200) % h);
        const pSize = (Math.sin(i * 17) * 2 + 3);
        ctx.beginPath();
        ctx.arc(px, py, pSize, 0, Math.PI * 2);
        ctx.fill();
      }

      // 3. Central glowing radial burst
      const glowGrad = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
      glowGrad.addColorStop(0, 'rgba(168, 85, 247, 0.35)');
      glowGrad.addColorStop(1, 'rgba(168, 85, 247, 0)');
      ctx.fillStyle = glowGrad;
      ctx.fillRect(0, 0, w, h);

      // 4. Animated Scene Presentation
      ctx.textAlign = 'center';
      ctx.direction = 'rtl';

      // Scene 1: Store Intro (0% - 30%)
      if (progress < 0.3) {
        const introAlpha = Math.sin((progress / 0.3) * Math.PI);
        ctx.fillStyle = `rgba(251, 191, 36, ${introAlpha})`;
        ctx.font = 'bold 22px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText('✨ تاجر سوفت • TAJER SOFT ERP ✨', w / 2, h / 2 - 40);

        ctx.fillStyle = `rgba(255, 255, 255, ${introAlpha})`;
        ctx.font = 'bold 36px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText('عروض ترويجية حصرية واستثنائية', w / 2, h / 2 + 20);
      }
      // Scene 2: Main Product Reveal (30% - 75%)
      else if (progress < 0.75) {
        const sceneProgress = (progress - 0.3) / 0.45;
        const scale = 1 + Math.sin(sceneProgress * Math.PI) * 0.08;

        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);

        // Badge
        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 20px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText(media.videoSpec?.badge || '🔥 عرض تجاري متميز', 0, -60);

        // Title
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 34px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText(media.title || 'منتج تاجر سوفت', 0, -10);

        // Subtitle
        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 18px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText(media.videoSpec?.subtitle || 'متوفر الآن بأعلى معايير الجودة', 0, 30);

        // Price
        if (media.videoSpec?.price) {
          ctx.fillStyle = '#38bdf8';
          ctx.font = 'bold 26px "Segoe UI", Tajawal, Cairo, sans-serif';
          ctx.fillText(`🏷️ ${media.videoSpec.price}`, 0, 75);
        }

        ctx.restore();
      }
      // Scene 3: Call to Action (75% - 100%)
      else {
        const ctaAlpha = Math.sin(((progress - 0.75) / 0.25) * Math.PI);
        ctx.fillStyle = `rgba(255, 255, 255, ${ctaAlpha})`;
        ctx.font = 'bold 34px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText('اطلب الآن من أقرب نقطة بيع', w / 2, h / 2 - 20);

        ctx.fillStyle = `rgba(251, 191, 36, ${ctaAlpha})`;
        ctx.font = 'bold 22px "Segoe UI", Tajawal, Cairo, sans-serif';
        ctx.fillText('تاجر سوفت • شريكك الذكي في النجاح التجاري', w / 2, h / 2 + 30);
      }

      // 5. Watermark and timer
      ctx.textAlign = 'right';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.font = '12px "Segoe UI", monospace';
      ctx.fillText(`00:0${Math.floor(progress * 5)} / 00:05`, w - 20, h - 20);

      animationFrameRef.current = requestAnimationFrame(renderFrame);
    };

    animationFrameRef.current = requestAnimationFrame(renderFrame);

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [media]);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
        setIsPlaying(false);
      } else {
        void videoRef.current.play();
        setIsPlaying(true);
      }
    } else {
      setIsPlaying(!isPlaying);
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
      setDuration(videoRef.current.duration || 5);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    setCurrentTime(val);
    if (videoRef.current) {
      videoRef.current.currentTime = val;
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
    }
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void containerRef.current.requestFullscreen();
    }
  };

  const handleSave = () => {
    saveMediaToGallery(media);
    setIsSaved(true);
    setShowSavedToast(true);
    setTimeout(() => setShowSavedToast(false), 2500);
  };

  const handleDownload = () => {
    setIsDownloading(true);
    try {
      // If we have canvas and need to export as WebM video
      const canvas = canvasRef.current;
      if (canvas && (!synthesizedVideoUrl || synthesizedVideoUrl.includes('image/svg'))) {
        try {
          const stream = canvas.captureStream(30);
          const recorder = new MediaRecorder(stream, {
            mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
              ? 'video/webm;codecs=vp9'
              : 'video/webm',
          });
          const chunks: Blob[] = [];
          recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
          };
          recorder.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = media.downloadName || `tajer-soft-promo-${Date.now()}.webm`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            setIsDownloading(false);
          };
          recorder.start();
          setTimeout(() => recorder.stop(), 5000);
          return;
        } catch {
          // fallback to poster download
        }
      }

      const link = document.createElement('a');
      link.href = synthesizedVideoUrl || media.url;
      link.download = media.downloadName || `tajer-soft-promo-${Date.now()}.mp4`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Video download error:', err);
    } finally {
      setTimeout(() => setIsDownloading(false), 1000);
    }
  };

  return (
    <div
      ref={containerRef}
      className="my-3 rounded-2xl overflow-hidden border border-purple-200 dark:border-purple-800/80 bg-slate-950 shadow-xl text-right max-w-full"
    >
      {/* 1. ترويسة مشغل الفيديو */}
      <div className="px-3.5 py-2.5 bg-gradient-to-r from-purple-950/80 via-indigo-950/60 to-slate-900 border-b border-purple-800/50 flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-purple-600 to-indigo-500 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Film className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-black text-white truncate">
              {media.title || 'فيديو ترويجي تجاري'}
            </h4>
            <div className="flex items-center gap-1.5 text-[10px] text-purple-300 font-semibold">
              <span>{media.aspectRatio === '9:16' ? 'عمودي 9:16 (Stories/Reels)' : 'أفقي 16:9 (HD)'}</span>
              <span>•</span>
              <span>5 ثوانٍ سينمائية</span>
              <span>•</span>
              <span className="font-mono">{media.source === 'gemini' ? 'Google Omni Flash' : 'Tajer Motion Studio'}</span>
            </div>
          </div>
        </div>

        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-200 border border-purple-500/40 shrink-0">
          فيديو ترويجي 🎬
        </span>
      </div>

      {/* 2. مساحة عرض وتشغيل الفيديو */}
      <div className="relative group aspect-video sm:aspect-16/9 bg-black flex items-center justify-center overflow-hidden">
        {synthesizedVideoUrl && !synthesizedVideoUrl.includes('image/svg') ? (
          <video
            ref={videoRef}
            src={synthesizedVideoUrl}
            poster={media.posterUrl}
            onTimeUpdate={handleTimeUpdate}
            onEnded={() => {
              if (!isLooping) setIsPlaying(false);
            }}
            loop={isLooping}
            muted={isMuted}
            playsInline
            className="w-full h-full object-contain cursor-pointer"
            onClick={togglePlay}
          />
        ) : (
          <canvas
            ref={canvasRef}
            width={media.aspectRatio === '9:16' ? 720 : 1280}
            height={media.aspectRatio === '9:16' ? 1280 : 720}
            className="w-full h-full object-contain cursor-pointer"
            onClick={togglePlay}
          />
        )}

        {/* زر تشغيل مركزي كبير عند التوقف */}
        {!isPlaying && (
          <button
            type="button"
            onClick={togglePlay}
            className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-gradient-to-tr from-purple-600 to-indigo-600 hover:scale-110 text-white flex items-center justify-center shadow-2xl transition-all active:scale-95 cursor-pointer backdrop-blur-xs ring-4 ring-white/20"
            title="تشغيل الفيديو"
          >
            <Play className="w-6 h-6 translate-x-0.5 fill-current" />
          </button>
        )}

        {/* إشعار تم الحفظ المنبثق */}
        {showSavedToast && (
          <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center animate-in fade-in zoom-in-95 duration-150">
            <div className="px-4 py-2 rounded-2xl bg-emerald-600 text-white text-xs font-black flex items-center gap-2 shadow-xl">
              <Check className="w-4 h-4" />
              <span>تم حفظ الفيديو في معرض وسائط المتجر! ✨</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. شريط التحكم في الفيديو (Custom Video Controls) */}
      <div className="p-3 bg-slate-900 border-t border-slate-800 space-y-2">
        {/* شريط التقدم الزمني */}
        <div className="flex items-center gap-2">
          <span className="font-mono text-[10px] text-purple-300 tabular-nums shrink-0">
            0:0{Math.floor(currentTime)}
          </span>
          <input
            type="range"
            min="0"
            max={duration || 5}
            step="0.1"
            value={currentTime}
            onChange={handleSeek}
            className="w-full h-1.5 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-500"
          />
          <span className="font-mono text-[10px] text-slate-400 tabular-nums shrink-0">
            0:0{Math.floor(duration || 5)}
          </span>
        </div>

        {/* أزرار التحكم والتفاعل */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-1.5">
            {/* تشغيل/إيقاف */}
            <button
              type="button"
              onClick={togglePlay}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white transition-colors cursor-pointer"
              title={isPlaying ? 'إيقاف مؤقت' : 'تشغيل'}
            >
              {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>

            {/* كتم / تفعيل الصوت */}
            <button
              type="button"
              onClick={toggleMute}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title={isMuted ? 'تفعيل الصوت' : 'كتم الصوت'}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            {/* تكرار المقطع */}
            <button
              type="button"
              onClick={() => setIsLooping(!isLooping)}
              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                isLooping
                  ? 'bg-purple-900/60 text-purple-300 border border-purple-700'
                  : 'bg-slate-800 text-slate-400 hover:text-white'
              }`}
              title="تكرار الفيديو تلقائياً"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* ملء الشاشة */}
            <button
              type="button"
              onClick={toggleFullscreen}
              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer hidden sm:block"
              title="مشاهدة بملء الشاشة"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
          </div>

          {/* أزرار التحميل والحفظ بالمعرض */}
          <div className="flex items-center gap-1.5 flex-1 sm:flex-none justify-end">
            {/* زر تحميل الفيديو */}
            <button
              type="button"
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex-1 sm:flex-none py-1.5 px-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isDownloading ? 'جارٍ تصدير الفيديو...' : 'تحميل الفيديو (MP4)'}</span>
            </button>

            {/* زر حفظ في المعرض */}
            <button
              type="button"
              onClick={handleSave}
              className={`py-1.5 px-2.5 rounded-xl text-xs font-bold flex items-center gap-1 border transition-all active:scale-95 cursor-pointer ${
                isSaved
                  ? 'bg-emerald-950/60 border-emerald-700 text-emerald-300'
                  : 'bg-slate-800 border-slate-700 hover:border-purple-500 text-slate-200'
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline">محفوظ ✓</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-3.5 h-3.5 text-purple-400" />
                  <span className="hidden sm:inline">حفظ</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
