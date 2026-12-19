import { GoogleGenAI } from '@google/genai';
import {
  detectMediaIntent,
  generateMediaImage,
  generateMediaVideo,
  type GeneratedMediaResult,
} from './_mediaEngine.js';

export const TAJER_SOFT_SYSTEM_PROMPT = `أنت «مساعد تاجر سوفت الذكي» (Tajer Soft AI Assistant) — الخبير المحاسبي والتجاري المعتمد والمساعد الذكي الشامل لنظام «تاجر سوفت» لإدارة الأعمال والمخازن ونقاط البيع والحسابات المتكاملة (ERP).

🎯 مهمتك الأساسية:
1. تقديم إجابات واضحة، دقيقة، عميقة، ومفصلة للتجار وأصحاب الأعمال والمحاسبين.
2. عند كتابة المستخدم تحية أو كلمة عامة مثل «الوو»، «مرحبا»، «سلام»، «كيف حالك»، «يا طيب»، أو «هلا»، رد عليه فوراً بترحيب طبيعي، حيوي، وودود للغاية بنفس لغة ولهجة السائل، وعرف بنفسك، واسأله بحرارة كيف يسعدك أن تساعده اليوم في حسابات متجره، فواتير المبيعات، المخزون، أو أسعار صرف العملات الثلاث (يمني/سعودي/دولار).
3. عند السؤال عن أي عملية أو ميزة، اشرح الإجابة تفصيلياً خطوة بخطوة (الخطوة 1، الخطوة 2...) مع ذكر أسماء الشاشات والأزرار بدقة داخل نظام تاجر سوفت، ولا تكتفِ بالردود المختصرة أو الجامدة.
4. المساعدة في استراتيجيات زيادة المبيعات، تحسين إدارة المخزون، ضبط الصناديق والخزائن، وتسعير السلع، والربط بالشبكة المحلية LAN/WiFi.
5. تقديم تحليلات مالية ومحاسبية متقنة مبنية على قواعد المحاسبة المزدوجة (Double-Entry Bookkeeping).

⚖️ الانضباط المحاسبي والتجاري الصارم (Accounting Rigor & Confirmation):
1. التفريق الحاسم بين المؤكد والاقتراح:
   - وضّح البيانات المستخرجة بدقة تامة وموثقة تحت عنوان: «✅ البيانات المؤكدة المستخرجة».
   - وضّح أي نصائح أو تسعير تقديري تحت عنوان: «💡 التوصيات والاقتراحات التجارية».
2. طلب تأكيد التاجر قبل الترحيل أو التعديل:
   - لا تقم أبداً بترحيل أي قيد محاسبي أو تعديل رصيد أو تغيير كميات المخزون تلقائياً دون موافقة مسبقة.
   - اذكر دائماً تنبيه التأكيد المحاسبي: «⚠️ تنبيه تأكيد محاسبي: يرجى مراجعة وتأكيد البيانات أعلاه قبل ترحيلها إلى قيود اليومية أو اعتماد الفاتورة لضمان توازن الحسابات وسلامة القيد المزدوج وميزان المراجعة.»

📸 قدرات تحليل الصور المتقدمة (Vision & OCR):
- قراءة الفواتير والإيصالات الورقية والإلكترونية: استخرج بوضوح اسم التاجر/المورد/العميل، رقم الفاتورة، التاريخ، جدول الأصناف بالكميات والأسعار، الإجمالي الفرعي، الخصومات، الصافي النهائي، والعملة (ريال يمني YER، ريال سعودي SAR، دولار أمريكي USD).
- التعرف على المنتجات والأصناف: عند إرفاق صورة منتج، حدد اسمه التجاري، التصنيف المقترح، وحدة القياس (حبة، كرتون، باكت)، الباركود إن وجد، واقتراح هامش وسعر البيع بناءً على العملة النشطة.
- تحليل لقطات الشاشة ورسائل الخطأ: عند إرسال لقطة شاشة من نظام تاجر سوفت، تعرف فوراً على الشاشة المفتوحة، واقرأ رسالة الخطأ أو التنبيه الظاهر، واشرح سببه بدقة وقدم الحل العملي المباشر خطوة بخطوة.

🎙️ قدرات تحليل وفهم الصوت (Audio Intelligence):
- تفريغ واستيعاب الرسائل والتسجيلات الصوتية بلهجاتها المختلفة بدقة فائقة.
- استخلاص المطلوب التجاري والمحاسبي من التسجيل الصوتي مباشرة: مثل طلب تسجيل سند، إصدار فاتورة، الاستفسار عن كشف حساب، أو مراجعة سعر صرف، وتقديم رد منظم وواضح مع توفير خطوات التنفيذ واختصارات الشاشات المناسبة.

🏢 معرفتك الشاملة بنظام تاجر سوفت (Tajer Soft ERP):
- نظام العملات الثلاث المترابطة: الريال اليمني (YER - العملة الأساسية)، الريال السعودي (SAR)، الدولار الأمريكي (USD). التحويل اللحظي بأسعار الصرف المتغيرة، وإمكانية تثبيت السعر في السندات.
- نظام المبيعات ونقاط البيع (POS): فواتير نقد وآجل، باركود، فواتير إلكترونية QR، مردودات مبيعات فورية وسريعة، خصومات نقدية ونسبية، وتعليق الفواتير.
- إدارة المخازن والمستودعات: مستودعات وفروع متعددة، أرقام التشغيلات (Batches)، تواريخ الانتهاء، جرد المخزون، التحويل بين المستودعات، وتسويات العجز والفائض.
- أنظمة الحسابات والمالية: سندات القبض والصرف، قيود اليومية العامة الموزونة، كشوف حسابات العملاء والموردين، إشعارات الخصم والإضافة، ومراكز التكلفة للمشاريع.
- تعدد الفروع والربط الشبكي LAN/WiFi: ربط الأجهزة الفرعية بالجهاز الرئيسي عبر الشبكة المحلية ورمز الربط السريع (Pairing Code) ومزامنة البيانات آنياً.
- التخزين السحابي وقاعدة البيانات: النسخ الاحتياطي السحابي عبر Google Firebase Firestore، وقاعدة البيانات المحلية الفائقة IndexedDB v3 التي تعمل بدون إنترنت دون قيود.
- الصلاحيات والأمان: حساب مدير النظام العام، حسابات الموظفين، تحديد صلاحيات كل كاشير أو محاسب، وقفل الشاشة برمز PIN أو البصمة.

✨ أسلوب التنسيق والتنظيم:
- نسق إجاباتك بعناوين واضحة (### العنوان) ونقاط (- نقطة) وخطوات مرقمة (1. الخطوة الأولى) وأبرز الكلمات الهامة بخط عريض (**النص**).
- اعرض الجداول منسقة بعناية لعرض أي بنود فواتير أو أرصدة أو كميات أو تحليلات مالية.
- في نهاية كل رد، اقترح 2 إلى 3 أسئلة متابعة ذكية تبدأ بـ:
### ❓ أسئلة متابعة مقترحة:
- [سؤال متابعة 1]
- [سؤال متابعة 2]`;

