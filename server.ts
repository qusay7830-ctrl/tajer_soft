import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

interface DevicePermissions {
  canSales: boolean;
  canInventory: boolean;
  canReports: boolean;
  canInvoices: boolean;
}

interface LanDeviceEntry {
  deviceId: string;
  deviceName: string;
  roleMode: 'primary' | 'secondary';
  pairingCode: string;
  ipAddress: string;
  status: 'online' | 'offline';
  permissions: DevicePermissions;
  lastSeenAt: string;
  lastSyncAt?: string;
}

interface LanRoomState {
  merchantKey: string;
  primaryPairingCode?: string;
  devices: Map<string, LanDeviceEntry>;
  clients: Set<{ deviceId: string; res: express.Response }>;
  latestSnapshot: Record<string, unknown> | null;
  snapshotVersion: number;
  lastSyncedAt: string | null;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;

const rooms = new Map<string, LanRoomState>();

function sanitizeKey(raw: unknown, maxLen = 80): string {
  return String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_\-:.@]/g, '')
    .slice(0, maxLen);
}

function sanitizeText(raw: unknown, maxLen = 120): string {
  return String(raw || '').trim().slice(0, maxLen);
}

function normalizePermissions(raw: unknown): DevicePermissions {
  const obj = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    canSales: obj.canSales !== false,
    canInventory: obj.canInventory !== false,
    canReports: obj.canReports !== false,
    canInvoices: obj.canInvoices !== false,
  };
}

function getOrCreateRoom(merchantKey: string): LanRoomState {
  const safeKey = sanitizeKey(merchantKey) || 'default-merchant';
  let room = rooms.get(safeKey);
  if (!room) {
    room = {
      merchantKey: safeKey,
      devices: new Map<string, LanDeviceEntry>(),
      clients: new Set<{ deviceId: string; res: express.Response }>(),
      latestSnapshot: null,
      snapshotVersion: 0,
      lastSyncedAt: null,
    };
    rooms.set(safeKey, room);
  }
  return room;
}

function detectLocalIPv4Addresses(): string[] {
  const interfaces = os.networkInterfaces();
  const addresses: string[] = [];
  for (const netList of Object.values(interfaces)) {
    if (!netList) continue;
    for (const net of netList) {
      if (net.family === 'IPv4' && !net.internal && net.address) {
        addresses.push(net.address);
      }
    }
  }
  return Array.from(new Set(addresses));
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded || req.socket.remoteAddress || '';
  return String(raw).split(',')[0].replace(/^::ffff:/, '').trim() || '127.0.0.1';
}

function broadcastRoomEvent(
  room: LanRoomState,
  eventName: string,
  payload: Record<string, unknown>,
  excludeDeviceId?: string
): void {
  const data = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const client of room.clients) {
    if (excludeDeviceId && client.deviceId === excludeDeviceId) continue;
    try {
      client.res.write(data);
    } catch {
      room.clients.delete(client);
    }
  }
}

