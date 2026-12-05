import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};
const browser = () => true;
const server = () => false;
export function useReady() { return useSyncExternalStore(subscribe, browser, server); }

export async function requestAtlas<T>(action: string, fields: Record<string, unknown> = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/atlas', { method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...fields }) });
  } catch { throw new Error('Se perdió la conexión. Intenta de nuevo cuando vuelva.'); }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'La central no pudo procesar el mensaje. Intenta de nuevo.');
  return result as T;
}
export const bogotaDate = (date: string, time = false) => new Intl.DateTimeFormat('es-CO', {
  timeZone: 'America/Bogota', day: 'numeric', month: 'long', ...(time ? { hour: 'numeric', minute: '2-digit' } : {}),
}).format(new Date(date));
export const localDate = (date: string) => date ? new Date(Date.parse(date) - 5 * 3600000).toISOString().slice(0, 16) : '';
export const utcDate = (date: string) => new Date(date + '-05:00').toISOString();
