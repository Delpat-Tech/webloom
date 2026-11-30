// Tiny shared store so HTML (labels, HUD, cursor) and the 3D machine can talk
// without React re-renders on every frame.
type Listener = () => void;

const hoverListeners = new Set<Listener>();
const stageListeners = new Set<Listener>();
const spotListeners = new Set<Listener>();
let hover = -1;
let stage = 0;
let spot = 0;

export { STAGE_LABELS } from './story';

export const machine = {
  /** Highlighted engine: -1 for none, 0..2 for MVP / Internal OS / Automation. */
  get hover() {
    return hover;
  },
  setHover(i: number) {
    if (hover === i) return;
    hover = i;
    hoverListeners.forEach((l) => l());
  },
  subscribe(fn: Listener) {
    hoverListeners.add(fn);
    return () => {
      hoverListeners.delete(fn);
    };
  },

  /** Nearest whole scroll stage, for the HUD. */
  get stage() {
    return stage;
  },
  setStage(s: number) {
    if (stage === s) return;
    stage = s;
    stageListeners.forEach((l) => l());
  },
  subscribeStage(fn: Listener) {
    stageListeners.add(fn);
    return () => {
      stageListeners.delete(fn);
    };
  },

  /** Project planet in the spotlight. The canvas cycles it; a hovered label can lock it. */
  spotLock: -1,
  get spot() {
    return spot;
  },
  setSpot(i: number) {
    if (spot === i) return;
    spot = i;
    spotListeners.forEach((l) => l());
  },
  subscribeSpot(fn: Listener) {
    spotListeners.add(fn);
    return () => {
      spotListeners.delete(fn);
    };
  },

  /** Floating label elements by key ("e0", "m2", "p5"). The canvas moves them every frame. */
  labels: new Map<string, HTMLElement>(),
};
