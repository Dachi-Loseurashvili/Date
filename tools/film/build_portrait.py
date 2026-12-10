"""Build the portrait plates locally with Python 3 and Pillow."""
import json
import math
from dataclasses import dataclass
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "stuff/film-references/gorgeousgf/image.png"
EYE_REFERENCE = ROOT / "archive-media/somewhere-only-us/photos/garden.webp"
OUT = ROOT / "public/assets/film"
SIZE = (543, 977)
TILE = (256, 461)
FPS = 18
ATLAS_COLS = 6
ATLAS_ROWS = 3
ATLAS_COUNT = 3
FRAMES_PER_ATLAS = ATLAS_COLS * ATLAS_ROWS
FRAME_COUNT = FRAMES_PER_ATLAS * ATLAS_COUNT
DARK = (5, 4, 7)
IRIS_SIZE = 576
IRIS_PLATE_RADIUS = 246
IRIS_ASPECT = .91
EYE_CROP = (273, 182, 220, 256)
SILHOUETTE = [
    (-35, 120), (68, 151), (138, 126), (174, 97), (248, 83),
    (343, 75), (402, 100), (446, 139), (473, 218), (482, 314),
    (507, 430), (504, 559), (518, 704), (503, 841), (523, 1025),
    (-42, 1025),
]


def clamp(t):
    return max(0, min(1, t))


def smooth(t):
    t = clamp(t)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t


def rgb(a, b, t):
    return tuple(round(mix(x, y, t)) for x, y in zip(a, b))


def source_portrait():
    original = Image.open(SOURCE).convert("RGB")
    if original.size != SIZE:
        raise ValueError(f"Expected a {SIZE} source texture, got {original.size}")
    mask = Image.new("L", SIZE)
    ImageDraw.Draw(mask).polygon(SILHOUETTE, fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(21))
    return Image.composite(original, Image.new("RGB", SIZE, DARK), mask)


# The horizontal axis follows the face across the eyes. The head's front
# surface sits above a neck pivot and moves together through a shallow pitch.
FACE_X, FACE_Y = .773, .634
PIVOT = (292, 390)


def pose(x, y, tilt):
    dx, dy = x - PIVOT[0], y - PIVOT[1]
    across, down = FACE_X * dx + FACE_Y * dy, -FACE_Y * dx + FACE_X * dy
    # Attach the face and hairline to one continuous surface. Taper motion
    # outside the head and through the neck where it meets the shoulders.
    support = (1 - smooth((down - 58) / 133)) * (1 - smooth((abs(across) - 132) / 140))
    depth = 86 + 15 * math.exp(-((across / 125) ** 2 + ((down + 116) / 121) ** 2))
    theta = math.radians(8.3) * tilt
    roll = math.radians(-2.7) * tilt
    next_down = down * math.cos(theta) + depth * math.sin(theta)
    next_x = across * math.cos(roll) - next_down * math.sin(roll)
    next_y = across * math.sin(roll) + next_down * math.cos(roll)
    dx = (next_x - across) * support
    dy = (next_y - down) * support
    return x + FACE_X * dx - FACE_Y * dy, y + FACE_Y * dx + FACE_X * dy


def source_point(x, y, tilt):
    """Invert the projected pose to sample source pixels without gaps."""
    sx, sy = x, y
    for _ in range(4):
        px, py = pose(sx, sy, tilt)
        sx, sy = sx + x - px, sy + y - py
    return sx, sy


