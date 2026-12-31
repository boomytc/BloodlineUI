# BloodlineUI Android NDK + Kotlin/JNI Host Bridge (`studio_mobile.android`)

Minimal Android host integration template connecting `libbloodlineui_mobile.so` (built from `apps/studio_mobile/android_lib` with Blood 0.0.26 `--target android-arm64 --emit cdylib --emit-header`) to an Android Studio `SurfaceView` Activity.

## Build Native Library & C ABI Header

```bash
BLOOD_DB="/tmp/blood-db-android" \
BLOOD_CACHE="$HOME/.cache/bloodlineui-native-0.0.26/cache" \
.blood/toolchains/0.0.26/blood build apps/studio_mobile/android_lib \
  --target android-arm64 \
  --emit cdylib \
  --emit-header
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
| `bl_mobile_set_theme(handle, style_id, flags)` | Update `StylePreset` (`0..3`) and appearance flags (dark, high-contrast AAA, RTL, reduced motion, ZH) |

## Blood `ui.android` Event Constants

All event discriminants match Blood 0.0.26 `ui.android`:
- `EV_EDGES = 257`, `EV_PINCH = 259`, `EV_TEXT_SCALE = 266`, `EV_BACK = 267`, `EV_IME = 268`
- Predictive back phases: `BACK_START = 2`, `BACK_PROGRESS = 3`, `BACK_COMMIT = 5`, `BACK_CANCEL = 6`
- Request flags: `REQ_WANTS_FRAME = 1`, `REQ_WANTS_KEYBOARD = 2`, `REQ_HANDLED = 8`, `REQ_BACK = 32`, `REQ_BACK_PREVIEW = 128`
