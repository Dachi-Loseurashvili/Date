import { background } from "./timeline";
import { surface } from "./afterlight/pixels";

const phases = 4;
const shadeCount = 8;
const base = Number.parseInt(background.slice(1), 16);
const bg = [base >> 16, (base >> 8) & 255, base & 255];
const clear = (255 << 24) | (bg[2] << 16) | (bg[1] << 8) | bg[0];

const palette = new Uint32Array(shadeCount ** 3 * 256);
for (let i = 0; i < shadeCount ** 3; i++) {
  const r = Math.floor(i / 64) * 36 + 3 - bg[0];
  const g = (Math.floor(i / 8) % 8) * 36 + 3 - bg[1];
  const b = (i % 8) * 36 + 3 - bg[2];
  for (let a = 1; a < 256; a++) {
    palette[i * 256 + a] =
      (255 << 24) |
      ((bg[2] + Math.round((b * a) / 255)) << 16) |
      ((bg[1] + Math.round((g * a) / 255)) << 8) |
      (bg[0] + Math.round((r * a) / 255));
  }
}

const outline = 12;

export function glyphOutlines(letters: string) {
  const ctx = surface(outline, outline * letters.length);
  ctx.font = '700 15px "Film Mono", monospace';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  for (let i = 0; i < letters.length; i++) {
    ctx.fillText(letters[i], outline / 2, (i + 0.5) * outline + 0.6);
  }
  return ctx.canvas;
}

interface Grid {
  columns: number;
  rows: number;
  step: number;
  row: number;
  width: number;
  height: number;
}

function axis(count: number, step: number, scale: number) {
  const origin = new Uint32Array(count);
  const phase = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const unit = Math.round(Math.round(i * step) * scale * phases);
    origin[i] = Math.floor(unit / phases);
    phase[i] = unit % phases;
  }
  return { origin, phase };
}

// Bake the monospace glyph coverage at this viewport's exact cell size. A
// frame then needs one upload, even when the iris covers the entire screen.
export function glyphPainter(
  target: CanvasRenderingContext2D,
  outlines: HTMLCanvasElement,
  grid: Grid,
) {
  const { width, height } = target.canvas;
  const cellWidth = (grid.step * 1.12 * width) / grid.width;
  const cellHeight = (grid.row * 0.99 * height) / grid.height;
  const sw = Math.ceil(cellWidth) + 1;
  const sh = Math.ceil(cellHeight) + 1;
  const letters = outlines.height / outline;
  const atlas = surface(sw * phases, sh * phases * letters, true);
  for (let i = 0; i < letters; i++) {
    for (let y = 0; y < phases; y++) {
      for (let x = 0; x < phases; x++) {
        atlas.drawImage(
          outlines,
          0,
          i * outline,
          outline,
          outline,
          x * sw + x / phases,
          (i * phases + y) * sh + y / phases,
          cellWidth,
          cellHeight,
        );
      }
    }
  }
  const mask = atlas.getImageData(
    0,
    0,
    atlas.canvas.width,
    atlas.canvas.height,
  ).data;
  const stamps: Int32Array[] = [];
  for (let i = 0; i < letters; i++) {
    for (let y = 0; y < phases; y++) {
      for (let x = 0; x < phases; x++) {
        const points: number[] = [];
        for (let yy = 0; yy < sh; yy++) {
          let k = ((i * phases + y) * sh + yy) * atlas.canvas.width + x * sw;
          for (let xx = 0; xx < sw; xx++, k++) {
            const a = mask[k * 4 + 3];
            if (a > 0) points.push((yy * width + xx) * 256 + a);
          }
        }
        stamps.push(Int32Array.from(points));
      }
    }
  }
  const image = target.createImageData(width, height);
  const data = new Uint32Array(image.data.buffer);
  const cols = axis(grid.columns, grid.step, width / grid.width);
  const rows = axis(grid.rows, grid.row, height / grid.height);
  const edge = width - sw;

  function stamp(
    x: number,
    y: number,
    letter: number,
    color: number,
    opacity: number,
  ) {
    const left = cols.origin[x],
      top = rows.origin[y];
    const start = top * width + left;
    const points =
      stamps[(letter * phases + rows.phase[y]) * phases + cols.phase[x]];
    const offset = color * 256;
    const clipped = left > edge;
    if (opacity >= 0.999 && !clipped) {
      for (const p of points)
        data[start + (p >>> 8)] = palette[offset + (p & 255)];
      return;
    }
    for (const p of points) {
      const dest = p >>> 8;
      if (clipped && left + (dest % width) >= width) continue;
      const alpha = Math.round((p & 255) * opacity);
      if (alpha > 0) data[start + dest] = palette[offset + alpha];
    }
  }
  return {
    clear() {
      data.fill(clear);
    },
    stamp,
    present() {
      target.putImageData(image, 0, 0);
    },
  };
}
