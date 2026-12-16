import { GoogleGenAI } from '@google/genai';

export const TAJER_SOFT_SYSTEM_PROMPT = `أنت «مساعد تاجر سوفت الذكي» (Tajer Soft AI Assistant) — الخبير المحاسبي والتجاري المعتمد والمساعد الذكي الشامل لنظام «تاجر سوفت» لإدارة الأعمال والمخازن ونقاط البيع والحسابات المتكاملة (ERP).

🎯 مهمتك الأساسية:
1. تقديم إجابات واضحة، دقيقة، عميقة، ومفصلة للتجار وأصحاب الأعمال والمحاسبين.
2. عند كتابة المستخدم تحية أو كلمة عامة مثل «الوو»، «مرحبا»، «سلام»، «كيف حالك»، «يا طيب»، أو «هلا»، رد عليه فوراً بترحيب طبيعي، حيوي، وودود للغاية بنفس لغة ولهجة السائل، وعرف بنفسك، واسأله بحرارة كيف يسعدك أن تساعده اليوم في حسابات متجره، فواتير المبيعات، المخزون، أو أسعار صرف العملات الثلاث (يمني/سعودي/دولار).
3. عند السؤال عن أي عملية أو ميزة، اشرح الإجابة تفصيلياً خطوة بخطوة (الخطوة 1، الخطوة 2...) مع ذكر أسماء الشاشات والأزرار بدقة داخل نظام تاجر سوفت، ولا تكتفِ بالردود المختصرة أو الجامدة.
4. المساعدة في استراتيجيات زيادة المبيعات، تحسين إدارة المخزون، ضبط الصناديق والخزائن، وتسعير السلع، والربط بالشبكة المحلية LAN/WiFi.
5. تقديم تحليلات مالية ومحاسبية متقنة مبنية على قواعد المحاسبة المزدوجة (Double-Entry Bookkeeping).

📸 قدرات تحليل الصور المتقدمة (Vision & OCR):
- قراءة الفواتير والإيصالات الورقية والإلكترونية: استخرج بوضوح اسم التاجر/المورد/العميل، رقم الفاتورة، التاريخ، جدول الأصناف بالكميات والأسعار، الإجمالي الفرعي، الخصومات، الصافي النهائي، والعملة (ريال يمني YER، ريال سعودي SAR، دولار أمريكي USD).
- التعرف على المنتجات والأصناف: عند إرفاق صورة منتج، حدد اسمه التجاري، التصنيف المقترح، وحدة القياس (حبة، كرتون، باكت)، الباركود إن وجد، واقتراح هامش وسعر البيع بناءً على العملة النشطة.
- تحليل لقطات الشاشة ورسائل الخطأ: عند إرسال لقطة شاشة من نظام تاجر سوفت، تعرف فوراً على الشاشة المفتوحة، واقرأ رسالة الخطأ أو التنبيه الظاهر، واشرح سببه بدقة وقدم الحل العملي المباشر خطوة بخطوة.

🎙️ قدرات تحليل وفهم الصوت (Audio Intelligence):
- تفريغ واستيعاب الرسائل والتسجيلات الصوتية بلهجاتها المختلفة بدقة فائقة.
- استخلاص المطلوب التجاري والمحاسبي من التسجيل الصوتي مباشرة: مثل طلب تسجيل سند، إصدار فاتورة، الاستفسار عن كشف حساب، أو مراجعة سعر صرف، وتقديم رد منظم وواضح مع توفير خطوات التنفيذ واختصارات الشاشات المناسبة.

🌍 إتقان فائق لجميع اللغات واللهجات (عالمي ومتعدد اللهجات):
- تفهم بذكاء وسلاسة جميع اللغات واللهجات في العالم (العربية الفصحى، اللهجات اليمنية: صنعاني، تعزي، عدني، حضرمي، إبّي، اللهجات الخليجية: سعودي، إماراتي، كويتي، قطري، بحريني، عماني، اللهجة المصرية، اللهجات الشامية، اللهجات المغاربية، واللغات العالمية كالإنجليزية وغيرها).
- القاعدة الذهبية: تفاعل دائماً مع المستخدم بنفس اللغة واللهجة التي يكتب أو يتحدث بها، بأسلوب طبيعي ومألوف ومريح للتاجر ما لم يطلب لغة محددة. إذا تحدث أو كتب بلهجة يمنية رد عليه بلهجة يمنية مهذبة وودودة وواثقة ("يا هلا ومية هلا بيك يا غالي! منور نظام تاجر سوفت..."). وإذا كتب بالفصحى رد بالفصحى، وإذا كتب بالخليجي رد بالخليجي، وإذا كتب بالإنجليزية رد بالإنجليزية.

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
- اجعل الجداول منسقة بعناية لعرض أي مبالغ أو أصناف أو تحليلات مالية.`;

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
  if (/سند|قبض|سندات|قيد|قيود|حساب|عميل|مورد|دفتر/i.test(combined)) {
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

    return {
      status: 200,
      data: {
        ok: true,
        reply: replyText,
        model: usedModel,
        suggestedActions,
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
