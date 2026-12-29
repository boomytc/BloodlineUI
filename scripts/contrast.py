"""Check pairs drawn by the kit against the two shipped sRGB palettes."""
from pathlib import Path
import re


def luminance(hex_rgb):
    def linear(value):
        return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4
    rgb = bytes.fromhex(hex_rgb)
    return sum(w * linear(c / 255) for w, c in zip((0.2126, 0.7152, 0.0722), rgb))


source = (Path(__file__).resolve().parents[1] / "packages/kit/foundation.blood").read_text()
themes = re.findall(r"Theme\s*\{\s*dark:\s*(true|false),([^}]+)\}", source)
assert sorted(mode for mode, _ in themes) == ["false", "true"]
for mode, spec in themes:
    colors = dict(re.findall(r"(\w+):\s*0x([\da-fA-F]{6})\b", spec))
    colors["white"] = "ffffff"
    pairs = [(fg, bg) for fg in ("text", "muted", "accent", "success", "warning", "danger")
             for bg in ("panel", "page", "raised", "accent_soft")]
    pairs += [("on_accent", "accent"), ("page" if mode == "true" else "white", "danger"),
              ("success", "success_soft"), ("warning", "warning_soft"), ("danger", "danger_soft"),
              ("text", "success_soft"), ("text", "warning_soft"), ("text", "danger_soft")]
    ratios = {}
    for fg, bg in pairs:
        low, high = sorted(luminance(colors[key]) for key in (fg, bg))
        ratios[fg, bg] = (high + 0.05) / (low + 0.05)
        assert ratios[fg, bg] >= 4.5, (mode, fg, bg, ratios[fg, bg])
    lowest = min(ratios, key=ratios.get)
    print("dark" if mode == "true" else "light", len(pairs), "pairs, minimum", round(ratios[lowest], 2), *lowest)
