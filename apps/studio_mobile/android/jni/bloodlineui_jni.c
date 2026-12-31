/*
 * JNI bridge for BloodlineUI Studio Mobile (`studio_mobile.android`).
 *
 * Threading contract: all JNI entry points MUST be invoked on the Android main / UI
 * thread matching `ui.android.Surface`'s single-threaded contract. If a custom host ever
 * invokes Blood cdylib exports from an attached native worker thread, register/unregister
 * that thread with Blood's runtime (`blood_thread_enter` / `blood_thread_leave`) first.
 */
#include <jni.h>
#include <stddef.h>
#include <stdint.h>

#ifdef BLOODLINEUI_ANDROID_HEADER
#include "bloodlineui_mobile_android.h"
#else
/* Exact C ABI contract exported by apps/studio_mobile/android_lib (studio_mobile.android).
 * Keep synchronized with `--emit-header build/android/bloodlineui_mobile_android.h`. */
extern uint64_t bl_mobile_create(float width_dp, float height_dp, float density);
extern void bl_mobile_destroy(uint64_t handle);
extern uint32_t bl_mobile_resize(uint64_t handle, float width_dp, float height_dp, float density);
extern uint32_t bl_mobile_set_edges(
    uint64_t handle,
    float top_dp,
    float bottom_dp,
    float left_dp,
    float right_dp,
    float ime_bottom_dp);
extern uint32_t bl_mobile_route_event(
    uint64_t handle,
    uint32_t kind,
    uint32_t arg_a,
    float x,
    float y,
    float extra);
extern uint32_t bl_mobile_frame(uint64_t handle, uint64_t surface_handle);
extern uint32_t bl_mobile_requests(uint64_t handle);
extern uint32_t bl_mobile_set_scene(uint64_t handle, const uint8_t *scene_utf8, size_t scene_utf8_len);
extern uint32_t bl_mobile_set_theme(uint64_t handle, uint32_t style_id, uint32_t flags);
extern int32_t blood_last_trap_code(void);
extern const char *blood_last_trap_msg(void);
#endif

static void check_blood_trap(JNIEnv *env) {
    int32_t code = blood_last_trap_code();
    if (code == 0 || (*env)->ExceptionCheck(env)) {
        return;
    }
    const char *msg = blood_last_trap_msg();
    jclass ex = (*env)->FindClass(env, "java/lang/IllegalStateException");
    if (ex != NULL) {
        (*env)->ThrowNew(env, ex, (msg != NULL && msg[0] != '\0') ? msg : "Blood runtime trap");
        (*env)->DeleteLocalRef(env, ex);
    }
}

JNIEXPORT jlong JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeCreate(
    JNIEnv *env,
    jclass clazz,
    jfloat width_dp,
    jfloat height_dp,
    jfloat density) {
    (void)clazz;
    uint64_t h = bl_mobile_create((float)width_dp, (float)height_dp, (float)density);
    check_blood_trap(env);
    return (jlong)h;
}

JNIEXPORT void JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeDestroy(
    JNIEnv *env,
    jclass clazz,
    jlong handle) {
    (void)clazz;
    if (handle == 0) {
        return;
    }
    bl_mobile_destroy((uint64_t)handle);
    check_blood_trap(env);
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeResize(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jfloat width_dp,
    jfloat height_dp,
    jfloat density) {
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    uint32_t rc = bl_mobile_resize((uint64_t)handle, (float)width_dp, (float)height_dp, (float)density);
    check_blood_trap(env);
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeSetEdges(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jfloat top_dp,
    jfloat bottom_dp,
    jfloat left_dp,
    jfloat right_dp,
    jfloat ime_bottom_dp) {
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    uint32_t rc = bl_mobile_set_edges(
        (uint64_t)handle,
        (float)top_dp,
        (float)bottom_dp,
        (float)left_dp,
        (float)right_dp,
        (float)ime_bottom_dp);
    check_blood_trap(env);
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeRouteEvent(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jint kind,
    jint arg_a,
    jfloat x,
    jfloat y,
    jfloat extra) {
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    uint32_t rc = bl_mobile_route_event(
        (uint64_t)handle,
        (uint32_t)kind,
        (uint32_t)arg_a,
        (float)x,
        (float)y,
        (float)extra);
    check_blood_trap(env);
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeFrame(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jlong surface_handle) {
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    uint32_t rc = bl_mobile_frame((uint64_t)handle, (uint64_t)surface_handle);
    check_blood_trap(env);
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeRequests(
    JNIEnv *env,
    jclass clazz,
    jlong handle) {
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    uint32_t rc = bl_mobile_requests((uint64_t)handle);
    check_blood_trap(env);
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeSetScene(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jstring scene_slug) {
    (void)clazz;
    if (handle == 0 || scene_slug == NULL) {
        return 0;
    }
    const char *utf8 = (*env)->GetStringUTFChars(env, scene_slug, NULL);
    if (utf8 == NULL) {
        return 0;
    }
    jsize utf8_len = (*env)->GetStringUTFLength(env, scene_slug);
    size_t len = utf8_len > 0 ? (size_t)utf8_len : 0u;
    uint32_t rc = bl_mobile_set_scene((uint64_t)handle, (const uint8_t *)utf8, len);
    (*env)->ReleaseStringUTFChars(env, scene_slug, utf8);
    check_blood_trap(env);
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeSetTheme(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jint style_id,
    jint flags) {
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    uint32_t rc = bl_mobile_set_theme((uint64_t)handle, (uint32_t)style_id, (uint32_t)flags);
    check_blood_trap(env);
    return (jint)rc;
}
