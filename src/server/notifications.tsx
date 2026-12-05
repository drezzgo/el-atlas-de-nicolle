import 'server-only';
import { Resend } from 'resend';
import { editAtlas, local, readAtlas } from './db';
import { activeNumber } from './experience';
import type { Delivery } from '../domain/model';
import { NotificationEmail } from './notification-email';

class DeliveryError extends Error {
  constructor(message: string, readonly retryable = false, readonly uncertain = false) { super(message); }
}
const uncertainTwilio = () => new DeliveryError('Twilio no confirmó el envío. Consulta el registro del proveedor antes de reintentar.', false, true);

function missingProviderSettings(provider: string, settings: Record<string, string | undefined>) {
  const missing = Object.entries(settings).filter(([, value]) => !value?.trim()).map(([key]) => key);
  return new DeliveryError(provider + ' requiere configurar ' + missing.join(', ') + ' en Vercel.');
}

async function send(item: Delivery, email: string, phone: string) {
  if (local()) throw new DeliveryError('Entrega externa desactivada en desarrollo local.');
  if (item.channel === 'whatsapp') {
    const { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: key, TWILIO_WHATSAPP_FROM: from, TWILIO_CONTENT_SID: template } = process.env;
    if (!sid?.trim() || !key?.trim() || !from?.trim() || !template?.trim()) {
      throw missingProviderSettings('WhatsApp Business', { TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: key, TWILIO_WHATSAPP_FROM: from, TWILIO_CONTENT_SID: template });
    }
    if (!/^\d{8,15}$/.test(phone)) throw new DeliveryError('Configura un número de destino internacional para WhatsApp.');
    let response: Response;
    try {
      response = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages.json', {
        method: 'POST', signal: AbortSignal.timeout(8500),
        headers: { Authorization: 'Basic ' + Buffer.from(sid + ':' + key).toString('base64') },
        body: new URLSearchParams({ From: 'whatsapp:+' + from.replace(/^\+/, ''), To: 'whatsapp:+' + phone,
          ContentSid: template, ContentVariables: JSON.stringify({ '1': item.text }) }),
      });
    } catch {
      throw uncertainTwilio();
    }
    if (response.status >= 500) throw uncertainTwilio();
    if (!response.ok) {
      const error = await response.json().catch(() => null) as { code?: number } | null;
      const providerCode = Number.isInteger(error?.code) ? ' (código ' + error?.code + ')' : '';
      throw new DeliveryError('Twilio respondió con HTTP ' + response.status + providerCode + '.', response.status === 429);
    }
    const result = await response.json().catch(() => null) as { sid?: string } | null;
    if (!result?.sid || !/^SM[a-f0-9]{32}$/i.test(result.sid)) throw uncertainTwilio();
    return result.sid;
  }
  const { RESEND_API_KEY: key, EMAIL_FROM: from, APP_ORIGIN: origin } = process.env;
  if (!key?.trim() || !from?.trim() || !origin?.trim()) {
    throw missingProviderSettings('Resend', { RESEND_API_KEY: key, EMAIL_FROM: from, APP_ORIGIN: origin });
  }
  if (!email) throw new DeliveryError('Configura un correo de destino para los avisos.');
  const { data, error } = await new Resend(key).emails.send({
    from, to: email, subject: item.kind === 'help' ? 'Tu exploradora necesita asistencia scout' : 'Noticias de la expedición',
    react: <NotificationEmail text={item.text} origin={origin} />,
  }, { idempotencyKey: 'atlas/' + item.id });
  if (error) throw new DeliveryError('Resend: ' + error.name, [429, 500, 502, 503, 504].includes(error.statusCode ?? 0));
  return data?.id;
}

export async function dispatch(limit = 4) {
  for (let index = 0; index < limit; index++) {
    const job = await editAtlas(state => {
      const now = Date.now();
      // An expired WhatsApp lease may represent an accepted send with a lost response.
      for (const item of Object.values(state.outbox)) {
        if (item.status !== 'sending' || item.available > now) continue;
        if (item.channel === 'whatsapp') {
          item.status = 'error';
          item.error = 'Confirmación pendiente del proveedor. Verifica el registro antes de reintentar.';
          item.uncertain = true;
        } else item.status = 'queued';
      }
      const item = Object.values(state.outbox).find(event =>
        event.status === 'queued' && event.available <= now && (state.notices || event.kind === 'test'));
      if (!item) return null;
      item.status = 'sending';
      item.attempts++;
      item.available = now + 120000;
      return { item, email: state.profile.notificationEmail || process.env.NOTIFICATION_EMAIL || '', phone: activeNumber(state) };
    });
    if (!job) return;
    let reference: string | undefined;
    let failure: DeliveryError | undefined;
    try {
      reference = await send(job.item, job.email, job.phone);
    } catch (error) {
      failure = error instanceof DeliveryError ? error : new DeliveryError('Error al conectar con el proveedor.', job.item.channel === 'email');
    }
    await editAtlas(state => {
      const event = state.outbox[job.item.id];
      if (!event || event.status !== 'sending' || event.attempts !== job.item.attempts) return;
      if (!failure) {
        event.status = 'sent';
        event.reference = reference;
        delete event.error;
        delete event.uncertain;
        return;
      }
      event.error = failure.message;
      event.uncertain = failure.uncertain;
      event.status = failure.retryable && event.attempts < 5 ? 'queued' : 'error';
      event.available = Date.now() + 60000 * 2 ** event.attempts;
      if (event.status === 'error' && event.channel === 'whatsapp' && state.profile.channels === 'auto' && !event.uncertain) {
        const id = event.id + '-respaldo';
        state.outbox[id] ??= { ...event, id, channel: 'email', attempts: 0, status: 'queued', error: undefined, available: Date.now() };
      }
    });
  }
}

export async function refreshReceipts() {
  const jobs = Object.values((await readAtlas()).outbox)
    .filter(item => item.status === 'sent' && item.reference && !item.receipt).slice(-6);
  const { RESEND_API_KEY: emailKey, TWILIO_ACCOUNT_SID: sid, TWILIO_AUTH_TOKEN: twilioKey } = process.env;
  const results = await Promise.allSettled(jobs.map(async item => {
    let status: string | undefined;
    if (item.channel === 'email' && emailKey) {
      const { data } = await new Resend(emailKey).emails.get(item.reference!);
      status = data?.last_event;
    }
    if (item.channel === 'whatsapp' && sid && twilioKey) {
      const result = await fetch('https://api.twilio.com/2010-04-01/Accounts/' + sid + '/Messages/' + encodeURIComponent(item.reference!) + '.json', {
        signal: AbortSignal.timeout(5000),
        headers: { Authorization: 'Basic ' + Buffer.from(sid + ':' + twilioKey).toString('base64') },
      });
      if (result.ok) status = (await result.json() as { status: string }).status;
    }
    const receipt = ['delivered', 'opened', 'clicked', 'read'].includes(status ?? '') ? 'delivered'
      : ['undelivered', 'failed', 'bounced', 'suppressed', 'complained', 'canceled'].includes(status ?? '') ? 'failed' : null;
    return { id: item.id, reference: item.reference, receipt } as const;
  }));
  const terminal = results.flatMap(result => result.status === 'fulfilled' && result.value.receipt ? [result.value] : []);
  if (!terminal.length) return;
  await editAtlas(state => {
    for (const job of terminal) {
      const item = state.outbox[job.id];
      if (item?.reference === job.reference && job.receipt) item.receipt = job.receipt;
    }
  });
}
