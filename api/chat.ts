import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAiStatusPayload, processAiChat, type ChatRequestBody } from './_sharedAi.js';

interface ExtendedRequest extends IncomingMessage {
  query?: Record<string, string | string[]>;
  body?: unknown;
  method?: string;
}

interface ExtendedResponse extends ServerResponse {
  status: (code: number) => ExtendedResponse;
  json: (data: unknown) => void;
  send: (data: unknown) => void;
}

function parseJsonBody(req: ExtendedRequest): Promise<unknown> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      try {
        return Promise.resolve(JSON.parse(req.body));
      } catch {
        return Promise.resolve({});
      }
    }
    return Promise.resolve(req.body);
  }

  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
    req.on('error', () => {
      resolve({});
    });
  });
}

export default async function handler(req: ExtendedRequest, res: ExtendedResponse) {
  // Always guarantee CORS and JSON response headers
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  const sendJson = (statusCode: number, payload: unknown) => {
    if (typeof res.status === 'function' && typeof res.json === 'function') {
      res.status(statusCode).json(payload);
    } else {
      res.statusCode = statusCode;
      res.end(JSON.stringify(payload));
    }
  };

  const method = (req.method || 'GET').toUpperCase();

  if (method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  if (method === 'GET') {
    const statusPayload = getAiStatusPayload();
    return sendJson(200, statusPayload);
  }

  if (method === 'POST') {
    try {
      const rawBody = (await parseJsonBody(req)) as ChatRequestBody;
      const result = await processAiChat(rawBody);
      return sendJson(result.status, result.data);
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : String(err);
      return sendJson(500, {
        ok: false,
        error: `خطأ غير متوقع أثناء معالجة المحادثة: ${errMsg}`,
      });
    }
  }

  return sendJson(405, {
    ok: false,
    error: `الطريقة ${method} غير مدعومة. يرجى استخدام POST أو GET.`,
  });
}
