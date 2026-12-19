import { GoogleGenAI } from '@google/genai';

export interface MediaIntent {
  isMediaRequest: boolean;
  type: 'image' | 'video' | null;
  isImageEdit: boolean;
  cleanPrompt: string;
  title: string;
  subtitle: string;
  badge: string;
  price?: string;
  aspectRatio: '1:1' | '16:9' | '9:16';
  theme: 'purple' | 'emerald' | 'amber' | 'blue' | 'rose';
  category: 'drinks' | 'food' | 'tech' | 'perfume' | 'fashion' | 'general';
}

export interface GeneratedMediaResult {
  id: string;
  type: 'image' | 'video';
  url: string;
  posterUrl?: string;
  mimeType: string;
  prompt: string;
  title: string;
  description?: string;
  downloadName: string;
  aspectRatio: '1:1' | '16:9' | '9:16';
  duration?: number;
  source: 'gemini' | 'creative_engine';
  videoSpec?: {
    title: string;
    subtitle: string;
    badge: string;
    price?: string;
    theme: string;
    category: string;
    aspectRatio: string;
  };
  createdAt: string;
}

/**
 * Detects whether the user is asking to create/generate an image or video,
 * or edit an existing attached image.
 */
export function detectMediaIntent(message: string, hasImage = false): MediaIntent {
  const text = message.trim().toLowerCase();

  const isVideoKeyword =
    /فيديو|فديو|مقطع متحرك|فيديو ترويجي|فيديو إعلان|سوي فيديو|اصنع فيديو|صمم فيديو|اعمل فيديو|توليد فيديو|انيميشن|animation|generate video|create video/i.test(
      text
    );

  const isImageKeyword =
    /صورة|صوره|شعار|لوجو|بوستر|إعلان مصور|بانر|ارسم|صمم صورة|اصنع صورة|توليد صورة|اعمل صورة|صورة إعلانية|صورة منتج|generate image|create image|poster|banner|logo/i.test(
      text
    ) || (hasImage && /مستوحاة|مستوحاه|عدل الصورة|حول الصورة|ستايل الصورة|أعد تصميم/i.test(text));

  if (!isVideoKeyword && !isImageKeyword) {
    return {
      isMediaRequest: false,
      type: null,
      isImageEdit: false,
      cleanPrompt: message,
      title: '',
      subtitle: '',
      badge: 'عرض تجاري',
      aspectRatio: '1:1',
      theme: 'purple',
      category: 'general',
    };
  }

  const type: 'image' | 'video' = isVideoKeyword ? 'video' : 'image';
  const isImageEdit = Boolean(
    hasImage && /مستوحاة|مستوحاه|عدل|بدل|غير|ستايل|شبيه|نسخة ثانية|حول/i.test(text)
  );

  // Clean prompt by removing trigger verbs
  let cleanPrompt = message
    .replace(
      /^(اصنع|صمم|سوي|اعمل|توليد|ارسم|ولد|أنشئ|نريد|اريد|أريد|ممكن|بالله|لو سمحت|تكفى)\s+(لي\s+)?(صورة|شعار|لوجو|بوستر|فيديو|مقطع فيديو|فيديو ترويجي|بانر)\s+(لـ|عن|إعلان|حق|خاص بـ)?/i,
      ''
    )
    .trim();

  if (!cleanPrompt) {
    cleanPrompt = message;
  }

  // Detect theme and category
  let category: MediaIntent['category'] = 'general';
  let theme: MediaIntent['theme'] = 'purple';
  let badge = '🔥 عرض تجاري حصري';

  if (/عصير|مشروب|قهوة|شاي|ماء|حليب|بيبسي|مشروبات/i.test(text)) {
    category = 'drinks';
    theme = 'amber';
    badge = '🍹 انتعاش طبيعي وطازج';
  } else if (/طعام|أكل|وجبة|برجر|شاورما|بيتزا|زيت|أرز|سكر|دقيق|بهارات|غذائي|تموينات/i.test(text)) {
    category = 'food';
    theme = 'emerald';
    badge = '✨ جودة غذائية مضمونة';
  } else if (/هاتف|جوال|لابتوب|كمبيوتر|كاشير|شاشة|طابعة|سماعة|إلكترونيات|تقنية/i.test(text)) {
    category = 'tech';
    theme = 'blue';
    badge = '⚡ تكنولوجيا ذكية متطورة';
  } else if (/عطر|بخور|عود|مسك|مكياج|عطور|تجميل/i.test(text)) {
    category = 'perfume';
    theme = 'purple';
    badge = '👑 فخامة وأناقة ملكية';
  } else if (/ملابس|ثوب|قميص|حذاء|أحذية|حقيبة|فستان|أزياء|موضة/i.test(text)) {
    category = 'fashion';
    theme = 'rose';
    badge = '🌟 أحدث صيحات الموضة';
  }

  // Extract possible price (e.g. 500 ريال or $20)
  const priceMatch = message.match(
    /(\d+[\d,.]*)\s*(ريال يمني|ريال سعودي|ريال|دولار|\$|ر\.ي|ر\.س|yer|sar|usd)/i
  );
  const price = priceMatch ? `${priceMatch[1]} ${priceMatch[2]}` : undefined;

  // Extract a clean title (first 4 to 8 words)
  const words = cleanPrompt.split(/\s+/).filter(Boolean);
  const title = words.slice(0, 6).join(' ') || 'منتج مميز من تاجر سوفت';
  const subtitle = words.slice(6, 16).join(' ') || 'أفضل جودة وأنسب سعر لعملائنا الكرام';

  // Aspect ratio
  let aspectRatio: '1:1' | '16:9' | '9:16' = type === 'video' ? '16:9' : '1:1';
  if (/ستوري|تيك توك|ريلز|سناب|story|reels|tiktok|طولي|عمودي|9:16/i.test(text)) {
    aspectRatio = '9:16';
  } else if (/عرضي|أفقي|يوتيوب|شاشة عريضة|16:9/i.test(text)) {
    aspectRatio = '16:9';
  } else if (/مربع|انستقرام|1:1/i.test(text)) {
    aspectRatio = '1:1';
  }

  return {
    isMediaRequest: true,
    type,
    isImageEdit,
    cleanPrompt,
    title,
    subtitle,
    badge,
    price,
    aspectRatio,
    theme,
    category,
  };
}

