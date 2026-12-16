import type { IncomingMessage, ServerResponse } from 'node:http';
import { getAiStatusPayload } from '../_sharedAi.js';

interface ExtendedResponse extends ServerResponse {
  status: (code: number) => ExtendedResponse;
  json: (data: unknown) => void;
}

export default function handler(req: IncomingMessage, res: ExtendedResponse) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.statusCode = 200;
    return res.end();
  }

  const payload = getAiStatusPayload();
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(200).json(payload);
  } else {
    res.statusCode = 200;
    res.end(JSON.stringify(payload));
  }
}
