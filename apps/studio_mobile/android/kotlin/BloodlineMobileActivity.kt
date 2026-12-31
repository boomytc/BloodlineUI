package com.bloodlineui.mobile

import android.content.res.Configuration
import android.os.Bundle
import android.os.SystemClock
import android.view.Choreographer
import android.view.MotionEvent
import android.view.ScaleGestureDetector
import android.view.SurfaceHolder
import android.view.SurfaceView
import android.view.inputmethod.InputMethodManager
import androidx.activity.BackEventCompat
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat

/**
 * Minimal Android Studio Activity hosting BloodlineUI Studio Mobile over a SurfaceView.
 * Forwards WindowInsetsCompat (safe areas + IME), Android 14+ predictive back, touch/pinch,
 * Dynamic fontScale, and Choreographer frames to `BloodlineMobileBridge`.
 */
class BloodlineMobileActivity : ComponentActivity(), SurfaceHolder.Callback, Choreographer.FrameCallback {
    private lateinit var surfaceView: SurfaceView
    private lateinit var scaleDetector: ScaleGestureDetector

    private var nativeHandle: Long = 0L
    private var surfaceReady: Boolean = false
    private var frameScheduled: Boolean = false
    private var imeVisible: Boolean = false
    private var multiTouchSuppressed: Boolean = false
    private var startUptimeMs: Long = 0L

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        startUptimeMs = SystemClock.uptimeMillis()
        WindowCompat.setDecorFitsSystemWindows(window, false)

        val dm = resources.displayMetrics
        val density = if (dm.density > 0f) dm.density else 1f
        nativeHandle = BloodlineMobileBridge.create(
            widthDp = dm.widthPixels / density,
            heightDp = dm.heightPixels / density,
            density = density
        )
        BloodlineMobileBridge.routeTextScale(nativeHandle, resources.configuration.fontScale)

        intent.getStringExtra("bloodline_scene")?.takeIf { it.isNotEmpty() }?.let { slug ->
            BloodlineMobileBridge.setScene(nativeHandle, slug)
        }

        scaleDetector = ScaleGestureDetector(
            this,
            object : ScaleGestureDetector.SimpleOnScaleGestureListener() {
                override fun onScale(detector: ScaleGestureDetector): Boolean {
                    if (nativeHandle == 0L) return false
                    val d = resources.displayMetrics.density.coerceAtLeast(1f)
                    BloodlineMobileBridge.routePinch(
                        nativeHandle,
                        detector.scaleFactor,
                        detector.focusX / d,
                        detector.focusY / d
                    )
                    scheduleFrameIfNeeded()
                    return true
                }
            }
        )

        surfaceView = object : SurfaceView(this) {
            override fun onTouchEvent(event: MotionEvent): Boolean {
                scaleDetector.onTouchEvent(event)
                if (nativeHandle == 0L) return false
                val action = event.actionMasked
                if (event.pointerCount > 1 || scaleDetector.isInProgress) {
                    if (!multiTouchSuppressed) {
                        multiTouchSuppressed = true
                        BloodlineMobileBridge.routeTouch(
                            nativeHandle,
                            BloodlineMobileBridge.EV_POINTER_CANCEL,
                            0,
                            0f,
                            0f
                        )
                        scheduleFrameIfNeeded()
                    }
                    if (action == MotionEvent.ACTION_CANCEL) {
                        multiTouchSuppressed = false
                    }
                    return true
                }
                if (multiTouchSuppressed) {
                    if (action == MotionEvent.ACTION_UP || action == MotionEvent.ACTION_CANCEL) {
                        multiTouchSuppressed = false
                    }
                    return true
                }
                val d = resources.displayMetrics.density.coerceAtLeast(1f)
                val kind = when (action) {
                    MotionEvent.ACTION_DOWN -> BloodlineMobileBridge.EV_POINTER_DOWN
                    MotionEvent.ACTION_MOVE -> BloodlineMobileBridge.EV_POINTER_MOVE
                    MotionEvent.ACTION_UP -> BloodlineMobileBridge.EV_POINTER_UP
                    MotionEvent.ACTION_CANCEL -> BloodlineMobileBridge.EV_POINTER_CANCEL
                    else -> return super.onTouchEvent(event)
                }
                val idx = event.actionIndex
                val ptrId = event.getPointerId(idx)
                val eventTimeMs = (event.eventTime - startUptimeMs).coerceAtLeast(0L).toFloat()
                BloodlineMobileBridge.routeTouch(
                    nativeHandle,
                    kind,
                    ptrId,
                    event.getX(idx) / d,
                    event.getY(idx) / d,
                    eventTimeMs
                )
                scheduleFrameIfNeeded()
                return true
            }
        }.apply {
            isFocusable = true
            isFocusableInTouchMode = true
            holder.addCallback(this@BloodlineMobileActivity)
        }

