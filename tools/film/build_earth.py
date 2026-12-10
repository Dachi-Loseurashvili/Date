"""Bake the film's stylized Atlantic view. Run with Python 3 and Pillow."""

from math import asin, atan2, cos, exp, floor, hypot, radians, sin, sqrt
from pathlib import Path
from random import Random

from PIL import Image, ImageDraw


# Simplified shorelines and light hubs in geographic degrees.
SHORES = [
  [[-168,71],[-136,69],[-119,76],[-100,72],[-84,73],[-67,68],[-61,59],[-56,52],
   [-59,47],[-69,45],[-77,36],[-81,25],[-85,29],[-90,29],[-97,24],[-91,19],
   [-86,21],[-88,16],[-84,11],[-78,8],[-82,8],[-90,13],[-99,17],[-106,22],
   [-113,30],[-122,39],[-125,49],[-137,59],[-153,59],[-164,63]],
  [[-79,9],[-72,12],[-61,10],[-52,5],[-49,0],[-42,-2],[-35,-6],[-39,-15],
   [-40,-22],[-49,-28],[-53,-34],[-59,-40],[-65,-54],[-71,-53],[-75,-44],
   [-73,-35],[-70,-20],[-75,-14],[-81,-5]],
  [[-54,60],[-44,61],[-37,65],[-25,72],[-19,80],[-38,84],[-57,82],[-72,77],[-63,70]],
  [[-23,64],[-13,64],[-13,66],[-22,67]],
  [[-11,51],[-6,51],[-6,55],[-10,55]],
  [[-5,50],[1,51],[-1,55],[-4,59],[-7,58],[-5,53]],
  [[-17,21],[-16,29],[-7,36],[-1,36],[7,37],[11,33],[20,32],[31,32],[35,29],
   [39,19],[43,12],[51,11],[48,4],[42,-2],[40,-10],[36,-19],[32,-28],[27,-34],
   [18,-35],[13,-28],[12,-17],[11,-8],[8,2],[4,5],[-5,5],[-12,8],[-16,12]],
  [[-10,36],[-10,43],[-5,44],[-2,43],[-1,47],[-5,48],[-3,50],[1,50],[7,54],
   [10,57],[6,58],[5,61],[16,69],[25,71],[34,71],[39,67],[43,68],[46,68],
   [50,70],[58,70],[68,74],[85,72],[101,75],[130,72],[156,68],[152,52],
   [136,45],[125,39],[119,24],[109,19],[106,8],[99,9],[98,16],[89,22],
   [81,8],[76,8],[72,21],[67,24],[58,23],[56,17],[50,13],[44,13],[42,17],
   [37,26],[34,31],[35,35],[29,36],[27,40],[23,40],[23,35],[18,39],[15,39],
   [12,45],[7,44],[3,42],[0,38]],
  [[43,-13],[49,-11],[50,-16],[48,-22],[44,-25],[42,-22]],
  [[-85,22],[-77,20],[-74,20],[-76,22],[-82,23]],
]

CITIES = [
  [-74,40,1],[-79,43,0.8],[-88,42,0.85],[-96,33,0.62],[-84,34,0.69],[-80,26,0.82],
  [-118,34,0.8],[-97,20,0.8],[-47,-16,0.7],[-43,-23,0.98],[-57,-34,0.85],
  [0,51,1],[2,49,0.91],[-4,40,0.8],[13,52,0.97],[12,45,0.91],[30,60,0.72],
  [38,56,0.96],[24,38,0.73],[29,41,0.9],[31,30,1],[-7,33,0.65],[3,37,0.73],
  [28,-26,0.85],[5,7,0.68],[37,-1,0.69],[44.8,41.7,0.79],[55,25,0.9],[51,36,0.82],
]


def clamp(value):
    return max(0, min(value, 1))


def cue(value, low, high):
    t = clamp((value - low) / (high - low))
    return t * t * (3 - 2 * t)


def hash_at(x, y):
    n = (x * 374761393 + y * 668265263) & 0xffffffff
    h = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
    return (h ^ (h >> 16)) / 4294967296


def noise(x, y):
    i, j = floor(x), floor(y)
    u, v = cue(x - i, 0, 1), cue(y - j, 0, 1)
    a, b = hash_at(i, j), hash_at(i + 1, j)
    c, d = hash_at(i, j + 1), hash_at(i + 1, j + 1)
    return (a + u * (b - a)) * (1 - v) + (c + u * (d - c)) * v


