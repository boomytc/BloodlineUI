"""Check pairs drawn by the kit against the shipped standard and high-contrast sRGB palettes."""
from pathlib import Path
import re


def luminance(hex_rgb):
    def linear(value):
        return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4
    rgb = bytes.fromhex(hex_rgb)
    return sum(w * linear(c / 255) for w, c in zip((0.2126, 0.7152, 0.0722), rgb))


source = (Path(__file__).resolve().parents[1] / "packages/kit/foundation.blood").read_text()
themes = re.findall(r"Theme\s*\{\s*dark:\s*(true|false),([^}]+)\}", source)
found = []
for mode, spec in themes:
    hc = bool(re.search(r"\bTHEME_HIGH_CONTRAST\b", spec))
    found.append((mode, hc))
    colors = dict(re.findall(r"(\w+):\s*0x([\da-fA-F]{6})\b", spec))
    colors["white"] = "ffffff"
    pairs = [(fg, bg) for fg in ("text", "muted", "accent", "success", "warning", "danger")
             for bg in ("panel", "page", "raised", "accent_soft")]
    pairs += [("on_accent", "accent"), ("page" if mode == "true" else "white", "danger"),
              ("success", "success_soft"), ("warning", "warning_soft"), ("danger", "danger_soft"),
              ("text", "success_soft"), ("text", "warning_soft"), ("text", "danger_soft")]
    threshold = 7.0 if hc else 4.5
    ratios = {}
    for fg, bg in pairs:
        low, high = sorted(luminance(colors[key]) for key in (fg, bg))
        ratios[fg, bg] = (high + 0.05) / (low + 0.05)
        assert ratios[fg, bg] >= threshold, (mode, hc, fg, bg, ratios[fg, bg], threshold)
    lowest = min(ratios, key=ratios.get)
    label = ("high-contrast " if hc else "") + ("dark" if mode == "true" else "light")
    print(label, len(pairs), "pairs, minimum", round(ratios[lowest], 2), *lowest)

assert sorted(found) == [("false", False), ("false", True), ("true", False), ("true", True)], found