        setContentView(surfaceView)
        installInsetsListener()
        installPredictiveBackCallback()
    }

    private fun installInsetsListener() {
        ViewCompat.setOnApplyWindowInsetsListener(surfaceView) { _, insets ->
            if (nativeHandle != 0L) {
                val d = resources.displayMetrics.density.coerceAtLeast(1f)
                val bars = insets.getInsets(
                    WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
                )
                val ime = insets.getInsets(WindowInsetsCompat.Type.ime())
                val imeOpen = insets.isVisible(WindowInsetsCompat.Type.ime()) && ime.bottom > 0
                val imeBottomDp = if (imeOpen) ime.bottom / d else 0f
                BloodlineMobileBridge.setEdges(
                    handle = nativeHandle,
                    topDp = bars.top / d,
                    bottomDp = bars.bottom / d,
                    leftDp = bars.left / d,
                    rightDp = bars.right / d,
                    imeBottomDp = imeBottomDp
                )
                BloodlineMobileBridge.routeImeHeight(nativeHandle, imeBottomDp, imeOpen)
                imeVisible = imeOpen
                scheduleFrameIfNeeded()
            }
            insets
        }
    }

    private fun installPredictiveBackCallback() {
        onBackPressedDispatcher.addCallback(
            this,
            object : OnBackPressedCallback(true) {
                override fun handleOnBackStarted(backEvent: BackEventCompat) {
                    if (nativeHandle == 0L) return
                    val fromLeft = backEvent.swipeEdge == BackEventCompat.EDGE_LEFT
                    BloodlineMobileBridge.routePredictiveBack(
                        nativeHandle,
                        BloodlineMobileBridge.BACK_START,
                        backEvent.progress,
                        fromLeft
                    )
                    scheduleFrameIfNeeded()
                }

                override fun handleOnBackProgressed(backEvent: BackEventCompat) {
                    if (nativeHandle == 0L) return
                    val fromLeft = backEvent.swipeEdge == BackEventCompat.EDGE_LEFT
                    BloodlineMobileBridge.routePredictiveBack(
                        nativeHandle,
                        BloodlineMobileBridge.BACK_PROGRESS,
                        backEvent.progress,
                        fromLeft
                    )
                    scheduleFrameIfNeeded()
                }

                override fun handleOnBackPressed() {
                    if (nativeHandle == 0L) return
                    val req = BloodlineMobileBridge.routePredictiveBack(
                        nativeHandle,
                        BloodlineMobileBridge.BACK_COMMIT,
                        1f,
                        true
                    )
                    if ((req and BloodlineMobileBridge.REQ_HANDLED) == 0) {
                        isEnabled = false
                        onBackPressedDispatcher.onBackPressed()
                        isEnabled = true
                    } else {
                        scheduleFrameIfNeeded()
                    }
                }

                override fun handleOnBackCancelled() {
                    if (nativeHandle == 0L) return
                    BloodlineMobileBridge.routePredictiveBack(
                        nativeHandle,
                        BloodlineMobileBridge.BACK_CANCEL,
                        0f,
                        true
                    )
                    scheduleFrameIfNeeded()
                }
            }
        )
    }

    override fun onConfigurationChanged(newConfig: Configuration) {
        super.onConfigurationChanged(newConfig)
        if (nativeHandle != 0L) {
            BloodlineMobileBridge.routeTextScale(nativeHandle, newConfig.fontScale)
            scheduleFrameIfNeeded()
        }
    }

    override fun surfaceCreated(holder: SurfaceHolder) {
        surfaceReady = true
        scheduleFrame()
    }

    override fun surfaceChanged(holder: SurfaceHolder, format: Int, width: Int, height: Int) {
        if (nativeHandle != 0L && width > 0 && height > 0) {
            val d = resources.displayMetrics.density.coerceAtLeast(1f)
            BloodlineMobileBridge.resize(nativeHandle, width / d, height / d, d)
            scheduleFrameIfNeeded()
        }
    }

    override fun surfaceDestroyed(holder: SurfaceHolder) {
        surfaceReady = false
        cancelScheduledFrame()
    }

    override fun doFrame(frameTimeNanos: Long) {
        frameScheduled = false
        if (!surfaceReady || nativeHandle == 0L) return
        // Non-zero placeholder token for the headless stepping template; replace with an
        // ANativeWindow* pointer when attaching a live Vulkan ui.WindowHost swapchain.
        val surfaceToken = surfaceView.holder.surface.hashCode().toLong().let { if (it == 0L) 1L else it }
        val req = BloodlineMobileBridge.frame(nativeHandle, surfaceToken)
        syncImeRequest(req)
        if ((req and BloodlineMobileBridge.REQ_WANTS_FRAME) != 0) {
            scheduleFrame()
        }
    }

    private fun syncImeRequest(req: Int) {
        val wantsIme = (req and BloodlineMobileBridge.REQ_WANTS_KEYBOARD) != 0
        if (wantsIme == imeVisible) return
        val imm = getSystemService(InputMethodManager::class.java) ?: return
        if (wantsIme) {
            surfaceView.requestFocus()
            imm.showSoftInput(surfaceView, InputMethodManager.SHOW_IMPLICIT)
        } else {
            imm.hideSoftInputFromWindow(surfaceView.windowToken, 0)
        }
        imeVisible = wantsIme
    }

    private fun scheduleFrameIfNeeded() {
        if (!surfaceReady || nativeHandle == 0L || frameScheduled) return
        val req = BloodlineMobileBridge.requests(nativeHandle)
        if ((req and BloodlineMobileBridge.REQ_WANTS_FRAME) != 0) {
            scheduleFrame()
        }
    }

    private fun scheduleFrame() {
        if (frameScheduled) return
        frameScheduled = true
        Choreographer.getInstance().postFrameCallback(this)
    }

    private fun cancelScheduledFrame() {
        if (!frameScheduled) return
        frameScheduled = false
        Choreographer.getInstance().removeFrameCallback(this)
    }

    override fun onDestroy() {
        cancelScheduledFrame()
        if (nativeHandle != 0L) {
            BloodlineMobileBridge.destroy(nativeHandle)
            nativeHandle = 0L
        }
        super.onDestroy()
    }
}
