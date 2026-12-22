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

  /*
    PluginApp topPluginApp = PluginManager.getInstance().getTopPluginApp();
    if (topPluginApp != null && topPluginApp.getClientUid() == uid) {
        if (isFileChanged) {
            PluginHostService.this.cancelPendingHide(uid);
            topPluginApp.hidePluginView();
            topPluginApp.setClientUid(0);
            PluginHostService.this.mPluginStateTaskQueue.enqueue(new PluginStateTask(uid, 0, new PluginHostService$$ExternalSyntheticLambda1(PluginHostService.this)));
        } else {
            PluginHostService.this.schedulePendingHide(uid, topPluginApp);
        }
    }
    DialogUtils.dismissDialog();
    return;
  */


  override fun closePluginView(promise: Promise) {

    Log.i("sn-bridge", "enter closePluiginView")

    val uiHandlerClass = Class.forName("com.ratta.supernote.pluginlib.utils.UiHandler")
    val uiHandler = uiHandlerClass.getMethod("getInstance").invoke(null)
    val handler = uiHandlerClass.getMethod("handler").invoke(uiHandler)

    if ( handler !is Handler ) {
      Log.i("sn-bridge", "not handler")
      return
    }

    handler.post {
      Log.i("sn-bridge", "enter handler")
      val cls = Class.forName("com.ratta.supernote.pluginhost.manager.PluginManager")

      val pluginManager = cls.getMethod("getInstance").invoke(null)!!  // null = static method
      val topPluginApp = cls.getMethod("getTopPluginApp").invoke(pluginManager)
      val pluginAppClass = Class.forName("com.ratta.supernote.pluginhost.plugin.PluginApp")

      pluginAppClass.getMethod("hidePluginView").invoke(topPluginApp)

      val instanceManager = pluginAppClass.getMethod("getReactInstanceManager").invoke(topPluginApp)

      if ( instanceManager is ReactInstanceManager ) {
        instanceManager.onHostResume(null)
      }

      promise.resolve(null)
    }

  }

  override fun sandboxSupported(pluginDir: String, promise: Promise) {
    promise.resolve(null)
  }

  private val handler = Handler(Looper.getMainLooper())

  override fun sleep(ms: Double, promise: Promise) {
    handler.postDelayed({ promise.resolve(null) }, ms.toLong())
  }
}