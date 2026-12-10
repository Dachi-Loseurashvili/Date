import { clamp, cue, cut, mix, type Stage } from "./timeline";
import spec from "./portrait-plates.json";
import track from "./pupil-track.json";

const pupil = spec.eyes[1];

export function portraitFrame(time: number) {
  return (
    clamp(((time - cut.tilt) * spec.fps) / (spec.frameCount - 1)) *
    (spec.frameCount - 1)
  );
}

function interpolate(
  keys: ReadonlyArray<readonly [number, number]>,
  time: number,
) {
  if (time <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [t, value] = keys[i];
    if (time > t) continue;
    const [start, a] = keys[i - 1];
    const distance = t - start;
    const slope = (value - a) / distance;
    const left = i === 1 ? 0 : (a - keys[i - 2][1]) / (start - keys[i - 2][0]);
    const right =
      i === keys.length - 1
        ? 0
        : (keys[i + 1][1] - value) / (keys[i + 1][0] - t);
    // Centered slopes, limited to the adjacent secants to keep scale monotonic.
    const m0 = Math.min(2 * slope, 2 * left, (left + slope) / 2) * distance;
    const m1 = Math.min(2 * slope, 2 * right, (right + slope) / 2) * distance;
    const f = (time - start) / distance,
      f2 = f * f,
      f3 = f2 * f;
    return (
      mix(a, value, 3 * f2 - 2 * f3) + m0 * (f3 - 2 * f2 + f) + m1 * (f3 - f2)
    );
  }
  return keys[keys.length - 1][1];
}

export function portraitLens(stage: Stage, time: number) {
  const { width, height, x, y } = stage;
  const start = Math.min(height / 798, width / 525);
  const near = Math.min(width, height);
  const outerRadius = pupil.radius * 0.337;
  const cover =
    (Math.hypot(width / 2, height * 0.515) * 1.16) /
    (outerRadius * pupil.aspect);
  const keys: ReadonlyArray<readonly [number, number]> = [
    [cut.push, Math.log(start)],
    [2.85, Math.log(start * 1.14)],
    [3.92, Math.log(start * 1.95)],
    [cut.eye, Math.log(near / 113)],
    [cut.iris, Math.log(near / 31)],
    [9.82, Math.log(cover * 0.53)],
    [cut.portalExit, Math.log(cover)],
  ];
  const frame = portraitFrame(time);
  const index = Math.floor(frame);
  const next = track[Math.min(index + 1, track.length - 1)];
  const px = mix(track[index][0], next[0], frame - index);
  const py = mix(track[index][1], next[1], frame - index);
  const pan = cue(time, cut.push, cut.eye + 0.34);
  const centerX = mix(258, px + 1.35 * (1 - cue(time, cut.eye, cut.iris)), pan);
  const centerY = mix(439, py - 1.2 * (1 - cue(time, cut.eye, cut.iris)), pan);
  const scale = Math.exp(interpolate(keys, time));
  return {
    start,
    scale,
    centerX,
    centerY,
    frame,
    portal: {
      x: x + (px - centerX) * scale,
      y: y + (py - centerY) * scale,
      radius: outerRadius * scale,
      aspect: pupil.aspect,
      angle: pupil.angle,
    },
  };
}

export type PortraitLens = ReturnType<typeof portraitLens>;
