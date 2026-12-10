"""Draw the garden's bloom atlas locally. Requires Pillow."""
import math
import random
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parents[2] / "public/assets/afterlight/blooms.webp"
SIZE = 152
FRAMES = 12
BAYER = ((0, 8, 2, 10), (12, 4, 14, 6), (3, 11, 1, 9), (15, 7, 13, 5))
TAU = math.tau

# Each row has its own geometry and palette, from shadow to lit edge.
SPECIES = (
    # name, petal bands (count, reach, width, cup), projection, palette, pollen
    ("peony", ((10, 1, .51, .61), (9, .79, .53, .82), (8, .59, .52, 1.02),
               (7, .41, .54, 1.12), (5, .25, .50, 1.12)), .57,
     ((39, 15, 57), (136, 45, 122), (243, 129, 181), (255, 205, 207)), (249, 190, 124)),
    ("iris", ((3, 1, .39, -.13), (3, .83, .40, .91), (3, .53, .29, .42)), .57,
     ((18, 22, 72), (59, 65, 168), (131, 133, 251), (215, 207, 253)), (244, 205, 132)),
    ("daisy", ((17, 1, .145, .16), (14, .85, .12, .25)), .68,
     ((54, 41, 73), (143, 130, 164), (235, 218, 217), (255, 242, 212)), (241, 175, 70)),
    ("poppy", ((5, 1, .56, .68), (4, .75, .55, .82)), .62,
     ((63, 21, 50), (182, 52, 67), (252, 121, 95), (255, 205, 133)), (245, 170, 102)),
    ("anemone", ((8, 1, .37, .35), (7, .76, .39, .56)), .72,
     ((27, 22, 73), (76, 48, 155), (167, 102, 225), (236, 185, 254)), (176, 161, 255)),
    ("buttercup", ((5, 1, .50, .37), (5, .64, .48, .53)), .61,
     ((64, 35, 55), (164, 88, 51), (245, 179, 82), (254, 227, 151)), (255, 219, 106)),
)


def clamp(v, lo=0, hi=1):
    return min(hi, max(lo, v))


def mix(a, b, t):
    return a + (b - a) * t