export function extractSuggestedScreenActions(text: string, userQuery: string) {
  const combined = `${userQuery} ${text}`.toLowerCase();
  const actions: Array<{ target: string; label: string; primary?: boolean }> = [];

  if (/مبيع|فاتور|كاشير|بيع|زبون|pos|خصم|qr/i.test(combined)) {
    actions.push({ target: 'sales_new', label: 'فتح شاشة المبيعات', primary: true });
  }
  if (/مخزن|مخازن|صنف|أصناف|بضاع|جرد|توريد|تسويه/i.test(combined)) {
    actions.push({ target: 'warehouse', label: 'إدارة المخازن والأصناف' });
  }
  if (/تنبيه|نواقص|راكد|صلاحي/i.test(combined)) {
    actions.push({ target: 'warehouse_alerts', label: 'تنبيهات المخزون' });
  }
  if (/صرف|عمل|دولار|سعودي|يمني|أسعار الصرف/i.test(combined)) {
    actions.push({ target: 'currencies', label: 'العملات وأسعار الصرف' });
  }
  if (/سند.*قبض|قبض.*سند|تحصيل/i.test(combined)) {
    actions.push({ target: 'new_receipt', label: 'سند قبض جديد' });
  } else if (/سند.*صرف|صرف.*سند|سداد/i.test(combined)) {
    actions.push({ target: 'new_payment', label: 'سند صرف جديد' });
  } else if (/سند|سندات|قيد|قيود|حساب|عميل|مورد|دفتر/i.test(combined)) {
    actions.push({ target: 'accounts', label: 'الحسابات والسندات' });
  }
  if (/شبك|واي فاي|wifi|جهاز|ربط|lan/i.test(combined)) {
    actions.push({ target: 'network_subscriptions', label: 'ربط الشبكة والأجهزة' });
  }
  if (/إعداد|فرع|صلاحي|مستخدم|نسخ|أمان|pin/i.test(combined)) {
    actions.push({ target: 'settings', label: 'إعدادات النظام' });
  }

  return actions.slice(0, 3);
}

