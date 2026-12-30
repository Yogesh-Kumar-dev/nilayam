package com.yogeshkumardev.nilayam.usage

import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import androidx.core.app.NotificationCompat
import org.json.JSONArray
import org.json.JSONObject

private const val STORE = "nilayam.limits"
private const val LIMITS = "limits"
private const val TOLD = "told"
private const val CHANNEL = "limits"
const val CHECK_LIMITS = "com.yogeshkumardev.nilayam.CHECK_LIMITS"

data class Limit(val app: String, val name: String, val minutes: Int, val days: Int)

/**
 * Tells the person when an app's time is up, even while Nilayam is closed. The
 * database is the real list. This keeps a copy, because it is locked away then.
 *
 * Nothing runs in between: one alarm is set for the earliest moment a limit could
 * be reached. It doesn't wake a sleeping phone, as no app is being used then.
 */
object Limits {
  /** Takes the limits that are switched on, as JSON, and looks at them straight away. */
  fun replace(context: Context, json: String) {
    // Reading it first means a bad list is refused and the old one stays.
    parse(json)
    store(context).edit().putString(LIMITS, json).commit()
    check(context)
  }

  @Synchronized
  fun check(context: Context) {
    val limits = parse(store(context).getString(LIMITS, "[]") ?: "[]")
    if (limits.isEmpty() || !PhoneUsage.hasAccess(context)) return cancel(context)

    val now = System.currentTimeMillis()
    val midnight = PhoneUsage.midnight(now, 0)
    val tomorrow = PhoneUsage.midnight(now, 1)
    val today = limits.filter { it.days and (1 shl PhoneUsage.weekday(now)) != 0 }
    if (today.isEmpty()) return schedule(context, tomorrow)

    val spent = PhoneUsage.read(context, listOf(midnight, tomorrow), now)
    val told = JSONObject(store(context).getString(TOLD, "{}") ?: "{}")
    val left = mutableListOf<Left>()
    for (limit in today) {
      val ms = limit.minutes * 60_000L - (spent.spans[0][limit.app] ?: 0L)
      when {
        // Raising a limit gives time back, so it can be reached again.
        ms > 0 -> {
          told.remove(limit.app)
          left += Left(ms, limit.app in spent.open)
        }
        told.optLong(limit.app) != midnight && tell(context, limit) -> told.put(limit.app, midnight)
      }
    }
    store(context).edit().putString(TOLD, told.toString()).commit()
    schedule(context, nextCheck(now, tomorrow, left))
  }

  private fun parse(json: String): List<Limit> {
    val list = JSONArray(json)
    return List(list.length()) { i ->
      val item = list.getJSONObject(i)
      Limit(item.getString("app"), item.getString("name"), item.getInt("minutes"), item.getInt("days"))
    }
  }

  /** False if the phone doesn't let us, so it can still be said later today. */
  private fun tell(context: Context, limit: Limit): Boolean {
    val manager = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N && !manager.areNotificationsEnabled()) return false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      manager.createNotificationChannel(
        NotificationChannel(CHANNEL, "App limits", NotificationManager.IMPORTANCE_HIGH)
      )
    }
    val open = Intent(
      Intent.ACTION_VIEW,
      Uri.parse("nilayam://digital?tab=limits&from=${System.currentTimeMillis()}")
    ).setPackage(context.packageName)
    val icon = context.resources.getIdentifier("notification_icon", "drawable", context.packageName)
    val notice = NotificationCompat.Builder(context, CHANNEL)
      .setSmallIcon(if (icon != 0) icon else context.applicationInfo.icon)
      .setColor(0xFF1F1A2B.toInt())
      .setContentTitle("Time’s up for ${limit.name}")
      .setContentText("You’ve used your ${inWords(limit.minutes)} for today.")
      .setPriority(NotificationCompat.PRIORITY_HIGH)
      .setCategory(NotificationCompat.CATEGORY_REMINDER)
      .setAutoCancel(true)
      .setContentIntent(
        PendingIntent.getActivity(
          context,
          limit.app.hashCode(),
          open,
          PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
      )
      .build()
    manager.notify("limit:${limit.app}", 0, notice)
    return true
  }

  private fun alarm(context: Context): PendingIntent = PendingIntent.getBroadcast(
    context,
    0,
    Intent(context, LimitReceiver::class.java).setAction(CHECK_LIMITS),
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )

  private fun schedule(context: Context, at: Long) {
    val manager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || manager.canScheduleExactAlarms()
    try {
      if (exact) manager.setExact(AlarmManager.RTC, at, alarm(context))
      else manager.set(AlarmManager.RTC, at, alarm(context))
    } catch (_: SecurityException) {
      // The permission was taken away in between.
      manager.set(AlarmManager.RTC, at, alarm(context))
    }
  }

  private fun cancel(context: Context) {
    (context.getSystemService(Context.ALARM_SERVICE) as AlarmManager).cancel(alarm(context))
  }

  private fun store(context: Context) = context.getSharedPreferences(STORE, Context.MODE_PRIVATE)
}
