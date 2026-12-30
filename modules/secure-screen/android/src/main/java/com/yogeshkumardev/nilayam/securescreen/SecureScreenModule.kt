package com.yogeshkumardev.nilayam.securescreen

import android.view.WindowManager
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Keeps a screen out of screenshots, recordings and the list of recent apps. We don't
 * use expo-screen-capture, because it also makes Android announce every screenshot.
 */
class SecureScreenModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("NilayamSecureScreen")

    AsyncFunction("setSecure") { on: Boolean ->
      val window = appContext.currentActivity?.window ?: return@AsyncFunction
      if (on) window.addFlags(WindowManager.LayoutParams.FLAG_SECURE)
      else window.clearFlags(WindowManager.LayoutParams.FLAG_SECURE)
    }.runOnQueue(Queues.MAIN)
  }
}
