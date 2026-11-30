export type MascotMood =
  | 'guide'
  | 'tease'
  | 'happy'
  | 'laugh'
  | 'sarcastic'
  | 'angry'
  | 'shocked';

export interface MascotEventPayload {
  mood: MascotMood;
  en: string;
  ur: string;
  /** Optional priority override duration in ms before reverting to scroll-stage tour dialogue */
  durationMs?: number;
  /** Optional pointing direction override while reacting */
  pointDirection?: 'left' | 'right' | 'wave';
}

const MASCOT_EVENT_NAME = 'agrovision:mascot';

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
