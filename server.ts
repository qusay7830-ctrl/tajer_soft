import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getAiStatusPayload, processAiChat } from './api/_sharedAi.js';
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

async function bootstrap() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // --- Tajer Soft AI Assistant Endpoints (/api/chat, /api/ai/chat, /api/ai/status) ---
  const aiStatusHandler = (_req: express.Request, res: express.Response) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.json(getAiStatusPayload());
  };

  const aiChatHandler = async (req: express.Request, res: express.Response) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    try {
      const result = await processAiChat(req.body);
      return res.status(result.status).json(result.data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return res.status(500).json({
        ok: false,
        error: `حدث خطأ أثناء معالجة الطلب بالذكاء الاصطناعي: ${errMsg}`,
      });
    }
  };

  app.get('/api/ai/status', aiStatusHandler);
  app.get('/api/chat', aiStatusHandler);
  app.post('/api/ai/chat', aiChatHandler);
  app.post('/api/chat', aiChatHandler);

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