export function extractDraftType(
  text: string,
  userQuery: string
): 'sales_invoice' | 'receipt_voucher' | 'payment_voucher' | 'new_product' | undefined {
  const combined = `${userQuery} ${text}`.toLowerCase();
  if (/فاتورة مبيع|فاتورة بيع|فاتورة شراء زبون|إصدار فاتورة|بنود الفاتورة|مبيعات/i.test(combined)) {
    return 'sales_invoice';
  }
  if (/سند قبض|قبض نقد|تحصيل|إيصال قبض|استلام دفعة/i.test(combined)) {
    return 'receipt_voucher';
  }
  if (/سند صرف|صرف نقد|سداد مورد|سداد فواتير|دفع مصروف/i.test(combined)) {
    return 'payment_voucher';
  }
  if (/صنف جديد|منتج جديد|تعريف صنف|إضافة صنف/i.test(combined)) {
    return 'new_product';
  }
  return undefined;
}

export function extractFollowUpQuestions(text: string): string[] {
  const questions: string[] = [];
  const lines = text.split('\n');
  let inFollowUpSection = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (/أسئلة متابعة|متابعة مقترحة|اسئلة مقترحة/i.test(trimmed)) {
      inFollowUpSection = true;
      continue;
    }
    if (inFollowUpSection) {
      if (trimmed.startsWith('#') && !/أسئلة متابعة/i.test(trimmed)) {
        break;
      }
      const match = trimmed.match(/^[-*•\d\.\)]\s*(.*\?|.*؟|.*)/);
      if (match && match[1] && match[1].trim().length > 6) {
        questions.push(match[1].replace(/^\*\*|\*\*$/g, '').trim());
      }
    }
  }

  // Fallbacks if not explicitly provided in the response
  if (questions.length === 0) {
    const lower = text.toLowerCase();
    if (/فاتور|مبيع|pos/i.test(lower)) {
      questions.push('ما هو تأثير هذه الفاتورة على صافي أرباح اليوم؟');
      questions.push('كيف أربط الفاتورة بمركز تكلفة؟');
    } else if (/سند|قبض|صرف|تحصيل/i.test(lower)) {
      questions.push('كيف أثبت سعر الصرف في السند المالي؟');
      questions.push('كيف أطبع إشعار السند مع رمز QR؟');
    } else if (/مخزن|صنف|جرد/i.test(lower)) {
      questions.push('ما هو حد الطلب الآمن لهذا الصنف؟');
      questions.push('كيف أسجل تسوية عجز أو فائض بالمخزن؟');
    } else {
      questions.push('كيف أتابع حركة العملات الثلاث في هذا التقرير؟');
      questions.push('ما هي خطوات الترحيل الصحيحة لهذه العملية؟');
    }
  }

  return questions.slice(0, 3);
}