def cloud_noise(x, y):
    return (noise(x, y) * 0.56 + noise(x * 2.1 + 17, y * 2.1) * 0.27
            + noise(x * 4.46, y * 4.46 + 13) * 0.12
            + noise(x * 9.2 + 51, y * 9.2) * 0.05)


def geo_point(lon, lat):
    return ((lon + 180) * 4, (90 - lat) * 4)


def land_mask():
    mask = Image.new("1", (1440, 720))
    draw = ImageDraw.Draw(mask)
    for outline in SHORES:
        draw.polygon([geo_point(lon, lat) for lon, lat in outline], fill=1)
    return mask.load()


def paint(path):
    size = 476
    radius = size * 0.46
    rad = radians(1)
    image = Image.new("RGBA", (size, size))
    pixels = image.load()
    random = Random(283788).random
    latitude, longitude = 27 * rad, 5 * rad
    cos_lat, sin_lat = cos(latitude), sin(latitude)
    mask = land_mask()

    for y in range(size):
        for x in range(size):
            u, v = (x + 0.5 - size * 0.5) / radius, (size * 0.5 - y - 0.5) / radius
            r = hypot(u, v)
            if r > 1.085:
                continue
            grain = random()
            if r > 1:
                rim = exp(-(r - 1) * 55) * (0.40 + max(0, u * 0.31 + v * 0.48))
                pixels[x, y] = (round(110 + grain * 45), round(121 + grain * 68), 254,
                                round(rim * (155 + grain * 89)))
                continue

            z = sqrt(1 - r * r)
            lon = ((longitude + atan2(u, z * cos_lat - v * sin_lat)) / rad + 180) % 360 - 180
            lat = asin(v * cos_lat + z * sin_lat) / rad
            terrain = cloud_noise(lon * 0.156 + 85, lat * 0.168 + 11)
            coast = noise(lon * 0.54 + 6, lat * 0.68 + 4)
            gx, gy = geo_point(lon + (coast - 0.5) * 2.3, lat + (terrain - 0.5) * 2.5)
            continent = mask[int(gx) % 1440, min(719, max(0, int(gy)))]
            wind = lon + sin(lat * 0.041 + 1.2) * 25
            fold = cloud_noise(wind * 0.08 + 7, lat * 0.24 + terrain * 0.87 + 80)
            fine = noise(lon * 0.71 + 8.3, lat * 0.61 + 2.3)
            clouds = clamp((fold - 0.49 + 0.032 * cos(lat * 0.5 + wind * 0.09)
                            + (fine - 0.5) * 0.07) * 5.9) ** 1.4
            ice = cue(abs(lat), 60, 79) * cue(coast + terrain * 0.3, 0.11, 0.5)
            hot = cue(u * 0.85 + v * 0.59 + z * 0.43, -0.23, 0.78)
            rim = (1 - z) ** 2.4 * (0.25 + hot * 0.75)
            dry = cue(lat + terrain * 13, 17, 40) * (1 - cue(lat, 42, 49))
            lights = 0
            if continent and hot < 0.83:
                for cx, cy, strength in CITIES:
                    distance = (lon - cx)**2 + (lat - cy)**2 * 1.83
                    if distance < 16:
                        lights = max(lights, exp(-distance * 0.35) * strength)
            city = lights * (0.26 + coast * 0.88) * (1 - hot) * (1 - clouds * 0.50)
            visible = 0.125 + hot * 0.875
            earth = continent * (0.48 + 0.86 * terrain + 0.23 * coast) * visible
            water = (1 - continent) * (0.47 + 0.62 * terrain) * visible
            veil = max(clouds, ice * 0.64) * (0.29 + 0.71 * hot)
            values = (
                6 + water * 14 + earth * (50 + dry * 28) + veil * 149 + rim * 81 + city * 261,
                8 + water * 49 + earth * (78 + dry * 4) + veil * 145 + rim * 109 + city * 160,
                22 + water * 120 + earth * (91 - dry * 13) + veil * 161 + rim * 151 + city * 102,
            )
            pixels[x, y] = tuple(min(255, round(value + grain * 5)) for value in values) + (255,)
    image.save(path, lossless=True, method=6)


if __name__ == "__main__":
    paint(Path(__file__).resolve().parents[2] / "public/assets/afterlight/earth.webp")
