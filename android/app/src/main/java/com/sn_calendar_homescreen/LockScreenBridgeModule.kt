package com.sn_calendar_homescreen;

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactMethod
import com.sn_calendar_homescreen.NativeLockScreenBridgeSpec
import com.sn_calendar_homescreen.SuperCalRefresh

import android.util.Log
import android.app.Activity
import androidx.work.Data
import androidx.work.OneTimeWorkRequest
import androidx.work.WorkManager
import androidx.work.PeriodicWorkRequest
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.Configuration
import java.util.concurrent.TimeUnit

class LockScreenBridgeModule(reactContext: ReactApplicationContext) : NativeLockScreenBridgeSpec(reactContext) {
  val reactContext = reactContext
  companion object {
    const val NAME = "LockScreenBridge"
  }

  override fun setLockScreen(file: String, promise: Promise) {
    ReflectUtilities.setSystemProperties("xsys.eink.standby", file);
    promise.resolve(null)
  }

  @ReactMethod
  override fun currentActivity(): String? {
    return getCurrentActivity()?.toString()
  }

  override fun startWorker() {
    val config = Configuration.Builder().setMinimumLoggingLevel(android.util.Log.INFO).build()

    WorkManager.initialize(reactContext, config)
    val request = PeriodicWorkRequest.Builder(SuperCalRefresh::class.java, 15, TimeUnit.MINUTES).build()

    WorkManager.getInstance(reactContext).enqueue(request)
    /*
    WorkManager.getInstance(reactContext).enqueueUniquePeriodicWork(
      "SuperCalRefresh",
      ExistingPeriodicWorkPolicy.KEEP,
      request
    )*/
  }
}