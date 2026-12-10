import { between, cue, cut, type Stage } from "./timeline";
import spec from "./portrait-plates.json";
import { portraitLens, type PortraitLens } from "./lens";
import { glyphOutlines, glyphPainter } from "./glyphs";

const { source, tile, eyePlate, frameCount, fps, framesPerAtlas } = spec;
const pupil = spec.eyes[1];
const colors = 8;
const letters = ".,:;=+sowgQB@";
const root = "/assets/film/";
const quantize = Array.from({ length: 256 }, (_, channel) =>
  Math.min(
    colors - 1,
    Math.round(7 * (Math.max(0, channel - 7) / 221) ** 0.68),
  ),
);
export const openingHold = cut.tilt + (framesPerAtlas - 1) / fps - 0.01;

export interface OpeningPlates {
  still: HTMLImageElement;
  first: HTMLImageElement;
}

export interface ClosePlates {
  second: HTMLImageElement;
  third: HTMLImageElement;
  eye: HTMLImageElement;
  iris: HTMLImageElement;
}

async function load(name: string) {
  const image = new Image();
  image.src = root + name + ".webp";
  await image.decode();
  return image;
}

export async function loadOpening(): Promise<OpeningPlates> {
  const [still, first] = await Promise.all([
    load("portrait"),
    load("portrait-motion-1"),
  ]);
  return { still, first };
}

export async function loadClose(): Promise<ClosePlates> {
  const [second, third, eye, iris] = await Promise.all([
    load("portrait-motion-2"),
    load("portrait-motion-3"),
    load("eye"),
    load("iris"),
  ]);
  return { second, third, eye, iris };
}

function canvasContext(read = false) {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: read });
  if (!ctx) throw new Error("Canvas is unavailable");
  return ctx;
}