def smooth(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def paint_bloom(index, opening):
    name, bands, tilt, palette, pollen = SPECIES[index]
    rng = random.Random(1066 + index * 299)
    S = SIZE * 2
    image = Image.new("RGBA", (S, S))
    d = ImageDraw.Draw(image)
    projection = tilt * mix(.60, 1, opening)
    reach = mix(.28, 1, opening)
    radius = 57
    # Project around the flower's receptacle. The final bottom of the image
    # remains clear so plant stems can meet the bloom in the browser.
    origin = (SIZE * .50, SIZE * .61)

    def project(x, y, z):
        return (round(2 * (origin[0] + x)), round(2 * (origin[1] + y * projection - z)))

    def color(value):
        value = clamp(value)
        lo = min(2, int(value * 3))
        f = value * 3 - lo
        return tuple(round(mix(palette[lo][i], palette[lo+1][i], f)) for i in range(3)) + (255,)

    surfaces = []
    offset = index * .33 + .11
    for band, (count, length, breadth, cup) in enumerate(bands):
        for i in range(count):
            a = (i + .43 * band) * TAU / count + offset + rng.uniform(-.17, .17)
            length_k = length * rng.uniform(.94, 1.06)
            shape_seed = rng.uniform(0, TAU)
            surfaces.append((band, a, length_k, breadth, cup, shape_seed))
    surfaces.sort(key=lambda petal: (math.sin(petal[1]) * petal[2] + petal[0] * .18))

    def calyx():
        for k in range(5):
            a = k * TAU / 5
            x = math.cos(a)
            y = math.sin(a)
            edges = [project(-3+y*4, x*6, 5), project(x*11+y*5, y*10, 5),
                     project(x*18, y*16, 11), project(x*10-y*4, y*11, 0), project(0,0,-6)]
            d.polygon(edges, fill=(27+k*3, 60+k*5, 67+k*4, 255))
            d.line((project(0,0,-4),project(x*18,y*16,11)),fill=(75,115,96,255),width=2)

    calyx()

    def paint_pollen():
        r0 = radius * (.24 if name == "daisy" else .16) * reach
        deep = name in {"poppy", "anemone"}
        dark_color = (34, 17, 38, 255) if deep else tuple(round(v*.49) for v in pollen)+(255,)
        points = [project(math.cos(a*TAU/40)*r0, math.sin(a*TAU/40)*r0, r0*.49) for a in range(40)]
        d.polygon(points, fill=dark_color)
        count = 148 if name == "daisy" else 79
        for i in range(count):
            t = i / count
            a = 2.39996323 * i
            r = math.sqrt(t) * r0
            x, y = math.cos(a)*r, math.sin(a)*r
            z = r0 * (.49 + .29 * (1 - t)) + rng.uniform(-1,1)
            cx, cy = project(x, y, z)
            stem = 1 + (1-t)*2 if deep else .65
            tint = .64 + rng.random()*.34
            col = tuple(round(v*tint) for v in pollen)+(255,)
            if deep:
                d.line((cx,cy+stem*2,cx-1,cy),fill=(89, 48, 91, 255),width=2)
            d.ellipse((cx-1,cy-1,cx+2,cy+2),fill=col)

    def petal(band, angle, length, breadth, cup, seed):
        co, si = math.cos(angle), math.sin(angle)
        L = radius * length
        fold = 1-opening
        edge_ripple = .13 if name in {"peony", "poppy", "iris"} else .043

        def sample(t, side):
            # Rounded lobes use an asymmetric spoon section and a rolled lip.
            shape = math.sin(math.pi*t)**(.52 if name != "iris" else .72)
            shape *= .84 + t*.29
            lip = t**3 * (math.cos(side*8+seed)*edge_ripple + math.sin(side*15+seed)*edge_ripple*.43)
            wide = L * breadth * shape * side * mix(.61, 1, opening)
            r = L * (t + lip) * reach
            sway = L * math.sin(t*math.pi) * .08 * math.sin(seed)
            x = co*r - si*(wide+sway)
            y = si*r + co*(wide+sway)
            z = L * (.13 + t * cup * .57 + t**2 * .91 * fold - t**3 * .14)
            z += L * (.18 + .047 * math.sin(seed)) * side**2 * shape + lip * L * .78
            z += band * 1.13
            return project(x,y,z)

        def surface(t, w):
            sun = .49 - math.sin(angle + .47)*.19 - math.cos(angle+.4)*.068
            # Valleys at the base, veins that diverge from it, and a fluted edge.
            veins = math.cos(w*29 + math.sin(t*7+seed)*1.9) * .046
            veins += .033 * math.cos(w*57 - t*11)
            tonal = sun + (smooth(t/.89) * .25) + veins * (1-abs(w)*.27)
            tonal += .046*math.cos(t*12+w*5+seed) + band*.028
            tonal -= .20*(1-smooth(t/.38))
            tonal += abs(w)**7*.12 + smooth((t-.84)/.16)*.13
            if name == "iris" and band == 0:
                streak = math.exp(-((w-.02)*5.5)**2) * smooth((t-.17)/.11) * (1-smooth((t-.48)/.15))
                base = color(tonal)
                return tuple(round(mix(base[i], (249,186,72)[i], streak*.89)) for i in range(3))+(255,)
            if name in {"anemone","poppy"}:
                tonal -= .14*(1-smooth(t/.44))
            return color(tonal)

        rows, cols = 22, 14
        grid = [[sample(i/rows, -1+j*2/cols) for j in range(cols+1)] for i in range(rows+1)]
        for i in range(rows):
            for j in range(cols):
                col = surface((i+.5)/rows, -1+(j+.5)*2/cols)
                d.polygon((grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]),fill=col)
        # Sporadic edge lighting, light enough that each petal remains distinct.
        for side in (0, cols):
            for i in range(9,rows):
                if (i + band) % 4 != 0:
                    d.line((grid[i][side],grid[i+1][side]),fill=color(.73+.15*math.cos(angle)),width=2)

    for item in surfaces:
        petal(*item)
    if opening > .36:
        paint_pollen()
    # The diagonal dither is painted after projection, which keeps it fixed to
    # the flower texture through camera movement. Preserve transparent edges.
    image = image.resize((SIZE,SIZE), Image.Resampling.LANCZOS)
    data = []
    for i,(r,g,b,a) in enumerate(image.getdata()):
        if a < 53:
            data.append((0,0,0,0))
            continue
        delta = BAYER[(i//SIZE)%4][i%4] - 7.5
        levels = tuple(int(clamp(round((v+delta*.87)/8)*8,0,255)) for v in (r,g,b))
        if (i*97241 % 101) < 9:
            levels = tuple(round(v*.64) for v in levels)
        data.append((*levels,round(clamp(a*1.19,0,255))))
    image.putdata(data)
    return image


def main():
    atlas = Image.new("RGBA", (SIZE * FRAMES, SIZE * len(SPECIES)))
    for index in range(len(SPECIES)):
        for frame in range(FRAMES):
            opening = smooth(frame/(FRAMES-1))
            atlas.paste(paint_bloom(index, opening),(frame*SIZE,index*SIZE))
    OUT.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT, lossless=True, method=5)


if __name__ == "__main__":
    main()
