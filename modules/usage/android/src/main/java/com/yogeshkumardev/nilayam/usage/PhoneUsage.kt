package com.yogeshkumardev.nilayam.usage

import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Process
import android.provider.Settings
import android.telecom.TelecomManager
import java.util.Calendar

/** How far before a span to start reading, to catch an app that was already open. */
private const val LOOK_BACK_MS = 6 * 60 * 60_000L

// Newer Android names for these are missing on older phones, but the numbers are the same.
private const val OPENED = 1
private const val PAUSED = 2
private const val SCREEN_OFF = 16
private const val STOPPED = 23
private const val SHUT_DOWN = 26

object PhoneUsage {
  @Suppress("DEPRECATION")
  fun hasAccess(context: Context): Boolean {
    val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = ops.checkOpNoThrow(
      AppOpsManager.OPSTR_GET_USAGE_STATS,
      Process.myUid(),
      context.packageName
    )
    return mode == AppOpsManager.MODE_ALLOWED
  }

  fun read(context: Context, bounds: List<Long>, now: Long): TimeSpent {
    if (bounds.size < 2) return TimeSpent(emptyList(), emptySet())
    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val found = manager.queryEvents(bounds.first() - LOOK_BACK_MS, now)
      ?: return TimeSpent(List(bounds.size - 1) { emptyMap() }, emptySet())
    return timeSpent(screenEvents(found), bounds, now)
  }

  /** The app that came to the front last in this time, or null if none did. */
  fun lastOpened(context: Context, from: Long, to: Long): String? {
    val manager = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    return manager.queryEvents(from, to)?.let { lastOpened(screenEvents(it)) }
  }

  /** Someone must always be able to call, so this app is never covered. */
  fun isDialer(context: Context, app: String): Boolean =
    app == (context.getSystemService(Context.TELECOM_SERVICE) as? TelecomManager)?.defaultDialerPackage

  /** Turned on by the person, as covering is showing something over another app. */
  fun canCover(context: Context): Boolean =
    Build.VERSION.SDK_INT < Build.VERSION_CODES.M || Settings.canDrawOverlays(context)

  private fun screenEvents(found: UsageEvents): Sequence<ScreenEvent> = sequence {
    val event = UsageEvents.Event()
    while (found.hasNextEvent()) {
      found.getNextEvent(event)
      val kind = when (event.eventType) {
        OPENED -> Kind.OPENED
        PAUSED -> Kind.PAUSED
        STOPPED -> Kind.STOPPED
        SCREEN_OFF, SHUT_DOWN -> Kind.ALL_CLOSED
        else -> continue
      }
      yield(ScreenEvent(event.packageName ?: "", event.className ?: "", kind, event.timeStamp))
    }
  }

  /** Midnight at the start of the day, moved by a number of days. Right across clock changes. */
  fun midnight(now: Long, days: Int): Long = Calendar.getInstance().run {
    timeInMillis = now
    set(Calendar.HOUR_OF_DAY, 0)
    set(Calendar.MINUTE, 0)
    set(Calendar.SECOND, 0)
    set(Calendar.MILLISECOND, 0)
    add(Calendar.DAY_OF_MONTH, days)
    timeInMillis
  }

  /** Monday is 0, as in the rest of the app. */
  fun weekday(now: Long): Int = Calendar.getInstance().run {
    timeInMillis = now
    (get(Calendar.DAY_OF_WEEK) + 5) % 7
  }

  fun homeApps(context: Context): Set<String> =
    context.packageManager
      .queryIntentActivities(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)
      .map { it.activityInfo.packageName }
      .toSet()
}