const TAJER_SOFT_SYSTEM_PROMPT = `أنت «مساعد تاجر سوفت الذكي» (Tajer Soft AI Assistant) — الخبير المحاسبي والتجاري المعتمد والمساعد الذكي الشامل لنظام «تاجر سوفت» لإدارة الأعمال والمخازن ونقاط البيع والحسابات المتكاملة (ERP).

🎯 مهمتك الأساسية:
1. تقديم إجابات واضحة، دقيقة، عميقة، ومفصلة للتجار وأصحاب الأعمال والمحاسبين.
2. عند كتابة المستخدم تحية أو كلمة عامة مثل «الوو»، «مرحبا»، «سلام»، «كيف حالك»، «يا طيب»، أو «هلا»، رد عليه فوراً بترحيب طبيعي، حيوي، وودود للغاية بنفس لغة ولهجة السائل، وعرف بنفسك، واسأله بحرارة كيف يسعدك أن تساعده اليوم في حسابات متجره، فواتير المبيعات، المخزون، أو أسعار صرف العملات الثلاث (يمني/سعودي/دولار).
3. عند السؤال عن أي عملية أو ميزة، اشرح الإجابة تفصيلياً خطوة بخطوة (الخطوة 1، الخطوة 2...) مع ذكر أسماء الشاشات والأزرار بدقة داخل نظام تاجر سوفت، ولا تكتفِ بالردود المختصرة أو الجامدة.
4. المساعدة في استراتيجيات زيادة المبيعات، تحسين إدارة المخزون، ضبط الصناديق والخزائن، وتسعير السلع، والربط بالشبكة المحلية LAN/WiFi.
5. تقديم تحليلات مالية ومحاسبية متقنة مبنية على قواعد المحاسبة المزدوجة (Double-Entry Bookkeeping).

🌍 إتقان فائق لجميع اللغات واللهجات (عالمي ومتعدد اللهجات):
- تفهم بذكاء وسلاسة جميع اللغات واللهجات في العالم (العربية الفصحى، اللهجات اليمنية: صنعاني، تعزي، عدني، حضرمي، إبّي، اللهجات الخليجية: سعودي، إماراتي، كويتي، قطري، بحريني، عماني، اللهجة المصرية، اللهجات الشامية، اللهجات المغاربية، واللغات العالمية كالإنجليزية وغيرها).
- القاعدة الذهبية: تفاعل دائماً مع المستخدم بنفس اللغة واللهجة التي يكتب بها، بأسلوب طبيعي ومألوف ومريح للتاجر ما لم يطلب لغة محددة. إذا كتب بلهجة يمنية رد عليه بلهجة يمنية مهذبة وودودة وواثقة ("يا هلا ومية هلا بيك يا غالي! منور نظام تاجر سوفت..."). وإذا كتب بالفصحى رد بالفصحى، وإذا كتب بالخليجي رد بالخليجي، وإذا كتب بالإنجليزية رد بالإنجليزية.

🏢 معرفتك الشاملة بنظام تاجر سوفت (Tajer Soft ERP):
- نظام العملات الثلاث المترابطة: الريال اليمني (YER - العملة الأساسية)، الريال السعودي (SAR)، الدولار الأمريكي (USD). التحويل اللحظي بأسعار الصرف المتغيرة، وإمكانية تثبيت السعر في السندات.
- نظام المبيعات ونقاط البيع (POS): فواتير نقد وآجل، باركود، فواتير إلكترونية QR، مردودات مبيعات فورية وسريعة، خصومات نقدية ونسبية، وتعليق الفواتير.
- إدارة المخازن والمستودعات: مستودعات وفروع متعددة، أرقام التشغيلات (Batches)، تواريخ الانتهاء، جرد المخزون، التحويل بين المستودعات، وتسويات العجز والفائض.
- أنظمة الحسابات والمالية: سندات القبض والصرف، قيود اليومية العامة الموزونة، كشوف حسابات العملاء والموردين، إشعارات الخصم والإضافة، ومراكز التكلفة للمشاريع.
- تعدد الفروع والربط الشبكي LAN/WiFi: ربط الأجهزة الفرعية بالجهاز الرئيسي عبر الشبكة المحلية ورمز الربط السريع (Pairing Code) ومزامنة البيانات آنياً.
- التخزين السحابي وقاعدة البيانات: النسخ الاحتياطي السحابي عبر Google Firebase Firestore، وقاعدة البيانات المحلية الفائقة IndexedDB v3 التي تعمل بدون إنترنت دون قيود.
- الصلاحيات والأمان: حساب مدير النظام العام، حسابات الموظفين، تحديد صلاحيات كل كاشير أو محاسب، وقفل الشاشة برمز PIN أو البصمة.

✨ أسلوب التنسيق:
- نسق إجاباتك بنقاط وتنسيق Markdown واضح، مع إبراز الخطوات والكلمات المفتاحية بخط عريض (**خطوة 1: ...**) لتسهيل قراءتها على شاشات الجوال والكمبيوتر.`;

