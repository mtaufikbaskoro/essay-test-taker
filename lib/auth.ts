import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LENGTH = 64;

/**
 * Hash a plaintext password using scrypt with a random 16-byte salt.
 * Returns `<saltHex>:<hashHex>` (free of `$` characters for safe `.env` usage).
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derivedKey = scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Verify a plaintext password against a stored `<saltHex>:<hashHex>` hash.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.trim().split(":");
  if (parts.length !== 2) {
    return false;
  }

  const [salt, keyHex] = parts;
  if (!salt || !keyHex) {
    return false;
  }

  const expectedKey = Buffer.from(keyHex, "hex");
  if (expectedKey.length !== KEY_LENGTH) {
    return false;
  }

  const derivedKey = scryptSync(password, salt, KEY_LENGTH);
  return timingSafeEqual(derivedKey, expectedKey);
}