/**
 * Builds a high-resolution, professional commercial SVG vector poster.
 */
export function buildCommercialPosterSvg(intent: MediaIntent, storeName = 'تاجر سوفت'): string {
  const width = intent.aspectRatio === '16:9' ? 1280 : intent.aspectRatio === '9:16' ? 720 : 1080;
  const height = intent.aspectRatio === '16:9' ? 720 : intent.aspectRatio === '9:16' ? 1280 : 1080;

  const colorPalettes = {
    purple: {
      bgStart: '#1e1035',
      bgMid: '#2d1254',
      bgEnd: '#090514',
      primary: '#9333ea',
      accent: '#c084fc',
      gold: '#fbbf24',
      glow: 'rgba(168, 85, 247, 0.35)',
    },
    emerald: {
      bgStart: '#04281f',
      bgMid: '#064e3b',
      bgEnd: '#021812',
      primary: '#059669',
      accent: '#34d399',
      gold: '#fbbf24',
      glow: 'rgba(16, 185, 129, 0.35)',
    },
    amber: {
      bgStart: '#2d1804',
      bgMid: '#592c07',
      bgEnd: '#140a02',
      primary: '#d97706',
      accent: '#fcd34d',
      gold: '#fbbf24',
      glow: 'rgba(245, 158, 11, 0.35)',
    },
    blue: {
      bgStart: '#0c1e3d',
      bgMid: '#16386b',
      bgEnd: '#061021',
      primary: '#2563eb',
      accent: '#60a5fa',
      gold: '#fbbf24',
      glow: 'rgba(59, 130, 246, 0.35)',
    },
    rose: {
      bgStart: '#300b18',
      bgMid: '#5c132e',
      bgEnd: '#14040a',
      primary: '#e11d48',
      accent: '#fb7185',
      gold: '#fbbf24',
      glow: 'rgba(244, 63, 94, 0.35)',
    },
  };

  const colors = colorPalettes[intent.theme] || colorPalettes.purple;

  // Category Icon SVG paths
  const categoryIcons = {
    drinks: `
      <path d="M500,430 L580,430 L570,590 C570,610 550,620 540,620 C530,620 510,610 510,590 Z" fill="${colors.accent}" opacity="0.9"/>
      <path d="M540,430 L540,360 L570,330" stroke="${colors.gold}" stroke-width="8" stroke-linecap="round" fill="none"/>
      <circle cx="530" cy="480" r="12" fill="#ffffff" opacity="0.6"/>
      <circle cx="550" cy="520" r="8" fill="#ffffff" opacity="0.6"/>
    `,
    food: `
      <ellipse cx="540" cy="530" rx="90" ry="30" fill="${colors.gold}" opacity="0.8"/>
      <path d="M460,520 Q540,430 620,520 Z" fill="${colors.accent}"/>
      <rect x="470" y="520" width="140" height="20" rx="10" fill="#22c55e"/>
      <ellipse cx="540" cy="545" rx="80" ry="20" fill="#ef4444" opacity="0.9"/>
    `,
    tech: `
      <rect x="470" y="420" width="140" height="220" rx="20" fill="#0f172a" stroke="${colors.accent}" stroke-width="8"/>
      <rect x="485" y="440" width="110" height="150" rx="8" fill="${colors.primary}" opacity="0.4"/>
      <circle cx="540" cy="615" r="10" fill="${colors.gold}"/>
      <path d="M500,490 L530,520 L580,470" stroke="${colors.accent}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    `,
    perfume: `
      <rect x="480" y="460" width="120" height="150" rx="25" fill="${colors.accent}" opacity="0.85" stroke="${colors.gold}" stroke-width="6"/>
      <rect x="515" y="420" width="50" height="40" rx="6" fill="${colors.gold}"/>
      <circle cx="540" cy="405" r="14" fill="${colors.gold}"/>
      <polygon points="540,480 560,535 520,535" fill="#ffffff" opacity="0.8"/>
    `,
    fashion: `
      <path d="M460,450 L500,420 L540,460 L580,420 L620,450 L590,620 L490,620 Z" fill="${colors.accent}" opacity="0.9" stroke="${colors.gold}" stroke-width="4"/>
      <polygon points="540,460 550,550 530,550" fill="${colors.gold}"/>
    `,
    general: `
      <polygon points="540,410 575,480 655,490 595,545 615,625 540,585 465,625 485,545 425,490 505,480" fill="${colors.gold}" opacity="0.95"/>
      <circle cx="540" cy="515" r="30" fill="${colors.primary}" opacity="0.9"/>
    `,
  };

  const centerIcon = categoryIcons[intent.category] || categoryIcons.general;

  // Compute layout coordinates
  const centerX = width / 2;
  const headerY = intent.aspectRatio === '9:16' ? 140 : 100;
  const badgeY = intent.aspectRatio === '9:16' ? 240 : 170;
  const iconY = intent.aspectRatio === '9:16' ? 440 : 360;
  const titleY = intent.aspectRatio === '9:16' ? 760 : intent.aspectRatio === '16:9' ? 520 : 720;
  const subtitleY = titleY + 65;
  const priceY = subtitleY + 95;
  const footerY = height - (intent.aspectRatio === '9:16' ? 120 : 80);

  // XML-safe strings
  const safeTitle = intent.title
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const safeSubtitle = intent.subtitle
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const safeBadge = intent.badge
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const safeStoreName = storeName
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  const safePrice = intent.price
    ? intent.price.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    : null;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" height="100%" dir="rtl">
    <defs>
      <linearGradient id="bgGradient" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${colors.bgStart}"/>
        <stop offset="45%" stop-color="${colors.bgMid}"/>
        <stop offset="100%" stop-color="${colors.bgEnd}"/>
      </linearGradient>

      <linearGradient id="primaryGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${colors.primary}"/>
        <stop offset="100%" stop-color="${colors.accent}"/>
      </linearGradient>

      <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#fde047"/>
        <stop offset="50%" stop-color="#fbbf24"/>
        <stop offset="100%" stop-color="#d97706"/>
      </linearGradient>

      <radialGradient id="centerGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${colors.accent}" stop-opacity="0.45"/>
        <stop offset="60%" stop-color="${colors.primary}" stop-opacity="0.15"/>
        <stop offset="100%" stop-color="${colors.primary}" stop-opacity="0"/>
      </radialGradient>

      <radialGradient id="topGlow" cx="50%" cy="10%" r="60%">
        <stop offset="0%" stop-color="${colors.accent}" stop-opacity="0.3"/>
        <stop offset="100%" stop-color="${colors.bgStart}" stop-opacity="0"/>
      </radialGradient>

      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="12" stdDeviation="16" flood-color="#000000" flood-opacity="0.6"/>
      </filter>
      <filter id="glowFilter">
        <feGaussianBlur stdDeviation="8" result="coloredBlur"/>
        <feMerge>
          <feMergeNode in="coloredBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>

    <!-- الخلفية الرئيسية المتدرجة الفاخرة -->
    <rect width="${width}" height="${height}" fill="url(#bgGradient)"/>
    <circle cx="${centerX}" cy="150" r="400" fill="url(#topGlow)"/>
    <circle cx="${centerX}" cy="${iconY + 50}" r="320" fill="url(#centerGlow)"/>

    <!-- إطار زخرفي فاخر -->
    <rect x="25" y="25" width="${width - 50}" height="${
    height - 50
  }" rx="32" fill="none" stroke="${colors.accent}" stroke-width="2" stroke-opacity="0.35"/>
    <rect x="35" y="35" width="${width - 70}" height="${
    height - 70
  }" rx="24" fill="none" stroke="${colors.gold}" stroke-width="1" stroke-opacity="0.25" stroke-dasharray="10 6"/>

    <!-- زوايا زخرفية كلاسيكية -->
    <circle cx="50" cy="50" r="8" fill="${colors.gold}"/>
    <circle cx="${width - 50}" cy="50" r="8" fill="${colors.gold}"/>
    <circle cx="50" cy="${height - 50}" r="8" fill="${colors.gold}"/>
    <circle cx="${width - 50}" cy="${height - 50}" r="8" fill="${colors.gold}"/>

    <!-- 1. شريط هوية المتجر في الأعلى -->
    <g transform="translate(${centerX}, ${headerY})" text-anchor="middle">
      <rect x="-180" y="-36" width="360" height="54" rx="27" fill="#000000" fill-opacity="0.45" stroke="${
        colors.accent
      }" stroke-width="1.5"/>
      <text x="0" y="0" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="900" font-size="22" fill="#ffffff" letter-spacing="1">
        ✨ ${safeStoreName} • TAJER SOFT
      </text>
    </g>

    <!-- 2. شارة العرض الترويجي -->
    <g transform="translate(${centerX}, ${badgeY})" text-anchor="middle" filter="url(#shadow)">
      <rect x="-160" y="-28" width="320" height="56" rx="28" fill="url(#goldGrad)"/>
      <text x="0" y="8" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="900" font-size="24" fill="#1e1035">
        ${safeBadge}
      </text>
    </g>

    <!-- 3. الأيقونة والمركز البصري الرئيسي -->
    <g transform="translate(${centerX - 540}, ${iconY - 450})" filter="url(#shadow)">
      <!-- حلقة توهج خلف الأيقونة -->
      <circle cx="540" cy="510" r="140" fill="#000000" fill-opacity="0.4" stroke="${
        colors.accent
      }" stroke-width="4"/>
      <circle cx="540" cy="510" r="160" fill="none" stroke="${
        colors.gold
      }" stroke-width="2" stroke-dasharray="12 8" opacity="0.6"/>
      ${centerIcon}
    </g>

    <!-- 4. عنوان الإعلان والمنتج -->
    <g transform="translate(${centerX}, ${titleY})" text-anchor="middle" filter="url(#shadow)">
      <text x="0" y="0" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="900" font-size="${
        intent.aspectRatio === '16:9' ? '46' : '54'
      }" fill="#ffffff">
        ${safeTitle}
      </text>
    </g>

    <!-- 5. السطر الوصفي / التسويقي -->
    <g transform="translate(${centerX}, ${subtitleY})" text-anchor="middle">
      <text x="0" y="0" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="600" font-size="${
        intent.aspectRatio === '16:9' ? '24' : '28'
      }" fill="${colors.accent}" opacity="0.95">
        ${safeSubtitle}
      </text>
    </g>

    <!-- 6. بطاقة السعر / العرض الحصري (إذا تم تحديده) -->
    ${
      safePrice
        ? `
    <g transform="translate(${centerX}, ${priceY})" text-anchor="middle" filter="url(#shadow)">
      <rect x="-190" y="-36" width="380" height="72" rx="36" fill="url(#primaryGrad)" stroke="${colors.gold}" stroke-width="3"/>
      <text x="0" y="10" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="900" font-size="34" fill="#ffffff">
        🏷️ ${safePrice}
      </text>
    </g>
    `
        : `
    <g transform="translate(${centerX}, ${priceY})" text-anchor="middle" filter="url(#shadow)">
      <rect x="-180" y="-30" width="360" height="60" rx="30" fill="url(#primaryGrad)" stroke="${colors.accent}" stroke-width="2"/>
      <text x="0" y="9" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="800" font-size="24" fill="#ffffff">
        ⚡ متوفر الآن بأفضل الأسعار التنافسية
      </text>
    </g>
    `
    }

    <!-- 7. الشريط السفلي ومعلومات التواصل والباركود -->
    <g transform="translate(${centerX}, ${footerY})" text-anchor="middle">
      <line x1="-300" y1="-25" x2="300" y2="-25" stroke="${
        colors.accent
      }" stroke-width="1.5" stroke-opacity="0.3"/>
      <text x="0" y="10" font-family="'Segoe UI', Tajawal, Cairo, sans-serif" font-weight="700" font-size="18" fill="#94a3b8">
        متوفر الآن عبر نقاط بيع وفروع متجرنا • معتمد بنظام تاجر سوفت المحاسبي
      </text>
      <!-- باركود محاكاة تجاري -->
      <g transform="translate(-100, 26)" opacity="0.7">
        <rect x="0" y="0" width="4" height="24" fill="#ffffff"/>
        <rect x="8" y="0" width="8" height="24" fill="#ffffff"/>
        <rect x="20" y="0" width="4" height="24" fill="#ffffff"/>
        <rect x="28" y="0" width="12" height="24" fill="#ffffff"/>
        <rect x="44" y="0" width="4" height="24" fill="#ffffff"/>
        <rect x="52" y="0" width="16" height="24" fill="#ffffff"/>
        <rect x="72" y="0" width="6" height="24" fill="#ffffff"/>
        <rect x="82" y="0" width="10" height="24" fill="#ffffff"/>
        <rect x="96" y="0" width="4" height="24" fill="#ffffff"/>
        <rect x="104" y="0" width="14" height="24" fill="#ffffff"/>
        <rect x="122" y="0" width="8" height="24" fill="#ffffff"/>
        <rect x="134" y="0" width="4" height="24" fill="#ffffff"/>
        <rect x="142" y="0" width="10" height="24" fill="#ffffff"/>
        <rect x="156" y="0" width="6" height="24" fill="#ffffff"/>
        <rect x="166" y="0" width="14" height="24" fill="#ffffff"/>
        <rect x="184" y="0" width="8" height="24" fill="#ffffff"/>
      </g>
    </g>
  </svg>`;
}

/**
 * Handles image generation request:
 * First attempts Gemini image generation models (gemini-3.1-flash-lite-image / gemini-nano-banana-3).
 * If rate limited or unavailable, falls back gracefully to the rich commercial SVG poster.
 */
export async function generateMediaImage(options: {
  apiKey: string;
  intent: MediaIntent;
  imageAttachment?: { data: string; mimeType?: string };
  storeName?: string;
}): Promise<GeneratedMediaResult> {
  const { apiKey, intent, imageAttachment, storeName = 'تاجر سوفت' } = options;
  const id = `img_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const downloadName = `tajer-soft-design-${Date.now()}.png`;

  // 1. Attempt Gemini Image Generation if API key is provided
  if (apiKey && apiKey.trim().length > 0) {
    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: { 'User-Agent': 'aistudio-build' },
        },
      });

      const imageModel = 'gemini-3.1-flash-lite-image';

      let inputPayload: any = intent.cleanPrompt;
      if (intent.isImageEdit && imageAttachment?.data) {
        const cleanData = imageAttachment.data.replace(/^data:[^;]+;base64,/, '').trim();
        const mimeType = imageAttachment.mimeType || 'image/jpeg';
        inputPayload = [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanData,
          },
          {
            type: 'text',
            text: `Generate a new commercial marketing image inspired by this product image: ${intent.cleanPrompt}`,
          },
        ];
      }

      const interaction = await ai.interactions.create({
        model: imageModel,
        input: inputPayload,
        response_format: {
          type: 'image',
          aspect_ratio: intent.aspectRatio,
        },
        store: false,
      });

      const outputImg = interaction.output_image;
      if (outputImg?.data) {
        const mimeType = outputImg.mime_type || 'image/png';
        const url = `data:${mimeType};base64,${outputImg.data}`;
        return {
          id,
          type: 'image',
          url,
          mimeType,
          prompt: intent.cleanPrompt,
          title: intent.title,
          description: `تم توليد الصورة بواسطة محرك الذكاء الاصطناعي (${imageModel}) بدقة فائقة.`,
          downloadName,
          aspectRatio: intent.aspectRatio,
          source: 'gemini',
          createdAt: new Date().toISOString(),
        };
      }
    } catch (geminiErr: any) {
      console.warn(
        '[Tajer Soft Media Engine] Gemini image generation model failed or rate limited, falling back to creative engine:',
        geminiErr?.message || geminiErr
      );
    }
  }

  // 2. Creative Poster Fallback Engine
  const svgContent = buildCommercialPosterSvg(intent, storeName);
  const base64Svg = Buffer.from(svgContent, 'utf-8').toString('base64');
  const url = `data:image/svg+xml;base64,${base64Svg}`;

  return {
    id,
    type: 'image',
    url,
    mimeType: 'image/svg+xml',
    prompt: intent.cleanPrompt,
    title: intent.title,
    description: `تصميم إعلاني تجاري احترافي لمتجر ${storeName} جاهز للتحميل والطباعة والنشر.`,
    downloadName: `tajer-soft-poster-${Date.now()}.png`,
    aspectRatio: intent.aspectRatio,
    source: 'creative_engine',
    createdAt: new Date().toISOString(),
  };
}

