import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';

export const token = () => randomBytes(32).toString('base64url');
export const digest = (value: string) => createHash('sha256').update(value).digest('hex');
export function equal(a: string, b: string) {
  return timingSafeEqual(Buffer.from(digest(a), 'hex'), Buffer.from(digest(b), 'hex'));
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newCode = () => 'SCOUT-' + Array.from({ length: 8 }, () => alphabet[randomInt(alphabet.length)]).join('');
export function codeHash(code: string, salt: string, invitation: string, mission: string, secret: string) {
  return createHmac('sha256', secret).update([salt, invitation, mission, code.trim().toUpperCase()].join(':')).digest('hex');
}
