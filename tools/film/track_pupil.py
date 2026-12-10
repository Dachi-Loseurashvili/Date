"""Export the existing pose's pupil track without touching portrait artwork."""
import json
import runpy
from pathlib import Path

root = Path(__file__).resolve().parents[2]
portrait = runpy.run_path(str(root / "tools/film/build_portrait.py"))
eye = portrait["EYES"][1]
point = portrait["eye_point"](eye.basis(), *portrait["face_gaze"](eye))

# Match export_atlases exactly. Runtime can interpolate between these points
# while the atlas interpolates between its existing frames.
points = [
    [round(value, 4) for value in portrait["pose"](
        *point, portrait["smooth"](frame / portrait["FPS"] / 1.84))]
    for frame in range(portrait["FRAME_COUNT"])
]
(root / "components/film/pupil-track.json").write_text(
    "[\n" + ",\n".join("  " + json.dumps(p) for p in points) + "\n]\n"
)
