/**
 * Local Cryptographic Authentication Utilities for Tajer Soft
 * Provides secure client-side password hashing (SHA-256 with deterministic salt)
 * so passwords are never stored in plain text.
 */

const AUTH_SALT = '_tajer_soft_secure_salt_2026_';

/**
 * Fast synchronous hash using 128-bit mixing with salt.
 * Used for deterministic synchronous operations and fallback.
 */
export function hashPasswordSync(password: string): string {
  const salted = (password || '').trim() + AUTH_SALT;
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57, h3 = 0x79b9a513, h4 = 0x3f12c8e9;
  for (let i = 0; i < salted.length; i++) {
    const ch = salted.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
    h3 = Math.imul(h3 ^ ch, 2246822519);
    h4 = Math.imul(h4 ^ ch, 3266489917);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822519) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489917);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822519) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489917);
  h3 = Math.imul(h3 ^ (h3 >>> 16), 1597334677) ^ Math.imul(h4 ^ (h4 >>> 13), 2654435761);
  h4 = Math.imul(h4 ^ (h4 >>> 16), 1597334677) ^ Math.imul(h3 ^ (h3 >>> 13), 2654435761);

  const toHex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `tj26_${toHex(h1)}${toHex(h2)}${toHex(h3)}${toHex(h4)}`;
}

/**
 * Asynchronous standard SHA-256 hash using Web Cryptography API with synchronous fallback.
 */
export async function hashPassword(password: string): Promise<string> {
  const salted = (password || '').trim() + AUTH_SALT;
  if (typeof crypto !== 'undefined' && crypto.subtle && crypto.subtle.digest) {
    try {
      const enc = new TextEncoder();
      const buffer = await crypto.subtle.digest('SHA-256', enc.encode(salted));
      const arr = Array.from(new Uint8Array(buffer));
      return arr.map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      return hashPasswordSync(password);
    }
  }
  return hashPasswordSync(password);
}

/**
 * Synchronous verification of password against stored hash.
 * Handles legacy plain text if any, synchronous hash, or direct match.
 */
export function verifyPasswordSync(inputPassword: string, storedHash: string): boolean {
  if (!storedHash) return false;
  const cleanInput = (inputPassword || '').trim();
  if (cleanInput === storedHash) return true;
  return hashPasswordSync(cleanInput) === storedHash;
}

/**
 * Full asynchronous verification checking both SHA-256 and sync hash signatures.
 */
export async function verifyPassword(inputPassword: string, storedHash: string): Promise<boolean> {
  if (!storedHash) return false;
  const cleanInput = (inputPassword || '').trim();
  if (cleanInput === storedHash) return true;
  if (verifyPasswordSync(cleanInput, storedHash)) return true;
  try {
    const asyncH = await hashPassword(cleanInput);
    if (asyncH === storedHash) return true;
  } catch {
    // fallback was already checked
  }
  return false;
}