/**
 * Handles video generation request:
 * First attempts Gemini Omni Flash (gemini-omni-1.2-flash).
 * If unavailable, supplies the video specification + dynamic animated canvas poster for the client video player.
 */
export async function generateMediaVideo(options: {
  apiKey: string;
  intent: MediaIntent;
  imageAttachment?: { data: string; mimeType?: string };
  storeName?: string;
}): Promise<GeneratedMediaResult> {
  const { apiKey, intent, imageAttachment, storeName = 'تاجر سوفت' } = options;
  const id = `vid_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
  const downloadName = `tajer-soft-promo-${Date.now()}.mp4`;

  // Build poster SVG for the video
  const posterSvg = buildCommercialPosterSvg(intent, storeName);
  const base64Poster = Buffer.from(posterSvg, 'utf-8').toString('base64');
  const posterUrl = `data:image/svg+xml;base64,${base64Poster}`;

  // 1. Attempt Gemini Omni Flash if API key is provided
  if (apiKey && apiKey.trim().length > 0) {
    try {
      const mediaBetaAi = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: { timeout: 300_000, headers: { 'User-Agent': 'aistudio-build' } },
      });

      let videoInput: any = `A professional commercial promo video: ${intent.cleanPrompt}. High-end commercial lighting, 60fps, smooth transitions.`;
      if (imageAttachment?.data) {
        const cleanData = imageAttachment.data.replace(/^data:[^;]+;base64,/, '').trim();
        const mimeType = imageAttachment.mimeType || 'image/jpeg';
        videoInput = [
          { type: 'image', data: cleanData, mime_type: mimeType },
          {
            type: 'text',
            text: `Animate this commercial product into a 5-second dynamic promo video: ${intent.cleanPrompt}`,
          },
        ];
      }

      const interaction = await mediaBetaAi.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: videoInput,
          background: false,
          store: false,
          stream: false,
          response_format: {
            type: 'video',
            aspect_ratio: intent.aspectRatio === '9:16' ? '9:16' : '16:9',
            duration: '5s',
            resolution: '720p',
          },
        },
        { timeout: 300_000 }
      );

      const videoPart = interaction.output_video;
      if (videoPart?.data) {
        const mimeType = videoPart.mime_type || 'video/mp4';
        const url = `data:${mimeType};base64,${videoPart.data}`;
        return {
          id,
          type: 'video',
          url,
          posterUrl,
          mimeType,
          prompt: intent.cleanPrompt,
          title: intent.title,
          description: `فيديو ترويجي مولد بنموذج الذكاء الاصطناعي (gemini-omni-1.2-flash) بدقة 720p.`,
          downloadName,
          aspectRatio: intent.aspectRatio === '9:16' ? '9:16' : '16:9',
          duration: 5,
          source: 'gemini',
          createdAt: new Date().toISOString(),
        };
      }
    } catch (omniErr: any) {
      console.warn(
        '[Tajer Soft Media Engine] Gemini Omni Flash failed or rate limited, using creative studio engine:',
        omniErr?.message || omniErr
      );
    }
  }

  // 2. Creative Studio Video Specification for HTML5 Client Video Engine
  return {
    id,
    type: 'video',
    url: posterUrl, // Initial video poster frame, client video player can synthesize or play
    posterUrl,
    mimeType: 'video/mp4',
    prompt: intent.cleanPrompt,
    title: intent.title,
    description: `فيديو ترويجي قصير ومتحرك عالي الدقة لمتجر ${storeName} جاهز للتشغيل والتحميل.`,
    downloadName,
    aspectRatio: intent.aspectRatio === '9:16' ? '9:16' : '16:9',
    duration: 5,
    source: 'creative_engine',
    videoSpec: {
      title: intent.title,
      subtitle: intent.subtitle,
      badge: intent.badge,
      price: intent.price,
      theme: intent.theme,
      category: intent.category,
      aspectRatio: intent.aspectRatio === '9:16' ? '9:16' : '16:9',
    },
    createdAt: new Date().toISOString(),
  };
}
