package com.yogeshkumardev.nilayam.securescreen

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock

/**
 * Empties the clipboard some time after a password was copied. It is an alarm, because
 * by then the person is in another app and nothing of ours is running.
 */
class ClearClipboard : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val clipboard = context.getSystemService(ClipboardManager::class.java)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) clipboard.clearPrimaryClip()
    else clipboard.setPrimaryClip(ClipData.newPlainText("", ""))
  }

  companion object {
    fun after(context: Context, milliseconds: Long) {
      val alarms = context.getSystemService(AlarmManager::class.java)
      val at = SystemClock.elapsedRealtime() + milliseconds
      val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
      if (exact) {
        alarms.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pending(context))
      } else {
        alarms.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP, at, pending(context))
      }
    }

    fun cancel(context: Context) =
      context.getSystemService(AlarmManager::class.java).cancel(pending(context))

    private fun pending(context: Context) = PendingIntent.getBroadcast(
      context,
      0,
      Intent(context, ClearClipboard::class.java),
      PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
    )
  }
}
