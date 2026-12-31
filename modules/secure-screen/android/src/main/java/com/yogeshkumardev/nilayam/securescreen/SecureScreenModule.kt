package com.yogeshkumardev.nilayam.securescreen

import android.view.WindowManager
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Keeps a screen out of screenshots, recordings and the list of recent apps, and
 * copied passwords from staying on the clipboard. We don't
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

    /** For a copied password. Still happens with Nilayam in the background or closed. */
    Function("clearClipboardAfter") { milliseconds: Double ->
      appContext.reactContext?.let { ClearClipboard.after(it, milliseconds.toLong()) }
      Unit
    }

    Function("keepClipboard") {
      appContext.reactContext?.let { ClearClipboard.cancel(it) }
      Unit
    }
  }
}
