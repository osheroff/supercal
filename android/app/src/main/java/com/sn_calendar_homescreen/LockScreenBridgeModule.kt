package com.sn_calendar_homescreen;

import com.ratta.supernote.pluginlib.PluginPackage;
import android.content.Context
import android.os.ParcelFileDescriptor
import android.util.Log
import androidx.javascriptengine.JavaScriptSandbox
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.ReactInstanceManager
import com.sn_calendar_homescreen.NativeLockScreenBridgeSpec
import kotlinx.coroutines.*
import java.util.concurrent.Future

import android.os.Handler
import android.os.Looper
import java.io.File


class LockScreenBridgeModule(reactContext: ReactApplicationContext) : NativeLockScreenBridgeSpec(reactContext) {
  val reactContext = reactContext
  companion object {
    const val NAME = "LockScreenBridge"
  }

  override fun setLockScreen(file: String, promise: Promise) {
    ReflectUtilities.setSystemProperties("xsys.eink.standby", file);
    promise.resolve(null)
  }

  private val handler = Handler(Looper.getMainLooper())

  override fun sleep(ms: Double, promise: Promise) {
    handler.postDelayed({ promise.resolve(null) }, ms.toLong())
  }
}