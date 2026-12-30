package com.yogeshkumardev.nilayam.usage

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import kotlin.concurrent.thread

/** Runs when the alarm goes off, and sets it again after a restart, update or clock change. */
class LimitReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val pending = goAsync()
    thread {
      try {
        Limits.check(context.applicationContext)
      } catch (error: Exception) {
        Log.w("NilayamLimits", "Could not check the limits", error)
      } finally {
        pending.finish()
      }
    }
  }
}