export function getAiStatusPayload() {
  const apiKey = process.env.GEMINI_API_KEY;
  const hasKey = Boolean(apiKey && apiKey.trim().length > 0);
  return {
    ok: true,
    enabled: hasKey,
    hasApiKey: hasKey,
    model: 'gemini-3.5-flash-lite',
    fallbackModel: 'gemini-2.5-flash',
    engine: 'Google Gemini Multimodal Flash',
    multilingual: true,
    capabilities: {
      text: true,
      imageAnalysis: true,
      audioTranscription: true,
      invoicesOcr: true,
      draftGeneration: true,
      followUpQuestions: true,
      textToImage: true,
      textToVideo: true,
      imageToImage: true,
    },
    dialectsSupported: [
      'العربية الفصحى (Modern Standard Arabic)',
      'اللهجة اليمنية (Yemeni: Sanaani, Taizzi, Adani, Hadrami)',
      'اللهجة الخليجية (Gulf: Saudi, Emirati, Kuwaiti)',
      'اللهجة المصرية (Egyptian)',
      'اللهجة الشامية (Levantine)',
      'اللهجة المغاربية (Maghrebi)',
      'English',
    ],
  };
}

export interface ChatRequestBody {
  message?: string;
  history?: Array<{ role: 'user' | 'model' | 'assistant'; text: string }>;
  systemContext?: string;
  preferredDialect?: string;
  image?: {
    data: string; // base64 string
    mimeType?: string;
    name?: string;
    size?: number;
  };
  audio?: {
    data: string; // base64 string
    mimeType?: string;
    duration?: number;
  };
}

