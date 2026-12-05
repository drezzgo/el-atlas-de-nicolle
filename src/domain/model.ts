import type { Cipher } from './ciphers';

export type StampArt = 'start' | 'signal' | 'stars' | 'summit' | 'memory' | 'secret' | 'aura' | 'honor' | 'compass';
export type Step = {
  kind: Cipher; source: string; answers: string[]; prompt: string; hint: string;
};
export type Mission = {
  id: string; title: string; opens: string; previous: string[]; archived: boolean;
  pending: boolean; scene: StampArt; letter: string; steps: Step[];
  help: { required: boolean; intro: string; joke: string; action: string; fallback: number | null; reply: string };
  reward: string; dedication: string; achievement: string; isFinal: boolean;
};
export type Trip = {
  published: boolean; destination: string; departure: string; duration: string; route: string;
  lodging: string; itinerary: string; gear: string[]; alternate: string; letter: string; photo: string;
};
export type Memory = { published: boolean; title: string; letter: string; photos: string[]; dedication: string };
export type EventKind = 'letter' | 'help' | 'manual' | 'step' | 'mission' | 'achievement' | 'reveal' | 'test';
export type Delivery = {
  id: string; kind: EventKind; text: string; channel: 'email' | 'whatsapp'; status: 'queued' | 'sending' | 'sent' | 'error' | 'cancelled';
  attempts: number; available: number; reference?: string; error?: string; generation: number;
  receipt?: 'delivered' | 'failed'; uncertain?: boolean;
};
export type Profile = {
  title: string; name: string; signature: string; headline: string; dedication: string;
  date: string; number: string; initial: string; photo: string; whatsapp: string;
  notificationEmail: string; channels: 'auto' | 'email' | 'whatsapp' | 'both';
  eventKinds: EventKind[]; compass: string;
};
export type Progress = {
  started: string; step: number; helpAt?: string; manualAt?: string; confirmed?: string[];
  solved?: { encoded: string; format: 'text' | 'morse' | 'glyph' }[];
  completed?: string; code?: { salt: string; hash: string; expires: number };
};
export type Earned = { title: string; art: StampArt; dedication: string; at: string; reward?: string };
export type Atlas = {
  revision?: number;
  profile: Profile; missions: Mission[]; trip: Trip; memory: Memory;
  invitation: { id: string; hash: string } | null;
  opened?: string; progress: Record<string, Progress>; stamps: Record<string, Earned>;
  achievements: Record<string, Earned>; notices: boolean; sound: boolean; packed: string[];
  outbox: Record<string, Delivery>; generation: number; revealed?: string;
};
export type VisitMission = {
  id: string; opens: string; status: 'sealed' | 'available' | 'active' | 'help' | 'complete';
  title?: string; scene?: StampArt; letter?: string; reward?: string; dedication?: string; received?: string;
  solved?: Progress['solved'];
  requested?: boolean; fallbackAt?: string | null;
  assistance?: { intro: string; joke: string; action: string; url?: string; reply?: string };
  step?: { position: number; total: number; prompt: string; encoded: string; format: 'text' | 'morse' | 'glyph';
    physical: boolean; confirmed: boolean; manual?: { name: string; description: string; hint: string; table: [string, string][]; example: string } };
};
export type Visit = {
  revision: number;
  profile: Pick<Profile, 'title' | 'name' | 'signature' | 'headline' | 'dedication' | 'date' | 'number' | 'photo'>;
  serverTime: string; opened?: string; initial?: string; missions: VisitMission[]; stamps: Earned[];
  achievements: Earned[]; notices: boolean; sound: boolean; packed: string[]; trip?: Trip | null; memory?: Memory; compass?: string;
  finalDedication?: string;
};
