package com.bloodlineui.mobile

/**
 * JNI bridge to BloodlineUI's `libbloodlineui_mobile.so` (`studio_mobile.android`) and `bloodlineui_jni.c`.
 * Event and request bit constants match Blood 0.0.30 `ui.engine` and `ui.android` (invoke on UI thread only).
 */
object BloodlineMobileBridge {
    // Pointer / touch event codes matching Blood ui.engine HostEvent.kind
    const val EV_POINTER_MOVE: Int = 3
    const val EV_POINTER_DOWN: Int = 4
    const val EV_POINTER_UP: Int = 5
    // Local pointer-cancel discriminant routed to ui.android.cancel(...) in android_entry.blood
    const val EV_POINTER_CANCEL: Int = 258

    // Android-specific event codes matching Blood 0.0.30 ui.android (insets use setEdges directly)
    const val EV_PINCH: Int = 259
    const val EV_TEXT_SCALE: Int = 266
    const val EV_BACK: Int = 267
    const val EV_IME: Int = 268

    // Predictive back phases carried in arg_a when kind == EV_BACK
    const val BACK_START: Int = 2
    const val BACK_PROGRESS: Int = 3
    const val BACK_COMMIT: Int = 5
    const val BACK_CANCEL: Int = 6

    // Request bitmask flags returned by nativeRequests / ui.android.Surface.requests
    const val REQ_WANTS_FRAME: Int = 1
    const val REQ_WANTS_KEYBOARD: Int = 2
    const val REQ_SNAPSHOT: Int = 4
    const val REQ_HANDLED: Int = 8
    const val REQ_BACK: Int = 32
    const val REQ_CAPTURE: Int = 64
    const val REQ_BACK_PREVIEW: Int = 128

    // Theme flags for setTheme(styleId, flags)
    const val THEME_FLAG_DARK: Int = 1 shl 0
    const val THEME_FLAG_HIGH_CONTRAST: Int = 1 shl 1
    const val THEME_FLAG_RTL: Int = 1 shl 2
    const val THEME_FLAG_REDUCED_MOTION: Int = 1 shl 3
    const val THEME_FLAG_LOCALE_ZH: Int = 1 shl 4

    // StylePreset IDs for setTheme(styleId, flags)
    const val STYLE_STANDARD: Int = 0
    const val STYLE_LIQUID_GLASS: Int = 1
    const val STYLE_EDITORIAL: Int = 2
    const val STYLE_ELEVATED: Int = 3

    init {
        System.loadLibrary("bloodlineui_mobile")
        System.loadLibrary("bloodlineui_jni")
    }

    @JvmStatic
    external fun nativeCreate(widthDp: Float, heightDp: Float, density: Float): Long

    @JvmStatic
    external fun nativeDestroy(handle: Long)

    @JvmStatic
    external fun nativeResize(handle: Long, widthDp: Float, heightDp: Float, density: Float): Int

    @JvmStatic
    external fun nativeSetEdges(
        handle: Long,
        topDp: Float,
        bottomDp: Float,
        leftDp: Float,
        rightDp: Float,
        imeBottomDp: Float
    ): Int

    @JvmStatic
    external fun nativeRouteEvent(
        handle: Long,
        kind: Int,
        argA: Int,
        x: Float,
        y: Float,
        extra: Float
    ): Int

    @JvmStatic
    external fun nativeFrame(handle: Long, surfaceHandle: Long): Int

    @JvmStatic
    external fun nativeRequests(handle: Long): Int

    @JvmStatic
    external fun nativeSetScene(handle: Long, sceneSlug: String): Int

    @JvmStatic
    external fun nativeSetTheme(handle: Long, styleId: Int, flags: Int): Int

    fun create(widthDp: Float, heightDp: Float, density: Float): Long =
        nativeCreate(widthDp, heightDp, density)

    fun destroy(handle: Long) = nativeDestroy(handle)

    fun resize(handle: Long, widthDp: Float, heightDp: Float, density: Float): Int =
        nativeResize(handle, widthDp, heightDp, density)

    fun setEdges(
        handle: Long,
        topDp: Float,
        bottomDp: Float,
        leftDp: Float,
        rightDp: Float,
        imeBottomDp: Float
    ): Int = nativeSetEdges(handle, topDp, bottomDp, leftDp, rightDp, imeBottomDp)

    fun routeTouch(
        handle: Long,
        kind: Int,
        pointerId: Int,
        xDp: Float,
        yDp: Float,
        eventTimeMs: Float = 0f
    ): Int = nativeRouteEvent(handle, kind, pointerId, xDp, yDp, eventTimeMs)

    fun routePinch(handle: Long, scaleFactor: Float, focusXDp: Float, focusYDp: Float): Int =
        nativeRouteEvent(handle, EV_PINCH, 0, focusXDp, focusYDp, scaleFactor)

    fun routePredictiveBack(handle: Long, phase: Int, progress: Float, fromLeftEdge: Boolean): Int =
        nativeRouteEvent(handle, EV_BACK, phase, progress, if (fromLeftEdge) 1f else 0f, 0f)

    fun routeTextScale(handle: Long, fontScale: Float): Int =
        nativeRouteEvent(handle, EV_TEXT_SCALE, 0, fontScale, 0f, 0f)

    fun routeImeHeight(handle: Long, imeBottomDp: Float, visible: Boolean): Int =
        nativeRouteEvent(handle, EV_IME, if (visible) 1 else 0, 0f, imeBottomDp, 0f)

    fun frame(handle: Long, surfaceHandle: Long): Int = nativeFrame(handle, surfaceHandle)

    fun requests(handle: Long): Int = nativeRequests(handle)

    fun setScene(handle: Long, sceneSlug: String): Int = nativeSetScene(handle, sceneSlug)

    fun setTheme(handle: Long, styleId: Int, flags: Int): Int = nativeSetTheme(handle, styleId, flags)
}