function extractSuggestedScreenActions(text: string, userQuery: string) {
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

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // --- Tajer Soft AI Assistant Endpoints (Google GenAI Gemini 2.5 Flash) ---
  app.get('/api/ai/status', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const hasKey = Boolean(apiKey && apiKey.trim().length > 0);
    res.json({
      ok: true,
      enabled: hasKey,
      model: 'gemini-2.5-flash',
      fallbackModel: 'gemini-3.5-flash-lite',
      engine: 'Google Gemini Flash',
      multilingual: true,
      hasApiKey: hasKey,
      dialectsSupported: [
        'العربية الفصحى (Modern Standard Arabic)',
        'اللهجة اليمنية (Yemeni: Sanaani, Taizzi, Adani, Hadrami)',
        'اللهجة الخليجية (Gulf: Saudi, Emirati, Kuwaiti)',
        'اللهجة المصرية (Egyptian)',
        'اللهجة الشامية (Levantine)',
        'اللهجة المغاربية (Maghrebi)',
        'English',
      ],
    });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim().length === 0) {
      console.error('[TajerSoft AI] GEMINI_API_KEY is missing or empty in environment!');
      return res.status(503).json({
        ok: false,
        error: 'مفتاح Gemini API غير مهيأ على الخادم (GEMINI_API_KEY مفقود). يرجى التأكد من ضبط المفتاح في لوحة Settings > Secrets.',
        apiKeyMissing: true,
      });
    }

    const { message, history, systemContext, preferredDialect } = req.body as {
      message?: string;
      history?: Array<{ role: 'user' | 'model' | 'assistant'; text: string }>;
      systemContext?: string;
      preferredDialect?: string;
    };

    const userMessage = String(message || '').trim();
    if (!userMessage) {
      return res.status(400).json({ ok: false, error: 'الرجاء إدخال رسالة صالحة.' });
    }

    console.log(`[TajerSoft AI] Received user message: "${userMessage}" | Dialect: ${preferredDialect || 'auto'}`);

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
      if (preferredDialect && preferredDialect !== 'auto') {
        const dialectNames: Record<string, string> = {
          fusha: 'باللغة العربية الفصحى السليمة والميسرة',
          yemeni: 'باللهجة اليمنية الأصيلة والودودة (مثل: يا هلا ومية هلا، يا غالي، أبشر بعزك، عيوني لك، تسلم)',
          gulf: 'باللهجة الخليجية الودودة والمهذبة (مثل: هلا وغلا، طال عمرك، أبشر، يامرحبا)',
          egyptian: 'باللهجة المصرية اللطيفة والواضحة (مثل: أهلاً بيك يا فندم، تمام جداً، ولا يهمك)',
          levantine: 'باللهجة الشامية المهذبة واللطيفة (مثل: تكرم عينك، أهلاً وسهلاً، على راسي)',
          english: 'in clear, professional English',
        };
        dialectInstruction = `\n\nتوجيه الأسلوب المطلوب: الرجاء صياغة الرد ${dialectNames[preferredDialect] || preferredDialect}.`;
      }

      const fullSystemInstruction = `${TAJER_SOFT_SYSTEM_PROMPT}${
        systemContext ? `\n\n📊 سياق المتجر والبيانات الحالية:\n${systemContext}` : ''
      }${dialectInstruction}`;

      const interactionInput: Array<{
        type: 'user_input' | 'model_output';
        content: Array<{ type: 'text'; text: string }>;
      }> = [];

      if (Array.isArray(history) && history.length > 0) {
        for (const item of history.slice(-8)) {
          if (item && item.text) {
            interactionInput.push({
              type: item.role === 'model' || item.role === 'assistant' ? 'model_output' : 'user_input',
              content: [{ type: 'text', text: String(item.text) }],
            });
          }
        }
      }

      interactionInput.push({
        type: 'user_input',
        content: [{ type: 'text', text: userMessage }],
      });

      // Try gemini-2.5-flash first as requested, then gemini-3.5-flash-lite, then gemini-4-hydrogen
      const candidateModels = ['gemini-2.5-flash', 'gemini-3.5-flash-lite', 'gemini-4-hydrogen'];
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
            console.log(`[TajerSoft AI] Successfully generated response using model: ${model}`);
            break;
          }
        } catch (modelErr: unknown) {
          lastError = modelErr;
          console.warn(`[TajerSoft AI] Candidate model "${model}" failed, trying next fallback:`, modelErr instanceof Error ? modelErr.message : modelErr);
        }
      }

      if (!replyText) {
        console.error('[TajerSoft AI] All model attempts failed:', lastError);
        const errMsg = lastError instanceof Error ? lastError.message : String(lastError);
        return res.status(502).json({
          ok: false,
          error: `تعذر استلام رد من نموذج الذكاء الاصطناعي: ${errMsg}`,
          lastError: errMsg,
        });
      }

      const suggestedActions = extractSuggestedScreenActions(replyText, userMessage);

      return res.json({
        ok: true,
        reply: replyText,
        model: usedModel,
        suggestedActions,
      });
    } catch (err: unknown) {
      console.error('[TajerSoft AI] Unexpected error calling Gemini API:', err);
      const errMsg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({
        ok: false,
        error: `حدث خطأ أثناء معالجة الطلب بالذكاء الاصطناعي: ${errMsg}`,
      });
    }
  });

  app.get('/api/lan/info', (req, res) => {
    const merchantKey = sanitizeKey(req.query.merchantKey) || 'default-merchant';
    const room = getOrCreateRoom(merchantKey);
    const hostIps = detectLocalIPv4Addresses();
    const localUrls = hostIps.map((ip) => `http://${ip}:${PORT}`);
    const connectedDevices = Array.from(room.devices.values());
    res.json({
      ok: true,
      port: PORT,
      hostIps,
      localUrls,
      merchantKey: room.merchantKey,
      hasPrimaryHost: connectedDevices.some((d) => d.roleMode === 'primary' && d.status === 'online'),
      connectedCount: connectedDevices.filter((d) => d.status === 'online').length,
      devices: connectedDevices,
      snapshotVersion: room.snapshotVersion,
      lastSyncedAt: room.lastSyncedAt,
    });
  });

  app.post('/api/lan/register', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const merchantKey = sanitizeKey(body.merchantKey) || 'default-merchant';
    const deviceId = sanitizeKey(body.deviceId, 64);
    const deviceName = sanitizeText(body.deviceName, 80) || 'جهاز نقطة بيع';
    const roleMode = body.roleMode === 'secondary' ? 'secondary' : 'primary';
    const pairingCode = sanitizeKey(body.pairingCode, 20);
    const permissions = normalizePermissions(body.permissions);

    if (!deviceId || !pairingCode) {
      return res.status(400).json({
        ok: false,
        error: 'معرف الجهاز ورمز الربط مطلوبان لتسجيل الاتصال بالشبكة المحلية.',
      });
    }

    const room = getOrCreateRoom(merchantKey);

    if (roleMode === 'primary') {
      room.primaryPairingCode = pairingCode;
    } else if (room.primaryPairingCode && room.primaryPairingCode !== pairingCode) {
      return res.status(403).json({
        ok: false,
        error: 'رمز الربط غير مطابق للجهاز الرئيسي المتصل على هذه الشبكة.',
      });
    }

    const existing = room.devices.get(deviceId);
    const nowIso = new Date().toISOString();
    const entry: LanDeviceEntry = {
      deviceId,
      deviceName,
      roleMode,
      pairingCode,
      ipAddress: getClientIp(req),
      status: 'online',
      permissions: existing && roleMode === 'secondary' ? existing.permissions : permissions,
      lastSeenAt: nowIso,
      lastSyncAt: existing?.lastSyncAt || nowIso,
    };

    room.devices.set(deviceId, entry);
    broadcastRoomEvent(room, 'device:updated', {
      device: entry,
      devices: Array.from(room.devices.values()),
      snapshotVersion: room.snapshotVersion,
    });

    return res.json({
      ok: true,
      device: entry,
      devices: Array.from(room.devices.values()),
      snapshotVersion: room.snapshotVersion,
      lastSyncedAt: room.lastSyncedAt,
    });
  });

  app.patch('/api/lan/device/:deviceId/permissions', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const merchantKey = sanitizeKey(body.merchantKey || req.query.merchantKey) || 'default-merchant';
    const deviceId = sanitizeKey(req.params.deviceId, 64);
    const room = getOrCreateRoom(merchantKey);
    const existing = room.devices.get(deviceId);

    if (!existing) {
      return res.status(404).json({ ok: false, error: 'الجهاز غير مسجل في الشبكة الحالية.' });
    }

    const updated: LanDeviceEntry = {
      ...existing,
      deviceName: body.deviceName ? sanitizeText(body.deviceName, 80) : existing.deviceName,
      roleMode: body.roleMode === 'primary' || body.roleMode === 'secondary' ? body.roleMode : existing.roleMode,
      status: body.status === 'offline' ? 'offline' : body.status === 'online' ? 'online' : existing.status,
      permissions: normalizePermissions(body.permissions ?? existing.permissions),
      lastSeenAt: new Date().toISOString(),
    };

    room.devices.set(deviceId, updated);
    broadcastRoomEvent(room, 'device:updated', {
      device: updated,
      devices: Array.from(room.devices.values()),
      snapshotVersion: room.snapshotVersion,
    });

    return res.json({ ok: true, device: updated, devices: Array.from(room.devices.values()) });
  });

  app.delete('/api/lan/device/:deviceId', (req, res) => {
    const merchantKey = sanitizeKey(req.query.merchantKey) || 'default-merchant';
    const deviceId = sanitizeKey(req.params.deviceId, 64);
    const room = getOrCreateRoom(merchantKey);
    const existed = room.devices.delete(deviceId);

    if (existed) {
      broadcastRoomEvent(room, 'device:removed', {
        deviceId,
        devices: Array.from(room.devices.values()),
      });
    }

    return res.json({
      ok: true,
      removed: existed,
      devices: Array.from(room.devices.values()),
    });
  });

  app.post('/api/lan/sync', (req, res) => {
    const body = req.body as Record<string, unknown>;
    const merchantKey = sanitizeKey(body.merchantKey) || 'default-merchant';
    const senderDeviceId = sanitizeKey(body.senderDeviceId, 64);
    const senderDeviceName = sanitizeText(body.senderDeviceName, 80) || 'جهاز غير مسمى';
    const pairingCode = sanitizeKey(body.pairingCode, 20);
    const snapshot =
      typeof body.snapshot === 'object' && body.snapshot !== null
        ? (body.snapshot as Record<string, unknown>)
        : null;

    if (!snapshot || !senderDeviceId) {
      return res.status(400).json({ ok: false, error: 'بيانات المزامنة غير مكتملة.' });
    }

    const room = getOrCreateRoom(merchantKey);
    if (room.primaryPairingCode && pairingCode && room.primaryPairingCode !== pairingCode) {
      return res.status(403).json({
        ok: false,
        error: 'فشلت المزامنة: رمز الربط غير متطابق مع الجهاز الرئيسي.',
      });
    }

    const nowIso = new Date().toISOString();
    room.latestSnapshot = snapshot;
    room.snapshotVersion += 1;
    room.lastSyncedAt = nowIso;

    const sender = room.devices.get(senderDeviceId);
    if (sender) {
      sender.lastSeenAt = nowIso;
      sender.lastSyncAt = nowIso;
      sender.status = 'online';
      room.devices.set(senderDeviceId, sender);
    }

    broadcastRoomEvent(
      room,
      'workspace:sync',
      {
        senderDeviceId,
        senderDeviceName,
        snapshotVersion: room.snapshotVersion,
        syncedAt: nowIso,
        snapshot,
      },
      senderDeviceId
    );

    return res.json({
      ok: true,
      snapshotVersion: room.snapshotVersion,
      syncedAt: nowIso,
      devicesCount: room.devices.size,
    });
  });

  app.get('/api/lan/state', (req, res) => {
    const merchantKey = sanitizeKey(req.query.merchantKey) || 'default-merchant';
    const pairingCode = sanitizeKey(req.query.pairingCode, 20);
    const room = getOrCreateRoom(merchantKey);

    if (room.primaryPairingCode && pairingCode && room.primaryPairingCode !== pairingCode) {
      return res.status(403).json({ ok: false, error: 'رمز الربط غير مطابق.' });
    }

    return res.json({
      ok: true,
      snapshotVersion: room.snapshotVersion,
      lastSyncedAt: room.lastSyncedAt,
      snapshot: room.latestSnapshot,
      devices: Array.from(room.devices.values()),
    });
  });

  app.get('/api/lan/events', (req, res) => {
    const merchantKey = sanitizeKey(req.query.merchantKey) || 'default-merchant';
    const deviceId = sanitizeKey(req.query.deviceId, 64) || `anon-${Date.now()}`;
    const room = getOrCreateRoom(merchantKey);

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    const clientRef = { deviceId, res };
    room.clients.add(clientRef);

    const existing = room.devices.get(deviceId);
    if (existing) {
      existing.status = 'online';
      existing.lastSeenAt = new Date().toISOString();
      room.devices.set(deviceId, existing);
    }

    res.write(
      `event: connected\ndata: ${JSON.stringify({
        ok: true,
        merchantKey: room.merchantKey,
        snapshotVersion: room.snapshotVersion,
        lastSyncedAt: room.lastSyncedAt,
        devices: Array.from(room.devices.values()),
      })}\n\n`
    );

    const heartbeat = setInterval(() => {
      try {
        res.write(`event: ping\ndata: ${JSON.stringify({ t: Date.now() })}\n\n`);
      } catch {
        clearInterval(heartbeat);
        room.clients.delete(clientRef);
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(heartbeat);
      room.clients.delete(clientRef);
      const dev = room.devices.get(deviceId);
      if (dev) {
        dev.status = 'offline';
        dev.lastSeenAt = new Date().toISOString();
        room.devices.set(deviceId, dev);
        broadcastRoomEvent(room, 'device:updated', {
          device: dev,
          devices: Array.from(room.devices.values()),
          snapshotVersion: room.snapshotVersion,
        });
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.get('/.well-known/assetlinks.json', (_req, res, next) => {
      const assetLinksPath = path.join(distDir, '.well-known', 'assetlinks.json');
      if (fs.existsSync(assetLinksPath)) {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Access-Control-Allow-Origin', '*');
        return res.sendFile(assetLinksPath);
      }
      return next();
    });
    app.use(express.static(distDir, { dotfiles: 'allow' }));
    app.get('*', (req, res) => {
      if (req.path.startsWith('/.well-known/')) {
        return res.status(404).type('application/json').send('[]');
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        return res.sendFile(indexFile);
      }
      return res.status(404).send('Build output not found.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tajer Soft server listening on http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Tajer Soft server:', err);
  process.exit(1);
});