def warp(image, tilt, output_scale=1, crop=None, input_scale=1):
    if tilt <= 0 and output_scale == input_scale == 1 and crop is None:
        return image
    left, top, width, height = crop or (0, 0, *SIZE)
    w, h = width * output_scale, height * output_scale
    step = 8 * output_scale
    mesh = []
    for y in range(0, h, step):
        for x in range(0, w, step):
            x2, y2 = min(x + step, w), min(y + step, h)
            quad = [(x, y), (x, y2), (x2, y2), (x2, y)]
            xy = tuple(
                value * input_scale
                for ox, oy in quad
                for value in source_point(left + ox / output_scale, top + oy / output_scale, tilt)
            )
            mesh.append(((x, y, x2, y2), xy))
    return image.transform((w, h), Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


@dataclass(frozen=True)
class Eye:
    # Corner axis in source pixels. The arrays describe lid heights perpendicular
    # to this axis, measured in units of half the corner-to-corner distance.
    corners: tuple
    lid_x: tuple
    closed_top: tuple
    closed_bottom: tuple
    lift: tuple
    reference_corners: tuple
    reference_pupil: tuple
    radius: float
    delay: float
    occlusion: float

    def basis(self):
        return eye_axis(self.corners)


def eye_axis(corners):
    (x0, y0), (x1, y1) = corners
    width = math.hypot(x1 - x0, y1 - y0)
    return (x0 + x1) / 2, (y0 + y1) / 2, width / 2, (x1 - x0) / width, (y1 - y0) / width


def eye_point(axis, u, v):
    cx, cy, half, co, si = axis
    return cx + half * (co * u - si * v), cy + half * (si * u + co * v)


# Reference landmarks use the native 852×1280 photograph. Both pupils come
# from that one exposure, so their relative offsets preserve a single gaze.
# The portrait's original outer lash and hair cover more of image-left.
EYES = (
    Eye(((216, 161), (281, 202)),
        (-.48, -.34, -.16, .02, .26, .51, .72, .89),
        (.143, .103, .054, .014, -.012, -.026, -.020, -.002),
        (.143, .161, .177, .166, .123, .084, .045, -.002),
        (0, .013, .076, .150, .194, .127, .050, 0),
        ((187, 440), (294, 438)), (237, 448), .36, .023, .31),
    Eye(((339, 257), (389, 323)),
        (-.93, -.78, -.54, -.30, -.05, .20, .46, .67, .87),
        (-.016, -.016, -.062, -.086, -.058, -.037, .008, .051, .096),
        (-.016, .015, .055, .093, .134, .151, .147, .129, .096),
        (0, .047, .155, .244, .254, .212, .149, .074, 0),
        ((465, 431), (621, 461)), (528, 440), .38, 0, .18),
)
# Trace the burgundy foreground curl in the original portrait. Its edge cuts
# across the outer lash in the image, rather than following the eyelid axis.
# Preserve the source pixels on the hair side throughout the opening.
LEFT_CURL_EDGE = (
    (-.64, -.50), (-.52, -.38), (-.43, -.29), (-.41, -.20),
    (-.44, -.10), (-.48, .02), (-.50, .12), (-.52, .21),
)
LEFT_CURL_U, LEFT_CURL_V = zip(*LEFT_CURL_EDGE)
REFERENCE_SIZE = (852, 1280)
# Upper and lower edges of the visible globe in the reference's eye axes.
DONOR_ROWS = ((-.32, .38), (-.235, .20))


def reference_gaze(eye):
    cx, cy, half, co, si = eye_axis(eye.reference_corners)
    dx, dy = eye.reference_pupil[0] - cx, eye.reference_pupil[1] - cy
    return (dx * co + dy * si) / half, (-dx * si + dy * co) / half


def face_gaze(eye):
    # Use the photographed horizontal offsets and a shared vertical eye line
    # relative to each socket, adjusted for the opening portrait's pitch.
    return reference_gaze(eye)[0], -.112


def load_eye_reference():
    image = Image.open(EYE_REFERENCE).convert("RGB")
    if image.size != REFERENCE_SIZE:
        raise ValueError(f"Eye reference must be {REFERENCE_SIZE}, got {image.size}")
    return image


def curve(x, knots, values):
    """One cubic per segment, with tangents taken from the adjacent points."""
    if x <= knots[0]:
        return values[0]
    if x >= knots[-1]:
        return values[-1]
    i = next(i for i in range(len(knots) - 1) if x < knots[i + 1])
    before, after = max(0, i - 1), min(len(knots) - 1, i + 2)
    width = knots[i + 1] - knots[i]
    t = (x - knots[i]) / width
    a, b = values[i:i + 2]
    m0 = width * (b - values[before]) / (knots[i + 1] - knots[before])
    m1 = width * (values[after] - a) / (knots[after] - knots[i])
    return mix(a, b, smooth(t)) + t * (1 - t) * ((1 - t) * m0 - t * m1)


def iris(x, y, specular=1):
    """Dark chestnut stroma, broken radial fibers, and a soft limbal ring."""
    r = math.hypot(x, y)
    a = math.atan2(y, x)
    grain = math.sin(a * 19 + r * 23) * math.sin(a * 53 - r * 14)
    bent = a + math.sin(r * 17 + a * 5) * .021
    rays = (math.sin(bent * 79 + r * 13) + .55 * math.sin(bent * 119 - r * 34)) * .5
    islands = math.sin(a * 12 - r * 25) * math.sin(a * 23 + r * 13)
    ring = math.exp(-((r - .54 - .026 * math.cos(a * 19)) / .085) ** 2)
    stroma = clamp(.48 + .13 * y + grain * .11 + rays * .135 + islands * .105 + ring * .11)
    stroma *= 1 - .74 * smooth((r - .77) / .23)
    brown = rgb((22, 12, 11), (115, 69, 46), stroma)
    color = rgb((9, 6, 7), brown, smooth((r - .325) / .08))
    # A small soft light source, consistent in the portrait and close-up.
    u, v = (x + .245), (y + .318)
    glow = math.exp(-((u / .125) ** 2 + ((v + .28 * u) / .08) ** 2) * 1.6)
    rim = math.exp(-(((x + .086) / .036) ** 2 + ((y + .234) / .04) ** 2) * 1.6)
    return rgb(color, (223, 199, 177), specular * min(.86, glow * .81 + rim * .17))


def sample_rgb(pixels, x, y):
    ix, iy = int(x), int(y)
    ax, ay = x - ix, y - iy
    return rgb(rgb(pixels[ix, iy], pixels[ix + 1, iy], ax),
               rgb(pixels[ix, iy + 1], pixels[ix + 1, iy + 1], ax), ay)


def match_reference(pixel):
    """Adapt the donor's cool outdoor lighting to the original warm portrait."""
    r, g, b = pixel
    luma = r * .28 + g * .50 + b * .22
    return (round(min(255, luma * 1.08 + max(-18, min(25, r - luma)) * .48 + 7)),
            round(luma * .89 + 5),
            round(luma * .81 + (b - luma) * .22 + 5))


def composite_eye(image, reference, eye, index, openness, scale):
    if openness <= 0:
        return
    axis = eye.basis()
    cx, cy, half, co, si = axis
    unit = half * scale
    x0, y0 = int((cx - half * 1.54) * scale), int((cy - half * 1.54) * scale)
    span = math.ceil(unit * 3.08)
    patch = image.crop((x0, y0, x0 + span, y0 + span))
    skin = image.load()
    pixels = patch.load()
    donor = reference.load()
    donor_axis = eye_axis(eye.reference_corners)
    donor_top, donor_bottom = DONOR_ROWS[index]
    _, donor_center = reference_gaze(eye)
    gaze_x, gaze_y = face_gaze(eye)
    lash_depth = .102 if index == 0 else .090

    for row in range(span):
        dy = y0 + row + .5 - cy * scale
        for col in range(span):
            dx = x0 + col + .5 - cx * scale
            u, v = (dx * co + dy * si) / unit, (-dx * si + dy * co) / unit
            if not eye.lid_x[0] < u < eye.lid_x[-1] or not -.83 < v < .40:
                continue
            exposed_skin = 1
            if index == 0:
                curl_u = curve(v, LEFT_CURL_V, LEFT_CURL_U)
                exposed_skin = smooth((u - curl_u) / .095)
                if exposed_skin == 0:
                    continue
            distance_to_corner = min(u - eye.lid_x[0], eye.lid_x[-1] - u)
            taper = smooth(distance_to_corner / .33)
            old_top = curve(u, eye.lid_x, eye.closed_top)
            old_bottom = max(old_top, curve(u, eye.lid_x, eye.closed_bottom))
            full_lift = curve(u, eye.lid_x, eye.lift)
            full_top = old_top - full_lift
            lift = full_lift * openness
            top = old_top - lift
            bottom = old_bottom + .019 * taper * openness
            depth = lash_depth * taper * openness

            if v < top:
                # The estimated opening sits below the dense source lashes.
                # Lift that band intact, tapering only into the skin above it.
                distance = top - v
                offset = lift * (1 - smooth(distance / .48))
                offset += depth * (1 - smooth(distance / .23))
                if offset < .002:
                    continue
                px, py = eye_point(axis, u, v + offset)
                color = sample_rgb(skin, px * scale - .5, py * scale - .5)
                blend = taper
            elif v < bottom:
                # Resample actual eye tissue between the lids. The sampled
                # globe stays anchored while the upper lid reveals more of it.
                # Keep the lower edge in the existing photographed shadow.
                mid = min(bottom - .018, max(full_top + .021, gaze_y))
                if v < mid:
                    donor_y = mix(donor_top, donor_center, clamp((v - full_top) / (mid - full_top)))
                else:
                    donor_y = mix(donor_center, donor_bottom, clamp((v - mid) / (bottom - mid)))
                donor_x = gaze_x + (u - gaze_x) * (.91 if index == 0 else 1.03)
                sx, sy = eye_point(donor_axis, donor_x, donor_y)
                original_eye = sample_rgb(donor, sx, sy)
                color = match_reference(original_eye)
                height = clamp((v - top) / max(.018, bottom - top))
                angle = max(0, 1 - (u * .91) ** 2)
                # The donor is lit from overhead outdoors. Relight the exposed
                # sclera in the same direction as the warm portrait, with less
                # separation in the hair-side recess.
                radius_x = abs((u - gaze_x) / eye.radius)
                exposed = smooth((radius_x - .77) / .80)
                brightness = (.30 + .70 * smooth(height / .62)) * angle
                if index == 0:
                    brightness *= mix(.32, 1, smooth((u + .60) / .47))
                warmth = brightness * exposed
                color = rgb(color, (180, 140, 129), warmth * .86)

                # Keep the donor's shadows and corneal reflections. Layer
                # chestnut iris detail into the registered right-eye crop
                # so the long zoom retains a defined iris and pupil.
                iris_x = (u - gaze_x) / eye.radius
                iris_y = (v - gaze_y) / (eye.radius * IRIS_ASPECT)
                r = math.hypot(iris_x, iris_y)
                tint = (1 - smooth((r - .83) / .21)) * (.57 if index == 0 else .72)
                iris_color = iris(iris_x, iris_y, specular=.81)
                color = rgb(color, iris_color, tint)
                # A subtle reflection from the actual eye reference survives
                # the warm relight and gives both irises the same light source.
                luma = original_eye[0] * .25 + original_eye[1] * .55 + original_eye[2] * .20
                reflected = smooth((luma - 66) / 48) * (1 - smooth((r - .27) / .29))
                color = rgb(color, (212, 190, 173), reflected * .58)
                color = rgb(color, (13, 10, 12), .52 * (1 - smooth((r - .275) / .12)) * (1 - reflected))
                # Let the dark upper lid blend into corneal shadow instead of
                # exposing a narrow bright seam between the two textures.
                shadow = .43 * (1 - smooth((v - top) / .108))
                color = rgb(color, (49, 30, 32), shadow)

                # The original photo already has the outer corner obscured
                # by dark liner/hair. Preserve it rather than filling to a tip.
                outer_distance = u - eye.lid_x[0] if index == 0 else eye.lid_x[-1] - u
                visible = 1 - eye.occlusion * (1 - smooth(outer_distance / .73))
                # Use the lifted source immediately at the boundary. Its
                # moving lash shadow bridges the original and restored pixels;
                # blending against the old photo here leaves a pale seam.
                px, py = eye_point(axis, u, old_top + depth)
                edge_color = sample_rgb(skin, px * scale - .5, py * scale - .5)
                color = rgb(edge_color, color, smooth((v - top) / .060))
                seam = smooth((bottom - v) / .10)
                blend = taper * visible * seam * smooth(openness / .67)
            else:
                continue
            pixels[col, row] = rgb(pixels[col, row], color, blend * exposed_skin)
    image.paste(patch, (x0, y0))


def export_atlases(source, reference):
    # Work above plate resolution for the lids, then downsample to the sheet.
    detail = source.resize((SIZE[0] * 2, SIZE[1] * 2), Image.Resampling.BICUBIC)
    for sheet in range(ATLAS_COUNT):
        atlas = Image.new("RGB", (TILE[0] * ATLAS_COLS, TILE[1] * ATLAS_ROWS), DARK)
        for local in range(FRAMES_PER_ATLAS):
            frame = sheet * FRAMES_PER_ATLAS + local
            t = frame / FPS
            tilt = smooth(t / 1.84)
            art = detail.copy() if t >= 1.89 else detail
            for index, eye in enumerate(EYES):
                composite_eye(art, reference, eye, index, smooth((t - 1.89 - eye.delay) / .90), scale=2)
            art = warp(art, tilt, input_scale=2).resize(TILE, Image.Resampling.LANCZOS)
            atlas.paste(art, (local % ATLAS_COLS * TILE[0], local // ATLAS_COLS * TILE[1]))
        atlas.save(OUT / f"portrait-motion-{sheet + 1}.webp", quality=84, method=6)


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    source = source_portrait()
    source.resize(TILE, Image.Resampling.LANCZOS).save(OUT / "portrait.webp", quality=90, method=6)
    reference = load_eye_reference()
    export_atlases(source, reference)
    large = source.resize((SIZE[0] * 3, SIZE[1] * 3), Image.Resampling.BICUBIC)
    for index, eye in enumerate(EYES):
        composite_eye(large, reference, eye, index, 1, scale=3)
    large_pose = warp(large, 1, output_scale=3, crop=EYE_CROP, input_scale=3)
    large_pose.save(OUT / "eye.webp", quality=94, method=6)

    center = (IRIS_SIZE - 1) / 2
    disc = Image.new("RGB", (IRIS_SIZE, IRIS_SIZE), DARK)
    disc.putdata([iris((x - center) / IRIS_PLATE_RADIUS, (y - center) / IRIS_PLATE_RADIUS, specular=0)
                  for y in range(IRIS_SIZE) for x in range(IRIS_SIZE)])
    disc.save(OUT / "iris.webp", quality=93, method=6)

    def iris_position(eye):
        u, v = face_gaze(eye)
        axis = eye.basis()
        x, y = pose(*eye_point(axis, u, v), 1)
        right_x, right_y = pose(*eye_point(axis, u + eye.radius, v), 1)
        lower_x, lower_y = pose(*eye_point(axis, u, v + eye.radius * IRIS_ASPECT), 1)
        radius = math.hypot(right_x - x, right_y - y)
        return {
            "x": round(x, 4),
            "y": round(y, 4),
            "radius": round(radius, 4),
            "aspect": round(math.hypot(lower_x - x, lower_y - y) / radius, 4),
            "angle": round(math.atan2(right_y - y, right_x - x), 6),
        }

    manifest = {
        "source": {"width": SIZE[0], "height": SIZE[1]},
        "tile": {"width": TILE[0], "height": TILE[1], "columns": ATLAS_COLS},
        "framesPerAtlas": FRAMES_PER_ATLAS,
        "frameCount": FRAME_COUNT,
        "fps": FPS,
        "eyePlate": dict(zip(("x", "y", "width", "height"), EYE_CROP)),
        "eyes": [iris_position(eye) for eye in EYES],
    }
    (ROOT / "components/film/portrait-plates.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main()