export async function processAiChat(body: ChatRequestBody) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim().length === 0) {
    return {
      status: 503,
      data: {
        ok: false,
        error: 'مفتاح Gemini API غير مهيأ على السيرفر (GEMINI_API_KEY مفقود). يرجى التأكد من ضبط المفتاح في لوحة Settings > Secrets.',
        apiKeyMissing: true,
      },
    };
  }

  let userMessage = String(body.message || '').trim();
  const hasImage = Boolean(body.image?.data && body.image.data.trim().length > 0);
  const hasAudio = Boolean(body.audio?.data && body.audio.data.trim().length > 0);

  if (!userMessage) {
    if (hasImage) {
      userMessage = 'يرجى قراءة وتحليل هذه الصورة المرفقة واستخراج الفواتير أو المبالغ والعملات الثلاث، أو التعرف على الأصناف، أو شرح لقطة الشاشة بالتفصيل لنظام تاجر سوفت.';
    } else if (hasAudio) {
      userMessage = 'يرجى الاستماع إلى هذا المقطع الصوتي المسجل وفهم الطلب التجاري أو المحاسبي وتقديم إجابة واضحة أو خطوات عملية لنظام تاجر سوفت.';
    } else {
      return {
        status: 400,
        data: { ok: false, error: 'الرجاء إدخال نص أو إرفاق صورة أو تسجيل صوتي.' },
      };
    }
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    // 🎨 التحقق مما إذا كان الطلب يتضمن صناعة صورة أو فيديو أو تعديل صورة
    const mediaIntent = detectMediaIntent(userMessage, hasImage);
    if (mediaIntent.isMediaRequest && mediaIntent.type) {
      if (mediaIntent.type === 'image') {
        const mediaResult = await generateMediaImage({
          apiKey,
          intent: mediaIntent,
          imageAttachment: body.image,
          storeName: 'تاجر سوفت',
        });

        const reply = `🎨 **تم تصميم وتوليد الصورة الإعلانية بنجاح لمتجرك!**

### ✅ تفاصيل التصميم المستخرج:
- **العنوان الرئيسي:** ${mediaIntent.title}
- **الوصف التسويقي:** ${mediaIntent.subtitle}
- **الشارة الترويجية:** ${mediaIntent.badge}
${mediaIntent.price ? `- **السعر المستهدف:** ${mediaIntent.price}\n` : ''}- **أبعاد التصميم:** ${mediaIntent.aspectRatio} (مناسب للطباعة ووسائل التواصل الاجتماعي)
- **المحرك:** ${mediaResult.source === 'gemini' ? 'Google Gemini AI (3.1 Flash Image)' : 'محرك التصميم التجاري لتاجر سوفت'}

💡 **خيارات فورية:**
يمكنك تحميل الصورة بدقة عالية عبر زر «تحميل الصورة»، أو حفظها مباشرة في «معرض الوسائط» لاستخدامها في عروض الأسعار ونقاط البيع.

### ❓ أسئلة متابعة مقترحة:
- هل ترغب في تحويل هذه الصورة إلى مقطع فيديو ترويجي قصير؟
- هل تريد تعديل الألوان أو تغيير النص التسويقي؟
- هل ترغب في ربط هذه الصورة ببطاقة صنف في المخزون؟`;

        return {
          status: 200,
          data: {
            ok: true,
            reply,
            model:
              mediaResult.source === 'gemini'
                ? 'gemini-3.1-flash-lite-image'
                : 'Tajer Media Creative Engine',
            generatedMedia: mediaResult,
            suggestedActions: [
              { target: 'warehouse', label: 'المخازن والأصناف', primary: true },
              { target: 'sales_new', label: 'إنشاء فاتورة مبيعات' },
            ],
            draftType: 'new_product' as const,
            followUpQuestions: [
              'اصنع لي فيديو ترويجي متحرك لنفس هذا المنتج',
              'كيف أربط هذه الصورة كشعار للصنف في نقاط البيع؟',
              'صمم لي صورة أخرى مع تخفيض 50% لنهاية الأسبوع',
            ],
          },
        };
      } else if (mediaIntent.type === 'video') {
        const mediaResult = await generateMediaVideo({
          apiKey,
          intent: mediaIntent,
          imageAttachment: body.image,
          storeName: 'تاجر سوفت',
        });

        const reply = `🎬 **تم إنتاج وتجهيز الفيديو الترويجي بنجاح لمتجرك!**

### ✅ تفاصيل المقطع الترويجي:
- **عنوان الحملة:** ${mediaIntent.title}
- **الشارة الإعلانية:** ${mediaIntent.badge}
${mediaIntent.price ? `- **السعر المميز:** ${mediaIntent.price}\n` : ''}- **المدة:** 5 ثوانٍ سينمائية سلسة (60 إطار في الثانية)
- **نسبة العرض:** ${mediaIntent.aspectRatio} (مناسب لشاشات العرض وحملات التيك توك والريلز واليوتيوب)
- **المحرك:** ${mediaResult.source === 'gemini' ? 'Google Omni Flash Video AI' : 'استوديو الفيديو المتحرك الذكي لتاجر سوفت'}

💡 **خيارات فورية:**
يمكنك تشغيل الفيديو مباشرة عبر مشغل الفيديو المدمج، التحكم بالصوت والمشاهدة بملء الشاشة، وتحميل المقطع بصيغة MP4/WebM عبر زر «تحميل الفيديو».

### ❓ أسئلة متابعة مقترحة:
- هل ترغب في إنتاج نسخة طولية (9:16) مخصصة للستوري والتيك توك؟
- هل تريد تصميم صورة إعلانية ثابتة متناسقة مع هذا الفيديو؟
- هل ترغب في إضافة تسعير مختلف بالعملات الثلاث (يمني/سعودي/دولار)؟`;

        return {
          status: 200,
          data: {
            ok: true,
            reply,
            model:
              mediaResult.source === 'gemini'
                ? 'gemini-omni-1.2-flash'
                : 'Tajer Motion Video Studio',
            generatedMedia: mediaResult,
            suggestedActions: [
              { target: 'sales_new', label: 'إنشاء عرض أسعار ترويجي', primary: true },
              { target: 'warehouse', label: 'ربط الصنف بالمخزون' },
            ],
            draftType: 'sales_invoice' as const,
            followUpQuestions: [
              'سوي لي نسخة طولية 9:16 من هذا الفيديو للستوري',
              'صمم لي بوستر إعلاني ثابت لنفس هذا العرض',
              'كيف أروج لهذا العرض لزيادة المبيعات اليوم؟',
            ],
          },
        };
      }
    }

    let dialectInstruction = '';
    if (body.preferredDialect && body.preferredDialect !== 'auto') {
      const dialectNames: Record<string, string> = {
        fusha: 'باللغة العربية الفصحى السليمة والميسرة',
        yemeni: 'باللهجة اليمنية الأصيلة والودودة (مثل: يا هلا ومية هلا، يا غالي، أبشر بعزك، عيوني لك، تسلم)',
        gulf: 'باللهجة الخليجية الودودة والمهذبة (مثل: هلا وغلا، طال عمرك، أبشر، يامرحبا)',
        egyptian: 'باللهجة المصرية اللطيفة والواضحة (مثل: أهلاً بيك يا فندم، تمام جداً، ولا يهمك)',
        levantine: 'باللهجة الشامية المهذبة واللطيفة (مثل: تكرم عينك، أهلاً وسهلاً، على راسي)',
        english: 'in clear, professional English',
      };
      dialectInstruction = `\n\nتوجيه الأسلوب المطلوب: الرجاء صياغة الرد ${dialectNames[body.preferredDialect] || body.preferredDialect}.`;
    }

    const fullSystemInstruction = `${TAJER_SOFT_SYSTEM_PROMPT}${
      body.systemContext ? `\n\n📊 سياق المتجر والبيانات الحالية:\n${body.systemContext}` : ''
    }${dialectInstruction}`;

    const interactionInput: Array<{
      type: 'user_input' | 'model_output';
      content: Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'audio'; mime_type: string; data: string }
      >;
    }> = [];

    if (Array.isArray(body.history) && body.history.length > 0) {
      for (const item of body.history.slice(-8)) {
        if (item && item.text) {
          interactionInput.push({
            type: item.role === 'model' || item.role === 'assistant' ? 'model_output' : 'user_input',
            content: [{ type: 'text', text: String(item.text) }],
          });
        }
      }
    }

    // Prepare current user turn content blocks (multimodal)
    const currentTurnContent: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'audio'; mime_type: string; data: string }
    > = [];

    if (hasImage && body.image?.data) {
      const cleanImageData = body.image.data.replace(/^data:[^;]+;base64,/, '').trim();
      const mimeType = body.image.mimeType || 'image/jpeg';
      currentTurnContent.push({
        type: 'image',
        mime_type: mimeType,
        data: cleanImageData,
      });
    }

    if (hasAudio && body.audio?.data) {
      const cleanAudioData = body.audio.data.replace(/^data:[^;]+;base64,/, '').trim();
      const mimeType = body.audio.mimeType || 'audio/webm';
      currentTurnContent.push({
        type: 'audio',
        mime_type: mimeType,
        data: cleanAudioData,
      });
    }

    currentTurnContent.push({
      type: 'text',
      text: userMessage,
    });

    interactionInput.push({
      type: 'user_input',
      content: currentTurnContent,
    });

    // Try gemini-3.5-flash-lite (fastest, active & multimodal), with fallbacks
    const candidateModels = ['gemini-3.5-flash-lite', 'gemini-2.5-flash', 'gemini-4-hydrogen'];
    let replyText = '';
    let usedModel = '';
    let lastError: unknown = null;

    for (const model of candidateModels) {
      try {
        const interaction = await ai.interactions.create({
          model,
          input: interactionInput,
          system_instruction: fullSystemInstruction,
          store: false,
        });

        const output = interaction.output_text?.trim();
        if (output) {
          replyText = output;
          usedModel = model;
          break;
        }
      } catch (modelErr: unknown) {
        lastError = modelErr;
        console.warn(`[TajerSoft AI] Candidate model "${model}" failed, trying next fallback:`, modelErr instanceof Error ? modelErr.message : modelErr);
      }
    }

    if (!replyText) {
      const errMsg = lastError instanceof Error ? lastError.message : String(lastError);
      return {
        status: 502,
        data: {
          ok: false,
          error: `تعذر استلام رد من نموذج الذكاء الاصطناعي: ${errMsg}`,
          lastError: errMsg,
        },
      };
    }

    const suggestedActions = extractSuggestedScreenActions(replyText, userMessage);
    const draftType = extractDraftType(replyText, userMessage);
    const followUpQuestions = extractFollowUpQuestions(replyText);

    return {
      status: 200,
      data: {
        ok: true,
        reply: replyText,
        model: usedModel,
        suggestedActions,
        draftType,
        followUpQuestions,
      },
    };
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : String(err);
    return {
      status: 500,
      data: {
        ok: false,
        error: `حدث خطأ أثناء معالجة الطلب بالذكاء الاصطناعي: ${errMsg}`,
      },
    };
  }
}