export function portraitRenderer() {
  const sample = canvasContext(true);
  const outlines = glyphOutlines(letters);
  let painter: ReturnType<typeof glyphPainter> | undefined;
  let physicalWidth = 0,
    physicalHeight = 0;
  const feather = canvasContext();
  feather.canvas.width = feather.canvas.height = 576;
  let cachedIris: HTMLImageElement | undefined;

  function render(
    ctx: CanvasRenderingContext2D,
    stage: Stage,
    elapsed: number,
    opening: OpeningPlates,
    close: ClosePlates | undefined,
    ready: boolean,
    lowPower: boolean,
    lens: PortraitLens = portraitLens(stage, elapsed),
    portalLevel = 0,
  ) {
    const { width, height, x, y } = stage;
    const t = elapsed;
    const { scale, centerX, centerY, start: initialScale, frame } = lens;

    const pitch = lowPower ? 5 : width > 900 ? 4.2 : 3.55;
    const step = width / Math.ceil(width / pitch);
    const row = height / Math.ceil(height / (pitch * 1.36));
    const columns = Math.round(width / step);
    const rows = Math.round(height / row);
    if (
      !painter ||
      sample.canvas.width !== columns ||
      sample.canvas.height !== rows ||
      physicalWidth !== ctx.canvas.width ||
      physicalHeight !== ctx.canvas.height
    ) {
      sample.canvas.width = columns;
      sample.canvas.height = rows;
      physicalWidth = ctx.canvas.width;
      physicalHeight = ctx.canvas.height;
      painter = glyphPainter(ctx, outlines, {
        columns,
        rows,
        step,
        row,
        width,
        height,
      });
    }
    sample.setTransform(1, 0, 0, 1, 0, 0);
    sample.clearRect(0, 0, columns, rows);
    sample.setTransform(
      scale / step,
      0,
      0,
      scale / row,
      (x - centerX * scale) / step,
      (y - centerY * scale) / row,
    );

    function sampleFrame(index: number, alpha: number) {
      const sheet = Math.floor(index / framesPerAtlas);
      const plate =
        sheet === 0
          ? opening.first
          : sheet === 1
            ? close?.second
            : close?.third;
      sample.globalAlpha = alpha;
      if (index > 0 && plate) {
        const tileIndex = index % framesPerAtlas;
        sample.drawImage(
          plate,
          (tileIndex % tile.columns) * tile.width,
          Math.floor(tileIndex / tile.columns) * tile.height,
          tile.width,
          tile.height,
          0,
          0,
          source.width,
          source.height,
        );
      } else {
        sample.drawImage(opening.still, 0, 0, source.width, source.height);
      }
    }

    if (!close || t < 5.19) {
      const held = close ? frame : Math.min(frame, framesPerAtlas - 1);
      const wholeFrame = Math.floor(held);
      sampleFrame(wholeFrame, 1);
      if (held - wholeFrame > 0.025)
        sampleFrame(
          Math.min(frameCount - 1, wholeFrame + 1),
          held - wholeFrame,
        );
      sample.globalAlpha = 1;
    }

    if (close && t > 4.31) {
      sample.globalAlpha = cue(t, 4.31, 5.19);
      sample.drawImage(
        close.eye,
        eyePlate.x,
        eyePlate.y,
        eyePlate.width,
        eyePlate.height,
      );
      if (t > 7.93) {
        if (cachedIris !== close.iris) {
          cachedIris = close.iris;
          feather.drawImage(close.iris, 0, 0, 576, 576);
          feather.globalCompositeOperation = "destination-in";
          const edge = feather.createRadialGradient(
            288,
            288,
            133,
            288,
            288,
            207,
          );
          edge.addColorStop(0, "#fff");
          edge.addColorStop(1, "#fff0");
          feather.fillStyle = edge;
          feather.fillRect(0, 0, 576, 576);
          feather.globalCompositeOperation = "source-over";
        }
        sample.globalAlpha = cue(t, 7.93, 9.04);
        const dim = (576 / 246) * pupil.radius;
        sample.save();
        sample.translate(pupil.x, pupil.y);
        sample.rotate(pupil.angle);
        sample.scale(1, pupil.aspect);
        sample.drawImage(feather.canvas, -dim / 2, -dim / 2, dim, dim);
        sample.restore();
      }
      sample.globalAlpha = 1;
    }

    const data = sample.getImageData(0, 0, columns, rows).data;
    const reveal = ready ? 0.45 : between(t, 0, cut.tilt);
    const portal = lens.portal;
    const inner =
      portalLevel >= 0.999
        ? Math.max(
            0,
            portal.radius - 9 - (2 * Math.max(step, row)) / portal.aspect,
          )
        : 0;
    const innerSquared = inner * inner;
    const co = Math.cos(portal.angle),
      si = Math.sin(portal.angle);
    painter.clear();
    for (let j = 0, offset = 0; j < rows; j++) {
      const y = j * row;
      const dy = y - portal.y;
      for (let i = 0; i < columns; i++, offset += 4) {
        const x = i * step;
        if (innerSquared > 0) {
          const dx = x - portal.x;
          const u = co * dx + si * dy;
          const v = (co * dy - si * dx) / portal.aspect;
          if (u * u + v * v < innerSquared) continue;
        }
        const r = data[offset],
          g = data[offset + 1],
          b = data[offset + 2];
        const light =
          (r * 0.3 + g * 0.56 + b * 0.14) * (data[offset + 3] / 255);
        if (light < 10 || r + g + b < 33) continue;
        const variation =
          ((Math.imul(i + 71, 13619) ^ Math.imul(j + 27, 34969)) & 63) / 63;
        let visible = 1;
        if (reveal < 1) {
          const sourceY = 439 + (y - stage.y) / initialScale;
          const sourceX = 258 + (x - stage.x) / initialScale;
          const radius = Math.hypot(
            (sourceX - 284) / 355,
            (sourceY - 244) / 720,
          );
          const patch =
            radius * 0.79 +
            Math.sin(sourceY / 24 + Math.sin(sourceX / 51)) * 0.085 +
            variation * 0.17;
          visible = cue(reveal, patch, patch + 0.26);
        }
        const alpha = ready ? visible * (0.14 + variation * 0.17) : visible;
        if (alpha < 0.04) continue;
        const bin = Math.min(
          letters.length - 1,
          Math.floor(light / 15 + variation * 2.8 + 1),
        );
        const color =
          (quantize[r] * colors + quantize[g]) * colors + quantize[b];
        painter.stamp(i, j, bin, color, alpha);
      }
    }

    painter.present();
  }
  return render;
}
