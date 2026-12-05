import { z } from 'zod';
import { cipherNames, plain } from '../domain/ciphers.ts';

const copy = z.string().max(8000);
export const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,70}$/).refine(value => !['constructor', 'prototype'].includes(value));
const deliveryId = z.string().max(128).regex(/^\d+-[a-zA-Z0-9_-]+-(?:email|whatsapp)(?:-respaldo)?$/);
export const atlasRequestSchema = z.object({
  action: z.string().max(40), id: z.string().optional(), value: copy.optional(),
  flag: z.boolean().optional(), position: z.number().int().positive().optional(), data: z.unknown().optional(),
}).superRefine((request, ctx) => {
  const schema = request.action === 'retry' ? deliveryId : id.optional();
  if (!schema.safeParse(request.id).success) {
    ctx.addIssue({ code: 'custom', path: ['id'], message: 'Identificador no válido.' });
  }
});
const media = z.string().regex(/^(?:[a-f0-9-]{36}\.(?:jpg|png|webp)|)$/);
const art = z.enum(['start', 'signal', 'stars', 'summit', 'memory', 'secret']);
const events = z.enum(['letter', 'help', 'manual', 'step', 'mission', 'achievement', 'reveal']);
export const profileSchema = z.object({
  title: copy.min(1), name: copy, signature: copy, headline: copy.min(1), dedication: copy,
  date: z.iso.date(), number: copy, initial: copy, photo: media,
  whatsapp: z.string().regex(/^(?:\d{8,15})?$/), notificationEmail: z.union([z.email(), z.literal('')]),
  channels: z.enum(['auto', 'email', 'whatsapp', 'both']), eventKinds: z.array(events).max(7), compass: copy,
});
export const missionSchema = z.object({
  id, title: copy.min(1), opens: z.iso.datetime(), previous: z.array(id).max(40),
  archived: z.boolean(), pending: z.boolean(), scene: art, letter: copy,
  steps: z.array(z.object({ kind: z.enum(Object.keys(cipherNames) as (keyof typeof cipherNames)[]),
    source: copy, answers: z.array(copy).max(20), prompt: copy, hint: copy })).min(1).max(12),
  help: z.object({ required: z.boolean(), intro: copy, joke: copy, action: copy.min(1),
    fallback: z.number().int().min(0).max(4320).nullable(), reply: copy }),
  reward: copy, dedication: copy, achievement: copy, isFinal: z.boolean(),
}).superRefine((mission, ctx) => {
  if (mission.pending || mission.archived) return;
  mission.steps.forEach((step, index) => {
    if (step.kind !== 'actividad' && !plain(step.source)) ctx.addIssue({ code: 'custom', path: ['Pista ' + (index + 1), 'Frase original'], message: 'La pista necesita un mensaje.' });
    if (['acrostico', 'acertijo', 'recuerdo'].includes(step.kind) && !step.answers.some(answer => plain(answer))) {
      ctx.addIssue({ code: 'custom', path: ['Pista ' + (index + 1), 'Respuestas explícitas'], message: 'Indica al menos una respuesta.' });
    }
  });
});
export const tripSchema = z.object({
  published: z.boolean(), destination: copy, departure: copy, duration: copy, route: copy, lodging: copy,
  itinerary: copy, gear: z.array(copy).max(100), alternate: copy, letter: copy, photo: media,
}).refine(trip => !trip.published || !!trip.destination.trim(), 'Para publicar, indica el destino confirmado.');
export const memorySchema = z.object({
  published: z.boolean(), title: copy.min(1), letter: copy, photos: z.array(media.min(1)).max(25), dedication: copy,
});
