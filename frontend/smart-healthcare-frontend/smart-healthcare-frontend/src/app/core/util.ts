export type Level = 'ok' | 'warn' | 'bad';

export function initials(name: string): string {
  return (name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
}
export function hue(s: string): number {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}
export const RISK_ORDER = ['FAIBLE', 'MODERE', 'ELEVE', 'CRITIQUE'];
export const RISK_COLOR: Record<string, string> = { FAIBLE: '#22c55e', MODERE: '#f59e0b', ELEVE: '#f97316', CRITIQUE: '#ef4444' };

// Seuils alignes sur le service de telemetrie (a titre pedagogique)
export const hrLevel = (v?: number | null): Level => (!v ? 'ok' : v > 150 || v < 40 ? 'bad' : v >= 120 || v < 50 ? 'warn' : 'ok');
export const spo2Level = (v?: number | null): Level => (!v ? 'ok' : v < 85 ? 'bad' : v < 90 ? 'warn' : 'ok');
export const tempLevel = (v?: number | null): Level => (!v ? 'ok' : v >= 39.5 || v < 35 ? 'warn' : 'ok');
export const sysLevel = (v?: number | null): Level => (!v ? 'ok' : v >= 180 || v < 80 ? 'warn' : 'ok');

/** Court bip d'alerte (ignore silencieusement si le navigateur bloque l'audio). */
export function beep(freq = 880, ms = 220): void {
  try {
    const ctx = new AudioContext();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.value = 0.06;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => { osc.stop(); void ctx.close(); }, ms);
  } catch { /* audio indisponible */ }
}

export function timeLabel(iso: string): string {
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}
