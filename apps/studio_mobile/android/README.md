# BloodlineUI Android NDK + Kotlin/JNI Host Bridge (`studio_mobile.android`)

Minimal Android host integration template connecting `libbloodlineui_mobile.so` (built from `studio_mobile.android` with Blood 0.0.30 `--target android-arm64 --emit cdylib --emit-header <path>`) to an Android Studio `SurfaceView` Activity.

> **Template Scope**: `studio_mobile.android` (`bl_mobile_frame`) currently steps layout and paint state headlessly via `ui.FakeShell` + `ui.OutlineText` so the `android-arm64` ELF64 cdylib, C ABI header, and JNI bridge compile and verify deterministically without an Android GPU device. Shipping a GPU-rendered Android Activity attaches a Vulkan `ANativeWindow` `ui.WindowHost` swapchain, forwards scroll flings (`EV_SCROLL`), and bridges Android `InputConnection` text commits/preedits.

## Build Native Library & C ABI Header

Use the convenience launcher from the repository root:

```bash
./start_mobile.sh --android-lib
```

Or invoke Blood `0.0.30` directly with isolated cache/DB paths outside the workspace:

```bash
unset BLOOD_TOOLCHAIN BLOOD_STD_STORE BLOOD_OBJ_CACHE BLOOD_PKG_CACHE
BLOOD_DB="/tmp/blood-db-android" \
BLOOD_CACHE_DIR="$HOME/.cache/bloodlineui-native-0.0.30/cache" \
.blood/toolchains/0.0.30/blood build studio_mobile.android \
  --target android-arm64 \
  --emit cdylib \
  --emit-header build/android/bloodlineui_mobile_android.h \
  -o build/android/libbloodlineui_mobile.so
```

Copy the resulting artifacts into your Android Studio module:
- `libbloodlineui_mobile.so` -> `app/src/main/jniLibs/arm64-v8a/libbloodlineui_mobile.so`
- `bloodlineui_mobile_android.h` -> `app/src/main/cpp/bloodlineui_mobile_android.h`
- `jni/bloodlineui_jni.c` -> `app/src/main/cpp/bloodlineui_jni.c`
- `kotlin/BloodlineMobileBridge.kt` & `kotlin/BloodlineMobileActivity.kt` -> `app/src/main/java/com/bloodlineui/mobile/`

## Exported C ABI Contract

`jni/bloodlineui_jni.c` binds directly to these 9 C ABI entry points exported by `studio_mobile.android`:

| Function | Purpose |
|---|---|
| `bl_mobile_create(width_dp, height_dp, density)` | Create a `studio_mobile` instance and return an opaque `uint64_t` handle |
| `bl_mobile_destroy(handle)` | Release all resources associated with the handle |
| `bl_mobile_resize(handle, width_dp, height_dp, density)` | Update logical viewport dimensions and `FormFactor` (Phone / Tablet / Foldable) |
| `bl_mobile_set_edges(handle, top_dp, bottom_dp, left_dp, right_dp, ime_bottom_dp)` | Forward `WindowInsetsCompat` system bars, display cutout, and IME inset |
| `bl_mobile_route_event(handle, kind, arg_a, x, y, extra)` | Forward touch, `EV_PINCH` (`259`), `EV_TEXT_SCALE` (`266`), `EV_BACK` (`267`), and `EV_IME` (`268`) |
| `bl_mobile_frame(handle, surface_handle)` | Step state and paint the next frame on the bound Android surface |
| `bl_mobile_requests(handle)` | Poll Blood `ui.android` request bitmask (`REQ_WANTS_FRAME`, `REQ_WANTS_KEYBOARD`, `REQ_BACK`, `REQ_BACK_PREVIEW`) |
| `bl_mobile_set_scene(handle, scene_utf8, len)` | Switch to any of the 89 catalog scenes (e.g. `mobile:col-list-swipe-actions`) |
| `bl_mobile_set_theme(handle, style_id, flags)` | Update `StylePreset` (`0=Standard`, `1=LiquidGlass`, `2=Editorial`, `3=Elevated`) and appearance bit flags (`1=dark`, `2=high-contrast AAA`, `4=RTL`, `8=reduced-motion`, `16=ZH`) |

## Blood `ui.android` Event Constants

The following event discriminants match Blood 0.0.30 `ui.engine` / `ui.android` (system insets use `bl_mobile_set_edges` directly):
- Pointer / touch events: `EV_POINTER_MOVE = 3`, `EV_POINTER_DOWN = 4`, `EV_POINTER_UP = 5`, `EV_POINTER_CANCEL = 258` (local cancel code routed to `ui.android.cancel(...)`)
- Android platform events: `EV_PINCH = 259`, `EV_TEXT_SCALE = 266`, `EV_BACK = 267`, `EV_IME = 268`
- Predictive back phases: `BACK_START = 2`, `BACK_PROGRESS = 3`, `BACK_COMMIT = 5`, `BACK_CANCEL = 6`
- Request flags: `REQ_WANTS_FRAME = 1`, `REQ_WANTS_KEYBOARD = 2`, `REQ_SNAPSHOT = 4`, `REQ_HANDLED = 8`, `REQ_BACK = 32`, `REQ_CAPTURE = 64`, `REQ_BACK_PREVIEW = 128`
