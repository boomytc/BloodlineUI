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
#endif

JNIEXPORT jlong JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeCreate(
    JNIEnv *env,
    jclass clazz,
    jfloat width_dp,
    jfloat height_dp,
    jfloat density) {
    (void)env;
    (void)clazz;
    return (jlong)bl_mobile_create((float)width_dp, (float)height_dp, (float)density);
}

JNIEXPORT void JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeDestroy(
    JNIEnv *env,
    jclass clazz,
    jlong handle) {
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return;
    }
    bl_mobile_destroy((uint64_t)handle);
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeResize(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jfloat width_dp,
    jfloat height_dp,
    jfloat density) {
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    return (jint)bl_mobile_resize((uint64_t)handle, (float)width_dp, (float)height_dp, (float)density);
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
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    return (jint)bl_mobile_set_edges(
        (uint64_t)handle,
        (float)top_dp,
        (float)bottom_dp,
        (float)left_dp,
        (float)right_dp,
        (float)ime_bottom_dp);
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
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    return (jint)bl_mobile_route_event(
        (uint64_t)handle,
        (uint32_t)kind,
        (uint32_t)arg_a,
        (float)x,
        (float)y,
        (float)extra);
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeFrame(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jlong surface_handle) {
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    return (jint)bl_mobile_frame((uint64_t)handle, (uint64_t)surface_handle);
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeRequests(
    JNIEnv *env,
    jclass clazz,
    jlong handle) {
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    return (jint)bl_mobile_requests((uint64_t)handle);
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
    return (jint)rc;
}

JNIEXPORT jint JNICALL
Java_com_bloodlineui_mobile_BloodlineMobileBridge_nativeSetTheme(
    JNIEnv *env,
    jclass clazz,
    jlong handle,
    jint style_id,
    jint flags) {
    (void)env;
    (void)clazz;
    if (handle == 0) {
        return 0;
    }
    return (jint)bl_mobile_set_theme((uint64_t)handle, (uint32_t)style_id, (uint32_t)flags);
}
