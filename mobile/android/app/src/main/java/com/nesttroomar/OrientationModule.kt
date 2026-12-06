package com.nesttroomar

import android.content.pm.ActivityInfo
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.Promise
import com.google.ar.core.ArCoreApk
import android.content.Intent
import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.uimanager.ViewManager

class OrientationModule(context: ReactApplicationContext) : ReactContextBaseJavaModule(context) {
  override fun getName() = "NesttOrientation"
  @ReactMethod fun setLandscape() { reactApplicationContext.currentActivity?.runOnUiThread { reactApplicationContext.currentActivity?.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE } }
  @ReactMethod fun setPortrait() { reactApplicationContext.currentActivity?.runOnUiThread { reactApplicationContext.currentActivity?.requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT } }
  @ReactMethod fun checkARAvailability(promise: Promise) {
    try { val status = ArCoreApk.getInstance().checkAvailability(reactApplicationContext).name; android.util.Log.i("NesttAR", "AR availability: $status"); promise.resolve(status) }
    catch (error: Exception) { promise.reject("AR_CHECK_FAILED", error) }
  }
  @ReactMethod fun emulatorRendererEnabled(promise: Promise) { promise.resolve(BuildConfig.NESTT_EMULATOR_AR) }
  @ReactMethod fun openEmulatorAR(promise: Promise) {
    val activity = reactApplicationContext.currentActivity
    if (!BuildConfig.NESTT_EMULATOR_AR || activity == null) { promise.reject("AR_UNAVAILABLE", "Emulator AR renderer is unavailable"); return }
    activity.runOnUiThread {
      try { activity.startActivity(Intent().setClassName(activity, "com.nesttroomar.EmulatorARActivity")); promise.resolve(null) }
      catch (error: Exception) { promise.reject("AR_START_FAILED", error) }
    }
  }
}
class OrientationPackage : ReactPackage {
  override fun createNativeModules(context: ReactApplicationContext): List<NativeModule> = listOf(OrientationModule(context))
  override fun createViewManagers(context: ReactApplicationContext): List<ViewManager<*, *>> = emptyList()
}

