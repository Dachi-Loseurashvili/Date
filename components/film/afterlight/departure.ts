import { between, clamp, cue, cut } from "../timeline";

const ignite = cut.space - 0.85;
const turn = cut.space + 0.96;
const coast = cut.twins + 0.25;
const brake = cut.twins + 1.85;
const speed = 0.49;
const ramp = (phase: number) => phase ** 3 * (1 - phase * 0.5);

// Distance is the integral of the same speed curve that drives the star tails.
export function departure(time: number) {
  const rise = between(time, ignite, turn);
  const descent = between(time, coast, brake);
  const distance =
    speed *
    ((turn - ignite) * ramp(rise) +
      Math.max(0, Math.min(coast - turn, time - turn)) +
      (brake - coast) * (descent - ramp(descent)));
  const energy = cue(time, ignite, turn) * (1 - cue(time, coast, brake));
  return { distance, energy, pullback: clamp(distance / 1.3) };
}
