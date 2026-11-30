export type MascotMood =
  | 'guide'
  | 'tease'
  | 'tongue'
  | 'happy'
  | 'laugh'
  | 'sarcastic'
  | 'angry'
  | 'shocked'
  | 'sleepy';

export type MascotPersonaMode = 'helpful' | 'sarcastic';

export interface MascotEventPayload {
  mood: MascotMood;
  en: string;
  ur: string;
  /** Optional polite/supportive variant shown when user selects Helpful Mode */
  helpful?: {
    mood?: MascotMood;
    en: string;
    ur: string;
  };
  /** Optional priority override duration in ms before reverting to scroll-stage tour dialogue */
  durationMs?: number;
  /** 'high' (clicks, scan results, errors) cannot be interrupted early by 'passive' hover/scroll */
  priority?: 'high' | 'passive';
  /** Optional pointing direction override while reacting */
  pointDirection?: 'left' | 'right' | 'wave';
  /** Trigger a bouncy jelly jiggle + floating word/emoji burst */
  jiggle?: boolean;
  /** Custom floating burst tags e.g. ['HEHE!', 'OYE!!', '🍅'] */
  burstTags?: string[];
  /** Optional cute synth chime kind */
  sound?: 'giggle' | 'drama' | 'boop' | 'spin';
  /** Marks event as coming from an actual leaf scan so idle scan-taunts stop */
  isScanEvent?: boolean;
}

const MASCOT_EVENT_NAME = 'agrovision:mascot';
const MASCOT_PERSONA_EVENT = 'agrovision:mascot-persona';
export const MASCOT_PERSONA_STORAGE_KEY = 'agrovision_mascot_persona';

export function getMascotPersona(): MascotPersonaMode {
  if (typeof window === 'undefined') return 'sarcastic';
  try {
    const saved = window.localStorage.getItem(MASCOT_PERSONA_STORAGE_KEY);
    return saved === 'helpful' ? 'helpful' : 'sarcastic';
  } catch {
    return 'sarcastic';
  }
}

export function setMascotPersona(mode: MascotPersonaMode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(MASCOT_PERSONA_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota / private mode restrictions
  }
  window.dispatchEvent(new CustomEvent<MascotPersonaMode>(MASCOT_PERSONA_EVENT, { detail: mode }));
}

export function subscribeMascotPersona(
  handler: (mode: MascotPersonaMode) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<MascotPersonaMode>;
    if (customEvent.detail === 'helpful' || customEvent.detail === 'sarcastic') {
      handler(customEvent.detail);
    }
  };
  const onStorage = (e: StorageEvent) => {
    if (e.key === MASCOT_PERSONA_STORAGE_KEY && (e.newValue === 'helpful' || e.newValue === 'sarcastic')) {
      handler(e.newValue);
    }
  };
  window.addEventListener(MASCOT_PERSONA_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(MASCOT_PERSONA_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function emitMascotEvent(payload: MascotEventPayload): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<MascotEventPayload>(MASCOT_EVENT_NAME, { detail: payload }));
}

export function subscribeMascotEvents(
  handler: (payload: MascotEventPayload) => void
): () => void {
  if (typeof window === 'undefined') return () => {};
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<MascotEventPayload>;
    if (customEvent.detail) {
      handler(customEvent.detail);
    }
  };
  window.addEventListener(MASCOT_EVENT_NAME, listener);
  return () => window.removeEventListener(MASCOT_EVENT_NAME, listener);
}
