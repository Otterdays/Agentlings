/**
 * Video settings. Everything starts at its best. Nothing here turns down by itself:
 * only the person in front of the screen gives up looks for speed.
 */
export interface Video {
  /** Solid 3D models or the older flat drawing, for crew and furniture. */
  style: 'solid' | 'flat';
  /** Who paints the room. Classic is the original 2D canvas, kept to compare. */
  engine: 'fast' | 'classic';
  /** Frames a second. 0 follows the screen. */
  fps: 0 | 30 | 15;
  /** Share of the screen's own pixels. */
  sharpness: 1 | 0.75 | 0.5;
  snow: 'full' | 'light';
  /** Frosted glass behind the controls. */
  glass: boolean;
  /** Drop to 10 frames a second while another window has the focus. */
  rest: boolean;
  /** Show the frame rate. */
  meter: boolean;
}

export const BEST: Readonly<Video> = { style: 'solid', engine: 'fast', fps: 0, sharpness: 1, snow: 'full', glass: true, rest: false, meter: false };
const KEY = 'agentlings.video';

export class VideoSettings {
  private now: Video = { ...BEST };
  private listeners = new Set<(v: Video) => void>();

  constructor() {
    // Storage can be blocked or hold something old, so only known values are taken.
    try {
      const kept = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Video>;
      const take = <K extends keyof Video>(k: K, ok: readonly Video[K][]) => { if (ok.includes(kept[k] as Video[K])) this.now[k] = kept[k] as Video[K]; };
      take('style', ['solid', 'flat']); take('engine', ['fast', 'classic']); take('fps', [0, 30, 15]); take('sharpness', [1, 0.75, 0.5]); take('snow', ['full', 'light']);
      take('glass', [true, false]); take('rest', [true, false]); take('meter', [true, false]);
    } catch { /* Best settings. */ }
  }

  get = () => this.now;
  set(patch: Partial<Video>) {
    this.now = { ...this.now, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(this.now)); } catch { /* Lasts until the page closes. */ }
    this.listeners.forEach((fn) => fn(this.now));
  }
  subscribe(fn: (v: Video) => void) { this.listeners.add(fn); return () => void this.listeners.delete(fn); }
}
