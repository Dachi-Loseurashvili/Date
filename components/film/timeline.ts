export const background = "#050407";
export const message = "I love you more than you could ever imagine" as const;

export const cut = {
  tilt: 1.4,
  push: 1.52,
  widen: 3.29,
  eye: 4.86,
  iris: 7.62,
  portal: 6.74,
  portalExit: 11.46,
  heart: 10.95,
  heartRelease: 15.63,
  garden: 16.93,
  memories: 25.4,
  ascent: 52.05,
  earth: 55.4,
  space: 61.35,
  twins: 65.8,
  collision: 72.2,
  write: 75.38,
  end: 82.1,
} as const;

export const visits = [
  { approach: cut.memories, near: 27.42, release: 29.77, depart: 31.08 },
  { approach: 31.08, near: 32.96, release: 35.22, depart: 36.5 },
  { approach: 36.5, near: 38.31, release: 40.62, depart: 42.04 },
  { approach: 42.04, near: 44.05, release: 46.31, depart: 47.66 },
  { approach: 47.66, near: 49.57, release: cut.ascent, depart: 53.92 },
] as const;

export const chapters = [
  { time: 0, still: 1.33, name: "Portrait" },
  { time: cut.widen, still: 8.7, name: "Eye" },
  { time: cut.heart, still: 14.06, name: "Heart" },
  { time: cut.garden, still: 23.18, name: "Garden" },
  { time: cut.memories, still: 28.39, name: "Memories" },
  { time: cut.earth, still: 59.32, name: "Earth" },
  { time: cut.twins, still: 70.45, name: "Finale" },
] as const;

export function chapterAt(clock: number) {
  for (let i = chapters.length - 1; i >= 0; i--) {
    if (clock >= chapters[i].time) return i;
  }
  return 0;
}

export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t));
export const between = (t: number, start: number, end: number) =>
  clamp((t - start) / (end - start));
export const cue = (t: number, start: number, end: number) =>
  ease(between(t, start, end));

export function randomFrom(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export interface Stage {
  width: number;
  height: number;
  x: number;
  y: number;
  unit: number;
}
