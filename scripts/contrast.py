"""Check pairs drawn by the kit against all shipped style (AA) and high-contrast (AAA) sRGB palettes."""
from pathlib import Path
import re


def luminance(hex_rgb):
    def linear(value):
        return value / 12.92 if value <= 0.04045 else ((value + 0.055) / 1.055) ** 2.4
    rgb = bytes.fromhex(hex_rgb)
    return sum(w * linear(c / 255) for w, c in zip((0.2126, 0.7152, 0.0722), rgb))


PALETTE_FUNCS = {
    "theme": ("standard", False),
    "theme_liquid_glass": ("liquid-glass", False),
    "theme_editorial": ("editorial", False),
    "theme_elevated": ("elevated", False),
    "theme_high_contrast": ("high-contrast", True),
}

source = (Path(__file__).resolve().parents[1] / "packages/core/theme.blood").read_text()
fn_blocks = re.findall(
    r"(?:pub|priv)\s+fn\s+(theme(?:_[a-z_]+)?)\s*\([^)]*\)\s*->\s*Theme\s*\{(.*?)\n\}",
    source,
    re.S,
)
found = []
total_pairs = 0
for fn_name, body in fn_blocks:
    if fn_name not in PALETTE_FUNCS:
        continue
    style_label, expect_hc = PALETTE_FUNCS[fn_name]
    for mode, spec in re.findall(r"Theme\s*\{\s*dark:\s*(true|false),([^}]+)\}", body):
        hc = bool(re.search(r"\bTHEME_HIGH_CONTRAST\b", spec))
        assert hc == expect_hc, (fn_name, mode, hc, expect_hc)
        found.append((style_label, mode, hc))
        colors = dict(re.findall(r"(\w+):\s*0x([\da-fA-F]{6})\b", spec))
        colors["white"] = "ffffff"
        pairs = [(fg, bg) for fg in ("text", "muted", "accent", "success", "warning", "danger")
                 for bg in ("panel", "page", "raised", "accent_soft")]
        pairs += [("on_accent", "accent"), ("on_accent", "danger"), ("page" if mode == "true" else "white", "danger"),
                  ("success", "success_soft"), ("warning", "warning_soft"), ("danger", "danger_soft"),
                  ("text", "success_soft"), ("text", "warning_soft"), ("text", "danger_soft")]
        threshold = 7.0 if hc else 4.5
        ratios = {}
        for fg, bg in pairs:
            low, high = sorted(luminance(colors[key]) for key in (fg, bg))
            ratios[fg, bg] = (high + 0.05) / (low + 0.05)
            assert ratios[fg, bg] >= threshold, (style_label, mode, hc, fg, bg, ratios[fg, bg], threshold)
        lowest = min(ratios, key=ratios.get)
        total_pairs += len(pairs)
        label = f"{style_label} {'dark' if mode == 'true' else 'light'}"
        print(label, len(pairs), "pairs, minimum", round(ratios[lowest], 2), *lowest)

expected = sorted(
    (style_label, mode, hc)
    for style_label, hc in PALETTE_FUNCS.values()
    for mode in ("false", "true")
)
assert sorted(found) == expected, (sorted(found), expected)
print(f"verified {len(found)} palettes, {total_pairs} pairs total")
